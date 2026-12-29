# knowledge 索引

项目知识库根目录索引。正文目录只有 `main`、`base`、`domain`。知识库只有三种文件：索引 `index-xxx`、规范 `spec-xxx`、清单 `manifest-xxx`，规则在 [spec-knowledge](./spec-knowledge.md)。

先按表 1 决定读哪一份，再打开对应正文。修改某个方向之前读对应的规范；查询时读对应的清单，修改完成后更新清单。规范和清单放在它生效的那一级目录：整个项目共用的在 `main`，跨端的在 `base`，只对某一端或某个子域生效的在该子域的 `base/`。查子域时从当前子域的 `base/` 逐级向上找，用离当前子域最近的那份。

**表 1：规范和清单在哪**

| 内容 | 位置 | 下级子域可覆盖 |
|------|------|----------------|
| 知识库目录与文件规范 | [spec-knowledge.md](./spec-knowledge.md) | 否 |
| 项目目录规范 | [main/spec-directory-structure.md](./main/spec-directory-structure.md) | 否 |
| 项目工作流 | [main/spec-ai-delivery.md](./main/spec-ai-delivery.md) | 否 |
| 工作流各段的知识库使用规范 | 需求 [main/spec-workflow-requirement.md](./main/spec-workflow-requirement.md)、技术 [main/spec-workflow-tech.md](./main/spec-workflow-tech.md)、代码 [main/spec-workflow-coding.md](./main/spec-workflow-coding.md) | 否 |
| 项目整体概念 | [main/manifest-concepts.md](./main/manifest-concepts.md) | 否 |
| 领域划分 | [main/manifest-domain.md](./main/manifest-domain.md) | 否 |
| Skill 规范 | [base/spec-skill.md](./base/spec-skill.md) | 否 |
| scripts 目录规范 | [base/spec-directory-scripts.md](./base/spec-directory-scripts.md) | 否 |
| 项目代码清单（顶层目录、端口） | [base/manifest-codebase.md](./base/manifest-codebase.md) | — |
| 各端目录规范 | `domain/<端>/base/spec-directory.md`，例如 [back_end](./domain/back_end/base/spec-directory.md)、[front_end](./domain/front_end/base/spec-directory.md)；sql 见 [spec-directory-sql.md](./domain/back_end/base/spec-directory-sql.md) | 否 |
| 后端架构规范 | [domain/back_end/base/spec-architecture.md](./domain/back_end/base/spec-architecture.md) | 否 |
| 后端代码分包规范 | [domain/back_end/base/spec-code-packaging.md](./domain/back_end/base/spec-code-packaging.md) | 是，例如 drama_walker |
| 后端接口协议与错误码 | [domain/back_end/base/spec-http-api.md](./domain/back_end/base/spec-http-api.md) | 否 |
| 后端数据规范 | [spec-db-schema.md](./domain/back_end/base/spec-db-schema.md)、[spec-storage-protocol.md](./domain/back_end/base/spec-storage-protocol.md)（都在 `domain/back_end/base/`） | 否 |
| 代码规范、函数流程规范 | 暂未成篇；写成后放进生效那一级子域的 `base/` | 是 |
| 子域定位、边界与代码 | 该子域 `base/manifest-codebase.md` | — |
| 子域接口 | 该子域 `base/manifest-api.md`，例如 [snow_world 的 `/snow/...`](./domain/back_end/snow_world/base/manifest-api.md) | — |
| 功能方向清单 | 该子域 `base/manifest-<方向>.md`，例如 common 的 `manifest-llm.md` | — |

**图 1：子域规范从哪一级生效**

```mermaid
flowchart TD
  Start[要执行的规范] --> Main{是项目整体规范?}
  Main -->|是| M[读 main]
  Main -->|否| Has{当前子域或上级子域的 base/ 有对应规范?}
  Has -->|有| Domain[按离当前子域最近的那份执行]
  Has -->|没有| Base[读项目级 base]
```

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 项目整体规范 | `main/` | 整个仓库共用、不随单个子域改口径的规范 |
| 技术规范 | 子域的 `base/`，跨端的在项目级 `base/` | 代码、接口、错误码、数据、架构这类实现约定 |
| 子域 | `domain/<代码端>/<产品线>/<主题>/` | 一个产品主题在某一端的知识目录 |
| 索引 | `index-xxx.md` | 某一个目录的入口，列出目录下文件的描述和使用场景 |
| 规范 | `spec-xxx.md` | 某个方向的修改规范，做该方向修改时必须遵守 |
| 清单 | `manifest-xxx.md` | 某个方向的目录清单和边界范围，查询时读，修改后更新 |
| 项目工作流 | `main/spec-ai-delivery.md` | 从需求做到部署就绪的门禁入口，真源是 Delivery CLI |

## 目录

| 名称 | 描述 | 使用场景 |
|------|------|----------|
| [spec-knowledge](./spec-knowledge.md) | 知识库目录与文件规范 | 新建、移动、改名知识库文件或目录之前读 |
| [main](./main/index-main.md) | 项目整体规范与清单 | 查项目目录、工作流、整体概念、领域划分时 |
| [base](./base/index-base.md) | 跨端的项目级规范与清单 | 查 Skill 规范、scripts 目录规范、项目顶层目录和端口时 |
| [domain](./domain/index-domain.md) | 各端、各子域的规范与清单 | 查后端架构、分包、接口、数据规范，各端目录规范，或某个子域的定位、边界、代码、接口时 |
