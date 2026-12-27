# 内容制作（drama_maker）后端代码清单

内容生产侧：短剧制作台、互动小说/地图、内容后台、短故事笑话抓取。独立进程 `snow drama_maker`（`:8884`）。本目录与 `doc/rd/drama_maker/`、`back_end/projects/drama_maker/` 同名对齐。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表中的后端业务能力。
- **不属于本领域**：制作页面见 [front_end/drama/drama_maker](../../../../front_end/drama/drama_maker/index-domain-front_end-drama-drama_maker.md)；跨分类复用能力见 [back_end/snow_world/common](../../../snow_world/common/index-domain-back_end-snow_world-common.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_maker/` | drama / novel / imap / storyjokes |
| `back_end/application/drama_maker/` | HTTP `:8884` |
| `doc/rd/drama_maker/` | 本分类 RD |
