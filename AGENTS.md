# workspace

代码仓在 `futty_golang/`。需求、知识库、Skill 和交付门禁在本仓库。回复用简体中文。

## 先读

- 知识库入口：`doc/knowledge/index-knowledge.md`。知识库目录和文件规则读 `doc/knowledge/spec-knowledge.md`。项目整体规范读 `main/`。跨端的规范和清单读 `base/`，只对某一端或某个子域生效的读 `domain/` 下该子域的 `base/`（后端架构、分包、接口协议、数据规范在 `domain/back_end/base/`）。知识库只有 `index-xxx`（目录入口）、`spec-xxx`（修改规范，改前读）、`manifest-xxx`（目录清单与边界，查询时读、改完更新）三种文件。子域读 `domain/`。代码分包、代码规范、函数流程：从当前子域的 `base/` 逐级向上找，用离当前子域最近的那份。
- 目录规范：`doc/knowledge/main/spec-directory-structure.md`。新建或移动路径前读全文。落点在 `futty_golang/` 子目录里时，再读 `doc/knowledge/domain/<端>/base/spec-directory.md`（sql 在 `domain/back_end/base/spec-directory-sql.md`，scripts 在 `base/spec-directory-scripts.md`）。
- 代码分包：`doc/knowledge/domain/back_end/base/spec-code-packaging.md`。写 `futty_golang/back_end/` 的 Go 时再读。
- Agent Skill 索引：`agents/agent-index.md`。新建 Skill 落在 `agents/skills/<name>/SKILL.md`。
- 交付门禁：`doc/knowledge/main/spec-ai-delivery.md`。开新需求或续跑前先跑 `npx --yes tsx workflow/src/cli.ts worktree-init <RD<NNN>-<短名>>`。工作树默认关闭，需求澄清写明开启或主工作区已有其他需求在跑时才建；建了就进入它输出的工作树，所有修改都在工作树里做。已有需求目录时先读该目录的 `workflow-context.md`，再跑 `npx --yes tsx workflow/src/cli.ts next <需求目录>`。开启了工作树的需求完成后，在主工作区跑 `worktree-clean <RD<NNN>-<短名>>` 清理。

## 落盘

- 后端、前端、iOS、小游戏、脚本、SQL 在 `futty_golang/` 下，从本仓库引用时写成 `futty_golang/back_end/...` 这种路径。
- 知识库、RD、模板在 `doc/`。
- 运行时数据在 `data/`。数据目录由根目录 `data.conf` 指定。
- 门禁 CLI 在 `workflow/`。

## 边界

- 用户没有明确要求时，不提交、不推送。
- 不改密钥、`.env` 和 `data/` 里的运行时数据。
- 用户没有明确要求同步时，不改 `doc/knowledge/`。例外：交付工作流十段都通过后，按 `doc/knowledge/main/spec-workflow-*.md` 更新子域清单和架构文档。
