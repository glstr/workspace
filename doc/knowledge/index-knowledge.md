# knowledge 索引

项目知识库根目录索引。知识库**只保留三个子目录**：`main`、`domain`、`base`。

`knowledge` 与 `template`、`rd`、`agents` 为同级目录（知识库正文在 `doc/knowledge/`；Skill 在仓库 `agents/`）。

项目工作流规范入口是 [spec-ai-delivery.md](./spec-ai-delivery.md)，与本索引同放在 `doc/knowledge/`，不放进三个子目录。

## 知识库使用规则

先按下面的表决定读哪一层，再打开对应索引里的正文。领域只覆盖表中标了「可被领域覆盖」的三类；其余规范始终读项目级，不看领域目录里有没有同名文件。

**表 1：规范从哪读**

| 规范 | 项目级 | 领域有专页时 |
|------|--------|----------------|
| 文件命名规范 | [spec-file-naming.md](./spec-file-naming.md)，项目级正文在 [main/spec-file-naming.md](./main/spec-file-naming.md) | 不覆盖，仍读项目级 |
| 目录规范 | [main/spec-directory-structure.md](./main/spec-directory-structure.md) | 不覆盖，仍读项目级 |
| 代码分包规范 | [main/spec-code-packaging.md](./main/spec-code-packaging.md) | 读该领域的代码分包规范 |
| 架构规范 | [main/spec-architecture.md](./main/spec-architecture.md) | 不覆盖，仍读项目级 |
| 代码规范 | [base](./base/index-base.md) 中的代码规范 | 读该领域的代码规范 |
| 接口协议规范 | [base/spec-http-api.md](./base/spec-http-api.md) | 不覆盖，仍读项目级 |
| 存储协议规范 | [base/spec-storage-protocol.md](./base/spec-storage-protocol.md) | 不覆盖，仍读项目级 |
| 函数流程规范 | [base](./base/index-base.md) 中的函数流程规范 | 读该领域的函数流程规范 |
| Skill 规范 | [base/spec-skill.md](./base/spec-skill.md) | 不覆盖，仍读项目级 |
| 项目工作流 | [spec-ai-delivery.md](./spec-ai-delivery.md) | 不覆盖，仍读 spec-ai-delivery.md |

**图 1：领域规范是否代替项目级**

```mermaid
flowchart TD
  Start[要执行的规范] --> Kind{是代码分包、代码规范或函数流程规范?}
  Kind -->|否| Project[读表 1 的项目级正文]
  Kind -->|是| Has{当前领域目录下有对应规范?}
  Has -->|有| Domain[按领域规范执行]
  Has -->|没有| Project
```

代码规范、函数流程规范的项目级正文放在 `base/`。这两类目前还没有独立成篇；写成文之后登记进 [index-base.md](./base/index-base.md)，不写到 `main/`。

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目级 | `main/` 或 `base/` 或 `spec-ai-delivery.md` | 整个仓库共用的规范，不随单个领域改口径 |
| 领域级 | `domain/<项目>/<主题>/` | 只约束该领域；仅表 1 允许覆盖的三类可以替换项目级 |
| 项目工作流 | `spec-ai-delivery.md` | 从需求做到部署就绪的门禁入口，真源是 Delivery CLI |

## 三目录职责

| 目录 | 写什么 |
|------|--------|
| **main** | 整体概念、项目总体设计、架构规范、目录规范、代码分包规范、文件命名规范 |
| **base** | 代码规范、接口协议规范、存储协议规范、函数流程规范、Skill 规范、数据规范与 schema |
| **domain** | 各领域的概念、详细设计、服务架构、服务分层；以及该领域自己的代码分包规范、代码规范、函数流程规范 |

## 子目录

- [spec-file-naming.md](./spec-file-naming.md) - 知识库文件命名入口
- [main](./main/index-main.md) - 架构、目录、分包与文件命名
- [domain](./domain/index-domain.md) - 按 snow_world / drama / minigame 组织的领域设计
- [base](./base/index-base.md) - 代码、接口协议、存储协议、函数流程、Skill
- [spec-ai-delivery.md](./spec-ai-delivery.md) - 项目工作流规范入口
