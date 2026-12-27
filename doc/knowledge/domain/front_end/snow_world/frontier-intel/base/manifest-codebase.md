# 前沿信息获取（frontier-intel）前端代码清单

前沿信息获取的 Web 页面，挂在作品墙工程里。作品墙分类 slug 为 `frontier-intel`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表的情报页面。
- **不属于本领域**：后端见 [back_end/snow_world/frontier-intel](../../../../back_end/snow_world/frontier-intel/index-domain-back_end-snow_world-frontier-intel.md)。

## 2. 目录清单

| 路由 | 页面 | 说明 |
|------|------|------|
| `/tech-info` | TechInfo | 计算 / 网络 / 存储 / AI 前沿条目与五维摘要 |
| `/intel-radar` | IntelRadar | 关键词订阅、HN/种子拉取与日限额 |

| 路径 | 说明 |
|------|------|
| `front_end/snow_world/src/pages/{TechInfo,IntelRadar}/` | 上表页面 |
| `front_end/snow_world/src/config/wallCategories.ts` | 作品墙 slug=`frontier-intel` |
