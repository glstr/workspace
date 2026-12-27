# 架构规范

> 本文只写请求怎么分层、数据怎么流、跨模块怎么约定。目录放哪只看 [spec-directory-structure.md](../../../main/spec-directory-structure.md)。分包只看 [spec-code-packaging.md](./spec-code-packaging.md)。有哪些模块见 [back_end 代码清单](./manifest-codebase.md)，作品墙路由见 [snow_world 前端代码清单](../../front_end/snow_world/base/manifest-codebase.md)，端口见 [项目代码清单](../../../base/manifest-codebase.md)。

## 1. 分层架构

**图 1：请求分层**

```mermaid
flowchart TB
  FE[front_end/snow_world]
  App[application/snow_world router]
  H[projects/*/handler 流程编排]
  S[projects/*/service 业务逻辑]
  R[projects/*/repo 对象存储]
  I[infra db/cache/rpc]
  FE -->|HTTP JSON| App --> H --> S --> R --> I
```

层序固定为：

```
前端 snow_world / drama_walker / drama_operations
        │ HTTP JSON
application/<server>   （独立 Server：路由 / CORS / 中间件 / views）
        │
projects/<业务>/handler   流程编排
        │
projects/<业务>/service   业务逻辑
        │
projects/<业务>/repo      抽象业务对象存储
        │
infra/{db,cache,rpc,...}  基础设施
```

- 依赖只允许自上而下；handler 禁止直连 repo / infra/db。
- 目录形态固定为 `projects/<业务>/{handler,service,repo}`：每个独立业务功能一个目录，领域包放在这三层里面。每个独立 Server 一个 `application/<server>`。
- 细则见 [spec-code-packaging.md](./spec-code-packaging.md)。

## 2. 核心数据流

### 2.1 请求处理（以 `/snow/chat` 为例）

```
前端 Chat.tsx
  ↓ POST JSON
application/snow_world/router.go → projects/common/handler/chat
  ↓ 流程编排
projects/common/service/chat → infra/rpc/llm（Gemini）
  ↓
views 错误码 + infra/logger + infra/context 归还
```

### 2.2 初始化链路（snow httpserver / snow_world 应用）

```
main.go → actions.ActionHttpServer
  → initConf / initLog / initClientResource（infra/db/mysql、可选 seaweedfs）
  → initDBSchema
  → snow_world.StartHttpServer()  → :8882
```

命令行由 `urfave/cli/v2` 解析；默认 Action 或 `httpserver` 子命令触发。drama_walker / drama_operations / drama_maker / drama_seller 走 `actions` 中独立启动链，各自加载对应 application。

## 3. 跨模块标准约定

### 3.1 Handler（流程编排）模板

```go
func XXXHandler(c *gin.Context) {
    ctx := context.GetContext()
    // 绑参 → 调 projects/.../service → 填 views 错误码 → JSON
}
```

### 3.2 错误码

经 `application/snow_world/controller/views` 映射；业务错误类型多来自 `projects/common/service/svcerr`。

### 3.3 前端 API

`front_end/snow_world/src/config/api.ts`：默认 `http://localhost:8882`，路径前缀 `/snow/...`。

### 3.4 新增模块、路由或端口

新增模块、前端路由或服务端口时，按本文分层落代码，再更新对应清单：模块改 [back_end 代码清单](./manifest-codebase.md)，作品墙路由改 [snow_world 前端代码清单](../../front_end/snow_world/base/manifest-codebase.md)，端口改 [项目代码清单](../../../base/manifest-codebase.md)。

## 4. 已知待完善项（Candidate）

1. `infra/sqlkit` WHERE 拼接是否缺 `=` 需复核。
2. 部分 `infra/rpc`、cache 仍为占位。
3. ES 初始化是否已挂入 snow_world 启动链需按配置确认。
4. 知识库 `domain/back_end/<产品线>/<主题>/` 内若仍写旧扁平 `service/` 路径，目录以 [spec-directory-structure.md](../../../main/spec-directory-structure.md) 为准，分包以 [spec-code-packaging.md](./spec-code-packaging.md) 为准。
