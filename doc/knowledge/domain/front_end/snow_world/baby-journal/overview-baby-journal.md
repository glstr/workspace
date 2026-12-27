# 宝宝手账（baby-journal）前端概览

## 1. 定位

宝宝手账的 Web 页面，挂在作品墙工程里，路由前缀 `/baby`。页面由 `BabyGate` 包裹，先完成宝宝账号登录再进入。作品墙分类 slug 为 `baby-journal`。

## 2. 页面

| 路由 | 页面方向 |
|------|----------|
| `/baby` | 手账首页 |
| `/baby/timeline/:babyId` | 时间线 |
| `/baby/family` `/baby/invite` `/baby/tree/:babyId` | 家庭、邀请、家族树 |
| `/baby/milestone/:babyId` `/baby/growth/:babyId` `/baby/physical/:babyId` | 里程碑、成长、体格 |
| `/baby/care/:babyId` `/baby/capsule/:babyId` `/baby/gallery/:babyId` `/baby/map/:babyId` | 照护、时光胶囊、相册、地图 |
| `/baby/weekly/:babyId` `/baby/print/:babyId` | AI 周报、印制成书 |
| `/baby/:babyId/backup` `/baby/privacy/:babyId` | 备份、隐私 |

## 3. 关联

| 类型 | 路径 |
|------|------|
| 路由 | `front_end/snow_world/src/App.tsx` |
| 后端 | [back_end/snow_world/baby-journal](../../../back_end/snow_world/baby-journal/index-domain-back_end-snow_world-baby-journal.md) |
| iOS | [ios_app](../../../ios_app/index-domain-ios_app.md) 中的 snow_baby、cotton_candy、fetal_movement |
