# knowledge-domain-back_end-base 索引

`back_end` 公用的规范（`spec-xxx`）与清单（`manifest-xxx`），对 `back_end` 及其下各级子域都适用。新增时放在本目录，并登记到本索引。

## 文件

| 文件 | 描述 | 使用场景 |
|------|------|----------|
| [spec-architecture.md](./spec-architecture.md) | 架构规范 | 新增模块、路由、Handler，或调整分层与启动链路之前读 |
| [spec-code-packaging.md](./spec-code-packaging.md) | 后端代码分包规范（约束说明） | 在本领域新增、移动 Go 代码或新建包之前读，写代码时按它执行 |
| [spec-db-schema.md](./spec-db-schema.md) | 数据库表结构 | 建表、改表或写数据库访问代码之前读 |
| [spec-directory-sql.md](./spec-directory-sql.md) | sql 目录规范 | 在 `futty_golang/sql/` 新增或修改 SQL 之前读 |
| [spec-directory.md](./spec-directory.md) | back_end 目录规范 | 在本端新建、移动文件或工程之前读 |
| [spec-http-api.md](./spec-http-api.md) | HTTP API 接口文档 | 新增或修改 HTTP 接口、响应格式或错误码之前读 |
| [spec-storage-protocol.md](./spec-storage-protocol.md) | 存储协议与外部依赖 | 接入或修改外部存储、三方依赖、日志与上下文、构建部署之前读 |
| [manifest-codebase.md](./manifest-codebase.md) | back_end 代码清单 | 查本领域做什么、边界在哪、代码和页面在哪时读；增删代码目录、页面或调整边界后更新 |
