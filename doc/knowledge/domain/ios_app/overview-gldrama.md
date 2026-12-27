# gldrama iOS 概览

## 1. 工程定位

内容分发原生客户端，属于 drama 产品线（工程目录仍名 `gldrama`）。落点 `ios_app/gldrama/`。

## 2. 边界

- 原生播放/账号等用户面；服务端与 Web 用户端已对齐 `drama_walker` 命名。
- 配置运营不在本工程，见 drama_operations。

## 3. 关联

| 类型 | 路径 |
|------|------|
| 代码 | `ios_app/gldrama/` |
| 后端 | [back_end/drama/drama_walker](../back_end/drama/drama_walker/index-domain-back_end-drama-drama_walker.md) |
| Web 用户端 | [front_end/drama/drama_walker](../front_end/drama/drama_walker/index-domain-front_end-drama-drama_walker.md) |
| 配置后台 | [back_end/drama/drama_operations](../back_end/drama/drama_operations/index-domain-back_end-drama-drama_operations.md) |
