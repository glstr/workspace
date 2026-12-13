# knowledge-base 索引

**base**：接口规范、数据规范、协议、DB schema、交付门禁。  
目录规范与代码分包规范在 [main](../main/knowledge-main-index.md)；领域详细设计见 [domain](../domain/knowledge-domain-index.md)。

## 设计规范

- [AI 交付](./ai-delivery.md) - Delivery CLI 门禁、RD vs Scratch、七段顺序
- [Skill 构建与验证规范](./skill-build-and-validate.md) - Skill L0/L1/L2 与校验脚本

## 接口规范

- [HTTP API 接口文档](./http-api.md) - `/snow/...` 等通用约定、响应格式、中间件与 Handler 模板

## 数据规范 / DB schema

- [数据库表结构](./db-schema.md) - MySQL 连接、表结构、ORM、SQL Builder、初始化

## 协议

- [存储协议与外部依赖](./storage-protocol.md) - ES/Weaviate/MQ/Gemini 等依赖、上下文与日志协议、缓存与部署相关约定
