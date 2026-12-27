# drama_walker 前端代码清单

Vite + React 用户端，开发端口 `:5174`。同源代理 `/drama_walker` → API `:8883`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：货架首页/Tab、搜索、详情与播放、账号/我的、历史收藏、付费墙用户侧、签到任务奖励。
- **不属于本领域**：商品 CRUD、广告账号、画像/推荐运营配置，见 [drama_operations](../../drama_operations/index-domain-front_end-drama-drama_operations.md)。后端见 [back_end/drama/drama_walker](../../../../back_end/drama/drama_walker/index-domain-back_end-drama-drama_walker.md)。

## 2. 页面

| 路由 | 页面 | 主要对接后端领域 |
|------|------|------------------|
| `/` `/tab/:tabKey` | Home / TabPage | content |
| `/search` `/detail/...` `/play/...` | Search / Detail / Play* | content（播放含 monetize/growth 解锁） |
| `/account` `/me` `/history` `/favorites` | 账号与资料 | user |
| `/paywall` | 付费墙 | monetize |
| `/rewards` | 签到任务 | growth |

## 3. 目录清单

| 路径 | 说明 |
|------|------|
| `front_end/drama_walker/` | Vite React `:5174` |
| `front_end/drama_walker/src/config/api.ts` | API 客户端，前缀 `/drama_walker` |
