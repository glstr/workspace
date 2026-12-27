# ios_app 代码清单

原生 iOS 客户端。一个 Xcode 工程对应一个 App，不再分子领域。目录规范见 [spec-directory.md](./spec-directory.md)。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表四个工程的原生交互与本地能力。
- **不属于本领域**：服务端能力见对应后端子域；Web 页面见对应前端子域；配置运营见 [back_end/drama/drama_operations](../../back_end/drama/drama_operations/index-domain-back_end-drama-drama_operations.md)。

## 2. 目录清单

| 工程 | 路径 | 产品线 | 说明 | 相关子域 |
|------|------|--------|------|----------|
| snow_baby | `ios_app/snow_baby/` | snow_world | 宝宝手账原生客户端；账号/宝宝/手账体验以本工程为准 | 后端 [baby-journal](../../back_end/snow_world/baby-journal/index-domain-back_end-snow_world-baby-journal.md)；Web [baby-journal](../../front_end/snow_world/baby-journal/index-domain-front_end-snow_world-baby-journal.md)（`/baby/*`） |
| cotton_candy | `ios_app/cotton_candy/` | snow_world | 棉花糖家园原生客户端；场景见 [manifest-cotton_candy.md](./manifest-cotton_candy.md) | 后端 [baby-journal](../../back_end/snow_world/baby-journal/index-domain-back_end-snow_world-baby-journal.md) |
| fetal_movement | `ios_app/fetal_movement/` | snow_world | 胎动客户端（含 `selftest`）；与宝宝手账后端按需联动 | 后端 [baby-journal](../../back_end/snow_world/baby-journal/index-domain-back_end-snow_world-baby-journal.md) |
| gldrama | `ios_app/gldrama/` | drama | 内容分发客户端（工程目录仍名 `gldrama`）；原生播放/账号等用户面 | 后端 [drama_walker](../../back_end/drama/drama_walker/index-domain-back_end-drama-drama_walker.md)；Web [drama_walker](../../front_end/drama/drama_walker/index-domain-front_end-drama-drama_walker.md) |
