# base 索引

**base**：项目级技术规范与架构设计。目录规范和项目工作流见 [main](../main/index-main.md)。读取顺序以 [index-knowledge.md](../index-knowledge.md) 为准。

本方向清单见 [manifest-base.md](./manifest-base.md)。

子域下若有代码分包规范、代码规范或函数流程规范，该子域按子域文件执行；没有则用本目录的项目级正文。接口协议、数据规范、Skill 规范不按子域覆盖。

## 架构设计

- [项目总体设计](./overview-futty.md) - 项目整体功能与架构说明
- [模块划分与架构说明](./spec-architecture.md) - 模块职责、分层、数据流、端口与前端路由。目录不在本文

## 代码规范

- [项目代码分包规范](./spec-code-packaging.md) - 落实 overview-futty §3.1 / §3.2：application → handler → service → repo → infra

项目级代码规范写在本目录。当前还没有独立成篇；写成文后在此登记。

## 接口协议规范

- [HTTP API 接口文档](./spec-http-api.md) - `/snow/...` 等通用约定、响应格式、中间件与 Handler 模板

## 错误码规范

错误码目前写在 [spec-http-api.md](./spec-http-api.md) 的通用响应格式里。还没有独立的 `spec-error-code.md`。

## 数据规范

- [存储协议与外部依赖](./spec-storage-protocol.md) - ES/Weaviate/MQ/Gemini 等依赖、上下文与日志协议、缓存与部署相关约定
- [数据库表结构](./spec-db-schema.md) - MySQL 连接、表结构、ORM、SQL Builder、初始化

## 函数流程规范

项目级函数流程规范写在本目录。当前还没有独立成篇；写成文后在此登记。

## Skill 规范

- [Skill 构建与验证规范](./spec-skill.md) - Skill L0/L1/L2 与校验脚本
