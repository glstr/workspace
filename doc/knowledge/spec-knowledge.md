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
  S --> T[技术规范]
  S --> L[清单文件]
```

**表 1：目录职责**

| 目录 | 放什么 | 不放什么 |
|------|--------|----------|
| `main` | 整个项目共用的规范、清单 | 代码、接口、错误码、数据、架构这类技术正文 |
| `base` | 项目级技术规范：代码规范、接口协议规范、错误码规范、数据规范、架构设计 | 项目目录、交付流程这类整体规范 |
| `domain` | 各个子域。每个子域一个目录，放该子域的技术规范和清单 | 用子域文件覆盖 `main` 的项目整体规范 |

知识库根目录另有 `index-knowledge.md` 和本文件。`main` 和 `base` 的区别：`main` 管整个项目怎么组织、怎么交付；`base` 管具体技术怎么写、架构怎么设计。

子域目录按产品项目再分主题，例如 `domain/snow_world/baby-journal/`、`domain/drama/drama_walker/`。子域可以再分子目录。子域有对应技术规范时，该子域按自己的规范执行；没有时，按 `base` 的项目级技术规范执行。

## 2. 文件类型

**表 2：四种文件**

| 类型 | 文件名 | 存什么 |
|------|--------|--------|
| 规范 | `spec-xxx.md` | 某一个方面的具体规范。`xxx` 是规范名 |
| 清单 | `manifest-xxx.md` | 某个方向的具体清单，以及引用的目录。`xxx` 是这份清单的具体内容 |
| 架构设计 | `overview-xxx.md` | 某个项目或子项目的整体架构设计。`xxx` 是项目名或子项目名 |
| 索引 | `index-xxx.md` | 某一个目录的索引。`xxx` 是该目录相对 `doc/knowledge` 的路径，`/` 换成 `-` |

知识库根目录的索引是 `index-knowledge.md`。每个目录只保留一个索引。禁止 `index.md`、`路径名-index`、裸名 `manifest.md`。

概念、专题文件保持语义文件名，不加这四种前缀。例如 `concepts.md`、`llm.md`。

同一目录可以有多份清单，每份只列一个内容。当前各目录先各留一份：`main` 用 `manifest-main.md`，`base` 用 `manifest-base.md`，子域用 `manifest-<主题>.md`。

**图 2：新建文件时选文件名**

```mermaid
flowchart TD
  Start[新建知识库文件] --> Kind{文件类型}
  Kind -->|规范| Spec["spec-xxx.md"]
  Kind -->|清单| Man["manifest-xxx.md"]
  Kind -->|架构设计| Over["overview-xxx.md"]
  Kind -->|索引| Idx["index-xxx.md"]
  Kind -->|概念或专题| Topic[语义文件名]
```

**表 3：当前落点**

| 内容 | 文件 |
|------|------|
| 知识库目录与文件规范 | `spec-knowledge.md` |
| 项目目录规范 | `main/spec-directory-structure.md` |
| 项目工作流规范 | `main/spec-ai-delivery.md` |
| 项目整体概念 | `main/concepts.md` |
| 项目清单 | `main/manifest-main.md` |
| 代码分包规范 | `base/spec-code-packaging.md` |
| 接口协议规范 | `base/spec-http-api.md` |
| 错误码 | 目前写在 `base/spec-http-api.md`，还没有独立的 `spec-error-code.md` |
| 数据规范 | `base/spec-db-schema.md`、`base/spec-storage-protocol.md` |
| 架构设计 | `base/overview-futty.md`、`base/spec-architecture.md` |
| Skill 规范 | `base/spec-skill.md` |
| 技术清单 | `base/manifest-base.md` |
| 子域架构设计 | 该子域目录下的 `overview-<子项目>.md` |
| 子域清单 | 该子域目录下的 `manifest-<主题>.md` |

代码规范、函数流程规范目前还没有独立成篇。写成文后放进 `base/`，并登记到 `base/manifest-base.md`。

## 3. 读取顺序

**图 3：先读哪一份**

```mermaid
flowchart TD
  Start[要查的内容] --> Self{是知识库目录或文件名?}
  Self -->|是| SK[读 spec-knowledge.md]
  Self -->|否| Proj{是项目整体规范或清单?}
  Proj -->|是| Main[读 main]
  Proj -->|否| Dom{当前子域有对应技术规范?}
  Dom -->|有| Domain[按子域规范]
  Dom -->|没有| Base[读 base]
```

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目整体规范 | `main/` | 整个仓库共用、不随单个子域改口径的规范 |
| 技术规范 | `base/` 或子域目录 | 代码、接口、错误码、数据、架构这类实现约定 |
| 子域 | `domain/<项目>/<主题>/` | 一个产品主题自己的知识目录 |
| 清单 | `manifest-xxx.md` | 某个方向有哪些文件，以及它引用哪些目录。`xxx` 是清单内容 |
| 索引 | `index-xxx.md` | 某一个目录的入口列表 |
