# 项目目录结构规范

## 1. 总则

本文档规定 `futty_golang` 项目的代码与资源目录的功能划分、命名约定和放置原则。所有新增代码、脚本、SQL、配置、数据文件均需遵循本规范放置到对应目录下。

workspace 根目录是需求与知识库所在处：`doc/`、`agents/`、`data/`，代码仓在 `futty_golang/`。`front_end`、`back_end`、`scripts`、`sql`、`ios_app`、`minigame` 只存在于 `futty_golang/` 下。从 workspace 根引用代码时写成 `futty_golang/back_end/...`、`futty_golang/front_end/...`、`futty_golang/scripts/...`、`futty_golang/sql/...`。下面各节的 `back_end/`、`front_end/` 等路径，是相对 `futty_golang/` 的目录名。

Agent 落盘时必须 Invoke Skill [project-layout](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-layout/SKILL.md)。架构分层说明见 [spec-architecture.md](../base/spec-architecture.md)。仓库业务落盘的七个目录与 [项目总体设计](../base/overview-futty.md) §3.2 一致；`agents/` 只放 Skill 与 command，不是业务落盘目录。

## 2. 规范顶级目录（强制，名称不可改）

| 目录 | 用途 | 写入什么 | 不要写入 |
|------|------|----------|----------|
| `front_end` | 前端项目 | Web/Vite/React 等前端源码与前端配置 | 后端 Go、原生 iOS、SQL dump |
| `ios_app` | ios app 项目 | iOS / Xcode / Swift 工程 | 网页前端、服务端 |
| `back_end` | 后端项目 | Go 服务、handler、service、repo、后端配置 | 前端页面、仓库级 shell、独立 SQL 脚本 |
| `scripts` | 项目脚本 | 启动、构建、导入、校验等项目脚本 | 业务源码、知识库正文、SQL DDL 正文 |
| `sql` | 项目涉及到 sql 语句 | DDL/DML/dump、可重复执行的 SQL | 只把 SQL 写在对话里或只改 Go 字符串 |
| `doc` | 项目知识库 | 知识库、RD、模板 | Skill、command、可执行代码、运行时媒体 |
| `data` | 项目用到的数据 | 本地媒体、备份 zip、模型与静态数据 | 源代码、文档、可复用脚本 |
| `agents` | Agent 配置（仓库根） | Skill、command、agent 索引 | 业务源码、知识库正文 |

禁止再造 `frontend/`、`backend/`、`ios/`、`docs/` 等别名目录。禁止把业务文件直接写到仓库根。对不上上表时先问人，不要新造业务顶级目录。

现有工程保持原名，不要平行再造一套：`front_end/snow_world/`、`front_end/drama_walker/`、`front_end/drama_operations/`、`ios_app/cotton_candy/`、`back_end/main.go`、`scripts/start_all.sh`、`sql/snow_schema.sql`、`data/baby-growth/`。

另外禁止：

- 把 Skill 或 command 写到 `doc/`、已废弃的 `doc/.agent/`、用户全局 skills，或写进 `.cursor/skills`、`.trae/skills` 的实体文件。这两处只是指向 `agents/skills/` 的软链。新建 Skill 先落 `agents/skills/<name>/SKILL.md`，command 落 `agents/command/`，索引入口是 `agents/agent-index.md`。
- 把启动或运维脚本写进 `back_end/` 或 `front_end/`。
- 把知识库 markdown 写到 `front_end/`、`back_end/` 或仓库根。
- 把上传、备份、素材数据写进 `doc/` 或源码目录。测试图长期放 `data/`，不堆在 `front_end/public`。

根目录允许存在、不要扩张用途：`go.work`、`Dockerfile`、`README.md`、`.gitignore`、`.vscode/`、`.cursor/`、`agents/`。产物与日志：`bin/`、`log/`。历史练习：`leetcode/`。这些不是业务落盘目录。

```
futty_golang/
├── go.work / go.work.sum / Dockerfile / README.md
├── front_end/                  # 前端项目
│   ├── snow_world/             # 作品墙 React + Vite + TS
│   ├── drama_walker/           # 用户端
│   └── drama_operations/       # 配置后台
├── ios_app/cotton_candy/
├── back_end/                   # 后端 Go module
│   ├── main.go / actions/ conf/
│   ├── application/            # 每独立 Server 一目录：snow_world / drama_walker / drama_operations / …
│   ├── projects/               # 每独立业务一目录：*/{handler,service,repo}
│   └── infra/                  # db cache rpc sqlkit models utils logger context global
├── scripts/ sql/ doc/ data/ agents/
```

后端分包强制约定见 [spec-code-packaging.md](../base/spec-code-packaging.md)。根目录允许项见 §2。

## 3. 前端代码目录（front_end/）

### 3.1 强制约定

> **所有前端工程（React/Vue/小程序等）必须放置在 `front_end/` 目录下，禁止在项目根目录或其他目录创建前端工程。**

### 3.2 子目录结构

```
front_end/
└── <工程名>/              # 一个独立前端工程一个子目录
    ├── public/            # 静态资源（浏览器直访问，不经过打包）
    │   └── images/        # 页面插画、图标等
    ├── src/
    │   ├── assets/        # 需要打包的静态资源（SVG、样式、字体等）
    │   ├── components/    # 可复用组件（Navbar/CatFollower 等）
    │   ├── pages/         # 路由页面（每页一个子目录或一对 .tsx+.css）
    │   ├── config/        # 配置（API baseURL、环境变量映射等）
    │   ├── App.tsx        # 路由配置 & 根组件
    │   └── main.tsx       # 入口
    ├── index.html
    ├── vite.config.ts     # 或 webpack.config.js 等构建配置
    ├── package.json
    └── tsconfig.json
```

### 3.3 新增前端工程流程

1. 在 `front_end/` 下新建目录，命名格式：`<项目代号>` 或 `<产品线>-<用途>`，例如 `snow_world`、`admin-dashboard`。
2. 初始化工程（`npm create vite@latest` 或其他脚手架）。
3. 在 `doc/knowledge/base/spec-architecture.md` §5 前端路由表中补充说明。目录本身只登记在本文。
4. 若该工程调用后端 API，在对应 `doc/knowledge/domain/<项目>/<主题>/overview.md` 中登记关联（项目为 snow_world / drama / minigame）。

## 3.5 iOS App 目录（ios_app/）

> **所有 iOS / Xcode / Swift 工程必须放在 `ios_app/`，禁止与 `front_end/` 网页工程混放，禁止在仓库根新建 `ios/`。**

当前工程：`ios_app/cotton_candy/`。

## 4. 脚本目录（scripts/）

### 4.1 强制约定

> **所有自动化脚本（Shell、Python、Node 等）必须放置在 `scripts/` 目录下，禁止散落在项目根目录或其他业务代码目录中。**
>
> 历史遗留目录：
> - `bash/`（Shell 脚本）→ 建议逐步迁移至 `scripts/`
> - `pytool/`（Python 工具）→ 建议逐步迁移至 `scripts/`
> - 根目录 `*.sh`（`build.sh`、`start.sh`、`load.sh`、`install_package.sh` 等）→ 建议逐步迁移至 `scripts/`

### 4.2 子目录结构建议

```
scripts/
├── *.sh / *.py              # 跨领域通用脚本（放根下即可，若量少无需再分层）
│
├── build/                   # 构建相关
│   └── build_snow.sh
├── deploy/                  # 部署相关
│   └── start_all.sh
├── data-migration/          # 数据迁移/导入
│   └── import_images_to_seaweedfs.sh
├── validation/              # 验证/质量检查
│   └── validate_skill.sh
└── tooling/                 # 开发工具脚本
    ├── install_tools.sh
    └── add_vim-go.sh
```

### 4.3 脚本命名规范

- 语义化命名：`<动作>_<对象>[_<环境>].sh`，例如 `import_images_to_seaweedfs.sh`、`validate_skill.sh`、`start_all.sh`。
- 可执行权限：需要直接执行的脚本 `chmod +x`，并在文件首行添加 Shebang（`#!/bin/bash`、`#!/usr/bin/env python3` 等）。

## 4.5 SQL 目录（sql/）

> **项目涉及到的 SQL 语句（DDL/DML/dump）必须放在 `sql/`。schema 变更不能只改 Go 字符串，须同步更新 `sql/`（当前主文件 `sql/snow_schema.sql`）。**

禁止把独立 `.sql` 写进 `back_end/` 或 `doc/` 充当执行脚本；知识库里可以引用/摘录，源文件仍在 `sql/`。

## 5. 后端业务代码目录（back_end/）

> **所有 Go 服务源码必须放在 `back_end/`。禁止再创建 `dal/`、顶层扁平 `service/<领域>`、或把业务 handler 塞回 application。** 路径均相对 `back_end/`。分包约束全文：[spec-code-packaging.md](../base/spec-code-packaging.md)。Agent 落盘走 [project-layout](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-layout/SKILL.md)，正文以本文和分包规范为准。

### 5.1 application/ — 独立 Server

```
application/
├── snow_world/              # Snow World API：server.go / router.go / controller/{middleware,views}
├── drama_walker/            # 用户端 API :8883
├── drama_operations/        # 配置 API :8886
├── drama_maker/             # 制作 API :8884
├── drama_seller/            # 分销空壳 :8885
└── initschema/              # schema 工具应用
```

- 新增独立 HTTP 进程 → 新建 `application/<名>/`，在 `actions/` 挂 CLI。
- 路由只做注册；业务 handler 在 `projects/*/handler/`。

### 5.2 projects/ — 独立业务功能

```
projects/<project>/
├── handler/<领域>/          # 流程编排
├── service/<领域>/          # 业务逻辑
└── repo/<领域>/             # 抽象业务对象存储（可无）
```

- project 与 `doc/rd/<分类>/` 同名（baby-journal / drama_walker / drama_maker / drama_seller / …）；跨分类复用 → `common`。
- handler 禁止 import repo / `infra/db`；须调 service。
- 账号/手账/家庭/宝宝合在 `projects/baby-journal/.../identity`。

### 5.3 infra/ — 基础设施

```
infra/
├── db/ cache/ rpc/ sqlkit/ models/
└── utils/ logger/ context/ global/
```

- 存储 → `infra/db/<名>/`；缓存 → `infra/cache/`；RPC → `infra/rpc/<名>/`。
- 配置：`infra/global` + `actions` 的 `initClientResource`。

### 5.4 actions/

CLI action 与进程级 init；新增 `snow xxx` 子命令注册在 `main.go`。禁止新建 `back_end/cmd/<tool>/main.go` 独立二进制（与 snow_world 一样走 actions + application）。

## 6. 配置、数据、日志目录

### 6.1 conf/ — 配置文件（在 back_end/conf/）

```
back_end/conf/
├── snow.conf                # 主配置（JSON 格式：MySQL/日志/HTTP 端口等）
└── nginx_conf/              # Nginx 反向代理配置
```

- 新增配置项 → 修改 `back_end/infra/global/config.go` 结构体 + `back_end/conf/snow.conf` 示例。
- 若新增独立子服务配置，放 `conf/<服务名>/` 下。

### 6.2 data/ — 本地静态数据文件

> 与 Go 代码包严格区分：
> - `data/`（项目根）= **静态数据文件**（IP 库、照片、二进制资源、模型文件等）
> - `back_end/projects/*/repo/` = **业务对象仓储**
> - `back_end/infra/{db,sqlkit,...}` = **存储 client / SQL 辅助**

```
data/
├── ip2region_v4.xdb         # IP 库，nettool 属地查询
├── baby-growth/             # 手账媒体（image/audio/video）
├── backup/                  # 备份 zip
├── gldrama/                 # catalog / 上传
├── drama_studio/            # 短剧台 store.json 等
├── pet/                     # 桌面宠物 .riv 等
├── picture/                 # 本地照片库
└── game_material/
```

| 分类 | 路径 | 说明 |
|------|------|------|
| IP 库 | `data/ip2region_v4.xdb` | nettool 属地查询 |
| 手账媒体 | `data/baby-growth/` | 图片/音视频 |
| 备份 | `data/backup/` | zip |
| gldrama | `data/gldrama/` | catalog / 上传 |
| 短剧台 | `data/drama_studio/` | store.json 等 |
| 桌面宠物 | `data/pet/` | .riv 等 |
| 本地照片 | `data/picture/` | 本地照片库 |
| 游戏素材 | `data/game_material/` | 小游戏素材 |

### 6.3 日志目录

| 目录/文件 | 功能 | 说明 |
|----------|------|------|
| `log/*.log`、`*.pid` | 运行时日志输出目录 | `snow_backend.log`、`snow_frontend.log` 等；可加入 `.gitignore` |
| `infra/logger/` | 日志封装代码 | `Debug/Notice/Warn` 分级 + logrus 实现 |

## 7. 文档 & 知识库目录（doc/）

知识库正文目录只有 `main`、`base`、`domain`。知识库自己的目录和文件规则在 [spec-knowledge.md](../spec-knowledge.md)。每个目录只保留一个索引：`index-` 加所在目录相对 `doc/knowledge` 的路径（如 `index-main.md`）。禁止再使用裸名 `index.md` 或 `路径名-index`。禁止在 knowledge 下再建 methodology / personal / candidate。工作流入口是本目录的 `spec-ai-delivery.md`。

```
doc/
├── doc-index.md             # doc 根索引
│
├── knowledge/
│   ├── index-knowledge.md   # knowledge 层唯一索引；使用规则导航
│   ├── spec-knowledge.md    # 知识库自身的目录与文件规范
│   ├── main/                # 项目整体规范与清单
│   │   ├── index-main.md
│   │   ├── manifest-main.md
│   │   ├── concepts.md
│   │   ├── spec-directory-structure.md   ← 本文件
│   │   └── spec-ai-delivery.md
│   ├── base/                # 技术规范与架构设计
│   │   ├── index-base.md
│   │   ├── manifest-base.md
│   │   ├── overview-futty.md
│   │   ├── spec-architecture.md
│   │   ├── spec-code-packaging.md
│   │   └── spec-http-api.md / spec-db-schema.md / spec-storage-protocol.md / spec-skill.md
│   └── domain/              # 各子域的技术规范、架构设计与清单
│       ├── index-domain.md
│       ├── manifest-domain.md
│       └── <项目>/<主题>/
│           ├── index-domain-<项目>-<主题>.md
│           ├── manifest-<主题>.md
│           └── overview-<项目名>.md 等
│
├── rd/                      # 需求四件套（与 knowledge 同级）
│   ├── rd-index.md
│   └── <分类-slug>/         # 业务分类层（见 §7.1）
│       ├── <分类-slug>-index.md
│       └── RD<编号>-<名称>/ # 单个需求四件套
└── template/                # 文档模板（与 knowledge 同级）

# 仓库根（与 doc/ 同级，不在 doc 内）
agents/                     # AI Agent 配置（Skill / command）
├── agent-index.md
├── skills/                  # 新建 Skill 必须落此
└── command/
```

详细规范见 [spec-knowledge.md](../spec-knowledge.md) 与 `knowledge-builder` Skill。

### 7.1 `doc/rd/` 分类层级 + 四件套硬约束

落盘路径：`doc/rd/<分类-slug>/RD<NNN>-<名称>/`。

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

每个分类目录有 `<分类-slug>-index.md`；总索引为 `doc/rd/rd-index.md`。  
**RD 序号按分类独立从 RD001 递增**（跨分类可同号）。跨分类共享代码仍放 `back_end/projects/common/`。

每个 `RD<NNN>-<名称>/` **必须**包含：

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

开新需求走 `rd-workflow`；缺件不算文档齐全。需求文档和技术文档各自还要人工评审通过。同目录另有 `workflow-context.md`，记下当前十段进展和下一轮要读的上下文文件，供后续从该文件续跑。它不是四件套，也不代替 Delivery CLI。

推进已有 RD 的十段门禁走 `delivery-workflow`；规则见 [spec-ai-delivery.md](./spec-ai-delivery.md)。单次 Agent 施工可写 `.scratch/<feature>/`，人确认后再并回本目录。仓库根 `GLOSSARY.md`、`docs/adr/`、`docs/agents/` 为 Matt/pstack 约定，不替代 `doc/rd/`。

## 8. 历史遗留目录（后续清理建议）

以下目录为历史遗留，**禁止再向其中新增代码**，并建议后续按对应原则清理/迁移：

| 目录 | 现状 | 建议动作 |
|------|------|---------|
| `rpc/`（仓库根历史目录） | 与 `infra/db/es` 等可能重复的历史客户端 | 删除历史根目录 `rpc/`，只保留 `infra/rpc` |
| `bash/` | 早期 Shell 脚本集合（`send_msg.sh`、`upload_file.sh` 等） | 按 §4 脚本命名规范迁移至 `scripts/` 对应子目录 |
| `pytool/` | `downloader.py`、`fund_data.ipynb` 等 Python 工具 | 迁移至 `scripts/tooling/` 或 `scripts/data-migration/` |
| `static/` | `home.html`、`sweety.html` 等早期静态页面 | 功能已由 `front_end/` 替代；确认无引用后归档或删除 |
| `bak/` | `.bak` 备份文件 | 禁止提交重要代码；确认无用后删除 |
| `leetcode/`、`libfun/` | 算法练习/库函数测试 | 不进入生产构建；如需保留可新建 `sandbox/` 统一放置 |
| 根目录 `*.sh`（`build.sh`、`start.sh` 等） | 零散脚本 | 按 §4 迁移至 `scripts/` 对应子目录 |
| 根目录 `feishu_cli_intro.md` | 飞书 CLI 介绍文档 | 已复制至 `doc/knowledge/main/tools-feishu-cli-intro.md`，根目录版本确认无用后删除 |

## 9. 新增文件/目录放置决策流程

当需要在项目中新增代码或文件时，按以下顺序判断放置位置：

```
新增内容是什么？
├─ 前端工程 / 前端页面 / 前端组件  → front_end/<工程名>/
├─ iOS / Xcode / Swift             → ios_app/<工程名>/
├─ Shell / Python / Node 项目脚本  → scripts/
├─ SQL 语句 / schema dump          → sql/
├─ 说明 / PRD / 知识 / 模板          → doc/
├─ Skill                             → agents/skills/<name>/SKILL.md
├─ Agent command                     → agents/command/
├─ Agent 单次施工票 / spec         → .scratch/<feature>/（非正式 RD）
├─ 运行时数据 / 媒体 / 备份 / 模型 → data/
│
├─ 独立 Server 启停 / 路由 / 中间件 / views → back_end/application/<server>/
├─ 业务流程编排（Handler）          → back_end/projects/<project>/handler/<领域>/
├─ 业务逻辑（Service）              → back_end/projects/<project>/service/<领域>/
├─ 业务对象存储（Repo）             → back_end/projects/<project>/repo/<领域>/
├─ 持久化存储 client（mysql/es/…）  → back_end/infra/db/<名称>/
├─ 缓存（redis/localcache/LRU）     → back_end/infra/cache/
├─ 三方 RPC（llm/mq/…）            → back_end/infra/rpc/<名称>/
├─ 跨领域通用工具函数               → back_end/infra/utils/
├─ 全局配置 / 全局客户端            → back_end/infra/global/
├─ CLI 子命令实现                   → back_end/actions/ + application/<工具名>/
├─ 请求上下文 / 日志聚合            → back_end/infra/context/
└─ 日志封装实现                     → back_end/infra/logger/
```

## 10. 更新记录

| 日期 | 更新人 | 更新内容 |
|------|-------|---------|
| 2026-12-26 | AI | §7：spec-knowledge.md 放知识库根目录；清单改为 manifest-xxx |
| 2026-12-26 | AI | §7：知识库改为 spec-knowledge / main / base / domain；工作流进 main，架构与分包进 base |
| 2026-12-26 | AI | §7.1：需求目录增加澄清文档和需求/技术人工评审证据；门禁改为十段 |
| 2026-12-13 | AI | §7.1：需求目录增加 `workflow-context.md`，作为续跑入口，不是四件套 |
| 2026-12-13 | AI | 目录规则只留在本文；从 spec-architecture 收进顶级目录、目录树和 data/ 分类 |
| 2026-12-13 | AI | 知识库文件改为 index-xxx / spec-xxx / overview-xxx，规则见 spec-file-naming |
| 2026-12-13 | AI | `spec-ai-delivery.md` 放在 `doc/knowledge/`，作为项目工作流入口 |
| 2026-12-13 | AI | 本文与代码分包规范改放 main；分包层序遵守 project-overview §3.1 / §3.2 |
| 2026-12-13 | AI | §2 补各目录写入边界与 `agents/`；Skill/command 不进 `doc/`；§9 决策树与之对齐 |
| 2026-11-29 | AI | 链到 spec-ai-delivery.md；§7.1 / §9 补充 Scratch vs RD |
| 2026-11-29 | AI | §7.1：rd 增加分类层级 `doc/rd/<分类-slug>/RD…/` |
| 2026-11-14 | AI | §7.1：rd 目录强制四件套（requirement / tech-design / progress / test-cases）+ 索引 |
| 2026-11-14 | AI | 对齐 application/projects/infra；新增 code-packaging-spec；handler=流程编排、service=业务逻辑、repo=对象存储 |
| 2026-10-03 | AI | repo 下三分 db/cache/rpc：存储进 db，缓存进 cache，其余进 rpc |
| 2026-10-03 | AI | 对齐现行七目录：front_end / ios_app / back_end / scripts / sql / doc / data；后端路径统一到 back_end/ |
| 2026-09-12 | AI | 初始版本：明确 front_end/ 与 scripts/ 强制目录，梳理各代码目录功能与放置原则，列出历史遗留目录清理建议 |
