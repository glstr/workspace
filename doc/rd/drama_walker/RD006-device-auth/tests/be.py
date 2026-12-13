#!/usr/bin/env python3
"""RD006 设备注册与登录的 HTTP 接口测试。

使用说明
--------
前置：drama_walker 后端已经启动。正向三方绑定接受测试令牌
``test-google:<subject>`` 和 ``test-meta:<subject>``；反向用例发送 ``invalid``。

执行：

    python3 tests/be.py
    python3 tests/be.py --base-url http://127.0.0.1:8882

服务地址也可以用环境变量 ``BASE_URL``。同时给出时，以 ``--base-url`` 为准。
默认地址是 ``http://127.0.0.1:8882``。

脚本按 BE-01 到 BE-14 请求接口，覆盖新增接口和修改接口的正向、反向用例。
标准输出是一份测试报告：前面是全部用例的总结（用例总数、通过数、未通过数，以及每条用例的名称、接口和是否通过），后面是每条用例的明细（名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。
任一断言未通过时退出码为 1，全部通过时退出码为 0。

只使用 Python 3 标准库，不需要额外安装包。
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from http.cookiejar import CookieJar


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="RD006 HTTP 接口测试（BE-01 至 BE-14）",
        epilog="使用说明见本文件开头的文档字符串。默认地址 http://127.0.0.1:8882，可用 BASE_URL 或 --base-url 覆盖。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "--base-url",
        default=os.environ.get("BASE_URL", "http://127.0.0.1:8882"),
        help="drama_walker 服务根地址，默认 http://127.0.0.1:8882 或环境变量 BASE_URL",
    )
    return parser.parse_args(argv)


def data_of(payload: dict, key: str) -> str:
    block = payload.get("data")
    if not isinstance(block, dict):
        return ""
    value = block.get(key, "")
    return "" if value is None else str(value)


def is_ok(payload: dict) -> bool:
    return payload.get("code") in (0, "0")


def is_bad(payload: dict) -> bool:
    return "code" in payload and payload.get("code") not in (0, "0", "", None, "bad")


def request(
    base: str,
    method: str,
    path: str,
    payload: dict | None = None,
    jar: CookieJar | None = None,
    headers: dict[str, str] | None = None,
) -> tuple[dict, str, CookieJar]:
    if jar is None:
        jar = CookieJar()
    url = base.rstrip("/") + path
    body = None
    req_headers = {"Accept": "application/json"}
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        req_headers["Content-Type"] = "application/json"
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    try:
        with opener.open(req, timeout=10) as resp:
            raw = resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", "replace")
    except urllib.error.URLError as exc:
        return {"code": "bad", "msg": str(exc.reason)}, str(exc.reason), jar
    try:
        parsed = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        parsed = {"code": "bad", "msg": raw}
    if not isinstance(parsed, dict):
        parsed = {"code": "bad", "msg": raw}
    return parsed, raw, jar


def has_cookie(jar: CookieJar, name: str) -> bool:
    return any(cookie.name == name for cookie in jar)


class CaseRow:
    def __init__(
        self,
        case_id: str,
        name: str,
        api: str,
        scenario: str,
        expected: str,
        request_text: str,
        response_text: str,
        passed: bool,
    ) -> None:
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

    def add(
        self,
        case_id: str,
        name: str,
        api: str,
        scenario: str,
        expected: str,
        request_text: str,
        response_text: str,
        ok: bool,
    ) -> None:
        self.rows.append(
            CaseRow(case_id, name, api, scenario, expected, request_text, response_text, ok)
        )

    @property
    def failed(self) -> int:
        return sum(1 for row in self.rows if not row.passed)

    def render(self) -> str:
        passed = len(self.rows) - self.failed
        lines = [
            "# 测试报告",
            "",
            "## 总结",
            f"用例总数: {len(self.rows)}",
            f"通过: {passed}",
            f"未通过: {self.failed}",
        ]
        for row in self.rows:
            mark = "通过" if row.passed else "未通过"
            lines.append(f"- {row.case_id} {row.name} | {row.api} | {mark}")
        lines.extend(["", "## 用例"])
        for row in self.rows:
            mark = "通过" if row.passed else "未通过"
            lines.extend(
                [
                    f"### {row.case_id} {row.name}",
                    f"名称: {row.case_id} {row.name}",
                    f"测试接口: {row.api}",
                    f"测试场景: {row.scenario}",
                    f"测试预期: {row.expected}",
                    f"请求内容: {row.request_text}",
                    f"返回结果: {row.response_text}",
                    f"是否通过: {mark}",
                    "",
                ]
            )
        return "\n".join(lines).rstrip() + "\n"


def format_request(
    method: str,
    path: str,
    payload: dict | None,
    headers: dict[str, str] | None,
) -> str:
    parts = [f"{method} {path}"]
    if headers:
        parts.append(json.dumps(headers, ensure_ascii=False))
    if payload is not None:
        parts.append(json.dumps(payload, ensure_ascii=False))
    return " ".join(parts)


def device_body(fingerprint: str, os_name: str) -> dict:
    return {
        "fingerprint": fingerprint,
        "country": "US",
        "os": os_name,
        "app_ver": "1.2.0",
    }


def run(base: str) -> int:
    report = Report()
    register_api = "POST /drama_walker/device/register"
    guest_api = "POST /drama_walker/auth/guest"
    google_api = "POST /drama_walker/auth/oauth/google"
    meta_api = "POST /drama_walker/auth/oauth/meta"
    refresh_api = "POST /drama_walker/auth/refresh"
    me_api = "GET /drama_walker/me"

    body = device_body("rd006-fp-a", "iOS")
    payload, raw, _ = request(base, "POST", "/drama_walker/device/register", body)
    device_id = data_of(payload, "device_id")
    report.add(
        "BE-01",
        "合法指纹注册",
        register_api,
        "用合法设备指纹首次注册",
        "code=0，返回 device_id、registered_at、country、os、app_ver",
        format_request("POST", "/drama_walker/device/register", body, None),
        raw,
        is_ok(payload)
        and device_id != ""
        and data_of(payload, "registered_at") != ""
        and data_of(payload, "country") == "US"
        and data_of(payload, "os") == "iOS"
        and data_of(payload, "app_ver") == "1.2.0",
    )

    body = device_body("rd006-fp-a", "iOS")
    payload, raw, _ = request(base, "POST", "/drama_walker/device/register", body)
    report.add(
        "BE-02",
        "同一指纹再次注册",
        register_api,
        "同一指纹再次注册",
        "code=0，device_id 与 BE-01 相同",
        format_request("POST", "/drama_walker/device/register", body, None),
        raw,
        is_ok(payload) and device_id != "" and data_of(payload, "device_id") == device_id,
    )

    body = device_body("", "iOS")
    payload, raw, _ = request(base, "POST", "/drama_walker/device/register", body)
    report.add(
        "BE-03",
        "指纹为空",
        register_api,
        "指纹为空时拒绝注册",
        "code 非 0",
        format_request("POST", "/drama_walker/device/register", body, None),
        raw,
        is_bad(payload),
    )

    jar = CookieJar()
    body = {"device_id": device_id}
    payload, raw, jar = request(base, "POST", "/drama_walker/auth/guest", body, jar)
    user_id = data_of(payload, "user_id")
    refresh = data_of(payload, "refresh_token")
    report.add(
        "BE-04",
        "游客登录",
        guest_api,
        "已注册设备做游客登录",
        "code=0，返回 user_id、token、refresh_token，Set-Cookie dw_token",
        format_request("POST", "/drama_walker/auth/guest", body, None),
        raw,
        is_ok(payload)
        and user_id != ""
        and data_of(payload, "token") != ""
        and refresh != ""
        and has_cookie(jar, "dw_token"),
    )

    body = {"device_id": device_id}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/guest", body)
    report.add(
        "BE-05",
        "同一设备再次游客登录",
        guest_api,
        "同一设备再次游客登录",
        "code=0，user_id 与 BE-04 相同",
        format_request("POST", "/drama_walker/auth/guest", body, None),
        raw,
        is_ok(payload) and user_id != "" and data_of(payload, "user_id") == user_id,
    )

    body = {"device_id": "dev_missing"}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/guest", body)
    report.add(
        "BE-06",
        "未注册设备登录",
        guest_api,
        "未注册的 device_id 登录",
        "code 非 0",
        format_request("POST", "/drama_walker/auth/guest", body, None),
        raw,
        is_bad(payload),
    )

    payload, raw, _ = request(base, "GET", "/drama_walker/me", jar=jar)
    report.add(
        "BE-13",
        "有效 token 访问 me",
        me_api,
        "携带有效 cookie 访问当前用户",
        "code=0",
        format_request("GET", "/drama_walker/me", None, {"Cookie": "dw_token"}),
        raw,
        is_ok(payload),
    )

    body = {"id_token": "test-google:rd006-sub-a", "device_id": device_id}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/oauth/google", body, jar)
    refresh_after_bind = data_of(payload, "refresh_token")
    report.add(
        "BE-07",
        "Google 首次绑定",
        google_api,
        "游客首次绑定 Google",
        "code=0，account_type=google，user_id 与 BE-04 相同",
        format_request("POST", "/drama_walker/auth/oauth/google", body, None),
        raw,
        is_ok(payload)
        and data_of(payload, "account_type") == "google"
        and user_id != ""
        and data_of(payload, "user_id") == user_id,
    )

    body = device_body("rd006-fp-b", "iOS")
    payload, raw, _ = request(base, "POST", "/drama_walker/device/register", body)
    device_b = data_of(payload, "device_id")
    guest_body = {"device_id": device_b}
    _, _, jar_b = request(base, "POST", "/drama_walker/auth/guest", guest_body)
    body = {"id_token": "invalid", "device_id": device_b}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/oauth/google", body, jar_b)
    report.add(
        "BE-08",
        "Google 令牌无效",
        google_api,
        "Google 令牌无效时不升级账号",
        "code 非 0",
        format_request("POST", "/drama_walker/auth/oauth/google", body, None),
        raw,
        is_bad(payload),
    )

    body = device_body("rd006-fp-c", "Android")
    payload, raw, _ = request(base, "POST", "/drama_walker/device/register", body)
    device_c = data_of(payload, "device_id")
    guest_body = {"device_id": device_c}
    guest_payload, _, jar_c = request(base, "POST", "/drama_walker/auth/guest", guest_body)
    meta_user = data_of(guest_payload, "user_id")
    body = {"id_token": "test-meta:rd006-sub-c", "device_id": device_c}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/oauth/meta", body, jar_c)
    report.add(
        "BE-09",
        "Meta 首次绑定",
        meta_api,
        "游客首次绑定 Meta",
        "code=0，account_type=meta，user_id 不变",
        format_request("POST", "/drama_walker/auth/oauth/meta", body, None),
        raw,
        is_ok(payload)
        and data_of(payload, "account_type") == "meta"
        and meta_user != ""
        and data_of(payload, "user_id") == meta_user,
    )

    body = device_body("rd006-fp-d", "Android")
    payload, raw, _ = request(base, "POST", "/drama_walker/device/register", body)
    device_d = data_of(payload, "device_id")
    guest_body = {"device_id": device_d}
    _, _, jar_d = request(base, "POST", "/drama_walker/auth/guest", guest_body)
    body = {"id_token": "invalid", "device_id": device_d}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/oauth/meta", body, jar_d)
    report.add(
        "BE-10",
        "Meta 令牌无效",
        meta_api,
        "Meta 令牌无效时不升级账号",
        "code 非 0",
        format_request("POST", "/drama_walker/auth/oauth/meta", body, None),
        raw,
        is_bad(payload),
    )

    token_to_refresh = refresh_after_bind or refresh
    body = {"refresh_token": token_to_refresh}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/refresh", body)
    report.add(
        "BE-11",
        "刷新 token",
        refresh_api,
        "使用有效 refresh_token 刷新",
        "code=0，返回新的 token、refresh_token",
        format_request("POST", "/drama_walker/auth/refresh", body, None),
        raw,
        is_ok(payload) and data_of(payload, "token") != "" and data_of(payload, "refresh_token") != "",
    )

    body = {"refresh_token": "invalid"}
    payload, raw, _ = request(base, "POST", "/drama_walker/auth/refresh", body)
    report.add(
        "BE-12",
        "刷新令牌无效",
        refresh_api,
        "refresh_token 无效",
        "code 非 0",
        format_request("POST", "/drama_walker/auth/refresh", body, None),
        raw,
        is_bad(payload),
    )

    headers = {"Cookie": "dw_token=expired"}
    payload, raw, _ = request(base, "GET", "/drama_walker/me", headers=headers)
    report.add(
        "BE-14",
        "过期 token 访问 me",
        me_api,
        "携带过期 token 访问当前用户",
        "code 非 0",
        format_request("GET", "/drama_walker/me", None, headers),
        raw,
        is_bad(payload),
    )

    sys.stdout.write(report.render())
    return 1 if report.failed else 0


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    return run(args.base_url)


if __name__ == "__main__":
    sys.exit(main())
