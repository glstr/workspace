# back_end 代码清单

后端 Go 服务的顶层目录与业务模块。分层见 [spec-architecture.md](./spec-architecture.md)，目录规范见 [spec-directory.md](./spec-directory.md)。代码路径相对 `futty_golang/`。新增或删除 application、project 后，更新本清单。

## 1. 边界

- **属于本领域**：`back_end/` 下的全部 Go 代码，以及后端用的 `sql/`。
- **不属于本领域**：Web 前端见 [front_end](../../front_end/index-domain-front_end.md)；各产品线的细目见 [drama](../drama/index-domain-back_end-drama.md) 与 [snow_world](../snow_world/index-domain-back_end-snow_world.md)。

## 2. 目录清单

| 模块 | 路径 | 说明 |
|------|------|------|
| Application | `back_end/application/<server>/` | 每个独立 Server 一个目录 |
| Projects | `back_end/projects/<名>/{handler,service,repo}` | 每个独立业务功能一个目录 |
| Infra | `back_end/infra/` | db/cache/rpc/sqlkit + utils/logger/context/global |
| Actions | `back_end/actions/` | CLI 启动 |
| SQL | `sql/` | schema，见 [spec-directory-sql.md](./spec-directory-sql.md) |

## 3. 模块

需求分类见 [spec-directory-structure.md](../../../main/spec-directory-structure.md) §4.1。

| 模块 | 功能 |
|------|------|
| baby-journal | 账号、家庭、宝宝、手账、成长、礼物、探索、备份 |
| drama_walker | 用户端：user、content、monetize、growth |
| drama_operations | 配置：product、ad、portrait、page |
| drama_maker | 短剧台、小说、地图、笑话抓取、内容后台 |
| drama_seller | 分销占位 |
| ai-workbench | AI Coding 门禁、Skill、第二大脑 |
| data-display | 数据收集、代码分层、素材、A/B、文件展示 |
| frontier-intel | 技术信息雷达、关键词情报 |
| wechat-minigame | 微信小游戏 |
| common | media、chat、cmd、debug、router 等跨分类共享；`svcerr` |
