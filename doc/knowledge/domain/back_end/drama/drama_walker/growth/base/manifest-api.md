# 增长领域（growth）接口清单

挂在 `/drama_walker` 前缀下。协议见 [spec-http-api.md](../../../../base/spec-http-api.md)。

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/reward/home` | 签到与任务 |
| POST | `/reward/checkin` `/reward/task/claim` | 签到/领奖 |
| POST | `/reward/ad/unlock` `/reward/ad/coins` | 激励广告 |
| POST | `/reward/share` `/reward/push` | 分享/推送模拟 |
| POST | `/recommend/feed` `/recommend/event` | 推荐与反馈 |
