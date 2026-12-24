#!/usr/bin/env python3
"""RD008 个人中心重构的 HTTP 接口测试。

使用说明
--------
前置：drama_walker 后端已启动，缺省监听 http://127.0.0.1:8883。

执行（在仓库根目录）::

    python3 doc/rd/drama_walker/RD008-profile-refactor/tests/be.py
    python3 doc/rd/drama_walker/RD008-profile-refactor/tests/be.py --base-url http://127.0.0.1:8883

参数：

    --base-url      服务根地址，缺省 http://127.0.0.1:8883
                    也可设环境变量 BASE_URL；同时给出时以 --base-url 为准

脚本按 BE-01 至 BE-19 请求接口，覆盖修改接口 GET /drama_walker/me 与新增接口
（修改昵称、上传头像、读取头像、设置通知开关）的正向与反向用例，并跑 RG-01、RG-02、
RG-03 回归。RG-03 覆盖浏览器账密登录后同时带游客 cookie 与账密 Bearer 的路径。
每次运行使用新的设备指纹与用户名，可重复执行。

标准输出是一份测试报告：前面是全部用例的总结（用例总数、通过数、未通过数，
以及每条用例的名称、接口和是否通过），后面是每条用例的明细（名称、测试接口、
测试场景、测试预期、请求内容、返回结果、是否通过）。

退出码：全部通过为 0；任一断言未通过为 1；参数错误为 2。

只使用 Python 3 标准库，不需要额外安装包。本阶段落盘后由自动化测试阶段执行。
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
import uuid

ME_PATH = "/drama_walker/me"
UPDATE_PATH = "/drama_walker/profile/update"
AVATAR_PATH = "/drama_walker/profile/avatar"
AVATAR_FILE_PREFIX = "/drama_walker/profile/avatar_file/"
NOTIFY_PATH = "/drama_walker/settings/notify"
REGISTER_PATH = "/drama_walker/device/register"
GUEST_PATH = "/drama_walker/auth/guest"
AUTH_REGISTER_PATH = "/drama_walker/auth/register"
AUTH_LOGIN_PATH = "/drama_walker/auth/login"
OAUTH_MOCK_PATH = "/drama_walker/auth/oauth/mock"
LOGOUT_PATH = "/drama_walker/auth/logout"
PUSH_PATH = "/drama_walker/reward/push"

# 1x1 PNG
PNG_1X1 = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00"
    b"\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
)
GIF_HEADER = b"GIF89a" + b"\x00" * 32
JPEG_OVERSIZE = b"\xff\xd8\xff\xe0" + b"\x00" * (2 * 1024 * 1024)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="RD008 HTTP 接口测试（BE-01 至 BE-19，回归 RG-01、RG-02、RG-03）",
        epilog="使用说明见本文件开头的文档字符串。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--base-url", default=os.environ.get("BASE_URL", "http://127.0.0.1:8883"))
    return parser.parse_args(argv)


class Resp:
    def __init__(self, payload: dict, raw: str, status: int, content_type: str) -> None:
        self.payload = payload
        self.raw = raw
        self.status = status
        self.content_type = content_type

    @property
    def code(self) -> object:
        if "code" in self.payload:
            return self.payload.get("code")
        return self.payload.get("error_code")

    def field(self, key: str) -> object:
        if key in self.payload and key not in ("data",):
            value = self.payload.get(key)
            if value is not None:
                return value
        block = self.payload.get("data")
        if isinstance(block, dict) and key in block:
            return block.get(key)
        return None

    def ok(self) -> bool:
        return self.code in (0, "0")


def request(
    base: str,
    method: str,
    path: str,
    payload: dict | None = None,
    token: str = "",
    raw_body: bytes | None = None,
    content_type: str | None = None,
    expect_json: bool = True,
    cookie: str = "",
) -> Resp:
    url = base.rstrip("/") + path
    headers = {"Accept": "*/*"}
    body = raw_body
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    elif content_type:
        headers["Content-Type"] = content_type
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if cookie:
        headers["Cookie"] = f"dw_token={cookie}"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    status = 0
    ctype = ""
    try:
        with opener.open(req, timeout=20) as resp:
            raw_bytes = resp.read()
            status = resp.status
            ctype = resp.headers.get("Content-Type") or ""
    except urllib.error.HTTPError as exc:
        raw_bytes = exc.read()
        status = exc.code
        ctype = exc.headers.get("Content-Type") or ""
    except (urllib.error.URLError, OSError) as exc:
        reason = getattr(exc, "reason", exc)
        return Resp({"code": "unreachable", "msg": str(reason)}, f"请求失败: {reason}", 0, "")
    if not expect_json:
        preview = f"<binary {len(raw_bytes)} bytes>"
        parsed: dict = {"code": 0 if status == 200 else 1, "bytes": len(raw_bytes)}
        if status != 200:
            try:
                parsed = json.loads(raw_bytes.decode("utf-8", "replace") or "{}")
            except json.JSONDecodeError:
                parsed = {"code": 1, "msg": preview}
            preview = raw_bytes.decode("utf-8", "replace")
        return Resp(parsed if isinstance(parsed, dict) else {"code": 1}, preview, status, ctype)
    raw = raw_bytes.decode("utf-8", "replace")
    try:
        parsed_json = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        parsed_json = {"code": "bad", "msg": raw}
    if not isinstance(parsed_json, dict):
        parsed_json = {"code": "bad", "msg": raw}
    return Resp(parsed_json, raw, status, ctype)


def multipart(field: str, filename: str, content: bytes, mime: str) -> tuple[bytes, str]:
    boundary = "----rd008" + uuid.uuid4().hex
    parts = [
        f"--{boundary}\r\n".encode(),
        f'Content-Disposition: form-data; name="{field}"; filename="{filename}"\r\n'.encode(),
        f"Content-Type: {mime}\r\n\r\n".encode(),
        content,
        f"\r\n--{boundary}--\r\n".encode(),
    ]
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def new_guest(base: str, fingerprint: str) -> tuple[str, str, str]:
    reg = request(base, "POST", REGISTER_PATH, {"fingerprint": fingerprint, "country": "US", "os": "iOS", "app_ver": "1.2.0"})
    device_id = str(reg.field("device_id") or "")
    guest = request(base, "POST", GUEST_PATH, {"device_id": device_id})
    token = str(guest.field("token") or "")
    user_id = str(guest.field("user_id") or "")
    return device_id, token, user_id


def new_password_user(base: str, username: str) -> str:
    request(base, "POST", AUTH_REGISTER_PATH, {"username": username, "password": "pass12", "nickname": username})
    login = request(base, "POST", AUTH_LOGIN_PATH, {"username": username, "password": "pass12"})
    return str(login.field("token") or "")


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


def me(base: str, token: str) -> Resp:
    return request(base, "GET", ME_PATH, token=token)


def as_int(value: object) -> int | None:
    try:
        return int(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None


def run(args: argparse.Namespace) -> int:
    base = args.base_url.rstrip("/")
    nonce = uuid.uuid4().hex[:8]
    report = Report()

    # BE-01 游客 /me
    _, gtoken, guid = new_guest(base, f"rd008-{nonce}-be01")
    r = me(base, gtoken)
    bindings = r.field("bindings")
    report.add(
        "BE-01",
        "游客读取当前用户含资料字段",
        f"GET {ME_PATH}",
        "游客登录后读取当前用户",
        "code=0；含原 8 字段与 avatar_url、bindings、notify_enabled；account_type=guest；bindings 为空数组；nickname 非空",
        f"前置游客 user_id={guid}；GET {ME_PATH} Authorization Bearer",
        r.raw.strip(),
        r.ok()
        and str(r.field("account_type") or "") == "guest"
        and r.field("nickname") not in (None, "")
        and r.field("username") is not None
        and r.field("coins") is not None
        and r.field("vip") is not None
        and r.field("vip_expire_at") is not None
        and r.field("avatar_url") is not None
        and isinstance(bindings, list)
        and bindings == []
        and r.field("notify_enabled") is not None
        and r.field("user_id") is not None
        and r.field("device_id") is not None,
    )

    # BE-02 无 token
    r = me(base, "")
    report.add(
        "BE-02",
        "无 token 读取当前用户",
        f"GET {ME_PATH}",
        "不带 token 读取当前用户",
        "code=1；msg 含 token；data 无 nickname",
        f"GET {ME_PATH} 无 Authorization",
        r.raw.strip(),
        (not r.ok()) and "token" in str(r.payload.get("msg") or r.payload.get("error_msg") or "") and r.field("nickname") in (None, ""),
    )

    # BE-03 账密 /me
    uname = f"rd008{nonce}p"
    ptoken = new_password_user(base, uname)
    r = me(base, ptoken)
    bindings = r.field("bindings") if isinstance(r.field("bindings"), list) else []
    has_password = any(isinstance(item, dict) and item.get("method") == "password" for item in bindings)
    report.add(
        "BE-03",
        "账密 token 读取当前用户",
        f"GET {ME_PATH}",
        "账密登录 token 读取当前用户",
        "code=0；account_type=password；username 等于注册名；bindings 含 method=password",
        f"账密用户 {uname}；GET {ME_PATH}",
        r.raw.strip(),
        r.ok() and str(r.field("account_type") or "") == "password" and str(r.field("username") or "") == uname and has_password,
    )

    # BE-04 mock 升级后 /me
    _, gtoken, guid = new_guest(base, f"rd008-{nonce}-be04")
    mock = request(
        base,
        "POST",
        OAUTH_MOCK_PATH,
        {"provider": "meta", "mock_id_token": f"mock:meta:rd008{nonce}", "platform": "web", "channel": "organic"},
        token=gtoken,
    )
    mtoken = str(mock.field("token") or "")
    r = me(base, mtoken)
    bindings = r.field("bindings") if isinstance(r.field("bindings"), list) else []
    has_meta = any(isinstance(item, dict) and item.get("method") == "meta" for item in bindings)
    report.add(
        "BE-04",
        "mock 升级后用新 token 读取当前用户",
        f"GET {ME_PATH}",
        "游客 mock 升级 Meta 后，用升级返回的 token 读取当前用户",
        "code=0；user_id 等于升级前游客；account_type 为 oauth_meta；bindings 含 meta",
        f"游客 {guid} mock meta；GET {ME_PATH} 使用新 token",
        f"mock={mock.raw.strip()}；me={r.raw.strip()}",
        r.ok()
        and str(as_int(r.field("user_id")) or r.field("user_id")) == str(as_int(guid) or guid)
        and str(r.field("account_type") or "") == "oauth_meta"
        and has_meta,
    )

    # BE-05 改昵称
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be05")
    before = me(base, gtoken)
    old_nick = str(before.field("nickname") or "")
    body = {"nickname": "新昵称"}
    r = request(base, "POST", UPDATE_PATH, body, token=gtoken)
    after = me(base, gtoken)
    report.add(
        "BE-05",
        "修改昵称成功",
        f"POST {UPDATE_PATH}",
        "已登录用户把昵称改为「新昵称」",
        "code=0；返回 nickname=新昵称；再次读取当前用户 nickname 相同",
        json.dumps(body, ensure_ascii=False),
        f"{r.raw.strip()}；再读={after.raw.strip()}",
        r.ok() and str(r.field("nickname") or "") == "新昵称" and str(after.field("nickname") or "") == "新昵称" and old_nick != "",
    )

    # BE-06 空昵称
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be06")
    before = me(base, gtoken)
    old_nick = str(before.field("nickname") or "")
    body = {"nickname": ""}
    r = request(base, "POST", UPDATE_PATH, body, token=gtoken)
    after = me(base, gtoken)
    report.add(
        "BE-06",
        "空昵称被拒绝",
        f"POST {UPDATE_PATH}",
        "提交空串昵称",
        "code=1；msg 非空；再次读取昵称未变",
        json.dumps(body, ensure_ascii=False),
        f"{r.raw.strip()}；再读 nickname={after.field('nickname')}",
        (not r.ok()) and bool(str(r.payload.get("msg") or r.payload.get("error_msg") or "")) and str(after.field("nickname") or "") == old_nick,
    )

    # BE-07 超长昵称
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be07")
    before = me(base, gtoken)
    old_nick = str(before.field("nickname") or "")
    body = {"nickname": "一二三四五六七八九十一二三四五六七八九十一"}
    r = request(base, "POST", UPDATE_PATH, body, token=gtoken)
    after = me(base, gtoken)
    report.add(
        "BE-07",
        "超长昵称被拒绝",
        f"POST {UPDATE_PATH}",
        "提交 21 个字符的昵称",
        "code=1；再次读取昵称未变",
        json.dumps(body, ensure_ascii=False),
        f"{r.raw.strip()}；再读 nickname={after.field('nickname')}",
        (not r.ok()) and str(after.field("nickname") or "") == old_nick,
    )

    # BE-08 无 token 改昵称
    body = {"nickname": "新昵称"}
    r = request(base, "POST", UPDATE_PATH, body, token="")
    report.add(
        "BE-08",
        "无 token 修改昵称",
        f"POST {UPDATE_PATH}",
        "不带 token 改昵称",
        "code=1",
        json.dumps(body, ensure_ascii=False),
        r.raw.strip(),
        not r.ok(),
    )

    # BE-09 上传 PNG
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be09")
    raw, ctype = multipart("file", "avatar.png", PNG_1X1, "image/png")
    r = request(base, "POST", AVATAR_PATH, token=gtoken, raw_body=raw, content_type=ctype)
    avatar_url = str(r.field("avatar_url") or "")
    after = me(base, gtoken)
    report.add(
        "BE-09",
        "上传合法 PNG 头像",
        f"POST {AVATAR_PATH}",
        "上传合法 PNG",
        "code=0；avatar_url 非空；再次读取当前用户 avatar_url 相同",
        "multipart file=avatar.png（1x1 PNG）",
        f"{r.raw.strip()}；再读 avatar_url={after.field('avatar_url')}",
        r.ok() and avatar_url != "" and str(after.field("avatar_url") or "") == avatar_url,
    )
    uploaded_url = avatar_url
    uploaded_token = gtoken

    # BE-10 GIF
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be10")
    before = me(base, gtoken)
    old_avatar = str(before.field("avatar_url") or "")
    raw, ctype = multipart("file", "avatar.gif", GIF_HEADER, "image/gif")
    r = request(base, "POST", AVATAR_PATH, token=gtoken, raw_body=raw, content_type=ctype)
    after = me(base, gtoken)
    report.add(
        "BE-10",
        "GIF 头像被拒绝",
        f"POST {AVATAR_PATH}",
        "上传 GIF",
        "code=1；再次读取 avatar_url 仍为空或保持原值",
        "multipart file=avatar.gif",
        f"{r.raw.strip()}；再读 avatar_url={after.field('avatar_url')}",
        (not r.ok()) and str(after.field("avatar_url") or "") == old_avatar,
    )

    # BE-11 超限 JPEG
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be11")
    before = me(base, gtoken)
    old_avatar = str(before.field("avatar_url") or "")
    raw, ctype = multipart("file", "avatar.jpg", JPEG_OVERSIZE, "image/jpeg")
    r = request(base, "POST", AVATAR_PATH, token=gtoken, raw_body=raw, content_type=ctype)
    after = me(base, gtoken)
    report.add(
        "BE-11",
        "超过 2MB 的头像被拒绝",
        f"POST {AVATAR_PATH}",
        "上传超过 2MB 的 JPEG 头文件",
        "code=1；头像不变",
        "multipart file=avatar.jpg size>2MB",
        f"{r.raw.strip()}；再读 avatar_url={after.field('avatar_url')}",
        (not r.ok()) and str(after.field("avatar_url") or "") == old_avatar,
    )

    # BE-12 无 token 上传
    raw, ctype = multipart("file", "avatar.png", PNG_1X1, "image/png")
    r = request(base, "POST", AVATAR_PATH, token="", raw_body=raw, content_type=ctype)
    report.add(
        "BE-12",
        "无 token 上传头像",
        f"POST {AVATAR_PATH}",
        "不带 token 上传 PNG",
        "code=1",
        "multipart file=avatar.png 无 Authorization",
        r.raw.strip(),
        not r.ok(),
    )

    # BE-13 读取头像
    name = uploaded_url.rsplit("/", 1)[-1] if uploaded_url else "missing.png"
    path = AVATAR_FILE_PREFIX + name
    r = request(base, "GET", path, expect_json=False)
    report.add(
        "BE-13",
        "按文件名读取头像",
        f"GET /drama_walker/profile/avatar_file/{{name}}",
        "用上传成功返回的文件名读取",
        "HTTP 200；Content-Type 含 image/png；正文长度大于 0",
        f"GET {path}",
        f"status={r.status} content-type={r.content_type} body={r.raw}",
        r.status == 200 and "image/png" in r.content_type and "bytes>" in r.raw and not r.raw.startswith("<binary 0"),
    )

    # BE-14 头像不存在
    path = AVATAR_FILE_PREFIX + f"missing-{nonce}.png"
    r = request(base, "GET", path)
    report.add(
        "BE-14",
        "读取不存在的头像",
        f"GET /drama_walker/profile/avatar_file/{{name}}",
        "读取不存在的文件名",
        "code=1；msg 含头像不存在",
        f"GET {path}",
        r.raw.strip(),
        (not r.ok()) and "头像不存在" in str(r.payload.get("msg") or r.payload.get("error_msg") or r.raw),
    )

    # BE-15 首次打开通知
    uname = f"rd008{nonce}n"
    ntoken = new_password_user(base, uname)
    before = me(base, ntoken)
    coins_before = as_int(before.field("coins")) or 0
    body = {"enabled": True}
    r = request(base, "POST", NOTIFY_PATH, body, token=ntoken)
    after = me(base, ntoken)
    coins_after = as_int(after.field("coins")) or 0
    report.add(
        "BE-15",
        "首次打开通知开关并发奖",
        f"POST {NOTIFY_PATH}",
        "从未领奖的已登录账号第一次打开开关",
        "code=0；notify_enabled=true；reward=20；coins 增加 20；再次读取当前用户 notify_enabled=true",
        json.dumps(body),
        f"{r.raw.strip()}；再读={after.raw.strip()}",
        r.ok()
        and r.field("notify_enabled") in (True, "true", 1)
        and as_int(r.field("reward")) == 20
        and coins_after == coins_before + 20
        and after.field("notify_enabled") in (True, "true", 1),
    )
    notify_token = ntoken
    coins_after_first = coins_after

    # BE-16 关闭再打开
    request(base, "POST", NOTIFY_PATH, {"enabled": False}, token=notify_token)
    body = {"enabled": True}
    r = request(base, "POST", NOTIFY_PATH, body, token=notify_token)
    after = me(base, notify_token)
    report.add(
        "BE-16",
        "再次打开通知不再发奖",
        f"POST {NOTIFY_PATH}",
        "同一账号关闭后再打开",
        "code=0；reward=0；coins 与关闭前相同；notify_enabled=true",
        json.dumps(body),
        f"{r.raw.strip()}；再读 coins={after.field('coins')}",
        r.ok()
        and as_int(r.field("reward")) == 0
        and as_int(after.field("coins")) == coins_after_first
        and r.field("notify_enabled") in (True, "true", 1),
    )

    # BE-17 游客开通知
    _, gtoken, _ = new_guest(base, f"rd008-{nonce}-be17")
    body = {"enabled": True}
    r = request(base, "POST", NOTIFY_PATH, body, token=gtoken)
    report.add(
        "BE-17",
        "游客不能设置通知开关",
        f"POST {NOTIFY_PATH}",
        "游客打开开关",
        "code=1；msg 含游客",
        json.dumps(body),
        r.raw.strip(),
        (not r.ok()) and "游客" in str(r.payload.get("msg") or r.payload.get("error_msg") or ""),
    )

    # BE-18 无 token 开通知
    body = {"enabled": True}
    r = request(base, "POST", NOTIFY_PATH, body, token="")
    report.add(
        "BE-18",
        "无 token 设置通知开关",
        f"POST {NOTIFY_PATH}",
        "不带 token 打开开关",
        "code=1",
        json.dumps(body),
        r.raw.strip(),
        not r.ok(),
    )

    # BE-19 已领奖老账号
    uname = f"rd008{nonce}o"
    otoken = new_password_user(base, uname)
    push = request(base, "POST", PUSH_PATH, {}, token=otoken)
    after_push = me(base, otoken)
    body = {"enabled": False}
    r = request(base, "POST", NOTIFY_PATH, body, token=otoken)
    report.add(
        "BE-19",
        "已领通知奖励的账号开关初始为开",
        f"POST {NOTIFY_PATH}",
        "已领过通知奖励的账号读取当前用户时开关为开，再关闭",
        "领取现有通知奖励后 notify_enabled=true；关闭后 notify_enabled=false 且 reward=0",
        f"先 POST {PUSH_PATH}；再 GET {ME_PATH}；再 POST {NOTIFY_PATH} {json.dumps(body)}",
        f"push={push.raw.strip()}；me={after_push.raw.strip()}；notify={r.raw.strip()}",
        after_push.field("notify_enabled") in (True, "true", 1)
        and r.ok()
        and r.field("notify_enabled") in (False, "false", 0)
        and as_int(r.field("reward")) == 0,
    )

    # RG-01 设置页发奖后现有 push 不能再领
    push2 = request(base, "POST", PUSH_PATH, {}, token=notify_token)
    me_after = me(base, notify_token)
    report.add(
        "RG-01",
        "设置页发奖后现有通知领奖不再发放",
        f"POST {PUSH_PATH}",
        "设置页首次打开已发奖后，再调现有通知领奖",
        "error_code 非 0；余额不再增加",
        f"POST {PUSH_PATH}",
        f"{push2.raw.strip()}；me coins={me_after.field('coins')}",
        (not push2.ok()) and as_int(me_after.field("coins")) == coins_after_first,
    )

    # RG-02 退出后账密 token 失效
    uname = f"rd008{nonce}q"
    qtoken = new_password_user(base, uname)
    logout = request(base, "POST", LOGOUT_PATH, {}, token=qtoken)
    after = me(base, qtoken)
    report.add(
        "RG-02",
        "退出后账密 token 不能再读当前用户",
        f"POST {LOGOUT_PATH}",
        "账密 token 退出后再用该 token 读当前用户",
        "退出 error_code=0；随后当前用户 code=1",
        f"POST {LOGOUT_PATH} 然后 GET {ME_PATH}",
        f"logout={logout.raw.strip()}；me={after.raw.strip()}",
        logout.ok() and (not after.ok()),
    )

    # RG-03 游客 cookie 与账密 Bearer 同时存在且不同时按账密解析
    _, gtoken, guid = new_guest(base, f"rd008-{nonce}-rg03")
    uname = f"rd008{nonce}r"
    ptoken = new_password_user(base, uname)
    pme = me(base, ptoken)
    pid = str(pme.field("user_id") or "")
    mixed = request(base, "GET", ME_PATH, token=ptoken, cookie=gtoken)
    nick_body = {"nickname": f"账密{nonce}"}
    upd = request(base, "POST", UPDATE_PATH, nick_body, token=ptoken, cookie=gtoken)
    after_guest = me(base, gtoken)
    after_pwd = me(base, ptoken)
    report.add(
        "RG-03",
        "游客 cookie 与账密 Bearer 同时存在时按账密解析",
        f"GET {ME_PATH}；POST {UPDATE_PATH}",
        "同一请求带游客 cookie dw_token 与另一枚账密 Bearer，读取当前用户并改昵称",
        "code=0；account_type=password；user_id 等于账密账号且不等于游客；改昵称落到账密账号，游客昵称不变",
        f"Cookie dw_token=游客 {guid}；Authorization Bearer 账密 {uname}；GET {ME_PATH}；POST {UPDATE_PATH} {json.dumps(nick_body, ensure_ascii=False)}",
        f"me={mixed.raw.strip()}；update={upd.raw.strip()}；游客再读={after_guest.raw.strip()}；账密再读={after_pwd.raw.strip()}",
        mixed.ok()
        and str(mixed.field("account_type") or "") == "password"
        and str(mixed.field("user_id") or "") == pid
        and str(mixed.field("user_id") or "") != str(guid)
        and str(mixed.field("username") or "") == uname
        and gtoken != ptoken
        and upd.ok()
        and str(after_pwd.field("nickname") or "") == nick_body["nickname"]
        and str(after_guest.field("user_id") or "") == str(guid)
        and str(after_guest.field("nickname") or "") != nick_body["nickname"],
    )

    sys.stdout.write(report.render())
    return 1 if report.failed else 0


def main(argv: list[str] | None = None) -> int:
    try:
        args = parse_args(argv)
    except SystemExit as exc:
        code = exc.code
        return 2 if code not in (0, None) else 0
    if not str(args.base_url).startswith("http"):
        sys.stderr.write("参数错误：--base-url 须为 http(s) 地址\n")
        return 2
    return run(args)


if __name__ == "__main__":
    sys.exit(main())
