# 工作流上下文

- 需求目录：`doc/rd/ai-workbench/RD004-workflow-cli/`
- 更新时间：2026-12-30 03:43
- 最近命令：`npx --yes tsx workflow/src/cli.ts context doc/rd/ai-workbench/RD004-workflow-cli --report /tmp/rd004-next2-report.json`
- 下一步：十段都已通过：开发分支已推到远端并合入默认分支（生产发布须人工确认）
- 工作树：无，主工作区
- 开发分支：`feat-workflow-cli`（workspace 与 futty_golang 同名）
- 需要人工：否

## 进展

| 阶段 | 状态 | 说明 |
|------|------|------|
| 需求澄清 | 通过 |  |
| 需求文档 | 通过 |  |
| 需求评审 | 通过 | 需求评审已由 glstr 确认 |
| 技术文档 | 通过 |  |
| 技术评审 | 通过 | 需求澄清未开启技术评审 |
| 执行方案 | 通过 |  |
| 代码 | 通过 |  |
| 代码评审 | 通过 | code-review skill，无阻塞项 |
| 自动化测试 | 通过 | 前端与后端测试脚本通过 |
| 部署 | 通过 | 开发分支已推到远端并合入默认分支: futty_golang@feat-workflow-cli .@feat-workflow-cli（≠ 生产发布） |

## 上下文文件

下一轮先读这些路径，再做「下一步」那一段。路径相对仓库根。只列已经存在、且下一轮必须读的文件。本轮改过的文件在说明列写明。

| 用途 | 路径 | 说明 |
|------|------|------|
| 澄清 | `doc/rd/ai-workbench/RD004-workflow-cli/clarification.md` |  |
| 需求 | `doc/rd/ai-workbench/RD004-workflow-cli/requirement.md` |  |
| 需求评审 | `doc/rd/ai-workbench/RD004-workflow-cli/requirement-review.json` |  |
| 技术 | `doc/rd/ai-workbench/RD004-workflow-cli/tech-design.md` |  |
| 进度 | `doc/rd/ai-workbench/RD004-workflow-cli/progress.md` |  |
| 测试 Case | `doc/rd/ai-workbench/RD004-workflow-cli/test-cases.md` |  |
| 后端脚本 | `doc/rd/ai-workbench/RD004-workflow-cli/tests/be.py` |  |
| 门禁命令 | `doc/rd/ai-workbench/RD004-workflow-cli/workflow.env` | 本轮加了 deploy_local、test_fe、test_be |
| 评审报告 | `doc/rd/ai-workbench/RD004-workflow-cli/cr-report.md` |  |
| 评审证据 | `doc/rd/ai-workbench/RD004-workflow-cli/cr.json` |  |
| 本文件 | `doc/rd/ai-workbench/RD004-workflow-cli/workflow-context.md` | 续跑入口 |

## 本轮

- 做了：修了 snow_world 三份页面的存量 tsc；技术文档补 C21～C23；代码评审重做且无阻塞；前端脚本补 FE-06、FE-07。`feat-workflow-cli` 已推送并合入默认分支。十段通过后勾了 progress 与 test-cases，更新了 `doc/knowledge/base/manifest-codebase.md` 的门禁 CLI 一行，并已提交合入。最近一次 `next` 退出码 0，十段通过。
- 未决：progress 67/71，未完成 A1、A8、N7、Q10。test-cases 34/43，未通过或未测的是 TC-F01-03、TC-F05-03、TC-F07-03、TC-F10-02、TC-F12-01、TC-R-01、TC-R-04、TC-R-07、TC-C-01。用户本地的 `.gitignore`、`GLOSSARY.md`、`InteractiveMap/data/` 仍未提交。本文件这次改动若尚未提交，下一轮部署时一并带上。
