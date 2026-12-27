# 内容制作（drama_maker）前端代码清单

内容制作页面挂在作品墙工程 `front_end/snow_world` 里，作品墙分类 slug 为 `drama_maker`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表的制作页面。
- **不属于本领域**：后端见 [back_end/drama/drama_maker](../../../../back_end/drama/drama_maker/index-domain-back_end-drama-drama_maker.md)；作品墙外壳见 [portal](../../../snow_world/portal/index-domain-front_end-snow_world-portal.md)。

## 2. 目录清单

| 路由 | 页面 | 说明 |
|------|------|------|
| `/drama` `/drama/:id` | DramaStudio | 短剧制作台：剧本→资产→分镜→渲染→合成→质检 |
| `/novels` `/novels/:id` `/novels/:id/play` | InteractiveNovel | 互动小说编辑与阅读 |
| `/imap` | InteractiveMap | 互动地图 |
| `/story-jokes` | StoryJokes | 短故事笑话抓取进度与统计 |

| 路径 | 说明 |
|------|------|
| `front_end/snow_world/src/pages/{DramaStudio,InteractiveNovel,InteractiveMap,StoryJokes}/` | 上表页面 |
| `front_end/snow_world/src/config/wallCategories.ts` | 作品墙 slug=`drama_maker` |
