# 配置后台（drama_operations）前端概览

## 1. 工程定位

内容分发配置后台。Vite + React，开发端口 `:5175`。HTTP 前缀 `/ops`，代理到 API `:8886`。

## 2. 四个配置面（页面）

| 面 | 页面方向 |
|------|------|
| 页面展示 | 首页模块 / Tab |
| 商品与付费 | SKU、活动、商品 CRUD、付费墙 |
| 广告 | 账号与收益 |
| 画像 / 推荐 | 用户标签、人群、推荐运营 |

## 3. 关联

| 类型 | 路径 |
|------|------|
| 代码 | `front_end/drama_operations/` |
| 后端 | [back_end/drama/drama_operations](../../../back_end/drama/drama_operations/index-domain-back_end-drama-drama_operations.md) |
| 用户前端 | [drama_walker](../drama_walker/index-domain-front_end-drama-drama_walker.md) |
