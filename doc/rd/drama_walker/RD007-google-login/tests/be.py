#!/usr/bin/env python3
"""RD007 接入真实谷歌登录的 HTTP 接口测试。

使用说明
--------
前置：drama_walker 主实例已用下面的配置启动（端口 8883），并且
``futty_golang/bin/snow`` 已构建（``start_all.sh start-ch --rebuild`` 会构建）::

    bash futty_golang/scripts/start_all.sh stop-ch
    DRAMA_WALKER_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com \\
    DRAMA_WALKER_GOOGLE_JWKS_URL=http://127.0.0.1:18884/certs \\
    DRAMA_WALKER_GOOGLE_TEST_TOKEN=on \\
    VITE_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com \\
    bash futty_golang/scripts/start_all.sh start-ch --rebuild

执行（在仓库根目录）::

    python3 doc/rd/drama_walker/RD007-google-login/tests/be.py
    python3 doc/rd/drama_walker/RD007-google-login/tests/be.py --base-url http://127.0.0.1:8883

参数（括号里是对应环境变量；命令行参数优先）：

    --base-url      主实例地址（BASE_URL），缺省 http://127.0.0.1:8883
    --client-id     与主实例 DRAMA_WALKER_GOOGLE_CLIENT_ID 相同的值
                    （RD007_GOOGLE_CLIENT_ID），缺省 rd007-local.apps.googleusercontent.com
    --jwks-port     本脚本起的模拟 JWKS 端口，须与 DRAMA_WALKER_GOOGLE_JWKS_URL 一致，缺省 18884
    --variant-port  附加实例端口，缺省 18885
    --snow-bin      后端二进制（SNOW_BIN），缺省 <仓库根>/futty_golang/bin/snow

脚本做的事：
1. 用标准库生成 RSA 密钥，在 127.0.0.1:<jwks-port>/certs 提供模拟 Google 公钥（JWKS），
   并签发 RS256 JWT。后端走的是生产同一条真实校验代码。
2. 对主实例跑 BE-01 至 BE-13 与回归 RG-01、RG-03。
3. 用同一个二进制在 127.0.0.1:<variant-port> 起附加实例（Client ID 为空、测试令牌开关关闭），
   跑 BE-14、BE-15、RG-02，结束时停掉附加实例。
每次运行使用新的设备指纹、sub 与 kid，可重复执行。

标准输出是一份测试报告：前面是全部用例的总结（用例总数、通过数、未通过数，
以及每条用例的名称、接口和是否通过），后面是每条用例的明细（名称、测试接口、
测试场景、测试预期、请求内容、返回结果、是否通过）。

退出码：全部通过为 0；任一断言未通过为 1；参数错误为 2。

只使用 Python 3 标准库，不需要额外安装包。
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import secrets
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from http.cookiejar import CookieJar
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

GOOGLE_PATH = "/drama_walker/auth/oauth/google"
META_PATH = "/drama_walker/auth/oauth/meta"
REFRESH_PATH = "/drama_walker/auth/refresh"
REGISTER_PATH = "/drama_walker/device/register"
GUEST_PATH = "/drama_walker/auth/guest"
ME_PATH = "/drama_walker/me"
GOOGLE_API = f"POST {GOOGLE_PATH}"

CODE_NOT_CONFIGURED = 2001
CODE_TOKEN_INVALID = 2002
CODE_TEST_TOKEN_DISABLED = 2003

ISS_HTTPS = "https://accounts.google.com"
ISS_BARE = "accounts.google.com"

REPO_ROOT = Path(__file__).resolve().parents[5]


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="RD007 HTTP 接口测试（BE-01 至 BE-15，回归 RG-01 至 RG-03）",
        epilog="使用说明见本文件开头的文档字符串。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--base-url", default=os.environ.get("BASE_URL", "http://127.0.0.1:8883"))
    parser.add_argument(
        "--client-id",
        default=os.environ.get("RD007_GOOGLE_CLIENT_ID", "rd007-local.apps.googleusercontent.com"),
    )
    parser.add_argument("--jwks-port", type=int, default=18884)
    parser.add_argument("--variant-port", type=int, default=18885)
    parser.add_argument(
        "--snow-bin",
        default=os.environ.get("SNOW_BIN", str(REPO_ROOT / "futty_golang" / "bin" / "snow")),
    )
    return parser.parse_args(argv)


# ---------- RSA 与 JWT（标准库实现，仅供测试签发） ----------

SMALL_PRIMES = [p for p in range(3, 2000, 2) if all(p % q for q in range(3, int(p**0.5) + 1, 2))]
SHA256_DIGEST_INFO = bytes.fromhex("3031300d060960864801650304020105000420")
RSA_E = 65537


def is_probable_prime(n: int, rounds: int = 24) -> bool:
    for p in SMALL_PRIMES:
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for _ in range(rounds):
        x = pow(secrets.randbelow(n - 3) + 2, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = pow(x, 2, n)
            if x == n - 1:
                break
        else:
            return False
    return True


def gen_prime(bits: int) -> int:
    while True:
        cand = secrets.randbits(bits) | (1 << (bits - 1)) | (1 << (bits - 2)) | 1
        if (cand - 1) % RSA_E != 0 and is_probable_prime(cand):
            return cand


class RSAKey:
    def __init__(self, kid: str, bits: int = 2048) -> None:
        while True:
            p, q = gen_prime(bits // 2), gen_prime(bits // 2)
            n = p * q
            if p != q and n.bit_length() == bits:
                break
        self.kid = kid
        self.n = n
        self.d = pow(RSA_E, -1, (p - 1) * (q - 1))
        self.size = (n.bit_length() + 7) // 8

    def sign(self, data: bytes) -> bytes:
        t = SHA256_DIGEST_INFO + hashlib.sha256(data).digest()
        em = b"\x00\x01" + b"\xff" * (self.size - len(t) - 3) + b"\x00" + t
        return pow(int.from_bytes(em, "big"), self.d, self.n).to_bytes(self.size, "big")

    def jwk(self) -> dict:
        return {
            "kty": "RSA",
            "alg": "RS256",
            "use": "sig",
            "kid": self.kid,
            "n": b64url(self.n.to_bytes(self.size, "big")),
            "e": b64url(RSA_E.to_bytes(3, "big")),
        }


def b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def b64json(obj: dict) -> str:
    return b64url(json.dumps(obj, separators=(",", ":")).encode("utf-8"))


def make_jwt(key: RSAKey, claims: dict, kid: str | None = None) -> str:
    head = b64json({"alg": "RS256", "typ": "JWT", "kid": kid or key.kid})
    body = b64json(claims)
    signing_input = f"{head}.{body}".encode("ascii")
    return f"{head}.{body}.{b64url(key.sign(signing_input))}"


def claims_for(sub: str, aud: str, iss: str = ISS_HTTPS, exp_offset: int = 600) -> dict:
    now = int(time.time())
    return {"iss": iss, "aud": aud, "sub": sub, "iat": now - 5, "exp": now + exp_offset}


# ---------- 模拟 Google JWKS ----------


def start_jwks(port: int, keys: list[RSAKey]) -> ThreadingHTTPServer:
    body = json.dumps({"keys": [k.jwk() for k in keys]}).encode("utf-8")

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:  # noqa: N802
            if self.path.split("?")[0] != "/certs":
                self.send_response(404)
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "public, max-age=60")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_args) -> None:
            return

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


# ---------- HTTP ----------


class Resp:
    def __init__(self, payload: dict, raw: str, set_cookies: list[str]) -> None:
        self.payload = payload
        self.raw = raw
        self.set_cookies = set_cookies

    @property
    def code(self) -> object:
        return self.payload.get("code")

    def data(self, key: str) -> str:
        block = self.payload.get("data")
        if not isinstance(block, dict):
            return ""
        value = block.get(key, "")
        return "" if value is None else str(value)

    def ok(self) -> bool:
        return self.code in (0, "0")

    def sets_token_cookie(self) -> bool:
        return any(c.split("=", 1)[0].strip() == "dw_token" for c in self.set_cookies)

    def rejected(self, code: int) -> bool:
        """失败且不签发会话：code 等于预期，msg 非空，data 无 token，不写 dw_token。"""
        return (
            self.code == code
            and bool(str(self.payload.get("msg") or ""))
            and self.data("token") == ""
            and not self.sets_token_cookie()
        )


def request(
    base: str,
    method: str,
    path: str,
    payload: dict | None = None,
    jar: CookieJar | None = None,
) -> Resp:
    url = base.rstrip("/") + path
    body = None
    headers = {"Accept": "application/json"}
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    handlers: list[urllib.request.BaseHandler] = [urllib.request.ProxyHandler({})]
    if jar is not None:
        handlers.append(urllib.request.HTTPCookieProcessor(jar))
    opener = urllib.request.build_opener(*handlers)
    try:
        with opener.open(req, timeout=15) as resp:
            raw = resp.read().decode("utf-8", "replace")
            cookies = resp.headers.get_all("Set-Cookie") or []
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", "replace")
        cookies = exc.headers.get_all("Set-Cookie") or []
    except (urllib.error.URLError, OSError) as exc:
        reason = getattr(exc, "reason", exc)
        return Resp({"code": "unreachable", "msg": str(reason)}, f"请求失败: {reason}", [])
    try:
        parsed = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        parsed = {"code": "bad", "msg": raw}
    if not isinstance(parsed, dict):
        parsed = {"code": "bad", "msg": raw}
    return Resp(parsed, raw, cookies)


def format_request(method: str, path: str, payload: dict | None) -> str:
    text = f"{method} {path}"
    if payload is not None:
        text += " " + json.dumps(payload, ensure_ascii=False)
    return text


class Guest:
    def __init__(self, device_id: str, user_id: str, jar: CookieJar, note: str) -> None:
        self.device_id = device_id
        self.user_id = user_id
        self.jar = jar
        self.note = note


def new_guest(base: str, fingerprint: str) -> Guest:
    reg = request(base, "POST", REGISTER_PATH, {"fingerprint": fingerprint, "country": "US", "os": "iOS", "app_ver": "1.2.0"})
    device_id = reg.data("device_id")
    jar = CookieJar()
    guest = request(base, "POST", GUEST_PATH, {"device_id": device_id}, jar)
    note = f"前置：设备注册 {reg.raw.strip()}；游客登录 {guest.raw.strip()}"
    return Guest(device_id, guest.data("user_id"), jar, note)


def me(base: str, jar: CookieJar) -> Resp:
    return request(base, "GET", ME_PATH, jar=jar)


# ---------- 报告 ----------


class CaseRow:
    def __init__(self, case_id, name, api, scenario, expected, request_text, response_text, passed):
        self.case_id = case_id
        self.name = name
        self.api = api
        self.scenario = scenario
        self.expected = expected
        self.request_text = request_text
        self.response_text = response_text
        self.passed = passed


class Report:
    def __init__(self) -> None:
        self.rows: list[CaseRow] = []

    def add(self, case_id, name, api, scenario, expected, request_text, response_text, ok) -> None:
        self.rows.append(CaseRow(case_id, name, api, scenario, expected, request_text, response_text, bool(ok)))

    @property
    def failed(self) -> int:
        return sum(1 for row in self.rows if not row.passed)

    def render(self) -> str:
        passed = len(self.rows) - self.failed
        lines = ["# 测试报告", "", "## 总结", f"用例总数: {len(self.rows)}", f"通过: {passed}", f"未通过: {self.failed}"]
        for row in self.rows:
            lines.append(f"- {row.case_id} {row.name} | {row.api} | {'通过' if row.passed else '未通过'}")
        lines.extend(["", "## 用例"])
        for row in self.rows:
            lines.extend(
                [
                    f"### {row.case_id} {row.name}",
                    f"名称: {row.case_id} {row.name}",
                    f"测试接口: {row.api}",
                    f"测试场景: {row.scenario}",
                    f"测试预期: {row.expected}",
                    f"请求内容: {row.request_text}",
                    f"返回结果: {row.response_text}",
                    f"是否通过: {'通过' if row.passed else '未通过'}",
                    "",
                ]
            )
        return "\n".join(lines).rstrip() + "\n"


def short(token: str) -> str:
    return token if len(token) <= 80 else f"{token[:40]}...{token[-20:]}（JWT，长度 {len(token)}）"


def google_body(id_token: str, device_id: str) -> dict:
    return {"id_token": id_token, "device_id": device_id}


def shown(body: dict) -> dict:
    return {**body, "id_token": short(body["id_token"])}


# ---------- 附加实例 ----------


class Variant:
    def __init__(self, snow_bin: str, port: int, jwks_url: str) -> None:
        self.base = f"http://127.0.0.1:{port}"
        self.proc: subprocess.Popen | None = None
        self.error = ""
        self.log = tempfile.NamedTemporaryFile(prefix="rd007-variant-", suffix=".log", delete=False)
        # Popen 会切 cwd，相对路径必须先按调用方的 cwd 转成绝对路径。
        snow_bin = str(Path(snow_bin).resolve())
        if not Path(snow_bin).is_file():
            self.error = f"后端二进制不存在: {snow_bin}（先 start_all.sh start-ch --rebuild，或用 --snow-bin 指定）"
            return
        env = os.environ.copy()
        env.update(
            {
                "DRAMA_WALKER_LISTEN_ADDR": f"127.0.0.1:{port}",
                "DRAMA_WALKER_GOOGLE_CLIENT_ID": "",
                "DRAMA_WALKER_GOOGLE_TEST_TOKEN": "off",
                "DRAMA_WALKER_GOOGLE_JWKS_URL": jwks_url,
            }
        )
        workdir = Path(snow_bin).resolve().parent.parent
        self.proc = subprocess.Popen(
            [snow_bin, "drama_walker"], cwd=workdir, env=env, stdout=self.log, stderr=subprocess.STDOUT
        )
        for _ in range(60):
            if self.proc.poll() is not None:
                break
            if request(self.base, "GET", "/drama_walker/health").payload.get("code") != "unreachable":
                return
            time.sleep(0.25)
        self.error = f"附加实例未就绪（端口 {port}），日志: {self.log.name}"

    def stop(self) -> None:
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.proc.kill()
        self.log.close()


# ---------- 用例 ----------


def run(args: argparse.Namespace) -> int:
    base = args.base_url
    aud = args.client_id
    nonce = secrets.token_hex(4)
    report = Report()

    legit = RSAKey(f"rd007-{nonce}")
    attacker = RSAKey(f"rd007-attacker-{nonce}")
    jwks_url = f"http://127.0.0.1:{args.jwks_port}/certs"
    try:
        server = start_jwks(args.jwks_port, [legit])
    except OSError as exc:
        sys.stdout.write(f"模拟 JWKS 无法监听 127.0.0.1:{args.jwks_port}: {exc}\n")
        return 1

    try:
        run_main(report, base, aud, nonce, legit, attacker)
        run_variant(report, args, aud, nonce, legit, jwks_url)
    finally:
        server.shutdown()

    sys.stdout.write(report.render())
    return 1 if report.failed else 0


def run_main(report: Report, base: str, aud: str, nonce: str, legit: RSAKey, attacker: RSAKey) -> None:
    sub_a = f"rd007-sub-a-{nonce}"

    # BE-01 合法 JWT 首次绑定
    g1 = new_guest(base, f"rd007-{nonce}-be01")
    body = google_body(make_jwt(legit, claims_for(sub_a, aud)), g1.device_id)
    r = request(base, "POST", GOOGLE_PATH, body, g1.jar)
    bound_user = r.data("user_id")
    bound_refresh = r.data("refresh_token")
    after = me(base, g1.jar)
    report.add(
        "BE-01",
        "合法 JWT 首次绑定",
        GOOGLE_API,
        "游客用合法 JWT（iss=https://accounts.google.com，aud=配置的 Client ID）首次绑定",
        "code=0；account_type=google；user_id 等于游客 user_id；token、refresh_token 非空；Set-Cookie dw_token；用新 cookie 访问 /me 得到同一 user_id 且 account_type=google",
        f"{g1.note}；{format_request('POST', GOOGLE_PATH, shown(body))}",
        f"{r.raw.strip()}；Set-Cookie={r.set_cookies}；/me={after.raw.strip()}",
        r.ok()
        and r.data("account_type") == "google"
        and g1.user_id != ""
        and bound_user == g1.user_id
        and r.data("token") != ""
        and bound_refresh != ""
        and r.sets_token_cookie()
        and after.ok()
        and after.data("user_id") == g1.user_id
        and after.data("account_type") == "google",
    )

    # BE-02 同一 sub 从另一台设备再次登录
    g2 = new_guest(base, f"rd007-{nonce}-be02")
    body = google_body(make_jwt(legit, claims_for(sub_a, aud)), g2.device_id)
    r = request(base, "POST", GOOGLE_PATH, body, g2.jar)
    report.add(
        "BE-02",
        "已绑定 Google 账号再次登录",
        GOOGLE_API,
        "另一台设备的游客会话下提交同一 sub 新签发的 JWT",
        "code=0；user_id 等于 BE-01 的 user_id，不等于第二台设备的游客 user_id",
        f"{g2.note}；{format_request('POST', GOOGLE_PATH, shown(body))}",
        r.raw.strip(),
        r.ok() and bound_user != "" and r.data("user_id") == bound_user and r.data("user_id") != g2.user_id,
    )

    # BE-03 iss 不带 https
    g3 = new_guest(base, f"rd007-{nonce}-be03")
    body = google_body(make_jwt(legit, claims_for(f"rd007-sub-b-{nonce}", aud, iss=ISS_BARE)), g3.device_id)
    r = request(base, "POST", GOOGLE_PATH, body, g3.jar)
    report.add(
        "BE-03",
        "iss 为 accounts.google.com 也接受",
        GOOGLE_API,
        "合法 JWT，iss=accounts.google.com（不带 https）",
        "code=0；account_type=google；user_id 等于该游客 user_id",
        f"{g3.note}；{format_request('POST', GOOGLE_PATH, shown(body))}",
        r.raw.strip(),
        r.ok() and r.data("account_type") == "google" and g3.user_id != "" and r.data("user_id") == g3.user_id,
    )

    # BE-04 签名后篡改 payload
    g4 = new_guest(base, f"rd007-{nonce}-be04")
    head, _, sig = make_jwt(legit, claims_for(f"rd007-sub-c-{nonce}", aud)).split(".")
    forged_payload = b64json(claims_for(f"rd007-victim-{nonce}", aud))
    body = google_body(f"{head}.{forged_payload}.{sig}", g4.device_id)
    r = request(base, "POST", GOOGLE_PATH, body, g4.jar)
    after = me(base, g4.jar)
    report.add(
        "BE-04",
        "签名被篡改",
        GOOGLE_API,
        "签名后把 payload 的 sub 换成别人的",
        "code=2002；data 无 token；无 Set-Cookie dw_token；游客访问 /me 的 account_type 仍为 guest",
        f"{g4.note}；{format_request('POST', GOOGLE_PATH, shown(body))}",
        f"{r.raw.strip()}；Set-Cookie={r.set_cookies}；/me={after.raw.strip()}",
        r.rejected(CODE_TOKEN_INVALID) and after.ok() and after.data("account_type") == "guest",
    )

    reject_cases = [
        (
            "BE-05",
            "另一把私钥伪造签名",
            "攻击者用自己的私钥签名，header 冒用合法 kid",
            make_jwt(attacker, claims_for(f"rd007-sub-d-{nonce}", aud), kid=legit.kid),
        ),
        (
            "BE-06",
            "aud 不符",
            "合法签名，aud 为其他 Client ID",
            make_jwt(legit, claims_for(f"rd007-sub-e-{nonce}", "other-app.apps.googleusercontent.com")),
        ),
        (
            "BE-07",
            "iss 不是 Google",
            "合法签名，iss=https://evil.example.com",
            make_jwt(legit, claims_for(f"rd007-sub-f-{nonce}", aud, iss="https://evil.example.com")),
        ),
        (
            "BE-08",
            "令牌已过期",
            "合法签名，exp 为一小时前",
            make_jwt(legit, claims_for(f"rd007-sub-g-{nonce}", aud, exp_offset=-3600)),
        ),
        (
            "BE-09",
            "alg=none 无签名",
            "header alg=none，第三段为空",
            f"{b64json({'alg': 'none', 'typ': 'JWT', 'kid': legit.kid})}.{b64json(claims_for(f'rd007-sub-h-{nonce}', aud))}.",
        ),
        (
            "BE-10",
            "kid 不在公钥集",
            "合法私钥签名，但 kid 在 JWKS 里不存在",
            make_jwt(legit, claims_for(f"rd007-sub-i-{nonce}", aud), kid=f"rd007-unknown-{nonce}"),
        ),
        ("BE-11", "非 JWT 字符串", "id_token 为 invalid", "invalid"),
    ]
    for case_id, name, scenario, token in reject_cases:
        g = new_guest(base, f"rd007-{nonce}-{case_id.lower()}")
        body = google_body(token, g.device_id)
        r = request(base, "POST", GOOGLE_PATH, body, g.jar)
        report.add(
            case_id,
            name,
            GOOGLE_API,
            scenario,
            "code=2002；msg 非空；data 无 token；无 Set-Cookie dw_token",
            f"{g.note}；{format_request('POST', GOOGLE_PATH, shown(body))}",
            f"{r.raw.strip()}；Set-Cookie={r.set_cookies}",
            r.rejected(CODE_TOKEN_INVALID),
        )

    # BE-12 / BE-13 测试令牌开关打开
    test_token = f"test-google:rd007-test-{nonce}"
    g12 = new_guest(base, f"rd007-{nonce}-be12")
    body = google_body(test_token, g12.device_id)
    r = request(base, "POST", GOOGLE_PATH, body, g12.jar)
    test_user = r.data("user_id")
    report.add(
        "BE-12",
        "开关打开时测试令牌首次绑定",
        GOOGLE_API,
        "主实例测试令牌开关打开，游客提交 test-google:<subject>",
        "code=0；account_type=google；user_id 等于游客 user_id",
        f"{g12.note}；{format_request('POST', GOOGLE_PATH, body)}",
        r.raw.strip(),
        r.ok() and r.data("account_type") == "google" and g12.user_id != "" and test_user == g12.user_id,
    )

    g13 = new_guest(base, f"rd007-{nonce}-be13")
    body = google_body(test_token, g13.device_id)
    r = request(base, "POST", GOOGLE_PATH, body, g13.jar)
    report.add(
        "BE-13",
        "开关打开时测试令牌再次登录",
        GOOGLE_API,
        "另一台设备的游客提交同一个 test-google:<subject>",
        "code=0；user_id 等于 BE-12 的 user_id",
        f"{g13.note}；{format_request('POST', GOOGLE_PATH, body)}",
        r.raw.strip(),
        r.ok() and test_user != "" and r.data("user_id") == test_user,
    )

    # RG-01 Meta 绑定不受影响
    gm = new_guest(base, f"rd007-{nonce}-rg01")
    body = {"id_token": f"test-meta:rd007-meta-{nonce}", "device_id": gm.device_id}
    r = request(base, "POST", META_PATH, body, gm.jar)
    report.add(
        "RG-01",
        "Meta 测试令牌绑定（回归）",
        f"POST {META_PATH}",
        "主实例游客提交 test-meta:<subject>",
        "code=0；account_type=meta；user_id 等于游客 user_id",
        f"{gm.note}；{format_request('POST', META_PATH, body)}",
        r.raw.strip(),
        r.ok() and r.data("account_type") == "meta" and gm.user_id != "" and r.data("user_id") == gm.user_id,
    )

    # RG-03 Google 绑定后的 refresh_token 仍可刷新
    body = {"refresh_token": bound_refresh}
    r = request(base, "POST", REFRESH_PATH, body)
    report.add(
        "RG-03",
        "Google 绑定后刷新 token（回归）",
        f"POST {REFRESH_PATH}",
        "用 BE-01 返回的 refresh_token 刷新",
        "code=0；返回新 token 与 refresh_token；user_id 等于 BE-01 的 user_id",
        format_request("POST", REFRESH_PATH, body),
        r.raw.strip(),
        r.ok()
        and bound_refresh != ""
        and r.data("token") != ""
        and r.data("refresh_token") not in ("", bound_refresh)
        and r.data("user_id") == bound_user,
    )


def run_variant(report: Report, args: argparse.Namespace, aud: str, nonce: str, legit: RSAKey, jwks_url: str) -> None:
    variant = Variant(args.snow_bin, args.variant_port, jwks_url)
    try:
        vbase = variant.base
        cases = [
            (
                "BE-14",
                "后端未配置 Client ID",
                GOOGLE_API,
                "附加实例 Client ID 为空，游客提交合法 JWT",
                "code=2001；msg 非空；data 无 token；无 Set-Cookie dw_token",
                GOOGLE_PATH,
                lambda device: google_body(make_jwt(legit, claims_for(f"rd007-sub-v-{nonce}", aud)), device),
                lambda r: r.rejected(CODE_NOT_CONFIGURED),
            ),
            (
                "BE-15",
                "开关关闭时拒绝测试令牌",
                GOOGLE_API,
                "附加实例测试令牌开关关闭，游客提交 test-google:<subject>",
                "code=2003；msg 非空；data 无 token；无 Set-Cookie dw_token",
                GOOGLE_PATH,
                lambda device: google_body(f"test-google:rd007-off-{nonce}", device),
                lambda r: r.rejected(CODE_TEST_TOKEN_DISABLED),
            ),
            (
                "RG-02",
                "Google 开关关闭不影响 Meta（回归）",
                f"POST {META_PATH}",
                "附加实例（Google 测试令牌开关关闭）游客提交 test-meta:<subject>",
                "code=0；account_type=meta",
                META_PATH,
                lambda device: {"id_token": f"test-meta:rd007-meta-off-{nonce}", "device_id": device},
                lambda r: r.ok() and r.data("account_type") == "meta",
            ),
        ]
        for case_id, name, api, scenario, expected, path, make_body, check in cases:
            if variant.error:
                report.add(case_id, name, api, scenario, expected, f"附加实例 {vbase}", variant.error, False)
                continue
            g = new_guest(vbase, f"rd007-{nonce}-{case_id.lower()}")
            body = make_body(g.device_id)
            r = request(vbase, "POST", path, body, g.jar)
            display = shown(body) if path == GOOGLE_PATH else body
            report.add(
                case_id,
                name,
                api,
                scenario,
                expected,
                f"附加实例 {vbase}；{g.note}；{format_request('POST', path, display)}",
                f"{r.raw.strip()}；Set-Cookie={r.set_cookies}",
                g.user_id != "" and check(r),
            )
    finally:
        variant.stop()


def main(argv: list[str] | None = None) -> int:
    return run(parse_args(argv))


if __name__ == "__main__":
    sys.exit(main())
