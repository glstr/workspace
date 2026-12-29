# 项目代码清单

Futty Golang 全项目的范围、顶层代码目录与服务端口。目录规范见 [spec-directory-structure.md](../main/spec-directory-structure.md)。新增或删除顶层目录、服务端口后，更新本清单。

## 1. 范围

Futty Golang 是一个全栈式的个人展示与工具服务平台，包含 Golang 后端服务、React 前端、原生 iOS 与小游戏。整体功能：

- 个人主页展示（首页、个人资料、关于）
- 多媒体展示（照片墙、世界地图、素材展示）
- 工具集（路由追踪、收益计算、ES 存储）
- AI 聊天（Gemini 大模型集成）
- 扩展存储（MySQL、Elasticsearch、Weaviate）
- 内容分发、变现、制作与分销（drama 产品线）

## 2. 边界

- **属于本清单**：代码仓 `futty_golang/` 的顶层目录、各服务端口，以及 workspace 根的 `agents/`、`doc/`、`workflow/`、`data/`。
- **不属于本清单**：各端、各子域自己的代码目录，见 `domain/` 下对应目录的 `base/manifest-codebase.md`，例如后端模块见 [back_end 代码清单](../domain/back_end/base/manifest-codebase.md)，作品墙路由见 [snow_world 前端代码清单](../domain/front_end/snow_world/base/manifest-codebase.md)；领域怎么划分见 [manifest-domain.md](../main/manifest-domain.md)。

## 3. 目录清单

从 workspace 引用代码时带 `futty_golang/` 前缀。

| 模块 | 路径 | 说明 |
|------|------|------|
| 后端 | `futty_golang/back_end/` | Go 服务，见 [back_end 代码清单](../domain/back_end/base/manifest-codebase.md) |
| 前端 | `futty_golang/front_end/{snow_world,drama_walker,drama_operations}/` | React + Vite |
| iOS | `futty_golang/ios_app/` | 原生 iOS |
| 小游戏 | `futty_golang/minigame/` | Cocos Creator |
| SQL / Scripts | `futty_golang/sql/`、`futty_golang/scripts/` | schema 与脚本 |
| Skill | `agents/skills/` | Skill 正文 |
| 门禁 CLI | `workflow/` | Delivery CLI：`deploy`、`review-approve`、`context`、`rd-new`、`kb-lookup`、`cr-range`、`cr-approve`、`print-stages --map`；落盘检查读知识库路径表 |
| Data | `data/` | 运行时静态数据文件（与 Go 仓储包区分） |

## 4. 服务端口与外部依赖

| 端口/地址 | 归属 | 作用 |
|----------|------|------|
| :8882 | application/snow_world | Snow HTTP API |
| :8883 | application/drama_walker | 用户端 `/drama_walker` |
| :8884 | application/drama_maker | 内容制作 API |
| :8885 | application/drama_seller | 分销空壳 |
| :8886 | application/drama_operations | 运营配置 API |
| :5173 | front_end/snow_world | 作品墙前端 |
| :5174 | front_end/drama_walker | drama_walker 用户端 |
| :5175 | front_end/drama_operations | 配置后台 |
| :8764 | pprof | 性能分析 |
| 3306 | MySQL | 主库 snow |
| 9200 / 5601 | Elasticsearch / Kibana | 搜索存储与可视化（外部依赖） |
| Gemini 等 | 外部 | 见 infra/rpc、infra/db |
