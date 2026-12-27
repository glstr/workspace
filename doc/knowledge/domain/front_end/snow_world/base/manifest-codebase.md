# snow_world 前端代码清单

作品墙工程 `front_end/snow_world`：Vite + React，开发端口 `:5173`。首页按作品墙分类展示入口，分类下的页面大多也在本工程里；drama_walker 与 drama_operations 是外链的独立站。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：作品墙外壳与 snow_world 各分类页面。
- **不属于本领域**：drama 各前端见 [front_end/drama](../../drama/index-domain-front_end-drama.md)（drama_maker 页面虽在本工程，归 drama）；后端见 [back_end/snow_world](../../../back_end/snow_world/index-domain-back_end-snow_world.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `front_end/snow_world/` | 作品墙工程 |
| `front_end/snow_world/src/App.tsx` | 路由表 |
| `front_end/snow_world/src/config/wallCategories.ts` | 作品墙分类 |
| `back_end/application/snow_world/` | 后端 `:8882`；代理到 walker / maker / operations |

## 3. 前端路由（作品墙）

新增或删除作品墙路由后，更新本表。

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` `/profile` | Profile | **作品墙**：按 RD 分类各一个入口 |
| `/wall/:slug` | CategoryHub | 分类落地页，列出该分类下作品 |
| `/baby/*` | 宝宝手账 | baby-journal |
| `/pay` `/ads` `/recommend` `/portrait` | 遗留路由（避免死链） | 配置已迁 drama_operations :5175 |
| `/drama` `/imap` `/novels` `/story-jokes` | 内容制作 | drama_maker |
| （暂无） | 分销占位 | drama_seller |
| `/ai-coding` `/skills` `/second-brain` | AI 工作台 | ai-workbench |
| `/data-collect` `/code-layers` `/ab` … | 数据展示 | data-display |
| `/tech-info` `/intel-radar` | 前沿信息 | frontier-intel |
| `/casual-game` | 小游戏 | wechat-minigame |
| drama_walker / 配置后台 | 外链 `:5174` / `:5175` | 同一分类落地页两项 |

另有 `/tools/*` 等工具页，后端多落 `projects/common`。
