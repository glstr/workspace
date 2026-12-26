# workspace

代码仓在 `futty_golang/`。需求、知识库、Skill 和交付门禁在本仓库。回复用简体中文。

## 先读

- 知识库入口：`doc/knowledge/index-knowledge.md`。目录、分包、架构、文件命名读 `main/`；代码规范、接口协议、存储协议、函数流程、Skill 读 `base/`。代码分包、代码规范、函数流程：领域有专页就按领域，没有则读项目级。
- 目录规范：`doc/knowledge/main/spec-directory-structure.md`。新建或移动路径前读全文。
- 代码分包：`doc/knowledge/main/spec-code-packaging.md`。写 `futty_golang/back_end/` 的 Go 时再读。
- Agent Skill 索引：`agents/agent-index.md`。新建 Skill 落在 `agents/skills/<name>/SKILL.md`。
- 交付门禁：`doc/knowledge/spec-ai-delivery.md`。已有需求目录时先读该目录的 `workflow-context.md`，再跑 `npx --yes tsx workflow/src/cli.ts next <需求目录>`。

## 落盘

- 前端、后端、脚本、SQL、iOS 在 `futty_golang/` 下，从本仓库引用时写成 `futty_golang/back_end/...` 这种路径。
- 知识库、RD、模板在 `doc/`。
- 运行时数据在 `data/`。数据目录由根目录 `data.conf` 指定。
- 门禁 CLI 在 `workflow/`。

## 边界

- 用户没有明确要求时，不提交、不推送。
- 不改密钥、`.env` 和 `data/` 里的运行时数据。
- 用户没有明确要求同步时，不改 `doc/knowledge/`。
