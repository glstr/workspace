# drama 前端代码清单

drama 的 Web 页面。用户端和配置后台是独立的 Vite + React 工程；制作类页面挂在作品墙 `front_end/snow_world` 里。作品墙「内容分发 / 变现」分类外链到用户端和配置后台。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表的工程与页面。
- **不属于本领域**：后端见 [back_end/drama](../../../back_end/drama/index-domain-back_end-drama.md)；iOS 客户端 gldrama 见 [ios_app](../../../ios_app/index-domain-ios_app.md)。

## 2. 目录清单

| 子领域 | 代码 | 端口 | 后端 |
|--------|------|------|------|
| drama_walker | `front_end/drama_walker/` | `:5174` | `/drama_walker` → `:8883` |
| drama_operations | `front_end/drama_operations/` | `:5175` | `/ops` → `:8886` |
| drama_maker | `front_end/snow_world/src/pages/` 下的制作页 | `:5173` | `:8884` |
