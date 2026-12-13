# 增长领域（growth）

## 1. 职责

签到、任务领奖、激励广告解锁/领币、分享与推送模拟；用户侧推荐 feed 与行为 event。  
推荐权重/黑名单等运营配置可在 operations 挂同包 handler；本进程暴露用户侧 feed/event。

## 2. 主要路由（`/drama_walker`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/reward/home` | 签到与任务 |
| POST | `/reward/checkin` `/reward/task/claim` | 签到/领奖 |
| POST | `/reward/ad/unlock` `/reward/ad/coins` | 激励广告 |
| POST | `/reward/share` `/reward/push` | 分享/推送模拟 |
| POST | `/recommend/feed` `/recommend/event` | 推荐与反馈 |

## 3. 代码

- `projects/drama_walker/growth/handler/`
- `projects/drama_walker/growth/service/`（`RewardService`、`RecommendService`、`RecommendStrategy`）
- `projects/drama_walker/growth/repo/model/`（任务对象；推荐存储对象 `Memory*`）
- `projects/drama_walker/growth/repo/dal/db/`（推荐 JSON）
- 激励发放的内存事务：`projects/drama_walker/internal/account`
