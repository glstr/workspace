# 宝宝手账（baby-journal）后端代码清单

家庭私密成长记录：账号/家庭/宝宝/手账/成长/礼物/探索/备份。本目录与 `doc/rd/baby-journal/`、`back_end/projects/baby-journal/` 同名对齐。调用方是 Web `/baby/*` 与 iOS snow_baby、cotton_candy、fetal_movement。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表中的后端业务能力。
- **不属于本领域**：Web 页面见 [front_end/snow_world/baby-journal](../../../../front_end/snow_world/baby-journal/index-domain-front_end-snow_world-baby-journal.md)；iOS 客户端见 [ios_app](../../../../ios_app/index-domain-ios_app.md)；跨分类复用能力见 [common](../../common/index-domain-back_end-snow_world-common.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/baby-journal/` | handler / service / repo（identity / record / growth / …） |
| `doc/rd/baby-journal/` | 本分类 RD |
