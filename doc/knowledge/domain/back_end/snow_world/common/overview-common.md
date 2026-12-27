# 跨分类共享（common）后端概览

## 1. 分类定位

跨业务分类复用的能力：chat/LLM、路由/网络工具、视频、文件、cmd、debug 等。代码落 `back_end/projects/common/` 与 `back_end/infra/`。drama 各进程也可复用这里的能力。

本目录与 `doc/rd/common/`、`back_end/projects/common/` 同名对齐。子主题未写明的条款，继承本 overview 与 `main/` 整体规范。

## 2. 边界

- **属于本分类**：代码清单中的后端公共能力。
- **不属于本分类**：各分类自己的业务；对应 Web 工具页见 [front_end/snow_world/common](../../../front_end/snow_world/common/index-domain-front_end-snow_world-common.md)。

## 3. 关联

| 类型 | 路径 |
|------|------|
| RD | `doc/rd/common/` |
| 代码 | `back_end/projects/common/`、`back_end/infra/` |
| 接口清单 | [base/manifest-api.md](../../../../base/manifest-api.md) |
