# snow_world 后端代码清单

作品墙各分类的后端：宝宝手账、AI 工作台、数据展示、前沿情报，以及跨分类共享能力。主 API 进程 `application/snow_world`（`:8882`），业务落 `back_end/projects/<分类>/`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：`application/snow_world` 与 snow_world 各分类的 projects。
- **不属于本领域**：Web 页面见 [front_end/snow_world](../../../front_end/snow_world/index-domain-front_end-snow_world.md)；iOS 客户端见 [ios_app](../../../ios_app/index-domain-ios_app.md)；内容分发/制作/变现见 [back_end/drama](../../drama/index-domain-back_end-drama.md)；小游戏见 [minigame](../../../minigame/index-domain-minigame.md)。接口见 [snow_world 接口清单](manifest-api.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/application/snow_world/` | 服务入口 `:8882` |
| `back_end/projects/{baby-journal,ai-workbench,data-display,frontier-intel,common}/` | 各分类业务 |
