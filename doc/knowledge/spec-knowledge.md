# 知识库目录与文件规范

本文规定 `doc/knowledge/` 的目录怎么分、文件怎么命名。知识库自己的规则只写在本文件，不写进 `main`、`base`、`domain`。

## 1. 目录

`doc/knowledge/` 的正文目录只有三个：`main`、`base`、`domain`。本文件放在知识库根目录，不算第四个正文目录。

**图 1：知识库目录**

```mermaid
flowchart TB
  K[doc/knowledge]
  K --> SK[spec-knowledge.md 知识库自身规范]
  K --> M[main 项目整体规范与清单]
  K --> B[base 技术规范与架构设计]
  K --> D[domain 子域]
  D --> S[每个子域一个目录]
  S --> SO[overview / 专题文件 / 索引]
  S --> SB[base 子域公用的规范与清单]
  S --> SC[下一级子域]
```

**表 1：目录职责**

| 目录 | 放什么 | 不放什么 |
|------|--------|----------|
| `main` | 整个项目共用的规范、清单 | 代码、接口、错误码、数据、架构这类技术正文 |
| `base` | 项目级技术规范：代码规范、接口协议规范、错误码规范、数据规范、架构设计 | 项目目录、交付流程这类整体规范 |
| `domain` | 各个子域。每个子域一个目录，规范和清单放在该目录的 `base/` 里 | 用子域文件覆盖 `main` 的项目整体规范 |

知识库根目录另有 `index-knowledge.md` 和本文件。`main` 和 `base` 的区别：`main` 管整个项目怎么组织、怎么交付；`base` 管具体技术怎么写、架构怎么设计。

子域目录按 [main/manifest-domain.md](./main/manifest-domain.md) 的领域划分组织：一级按代码端 `back_end`、`front_end`、`minigame`、`ios_app`；`back_end` 与 `front_end` 下再按产品线 `drama`、`snow_world` 分，最后是具体子领域，例如 `domain/back_end/snow_world/baby-journal/`、`domain/front_end/drama/drama_walker/`。`minigame` 与 `ios_app` 不再分子目录。某一端没有对应代码的子领域，不在该端建目录。子域可以再分子目录。子域有对应技术规范时，该子域按自己的规范执行；没有时，按 `base` 的项目级技术规范执行。

### 1.1 子域的 base 目录

`domain` 下每一级子域目录都有一个 `base/`，包括 `back_end`、`back_end/drama` 这样的上层目录。`base/` 放该子域公用的 `spec-xxx` 和 `manifest-xxx`，对该子域及其下各级子域都适用。

**表 1.1：子域目录里放什么**

| 位置 | 放什么 |
|------|--------|
| `<子域>/` | 本目录索引、`overview-xxx`、专题文件、下一级子域目录、`base/` |
| `<子域>/base/` | 本目录索引、该子域公用的 `spec-xxx` 与 `manifest-xxx` |

- 子域的 `spec-xxx` 与 `manifest-xxx` 只能放在 `base/`，不放在子域目录本层。
- `base/` 的索引按通用规则命名，例如 `domain/back_end/drama/drama_walker/base/` 的索引是 `index-domain-back_end-drama-drama_walker-base.md`。
- 子域目录的索引登记 `base/` 的索引，不逐个列 `base/` 里的文件。
- `base/` 暂无规范或清单时，只放索引，并写明「暂无公用规范或清单」。
- 查子域规范时，从当前子域的 `base/` 开始，逐级向上找各级 `base/`，都没有再读项目级 `base/`。

## 2. 文件类型

**表 2：四种文件**

| 类型 | 文件名 | 存什么 |
|------|--------|--------|
| 规范 | `spec-xxx.md` | 某一个方面的具体规范。`xxx` 是规范名 |
| 清单 | `manifest-xxx.md` | 某一类具体内容的清单。`xxx` 是这份清单的内容名 |
| 架构设计 | `overview-xxx.md` | 某个项目或子项目的整体架构设计。`xxx` 是项目名或子项目名 |
| 索引 | `index-xxx.md` | 某一个目录的索引。`xxx` 是该目录相对 `doc/knowledge` 的路径，`/` 换成 `-` |

知识库根目录的索引是 `index-knowledge.md`。每个目录只保留一个索引。禁止 `index.md`、`路径名-index`、裸名 `manifest.md`。

专题文件保持语义文件名，不加这四种前缀。例如 `llm.md`。

**图 2：新建文件时选文件名**

```mermaid
flowchart TD
  Start[新建知识库文件] --> Kind{文件类型}
  Kind -->|规范| Spec["spec-xxx.md"]
  Kind -->|清单或整体概念| Man["manifest-xxx.md"]
  Kind -->|架构设计| Over["overview-xxx.md"]
  Kind -->|索引| Idx["index-xxx.md"]
  Kind -->|专题| Topic[语义文件名]
```

## 3. 清单规则

清单是具体内容的清单。`xxx` 写内容名，例如 `concepts`、`api`、`codebase`。

**表 3：清单规则**

| 规则 | 做法 |
|------|------|
| `main` 的清单 | 只保留 `manifest-concepts.md` 和 `manifest-domain.md`。项目整体概念写在前者，领域划分写在后者 |
| 目录默认文件 | 新建目录时生成索引。有总体设计时再写 `overview`。清单按实际内容另建 |
| 清单命名 | 按内容命名，例如 `manifest-concepts`、`manifest-domain`、`manifest-api`、`manifest-codebase` |
| 同一目录多份清单 | 每份只列一类内容 |
| 目录里有哪些知识文件 | 写在该目录唯一索引里 |

常见内容名：

| 内容名 | 文件 | 列什么 |
|--------|------|--------|
| concepts | `manifest-concepts.md` | 该范围共用的概念 |
| domain | `manifest-domain.md` | 项目的领域划分，只在 `main` |
| api | `manifest-api.md` | 该范围的接口 |
| codebase | `manifest-codebase.md` | 该范围关联的代码与配套路径 |

整体概念写入对应范围的 `manifest-concepts.md`。有接口就写 `manifest-api.md`。有代码路径就写 `manifest-codebase.md`。没有该类内容时，不建对应清单。

**表 4：当前落点**

| 内容 | 文件 |
|------|------|
| 知识库目录与文件规范 | `spec-knowledge.md` |
| 项目目录规范 | `main/spec-directory-structure.md` |
| futty_golang 子目录规范 | `base/spec-directory-<目录名>.md`，例如 `spec-directory-back_end.md` |
| 项目工作流规范 | `main/spec-ai-delivery.md` |
| 项目整体概念 | `main/manifest-concepts.md` |
| 领域划分 | `main/manifest-domain.md` |
| 代码分包规范 | `base/spec-code-packaging.md` |
| 接口协议规范 | `base/spec-http-api.md` |
| 接口清单 | `base/manifest-api.md` |
| 错误码 | 目前写在 `base/spec-http-api.md`，还没有独立的 `spec-error-code.md` |
| 数据规范 | `base/spec-db-schema.md`、`base/spec-storage-protocol.md` |
| 架构设计 | `base/overview-futty.md`、`base/spec-architecture.md` |
| Skill 规范 | `base/spec-skill.md` |
| 项目级代码清单 | `base/manifest-codebase.md` |
| 子域架构设计 | 该子域目录下的 `overview-<子项目>.md` |
| 子域规范 | 该子域 `base/` 下的 `spec-xxx.md`，例如 `domain/back_end/drama/drama_walker/base/spec-code-packaging.md` |
| 子域代码清单 | 该子域有代码路径时，写 `base/manifest-codebase.md` |

代码规范、函数流程规范目前还没有独立成篇。写成文后放进 `base/`，并登记到 `index-base.md`。

## 4. 读取顺序

**图 3：先读哪一份**

```mermaid
flowchart TD
  Start[要查的内容] --> Self{是知识库目录或文件名?}
  Self -->|是| SK[读 spec-knowledge.md]
  Self -->|否| Proj{是项目整体规范或清单?}
  Proj -->|是| Main[读 main]
  Proj -->|否| Dom{当前子域或上级子域的 base/ 有对应规范?}
  Dom -->|有| Domain[按离当前子域最近的那份执行]
  Dom -->|没有| Base[读项目级 base]
```

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目整体规范 | `main/` | 整个仓库共用、不随单个子域改口径的规范 |
| 技术规范 | `base/` 或子域的 `base/` | 代码、接口、错误码、数据、架构这类实现约定 |
| 子域 | `domain/<代码端>/<产品线>/<主题>/` | 一个产品主题在某一端的知识目录 |
| 子域 base | `domain/.../<子域>/base/` | 该子域公用的规范与清单所在目录，每级子域都有 |
| 清单 | `manifest-xxx.md` | 某一类具体内容的清单。`xxx` 是内容名，例如 concepts、domain、api、codebase |
| 索引 | `index-xxx.md` | 某一个目录的入口列表 |
