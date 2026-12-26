# RD009 需求文档索引 — 首页重构

## 1. 文档清单

| 文档 | 链接 | 说明 |
|------|------|------|
| 需求澄清 | [clarification.md](./clarification.md) | 提出人、背景、项目、具体内容、边界 |
| 产品需求文档 | [requirement.md](./requirement.md) | 背景、场景、功能、交互、验收 |
| 需求评审 | [requirement-review.json](./requirement-review.json) | glstr 已确认 |
| 技术设计文档 | [tech-design.md](./tech-design.md) | 架构、改动点、接口、测试方案 |
| 测试 Case | [test-cases.md](./test-cases.md) | 场景、步骤、预期、完成情况 |
| 后端脚本 | [tests/be.py](./tests/be.py) | HTTP 用例，本阶段只落盘 |
| 进度 | [progress.md](./progress.md) | 十段门禁通过后回填；16/16 已完成 |
| 本索引 | [rd-RD009-home-refactor-index.md](./rd-RD009-home-refactor-index.md) | |
| 工作流上下文 | [workflow-context.md](./workflow-context.md) | 续跑入口，不是四件套 |

设计稿 / raw 快照等外部资料：（评审后补充）

## 2. 变更记录

| 日期 | 版本 | 修改人 | 变更说明 |
|------|------|--------|----------|
| 2026-12-26 | v0.1 | glstr | 初始创建：澄清文档与需求文档 |
| 2026-12-26 | v0.2 | glstr | 需求评审通过；补技术设计、测试 Case 与 HTTP 脚本 |
| 2026-12-26 | v0.3 | glstr | 登记到 rd-index.md 与 drama_walker-index.md |
| 2026-12-26 | v0.4 | glstr | 补测剩余 Case 并勾完 progress D2 |
