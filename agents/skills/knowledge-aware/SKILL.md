---
name: "knowledge-aware"
description: "代码/架构改动前先读 index-knowledge：知识库规则读 spec-knowledge；目录和工作流读 main；后端架构、分包、接口协议、错误码、数据规范读 domain/back_end/base；各端目录规范读 domain/<端>/base；跨端的 Skill 规范与项目代码清单读 base。知识库只有 index（目录入口）、spec（修改规范，改前读）、manifest（目录清单与边界，查询时读、改完更新）三种文件。代码分包、代码规范、函数流程若子域 base/ 有专页则按子域。工作流读 doc/knowledge/main/spec-ai-delivery.md。用户明确要求同步时才更新知识库（交付工作流十段通过后按 main/spec-workflow-* 更新清单和架构文档除外）。Invoke 用于新增/修改代码、阅读代码、或影响架构/接口/协议/领域逻辑时。"
---

# Knowledge Aware（知识库联动）

改代码或读架构前，先读 [index-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/index-knowledge.md) 的使用规则，再读对应正文。知识库目录和文件名遵守 [spec-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/spec-knowledge.md)。  
当前知识库落点：`../workspace/doc/knowledge/`（与 `futty_golang` 同级的 workspace 仓）；`domain` 下按代码端、产品线、主题分目录，规范和清单都在各级子域的 `base/`。项目工作流入口是 `main/spec-ai-delivery.md`。  
代码改完**不要**主动输出同步清单；**仅当用户明确要求同步**时才写知识库。例外：交付工作流十段都通过后，按 `main/spec-workflow-requirement.md` §4 和 `main/spec-workflow-tech.md` §4 更新子域清单和架构文档。

目录与索引规范以 `knowledge-builder` 为准。

---

## 1. 作用与触发时机

| 场景 | 是否必须读知识库 | 是否主动输出同步清单 | 何时写知识库 |
|------|------------------|----------------------|--------------|
| 新增/修改/删除代码 | 是（对应 domain + base） | **否** | 用户明确说同步时 |
| 阅读代码需整体背景 | 是 | 否 | 不写 |
| 改 HTTP 路由/中间件 | 是（base/http-api + domain） | **否** | 用户要求同步时 |
| 改配置/协议/存储/DB | 是（base） | **否** | 用户要求同步时 |
| 新需求开发 | 是（rd/ + 对应 domain） | **否** | 用户要求同步时 |
| 启动/部署/环境 | 是（main + base） | **否** | 用户要求同步时 |
| 重构目录/分层 | 是（main + base + domain） | **否** | 用户要求同步时 |
| 纯格式/拼写 | 否 | 否 | — |

---

## 2. 前置检查

- [ ] 从 `index-knowledge.md` 的使用规则进入；正文目录是 `main` / `base` / `domain`，知识库自身规范是根目录的 `spec-knowledge.md`
- [ ] 每层只用一个索引：`index-<母目录路径>.md`（无 `index.md`，无 `路径名-index`）
- [ ] 规范和清单从当前子域的 `base/` 逐级向上找，用最近的那份；后端架构、接口协议、数据规范在 `domain/back_end/base/`。目录规范和工作流只读 `main`。Skill 规范读项目级 `base`。逐级查找不手工做：跑 `npx --yes tsx workflow/src/cli.ts kb-lookup <代码路径|子域>`，它按 `main/manifest-domain.md` 映射子域，列出各级 index、要读的 spec（分包等取最近一份，目录、接口、数据规范固定）和各级 manifest；映射不到时退出码 2，不要猜
- [ ] 改某个方向之前读对应 `spec-xxx`；查有哪些、在哪、边界时读对应 `manifest-xxx`

---

## 3. 执行流程

### 3.1 加载知识库

已知要改的代码路径时，先跑 `npx --yes tsx workflow/src/cli.ts kb-lookup <代码路径>`，按输出的 `index` → `spec` → `manifest` 顺序读，跳过下面第一步的逐个定位；第二步只用来补关键词对应、但输出里没有的正文。代码路径映射不到（退出码 2）或还没有代码路径时，按下面三步走。

**第一步：读索引定位**

1. `workspace/doc/doc-index.md`
2. `workspace/doc/knowledge/index-knowledge.md`
3. `workspace/doc/knowledge/spec-knowledge.md`（改知识库目录或文件名时）
4. `workspace/doc/knowledge/main/index-main.md`
5. `workspace/doc/knowledge/domain/index-domain.md`（再进 snow_world / drama / minigame）
6. `workspace/doc/knowledge/domain/back_end/base/index-domain-back_end-base.md`（后端规范）；跨端的读 `workspace/doc/knowledge/base/index-base.md`
7. 若涉需求：`doc/rd/rd-index.md`
8. 若涉模板：`doc/template/template-index.md`

**第二步：按关键词读正文**

| 关键词/操作 | 位置 |
|-------------|------|
| 作品墙 / snow_world 门户 | `domain/front_end/snow_world/portal/`；后端入口见 `domain/back_end/snow_world/base/manifest-codebase.md` |
| 宝宝手账 / baby | 后端 `domain/back_end/snow_world/baby-journal/`；Web `domain/front_end/snow_world/baby-journal/` |
| AI 工作台 / Skill / 第二大脑 / 门禁 | `domain/back_end/snow_world/ai-workbench/`、`domain/front_end/snow_world/ai-workbench/` |
| 数据展示 / material / 素材 / es / kibana / A/B | `domain/back_end/snow_world/data-display/`（`base/manifest-es.md`、`base/manifest-material.md`）、`domain/front_end/snow_world/data-display/` |
| 前沿 / 雷达 / 情报 | `domain/back_end/snow_world/frontier-intel/`、`domain/front_end/snow_world/frontier-intel/` |
| chat / gemini / llm / router / video / file / cmd / debug | `domain/back_end/snow_world/common/`（`base/manifest-<方向>.md`） |
| 分发 / 变现 / drama_walker | 后端 `domain/back_end/drama/drama_walker/`（`{user,content,monetize,growth}/`）；Web `domain/front_end/drama/drama_walker/` |
| 配置后台 / 商品模板 / 广告 / 画像 | `domain/back_end/drama/drama_operations/`、`domain/front_end/drama/drama_operations/` |
| 内容制作 / 短剧台 / 互动小说 / 地图 | `domain/back_end/drama/drama_maker/`、`domain/front_end/drama/drama_maker/` |
| 分销 | `domain/back_end/drama/drama_seller/` |
| iOS / gldrama / snow_baby / 棉花糖 / 胎动 | `domain/ios_app/`（棉花糖场景见 `base/manifest-cotton_candy.md`） |
| 微信小游戏 / 超休闲 / minigame | `domain/minigame/` |
| API / 接口 / /snow/ | `domain/back_end/snow_world/base/manifest-api.md`、`domain/back_end/base/spec-http-api.md` |
| MySQL / 表 / DDL | `domain/back_end/base/spec-db-schema.md` |
| 配置 / 协议 / 存储 / ES / MQ / 日志 | `domain/back_end/base/spec-storage-protocol.md` |
| 整体概念 / 产品线 / 总分层用语 / 交付工作流术语 | `main/manifest-concepts.md` |
| 领域划分 / 某业务属于哪个领域 | `main/manifest-domain.md` |
| 架构 / 分层 / 启动 | `domain/back_end/base/spec-architecture.md` |
| 项目总览 / 模块 / 前端路由 / 端口 | `base/manifest-codebase.md` |
| 代码分包 / 分层细则 | 子域有 `spec-code-packaging.md` 则按子域；否则 `domain/back_end/base/spec-code-packaging.md` |
| 目录落盘规范 | `main/spec-directory-structure.md`；futty_golang 子目录读 `domain/<端>/base/spec-directory.md` |
| 交付门禁 / Delivery CLI / All Passed / Scratch | `doc/knowledge/main/spec-ai-delivery.md`（领域工作台见 `domain/back_end/snow_world/ai-workbench/`） |
| 工作流写需求 / 技术文档 / 代码时怎么读知识库 | `main/spec-workflow-requirement.md`、`main/spec-workflow-tech.md`、`main/spec-workflow-coding.md` |
| 代码规范 / 函数流程规范 | `kb-lookup <代码路径>` 的 `spec` 列表（从当前子域的 `base/` 逐级向上取最近一份）；后端通用的在 `domain/back_end/base/` |
| 需求 RDxxx | `doc/rd/<分类>/RDxxx/`（见 `doc/rd/rd-index.md`） |

**第三步：** 读相关代码；知识库与代码冲突时**以代码为准**，写入时再标 ⚠️ 差异。

### 3.2 改代码

基于知识库 + 代码修改。禁止只改知识库不改代码。

### 3.3 改完之后

```
❌ 不要输出「知识库同步清单（待确认）」
❌ 不要主动问「是否同步」
✅ 正常交付代码说明
👉 仅当用户说「同步 / 更新知识库 / 把知识落 doc」时才写入
```

---

## 4. 同步映射（仅用户要求同步时）

### 4.1 接口

| 改动 | 写入 |
|------|------|
| 路由 / handler | `domain/back_end/snow_world/base/manifest-api.md`、`domain/back_end/base/spec-http-api.md` + 对应子域 `base/manifest-api.md`；分层约定有变再改 `domain/back_end/base/spec-architecture.md` |
| 请求/响应结构 | `domain/back_end/base/spec-http-api.md` + 子域数据模型说明 |

### 4.2 子域

| 改动 | 写入 |
|------|------|
| `service` / `projects/<领域>` 等 | `domain/<代码端>/<产品线>/<主题>/` 的 `base/` + **唯一** `index-domain-<代码端>-<产品线>-<主题>.md`；定位、边界与代码路径写入该目录 `base/manifest-codebase.md` |
| 子域代码分包 / 子域代码规范 / 子域函数流程 | 写在该子域的 `base/`，并登记 `base/` 的索引。没有子域文件时不在子域里复制项目级正文 |
| 新增子域 | 按 `main/manifest-domain.md` 先选代码端 `back_end|front_end|minigame|ios_app`，back_end / front_end 再选产品线 `drama|snow_world`，再建 `<主题>/base/manifest-codebase.md` + 两级唯一索引；只在有代码的那一端建目录；不默认生成 `manifest-<主题>.md`；更新上级索引与 `main/manifest-domain.md`；**禁止**再写 `index.md` |

### 4.3 base

| 改动 | 写入 |
|------|------|
| conf / 外部依赖 / 日志协议 | `domain/back_end/base/spec-storage-protocol.md` |
| MySQL / repo/db | `domain/back_end/base/spec-db-schema.md` |
| 代码规范 / 函数流程规范 / 错误码规范 | 放在生效那一级子域的 `base/`（后端通用的放 `domain/back_end/base/`），并登记该 `base/` 的索引；有对应内容清单时再更新该清单 |
| 整体架构 / 模块划分 / 代码分包 | `domain/back_end/base/spec-architecture.md`、`base/manifest-codebase.md`、`domain/back_end/base/spec-code-packaging.md`、`domain/back_end/base/manifest-codebase.md`，并更新对应 `base/` 的索引 |

### 4.4 main

| 改动 | 写入 |
|------|------|
| 整体概念 | `main/manifest-concepts.md`，并更新 `index-main.md` |
| 目录规范 | `main/spec-directory-structure.md`，并更新 `index-main.md` |
| 项目工作流 | `main/spec-ai-delivery.md`，并更新 `index-main.md` 与 `index-knowledge.md` |

### 4.5 需求（非 knowledge，同级 rd）

| 动作 | 写入 |
|------|------|
| 新需求 / 改功能 | `doc/rd/` 四件套（走 `delivery-workflow`） |

### 4.6 前端

| 动作 | 写入 |
|------|------|
| 新路由 / 页面 | 作品墙路由写 `domain/front_end/snow_world/base/manifest-codebase.md` + 该子域 `base/manifest-codebase.md` 的页面与代码，并登记 `base/` 的索引 |

---

## 5. 写入规范

遵守 `knowledge-builder`：

- 知识库正文目录是 `main` / `base` / `domain`，自身规范是根目录的 `spec-knowledge.md`
- 每目录**一个**索引：`index-<母目录路径>.md`（例：`index-domain-back_end-snow_world-data-display.md`）
- 只有三种文件：`index-xxx`（目录入口，表格写描述与使用场景）、`spec-xxx`（修改规范）、`manifest-xxx`（目录清单与边界）。不写 `overview-xxx` 或无前缀专题文件
- 清单按方向命名 `manifest-xxx.md`，例如 `manifest-concepts`、`manifest-domain`、`manifest-api`、`manifest-codebase`、`manifest-llm`。目录不默认生成 `manifest-<目录名>.md`
- 子域的 `spec-xxx` 与 `manifest-xxx` 放在该子域的 `base/`；每级子域目录都有 `base/`
- 禁止知识库内使用裸 `index.md` 作索引
- 子域未规定 → 再上溯 `base` 或 `main`

写入时若发现过时描述，文档顶标注：

```markdown
> ⚠️ 差异标注：最后同步 YYYY-MM-DD：此处 vs 代码
```

---

## 6. 常见失败 → 处理

| 现象 | 处理 |
|------|------|
| 去读 methodology/personal/candidate | 停止；知识库无此三目录，改读 spec-knowledge.md / main / base / domain |
| 同步时又创建 `index.md` | 只写 `index-domain-<代码端>-<产品线>-<主题>.md` |
| 主动弹同步清单 | 删除该段输出，只交代码说明 |
| 子域规则与项目架构冲突 | 以 `domain/back_end/base/spec-architecture.md` 为准，改子域文档；细则规范以该子域专页为准 |

---

## 7. 对应位置

- 本 Skill：[SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/knowledge-aware/SKILL.md)
- 构建规范：[knowledge-builder/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/knowledge-builder/SKILL.md)
- 知识库根索引：[index-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/index-knowledge.md)
- Skill 构建验证（base）：[spec-skill.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/base/spec-skill.md)

---

## 8. 最小示例

**「新增 POST /snow/material_post」**

1. 读 `domain/back_end/snow_world/data-display/`（含 `base/manifest-material.md`）、`domain/back_end/base/spec-http-api.md`、`domain/back_end/base/spec-architecture.md`
2. 改 handler / service / router
3. 只交付代码说明；用户再说「同步」时才更新 `manifest-api.md`、`spec-http-api.md`、`base/manifest-material.md` 和该目录的 `base/manifest-codebase.md`
