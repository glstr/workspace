# drama 后端概览

## 1. 定位

内容分发、变现、制作与分销的后端。每个子领域是一个独立进程，入口在 `back_end/application/<子领域>/`，业务在 `back_end/projects/<子领域>/`。

**表 1：进程**

| 子领域 | 进程 | 端口 |
|--------|------|------|
| drama_walker | `snow drama_walker` | `:8883` |
| drama_maker | `snow drama_maker` | `:8884` |
| drama_seller | `snow drama_seller` | `:8885` |
| drama_operations | `snow drama_operations` | `:8886` |

## 2. 边界

- **属于本领域**：上表四个进程及其 projects。
- **不属于本领域**：Web 页面见 [front_end/drama](../../front_end/drama/index-domain-front_end-drama.md)；iOS 客户端 gldrama 见 [ios_app](../../ios_app/index-domain-ios_app.md)；作品墙与工具类后端见 [back_end/snow_world](../snow_world/index-domain-back_end-snow_world.md)。
