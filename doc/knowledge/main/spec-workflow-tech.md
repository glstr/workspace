# 工作流技术文档的知识库使用规范

交付工作流写技术文档（`tech-design.md`）时，按本页读取和使用知识库。门禁规则见 [spec-ai-delivery.md](./spec-ai-delivery.md)，需求阶段的读取规范见 [spec-workflow-requirement.md](./spec-workflow-requirement.md)。

## 1. 读取清单和规范

领域范围沿用需求文档「现状与复用」一节列出的子域。对其中每个子域：

1. 读子域索引和该子域 `base/` 的索引，找出其中的清单 `manifest-xxx` 和规范 `spec-xxx`，逐份读完。
2. 从该子域逐级向上，读各级上级子域 `base/` 的清单和规范，直到代码端一级（例如 `domain/back_end/base/`），再读项目级 [base](../base/index-base.md)。
3. 同名规范的生效规则按 [spec-knowledge.md](../spec-knowledge.md) 表 4：代码分包、代码规范、函数流程用离当前子域最近的那份；目录规范、接口协议、数据规范以端一级为准，不被下级覆盖。

**表 1：设计什么，按哪份规范**

| 设计内容 | 规范 |
|----------|------|
| 分层、模块、依赖方向、启动链路 | 端一级 `base/spec-architecture.md`，后端是 [spec-architecture.md](../domain/back_end/base/spec-architecture.md) |
| 代码落点和分包 | [spec-directory-structure.md](./spec-directory-structure.md)、`domain/<端>/base/spec-directory.md`、最近的 `spec-code-packaging.md` |
| HTTP 接口、响应格式、错误码 | [spec-http-api.md](../domain/back_end/base/spec-http-api.md) |
| 表结构、索引、查询 | [spec-db-schema.md](../domain/back_end/base/spec-db-schema.md)；SQL 文件落点见 [spec-directory-sql.md](../domain/back_end/base/spec-directory-sql.md) |
| 外部存储、三方依赖、日志与上下文 | [spec-storage-protocol.md](../domain/back_end/base/spec-storage-protocol.md) |
| 已有模块、接口、页面 | 子域 `base/manifest-codebase.md`、`base/manifest-api.md` |

## 2. 架构设计

1. **遵循现有架构**：分层、依赖方向和模块边界按 `spec-architecture.md` 与子域 `manifest-codebase.md` 设计。需求文档里的「复用」项在设计中落到具体模块和接口；「冲突与兼容」项落到具体改动点。
2. **优先扩展**：在现有模块和分层里扩展，复用已有的公共能力（例如子域 `common`、`infra`），不另起一套平行实现。
3. **改变原有架构要说明**：新增或取消分层、改变依赖方向、拆分或合并模块、跨子域移动职责、更换存储或框架，都算改变架构。技术文档写一节「架构变更」，包含：
   - 变更内容和影响的模块；
   - 必须改变的理由；
   - 至少两个方案的对比，其中一个是「按现有架构扩展」，写清各自优劣；
   - 最终选择。
   没有架构变更时，该节写「无」。

## 3. 接口协议和存储协议

1. 新增或修改 HTTP 接口，路径、请求、响应格式和错误码满足 [spec-http-api.md](../domain/back_end/base/spec-http-api.md)。
2. 新增或修改表结构、索引和查询，满足 [spec-db-schema.md](../domain/back_end/base/spec-db-schema.md)；接入或修改外部存储和三方依赖，满足 [spec-storage-protocol.md](../domain/back_end/base/spec-storage-protocol.md)。
3. 规范没有覆盖、或确实需要例外时，在技术文档里写明例外点和理由，不静默偏离。

## 4. 流程完成后更新架构文档

十段门禁都通过后，与勾选 `progress.md` 放在同一步做，一起提交并合入默认分支：

1. 「架构变更」不为「无」时，更新变更所在那一级 `base/` 的 `spec-architecture.md`，并同步改子域 `manifest-codebase.md` 里受影响的模块和边界。
2. 接口和能力清单的更新按 [spec-workflow-requirement.md](./spec-workflow-requirement.md) §4 执行。
3. 没有架构变更时不改架构文档。

## 5. 禁止

- 不读子域规范就做设计。
- 改变原有架构但不写理由和方案对比。
- 接口或存储设计偏离规范而不写明例外。
- 架构已变更，流程结束后不更新架构文档。
