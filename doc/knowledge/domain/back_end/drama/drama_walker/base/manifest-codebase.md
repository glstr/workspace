# drama_walker 后端代码清单

独立进程 `snow drama_walker`，监听 `:8883`，HTTP 前缀 `/drama_walker`。代码按 [代码分包规范](./spec-code-packaging.md) 落在 `back_end/projects/drama_walker/{handler,service,repo}/<领域>/`。路由组装在 `application/drama_walker`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：用户侧读取与结账，分下面四个领域。
- **不属于本领域**：运营写配置见 [drama_operations](../../drama_operations/index-domain-back_end-drama-drama_operations.md)；Web 前端见 [front_end/drama/drama_walker](../../../../front_end/drama/drama_walker/index-domain-front_end-drama-drama_walker.md)；iOS 客户端见 [ios_app](../../../../ios_app/index-domain-ios_app.md) 中的 gldrama。

## 2. 领域

| 领域 | 职责 | 清单 |
|------|------|------|
| user | 设备、鉴权、游客/正式账号、资料、历史、收藏 | [user/](../user/index-domain-back_end-drama-drama_walker-user.md) |
| content | 目录、搜索、播放票据、首页/Tab 只读配置、探活 | [content/](../content/index-domain-back_end-drama-drama_walker-content.md) |
| monetize | 钱包、VIP、金币/打包解锁、付费墙列表、用户侧结账 | [monetize/](../monetize/index-domain-back_end-drama-drama_walker-monetize.md) |
| growth | 签到/任务/激励广告、推荐 feed/event | [growth/](../growth/index-domain-back_end-drama-drama_walker-growth.md) |

## 3. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/application/drama_walker/` | HTTP `:8883` 路由组装 |
| `back_end/projects/drama_walker/` | handler / service / repo 下分 user、content、monetize、growth |
| `back_end/projects/drama_walker/internal/account` | 用户、钱包、激励共用的内存事务 |
| `data/gldrama/` | 种子数据（可迁 `data/drama_walker`） |
| `doc/rd/drama_walker/` | 本分类 RD |
