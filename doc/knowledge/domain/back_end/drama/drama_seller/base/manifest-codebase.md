# 分销（drama_seller）后端代码清单

分销能力占位分类；后端空壳进程 `snow drama_seller`（`:8885`，仅 health）。暂无业务领域包，也暂无前端。本目录与 `doc/rd/drama_seller/`、`back_end/projects/drama_seller/` 同名对齐。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表中的分销后端。
- **不属于本领域**：其他 RD 分类的业务；跨分类复用能力见 [back_end/snow_world/common](../../../snow_world/common/index-domain-back_end-snow_world-common.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_seller/` | 空 handler / service / repo |
| `back_end/application/drama_seller/` | HTTP `:8885` |
| `doc/rd/drama_seller/` | 分类索引（暂无 RD） |
| `front_end/snow_world/src/config/wallCategories.ts` | 作品墙 slug=`drama_seller`（暂无作品） |
