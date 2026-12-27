# 作品墙门户（portal）代码清单

作品墙门户。Vite + React，开发端口 `:5173`。按 RD/业务分类展示入口，分类落地页再链到各作品或独立前端站。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：作品墙首页、分类落地页、仍留在 snow_world 内且未归入分类的工具页、对后端的 `/snow/...` 与代理分发。
- **不属于本领域**：drama_walker 用户端业务页、drama_operations 配置页（外链 `:5174` / `:5175`）；后端见 [back_end/snow_world](../../../../back_end/snow_world/index-domain-back_end-snow_world.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `front_end/snow_world/` | Vite React `:5173` |
| `front_end/snow_world/src/App.tsx` | 路由表 |
| `front_end/snow_world/src/config/wallCategories.ts` | 分类与外链 |
| `front_end/snow_world/src/pages/Profile.tsx`、`CategoryHub.tsx`、`About.tsx` | 首页、分类落地页、关于 |
| `front_end/snow_world/src/pages/Revenue.tsx`、`AdPlatform/`、`Pay/`、`Recommend/`、`Portrait/` | 有路由但未归入作品墙分类的页面 |
