# drama_walker 前端概览

## 1. 工程定位

Vite + React 用户端，开发端口 `:5174`。同源代理 `/drama_walker` → API `:8883`。

## 2. 边界

- **负责**：货架首页/Tab、搜索、详情与播放、账号/我的、历史收藏、付费墙用户侧、签到任务奖励。
- **不负责**：商品 CRUD、广告账号、画像/推荐运营配置（`front_end/drama_operations`）。

## 3. 主要页面

| 路由 | 页面 | 主要对接后端领域 |
|------|------|------------------|
| `/` `/tab/:tabKey` | Home / TabPage | content |
| `/search` `/detail/...` `/play/...` | Search / Detail / Play* | content（播放含 monetize/growth 解锁） |
| `/account` `/me` `/history` `/favorites` | 账号与资料 | user |
| `/paywall` | 付费墙 | monetize |
| `/rewards` | 签到任务 | growth |

## 4. 关联代码

- `front_end/drama_walker/`
- API 客户端：`src/config/api.ts`（前缀 `/drama_walker`）
