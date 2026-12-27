# 作品墙门户（portal）概览

## 1. 工程定位

作品墙门户。Vite + React，开发端口 `:5173`。按 RD/业务分类展示入口，分类落地页再链到各作品或独立前端站。

## 2. 边界

- **本工程负责**：作品墙首页、分类落地页、仍留在 snow_world 内的工具/制作类页面、对后端的 `/snow/...` 与代理分发。
- **不负责**：drama_walker 用户端业务页、drama_operations 配置页（外链 `:5174` / `:5175`）。

## 3. 关联

| 类型 | 路径 |
|------|------|
| 代码 | `front_end/snow_world/` |
| 作品墙分类 | `src/config/wallCategories.ts` |
| 后端 | `application/snow_world` `:8882`；代理到 walker/maker/operations |
| 后端知识 | [back_end/snow_world](../../../back_end/snow_world/index-domain-back_end-snow_world.md) |
