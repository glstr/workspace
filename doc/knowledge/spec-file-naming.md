# 文件命名规范

本文件是知识库文件命名入口，与 [main/spec-file-naming.md](./main/spec-file-naming.md) 是同一套规则。改规则时两处一起改。

知识库里的索引、规范、总体设计按下面三种前缀命名。概念、专题等其他正文不套这三种前缀。

**图 1：选文件名**

```mermaid
flowchart TD
  Start[新建知识库文件] --> T{文件类型?}
  T -->|索引| I["index-xxx.md"]
  T -->|规范| S["spec-xxx.md"]
  T -->|总体设计| O["overview-xxx.md"]
  T -->|概念或专题| K[保持语义文件名，不加这三种前缀]
```

**表 1：三类文件名**

| 类型 | 格式 | xxx 怎么取 |
|------|------|------------|
| 索引 | `index-xxx.md` | 文件所在目录相对 `doc/knowledge` 的路径，`/` 换成 `-`。知识库根目录用 `knowledge`，得到 `index-knowledge.md` |
| 规范 | `spec-xxx.md` | 规范名，小写英文，词之间用 `-`。目录规范是 `spec-directory-structure.md`，代码分包规范是 `spec-code-packaging.md` |
| 总体设计 | `overview-xxx.md` | 项目名。仓库级用 `futty`。产品项目用该目录名（`snow_world`、`drama`、`minigame`）。主题用主题目录名（`drama_walker`、`baby-journal`）。`front_end`、`back_end` 以及 `user` / `content` / `monetize` / `growth` 用最近的主题或产品项目名，不用分层目录名 |

每个目录只保留一个索引。禁止 `index.md`、`路径名-index`、`knowledge-*-index.md`。

领域下的规范同样用 `spec-xxx.md`，例如 `domain/drama/drama_walker/back_end/spec-code-packaging.md`。

**表 2：项目级规范名**

| 规范 | 文件 |
|------|------|
| 文件命名 | `spec-file-naming.md`（本文件，以及 `main/spec-file-naming.md`） |
| 目录 | `main/spec-directory-structure.md` |
| 代码分包 | `main/spec-code-packaging.md` |
| 架构 | `main/spec-architecture.md` |
| 接口协议 | `base/spec-http-api.md` |
| 存储协议 | `base/spec-storage-protocol.md` |
| Skill | `base/spec-skill.md` |
| 数据 / schema | `base/spec-db-schema.md` |
| 项目工作流 | `spec-ai-delivery.md`（与本文件同放在 `doc/knowledge/`） |

**表 3：示例**

| 所在目录 | 文件名 |
|----------|--------|
| `doc/knowledge/` | `index-knowledge.md` |
| `doc/knowledge/main/` | `index-main.md`、`overview-futty.md` |
| `doc/knowledge/domain/drama/drama_walker/` | `index-domain-drama-drama_walker.md`、`overview-drama_walker.md` |
| `doc/knowledge/domain/drama/drama_walker/back_end/user/` | `index-domain-drama-drama_walker-back_end-user.md`、`overview-drama_walker.md` |

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 母目录 | 文件所在目录 | 索引文件名里的路径，就是这个目录相对 `doc/knowledge` 的路径 |
| 规范名 | `spec-` 后面的 xxx | 这份规范管什么，不带 `spec-` 前缀 |
| 项目名 | `overview-` 后面的 xxx | 总体设计所描述的仓库、产品项目或主题 |
