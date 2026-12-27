# 内容领域（content）代码清单

目录列表/详情、搜索、播放票据、首页与 Tab 只读配置、健康检查。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表中的内容相关代码。
- **不属于本领域**：首页与 Tab 的写配置见 [drama_operations](../../../drama_operations/index-domain-back_end-drama-drama_operations.md)；播放解锁的扣费见 [monetize](../../monetize/index-domain-back_end-drama-drama_walker-monetize.md)。接口见 [manifest-api.md](./manifest-api.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_walker/content/handler/` | 流程编排 |
| `back_end/projects/drama_walker/content/service/` | `ContentService` |
| `back_end/projects/drama_walker/content/repo/model/` | 目录 Item、首页与 Tab |
| `back_end/projects/drama_walker/content/repo/dal/db/` | 读取 catalog JSON |
| `data/gldrama/catalog.json` | 目录种子 |
