# 知识库目录与文件规范

本文规定 `doc/knowledge/` 的目录怎么分、文件怎么命名、每类文件写什么。知识库自己的规则只写在本文件，不写进 `main`、`base`、`domain`。

## 1. 目录

`doc/knowledge/` 的正文目录只有三个：`main`、`base`、`domain`。本文件放在知识库根目录，不算第四个正文目录。

**图 1：知识库目录**

```mermaid
flowchart TB
  K[doc/knowledge]
  K --> SK[spec-knowledge.md 知识库自身规范]
  K --> M[main 项目整体规范与清单]
  K --> B[base 跨端的项目级规范与清单]
  K --> D[domain 子域]
  D --> S[每个子域一个目录]
  S --> SI[本目录索引]
  S --> SB[base 子域公用的规范与清单]
  S --> SC[下一级子域]
```

**表 1：目录职责**

| 目录 | 放什么 | 不放什么 |
|------|--------|----------|
| `main` | 整个项目共用的规范、清单 | 代码、接口、错误码、数据、架构这类技术正文 |
| `base` | 跨端、不属于任何一个子域的项目级技术规范与清单，例如 Skill 规范、scripts 目录规范、项目代码清单 | 只对某一端或某个子域生效的规范和清单，这些放进对应子域的 `base/` |
| `domain` | 各个子域。每个子域一个目录，规范和清单放在该目录的 `base/` 里；后端的架构、分包、接口协议、数据规范在 `domain/back_end/base/`，各端的目录规范在 `domain/<端>/base/spec-directory.md` | 用子域文件覆盖 `main` 的项目整体规范 |

知识库根目录另有 `index-knowledge.md` 和本文件。`main` 和 `base` 的区别：`main` 管整个项目怎么组织、怎么交付；`base` 放跨端的技术规范和清单。一份规范或清单只对某一端或某个子域生效时，放进那个子域的 `base/`，不放在项目级 `base/`。

子域目录按 [main/manifest-domain.md](./main/manifest-domain.md) 的领域划分组织：一级按代码端 `back_end`、`front_end`、`minigame`、`ios_app`；`back_end` 与 `front_end` 下再按产品线 `drama`、`snow_world` 分，最后是具体子领域，例如 `domain/back_end/snow_world/baby-journal/`、`domain/front_end/drama/drama_walker/`。`minigame` 与 `ios_app` 不再分子目录。某一端没有对应代码的子领域，不在该端建目录。子域可以再分子目录。

### 1.1 子域的 base 目录

`domain` 下每一级子域目录都有一个 `base/`，包括 `back_end`、`back_end/drama` 这样的上层目录。`base/` 放该子域公用的 `spec-xxx` 和 `manifest-xxx`，对该子域及其下各级子域都适用。

**表 1.1：子域目录里放什么**

| 位置 | 放什么 |
|------|--------|
| `<子域>/` | 本目录索引、`base/`、下一级子域目录 |
| `<子域>/base/` | 本目录索引、该子域公用的 `spec-xxx` 与 `manifest-xxx` |

- 子域的 `spec-xxx` 与 `manifest-xxx` 只能放在 `base/`，不放在子域目录本层。
- `base/` 的索引按通用规则命名，例如 `domain/back_end/drama/drama_walker/base/` 的索引是 `index-domain-back_end-drama-drama_walker-base.md`。
- 子域目录的索引登记 `base/` 的索引，不逐个列 `base/` 里的文件。
- `base/` 暂无规范或清单时，只放索引，并写明「暂无公用规范或清单」。
- 查子域规范或清单时，从当前子域的 `base/` 开始，逐级向上找各级 `base/`，都没有再读项目级 `base/`。

## 2. 文件类型

知识库默认只有三种文件：索引、规范、清单。除这三种外不建其他文件：不写 `overview-xxx` 这类总体设计，不写 `llm.md` 这类不带前缀的专题文件。

**表 2：三种文件**

| 类型 | 文件名 | 存什么 | 什么时候用 |
|------|--------|--------|------------|
| 索引 | `index-xxx.md` | 某一个目录的入口：目录放什么，目录下每个文件和子目录的描述、使用场景。`xxx` 是该目录相对 `doc/knowledge` 的路径，`/` 换成 `-` | 进入一个目录时先读，按使用场景找到要读的文件 |
| 规范 | `spec-xxx.md` | 某个方向的修改规范：这个方向的改动要遵守的约定、步骤和禁止项。`xxx` 是规范名 | 做这个方向的修改之前读，修改时按它执行 |
| 清单 | `manifest-xxx.md` | 某个方向的目录清单和边界范围：这个方向有哪些东西、在哪、属于谁、不属于谁。`xxx` 是清单名 | 查询时读；做完这个方向的修改后，同步更新这份清单 |

原本写在总体设计或专题文件里的内容，按用途拆开：要遵守的约定（分层、依赖方向、模板）写进对应的 `spec-xxx`；有哪些、在哪、边界在哪（模块、代码路径、接口、页面、端口、流程说明）写进对应的 `manifest-xxx`。

**图 2：新建文件时选类型**

```mermaid
flowchart TD
  Start[要写进知识库的内容] --> Q1{是目录入口?}
  Q1 -->|是| Idx["index-xxx.md"]
  Q1 -->|否| Q2{是修改时必须遵守的约定?}
  Q2 -->|是| Spec["spec-xxx.md"]
  Q2 -->|否| Man["manifest-xxx.md：有哪些、在哪、边界在哪"]
```

## 3. 索引规则

**表 3：索引规则**

| 规则 | 做法 |
|------|------|
| 命名 | `index-<路径>.md`。知识库根目录的索引是 `index-knowledge.md`。禁止 `index.md`、`路径名-index` |
| 数量 | 每个目录有且只有一个索引 |
| 开头 | 一段话说明本目录放什么 |
| 文件登记 | 用表格列出本目录下的每个文件和子目录：名称与链接、描述、使用场景。子目录登记它的索引 |
| 使用场景 | 写「什么时候读这份文件」，例如「改本领域 Go 代码之前」「查本领域有哪些接口时」 |
| 维护 | 新增、删除、改名文件或子目录时，同步改本目录索引 |

## 4. 规范规则

**表 4：规范规则**

| 规则 | 做法 |
|------|------|
| 命名 | `spec-<规范名>.md`，规范名写方向，例如 `spec-code-packaging`、`spec-http-api` |
| 写什么 | 这个方向的修改要遵守的约定、步骤、模板和禁止项 |
| 不写什么 | 具体有哪些模块、路径、接口。这些写进清单，规范里链接过去 |
| 使用 | 做这个方向的修改之前读，修改时按它执行 |
| 子域覆盖 | 同名规范离当前子域最近的那份生效。代码分包、代码规范、函数流程这类技术规范，下级子域 `base/` 有同名规范时按下级执行；目录规范、工作流、接口协议、数据规范不再往下级覆盖 |

## 5. 清单规则

**表 5：清单规则**

| 规则 | 做法 |
|------|------|
| 命名 | `manifest-<清单名>.md`，清单名写方向：内容类别（`concepts`、`domain`、`api`、`codebase`）或一个功能方向（例如 `llm`、`es`） |
| 写什么 | 这个方向的范围和边界（属于、不属于、与谁相关），以及目录清单（路径、页面、接口、端口等和说明）。需要时附核心流程与数据模型的说明 |
| 不写什么 | 修改时要遵守的约定。这些写进规范 |
| 查询 | 查某个方向有哪些东西、在哪、归谁时，读对应清单 |
| 维护 | 做完这个方向的修改后，同步更新对应清单：新增或删除路径、接口、页面，边界变化 |
| 同一目录多份清单 | 每份只列一个方向 |
| `main` 的清单 | 只保留 `manifest-concepts.md` 和 `manifest-domain.md`。项目整体概念写在前者，领域划分写在后者 |

**表 5.1：常见清单名**

| 清单名 | 文件 | 列什么 |
|--------|------|--------|
| concepts | `manifest-concepts.md` | 该范围共用的概念 |
| domain | `manifest-domain.md` | 项目的领域划分，只在 `main` |
| codebase | `manifest-codebase.md` | 该范围的定位、边界，以及关联的代码目录、页面与配套路径 |
| api | `manifest-api.md` | 该范围的接口 |
| 功能方向 | `manifest-<方向>.md` | 某一个功能方向的范围、边界、目录、流程与接口，例如 `manifest-llm.md` |

有代码路径的子域都写 `base/manifest-codebase.md`。有后端接口就写 `base/manifest-api.md`。某个功能方向内容较多时，单独写 `manifest-<方向>.md`。没有该类内容时，不建对应清单。

## 6. 当前落点

**表 6：当前落点**

| 内容 | 文件 |
|------|------|
| 知识库目录与文件规范 | `spec-knowledge.md` |
| 项目目录规范 | `main/spec-directory-structure.md` |
| futty_golang 子目录规范 | 各端 `domain/<端>/base/spec-directory.md`；`sql/` 在 `domain/back_end/base/spec-directory-sql.md`；`scripts/` 跨端，在 `base/spec-directory-scripts.md` |
| 项目工作流规范 | `main/spec-ai-delivery.md` |
| 工作流各段的知识库使用规范 | `main/spec-workflow-requirement.md`、`main/spec-workflow-tech.md`、`main/spec-workflow-coding.md` |
| 项目整体概念 | `main/manifest-concepts.md` |
| 领域划分 | `main/manifest-domain.md` |
| 后端架构规范（分层、数据流、跨模块约定） | `domain/back_end/base/spec-architecture.md` |
| 后端代码分包规范 | `domain/back_end/base/spec-code-packaging.md` |
| 后端接口协议规范 | `domain/back_end/base/spec-http-api.md` |
| 错误码 | 目前写在 `domain/back_end/base/spec-http-api.md`，还没有独立的 `spec-error-code.md` |
| 后端数据规范 | `domain/back_end/base/spec-db-schema.md`、`domain/back_end/base/spec-storage-protocol.md` |
| Skill 规范 | `base/spec-skill.md` |
| 项目代码清单（顶层目录、端口） | `base/manifest-codebase.md` |
| 后端模块清单 | `domain/back_end/base/manifest-codebase.md` |
| 作品墙前端路由 | `domain/front_end/snow_world/base/manifest-codebase.md` |
| snow_world 接口清单（`/snow/...`） | `domain/back_end/snow_world/base/manifest-api.md` |
| 子域规范 | 该子域 `base/` 下的 `spec-xxx.md`，例如 `domain/back_end/drama/drama_walker/base/spec-code-packaging.md` |
| 子域定位、边界与代码清单 | 该子域 `base/manifest-codebase.md` |
| 子域接口清单 | 该子域 `base/manifest-api.md` |
| 子域功能方向清单 | 该子域 `base/manifest-<方向>.md`，例如 `domain/back_end/snow_world/common/base/manifest-llm.md` |

代码规范、函数流程规范目前还没有独立成篇。写成文后放进它生效的那一级子域的 `base/`（例如后端通用的放 `domain/back_end/base/`），并登记到该 `base/` 的索引。

## 7. 读取顺序

**图 3：先读哪一份**

```mermaid
flowchart TD
  Start[要查的内容] --> Self{是知识库目录或文件名?}
  Self -->|是| SK[读 spec-knowledge.md]
  Self -->|否| Proj{是项目整体规范或清单?}
  Proj -->|是| Main[读 main]
  Proj -->|否| Dom{当前子域或上级子域的 base/ 有对应规范或清单?}
  Dom -->|有| Domain[按离当前子域最近的那份执行]
  Dom -->|没有| Base[读项目级 base]
```

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目整体规范 | `main/` | 整个仓库共用、不随单个子域改口径的规范 |
| 技术规范 | 子域的 `base/`，跨端的在项目级 `base/` | 代码、接口、错误码、数据、架构这类实现约定 |
| 子域 | `domain/<代码端>/<产品线>/<主题>/` | 一个产品主题在某一端的知识目录 |
| 子域 base | `domain/.../<子域>/base/` | 该子域公用的规范与清单所在目录，每级子域都有 |
| 索引 | `index-xxx.md` | 某一个目录的入口，列出目录下文件的描述和使用场景 |
| 规范 | `spec-xxx.md` | 某个方向的修改规范，做该方向修改时必须遵守 |
| 清单 | `manifest-xxx.md` | 某个方向的目录清单和边界范围，查询时读，修改后更新 |
