# knowledge 索引

项目知识库根目录索引。正文目录只有 `main`、`base`、`domain`。知识库自己的目录和文件规则在 [spec-knowledge](./spec-knowledge.md)。

先按表 1 决定读哪一层，再打开对应索引里的正文。子域的规范和清单放在各级子域目录的 `base/` 里：从当前子域的 `base/` 逐级向上找，找到就按子域执行；都没有再读项目级。

**表 1：规范从哪读**

| 规范 | 项目级 | 子域有专页时 |
|------|--------|--------------|
| 知识库目录与文件规范 | [spec-knowledge.md](./spec-knowledge.md) | 不覆盖 |
| 目录规范 | [main/spec-directory-structure.md](./main/spec-directory-structure.md) | 不覆盖 |
| futty_golang 子目录规范 | [base](./base/index-base.md) 中的 `spec-directory-<目录名>.md` | 不覆盖 |
| 项目工作流 | [main/spec-ai-delivery.md](./main/spec-ai-delivery.md) | 不覆盖 |
| 项目整体概念 | [main/manifest-concepts.md](./main/manifest-concepts.md) | 不覆盖 |
| 领域划分 | [main/manifest-domain.md](./main/manifest-domain.md) | 不覆盖 |
| 代码分包规范 | [base/spec-code-packaging.md](./base/spec-code-packaging.md) | 读该子域的代码分包规范 |
| 架构设计 | [base/overview-futty.md](./base/overview-futty.md)、[base/spec-architecture.md](./base/spec-architecture.md) | 读该子域的 overview |
| 代码规范 | [base](./base/index-base.md) 中的代码规范 | 读该子域的代码规范 |
| 接口协议规范 | [base/spec-http-api.md](./base/spec-http-api.md) | 不覆盖 |
| 接口清单 | [base/manifest-api.md](./base/manifest-api.md) | 读该子域 `base/manifest-api.md` |
| 代码清单 | [base/manifest-codebase.md](./base/manifest-codebase.md) | 读该子域 `base/manifest-codebase.md` |
| 错误码 | 目前写在 [base/spec-http-api.md](./base/spec-http-api.md) | 不覆盖 |
| 数据规范 | [base/spec-db-schema.md](./base/spec-db-schema.md)、[base/spec-storage-protocol.md](./base/spec-storage-protocol.md) | 不覆盖 |
| 函数流程规范 | [base](./base/index-base.md) 中的函数流程规范 | 读该子域的函数流程规范 |
| Skill 规范 | [base/spec-skill.md](./base/spec-skill.md) | 不覆盖 |

**图 1：子域规范是否代替项目级技术规范**

```mermaid
flowchart TD
  Start[要执行的规范] --> Kind{是代码分包、代码规范或函数流程规范?}
  Kind -->|否| Project[读表 1 的项目级正文]
  Kind -->|是| Has{当前子域或上级子域的 base/ 有对应规范?}
  Has -->|有| Domain[按子域规范执行]
  Has -->|没有| Project
```

代码规范、函数流程规范的项目级正文放在 `base/`。这两类目前还没有独立成篇；写成文之后登记进 [index-base.md](./base/index-base.md)。若已有对应内容清单，再登记进该清单。

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目整体规范 | `main/` | 整个仓库共用、不随单个子域改口径的规范 |
| 技术规范 | `base/` 或子域的 `base/` | 代码、接口、错误码、数据、架构这类实现约定 |
| 子域 | `domain/<代码端>/<产品线>/<主题>/` | 一个产品主题在某一端的知识目录 |
| 清单 | `manifest-xxx.md` | 某一类具体内容的清单。`xxx` 是内容名，例如 concepts、domain、api、codebase |
| 项目工作流 | `main/spec-ai-delivery.md` | 从需求做到部署就绪的门禁入口，真源是 Delivery CLI |

## 目录

- [spec-knowledge](./spec-knowledge.md) - 知识库目录与文件规范
- [main](./main/index-main.md) - 项目整体规范与清单
- [base](./base/index-base.md) - 技术规范与架构设计
- [domain](./domain/index-domain.md) - 各子域的技术规范与清单
