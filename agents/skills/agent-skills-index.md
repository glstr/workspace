# .agent-skills 索引

存放本仓库全部 Skill。真实目录只有仓库根 `agents/skills/`。引用 Skill 一律从 `agents/skills/` 读取。`.cursor/skills` 是指向这里的软链。**后续新建 Skill 一律先落到本目录**，并同步更新本索引与 `agents/agent-index.md`。

## Skill 目录结构

每个 Skill 文件夹名=调用名，内部至少包含 `SKILL.md`（描述+工作流+注意事项）：

```
agents/skills/
├── agent-skills-index.md          # 本索引文件
├── feishu-cli/                    # 飞书 CLI 集成技能
│   └── SKILL.md                   # 安装 lark-cli、配置、云文档/消息/表格/日历/邮件用法
├── knowledge-aware/               # 知识库联动（先读 spec-knowledge / main / base / domain；用户要求才同步）
│   └── SKILL.md                   # 读取顺序/同步映射/index-xxx 与 manifest-xxx 规范
├── knowledge-builder/             # 知识库目录与文档骨架构建
│   └── SKILL.md                   # 正文目录 main/base/domain；自身规范在 spec-knowledge；每目录唯一 index-xxx
├── local-deployer/                # 本地部署与启动全栈服务
│   └── SKILL.md                   # futty_golang/scripts/start_all.sh 统一启动：start/stop/restart/status/logs/health
├── mysql-schema-applier/          # MySQL 容器内建表/扩表/schema 同步助手
│   └── SKILL.md                   # 双轨验证（SQL dump直导+Go InitSchema）+ 列/索引/字符集/幂等 5项校验
├── skill-factory/                 # Skill 工厂：创建本项目自定义 Skill（强制写入此目录）
│   └── SKILL.md                   # 6 步标准流程 + frontmatter/命名/查重/索引约束
├── stripe-cli/                    # Stripe 官方 CLI 安装/登录/沙箱/Webhook/资源 API
│   ├── SKILL.md                   # 安装登录、sandbox、listen/trigger、payment_intents/checkout
│   └── references/
│       └── commands.md            # trigger 事件、listen flags、嵌套参数、插件补充
├── project-layout/                # 落盘：先读知识库目录规范与分包规范
│   └── SKILL.md                   # 正文在 spec-directory-structure 与 spec-code-packaging
├── ai-coding-landscape/           # 检索当前 AI Coding 主流思路与落地
│   ├── SKILL.md                   # 知识库 / 流程 / harness / 应用方式 检索步骤与报告模板
│   └── references/
│       └── catalog.md             # 基线目录：思路、开源库、落地 case、来源
├── overseas-payment-research/     # 海外支付平台调研
│   ├── SKILL.md                   # 九维调研步骤：能力、概念、价格、接入、促销、扣费失败、汇率
│   └── references/
│       └── dimensions.md          # 维度定义、报告骨架、官方入口
├── delivery-workflow/             # 开 RD 到合入主干的十段 Delivery Gate
│   ├── SKILL.md                   # Delivery CLI 为唯一真源；先 next；主 Agent 调度、子 Agent 分段做
│   └── references/
│       └── rd-docs.md             # RD 编号与目录、四件套格式、已有 RD 加功能、十段通过后勾选
├── visual-research-doc/           # 调研并输出调研文档（先确认主题与业务/技术偏向）
│   ├── SKILL.md                   # 确认后按业务或技术维度成文；关系画图、对比用表；保留来源
│   └── references/
│       └── diagram-catalog.md     # 图类型选型、数量与目录规则、飞书/本地写法
├── illustrated-doc/               # 通用图文文档生成（四类可视化+名词解释）
│   ├── SKILL.md                   # 流程/架构/对象关系/对照表映射；文字简练；新名词必释
│   └── references/
│       └── visual-mapping.md      # 四种图模板、图题规则、名词解释表格式
├── tech-info-summarize/           # RD027 技术信息五维摘要回写
│   └── SKILL.md                   # pending 拉取 → 摘要 → PATCH
├── workflow-stage-map/            # 工作流各阶段的 CLI 命令、Skill、知识库文档对照表
│   └── SKILL.md                   # 阶段总表 + 命令、Skill、文档三份清单（场景与功能）
└── project-code-review/           # 代码评审：规范 / 需求 / 安全三轴，报告不代替人批
    ├── SKILL.md                   # 固定点 diff → 功能、影响、CR 意见；门禁无阻塞时写 cr.json
    └── references/
        ├── standards-baseline.md  # Fowler 气味，仅作判断
        └── security-baseline.md   # 只报本次 diff 里写得出利用步骤的问题
```

## Skill 详细清单

| # | Skill 名 | 触发场景（何时 Invoke） | 入口链接 |
|---|---------|----------------------|---------|
| 1 | **feishu-cli** | 用户要求安装/使用 Feishu/Lark CLI、创建云文档/表格、发飞书消息/日历/邮件/审批等 | [feishu-cli/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/feishu-cli/SKILL.md) |
| 2 | **knowledge-aware** | 改代码前先读知识库：**spec-knowledge** 目录与文件规则，**main** 项目整体规范，**base** 跨端规范与清单，**domain** 各端与子域规范与清单（后端技术规范在 domain/back_end/base）；改完**不**主动同步，仅用户明确要求时写入；索引一律「index-xxx」 | [knowledge-aware/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/knowledge-aware/SKILL.md) |
| 3 | **knowledge-builder** | 用户要求创建/更新项目知识库或 `doc/knowledge` 目录结构时：正文目录是 **main/base/domain**，自身规范在 **spec-knowledge**；**main**=项目整体规范与清单；**base**=跨端规范与清单；**domain**=各子域规范与清单；**只有 index / spec / manifest 三种文件，每目录仅一个 index-xxx** | [knowledge-builder/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/knowledge-builder/SKILL.md) |
| 4 | **local-deployer** | 用户要求启动/部署/重启/停止服务、排查服务启动问题（后端 8882 + 前端 5173 + MySQL/ES/Kibana）| [local-deployer/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/local-deployer/SKILL.md) |
| 5 | **skill-factory** | 用户要求**创建/新增/构建 Skill**、设置 Skill 模板、为本项目定制 Skill（注意：与全局 builtin skill-creator 共存，本项目优先走 factory 强制写入本目录机制） | [skill-factory/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/skill-factory/SKILL.md) |
| 6 | **mysql-schema-applier** | 用户要求**建表 / 导入表 / 初始化数据库 / 同步 schema / 应用 DDL**到 `snow` 库；自动走 snow_mysql Docker 容器优先 + 本机 MySQL fallback，双轨验证（第一轨静态 SQL dump 直导 + 第二轨 Go InitSchema 与后端启动链路同源）+ 列数/索引/字符集/幂等 5 项校验，强制 utf8mb3 + BIGINT UNSIGNED unix ms + (status, deleted_at) 软删除双字段三条红线。 | [mysql-schema-applier/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/mysql-schema-applier/SKILL.md) |
| 7 | **stripe-cli** | 用户要求**安装/使用 Stripe CLI**、`stripe login` / `sandbox create`、本地 `listen --forward-to` Webhook 联调、`trigger` 测试事件、或用 CLI 操作 customers / payment_intents / checkout sessions 等资源 API；默认强制 test/sandbox，禁止未授权 live 写操作。 | [stripe-cli/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/stripe-cli/SKILL.md) |
| 8 | **project-layout** | 在本项目**新建/移动/输出文件**、选路径、脚手架，或在 `back_end/` **新增/改写/移动 Go**、加 HTTP 接口时：先读知识库 main 的目录规范；写 Go 再读分包规范。分包遵守 spec-architecture。领域有 spec-code-packaging 则按专页。本 Skill 不复述这两份正文 | [project-layout/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-layout/SKILL.md) |
| 9 | **ai-coding-landscape** | 用户询问 **AI Coding 主流方式 / 落地 / 新思路 / 成熟应用模式 / 优缺点**、知识库、规格流程、**harness**，或应用方式（计划模式、worktree、云端 issue、MCP、hooks、评审）时，检索思路、开源库与落地 case。应用模式必须写怎么用、优点、缺点，且每条利弊附来源；基线目录必须再经实时检索核对，不直接改仓库 | [ai-coding-landscape/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/ai-coding-landscape/SKILL.md) |
| 10 | **overseas-payment-research** | 用户要求调研**海外支付平台**（苹果 App Store、Google Play、Stripe、PayPal 等）的能力、基础概念、商品价格、接入、一次性与订阅促销、扣费失败、支付方式和汇率时，按官方文档成文。安装或联调 Stripe CLI 不走本 Skill | [overseas-payment-research/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/overseas-payment-research/SKILL.md) |
| 11 | **delivery-workflow** | 用户要求**开新需求/立项/写 PRD/写技术设计/写测试 Case/给已有 RD 加功能/更新进度**、检查某个 RD 下一阶段，或从需求做到合入主干。先跑 Delivery CLI `next`，按十段推进；页面/自述不算 All Passed。RD 编号、目录和四件套格式在 `references/rd-docs.md`。只启动服务仍走 local-deployer | [delivery-workflow/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/delivery-workflow/SKILL.md) |
| 12 | **visual-research-doc** | 用户明确要**调研某项内容并输出调研文档**时：先确认调研主题，以及偏向业务领域还是技术实现；再按对应维度检索成文。业务着重角色与 TOP 玩家、专有概念、商业模型、业务流程/用户动线/数据流程、核心指标；技术着重问题与对比方案、核心概念、含上下游的架构与业务流/数据流、核心指标。关系画图，对比用表，图表题不进目录，文末保留来源。 | [visual-research-doc/SKILL.md](visual-research-doc/SKILL.md) |
| 13 | **illustrated-doc** | 用户要求**生成/撰写/起草文档**，或文档需配**流程图、架构图、对象关系图、功能/数据对照表、名词解释**时：有流程必画流程图、有架构必画架构图、有对象关系必画关系图、有对比必用表；文字准确简练；新名词必须有名词解释。调研飞书重写优先 visual-research-doc；RD 立项走 delivery-workflow | [illustrated-doc/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/illustrated-doc/SKILL.md) |
| 14 | **tech-info-summarize** | 用户要求**技术信息摘要**、补 RD027 pending 条目的应用场景/原理/指标/局限，或说「给技术信息补摘要」时：拉 pending → 写四维 → PATCH 回写 | [tech-info-summarize/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/tech-info-summarize/SKILL.md) |
| 15 | **project-code-review** | 用户要求**代码评审 / CR / review 分支、PR、diff / 合并前看改动**。对固定点以来的 diff 做规范、需求、安全三轴并排报告。不写 `cr.json`，不自评合入；门禁仍由人批 | [project-code-review/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-code-review/SKILL.md) |
| 16 | **workflow-stage-map** | 用户问**工作流某阶段用什么 CLI 命令、Skill 或知识库文档**，或要输出、更新工作流对照表时：输出阶段总表和三份清单，每项标使用场景和具体功能。推进 RD 仍走 delivery-workflow | [workflow-stage-map/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/workflow-stage-map/SKILL.md) |











## 从 futty_golang 迁入的 Skill

原先放在 `futty_golang/.agents/skills/`。现在只在本目录，引用从 `agents/skills/` 读取。触发以各 Skill 自己的 `description` 为准。

| Skill 名 | 触发场景 | 入口 |
|---------|----------|------|
| **architect** | Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'desig... | [architect/SKILL.md](architect/SKILL.md) |
| **arena** | Spawn N parallel candidates at the same task, pick a base, graft the strongest parts of the losers into it. Use for /arena, 'arena this', 'throw it in the ar... | [arena/SKILL.md](arena/SKILL.md) |
| **ask-matt** | Ask which skill or flow fits your situation. A router over the skills in this repo. | [ask-matt/SKILL.md](ask-matt/SKILL.md) |
| **automate-me** | Use for \"automate me\", \"create/update/refresh my -mode skill\", \"turn/capture my preferences or working style into a skill\", or wanting agents to follow... | [automate-me/SKILL.md](automate-me/SKILL.md) |
| **benchmark-checklist** | Vet a perf measurement (limiter, tuning, limits, errors, repeatability, relevance, and whether the work happened) before you report or act on it. Use when yo... | [benchmark-checklist/SKILL.md](benchmark-checklist/SKILL.md) |
| **blast-radius** | Find what a change could break somewhere else before it ships, beyond the diff, and prove the one fact it's safe because of by running real code instead of w... | [blast-radius/SKILL.md](blast-radius/SKILL.md) |
| **bro** | Restate the last message in plain human language, with no jargon. | [bro/SKILL.md](bro/SKILL.md) |
| **chief-of-staff** | Delegate the work to fresh subagents and remember what it taught you in a dated wiki, so the next session picks up the thread. | [chief-of-staff/SKILL.md](chief-of-staff/SKILL.md) |
| **claude-handoff** | Hand the current conversation off to a fresh background agent that picks up the work immediately. | [claude-handoff/SKILL.md](claude-handoff/SKILL.md) |
| **code-review** | Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes: Standards (does the code follow this repo's documented coding sta... | [code-review/SKILL.md](code-review/SKILL.md) |
| **codebase-design** | Shared vocabulary for designing deep modules. Use when the user wants to design or improve a module's interface, find deepening opportunities, decide where a... | [codebase-design/SKILL.md](codebase-design/SKILL.md) |
| **correct** | Find the mistakes agents keep repeating in this repo and make each one impossible. Try architecture first, then types, then a lint whose error names the fix,... | [correct/SKILL.md](correct/SKILL.md) |
| **create-formal-verification-skill** | Generate a project-local skill that formally verifies the code where a bug costs the most and tests reach the least, in any language, with whichever verifica... | [create-formal-verification-skill/SKILL.md](create-formal-verification-skill/SKILL.md) |
| **create-verification-skill** | Generate a project-local verification skill that drives your app the way a user does — any language, framework, or platform. Use for /create-verification-ski... | [create-verification-skill/SKILL.md](create-verification-skill/SKILL.md) |
| **diagnosing-bugs** | Diagnosis loop for hard bugs and performance regressions. Use when the user says "diagnose"/"debug this", or reports something broken/throwing/failing/slow. | [diagnosing-bugs/SKILL.md](diagnosing-bugs/SKILL.md) |
| **domain-modeling** | Build and sharpen a project's domain model. Use when discussing codebase terminology, writing or editing a GLOSSARY.md, or recording or editing an ADR. | [domain-modeling/SKILL.md](domain-modeling/SKILL.md) |
| **figure-it-out** | Design an auditable playbook when no narrower one fits: a large migration, an ambitious multi-part change, or work a human reviews after stepping away. Scale... | [figure-it-out/SKILL.md](figure-it-out/SKILL.md) |
| **git-guardrails-claude-code** | Set up Claude Code hooks to block dangerous git commands (push, reset --hard, clean, branch -D, etc.) before they execute. Use when user wants to prevent des... | [git-guardrails-claude-code/SKILL.md](git-guardrails-claude-code/SKILL.md) |
| **grill-me** | A relentless interview to sharpen a plan or design. | [grill-me/SKILL.md](grill-me/SKILL.md) |
| **grill-with-docs** | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. | [grill-with-docs/SKILL.md](grill-with-docs/SKILL.md) |
| **grilling** | Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases. | [grilling/SKILL.md](grilling/SKILL.md) |
| **handoff** | Compact the current conversation into a handoff document for another agent to pick up. | [handoff/SKILL.md](handoff/SKILL.md) |
| **how** | Use for \"how does X work\", code walkthroughs before changing something, and placement / ownership / layering questions (\"where should this live\", \"which... | [how/SKILL.md](how/SKILL.md) |
| **implement** | Implement a piece of work based on a spec or set of tickets. | [implement/SKILL.md](implement/SKILL.md) |
| **implement-spec** | Implement the result of /to-spec and /to-tickets in code. | [implement-spec/SKILL.md](implement-spec/SKILL.md) |
| **improve-codebase-architecture** | Scan a codebase for deepening opportunities, present them as a visual HTML report, then grill through whichever one you pick. | [improve-codebase-architecture/SKILL.md](improve-codebase-architecture/SKILL.md) |
| **in-your-own-words** | Restate in your own words what you think the user's goals are and what problem they're trying to solve. Use for /in-your-own-words. | [in-your-own-words/SKILL.md](in-your-own-words/SKILL.md) |
| **interrogate** | Use for \"interrogate\", \"adversarial review\", \"multi-model review\", \"challenge this\", \"stress test this code\", \"find blind spots\", or \"tear this ... | [interrogate/SKILL.md](interrogate/SKILL.md) |
| **ketchup** | Catch the user up on what changed in this chat since their last message, in plain words and small visuals. List every item waiting on them with what they nee... | [ketchup/SKILL.md](ketchup/SKILL.md) |
| **ketchup-video** | Catch the user up like /ketchup, with a short subtitled video of slides for what happened and the waiting calls as text under it. Use for /ketchup-video. | [ketchup-video/SKILL.md](ketchup-video/SKILL.md) |
| **loop-me** | Grill me about specs for the workflows I want to build, within this workspace. | [loop-me/SKILL.md](loop-me/SKILL.md) |
| **maintain-formal-verification-skill** | Bring a project's formal verification back in line with the code after the code changes: find the commits that touched verified code, update the model, harne... | [maintain-formal-verification-skill/SKILL.md](maintain-formal-verification-skill/SKILL.md) |
| **maintain-verification-skill** | Periodic pass that keeps a project's verification skill and feature map honest: parallel source readers per feature, one live session driving every feature, ... | [maintain-verification-skill/SKILL.md](maintain-verification-skill/SKILL.md) |
| **make-bot-ui** | Use when building a custom UI that should wake a Grok Bot over a webhook, when the user must provide a webhook sender key, or when exposing that UI on Tailscale. | [make-bot-ui/SKILL.md](make-bot-ui/SKILL.md) |
| **matt-tdd** | Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests. | [matt-tdd/SKILL.md](matt-tdd/SKILL.md) |
| **matt-teach** | Teach the user a new skill or concept, within this workspace. | [matt-teach/SKILL.md](matt-teach/SKILL.md) |
| **migrate-to-shoehorn** | Migrate test files from `as` type assertions to @total-typescript/shoehorn. Use when user mentions shoehorn, wants to replace `as` in tests, or needs partial... | [migrate-to-shoehorn/SKILL.md](migrate-to-shoehorn/SKILL.md) |
| **no-comments** | Spawn Comment Sicko, fix accepted findings, and offer encodings for claimed constraints. | [no-comments/SKILL.md](no-comments/SKILL.md) |
| **poteto-help** | Guides users through pstack setup, /poteto-mode, and picking the skill, playbook, or principle for a task. Type /poteto-help with a question. | [poteto-help/SKILL.md](poteto-help/SKILL.md) |
| **poteto-mode** | poteto's agent style for concise, detailed responses, deliberate subagents, unslopped prose, simple code, and verified work. Use for poteto, /poteto-mode, or... | [poteto-mode/SKILL.md](poteto-mode/SKILL.md) |
| **pr** | Use when writing a PR body. | [pr/SKILL.md](pr/SKILL.md) |
| **principle-attack-the-premise** | Apply when two or more fixes that share one premise have failed the same gate. Write the premise down and test it directly before you write another fix that ... | [principle-attack-the-premise/SKILL.md](principle-attack-the-premise/SKILL.md) |
| **principle-boundary-discipline** | Apply when wiring validation, error handling, or framework adapters. Concentrate guards at system boundaries (CLI, config, network, external APIs); trust int... | [principle-boundary-discipline/SKILL.md](principle-boundary-discipline/SKILL.md) |
| **principle-build-the-lever** | Apply to any non-trivial work, not just bulk work: edits, migrations, analyses, checks. Build the tool that does it or proves it (codemod, script, generator,... | [principle-build-the-lever/SKILL.md](principle-build-the-lever/SKILL.md) |
| **principle-encode-lessons-in-structure** | Apply when you catch yourself writing the same instruction a second time, or notice a recurring correction. Encode the rule as a lint, metadata flag, runtime... | [principle-encode-lessons-in-structure/SKILL.md](principle-encode-lessons-in-structure/SKILL.md) |
| **principle-exhaust-the-design-space** | Apply when facing a novel UI interaction or architectural decision with no precedent in the codebase. Build 2-3 competing prototypes and compare side by side... | [principle-exhaust-the-design-space/SKILL.md](principle-exhaust-the-design-space/SKILL.md) |
| **principle-experience-first** | Apply when product, UX, or feature-scope tradeoffs come up. Choose user delight over implementation convenience; ship fewer polished features over more rough... | [principle-experience-first/SKILL.md](principle-experience-first/SKILL.md) |
| **principle-explain-the-number** | Apply before you measure, and before you trust, report, or act on a number you measured: a speedup, a regression, a throughput, a latency, or an eval result.... | [principle-explain-the-number/SKILL.md](principle-explain-the-number/SKILL.md) |
| **principle-fix-root-causes** | Apply when debugging. Trace each symptom back to the first place the system went wrong and fix it there. A guard is a fix only when the state it handles is l... | [principle-fix-root-causes/SKILL.md](principle-fix-root-causes/SKILL.md) |
| **principle-foundational-thinking** | Apply before writing logic: choosing core types and data structures, sequencing scaffold-vs-feature work, asking what concurrent actors share. Get the data s... | [principle-foundational-thinking/SKILL.md](principle-foundational-thinking/SKILL.md) |
| **principle-guard-the-context-window** | Apply when context is filling up: large outputs, long files, repeated reads, fan-out planning. Route bulk to subagents; keep summaries in the main thread, no... | [principle-guard-the-context-window/SKILL.md](principle-guard-the-context-window/SKILL.md) |
| **principle-laziness-protocol** | Apply when refactoring, evaluating diff size, or tempted to add abstractions, layers, or signal threading. Bias toward deletion and the smallest change that ... | [principle-laziness-protocol/SKILL.md](principle-laziness-protocol/SKILL.md) |
| **principle-make-operations-idempotent** | Apply when designing commands, lifecycle steps, or processing loops that run amid crashes, restarts, and retries. Converge to the same end state regardless o... | [principle-make-operations-idempotent/SKILL.md](principle-make-operations-idempotent/SKILL.md) |
| **principle-migrate-callers-then-delete-legacy-apis** | Apply when introducing a new internal API while old callers still exist. Migrate callers and delete the old API in the same wave instead of preserving compat... | [principle-migrate-callers-then-delete-legacy-apis/SKILL.md](principle-migrate-callers-then-delete-legacy-apis/SKILL.md) |
| **principle-minimize-reader-load** | Apply when reviewing or shaping code that's hard to trace. Count layers between question and answer, and hidden state in the reader's head; collapse one-call... | [principle-minimize-reader-load/SKILL.md](principle-minimize-reader-load/SKILL.md) |
| **principle-model-the-domain** | Apply when writing stateful logic, or when code branches a lot or repeats a shape assumption across files. | [principle-model-the-domain/SKILL.md](principle-model-the-domain/SKILL.md) |
| **principle-never-block-on-the-human** | Apply when tempted to ask 'should I do X?' on reversible work. | [principle-never-block-on-the-human/SKILL.md](principle-never-block-on-the-human/SKILL.md) |
| **principle-outcome-oriented-execution** | Apply during planned rewrites and migrations with explicit phase boundaries. Converge on the target architecture; don't preserve smooth intermediate states w... | [principle-outcome-oriented-execution/SKILL.md](principle-outcome-oriented-execution/SKILL.md) |
| **principle-prove-it-works** | Apply after completing a task, before declaring done. Verify against the real artifact (run the feature, read the actual value, inspect the diff), not a prox... | [principle-prove-it-works/SKILL.md](principle-prove-it-works/SKILL.md) |
| **principle-redesign-from-first-principles** | Apply when integrating a new requirement into an existing design. | [principle-redesign-from-first-principles/SKILL.md](principle-redesign-from-first-principles/SKILL.md) |
| **principle-separate-before-serializing-shared-state** | Apply when concurrent actors might write to the same file, branch, key, or state object. Eliminate the sharing first; serialize structurally only when one sh... | [principle-separate-before-serializing-shared-state/SKILL.md](principle-separate-before-serializing-shared-state/SKILL.md) |
| **principle-sequence-verifiable-units** | Apply to multi-step work (sweeps, migrations, runs of similar edits) and to how you stack commits and PRs. Break work into small units that each end in a ver... | [principle-sequence-verifiable-units/SKILL.md](principle-sequence-verifiable-units/SKILL.md) |
| **principle-subtract-before-you-add** | Apply when sequencing an addition, refactor, or rewrite. Remove dead code, redundant validators, and stub references first, then build on the simpler base. | [principle-subtract-before-you-add/SKILL.md](principle-subtract-before-you-add/SKILL.md) |
| **principle-test-behavior-not-implementation** | Apply when you write, change, or keep a test. Assert what the code's users can observe, so that the test fails when that behavior breaks and keeps passing wh... | [principle-test-behavior-not-implementation/SKILL.md](principle-test-behavior-not-implementation/SKILL.md) |
| **principle-type-system-discipline** | Apply when designing types, reviewing a function signature, or writing code in any statically-typed language. Make illegal states unrepresentable, brand sema... | [principle-type-system-discipline/SKILL.md](principle-type-system-discipline/SKILL.md) |
| **prototype** | Build a throwaway prototype to answer a design question. Use when the user wants to sanity-check whether a state model or logic feels right, or explore what ... | [prototype/SKILL.md](prototype/SKILL.md) |
| **recall** | Reconstruct your recent working context from your own chat history, live state, and the shared record (user reports, prior fixes, incidents), then hand back ... | [recall/SKILL.md](recall/SKILL.md) |
| **reflect** | Mine the active transcript for durable learnings and route each to a concrete edit on an existing skill. Use when the user says reflect. | [reflect/SKILL.md](reflect/SKILL.md) |
| **reframe** | Teach the expert words for what the operator is building, borrow words from neighboring fields that solved the same problem, then rewrite their description w... | [reframe/SKILL.md](reframe/SKILL.md) |
| **research** | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched... | [research/SKILL.md](research/SKILL.md) |
| **retro** | Conduct a retrospective on a coding session. | [retro/SKILL.md](retro/SKILL.md) |
| **scaffold-exercises** | Create exercise directory structures with sections, problems, solutions, and explainers that pass linting. Use when user wants to scaffold exercises, create ... | [scaffold-exercises/SKILL.md](scaffold-exercises/SKILL.md) |
| **setup-matt-pocock-skills** | Configure this repo for the engineering skills: set up its issue tracker, triage label vocabulary, and domain doc layout. Run once before first use of the ot... | [setup-matt-pocock-skills/SKILL.md](setup-matt-pocock-skills/SKILL.md) |
| **setup-pre-commit** | Set up Husky pre-commit hooks with lint-staged (Prettier), type checking, and tests in the current repo. Use when user wants to add pre-commit hooks, set up ... | [setup-pre-commit/SKILL.md](setup-pre-commit/SKILL.md) |
| **setup-pstack** | Configure which models pstack uses per role and at what reasoning budget. Detects your available models and writes an always-applied rule that overrides the ... | [setup-pstack/SKILL.md](setup-pstack/SKILL.md) |
| **setup-ts-deep-modules** | Wire dependency-cruiser into a TypeScript repo so each package is a deep module, with implementation hidden in subfolders and reachable only through its entr... | [setup-ts-deep-modules/SKILL.md](setup-ts-deep-modules/SKILL.md) |
| **sharpen** | Make a task deeper, not bigger, then rewrite the prompt. Use for /sharpen. | [sharpen/SKILL.md](sharpen/SKILL.md) |
| **show-me-your-work** | Keep a reviewable decision trail for long-running or unattended work: a TSV log with one row per decision (what, why, evidence, result). Local by default; co... | [show-me-your-work/SKILL.md](show-me-your-work/SKILL.md) |
| **software-factory** | Shared language for designing a software factory: the tasks it runs and the services it plugs into. | [software-factory/SKILL.md](software-factory/SKILL.md) |
| **statechart** | Check a TLA+ model of a system that moves between states, such as a product flow, a protocol, or a service, and draw it as a Mermaid statechart. The report g... | [statechart/SKILL.md](statechart/SKILL.md) |
| **swarm** | Fan out N parallel workers, drain them, and return one report. Use for /swarm, 'swarm this', or parallel coverage, races, gauntlets, and exploration. | [swarm/SKILL.md](swarm/SKILL.md) |
| **tdd** | Use only when the user explicitly asks for TDD, a failing test, or a regression test, OR when the bug has an obvious cheap local test target. Skip when the t... | [tdd/SKILL.md](tdd/SKILL.md) |
| **teach** | Explain a body of work plainly so a person actually understands it. Runs the `how` and `why` skills and weaves what they find into one clear explanation. Use... | [teach/SKILL.md](teach/SKILL.md) |
| **technical-writing** | Layered technical-writing standard: Diátaxis structure, Google developer style sentences, STE instruction rules, Global English syntax. Use for /technical-wr... | [technical-writing/SKILL.md](technical-writing/SKILL.md) |
| **to-questionnaire** | Turn a decision you can't fully answer into a questionnaire for someone else to fill in. | [to-questionnaire/SKILL.md](to-questionnaire/SKILL.md) |
| **to-spec** | Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed. | [to-spec/SKILL.md](to-spec/SKILL.md) |
| **to-tickets** | Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each declaring its blocking edges, published to the configured tracker (... | [to-tickets/SKILL.md](to-tickets/SKILL.md) |
| **triage** | Move issues and external PRs through a state machine of triage roles, categorise, verify, grill if needed, and write agent-ready briefs. | [triage/SKILL.md](triage/SKILL.md) |
| **typescript-best-practices** | TypeScript best practices. Use when reading or editing any .ts or .tsx file. | [typescript-best-practices/SKILL.md](typescript-best-practices/SKILL.md) |
| **unslop** | Cut AI tells from any writing. | [unslop/SKILL.md](unslop/SKILL.md) |
| **wait-what** | Stop. That last message did not land: re-pitch it. | [wait-what/SKILL.md](wait-what/SKILL.md) |
| **wayfinder** | Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets on your issue tracker, and resolve them one at a time un... | [wayfinder/SKILL.md](wayfinder/SKILL.md) |
| **why** | Use for 'why does X work this way', 'why we picked Y', design rationale, regressions, postmortems, or data-backed thresholds. Returns a cited read on decisio... | [why/SKILL.md](why/SKILL.md) |
| **wizard** | Generate an interactive bash wizard that walks a human through steps only they can perform. Use when provisioning infrastructure, setting up credentials or C... | [wizard/SKILL.md](wizard/SKILL.md) |
| **writing-beats** | Writing, exploit; assemble raw material into a journey of beats, grounding each term before a beat leans on it. | [writing-beats/SKILL.md](writing-beats/SKILL.md) |
| **writing-for-agents** | Writing documents for agents. Use when creating or editing skills, or modifying AGENTS.md or CLAUDE.md. | [writing-for-agents/SKILL.md](writing-for-agents/SKILL.md) |
| **writing-fragments** | Writing, explore: mine raw fragments, no structure yet. | [writing-fragments/SKILL.md](writing-fragments/SKILL.md) |
| **writing-shape** | Writing, exploit: shape raw material into an article, paragraph by paragraph. | [writing-shape/SKILL.md](writing-shape/SKILL.md) |

## 关键说明

1. **链接机制**：引用 Skill 只从仓库根 `agents/skills/` 读取。`.cursor/skills` 是指向这里的软链。实际编辑只改 `agents/skills/` 下的源文件，禁止在软链位置另写一份实体。`futty_golang` 里不再放 Skill，也不放指向 Skill 的软链。
2. **索引命名规范**：遵循 knowledge-builder 规范，索引文件名使用 `路径-` 格式，本索引即 `agent-skills-index.md`。
3. **同步规范**：修改/新增任一 Skill 的 SKILL.md 后，需在 knowledge-aware 输出知识库同步清单，得到用户确认后同步更新本索引文件与相关 doc。
4. **新增 Skill 标准化入口**：请使用 `skill-factory` 按 6 步流程创建（确认要素 → frontmatter → 正文骨架 → 写入本目录 → 更新本索引表格 → 3 项验证），避免手工散建。
5. **查重说明**：禁止与本索引 1~5 重名，禁止与全局 builtin（`skill-creator`、`code-review`、`debugger`、`generate-mini-app`、`feishu-cli`、`local-deployer`、`knowledge-aware`、`knowledge-builder`）同名，必要时加 `project-` / 领域前缀。
6. **构建规范 & 自动化验证（关键工具）**：
   - 完整规范文档（3 层架构/黄金公式/L0 L1 L2 三级验证清单/评分卡）：[doc/knowledge/base/spec-skill.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/base/spec-skill.md)
   - 一键验证脚本（L0 12 项 100% 自动化 + L1 6 项启发式）：`./scripts/validate_skill.sh <skill-name|all>`，位置 [scripts/validate_skill.sh](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/futty_golang/scripts/validate_skill.sh)
   - 当前本项目 5 个 Skill 基线：FAIL=0，L0 60/60=100%，L1 24/24=96%，综合 5 个 A+。每次新增/修改 Skill 后必跑。

