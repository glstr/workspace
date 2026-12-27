# 数据获取和展示（data-display）前端概览

## 1. 定位

数据获取和展示的 Web 页面，挂在作品墙工程里。作品墙分类 slug 为 `data-display`。

## 2. 页面

| 路由 | 页面 | 说明 |
|------|------|------|
| `/data-collect` | DataCollect | 短剧经营、股票日线、多平台价格收集 |
| `/code-layers` | CodeLayer | Go / TS 包分层、依赖与违规边 |
| `/data-display` | DataDisplay | 本地文件与结构化数据浏览 |
| `/ab` | ABTest | 分层、实验、白名单与报表 |
| `/tools/material` | Material | 素材上传与展示 |
| `/tools/es-storage` | ESStorage | Elasticsearch 存储与检索演示（内嵌 Kibana） |

## 3. 关联

| 类型 | 路径 |
|------|------|
| 作品墙 | `front_end/snow_world/src/config/wallCategories.ts` → slug=`data-display` |
| 后端 | [back_end/snow_world/data-display](../../../back_end/snow_world/data-display/index-domain-back_end-snow_world-data-display.md) |
