# 工作流代码开发的知识库使用规范

交付工作流的代码阶段，按本页读取和使用知识库。门禁规则见 [spec-ai-delivery.md](./spec-ai-delivery.md)，技术文档阶段的读取规范见 [spec-workflow-tech.md](./spec-workflow-tech.md)。

## 1. 读取清单和规范

领域范围沿用需求文档「现状与复用」一节列出的子域；多组并行时，每组只读本组改动点涉及的子域。对其中每个子域：

1. 读子域索引和该子域 `base/` 的索引，找出其中的清单 `manifest-xxx` 和规范 `spec-xxx`，逐份读完。
2. 从该子域逐级向上，读各级上级子域 `base/` 的清单和规范，直到代码端一级，再读项目级 [base](../base/index-base.md)。
3. 同名规范的生效规则按 [spec-knowledge.md](../spec-knowledge.md) 表 4：代码分包、代码规范、函数流程用离当前子域最近的那份；目录规范、接口协议、数据规范以端一级为准。

**表 1：写什么代码，按哪份规范**

| 代码内容 | 规范 |
|----------|------|
| 文件落点 | [spec-directory-structure.md](./spec-directory-structure.md)；`futty_golang` 子目录读 `domain/<端>/base/spec-directory.md`；SQL 读 [spec-directory-sql.md](../domain/back_end/base/spec-directory-sql.md)；脚本读 [spec-directory-scripts.md](../base/spec-directory-scripts.md) |
| 分层和依赖方向 | 端一级 `base/spec-architecture.md`，后端是 [spec-architecture.md](../domain/back_end/base/spec-architecture.md) §1 |
| 分包 | 最近的 `spec-code-packaging.md`，例如 [drama_walker 专页](../domain/back_end/drama/drama_walker/base/spec-code-packaging.md)，没有则用 [后端通用](../domain/back_end/base/spec-code-packaging.md) |
| 接口实现、响应格式、错误码 | [spec-http-api.md](../domain/back_end/base/spec-http-api.md) |
| 表结构和数据访问 | [spec-db-schema.md](../domain/back_end/base/spec-db-schema.md) |
| 外部存储、三方依赖、日志与上下文 | [spec-storage-protocol.md](../domain/back_end/base/spec-storage-protocol.md) |
| 代码规范、函数流程 | 最近一级 `base/` 的对应规范；目前尚未成篇，成篇后按它执行 |

## 2. 按架构实现

1. 按技术文档的设计和改动点实现，遵循现有架构，在现有模块和分层里扩展，复用需求文档「复用」项列出的已有能力。
2. 实现中发现必须改变原有架构、而技术文档没有写「架构变更」时，停下，回到技术文档阶段补上变更内容、理由和方案对比，再继续写代码。不在代码里直接改架构。

## 3. 代码满足规范

1. 每个新增或修改的文件，落点、分包和分层依赖满足表 1 的规范，并能在规范里指出对应小节；对不上就停，不自造目录。
2. 接口实现满足 `spec-http-api.md`；数据访问和外部依赖满足 `spec-db-schema.md`、`spec-storage-protocol.md`。
3. 规范没有覆盖、或确实需要例外时，必须已在技术文档写明；技术文档没写的例外不实现。

## 4. 流程完成后更新

十段门禁都通过后，与勾选 `progress.md` 放在同一步做，一起提交并合入默认分支：

1. 清单按 [spec-workflow-requirement.md](./spec-workflow-requirement.md) §4 更新：新增的代码目录、页面、接口写进子域对应的清单。
2. 技术文档「架构变更」不为「无」时，按 [spec-workflow-tech.md](./spec-workflow-tech.md) §4 更新架构文档。
3. 代码阶段本身只改代码和 `workflow.env`，不提前改清单和架构文档。

## 5. 禁止

- 不读子域规范就写代码，或凭记忆落盘。
- 技术文档没写架构变更，代码里却改了架构。
- 代码偏离接口、存储、分包或目录规范，且技术文档没有写明例外。
- 流程结束后漏掉清单或架构文档的更新。
