---
name: "workflow-stage-map"
description: "列出十段交付工作流每个阶段用到的 Delivery CLI 命令、Skill 和知识库文档，并标注各自的使用场景和具体功能，按需输出对照表。Invoke when 用户问工作流某阶段用什么命令、Skill 或知识库文档，或要输出、更新工作流对照表。"
---

# 工作流阶段对照表

十段交付工作流的查询入口：每个阶段跑哪条 CLI 命令、用哪个 Skill、读哪份知识库文档，以及每一项在什么场景用、做什么。本 Skill 只回答「用什么」，不推进需求；要推进某个 RD，走 `delivery-workflow`。

## 0. 硬约束

- 对照表的唯一真源是 [workflow/src/stage-map.json](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/workflow/src/stage-map.json)，用 `print-stages --map` 输出。不要在本 Skill 或回答里手抄、补写表格内容。
- `print-stages --map` 输出前会校验：阶段恰好是十段加「开工」「十段通过后」「任意阶段」；每个命令登记在 CLI；每个 Skill 存在 `agents/skills/<名>/SKILL.md`；每份知识库文档存在。校验不过退出码 2 并给出原因。
- Skill 列只写 Skill 名称；知识库文档只列 `doc/knowledge/` 下的文件，路径相对 `doc/knowledge/`。

## 1. 作用与触发时机

| 场景 | 是否必须 Invoke |
|------|----------------|
| 问工作流某一阶段用哪些 CLI 命令、Skill、知识库文档 | 是 |
| 要一张工作流各阶段的对照表，或把表输出到文档 | 是 |
| `delivery-workflow`、CLI 或知识库改动后，更新对照表 | 是 |
| 开新需求、推进或续跑某个 RD | 否，走 delivery-workflow |
| 问某个知识库文件放哪、怎么写 | 否，走 knowledge-aware 或 knowledge-builder |

## 2. 执行流程

命令前缀统一为 `npx --yes tsx workflow/src/cli.ts`。

1. 判断用户要什么，选一条命令：
   - 整张表：`print-stages --map --md`（Markdown）或 `print-stages --map`（JSON）。
   - 某一阶段：`print-stages --map --stage <阶段名> --md`。阶段名取十段名称或「开工」「十段通过后」「任意阶段」。
   - 某个命令、Skill 或文档：跑 `print-stages --map`，从 `commands`、`skills`、`kb` 里取那一项，并从 `rows` 里找出用到它的阶段。
2. 原样输出命令结果，不改写场景和功能文字。
3. 要输出到飞书等外部文档时，按 `feishu-cli` 写入；依赖关系图用 mermaid。
4. 要更新对照表时：改 `workflow/src/stage-map.json`，跑 `print-stages --map` 确认校验通过，再跑 `self-test`。
5. 完成条件：输出来自 `print-stages --map`，退出码 0。

## 3. 常见失败 → 处理映射

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| `stage-map.json 引用的 Skill 不存在: X` | Skill 被删除或改名 | 按 `agent-skills-index.md` 改 `stage-map.json`，并查 `delivery-workflow` 是否同步 |
| `stage-map.json 引用的知识库文档不存在: X` | 知识库目录调整过 | 按 `index-knowledge.md` 找新路径，改 `stage-map.json` |
| `没有阶段: X` | `--stage` 写了不存在的阶段名 | 用 `print-stages` 确认十段名称，或用「开工」「十段通过后」「任意阶段」 |
| `delivery-workflow` 某段新增了命令、Skill 或文档，表里没有 | 只改了 Skill 没改数据 | 补进 `stage-map.json` 对应行和 `commands`/`skills`/`kb` 定义 |

## 4. 对应位置

- 对照表数据：[stage-map.json](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/workflow/src/stage-map.json)
- 工作流真源：[delivery-workflow](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/delivery-workflow/SKILL.md)
- Delivery CLI：[cli.ts](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/workflow/src/cli.ts)
- 门禁入口：[spec-ai-delivery.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-ai-delivery.md)
