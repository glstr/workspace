# AI 交付（仓库级规则）

Agent 把需求从文档做到部署就绪时，遵守本页。工作台页面、Skill 管理、第二大脑的领域说明见 [domain/ai-workbench](../domain/ai-workbench/knowledge-domain-ai-workbench-index.md)。术语以仓库根 [GLOSSARY.md](../../../GLOSSARY.md) 为准。

## 1. 真源

只有 **Delivery CLI**（`scripts/delivery_workflow`）判定每个 **Delivery Gate** 是否通过。`/ai-coding` 静态预览、Go 未执行命令的摘要、Agent 自述都不算 **All Passed**。见 [ADR-0001](../../../docs/adr/0001-delivery-cli-is-sole-gate-truth.md)。

**All Passed** 表示部署就绪检查过，不等于已合默认分支，不等于生产已发布。

## 2. 默认入口

1. 已有 **RD** 目录：先跑 `npx --yes tsx scripts/delivery_workflow/src/cli.ts next <需求目录>`，只做 JSON 里 `next_action` 指向的阶段。
2. 还没有 RD：走 `rd-workflow` 开目录、写需求骨架。
3. 迷路再用 **Ask Matt**；要实跑证据或剧本再用 **Poteto Mode**。Skill 不能代替 CLI。
4. 默认单 Agent。同仓冲突或明确并行时再 worktree / Poteto 并行 / HAR。

操作细节见 Skill [delivery-workflow](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/delivery-workflow/SKILL.md)。

## 3. RD 与 Scratch Work

| 层 | 路径 | 角色 |
|----|------|------|
| **RD** | `doc/rd/<分类>/RD…/` | 正式交付真源（四件套 + `workflow.env` / `cr.json`） |
| **Scratch Work** | `.scratch/<feature>/` | 单次 Agent 施工（spec / tickets / wayfinder），可丢弃 |

Scratch 结论须人确认后再并回 RD。禁止用 Scratch 票冒充门禁通过。Tracker 约定见 [docs/agents/issue-tracker.md](../../../docs/agents/issue-tracker.md)。

## 4. 七段门禁

顺序短路：需求文档 → 技术文档 → 执行方案 → 代码 → 代码评审 → 自动化测试 → 部署。前一段未通过，后一段是「未开始」。部署只在前面六段都通过之后执行。

同一阶段第 1 次未通过：CLI 写出原因，并要求回到**上一段**重做，然后再进入本段。同一阶段连续第 2 次仍未通过：停止自动回退，人工决定从哪一段重新开始（`next` 的 `needs_human=true`）。人工重开前执行 `reset-retry <需求目录>` 清掉 `.gate-attempts.json`。`status` 只查看，不累计次数。

| 阶段 | 通过条件 |
|------|----------|
| 需求文档 | 有 `requirement.md`、验收、功能编号，以及**用户动线**和一张动线图（mermaid `flowchart`） |
| 技术文档 | 覆盖每个功能编号。**整体架构**含架构图（mermaid `flowchart`/`graph`）和功能流程时序图（`sequenceDiagram`）。另有**详细设计**：写清前后端落点、关键技术细节与风险、全部修改点；有多个方案时对比优劣并写明最终选择。**接口**有请求参数、返回参数和示例，并标明新增或修改。**数据模型**含索引和相关查询语句。**测试方案**含前端浏览器操作的关键流程。**后端测试**列出全部用例：每个新增接口、每个修改接口都有正向 case 和反向 case。HTTP 接口测试脚本（`tests/be.py`，Python，脚本内写使用说明）在本阶段落盘，包含全部用例编号，并发起请求、对返回参数做断言。本阶段不执行脚本 |
| 执行方案 | `progress.md` 按每个 F 分组，组内有 `- [ ]` / `- [x]`。写文档阶段不把 F 勾成完成 |
| 代码 | `workflow.env` 的 `code=` 路径存在；路径落在知识库允许的目录，Go 代码不进 `dal/` 或顶层 `service/`；路径文件名必须出现在技术文档的设计里 |
| 代码评审 | 使用 **code-review** skill。`cr.json` 为 `{"status":"approved","skill":"code-review","blocking":[]}`。`blocking` 非空即未通过。写码 Agent 不得自评。`cr_skip=1` 仅存量 |
| 自动化测试 | `test_fe=` 与 `test_be=` 各自指向已落盘脚本，并真实执行到退出码 0。`test_be=` 指向技术文档阶段的 Python HTTP 脚本，且脚本包含全部 `BE-` 用例。前端脚本覆盖设计里的浏览器操作流程，后端脚本覆盖 HTTP 接口并对返回参数断言。后端标准输出是测试报告：总结在前（全部用例的总数、通过数、未通过数），明细在后（每条含名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。失败原因写在命令输出里，CLI 带回 `原因:` 和 `test_report` |
| 部署 | `release=` 就绪检查退出码 0。这是部署就绪，不是合入默认分支，也不是生产发布 |

`progress.md` 的 F 勾选：七段 All Passed 之后再勾。改 Delivery CLI 本身时，用 `test_fe=` / `test_be=` 跑 `self-test`。

## 5. 工作台

`/ai-coding` 只展示状态并触发 CLI（如 `POST /snow/delivery/gate/run`）。实现落在 `projects/ai-workbench` 与前端工作台页面，领域边界见 domain overview。
