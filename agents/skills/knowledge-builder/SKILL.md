---
name: "knowledge-builder"
description: "构建/维护知识库：正文目录 main=项目整体规范与清单；base=技术规范与架构设计；domain=各子域技术规范与清单。知识库自身规则是 doc/knowledge/spec-knowledge.md。索引 index-xxx，规范 spec-xxx，清单 manifest-xxx，架构设计 overview-xxx。工作流入口是 doc/knowledge/main/spec-ai-delivery.md。Invoke when 创建/更新项目知识库、doc/knowledge 目录结构，或新增 domain/main/base 文档。"
---

# Knowledge Builder

构建和维护项目知识库（`doc/knowledge/`）。正文目录只有 `main`、`base`、`domain`。知识库自己的目录和文件规则只写在根目录的 `spec-knowledge.md`。

> **边界**
> - 与 `knowledge-aware`：本 Skill 管目录骨架与索引规范；读库/按需同步走 `knowledge-aware`。
> - 与 `rd-workflow`：需求四件套在 `doc/rd/`（与 knowledge 同级），不归入知识库正文目录。
> - `doc/template/`、`agents/` 与 knowledge 同级。

---

## 1. 作用与触发时机

| 场景 | 是否必须 Invoke |
|------|----------------|
| 创建/初始化知识库目录 | 是 |
| 新增 main / base / 子域文档骨架 | 是 |
| 调整知识库组织结构或索引命名 | 是 |
| 开 RD / 写 PRD | 否 → `rd-workflow` |
| 仅读知识库再改代码 | 否 → `knowledge-aware` |

---

## 2. 前置检查

- [ ] 已读 [spec-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/spec-knowledge.md)
- [ ] 确认落盘在 `doc/knowledge/{main,base,domain}/`，禁止再建 methodology / personal / candidate
- [ ] 目标目录若已有多个索引，或仍是 `index.md` / `路径名-index` → 合并为唯一的 `index-<母目录路径>.md`
- [ ] 读现有 `index-knowledge.md` 与对应层索引，避免撞名

---

## 3. 目录结构（强制）

```
doc/
├── knowledge/
│   ├── index-knowledge.md
│   ├── spec-knowledge.md              # 知识库自身规范，放在根目录
│   ├── main/                          # 项目整体规范与清单
│   │   ├── index-main.md
│   │   ├── manifest-concepts.md
│   │   ├── manifest-domain.md         # 领域划分
│   │   └── spec-directory-structure.md / spec-ai-delivery.md
│   ├── base/                          # 技术规范与架构设计
│   │   ├── index-base.md
│   │   ├── manifest-api.md
│   │   ├── manifest-codebase.md
│   │   └── overview-futty.md / spec-architecture.md / spec-code-packaging.md / spec-http-api.md / …
│   └── domain/                        # 各子域
│       ├── index-domain.md
│       ├── back_end/<drama|snow_world>/<主题>/ …
│       ├── front_end/<drama|snow_world>/<主题>/ …
│       ├── minigame/                  # 不再分子目录
│       └── ios_app/                   # 不再分子目录，每个 App 一份 overview
│       # 每一级子域目录都有 base/，放该子域公用的 spec-xxx 与 manifest-xxx
├── rd/
└── template/
```

### 3.1 目录职责

| 目录 | 写什么 | 不写什么 |
|------|--------|----------|
| **main** | 项目整体规范与清单：目录规范、工作流、整体概念清单 | 代码、接口、错误码、数据、架构这类技术正文 |
| **base** | 代码规范、接口协议规范、错误码规范、数据规范、架构设计、Skill 规范 | 项目目录、交付流程这类整体规范 |
| **domain** | 每个子域自己的总体设计、专题文件；规范和清单放在该子域的 `base/` | 用子域文件覆盖 `main` 的项目整体规范 |

### 3.2 继承规则（硬约束）

读取顺序以 `index-knowledge.md` 的使用规则为准。代码分包规范、代码规范、函数流程规范：从当前子域的 `base/` 逐级向上找，有对应文件就按子域执行，没有则读项目级 `base`。目录规范和项目工作流只读 `main`。架构设计、接口协议、数据规范、Skill 规范的项目级正文读 `base`。知识库目录和文件规则只读 `spec-knowledge.md`。整体概念读 `main/manifest-concepts.md`。

### 3.3 文件命名（硬约束）

命名以 [spec-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/spec-knowledge.md) 为准。

| 类型 | 格式 | xxx |
|------|------|-----|
| 索引 | `index-xxx.md` | 所在目录相对 `doc/knowledge` 的路径，`/` 换成 `-`。根目录用 `knowledge` |
| 规范 | `spec-xxx.md` | 规范名 |
| 清单 | `manifest-xxx.md` | 这份清单的具体内容，例如 `concepts`、`api`、`codebase`。禁止裸名 `manifest.md` |
| 架构设计 | `overview-xxx.md` | 项目名或子项目名。仓库级是 `futty` |

1. **每个目录只保留一个索引文件**。
2. 禁止 `index.md`、`路径名-index`。
3. 清单按内容命名。目录不默认生成 `manifest-<目录名>.md`。
4. 新增/删除正文后，更新本目录唯一索引；若已有对应内容清单，再更新该清单。视情况更新上级索引。

### 3.4 子域目录推荐正文（非索引）

领域划分以 [manifest-domain.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/manifest-domain.md) 为准。新建子域时先选代码端，再选产品线和主题：

| 代码端 | 路径 | 涵盖 |
|--------|------|------|
| back_end | `domain/back_end/<drama|snow_world>/<主题>/` | 后端 projects 与 application |
| front_end | `domain/front_end/<drama|snow_world>/<主题>/` | Web 工程与页面 |
| minigame | `domain/minigame/` | 小游戏，不再分子目录 |
| ios_app | `domain/ios_app/` | iOS App，不再分子目录，每个 App 一份 `overview-<工程名>.md` |

同一主题前后端都有代码时，两端各建一个目录；只有一端有代码时，只在那一端建。

每个子域目录至少：

| 文件 | 用途 |
|------|------|
| `overview-<主题>.md` | 总体设计：功能、边界、核心流程。`<主题>` 是项目名（上层目录可没有） |
| `index-domain-<代码端>-<产品线>-<主题>.md` | 本目录唯一索引，登记 overview、专题文件、`base/` 索引和下一级子域 |
| `base/index-domain-<代码端>-<产品线>-<主题>-base.md` | `base/` 的唯一索引；暂无内容时写「暂无公用规范或清单」 |

按需放进 `base/`（须登记进 `base/` 的索引），优先覆盖子域技术规范：

| 建议文件 | 用途 |
|----------|------|
| `base/manifest-concepts.md` | 本子域概念清单 |
| `base/manifest-api.md` | 本子域接口清单 |
| `base/manifest-codebase.md` | 本子域代码清单 |
| `base/spec-code-packaging.md` | 本子域代码分包规范 |

详细设计、专题文件（例如 `design.md`、`llm.md`）放在子域目录本层，不放进 `base/`。

未写明的条款继承 §3.2。

---

## 4. 执行流程

### 4.1 初始化知识库

1. 确保存在 `spec-knowledge.md`、`main/`、`base/`、`domain/`。不要为 `spec-knowledge` 新建文件夹。
2. 写入/校正索引：`index-knowledge.md`、`index-main.md`、`index-base.md`、`index-domain.md`。
3. `main/` 写入 `manifest-concepts.md` 和 `manifest-domain.md`。`base/` 有接口时写 `manifest-api.md`，有代码路径时写 `manifest-codebase.md`。不要为任何目录默认生成 `manifest-<目录名>.md`。

### 4.2 新增主题子域

1. 按 `main/manifest-domain.md` 选定代码端与产品线，例如 `back_end/snow_world`
2. `mkdir -p doc/knowledge/domain/<代码端>/<产品线>/<主题>/base`；上级目录若新建，也各建 `base/`
3. 写 `overview-<主题>.md`
4. 写唯一索引 `index-domain-<代码端>-<产品线>-<主题>.md`，以及 `base/` 的索引
5. 有代码路径时写 `base/manifest-codebase.md`；有接口时写 `base/manifest-api.md`；有概念时写 `base/manifest-concepts.md`
6. 在上级索引追加一行，上级目录若新建则逐级补索引直到 `index-domain.md`；同时更新 `main/manifest-domain.md`
7. 若用户要同步架构总览，再改 `base/spec-architecture.md`（须用户明确要求同步时，或本任务即改知识库）

### 4.3 新增 main / base 文档

1. 正文写入对应目录
2. 更新该目录的索引。整体概念写入 `main/manifest-concepts.md`。接口写入 `base/manifest-api.md`。代码路径写入项目级 `base/manifest-codebase.md`；子域的代码路径写入该子域 `base/manifest-codebase.md`。

### 4.4 索引格式示例

```markdown
# index-domain-<项目>

<一句话分类说明>

## 文档

- overview-<项目名>.md - 总体设计
- manifest-api.md - 接口清单（有则列）
```

---

## 5. 常见失败 → 处理

| 现象 | 原因 | 处理 |
|------|------|------|
| 又建了 methodology/personal/candidate | 沿用旧八大类 | 删除或迁出 knowledge |
| 同目录有 `index.md` 或 `路径名-index` | 旧命名残留 | 合并进 `index-<母目录路径>.md` 后删旧文件 |
| 写成 `manifest.md` 或新建 `spec-knowledge/` | 未按文件名和落点 | 改成 `manifest-xxx.md`；规范留在知识库根目录 |
| 目录下默认生成 `manifest-<目录名>.md` | 把目录名当成清单内容 | 删掉默认文件；清单改按内容命名，例如 `manifest-concepts` |
| 整体概念仍写在 `concepts.md` | 概念未迁入清单 | 迁到 `manifest-concepts.md` 后删 `concepts.md` |
| 把架构设计或代码分包写进 main | 未按 main / base 分工 | 挪到 `base/` |
| 把 RD 四件套写进 knowledge | 目录混淆 | RD 只放 `doc/rd/` |

---

## 6. 对应位置

- 本 Skill：[SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/knowledge-builder/SKILL.md)
- 知识库根索引：[index-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/index-knowledge.md)
- 知识库目录与文件规范：[spec-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/spec-knowledge.md)
- 目录规范正文：[spec-directory-structure.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-directory-structure.md)
- 分包规范正文：[spec-code-packaging.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/base/spec-code-packaging.md)
- 联动读取：[knowledge-aware/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/knowledge-aware/SKILL.md)
