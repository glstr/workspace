# 宝宝手账（baby-journal）后端概览

## 1. 分类定位

家庭私密成长记录：账号/家庭/宝宝/手账/成长/礼物/探索/备份。

本目录与 `doc/rd/baby-journal/`、`back_end/projects/baby-journal/` 同名对齐。子主题未写明的条款，继承本 overview 与 `main/` 整体规范。

## 2. 边界

- **属于本分类**：代码清单中的后端业务能力。
- **不属于本分类**：Web 页面见 [front_end/snow_world/baby-journal](../../../front_end/snow_world/baby-journal/index-domain-front_end-snow_world-baby-journal.md)；iOS 客户端见 [ios_app](../../../ios_app/index-domain-ios_app.md)；跨分类复用能力见 [common](../common/index-domain-back_end-snow_world-common.md)。

## 3. 关联

| 类型 | 路径 |
|------|------|
| RD | `doc/rd/baby-journal/` |
| 代码 | `back_end/projects/baby-journal/` |
| 调用方 | Web `/baby/*`；iOS snow_baby、cotton_candy、fetal_movement |
