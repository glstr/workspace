# drama_walker 概览

## 1. 定位

内容分发用户端产品线：Web 用户端 + 后端 API。配置运营不在本主题，见 `domain/drama/drama_operations/`。原生端见 `domain/drama/gldrama/`。

## 2. 拆分

| 层 | 路径 | 说明 |
|------|------|------|
| 前端 | [front_end/](./front_end/knowledge-domain-drama-drama_walker-front_end-index.md) | `front_end/drama_walker` `:5174` |
| 后端 | [back_end/](./back_end/knowledge-domain-drama-drama_walker-back_end-index.md) | `application/drama_walker` `:8883`，四领域 |

后端四领域：用户、内容、变现、增长。目录与命名见 [代码分包规范](./back_end/code-packaging-spec.md)。

## 3. 关联

| 类型 | 路径 |
|------|------|
| RD | `doc/rd/drama_walker/` |
| 配置 | `domain/drama/drama_operations/` |
| iOS | `domain/drama/gldrama/` |
