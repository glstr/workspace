# knowledge-base 索引

**base**：项目级代码规范、接口协议规范、存储协议规范、函数流程规范、Skill 规范，以及数据规范 / schema。  
目录规范、代码分包规范、架构规范见 [main](../main/index-main.md)。项目工作流见 [spec-ai-delivery.md](../spec-ai-delivery.md)。读取顺序以 [index-knowledge.md](../index-knowledge.md) 为准。

领域下若有代码规范或函数流程规范，该领域按领域文件执行；没有则用本目录的项目级正文。接口协议、存储协议、Skill 规范不按领域覆盖。

## 代码规范

项目级代码规范写在本目录。当前还没有独立成篇；写成文后在此登记，不放到 `main/`。

## 接口协议规范

- [HTTP API 接口文档](./spec-http-api.md) - `/snow/...` 等通用约定、响应格式、中间件与 Handler 模板

## 存储协议规范

- [存储协议与外部依赖](./spec-storage-protocol.md) - ES/Weaviate/MQ/Gemini 等依赖、上下文与日志协议、缓存与部署相关约定

## 函数流程规范

项目级函数流程规范写在本目录。当前还没有独立成篇；写成文后在此登记，不放到 `main/`。

## Skill 规范

- [Skill 构建与验证规范](./spec-skill.md) - Skill L0/L1/L2 与校验脚本

## 数据规范 / DB schema

- [数据库表结构](./spec-db-schema.md) - MySQL 连接、表结构、ORM、SQL Builder、初始化
