# 内容制作（drama_maker）后端概览

## 1. 分类定位

内容生产侧：短剧制作台、互动小说/地图、内容后台、短故事笑话抓取。独立进程 `snow drama_maker`（:8884）。

本目录与 `doc/rd/drama_maker/`、`back_end/projects/drama_maker/` 同名对齐。子主题未写明的条款，继承本 overview 与 `main/` 整体规范。

## 2. 边界

- **属于本分类**：代码清单中的后端业务能力。
- **不属于本分类**：制作页面见 [front_end/drama/drama_maker](../../../front_end/drama/drama_maker/index-domain-front_end-drama-drama_maker.md)；跨分类复用能力见 [back_end/snow_world/common](../../snow_world/common/index-domain-back_end-snow_world-common.md)。

## 3. 关联

| 类型 | 路径 |
|------|------|
| RD | `doc/rd/drama_maker/` |
| 代码 | `back_end/projects/drama_maker/`、`back_end/application/drama_maker/` |
