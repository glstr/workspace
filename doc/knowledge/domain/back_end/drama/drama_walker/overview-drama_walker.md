# drama_walker 后端概览

## 1. 工程定位

独立进程 `snow drama_walker`，监听 `:8883`，HTTP 前缀 `/drama_walker`。  
代码按 [代码分包规范](./base/spec-code-packaging.md) 落在 `back_end/projects/drama_walker/{handler,service,repo}/<领域>/`。层序遵守 project-overview。路由组装：`application/drama_walker`。用户、钱包与激励的内存事务在 `projects/drama_walker/internal/account`。

## 2. 四个领域

| 领域 | 职责 | 文档 |
|------|------|------|
| user | 设备、鉴权、游客/正式账号、资料、历史、收藏 | [user/](./user/index-domain-back_end-drama-drama_walker-user.md) |
| content | 目录、搜索、播放票据、首页/Tab 只读配置、探活 | [content/](./content/index-domain-back_end-drama-drama_walker-content.md) |
| monetize | 钱包、VIP、金币/打包解锁、付费墙列表、用户侧结账 | [monetize/](./monetize/index-domain-back_end-drama-drama_walker-monetize.md) |
| growth | 签到/任务/激励广告、推荐 feed/event | [growth/](./growth/index-domain-back_end-drama-drama_walker-growth.md) |

运营写配置在 `drama_operations`；本进程以用户侧读取与结账为主。

## 3. 关联

| 类型 | 路径 |
|------|------|
| RD | `doc/rd/drama_walker/` |
| 代码 | `back_end/projects/drama_walker/`、`back_end/application/drama_walker/` |
| 数据 | `data/gldrama/`（可迁 `data/drama_walker`） |
| Web 前端 | [front_end/drama/drama_walker](../../../front_end/drama/drama_walker/index-domain-front_end-drama-drama_walker.md) |
| 配置后台 | [drama_operations](../drama_operations/index-domain-back_end-drama-drama_operations.md) |
| iOS | [ios_app](../../../ios_app/index-domain-ios_app.md) 中的 gldrama |
