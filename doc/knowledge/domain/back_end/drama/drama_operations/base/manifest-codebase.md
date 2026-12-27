# 配置后台（drama_operations）后端代码清单

drama_walker 的运营配置后台：商品与付费模板、广告账号/收益、用户画像与人群、页面展示模板。独立进程 `snow drama_operations`（`:8886`），HTTP 前缀 `/ops`。写配置在本领域；用户端读取同一 service 包（分进程挂路由）。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下面四个配置面的后端。
- **不属于本领域**：配置页面见 [front_end/drama/drama_operations](../../../../front_end/drama/drama_operations/index-domain-front_end-drama-drama_operations.md)；用户侧读取与结账见 [drama_walker](../../drama_walker/index-domain-back_end-drama-drama_walker.md)。

## 2. 配置面

| 子域 | 职责 |
|------|------|
| product | 商品 CRUD、付费墙模板、支付 webhook |
| ad | 广告网络账号与收益 |
| portrait | 用户/人群标签与 segment |
| page | 首页模块、Tab、SKU/活动/任务运营配置 |

## 3. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_operations/` | product / ad / portrait / page |
| `back_end/application/drama_operations/` | HTTP `:8886` `/ops/...` |
| `doc/rd/drama_operations/` | 本分类 RD |
