# 工作流上下文

- 需求目录：`doc/rd/drama_walker/RD006-device-auth/`
- 更新时间：2026-12-13 23:50
- 最近命令：`npx --yes tsx futty_golang/scripts/delivery_workflow/src/cli.ts status doc/rd/drama_walker/RD006-device-auth`
- 下一步：七段已 All Passed：开发分支已推到远端，并已合入 master/main。不等于已上线。
- 开发分支：`feat/rd006-device-auth`（workspace 与 futty_golang）
- 需要人工：否

## 进展

| 阶段 | 状态 | 说明 |
|------|------|------|
| 需求文档 | 通过 | |
| 技术文档 | 通过 | |
| 执行方案 | 通过 | F01–F04 已在 All Passed 后勾选 |
| 代码 | 通过 | |
| 代码评审 | 通过 | `cr-report.md` 无阻塞意见，`cr.json` approved |
| 自动化测试 | 通过 | `deploy_local=` 复用 `scripts/start_all.sh` 重编启动；前端 4 条、后端 14 条全部通过 |
| 部署 | 通过 | 两仓 `feat/rd006-device-auth` 已推到远端，并已合入 futty_golang master、workspace main |

## 上下文文件

| 用途 | 路径 | 说明 |
|------|------|------|
| 需求 | `doc/rd/drama_walker/RD006-device-auth/requirement.md` | |
| 技术 | `doc/rd/drama_walker/RD006-device-auth/tech-design.md` | |
| 进度 | `doc/rd/drama_walker/RD006-device-auth/progress.md` | 本轮勾选 |
| 测试 Case | `doc/rd/drama_walker/RD006-device-auth/test-cases.md` | |
| 后端脚本 | `doc/rd/drama_walker/RD006-device-auth/tests/be.py` | 由 workflow.env 指向 :8883 |
| 前端脚本 | `doc/rd/drama_walker/RD006-device-auth/tests/fe.sh` | 本轮新增，无头 Chrome 走登录页 |
| 门禁命令 | `doc/rd/drama_walker/RD006-device-auth/workflow.env` | 含 `deploy_local=`；本轮 `release=` 换成 `deploy=` |
| 评审报告 | `doc/rd/drama_walker/RD006-device-auth/cr-report.md` | |
| 评审证据 | `doc/rd/drama_walker/RD006-device-auth/cr.json` | |
| 本文件 | `doc/rd/drama_walker/RD006-device-auth/workflow-context.md` | 续跑入口 |

## 本轮

- 做了：工作流的部署段改为「开发分支推到远端并合入默认分支」，CLI 按 `deploy=<仓库> <分支>` 校验。两个仓库的开发分支已补推到远端，部署段通过。
- 未决：工作流本身的改动（CLI、Skill、知识库）还没提交。
