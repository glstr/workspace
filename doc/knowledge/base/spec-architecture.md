# 项目模块划分与架构说明

> 本文只写模块怎么划分、请求怎么分层、数据怎么流、端口和前端路由。目录放哪只看 [spec-directory-structure.md](../main/spec-directory-structure.md)。分包只看 [spec-code-packaging.md](./spec-code-packaging.md)。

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

依赖只允许自上而下；handler 禁止直连 repo / infra/db。细则见 [spec-code-packaging.md](./spec-code-packaging.md)。

## 2. 模块划分

后端模块的目录见 [spec-directory-back_end.md](./spec-directory-back_end.md)，需求分类见 [spec-directory-structure.md](../main/spec-directory-structure.md) §4.1。本文只写模块负责什么。

| 模块 | 功能 |
|------|------|
| baby-journal | 账号、家庭、宝宝、手账、成长、礼物、探索、备份 |
| drama_walker | 用户端：user、content、monetize、growth |
| drama_operations | 配置：product、ad、portrait、page |
| drama_maker | 短剧台、小说、地图、笑话抓取、内容后台 |
| drama_seller | 分销占位 |
| ai-workbench | AI Coding 门禁、Skill、第二大脑 |
| data-display | 数据收集、代码分层、素材、A/B、文件展示 |
| frontier-intel | 技术信息雷达、关键词情报 |
| wechat-minigame | 微信小游戏 |
| common | media、chat、cmd、debug、router 等跨分类共享；`svcerr` |

## 3. 核心数据流

### 3.1 请求处理（以 `/snow/chat` 为例）

```
前端 Chat.tsx
  ↓ POST JSON
application/snow_world/router.go → projects/common/handler/chat
  ↓ 流程编排
projects/common/service/chat → infra/rpc/llm（Gemini）
  ↓
views 错误码 + infra/logger + infra/context 归还
```

### 3.2 初始化链路（snow httpserver / snow_world 应用）

```
main.go → actions.ActionHttpServer
  → initConf / initLog / initClientResource（infra/db/mysql、可选 seaweedfs）
  → initDBSchema
  → snow_world.StartHttpServer()  → :8882
```

drama_walker / drama_operations / drama_maker / drama_seller 走 `actions` 中独立启动链，各自加载对应 application。

## 4. 跨模块标准约定

### 4.1 Handler（流程编排）模板

```go
func XXXHandler(c *gin.Context) {
    ctx := context.GetContext()
    // 绑参 → 调 projects/.../service → 填 views 错误码 → JSON
}
```

### 4.2 错误码

经 `application/snow_world/controller/views` 映射；业务错误类型多来自 `projects/common/service/svcerr`。

### 4.3 前端 API

`front_end/snow_world/src/config/api.ts`：默认 `http://localhost:8882`，路径前缀 `/snow/...`。

## 5. 前端路由（snow_world 作品墙相关）

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` `/profile` | Profile | **作品墙**：按 RD 分类各一个入口 |
| `/wall/:slug` | CategoryHub | 分类落地页，列出该分类下作品 |
| `/baby/*` | 宝宝手账 | baby-journal |
| `/pay` `/ads` `/recommend` `/portrait` | 遗留路由（避免死链） | 配置已迁 drama_operations :5175 |
| `/drama` `/imap` `/novels` `/story-jokes` | 内容制作 | drama_maker |
| （暂无） | 分销占位 | drama_seller |
| `/ai-coding` `/skills` `/second-brain` | AI 工作台 | ai-workbench |
| `/data-collect` `/code-layers` `/ab` … | 数据展示 | data-display |
| `/tech-info` `/intel-radar` | 前沿信息 | frontier-intel |
| `/casual-game` | 小游戏 | wechat-minigame |
| drama_walker / 配置后台 | 外链 `:5174` / `:5175` | 同一分类落地页两项 |

分类配置：`front_end/snow_world/src/config/wallCategories.ts`。另有 `/tools/*` 等工具页，后端多落 `projects/common`。

## 6. 启动端口与外部依赖

| 端口/地址 | 归属 | 作用 |
|----------|------|------|
| :8882 | application/snow_world | Snow HTTP API |
| :8883 | application/drama_walker | 用户端 `/drama_walker` |
| :8884 | application/drama_maker | 内容制作 API |
| :8885 | application/drama_seller | 分销空壳 |
| :5173 | front_end/snow_world | 作品墙前端 |
| :5174 | front_end/drama_walker | drama_walker 用户端 |
| :5175 | front_end/drama_operations | 配置后台 |
| :8886 | application/drama_operations | 运营配置 API |
| :8764 | pprof | 性能分析 |
| 3306 | MySQL | 主库 snow |
| Gemini / ES / Kibana 等 | 外部 | 见 infra/rpc、infra/db |

## 7. 已知待完善项（Candidate）

1. `infra/sqlkit` WHERE 拼接是否缺 `=` 需复核。
2. 部分 `infra/rpc`、cache 仍为占位。
3. ES 初始化是否已挂入 snow_world 启动链需按配置确认。
4. 知识库 `domain/back_end/<产品线>/<主题>/` 内若仍写旧扁平 `service/` 路径，目录以 [spec-directory-structure.md](../main/spec-directory-structure.md) 为准，分包以 [spec-code-packaging.md](./spec-code-packaging.md) 为准。
