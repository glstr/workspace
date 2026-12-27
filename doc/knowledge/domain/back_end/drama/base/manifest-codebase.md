# drama 后端代码清单

内容分发、变现、制作与分销的后端。每个子领域是一个独立进程，入口在 `back_end/application/<子领域>/`，业务在 `back_end/projects/<子领域>/`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表四个进程及其 projects。
- **不属于本领域**：Web 页面见 [front_end/drama](../../../front_end/drama/index-domain-front_end-drama.md)；iOS 客户端 gldrama 见 [ios_app](../../../ios_app/index-domain-ios_app.md)；作品墙与工具类后端见 [back_end/snow_world](../../snow_world/index-domain-back_end-snow_world.md)。

## 2. 目录清单

| 子领域 | 进程 | 端口 | 入口 | 业务 |
|--------|------|------|------|------|
| drama_walker | `snow drama_walker` | `:8883` | `back_end/application/drama_walker/` | `back_end/projects/drama_walker/` |
| drama_maker | `snow drama_maker` | `:8884` | `back_end/application/drama_maker/` | `back_end/projects/drama_maker/` |
| drama_seller | `snow drama_seller` | `:8885` | `back_end/application/drama_seller/` | `back_end/projects/drama_seller/` |
| drama_operations | `snow drama_operations` | `:8886` | `back_end/application/drama_operations/` | `back_end/projects/drama_operations/` |
