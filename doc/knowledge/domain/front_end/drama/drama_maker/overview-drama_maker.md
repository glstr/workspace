# 内容制作（drama_maker）前端概览

## 1. 定位

内容制作页面挂在作品墙工程 `front_end/snow_world` 里，作品墙分类 slug 为 `drama_maker`。

## 2. 页面

| 路由 | 页面 | 说明 |
|------|------|------|
| `/drama` `/drama/:id` | DramaStudio | 短剧制作台：剧本→资产→分镜→渲染→合成→质检 |
| `/novels` `/novels/:id` `/novels/:id/play` | InteractiveNovel | 互动小说编辑与阅读 |
| `/imap` | InteractiveMap | 互动地图 |
| `/story-jokes` | StoryJokes | 短故事笑话抓取进度与统计 |

## 3. 关联

| 类型 | 路径 |
|------|------|
| 作品墙 | `front_end/snow_world/src/config/wallCategories.ts` → slug=`drama_maker` |
| 后端 | [back_end/drama/drama_maker](../../../back_end/drama/drama_maker/index-domain-back_end-drama-drama_maker.md) |
