# 内容领域（content）

## 1. 职责

目录列表/详情、搜索、播放票据、首页与 Tab 只读配置、健康检查。

## 2. 主要路由（`/drama_walker`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 探活 |
| GET | `/catalog/list` `/catalog/detail` | 货架 |
| GET | `/search` | 搜索 |
| GET | `/config/home` `/config/tabs` | 布局只读 |
| POST | `/play/ticket` | 播放票据（校验权益） |

## 3. 代码

- `projects/drama_walker/content/handler/`
- `projects/drama_walker/content/service/`（`ContentService`）
- `projects/drama_walker/content/repo/model/`（目录 Item、首页与 Tab）
- `projects/drama_walker/content/repo/dal/db/`（读取 catalog JSON）
- 种子：`data/gldrama/catalog.json`
