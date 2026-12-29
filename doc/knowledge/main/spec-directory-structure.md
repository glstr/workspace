# 项目目录结构规范

## 1. 总则

本文是整个项目的目录规范，覆盖 workspace 仓库和它的子模块 `futty_golang`。本文只规定两层：workspace 根目录下放什么，`futty_golang/` 根目录下放什么。`futty_golang` 各子目录内部怎么分，读 §6 表 4 链接的子目录规范。

所有新增代码、脚本、SQL、文档、数据都要落到本文规定的目录。规范里找不到对应目录时先问人，不新造顶级目录。Agent 落盘时 Invoke Skill [project-layout](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-layout/SKILL.md)。

**图 1：项目目录总览**

```mermaid
flowchart TB
  WS[workspace]
  WS --> AG[agents Skill 与 command]
  WS --> DOC[doc 知识库 模板 需求]
  WS --> WF[workflow 工作流代码]
  WS --> DATA[data 数据]
  WS --> FG[futty_golang 代码子模块]
  DOC --> K[knowledge]
  DOC --> T[template]
  DOC --> RD[rd]
  FG --> BE[back_end 后端]
  FG --> FE[front_end 前端]
  FG --> IOS[ios_app 客户端]
  FG --> MG[minigame 小游戏]
  FG --> SC[scripts 脚本]
  FG --> SQL[sql SQL 文件]
```

## 2. workspace 顶级目录（强制，名称不可改）

**表 1：workspace 顶级目录**

| 目录 | 存放什么 | 不要放 |
|------|----------|--------|
| `agents` | Skill 和 command。每个 Skill、command 只在这里存一份 | 业务代码、知识库正文 |
| `doc` | 知识库、模板、需求文档，分别放 `knowledge/`、`template/`、`rd/` | Skill、command、可执行代码、运行时数据 |
| `workflow` | 工作流相关代码，当前是交付门禁 CLI | 业务代码、知识库正文 |
| `data` | 项目用到的数据 | 源代码、文档、可复用脚本 |
| `futty_golang` | 项目代码，git 子模块 | 知识库、需求文档、Skill 正文 |

根目录允许存在、不扩张用途的文件：`AGENTS.md`、`README.md`、`LICENSE`、`data.conf`、`go.work`、`go.work.sum`、`.gitignore`、`.gitmodules`。工具配置目录：`.cursor/`、`.obsidian/`、`.local/`。这些都不是业务落盘目录。

禁止把业务文件直接写到 workspace 根目录。

## 3. agents

```
agents/
├── agent-index.md           # Agent 总索引
├── skills/
│   ├── agent-skills-index.md
│   └── <name>/SKILL.md      # 每个 Skill 一个目录
└── command/
    └── agent-command-index.md
```

- 所有 Skill、command 只在 `agents/` 存一份。新建 Skill 落 `agents/skills/<name>/SKILL.md`，新建 command 落 `agents/command/`。
- 其他位置需要 Skill 或 command 时，只建指向 `agents/` 的软链，不放实体文件。当前软链：`.cursor/skills` → `agents/skills`。
- 禁止把 Skill 或 command 写到 `doc/`、已废弃的 `doc/.agent/`、用户全局 skills，或写成 `.cursor/skills`、`.trae/skills` 下的实体文件。

## 4. doc

```
doc/
├── doc-index.md             # doc 根索引
├── knowledge/               # 知识库
├── template/                # 文档模板
└── rd/                      # 需求文档
```

| 子目录 | 存放什么 | 规范 |
|--------|----------|------|
| `knowledge/` | 知识库，正文目录只有 `main`、`base`、`domain` | [spec-knowledge.md](../spec-knowledge.md) |
| `template/` | 需求、技术文档等模板 | [template-index.md](../../template/template-index.md) |
| `rd/` | 需求文档，按分类再按需求编号落盘 | 本文 §4.1 |

禁止在 `doc/` 下放 Skill、command、可执行代码和运行时数据。知识库里可以摘录 SQL，SQL 源文件仍在 `futty_golang/sql/`。

### 4.1 rd 分类层级与四件套

落盘路径：`doc/rd/<分类-slug>/RD<NNN>-<名称>/`。

**表 2：rd 分类**

| 分类-slug | 中文分类 | 后端项目 |
|-----------|----------|----------|
| `baby-journal` | 宝宝手账 | `back_end/projects/baby-journal/` |
| `drama_walker` | 内容分发用户端 | `back_end/projects/drama_walker/` |
| `drama_operations` | 配置后台 | `back_end/projects/drama_operations/` |
| `drama_maker` | 内容制作 | `back_end/projects/drama_maker/` |
| `drama_seller` | 分销 | `back_end/projects/drama_seller/` |
| `ai-workbench` | AI 工作台（Skill、AI 工作流、知识库） | `back_end/projects/ai-workbench/` |
| `data-display` | 数据获取和展示 | `back_end/projects/data-display/` |
| `frontier-intel` | 前沿信息获取 | `back_end/projects/frontier-intel/` |
| `wechat-minigame` | 微信小游戏 | `back_end/projects/wechat-minigame/` |

每个分类目录有 `<分类-slug>-index.md`，总索引是 `doc/rd/rd-index.md`。RD 序号按分类独立从 RD001 递增，跨分类可以同号。跨分类共享的代码放 `back_end/projects/common/`。

每个 `RD<NNN>-<名称>/` 必须包含：

**表 3：需求目录必备文件**

| 文件 | 约束摘要 |
|------|----------|
| `clarification.md` | 写清提出人、修改背景、修改的项目、具体内容和边界。先于需求文档 |
| `requirement.md` | 基于需求澄清，写清需求背景、业务场景、业务功能、交互流程 |
| `requirement-review.json` | 需求文档经人工明确通过后写入；未通过不能进入技术文档 |
| `tech-design.md` | 需求评审通过后，写清系统架构、技术方案、功能拆解、接口协议 |
| `tech-review.json` | 技术文档经人工明确通过后写入；未通过不能进入执行方案 |
| `progress.md` | 拆分具体任务，按完成状态勾选跟踪进度 |
| `test-cases.md` | 罗列测试 Case；每条含场景、操作步骤、预期结果、测试完成情况 |
| `rd-RD<NNN>-<名称>-index.md` | 登记上述文档链接 |

开新需求走 `delivery-workflow`，文档格式见它的 `references/rd-docs.md`；缺件不算文档齐全。需求文档和技术文档各自还要人工评审通过。同目录另有 `workflow-context.md`，记下当前十段进展和下一轮要读的上下文文件，供后续续跑。它不是四件套，也不代替 Delivery CLI。

推进已有 RD 的十段门禁走 `delivery-workflow`，规则见 [spec-ai-delivery.md](./spec-ai-delivery.md)。

## 5. workflow 与 data

### 5.1 workflow

```
workflow/
├── package.json / tsconfig.json
└── src/                     # 门禁 CLI 源码，入口 cli.ts
```

`workflow/` 只放工作流相关代码。当前是交付门禁 CLI，运行方式：`npx --yes tsx workflow/src/cli.ts next <需求目录>`。门禁规则见 [spec-ai-delivery.md](./spec-ai-delivery.md)。业务代码不放这里。

### 5.2 data

数据目录由根目录 `data.conf` 的 `data_dir` 指定，当前是 workspace 根下的 `data/`。

- 每个业务一个子目录，名字和业务对齐，例如 `baby-growth/`、`gldrama/`、`drama_studio/`、`game_material/`。
- 跨业务的公共数据放在 `data/` 根下，例如 IP 库 `ip2region_v4.xdb`。备份放 `backup/`，本地照片放 `picture/`。
- 上传、备份、素材、模型都放 `data/`，不写进 `doc/` 或源码目录。测试图长期放 `data/`，不堆在 `front_end/*/public`。
- 禁止在 `data/` 放源代码、文档和可复用脚本。

## 6. futty_golang

`futty_golang/` 是代码子模块。从 workspace 引用代码时带前缀，例如 `futty_golang/back_end/...`。知识库里单写 `back_end/`、`front_end/` 时，指 `futty_golang/` 下的目录。

**表 4：futty_golang 子目录**

| 目录 | 存放什么 | 子目录规范 |
|------|----------|------------|
| `back_end` | 后端代码：Go 服务、配置、CLI | [back_end 目录规范](../domain/back_end/base/spec-directory.md) |
| `front_end` | 前端代码：Web 工程 | [front_end 目录规范](../domain/front_end/base/spec-directory.md) |
| `ios_app` | 客户端代码：iOS / Xcode 工程 | [ios_app 目录规范](../domain/ios_app/base/spec-directory.md) |
| `minigame` | 小游戏代码：Cocos Creator 工程 | [minigame 目录规范](../domain/minigame/base/spec-directory.md) |
| `scripts` | 脚本文件 | [spec-directory-scripts.md](../base/spec-directory-scripts.md) |
| `sql` | 项目 SQL 文件 | [spec-directory-sql.md](../domain/back_end/base/spec-directory-sql.md) |

禁止再造 `frontend/`、`backend/`、`ios/`、`mini_game/` 等别名目录。

`futty_golang/` 根目录允许存在、不扩张用途的文件：`go.work`、`go.work.sum`、`Dockerfile`、`README.md`、`AGENTS.md`、`.gitignore`、`package.json`、`package-lock.json`、`.vscode/`、`.cursor/`。产物与日志：`bin/`、`log/`。Agent 单次施工票：`.scratch/<feature>/`，人确认后再并回 `doc/rd/`。`GLOSSARY.md`、`docs/adr/`、`docs/agents/` 是 Matt/pstack 约定，不替代 `doc/rd/`；交付工作流术语不写在 `GLOSSARY.md`，统一在 `main/manifest-concepts.md` §4。这些都不是业务落盘目录。

## 7. 新增内容放置决策

**图 2：新增内容先选顶级目录**

```mermaid
flowchart TD
  Start[新增内容] --> Kind{是什么?}
  Kind -->|Skill 或 command| AG[agents/]
  Kind -->|知识库 模板 需求文档| DOC[doc/knowledge 或 template 或 rd]
  Kind -->|工作流门禁代码| WF[workflow/]
  Kind -->|数据 媒体 备份 模型| DATA[data/]
  Kind -->|项目代码| Code{哪一类代码?}
  Code -->|后端| BE[futty_golang/back_end/]
  Code -->|前端| FE[futty_golang/front_end/]
  Code -->|iOS 客户端| IOS[futty_golang/ios_app/]
  Code -->|小游戏| MG[futty_golang/minigame/]
  Code -->|脚本| SC[futty_golang/scripts/]
  Code -->|SQL| SQL[futty_golang/sql/]
  BE --> Sub[再读对应子目录规范]
  FE --> Sub
  IOS --> Sub
  MG --> Sub
  SC --> Sub
  SQL --> Sub
```

选定 `futty_golang` 子目录后，按表 4 打开对应子目录规范，再决定子目录里的落点。

### 7.1 落盘路径表（机器可读）

Delivery CLI 代码段的落盘检查读这张表：`workflow.env` 的每条 `code=` 必须落在某一行下；命中的行有下级路径表时，还必须落在下级表的某一行下。改表就是改检查。`doc/`、`data/` 不是 `code=` 的合法落点。

格式固定：第一列是反引号包住的路径，以 `/` 结尾表示目录前缀，否则表示单个文件；「下级路径表」写相对 `doc/knowledge/` 的路径，没有写「—」。

**表 6：落盘路径表**

| 落点 | 下级路径表 | 说明 |
|------|------------|------|
| `futty_golang/back_end/` | `domain/back_end/base/spec-directory.md` | 后端 |
| `futty_golang/front_end/` | `domain/front_end/base/spec-directory.md` | 前端 |
| `futty_golang/ios_app/` | `domain/ios_app/base/spec-directory.md` | iOS |
| `futty_golang/minigame/` | `domain/minigame/base/spec-directory.md` | 小游戏 |
| `futty_golang/scripts/` | — | 脚本 |
| `futty_golang/sql/` | — | SQL |
| `agents/` | — | Skill 与 command |
| `workflow/` | — | 门禁 CLI |

## 8. 历史遗留与待迁移

以下位置和本文冲突。禁止再向其中新增内容。迁移需要人明确要求。

**表 5：历史遗留**

| 位置 | 现状 | 应该在哪 |
|------|------|----------|
| `futty_golang/agents/skills/`、`futty_golang/.agents/skills/`、`futty_golang/.cursor/skills` | 已去掉，不再保留 | 引用从 workspace 的 `agents/skills/` 读取 |
| `futty_golang/data/gldrama/` | 数据文件 | `data/gldrama/` |
| `futty_golang/scripts/sql/snow_schema.sql` | 与 `sql/snow_schema.sql` 重复 | `futty_golang/sql/` |
| `futty_golang/scripts/pytool/` | 早期 Python 工具 | 见 scripts 子目录规范 |
| `futty_golang/scripts/delivery_workflow/` | 只剩 `node_modules` | 门禁代码在 `workflow/` |
| `futty_golang/leetcode/` | 算法练习 | 不进入生产构建 |

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| workspace | 本仓库根目录 | 放 Skill、文档、工作流、数据，并挂载代码子模块 |
| 代码子模块 | `futty_golang/` | 以 git submodule 挂进 workspace 的代码仓 |
| 子目录规范 | `domain/<端>/base/spec-directory.md`；sql 在 `domain/back_end/base/spec-directory-sql.md`，scripts 在 `base/spec-directory-scripts.md` | `futty_golang` 某个子目录内部的目录规范 |
| 软链 | symlink | 指向另一位置的文件系统链接，本身不存实体内容 |

## 9. 更新记录

| 日期 | 更新人 | 更新内容 |
|------|-------|---------|
| 2026-12-27 | AI | 新增 §7.1 落盘路径表（机器可读），Delivery CLI 的落盘检查改读此表及各端 `spec-directory.md` 的下级路径表 |
| 2026-12-27 | AI | 本文改为覆盖 workspace 与 futty_golang 两层；workspace 顶级目录为 agents / doc / workflow / data / futty_golang；futty_golang 子目录细则拆到 `base/spec-directory-*.md`；历史遗留按实际仓库更新 |
| 2026-12-27 | AI | 清单按内容命名；`main` 用 `manifest-concepts`，`base` 用 `manifest-api` 与 `manifest-codebase`；目录不默认生成 `manifest-<目录名>` |
| 2026-12-26 | AI | spec-knowledge.md 放知识库根目录；清单改为 manifest-xxx |
| 2026-12-26 | AI | 知识库改为 spec-knowledge / main / base / domain；工作流进 main，架构与分包进 base |
| 2026-12-26 | AI | 需求目录增加澄清文档和需求/技术人工评审证据；门禁改为十段 |
| 2026-12-13 | AI | 需求目录增加 `workflow-context.md`，作为续跑入口，不是四件套 |
| 2026-12-13 | AI | 目录规则只留在本文；从 spec-architecture 收进顶级目录、目录树和 data/ 分类 |
| 2026-12-13 | AI | `spec-ai-delivery.md` 作为项目工作流入口 |
| 2026-11-29 | AI | rd 增加分类层级 `doc/rd/<分类-slug>/RD…/` |
| 2026-11-14 | AI | rd 目录强制四件套 + 索引；对齐 application/projects/infra |
| 2026-10-03 | AI | 对齐 front_end / ios_app / back_end / scripts / sql / doc / data |
| 2026-09-12 | AI | 初始版本 |
