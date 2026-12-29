# RD004 交付工作流 CLI 化 — 需求澄清

## 提出人

glstr。

## 修改背景

交付工作流里有一批步骤只写在 Skill 的文字里，由 Agent 手工执行。这些步骤规则固定、结果可以机器核对，但手工执行容易出错，也容易和真源漂移。具体有八处：

1. **部署段的 git 顺序**：先 `futty_golang` 后 `workspace`；每个仓库提交、`git fetch` 并 merge 默认分支、推开发分支、`git push origin <开发分支>:<默认分支>` 快进合入，冲突即停。现在全靠 Agent 照文字执行。
2. **评审文件**：需求评审、技术评审人工通过后，`requirement-review.json`、`tech-review.json` 里的 sha256 要 Agent 手算后写入。CLI 只校验，不帮写。
3. **workflow-context.md**：「进展」表和「上下文文件」列表由 Agent 按 `next` 的结果手工重写。
4. **开 RD**：分类内编号分配、建目录、编号冲突检测靠 Agent 按 rd-docs 执行。
5. **阶段对照表**：`workflow-stage-map` Skill 的阶段对照表是从 `delivery-workflow` 和 CLI 摘录的，两边一改就过时。
6. **知识库查找与落盘检查**：「逐级向上找最近的 `base/`」这条查找规则靠 Agent 理解。CLI 的落盘路径检查 `layoutIssue` 用写死的 `LAYOUT_PREFIXES`，不读知识库，规范一改就对不上。
7. **代码评审证据**：代码评审后，要看 `cr-report.md` 里有没有「阻塞」意见来决定是否写 `cr.json`，这一步靠 Agent 手写。比较基点和 diff 范围也靠 Agent 手算。
8. **本地部署**：`local-deployer` Skill 共 372 行，大半是脚本失败后的手工环境检查和兜底步骤。

## 修改的项目

- workspace 仓库的 Delivery CLI：`workflow/src/`。
- 相关 Skill（`agents/skills/` 下）：`delivery-workflow`、`workflow-stage-map`、`knowledge-aware`、`project-layout`、`project-code-review`、`local-deployer`。
- 知识库目录规范：`doc/knowledge/main/spec-directory-structure.md`，以及各端的 `doc/knowledge/domain/<端>/base/spec-directory.md`，用来增加机器可读的路径表。
- `futty_golang` 子模块的 `futty_golang/scripts/start_all.sh`。

## 修改的具体内容

按优先级从高到低：

1. **Delivery CLI 新增四类命令**：
   - 部署命令：按部署段规则执行 git 步骤，遇到冲突即停。
   - 评审写入命令：人工明确通过后，按当前文档的 sha256 写 `requirement-review.json` 或 `tech-review.json`，带 `reviewer`。
   - `workflow-context.md` 生成：进展表和上下文文件列表由 CLI 根据 `next`、`status` 的结果和需求目录里已有的文件自动生成。
   - 开 RD 命令：校验分类白名单，分配分类内编号，校验目录名，编号冲突即停，按模板建 `clarification.md`、本 RD 索引和 `workflow-context.md`。
2. **阶段对照表数据化**：在 `workflow/` 里放一份阶段对照表数据，由 CLI 输出（例如 `print-stages` 增加对照表输出）。`self-test` 校验表里的 Skill 和知识库路径都存在。`workflow-stage-map` Skill 精简为调用这条命令。
3. **知识库查找命令与落盘检查**：
   - CLI 新增知识库查找命令：给定代码路径或子域，列出对它生效的 index、spec、manifest。规则是逐级向上找最近的 `base/`；分包、代码规范、函数流程可以被下级覆盖，目录、接口、数据规范不可覆盖。
   - 落盘路径检查改为读知识库目录规范里新增的机器可读路径表，去掉写死的 `LAYOUT_PREFIXES`。
4. **代码评审**：CLI 输出开发分支相对默认分支的比较基点和 diff 范围。CLI 解析 `cr-report.md` 的「代码CR意见」一节：没有阻塞项时写 `cr.json`，有阻塞项时拒绝写。
5. **本地部署自检**：`futty_golang/scripts/start_all.sh` 增加环境自检子命令，检查 Go 和 Node 版本、端口、配置文件、脚本权限。`local-deployer` Skill 精简为命令速查和排查表。
6. **Skill 与自测同步**：上述 Skill 改为调用新命令；CLI 的 `self-test` 覆盖全部新命令。

## 边界

- 不改十段门禁对已有 RD 的通过条件，已有 RD 的评估结果不变。
- 评审写入命令只在人明确通过后执行。Agent 不得代替人判断通过。
- 部署命令只做到合入默认分支，不做公网生产发布。
- 不改密钥、`.env` 和 `data/` 里的运行时数据。
- 不改 `poteto-mode`、`principle-*`、`ask-matt` 这类判断型 Skill。
- 不新增前端页面。

## 技术评审

关闭

## 工作树

关闭
