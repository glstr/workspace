# 数据获取和展示（data-display）前端代码清单

数据获取和展示的 Web 页面，挂在作品墙工程里。作品墙分类 slug 为 `data-display`。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表的数据展示页面。
- **不属于本领域**：后端见 [back_end/snow_world/data-display](../../../../back_end/snow_world/data-display/index-domain-back_end-snow_world-data-display.md)。

## 2. 目录清单

| 路由 | 页面 | 说明 |
|------|------|------|
| `/data-collect` | DataCollect | 短剧经营、股票日线、多平台价格收集 |
| `/code-layers` | CodeLayer | Go / TS 包分层、依赖与违规边 |
| `/data-display` | DataDisplay | 本地文件与结构化数据浏览 |
| `/ab` | ABTest | 分层、实验、白名单与报表 |
| `/tools/material` | Material | 素材上传与展示 |
| `/tools/es-storage` | ESStorage | Elasticsearch 存储与检索演示（内嵌 Kibana） |

| 路径 | 说明 |
|------|------|
| `front_end/snow_world/src/pages/{DataCollect,CodeLayer,DataDisplay,ABTest}/` | 目录形式的页面 |
| `front_end/snow_world/src/pages/Material.tsx` | 素材页 |
| `front_end/snow_world/src/pages/ESStorage.tsx` | ES 存储页 |
| `front_end/snow_world/src/config/wallCategories.ts` | 作品墙 slug=`data-display` |
