# base 索引

**base**：项目级技术规范与架构设计。目录规范和项目工作流见 [main](../main/index-main.md)。读取顺序以 [index-knowledge.md](../index-knowledge.md) 为准。

接口清单见 [manifest-api.md](./manifest-api.md)。代码清单见 [manifest-codebase.md](./manifest-codebase.md)。

子域下若有代码分包规范、代码规范或函数流程规范，该子域按子域文件执行；没有则用本目录的项目级正文。接口协议、数据规范、Skill 规范不按子域覆盖。

## 清单

- [接口清单](./manifest-api.md) - 项目级 HTTP 接口
- [代码清单](./manifest-codebase.md) - 后端、前端、SQL、iOS 与 Skill 路径

## 架构设计

- [项目总体设计](./overview-futty.md) - 项目整体功能与架构说明
- [模块划分与架构说明](./spec-architecture.md) - 模块职责、分层、数据流、端口与前端路由。目录不在本文

## 目录规范

项目顶层目录规范在 [main/spec-directory-structure.md](../main/spec-directory-structure.md)。下面是 `futty_golang` 各子目录内部的目录规范。

- [back_end 目录规范](./spec-directory-back_end.md) - actions / conf / application / projects / infra 与新增 Go 文件落点
- [front_end 目录规范](./spec-directory-front_end.md) - 一个 Web 工程一个子目录；工程内 src 结构
- [ios_app 目录规范](./spec-directory-ios_app.md) - 一个 Xcode 工程一个子目录
- [minigame 目录规范](./spec-directory-minigame.md) - Cocos Creator 工程结构
- [scripts 目录规范](./spec-directory-scripts.md) - 脚本落点与命名
- [sql 目录规范](./spec-directory-sql.md) - SQL 文件落点与写法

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
