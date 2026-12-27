# AI 工作台（ai-workbench）前端概览

## 1. 定位

AI 工作台的 Web 页面，挂在作品墙工程里。作品墙分类 slug 为 `ai-workbench`。

## 2. 页面

| 路由 | 页面 | 说明 |
|------|------|------|
| `/ai-coding` | AICodingWorkflow | 需求→技术→方案→代码→CR→测试→部署就绪门禁看板 |
| `/ai-coding/projects` | AICodingProjects | AI Coding 项目列表 |
| `/skills` | SkillAdmin | Skill 列表、增删与 L0/L1 评分优化 |
| `/second-brain` `/second-brain/s/:token` | SecondBrain | 笔记 CRUD、标签搜索、分享 |

## 3. 关联

| 类型 | 路径 |
|------|------|
| 作品墙 | `front_end/snow_world/src/config/wallCategories.ts` → slug=`ai-workbench` |
| 后端 | [back_end/snow_world/ai-workbench](../../../back_end/snow_world/ai-workbench/index-domain-back_end-snow_world-ai-workbench.md) |
