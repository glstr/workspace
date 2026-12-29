---
name: "project-layout"
description: "新建、移动或选择路径时先读知识库目录规范；写 back_end 的 Go 时再读分包规范。规范正文不在本 Skill。Invoke when creating, moving, or choosing a path, or adding Go under back_end."
---

# 落盘（目录与分包）

新建、移动、选择路径时，目录怎么放、Go 怎么分包，都以知识库正文为准。本 Skill 只规定先读哪一份、按什么顺序落文件。禁止凭本 Skill 或记忆复述目录表、分层表后再落盘。

workspace 根下的代码在 `futty_golang/`。从 workspace 写路径或命令时使用 `futty_golang/back_end/`、`futty_golang/front_end/`、`futty_golang/ios_app/`、`futty_golang/minigame/`、`futty_golang/scripts/`、`futty_golang/sql/`。知识库里的 `back_end/` 等名称是相对 `futty_golang/` 的目录。

建表、改表仍走 `mysql-schema-applier`，SQL 落在 `futty_golang/sql/`。

## 1. 作用与触发时机

| 场景 | 是否必须 Invoke |
|------|----------------|
| 新建源码、配置、脚本、SQL、文档、数据文件 | 是 |
| 选路径、建目录、搬家、脚手架 | 是 |
| 新建或修改 Skill、command | 是 |
| 在 `back_end/` 新增、改写、移动 Go 文件，或给 HTTP API 加字段、加接口、改业务流程 | 是 |
| 只改已有文件内容，且不新增路径、不改依赖方向 | 否 |
| 只改 `infra` 里无业务含义的实现，且不新增包、不改依赖方向 | 否 |

## 2. 前置检查

- [ ] 已 Read 目录规范全文（见 §3.1）
- [ ] 落点在 `futty_golang/` 子目录里：已 Read 该子目录的目录规范
- [ ] 本次若改 `back_end/` 的 Go：已 Read 全局分包规范全文，且该 project 若有领域专页也已 Read
- [ ] 落点能在刚读到的规范里指出对应小节；对不上就停，不自造目录
- [ ] 表结构变更同时走 `sql/` 与 `mysql-schema-applier`

## 3. 执行流程

### 3.1 任何新路径：先读目录规范

1. Read [index-main.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/index-main.md)，打开「项目目录结构规范」链接的那一篇。当前是 [spec-directory-structure.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-directory-structure.md)。索引若改了入口，以索引为准。
2. Read 该文全文。按它的顶级目录、写入边界和放置决策选顶级目录。
3. 落点在 `futty_golang/` 子目录里时，按该文 futty_golang 子目录表打开对应的子目录规范，例如 [back_end 目录规范](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-directory.md)、[front_end 目录规范](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/front_end/base/spec-directory.md)。Read 全文后再定子目录里的落点。
4. 规范里没有对应项：先问人。不要在仓库根发明新的业务顶级目录。

### 3.2 写 back_end 的 Go：再读分包规范

1. 从 `domain/back_end/base/` 的索引打开「后端代码分包规范」。当前是 [spec-code-packaging.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-code-packaging.md)。Read 全文。层序和 `projects/<业务>/{handler,service,repo}` 以 [spec-architecture.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-architecture.md) §1 为准，分包规范只展开落点。
2. 跑 `npx --yes tsx workflow/src/cli.ts kb-lookup <要改的代码路径>`，按输出 `spec` 列表里的 `spec-code-packaging.md` 执行：它已从 `doc/knowledge/domain/back_end/<产品线>/<领域>/base/` 逐级向上取了离领域最近的那份，没有子域专页时就是 `domain/back_end/base/` 的分包规范。映射不到（退出码 2）时停下问人，不要猜。已知专页：[drama_walker 代码分包规范](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md)。代码规范、函数流程规范同样取 `kb-lookup` 输出里的那份。目录规范读 `main`，`futty_golang` 子目录再读 `domain/<端>/base/spec-directory.md`（sql 读 `domain/back_end/base/spec-directory-sql.md`，scripts 读 `base/spec-directory-scripts.md`）。架构规范读 `domain/back_end/base/spec-architecture.md`。
3. 按刚确定的那份分包规范里的「新增代码决策」选目录，然后写代码。
4. 写完后用规范里的依赖方向核对本次新增 import。违反则改落点，不放宽规范。

handler、service、repo、infra 各自允许做什么，以规范原文句子为准。

规范没点名、代码里却有的旧路径：新文件仍按规范写。搬迁存量须人明确要求。不要自行把差异写回知识库，除非用户明确要求同步。

## 4. 常见失败 → 处理

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| 落点在目录规范里对不上 | 没读知识库，或用了过期记忆 | 停。重读 §3.1 全文后再落 |
| 新 Go 包路径分包规范里没有 | 没读分包规范，或只记得旧分层 | 停。重读 §3.2 全文后再落 |
| 子域有分包专页，新文件却按项目级三层硬套 | 没读子域专页 | 按该子域 `base/spec-code-packaging.md` 落；各级子域都没有专页才用 `domain/back_end/base/` 的 |
| 只改了 Go 里的 SQL 字符串 | 表结构没进 `sql/` | 同时走 `mysql-schema-applier` |

## 5. 对应位置

- 知识库目录与文件规范：[spec-knowledge.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/spec-knowledge.md)
- 后端规范索引：[index-domain-back_end-base.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/index-domain-back_end-base.md)
- 架构规范：[spec-architecture.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-architecture.md)
- 项目代码清单：[manifest-codebase.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/base/manifest-codebase.md)
- 目录规范：[spec-directory-structure.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-directory-structure.md)
- futty_golang 子目录规范：各端 `domain/<端>/base/spec-directory.md`；子目录表见 spec-directory-structure 的 futty_golang 一节
- 分包规范：[spec-code-packaging.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-code-packaging.md)
- drama_walker 专页：[spec-code-packaging.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md)
- 建表：[mysql-schema-applier/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/mysql-schema-applier/SKILL.md)

## 6. 最小示例

- 输入：「在 baby-journal 加一个成长记录接口」
- 行为：Read 目录规范全文，确认文件落在 `back_end/` → Read 全局分包规范全文 → 确认 `domain/back_end/snow_world/baby-journal/base/` 及上级各 `base/` 都没有分包专页 → 按规范的新增代码决策，把 handler / service / repo 写进 `projects/baby-journal/` 的对应层 → 用规范里的依赖方向核对 import。
