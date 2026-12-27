# snow_world 前端概览

## 1. 定位

作品墙工程 `front_end/snow_world`：Vite + React，开发端口 `:5173`。首页按作品墙分类展示入口，分类下的页面大多也在本工程里；drama_walker 与 drama_operations 是外链的独立站。

## 2. 边界

- **属于本领域**：作品墙外壳与 snow_world 各分类页面。
- **不属于本领域**：drama 各前端见 [front_end/drama](../drama/index-domain-front_end-drama.md)（drama_maker 页面虽在本工程，归 drama）；后端见 [back_end/snow_world](../../back_end/snow_world/index-domain-back_end-snow_world.md)。

## 3. 关联

| 类型 | 路径 |
|------|------|
| 代码 | `front_end/snow_world/` |
| 路由 | `front_end/snow_world/src/App.tsx` |
| 作品墙分类 | `front_end/snow_world/src/config/wallCategories.ts` |
| 后端 | `application/snow_world` `:8882`；代理到 walker / maker / operations |
