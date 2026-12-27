# 配置后台（drama_operations）前端代码清单

内容分发配置后台。Vite + React，开发端口 `:5175`。HTTP 前缀 `/ops`，代理到 API `:8886`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下面四个配置面的页面。
- **不属于本领域**：后端见 [back_end/drama/drama_operations](../../../../back_end/drama/drama_operations/index-domain-back_end-drama-drama_operations.md)；用户端页面见 [drama_walker](../../drama_walker/index-domain-front_end-drama-drama_walker.md)。

## 2. 配置面

| 面 | 页面方向 |
|------|------|
| 页面展示 | 首页模块 / Tab |
| 商品与付费 | SKU、活动、商品 CRUD、付费墙 |
| 广告 | 账号与收益 |
| 画像 / 推荐 | 用户标签、人群、推荐运营 |

## 3. 目录清单

| 路径 | 说明 |
|------|------|
| `front_end/drama_operations/` | 配置后台 `:5175` |
