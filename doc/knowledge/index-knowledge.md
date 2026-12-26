# knowledge 索引

项目知识库根目录索引。正文目录只有 `main`、`base`、`domain`。知识库自己的目录和文件规则在 [spec-knowledge](./spec-knowledge.md)。

先按表 1 决定读哪一层，再打开对应索引里的正文。子域有对应技术规范时按子域执行；其余规范读项目级。

**表 1：规范从哪读**

| 规范 | 项目级 | 子域有专页时 |
|------|--------|--------------|
| 知识库目录与文件规范 | [spec-knowledge.md](./spec-knowledge.md) | 不覆盖 |
| 目录规范 | [main/spec-directory-structure.md](./main/spec-directory-structure.md) | 不覆盖 |
| 项目工作流 | [main/spec-ai-delivery.md](./main/spec-ai-delivery.md) | 不覆盖 |
| 项目清单 | [main/manifest-main.md](./main/manifest-main.md) | 不覆盖 |
| 代码分包规范 | [base/spec-code-packaging.md](./base/spec-code-packaging.md) | 读该子域的代码分包规范 |
| 架构设计 | [base/overview-futty.md](./base/overview-futty.md)、[base/spec-architecture.md](./base/spec-architecture.md) | 读该子域的 overview |
| 代码规范 | [base](./base/index-base.md) 中的代码规范 | 读该子域的代码规范 |
| 接口协议规范 | [base/spec-http-api.md](./base/spec-http-api.md) | 不覆盖 |
| 错误码 | 目前写在 [base/spec-http-api.md](./base/spec-http-api.md) | 不覆盖 |
| 数据规范 | [base/spec-db-schema.md](./base/spec-db-schema.md)、[base/spec-storage-protocol.md](./base/spec-storage-protocol.md) | 不覆盖 |
| 函数流程规范 | [base](./base/index-base.md) 中的函数流程规范 | 读该子域的函数流程规范 |
| Skill 规范 | [base/spec-skill.md](./base/spec-skill.md) | 不覆盖 |
| 技术清单 | [base/manifest-base.md](./base/manifest-base.md) | 读该子域的 `manifest-<主题>.md` |

**图 1：子域规范是否代替项目级技术规范**

```mermaid
flowchart TD
  Start[要执行的规范] --> Kind{是代码分包、代码规范或函数流程规范?}
  Kind -->|否| Project[读表 1 的项目级正文]
  Kind -->|是| Has{当前子域目录下有对应规范?}
  Has -->|有| Domain[按子域规范执行]
  Has -->|没有| Project
```

代码规范、函数流程规范的项目级正文放在 `base/`。这两类目前还没有独立成篇；写成文之后登记进 [base/manifest-base.md](./base/manifest-base.md) 和 [index-base.md](./base/index-base.md)。

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目整体规范 | `main/` | 整个仓库共用、不随单个子域改口径的规范 |
| 技术规范 | `base/` 或子域目录 | 代码、接口、错误码、数据、架构这类实现约定 |
| 子域 | `domain/<项目>/<主题>/` | 一个产品主题自己的知识目录 |
| 清单 | `manifest-xxx.md` | 某个方向有哪些文件，以及它引用哪些目录。`xxx` 是清单内容 |
| 项目工作流 | `main/spec-ai-delivery.md` | 从需求做到部署就绪的门禁入口，真源是 Delivery CLI |

## 目录

- [spec-knowledge](./spec-knowledge.md) - 知识库目录与文件规范
- [main](./main/index-main.md) - 项目整体规范与清单
- [base](./base/index-base.md) - 技术规范与架构设计
- [domain](./domain/index-domain.md) - 各子域的技术规范与清单
