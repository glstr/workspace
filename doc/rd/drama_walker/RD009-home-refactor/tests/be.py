#!/usr/bin/env python3
"""RD009 首页重构的 HTTP 接口测试。

使用说明
--------
前置：drama_walker 后端已启动，缺省监听 http://127.0.0.1:8883。

执行（在仓库根目录）::

    python3 doc/rd/drama_walker/RD009-home-refactor/tests/be.py
    python3 doc/rd/drama_walker/RD009-home-refactor/tests/be.py --base-url http://127.0.0.1:8883

参数：

    --base-url      服务根地址，缺省 http://127.0.0.1:8883
                    也可设环境变量 BASE_URL；同时给出时以 --base-url 为准

脚本按 BE-01 至 BE-09 请求修改后的目录列表 GET /drama_walker/catalog/list，
覆盖不传分页参数的全量兼容、按 heat 分页、类型过滤，以及非法 sort/offset/limit
的正向与反向用例，并跑 RG-01、RG-02 回归。可重复执行。

标准输出是一份测试报告：前面是全部用例的总结（用例总数、通过数、未通过数，
以及每条用例的名称、接口和是否通过），后面是每条用例的明细（名称、测试接口、
测试场景、测试预期、请求内容、返回结果、是否通过）。

退出码：全部通过为 0；任一断言未通过为 1；参数错误为 2。

只使用 Python 3 标准库，不需要额外安装包。本阶段落盘后由自动化测试阶段执行。
对返回参数做断言，不断言内部实现。
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

LIST_PATH = "/drama_walker/catalog/list"
SEARCH_PATH = "/drama_walker/search"
DETAIL_PATH = "/drama_walker/catalog/detail"


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="RD009 HTTP 接口测试（BE-01 至 BE-09，回归 RG-01、RG-02）",
        epilog="使用说明见本文件开头的文档字符串。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--base-url", default=os.environ.get("BASE_URL", "http://127.0.0.1:8883"))
    return parser.parse_args(argv)


class Resp:
    def __init__(self, payload: dict, raw: str, status: int) -> None:
        self.payload = payload
        self.raw = raw
        self.status = status

    @property
    def error_code(self) -> object:
        return self.payload.get("error_code")

    def ok(self) -> bool:
        return self.error_code in (0, "0")

    def items(self) -> list:
        value = self.payload.get("items")
        return value if isinstance(value, list) else []


def request(base: str, method: str, path: str) -> Resp:
    url = base.rstrip("/") + path
    req = urllib.request.Request(url, headers={"Accept": "application/json"}, method=method)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    status = 0
    try:
        with opener.open(req, timeout=20) as resp:
            raw_bytes = resp.read()
            status = resp.status
    except urllib.error.HTTPError as exc:
        raw_bytes = exc.read()
        status = exc.code
    except (urllib.error.URLError, OSError) as exc:
        reason = getattr(exc, "reason", exc)
        return Resp({"error_code": "unreachable", "error_msg": str(reason)}, f"请求失败: {reason}", 0)
    raw = raw_bytes.decode("utf-8", "replace")
    try:
        parsed = json.loads(raw) if raw else {}
    except json.JSONDecodeError:
        parsed = {"error_code": "bad", "error_msg": raw}
    if not isinstance(parsed, dict):
        parsed = {"error_code": "bad", "error_msg": raw}
    return Resp(parsed, raw, status)


def with_query(path: str, params: dict[str, str]) -> str:
    if not params:
        return path
    return path + "?" + urllib.parse.urlencode(params)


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


def item_ok(item: object) -> bool:
    if not isinstance(item, dict):
        return False
    return all(item.get(key) not in (None, "") for key in ("id", "type", "title", "cover_url")) and item.get("heat") is not None


def heats_desc(items: list) -> bool:
    heats = []
    for item in items:
        if not isinstance(item, dict):
            return False
        try:
            heats.append(int(item.get("heat")))
        except (TypeError, ValueError):
            return False
    return heats == sorted(heats, reverse=True)


def ids_of(items: list) -> list[str]:
    out = []
    for item in items:
        if isinstance(item, dict):
            out.append(str(item.get("id") or ""))
    return out


def run(args: argparse.Namespace) -> int:
    base = args.base_url.rstrip("/")
    report = Report()
    api = f"GET {LIST_PATH}"

    full = request(base, "GET", LIST_PATH)
    full_items = full.items()
    heat_sorted = sorted(
        [item for item in full_items if isinstance(item, dict)],
        key=lambda item: (-int(item.get("heat") or 0),),
    )

    report.add(
        "BE-01",
        "不传分页参数仍返回全量目录",
        api,
        "不传 sort、offset、limit 读取目录",
        "error_code=0；items 为非空数组；条数等于 total；每条含 id、type、title、cover_url、heat",
        f"GET {LIST_PATH}",
        full.raw.strip(),
        full.ok()
        and len(full_items) > 0
        and int(full.payload.get("total") or len(full_items)) == len(full_items)
        and all(item_ok(item) for item in full_items),
    )

    popular_q = {"sort": "heat", "offset": "0", "limit": "9"}
    popular = request(base, "GET", with_query(LIST_PATH, popular_q))
    popular_items = popular.items()
    expected_popular = ids_of(heat_sorted[:9])
    report.add(
        "BE-02",
        "按热度取 popular 前 9 条",
        api,
        "sort=heat、offset=0、limit=9 读取 popular 段",
        "error_code=0；items 最多 9 条；heat 降序；id 等于全量按 heat 降序后的前 9 条",
        f"GET {with_query(LIST_PATH, popular_q)}",
        popular.raw.strip(),
        popular.ok()
        and 0 < len(popular_items) <= 9
        and heats_desc(popular_items)
        and ids_of(popular_items) == expected_popular,
    )

    feed_q = {"sort": "heat", "offset": "9", "limit": "2"}
    feed = request(base, "GET", with_query(LIST_PATH, feed_q))
    feed_items = feed.items()
    expected_feed = ids_of(heat_sorted[9:11])
    popular_ids = set(ids_of(popular_items))
    report.add(
        "BE-03",
        "feed 首批不与 popular 重复",
        api,
        "sort=heat、offset=9、limit=2 读取 feed 首批",
        "error_code=0；items 的 id 不与前 9 条重复；等于全量热度序的第 10～11 条",
        f"GET {with_query(LIST_PATH, feed_q)}",
        feed.raw.strip(),
        feed.ok()
        and ids_of(feed_items) == expected_feed
        and popular_ids.isdisjoint(set(ids_of(feed_items))),
    )

    video_q = {"type": "video"}
    video = request(base, "GET", with_query(LIST_PATH, video_q))
    video_items = video.items()
    expected_video = [item for item in full_items if isinstance(item, dict) and item.get("type") == "video"]
    report.add(
        "BE-04",
        "只传 type 仍返回该类型全量",
        api,
        "只传 type=video、不传分页参数",
        "error_code=0；items 全部 type=video；条数等于该类型全量",
        f"GET {with_query(LIST_PATH, video_q)}",
        video.raw.strip(),
        video.ok()
        and len(video_items) == len(expected_video)
        and all(isinstance(item, dict) and item.get("type") == "video" for item in video_items),
    )

    total = int(full.payload.get("total") or len(full_items) or 0)
    overflow_q = {"sort": "heat", "offset": str(total + 5), "limit": "2"}
    overflow = request(base, "GET", with_query(LIST_PATH, overflow_q))
    report.add(
        "BE-05",
        "offset 超出总数返回空列表",
        api,
        "offset 大于 total",
        "error_code=0；items 为空数组；has_more=false",
        f"GET {with_query(LIST_PATH, overflow_q)}",
        overflow.raw.strip(),
        overflow.ok() and overflow.items() == [] and overflow.payload.get("has_more") in (False, "false", 0),
    )

    bad_limit_q = {"limit": "abc"}
    bad_limit = request(base, "GET", with_query(LIST_PATH, bad_limit_q))
    report.add(
        "BE-06",
        "非法 limit 被拒绝",
        api,
        "limit=abc",
        "error_code=400；error_msg 含参数无效",
        f"GET {with_query(LIST_PATH, bad_limit_q)}",
        bad_limit.raw.strip(),
        (not bad_limit.ok())
        and bad_limit.error_code in (400, "400")
        and "参数无效" in str(bad_limit.payload.get("error_msg") or ""),
    )

    bad_offset_q = {"offset": "-1"}
    bad_offset = request(base, "GET", with_query(LIST_PATH, bad_offset_q))
    report.add(
        "BE-07",
        "非法 offset 被拒绝",
        api,
        "offset=-1",
        "error_code=400；error_msg 含参数无效",
        f"GET {with_query(LIST_PATH, bad_offset_q)}",
        bad_offset.raw.strip(),
        (not bad_offset.ok())
        and bad_offset.error_code in (400, "400")
        and "参数无效" in str(bad_offset.payload.get("error_msg") or ""),
    )

    bad_sort_q = {"sort": "title"}
    bad_sort = request(base, "GET", with_query(LIST_PATH, bad_sort_q))
    report.add(
        "BE-08",
        "非法 sort 被拒绝",
        api,
        "sort=title",
        "error_code=400；error_msg 含参数无效",
        f"GET {with_query(LIST_PATH, bad_sort_q)}",
        bad_sort.raw.strip(),
        (not bad_sort.ok())
        and bad_sort.error_code in (400, "400")
        and "参数无效" in str(bad_sort.payload.get("error_msg") or ""),
    )

    zero_limit_q = {"limit": "0"}
    zero_limit = request(base, "GET", with_query(LIST_PATH, zero_limit_q))
    report.add(
        "BE-09",
        "limit=0 被拒绝",
        api,
        "limit=0",
        "error_code=400；error_msg 含参数无效",
        f"GET {with_query(LIST_PATH, zero_limit_q)}",
        zero_limit.raw.strip(),
        (not zero_limit.ok())
        and zero_limit.error_code in (400, "400")
        and "参数无效" in str(zero_limit.payload.get("error_msg") or ""),
    )

    search = request(base, "GET", with_query(SEARCH_PATH, {"q": "夜班"}))
    search_items = search.items()
    report.add(
        "RG-01",
        "现有搜索仍能按剧名命中",
        f"GET {SEARCH_PATH}",
        "用关键词「夜班」走现有搜索",
        "error_code=0；items 至少 1 条，标题含夜班",
        f"GET {with_query(SEARCH_PATH, {'q': '夜班'})}",
        search.raw.strip(),
        search.ok()
        and len(search_items) >= 1
        and any(isinstance(item, dict) and "夜班" in str(item.get("title") or "") for item in search_items),
    )

    detail = request(base, "GET", with_query(DETAIL_PATH, {"type": "video", "id": "v_night_shift"}))
    item = detail.payload.get("item") if isinstance(detail.payload.get("item"), dict) else {}
    report.add(
        "RG-02",
        "现有目录详情仍可读取",
        f"GET {DETAIL_PATH}",
        "读取一条现有视频详情",
        "error_code=0；item.id 为 v_night_shift",
        f"GET {with_query(DETAIL_PATH, {'type': 'video', 'id': 'v_night_shift'})}",
        detail.raw.strip(),
        detail.ok() and str(item.get("id") or "") == "v_night_shift",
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
