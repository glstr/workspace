# 整体概念清单

本文件收录跨产品项目的总概念，以及交付工作流术语。领域专有概念写在对应 `domain/<代码端>/<产品线>/<主题>/` 下，不在此重复展开。

## 1. 产品项目

| 概念 | 含义 |
|------|------|
| snow_world | 作品墙门户及附属工具能力（手账、AI 工作台、数据展示、情报等） |
| drama | 内容分发 / 制作 / 变现（walker、operations、maker、seller） |
| minigame | 小游戏产品线（含微信小游戏与 `minigame/` 工程） |

领域怎么按代码端和产品线划分，见 [manifest-domain.md](./manifest-domain.md)。

## 2. 仓库落点（总览）

| 概念 | 含义 |
|------|------|
| front_end | Web 前端工程根 |
| back_end | Go 后端工程根（application / projects / infra） |
| ios_app | 原生 iOS 工程根 |
| doc/knowledge | 知识库：main / base / domain；自身规范是根目录 spec-knowledge.md |
| doc/rd | 需求四件套，不按知识库正文目录归类 |

## 3. 后端总分层（概念）

| 概念 | 含义 |
|------|------|
| application | 可独立启动的 HTTP/进程入口，只做组装与路由 |
| projects | 按业务分类的 handler → service → repo |
| infra | 存储 client、日志、配置等横切能力 |

细则见 [spec-code-packaging.md](../domain/back_end/base/spec-code-packaging.md)。模块划分见 [back_end 代码清单](../domain/back_end/base/manifest-codebase.md)，分层见 [spec-architecture.md](../domain/back_end/base/spec-architecture.md)。

## 4. 交付工作流术语

Agent 提到这些概念时用「术语」列的词，不用「不要说成」列里的说法。门禁规则见 [spec-ai-delivery.md](./spec-ai-delivery.md)。

| 术语 | 含义 | 不要说成 |
|------|------|----------|
| Delivery Gate（交付门禁） | 交付流程十段中的一段：需求澄清、需求文档、需求评审、技术文档、技术评审、执行方案、代码、代码评审、自动化测试、部署。是否通过只看 Delivery CLI。本段通过就进入下一段；失败时 CLI 给出导致失败的阶段 `cause_stage`，从那一段重做；同一阶段以同一原因连续第二次失败，停下由人决定从哪一段重开 | 软检查点、凭感觉通过、页面绿灯 |
| Delivery CLI | `workflow/` 下的 TypeScript 门禁工具，输出各段结果、`next_action` 和 `all_passed`，是门禁的唯一依据（见 `main/spec-ai-delivery.md` §1） | 门禁页面、静态预览、未执行命令的摘要 |
| RD | `doc/rd/<分类>/` 下的正式需求包，含澄清、需求、技术、进度、测试 Case 文档和门禁证据文件 | 工单目录、临时功能目录、GitHub issue |
| Scratch Work | `.scratch/<feature>/` 下单次 Agent 施工的临时产物（spec、tickets、wayfinder），可丢弃 | RD、正式需求、门禁依据 |
| Skill | 按需加载的操作说明（`SKILL.md`），告诉 Agent 怎么做一件事；本身不能证明某段门禁通过 | 工作流引擎、harness、门禁 |
| Ask Matt | 推荐下一步该用哪条 Matt 工程 Skill 或流程的路由 Skill | Delivery CLI、Poteto Mode |
| Poteto Mode | pstack 的单入口 Skill，按目标、完成标准和所需实跑证据选剧本 | Delivery CLI、Ask Matt |
| All Passed | Delivery CLI 报告十段全部通过。最后一段表示开发分支已推到远端并合入默认分支，不等于生产已发布 | 已上线、已发布 |
| 主 Agent（Main Agent） | 带一个 RD 走完十段的唯一 Agent：跑 CLI、维护 `workflow-context.md`，决定进入下一段还是重做前序阶段；不自己写各段产出 | 编排器、协调者 |
| 子 Agent（Stage Agent） | 主 Agent 为某一段新建的 Agent，只拿本段需要的文件和规则，按固定格式返回结果，不跑 `next` | 子任务、worker |

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 产品项目 | snow_world / drama / minigame | 仓库里互不混写的三条产品线 |
| 后端总分层 | application / projects / infra | 后端从入口、业务到横切能力的三层划分 |
| 概念清单 | `manifest-concepts.md` | 某一范围里共用概念的清单正文 |
