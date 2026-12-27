# AI 工作台（ai-workbench）后端代码清单

Skill 管理、AI Coding 门禁工作台、第二大脑/知识笔记。本目录与 `doc/rd/ai-workbench/`、`back_end/projects/ai-workbench/` 同名对齐。代码路径相对 `futty_golang/`，`workflow/` 与 `doc/` 在 workspace 根。

## 1. 边界

- **属于本领域**：下表中的后端业务能力。
- **不属于本领域**：Web 页面见 [front_end/snow_world/ai-workbench](../../../../front_end/snow_world/ai-workbench/index-domain-front_end-snow_world-ai-workbench.md)；跨分类复用能力见 [common](../../common/index-domain-back_end-snow_world-common.md)。仓库级 Agent 交付门禁（CLI 真源、RD vs Scratch）见 [spec-ai-delivery.md](../../../../../main/spec-ai-delivery.md)，本领域只描述工作台产品能力。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/ai-workbench/` | delivery / skill / secondbrain |
| `workflow/` | 门禁 CLI（workspace 根目录） |
| `doc/rd/ai-workbench/` | 本分类 RD |
