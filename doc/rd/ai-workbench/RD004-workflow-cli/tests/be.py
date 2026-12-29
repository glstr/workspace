#!/usr/bin/env python3
"""RD004 交付工作流 CLI 化 — 后端 HTTP 接口测试脚本。

使用说明
========

用途：验证 Delivery CLI 改动后，ai-workbench 的两个门禁接口签名不变、对 CLI 输出的解析不受影响。
接口签名不变，依赖的 CLI 输出只增字段，需回归兼容。

覆盖接口（变更：修改）：
  GET  /snow/delivery/detail     门禁详情（BE-01～BE-05）
  POST /snow/delivery/gate/run   运行门禁（BE-06～BE-09）

运行：
  前置：bash futty_golang/scripts/start_all.sh start-be --rebuild（后端监听 :8882）
  python3 doc/rd/ai-workbench/RD004-workflow-cli/tests/be.py --base http://127.0.0.1:8882

参数：
  --base       后端地址，默认取环境变量 BE_BASE，否则 http://127.0.0.1:8882
  --rd-run     跑门禁用的需求目录名，默认 RD002-ai-coding-workbench（停在需求澄清段，不会执行 workflow.env 里的命令）
  --rd-static  只看静态详情的需求目录名，默认 RD004-workflow-cli
  --timeout    单个请求超时秒数，默认 180（跑门禁要执行 npx tsx）

注意：不要把 --rd-run 指向 RD004-workflow-cli。对本 RD 跑门禁会执行本 RD 的 test_be=，也就是本脚本，形成递归。

断言：
  - 外层 error_code、error_msg；
  - 正向跑门禁用例：gate_raw 里 CLI JSON 的 workflow 与 stages 为十段且名称、顺序一致；
    每段 state 属于「通过 / 未通过 / 未开始」；next_action 非空；
    gate_raw 有十个阶段行和「下一动作:」行；未全部通过时含 exit status 2；
  - 反向用例：error_code=400、错误文案，且响应里没有 stages、gate_raw（CLI 未被执行）。

输出：标准输出是测试报告，先「总结」（用例总数、通过数、未通过数、每条用例的名称、接口与是否通过），
再逐条「用例」明细（名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。
无论成功失败都会打印完整报告。

退出码：
  0  全部用例通过
  1  有用例未通过（含服务不可达、响应不是 JSON）
  2  参数错误
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

WORKFLOW10 = ["需求澄清", "需求文档", "需求评审", "技术文档", "技术评审", "执行方案", "代码", "代码评审", "自动化测试", "部署"]
WORKFLOW7 = ["需求文档", "技术文档", "执行方案", "代码", "代码评审", "自动化测试", "部署"]
STATES = {"通过", "未通过", "未开始"}
FEATURES = ["F%02d" % i for i in range(1, 14)]

DETAIL = "GET /snow/delivery/detail"
GATE_RUN = "POST /snow/delivery/gate/run"

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))

# 当前用例最近一次请求与响应，断言失败时报告仍能写出
LAST = {}


class Fail(Exception):
    pass


def check(cond, msg):
    if not cond:
        raise Fail(msg)


def request(base, method, path, query=None, body=None, timeout=180):
    url = base.rstrip("/") + path
    if query:
        url += "?" + urllib.parse.urlencode(query)
    data = None
    headers = {}
    if body is not None:
        data = body.encode("utf-8") if isinstance(body, str) else json.dumps(body, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    desc = "%s %s" % (method, url)
    if body is not None:
        desc += "\nbody: " + (body if isinstance(body, str) else json.dumps(body, ensure_ascii=False))
    LAST["request"] = desc
    try:
        with OPENER.open(req, timeout=timeout) as resp:
            status = resp.status
            raw = resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        status = e.code
        raw = e.read().decode("utf-8", "replace")
    except (urllib.error.URLError, OSError) as e:
        raise Fail("请求失败（服务不可达？）: %s" % e) from None
    LAST["response"] = "HTTP %s\n%s" % (status, raw[:3000])
    try:
        payload = json.loads(raw)
    except ValueError:
        raise Fail("HTTP %s，响应不是 JSON" % status) from None
    LAST["response"] = "HTTP %s\n%s" % (status, summarize(payload))
    return desc, status, payload


def gate_json(gate_raw):
    """与服务一致：从第一个 { 开始取 CLI 的 JSON。"""
    start = gate_raw.find("{")
    check(start >= 0, "gate_raw 里没有 CLI JSON")
    try:
        obj, _ = json.JSONDecoder().raw_decode(gate_raw[start:])
    except ValueError as e:
        raise Fail("gate_raw 里的 CLI JSON 无法解析: %s" % e) from None
    return obj


def assert_gate(payload):
    """正向跑门禁的公共断言，返回 CLI JSON。"""
    check(payload.get("error_code") == 0, "error_code=%r，期望 0（error_msg=%r）" % (payload.get("error_code"), payload.get("error_msg")))
    check(payload.get("workflow") == WORKFLOW7, "响应 workflow=%r，期望 Go 侧七段" % payload.get("workflow"))
    raw = payload.get("gate_raw") or ""
    check(raw, "响应没有 gate_raw，CLI 未执行")
    cli = gate_json(raw)
    check(cli.get("workflow") == WORKFLOW10, "CLI workflow=%r，期望十段且顺序一致" % cli.get("workflow"))
    stages = cli.get("stages") or []
    names = [s.get("name") for s in stages]
    check(names == WORKFLOW10, "CLI stages 名称=%r，期望十段且顺序一致" % names)
    bad = [(s.get("name"), s.get("state")) for s in stages if s.get("state") not in STATES]
    check(not bad, "CLI stages 有非法 state: %r" % bad)
    check(str(cli.get("next_action") or "").strip(), "CLI next_action 为空")
    lines = raw.splitlines()
    missing = [n for n in WORKFLOW10 if not any(l.startswith(n) for l in lines)]
    check(not missing, "gate_raw 缺阶段行: %r" % missing)
    check(any(l.startswith("下一动作:") for l in lines), "gate_raw 没有「下一动作:」行")
    if cli.get("all_passed") is False:
        check("exit status 2" in raw, "未全部通过但 gate_raw 不含 exit status 2")
    check(payload.get("stages"), "响应 stages 为空")
    check(str(payload.get("next_action") or "").strip(), "响应 next_action 为空")
    return cli


def assert_param_error(payload, msg):
    check(payload.get("error_code") == 400, "error_code=%r，期望 400" % payload.get("error_code"))
    check(msg in str(payload.get("error_msg") or ""), "error_msg=%r，期望含「%s」" % (payload.get("error_msg"), msg))
    check("stages" not in payload, "参数错误时响应不应有 stages")
    check("gate_raw" not in payload, "参数错误时响应不应有 gate_raw（CLI 不应执行）")


def summarize(payload):
    out = dict(payload)
    for k in ("progress_markdown", "requirement_markdown"):
        if isinstance(out.get(k), str) and len(out[k]) > 200:
            out[k] = out[k][:200] + "…（已截断，共 %d 字）" % len(payload[k])
    if isinstance(out.get("gate_raw"), str) and len(out["gate_raw"]) > 3000:
        out["gate_raw"] = out["gate_raw"][:3000] + "…（已截断）"
    return json.dumps(out, ensure_ascii=False, indent=2)


def build_cases(args):
    shared = {}

    def be01():
        desc, status, p = request(args.base, "GET", "/snow/delivery/detail", {"id": args.rd_static}, timeout=args.timeout)
        check(p.get("error_code") == 0, "error_code=%r，期望 0（error_msg=%r）" % (p.get("error_code"), p.get("error_msg")))
        check(p.get("id") == args.rd_static, "id=%r，期望 %s" % (p.get("id"), args.rd_static))
        check(p.get("workflow") == WORKFLOW7, "workflow=%r，期望 Go 侧七段" % p.get("workflow"))
        fids = p.get("feature_ids") or []
        lack = [f for f in FEATURES if f not in fids]
        check(not lack, "feature_ids 缺 %r" % lack)
        check((p.get("documents") or {}).get("requirement") is True, "documents.requirement 不是 true")
        check("gate_raw" not in p, "未带 run 时不应有 gate_raw")
        return desc, status, p

    def be02():
        desc, status, p = request(args.base, "GET", "/snow/delivery/detail", {"id": args.rd_run, "run": "1"}, timeout=args.timeout)
        cli = assert_gate(p)
        shared["be02"] = [(s.get("name"), s.get("state")) for s in cli.get("stages") or []]
        return desc, status, p

    def be03():
        desc, status, p = request(args.base, "GET", "/snow/delivery/detail", timeout=args.timeout)
        assert_param_error(p, "id 非法")
        return desc, status, p

    def be04():
        desc, status, p = request(args.base, "GET", "/snow/delivery/detail", {"id": "../etc", "run": "1"}, timeout=args.timeout)
        assert_param_error(p, "id 非法")
        return desc, status, p

    def be05():
        desc, status, p = request(args.base, "GET", "/snow/delivery/detail", {"id": "RD999-not-exist", "run": "1"}, timeout=args.timeout)
        assert_param_error(p, "需求目录不存在")
        return desc, status, p

    def be06():
        desc, status, p = request(args.base, "POST", "/snow/delivery/gate/run", body={"id": args.rd_run}, timeout=args.timeout)
        cli = assert_gate(p)
        got = [(s.get("name"), s.get("state")) for s in cli.get("stages") or []]
        if "be02" in shared:
            check(got == shared["be02"], "十段 name/state 与 BE-02 不一致：%r vs %r" % (got, shared["be02"]))
        return desc, status, p

    def be07():
        desc, status, p = request(args.base, "POST", "/snow/delivery/gate/run", {"id": args.rd_run}, timeout=args.timeout)
        check(p.get("error_code") == 0, "error_code=%r，期望 0（error_msg=%r）" % (p.get("error_code"), p.get("error_msg")))
        cli = gate_json(p.get("gate_raw") or "")
        names = [s.get("name") for s in cli.get("stages") or []]
        check(names == WORKFLOW10, "CLI stages 名称=%r，期望十段且顺序一致" % names)
        return desc, status, p

    def be08():
        desc, status, p = request(args.base, "POST", "/snow/delivery/gate/run", body={}, timeout=args.timeout)
        assert_param_error(p, "id 非法")
        return desc, status, p

    def be09():
        desc, status, p = request(args.base, "POST", "/snow/delivery/gate/run", body={"id": "rd002"}, timeout=args.timeout)
        assert_param_error(p, "id 须为 RDxxx-name 目录名")
        return desc, status, p

    return [
        ("BE-01", "门禁详情静态模式", DETAIL,
         "id=%s，不带 run：现有功能静态详情不受影响" % args.rd_static,
         "error_code=0；id 相同；workflow 为 Go 侧七段；feature_ids 含 F01～F13；documents.requirement=true；无 gate_raw", be01),
        ("BE-02", "门禁详情执行 CLI status", DETAIL,
         "id=%s&run=1：服务执行 CLI status 并解析" % args.rd_run,
         "error_code=0；gate_raw 的 CLI JSON 十段名称与顺序一致、state 合法、next_action 非空；有十个阶段行和「下一动作:」；未全部通过时含 exit status 2", be02),
        ("BE-03", "门禁详情缺 id", DETAIL, "不带 id",
         "error_code=400，error_msg 含「id 非法」；无 stages、gate_raw", be03),
        ("BE-04", "门禁详情路径穿越", DETAIL, "id=../etc&run=1",
         "error_code=400，error_msg 含「id 非法」；无 gate_raw", be04),
        ("BE-05", "门禁详情目录不存在", DETAIL, "id=RD999-not-exist&run=1",
         "error_code=400，error_msg 含「需求目录不存在」；无 gate_raw", be05),
        ("BE-06", "运行门禁 body 传 id", GATE_RUN, 'JSON body {"id":"%s"}' % args.rd_run,
         "断言同 BE-02；十段 name、state 与 BE-02 一致", be06),
        ("BE-07", "运行门禁 query 传 id", GATE_RUN, "body 为空，id=%s 放在 query" % args.rd_run,
         "error_code=0；gate_raw 的 CLI JSON 为十段且顺序一致", be07),
        ("BE-08", "运行门禁缺 id", GATE_RUN, "body {}，无 query",
         "error_code=400，error_msg 含「id 非法」；无 gate_raw", be08),
        ("BE-09", "运行门禁 id 格式不符", GATE_RUN, 'body {"id":"rd002"}',
         "error_code=400，error_msg 含「id 须为 RDxxx-name 目录名」", be09),
    ]


def main():
    parser = argparse.ArgumentParser(description="RD004 后端 HTTP 接口测试")
    parser.add_argument("--base", default=os.environ.get("BE_BASE", "http://127.0.0.1:8882"))
    parser.add_argument("--rd-run", default="RD002-ai-coding-workbench")
    parser.add_argument("--rd-static", default="RD004-workflow-cli")
    parser.add_argument("--timeout", type=float, default=180)
    args = parser.parse_args()
    if args.rd_run == "RD004-workflow-cli":
        parser.error("--rd-run 不能是 RD004-workflow-cli（会递归执行本脚本）")

    results = []
    for cid, name, api, scene, expect, fn in build_cases(args):
        LAST.clear()
        ok, err = False, ""
        try:
            fn()
            ok = True
        except Fail as e:
            err = str(e)
        except Exception as e:  # noqa: BLE001 报告必须打完
            err = "脚本异常: %r" % e
        results.append({"id": cid, "name": name, "api": api, "scene": scene, "expect": expect,
                        "request": LAST.get("request", ""), "response": LAST.get("response", ""),
                        "ok": ok, "error": err})

    passed = sum(1 for r in results if r["ok"])
    out = ["# 测试报告", "", "## 总结", "",
           "- 服务地址: %s" % args.base,
           "- 用例总数: %d" % len(results),
           "- 通过: %d" % passed,
           "- 未通过: %d" % (len(results) - passed), ""]
    for r in results:
        out.append("- %s %s | %s | %s" % (r["id"], r["name"], r["api"], "通过" if r["ok"] else "未通过"))
    out += ["", "## 用例", ""]
    for r in results:
        out += ["### %s %s" % (r["id"], r["name"]),
                "",
                "- 名称: %s" % r["name"],
                "- 测试接口: %s" % r["api"],
                "- 测试场景: %s" % r["scene"],
                "- 测试预期: %s" % r["expect"],
                "- 请求内容:", "", "```", r["request"] or "（请求未发出）", "```",
                "- 返回结果:", "", "```", r["response"] or "（无响应）", "```"]
        if r["ok"]:
            out.append("- 是否通过: 通过")
        else:
            out.append("- 是否通过: 未通过（%s）" % r["error"])
        out.append("")
    sys.stdout.write("\n".join(out) + "\n")
    sys.stdout.flush()
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
