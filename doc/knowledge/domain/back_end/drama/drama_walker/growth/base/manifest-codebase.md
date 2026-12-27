# 增长领域（growth）代码清单

签到、任务领奖、激励广告解锁/领币、分享与推送模拟；用户侧推荐 feed 与行为 event。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：用户侧激励与推荐。
- **不属于本领域**：推荐权重、黑名单等运营配置可在 [drama_operations](../../../drama_operations/index-domain-back_end-drama-drama_operations.md) 挂同包 handler；本进程只暴露用户侧 feed/event。接口见 [manifest-api.md](./manifest-api.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_walker/growth/handler/` | 流程编排 |
| `back_end/projects/drama_walker/growth/service/` | `RewardService`、`RecommendService`、`RecommendStrategy` |
| `back_end/projects/drama_walker/growth/repo/model/` | 任务对象；推荐存储对象 `Memory*` |
| `back_end/projects/drama_walker/growth/repo/dal/db/` | 推荐 JSON |
| `back_end/projects/drama_walker/internal/account` | 激励发放的内存事务（共用） |
