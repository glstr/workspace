# RD004 交付工作流 CLI 化 - 产品需求文档（PRD）

> 文档类型：**产品需求文档 (PRD)** —— 本文件回答「做什么、给谁用、为什么做、什么时候算做完」。  
> 依据：[clarification.md](./clarification.md)（已通过的需求澄清，是本需求的唯一依据）。  
> 同目录配套：`tech-design.md`（技术设计）· `progress.md`（任务进度）· `test-cases.md`（测试 Case），评审通过后再写。  
> 关键词：**Delivery CLI · 交付门禁 · 评审写入 · 知识库查找 · 落盘检查 · 本地部署自检**  
> 状态标签：`Draft`

---

## 1. 需求卡片（TL;DR）

> 给不看全文的人 30 秒了解全貌。

| 字段 | 内容 |
|------|------|
| RD 编号 | RD004 |
| 需求名称 | 交付工作流 CLI 化 |
| 一句话描述 | 把交付工作流里规则固定、可机器核对的步骤从 Skill 文字下沉到 Delivery CLI |
| 提出人 / 产品 | glstr |
| 产品负责人 | glstr |
| 技术负责人 | glstr |
| 创建日期 | 2026-12-27 |
| 版本号 | v0.1（草稿） |
| 目标用户 | 跑交付工作流的主 Agent、各段子 Agent，以及做人工评审的人 |
| 优先级 | P1（本季度要做） |
| 预计上线 MVP | 待定（需求评审通过后由技术文档排期） |
| 预计上线正式 | 待定 |
| 当前状态 | `Draft` |
| **核心价值主张** | 「Skill 只写判断，规则交给命令」：八处手工步骤改由 CLI 执行或核对，结果可由退出码和文件内容验证，不再随 Skill 文字漂移 |

---

## 2. 背景与目标（WHY）

### 2.1 需求背景：用户痛点 / 业务机会

交付工作流里有一批步骤只写在 Skill 的文字里，由 Agent 手工执行。这些步骤规则固定、结果可以机器核对，但手工执行容易出错，也容易和真源漂移。

| # | 痛点 | 现状是怎样的 | 不做会有什么后果 |
|---|------|-------------|----------------|
| 1 | 部署段的 git 顺序 | 先 `futty_golang` 后 `workspace`；每个仓库提交、`git fetch` 并 merge 默认分支、推开发分支、`git push origin <开发分支>:<默认分支>` 快进合入，冲突即停。全靠 Agent 照 `delivery-workflow` §3.2 第 10 条执行 | 顺序颠倒会让 workspace 记录未合入的子模块指针；冲突时继续推送会把冲突带进默认分支 |
| 2 | 评审文件 | 需求评审、技术评审人工通过后，`requirement-review.json`、`tech-review.json` 里的 sha256 要 Agent 手算后写入。CLI 只校验，不帮写 | 手算错一位，人已通过的评审被判为「文档已改」，需要人再确认一次 |
| 3 | `workflow-context.md` | 「进展」表和「上下文文件」列表由 Agent 按 `next` 的结果手工重写 | 表和 CLI 结果不一致，新会话按错的阶段续跑 |
| 4 | 开 RD | 分类内编号分配、建目录、编号冲突检测靠 Agent 按 `rd-docs` §1、§2 执行 | 跳号、撞号、覆盖已有目录 |
| 5 | 阶段对照表 | `workflow-stage-map` Skill 的对照表从 `delivery-workflow` 和 CLI 摘录 | 两边一改就过时，表里出现已删除的 Skill 或文档路径 |
| 6 | 知识库查找与落盘检查 | 「逐级向上找最近的 `base/`」靠 Agent 理解。CLI 的落盘路径检查 `layoutIssue` 用写死的 `LAYOUT_PREFIXES`，不读知识库 | 目录规范一改，CLI 判定就和规范对不上 |
| 7 | 代码评审证据 | 看 `cr-report.md` 里有没有「阻塞」意见来决定是否写 `cr.json`，靠 Agent 手写；比较基点和 diff 范围也靠 Agent 手算 | 有阻塞意见仍写了 approved，或评审漏看部分提交 |
| 8 | 本地部署 | `local-deployer` Skill 共 372 行，大半是脚本失败后的手工环境检查和兜底步骤 | 每次排查都要 Agent 逐条手敲命令，结果没有统一的通过与否 |

### 2.2 业务目标

| 维度 | 目标 | 衡量方式 |
|------|------|---------|
| 手工步骤下沉 | §2.1 的八处手工步骤，每一处都有一条 CLI 命令或脚本子命令执行或核对 | 对照 §4.2 功能列表逐项验收 |
| 门禁不回退 | 已有 RD 的 `status` 评估结果和改动前逐项一致 | §7.3 R-1 快照比对 |
| 真源唯一 | 阶段对照表、落盘允许目录各只有一份真源（`workflow/` 的数据、知识库路径表），Skill 里不再复制 | `self-test` 校验；Skill 文本里不再出现对照表全文和写死的目录前缀 |
| 自测覆盖 | `self-test` 覆盖全部新命令 | `self-test` 输出里每条新命令都有 PASS 用例，退出码 0 |

### 2.3 范围边界（Scope）

| 范围内（IN SCOPE） | 范围外（OUT OF SCOPE） |
|------------------|-----------------------------------|
| ✅ Delivery CLI（`workflow/src/`）新增部署、评审写入、`workflow-context.md` 生成、开 RD 四类命令 | ❌ 改十段门禁对已有 RD 的通过条件；已有 RD 的评估结果必须不变 |
| ✅ 阶段对照表数据化：数据放在 `workflow/`，CLI 输出，`self-test` 校验路径存在，`workflow-stage-map` 精简为调用命令 | ❌ Agent 代替人判断评审通过；评审写入命令只在人明确通过后执行 |
| ✅ 知识库查找命令；落盘检查改读知识库目录规范里新增的机器可读路径表，去掉 `LAYOUT_PREFIXES` | ❌ 公网生产发布；部署命令只做到合入默认分支 |
| ✅ 代码评审：CLI 输出比较基点和 diff 范围；解析 `cr-report.md` 后决定写或拒绝写 `cr.json` | ❌ 改密钥、`.env` 和 `data/` 里的运行时数据 |
| ✅ `futty_golang/scripts/start_all.sh` 增加环境自检子命令；`local-deployer` 精简为命令速查和排查表 | ❌ 改 `poteto-mode`、`principle-*`、`ask-matt` 这类判断型 Skill |
| ✅ `delivery-workflow`、`workflow-stage-map`、`knowledge-aware`、`project-layout`、`project-code-review`、`local-deployer` 改为调用新命令；`self-test` 覆盖全部新命令 | ❌ 新增前端页面；`/ai-coding` 工作台不在本次修改范围 |
| ✅ `doc/knowledge/main/spec-directory-structure.md` 与各端 `doc/knowledge/domain/<端>/base/spec-directory.md` 增加机器可读的路径表 | ❌ `spec-directory-sql.md`、`base/spec-directory-scripts.md` 等未在澄清里列出的知识库文件 |

### 2.4 现状与复用

#### 2.4.1 领域范围

本需求属于**工作流与 Skill、知识库自身**，外加一个跨端脚本，不属于 back_end / front_end 的任何业务子域。

| 涉及部分 | 路径 | 领域归属 |
|----------|------|----------|
| Delivery CLI | `workflow/src/` | [main/manifest-domain.md](../../../knowledge/main/manifest-domain.md) 的四个一级领域（back_end、front_end、minigame、ios_app）下都没有对应子域。按 [base/manifest-codebase.md](../../../knowledge/base/manifest-codebase.md) §3，`workflow/` 是 workspace 根的「门禁 CLI」 |
| Skill | `agents/skills/` 下六个 Skill | 同上，没有对应子域；`base/manifest-codebase.md` §3 记为「Skill」 |
| 知识库目录规范 | `doc/knowledge/main/spec-directory-structure.md`、`doc/knowledge/domain/<端>/base/spec-directory.md` | 知识库自身（`main` 与各端 `base/`），不是业务子域 |
| 本地启动脚本 | `futty_golang/scripts/start_all.sh` | 跨端脚本，`base/manifest-codebase.md` §3「SQL / Scripts」 |

**该子域尚无知识库目录**：manifest-domain 里没有「工作流 / Skill」子域。本节按项目级清单 `base/manifest-codebase.md`、`main/manifest-concepts.md` §4（交付工作流术语）和实际代码描述现状。

相邻子域（不改，只做兼容）：`domain/back_end/snow_world/ai-workbench/`。它的 [manifest-codebase.md](../../../knowledge/domain/back_end/snow_world/ai-workbench/base/manifest-codebase.md) 写明「仓库级 Agent 交付门禁见 spec-ai-delivery.md，本领域只描述工作台产品能力」，但它的 delivery 服务（`futty_golang/back_end/projects/ai-workbench/service/delivery/delivery.go`）会调用 CLI 的 `status` 并解析输出，见 §2.4.4 第 6 条。

#### 2.4.2 当前现状

**Delivery CLI 现有命令**（出自 `workflow/src/cli.ts` 的 `usage()`）：

| 命令 | 现在做什么 |
|------|-----------|
| `status <需求目录>` | 评估十段门禁并执行 `workflow.env` 里的命令；stdout 输出 JSON，stderr 输出每段一行的可读文本和「下一动作:」；不累计重试次数 |
| `next <需求目录>` | 同 `status`，另外累计重试次数（`.gate-attempts.json`）、检查工作树环境（不就绪退出码 3） |
| `worktree-init <名> [--from <分支>]` | 判断是否需要独立工作树，需要时为 workspace 和 `futty_golang` 建同名分支的工作树 |
| `worktree-clean <名> [--force]` | 检查已推送并合入默认分支后删除工作树和本地分支 |
| `reset-retry <需求目录>` | 删除 `.gate-attempts.json` |
| `self-test` | 在临时目录造样例需求，逐条断言门禁行为 |
| `print-stages` | 输出 `{"workflow": [十段名称]}` |

**现有检查**（出自 `workflow/src/evaluate.ts`）：

- 评审文件：`humanReviewGap` 读 `requirement-review.json` / `tech-review.json`，要求 `status=approved`、`reviewer` 非空且不是「待定」、`comments` 是空数组、`sha256` 等于当前文档的 `docSha256`（对文件原始字节算 sha256）。CLI 只校验，不写。
- 落盘检查：`layoutIssue` 用写死的 `LAYOUT_PREFIXES`（`front_end/`、`ios_app/`、`back_end/`、`scripts/`、`sql/`、`minigame/`、`agents/`、`workflow/`）判断 `code=` 路径；`doc/`、`data/` 不在其中。另有两条分包规则：禁止 `back_end/service/`，`dal/` 只能在 `repo/` 下。
- 代码评审：`checkCrReport` 要求 `cr-report.md` 有「代码实现的功能」「对现有系统的影响」「代码CR意见」三节且非空；`opinionBlockers` 数「代码CR意见」里的阻塞行；没有阻塞且写明「无阻塞性问题」才通过。`checkCr` 要求 `cr.json` 为 `{"status":"approved","skill":"code-review","blocking":[]}`，多组时另查 `cr-<组名>.json`。
- 部署：`deployGap` 对每条 `deploy=<仓库路径> <开发分支>` 做 `git fetch`，检查远端有开发分支、本地没有未推送提交、远端默认分支已包含它。只检查，不执行 git 步骤。

**Skill 里现在手工做的步骤**：

| Skill | 手工步骤 |
|-------|----------|
| `delivery-workflow` | §3.2 第 10 条部署的 git 顺序；§3.2 第 3、5 条手算 sha256 写评审文件；§3.0 手工重写 `workflow-context.md`；§3.2 第 1 条 + `references/rd-docs.md` §1、§2 手工分配编号、建目录 |
| `workflow-stage-map` | §4～§7 四张表是从 `delivery-workflow` 和 `cli.ts` 摘录的文字，靠 §2 人工核对 |
| `knowledge-aware` | §2、§3.1 用文字描述「从当前子域 `base/` 逐级向上找最近的那份」 |
| `project-layout` | §3.2 第 2 条用文字描述逐级向上查找分包规范 |
| `project-code-review` | §3.1 手算固定点和 diff；§0 / §4 手工判断无阻塞后写 `cr.json` |
| `local-deployer` | §3、§7、§9 是 `go version`、`node -v`、`lsof`、`ls -la conf`、`bash -n` 等手工环境检查和兜底步骤，共 372 行 |

**`start_all.sh` 现有子命令**：`start`、`start-be`、`start-fe`、`start-ch`、`stop`、`stop-be`、`stop-fe`、`stop-ch`、`restart`、`status`、`health`、`rebuild`、`logs`、`-h|--help|help`。没有环境自检子命令。

**模板**：`doc/template/` 有 `requirement-template.md`、`rd-template.md`、`test-cases-template.md`，没有 `clarification.md` 模板；`workflow-context.md` 模板写在 `delivery-workflow` §3.0；本 RD 索引格式写在 `rd-docs` §2。

#### 2.4.3 复用

已有能力能满足的部分直接复用，不另立功能编号：

| 复用项 | 出处 | 用在哪 |
|--------|------|--------|
| `docSha256`（文件原始字节 sha256） | `workflow/src/evaluate.ts` | 评审写入命令算 sha256，与 `humanReviewGap` 校验用同一算法 |
| `evaluate()`（不累计重试的 `status` 评估） | `workflow/src/evaluate.ts` | `workflow-context.md` 生成命令取十段状态和 `next_action` |
| `checkCrReport` / `opinionBlockers` 的阻塞判定 | `workflow/src/evaluate.ts` | `cr.json` 写入命令判断有无阻塞，判定口径与门禁一致 |
| `deployGap` | `workflow/src/evaluate.ts` | 部署命令执行完后自检，与部署段门禁同一判定 |
| `parseEnv` 的 `deploy=`、`code=`、`groups=` 解析 | `workflow/src/evaluate.ts` | 部署命令读仓库和开发分支；比较基点命令读仓库 |
| worktree 的 git 封装（`run` / `tryRun`、`baseRef`、`submodulePaths`、`branchFor`、`isLinkedWorktree`） | `workflow/src/worktree.ts` | 部署命令、比较基点命令找默认分支、子模块、开发分支；工作树内同样可用 |
| `resolveRdDir`、`findRepoRoot`、`resolveRepoPath` | `workflow/src/evaluate.ts` | 所有新命令解析需求目录和 `futty_golang/` 前缀路径 |
| `WORKFLOW` 十段名称 | `workflow/src/types.ts` | 阶段对照表数据的阶段列 |
| `self-test` 的临时目录和 git 夹具（`gitFixture`、`worktreeFixture`） | `workflow/src/self_test.ts` | 新命令的自测用例 |
| `start_all.sh` 已有的 `status`、`health` 子命令和端口常量 | `futty_golang/scripts/start_all.sh` | 环境自检子命令复用端口清单；不重复做健康检查 |
| `delivery-workflow` §3.0 的 `workflow-context.md` 模板、`rd-docs` §2 的索引格式 | Skill 文本 | 开 RD 命令和上下文生成命令的输出格式 |

#### 2.4.4 冲突与兼容

| # | 冲突点 | 受影响的现有功能 | 兼容方案 |
|---|--------|------------------|----------|
| 1 | 评审写入命令写的 JSON 要被现有 `humanReviewGap` 校验 | 已有 RD 的 `requirement-review.json`、`tech-review.json` | 字段和格式不变：`status`、`reviewer`、`comments`、`sha256`；sha256 用同一个 `docSha256`。已有评审文件不重写，仍按原规则校验 |
| 2 | `cr.json` 写入命令与现有 `checkCr` | 已有 RD 的 `cr.json`、`cr-<组名>.json` | 写出的内容固定为 `{"status":"approved","skill":"code-review","blocking":[]}`；阻塞判定复用 `checkCrReport`，保证「命令写入成功」与「门禁代码评审通过」一致。已有 `cr.json` 不重写；`cr_skip=1` 存量行为不变。多组评审的 `cr-<组名>.json` 沿用现有格式 |
| 3 | 落盘检查从 `LAYOUT_PREFIXES` 改为读知识库路径表 | 所有已有 RD 的 `code=` 判定 | 路径表初版必须复现现有集合：`futty_golang` 下 `front_end/`、`ios_app/`、`back_end/`、`scripts/`、`sql/`、`minigame/`，workspace 下 `agents/`、`workflow/`；`doc/`、`data/` 仍不是 `code=` 的合法落点。两条分包规则不变。各端 `spec-directory.md` 的路径表若比顶层更细，必须覆盖已有 RD 用到的全部子目录。用 §7.3 R-1 的改动前后 `status` 快照逐个比对，一条不同就不合入 |
| 4 | `workflow-context.md` 改为自动生成 | 人写的「本轮」段落，以及头部「工作树」「开发分支」 | 只重写「进展」表、「上下文文件」表和头部「更新时间」「最近命令」「下一步」「需要人工」；「本轮」段和「工作树」「开发分支」原样保留。文件不存在时按 `delivery-workflow` §3.0 模板新建，「本轮」留空 |
| 5 | 开 RD 命令与「总索引登记要人确认」 | `rd-docs` §2 第 3 条 | 命令不写 `doc/rd/rd-index.md` 和 `<分类>-index.md`，只在输出里给出要追加的行（同步清单），人确认后再登记 |
| 6 | `status` / `next` / `print-stages` 的输出被外部解析 | ai-workbench 的 delivery 服务跑 `status` 并解析 stderr 的「下一动作:」和以阶段名开头的行；`delivery-workflow` 和子 Agent 读 JSON 的 `next_action`、`stages`、`cause_stage` | `status`、`next` 的 JSON 字段和 stderr 行格式不变，只允许新增字段。`print-stages` 不带参数时输出不变，对照表通过新参数输出 |
| 7 | AGENTS.md「用户没有明确要求同步时，不改 `doc/knowledge/`」 | 知识库目录规范 | 澄清已把 `spec-directory-structure.md` 和各端 `spec-directory.md` 列为修改项目，视为用户明确要求。改动只限于给这几份文件增加机器可读路径表，不改现有条文的含义；其他知识库文件不动 |
| 8 | 部署命令与现有部署段检查 | `deploy=` 行、`deployGap`、`worktree-clean` | `deploy=` 格式不变；命令执行成功后 `deployGap` 必须通过。工作树里不 checkout 默认分支，用 `git push origin <开发分支>:<默认分支>` 合入，与 §3.2 第 10 条一致 |
| 9 | `local-deployer` 精简 | `workflow.env` 里已有的 `deploy_local=` 命令 | `start_all.sh` 现有子命令的名称、参数和行为不变；只新增自检子命令。Skill 精简后仍保留命令速查，已有 `deploy_local=` 不用改 |
| 10 | Skill 改为调用新命令 | 十段门禁的通过条件 | Skill 只把手工步骤换成命令调用，不改任何一段的通过条件。需求评审、技术评审仍须人明确通过 |

#### 2.4.5 新增能力

| 新增能力 | 所属位置 | 对应功能 |
|----------|----------|----------|
| 部署命令 | `workflow/`（无业务子域） | F01 |
| 评审写入命令 | `workflow/` | F02 |
| `workflow-context.md` 生成命令 | `workflow/` | F03 |
| 开 RD 命令 | `workflow/` | F04 |
| 阶段对照表数据与输出 | `workflow/`；`agents/skills/workflow-stage-map/` | F05 |
| 知识库查找命令 | `workflow/` | F06 |
| 机器可读路径表与读表的落盘检查 | `doc/knowledge/main/`、`doc/knowledge/domain/<端>/base/`；`workflow/` | F07 |
| 代码评审比较基点与 diff 范围 | `workflow/` | F08 |
| `cr.json` 写入命令 | `workflow/` | F09 |
| 本地部署环境自检子命令 | `futty_golang/scripts/start_all.sh`（`base/manifest-codebase.md` 的 Scripts） | F10 |
| `local-deployer` 精简 | `agents/skills/local-deployer/` | F11 |
| 相关 Skill 改为调用新命令 | `agents/skills/` 下 `delivery-workflow`、`knowledge-aware`、`project-layout`、`project-code-review` | F12 |
| `self-test` 覆盖新命令 | `workflow/src/self_test.ts` | F13 |

---

## 3. 用户 & 场景（WHO & WHEN & WHERE）

### 3.1 目标用户画像

| 角色 | 典型画像 | 核心诉求 |
|------|---------|---------|
| **P1：主 Agent** | 在一个会话里调度十段工作流，跑 CLI、维护 `workflow-context.md`、新建子 Agent | 「每一步该跑什么命令是确定的，结果看退出码，不用自己照文字拼 git 和 sha256」 |
| **P2：子 Agent** | 只拿本段上下文，写文档、代码、评审报告 | 「查知识库、找 diff 范围、判断能不能写 `cr.json`，都有命令给答案」 |
| **P3：人（glstr）** | 做需求评审、技术评审，偶尔手动续跑 | 「我说通过之后评审文件一次写对；交付过程出错时 CLI 直接停下告诉我原因」 |

### 3.2 使用场景

#### 场景 1：开一个新需求

- 触发：人提出新需求，说明分类和短名。
- 期望：主 Agent 跑开 RD 命令，CLI 分配编号、建目录和三份骨架文件，并给出索引同步清单；编号冲突时直接停。

#### 场景 2：人说「需求文档通过」

- 触发：人看完 `requirement.md`，明确说通过。
- 期望：主 Agent 跑评审写入命令并带上评审人，CLI 按当前文档写 `requirement-review.json`；随后 `status` 显示需求评审通过。

#### 场景 3：写代码前找规范、写完后核对落点

- 触发：代码段子 Agent 要在某个子域加文件。
- 期望：知识库查找命令列出对这个路径生效的 index、spec、manifest；`code=` 写完后，`status` 按知识库路径表判定落点。

#### 场景 4：代码评审

- 触发：代码段通过，进入代码评审。
- 期望：CLI 给出每个仓库的比较基点和 diff 范围；评审子 Agent 写完 `cr-report.md` 后跑写入命令，无阻塞就写 `cr.json`，有阻塞就拒绝并列出阻塞项。

#### 场景 5：自动化测试前本地服务起不来

- 触发：`deploy_local=` 失败。
- 期望：跑 `start_all.sh` 的环境自检子命令，一次看到 Go / Node 版本、端口、配置文件、脚本权限哪一项不满足。

#### 场景 6：部署段

- 触发：前九段都通过。
- 期望：主 Agent 跑部署命令，CLI 先 `futty_golang` 后 `workspace` 完成提交、合并默认分支、推送、快进合入；任一步冲突立即停下，退出码非 0，默认分支不动。

### 3.3 用户动线

用户是主 Agent（及做评审的人）。每一段结束后都跑一次上下文生成命令刷新 `workflow-context.md`。

```mermaid
flowchart TD
  A[人提出需求] --> B[主 Agent 跑开 RD 命令]
  B -->|编号冲突| B1[停下问人]
  B --> C[需求澄清子 Agent 写 clarification.md]
  C --> D[需求文档子 Agent 写 requirement.md]
  D --> E{人评审需求文档}
  E -->|有意见| D
  E -->|明确通过| F[主 Agent 跑评审写入命令 写 requirement-review.json]
  F --> G[技术文档 / 技术评审 / 执行方案]
  G --> H[代码子 Agent 用知识库查找命令定落点]
  H --> I[status 按知识库路径表做落盘检查]
  I --> J[CLI 输出比较基点和 diff 范围]
  J --> K[评审子 Agent 写 cr-report.md]
  K --> L{cr.json 写入命令}
  L -->|有阻塞项 拒绝写入| H
  L -->|无阻塞 写入 cr.json| M[start_all.sh 环境自检 后跑 deploy_local 与测试]
  M --> N[主 Agent 跑部署命令 先 futty_golang 后 workspace]
  N -->|合并冲突 停下| H
  N -->|合入默认分支| O[开启了工作树则 worktree-clean 清理]
  F -.每段结束.-> P[上下文生成命令刷新 workflow-context.md]
  N -.-> P
```

---

## 4. 用户故事 & 验收标准（WHAT & DONE）

### 4.1 用户故事（User Story）

本 RD 只有一档，全部是 P1，必须一起交付。

| 编号 | 用户故事（As a … I want … so that …） | 对应功能 F |
|-----|--------------------------------------|-----------|
| US-01 | 作为 **主 Agent**，我希望 **一条命令按规定顺序完成两个仓库的提交、合并、推送和快进合入，冲突即停**，以便 **部署段不再靠照文字执行** | F01 |
| US-02 | 作为 **人**，我希望 **我说通过后，评审文件由命令按当前文档一次写对**，以便 **不用因 sha256 手算错误再确认一次** | F02 |
| US-03 | 作为 **主 Agent**，我希望 **`workflow-context.md` 的进展和上下文文件由命令生成，且保留我写的「本轮」**，以便 **续跑入口始终和 CLI 一致** | F03 |
| US-04 | 作为 **主 Agent**，我希望 **开 RD 时编号、目录名、骨架文件由命令生成，冲突即停**，以便 **不跳号、不撞号、不覆盖** | F04 |
| US-05 | 作为 **主 Agent / 人**，我希望 **阶段对照表由 CLI 输出并由自测校验路径**，以便 **表不再过时** | F05 |
| US-06 | 作为 **子 Agent**，我希望 **给一个代码路径就能列出生效的 index、spec、manifest**，以便 **不用自己理解「逐级向上找」** | F06 |
| US-07 | 作为 **人**，我希望 **落盘检查直接读知识库目录规范里的路径表**，以便 **改规范就等于改检查** | F07 |
| US-08 | 作为 **评审子 Agent**，我希望 **CLI 给出比较基点和 diff 范围，并替我判断能否写 `cr.json`**，以便 **不漏看提交、不在有阻塞时误写 approved** | F08 / F09 |
| US-09 | 作为 **主 Agent**，我希望 **一条脚本子命令完成本地部署的环境自检**，以便 **起不来时立刻知道缺什么** | F10 / F11 |
| US-10 | 作为 **主 Agent / 子 Agent**，我希望 **相关 Skill 直接告诉我调用哪条命令**，以便 **Skill 和 CLI 不再各说各的** | F12 |
| US-11 | 作为 **改 `workflow/` 的人**，我希望 **`self-test` 覆盖全部新命令**，以便 **改坏了能被自测拦住** | F13 |

### 4.2 功能列表（Feature List）

> 一个 F 编号 = 一个独立可验收的功能单元。命令名为暂定名，技术文档可调整，验收按行为核对。命令前缀均为 `npx --yes tsx workflow/src/cli.ts`。

| F 编号 | 功能名称 | 优先级 | 对应用户故事 | 一句话说明 |
|--------|---------|--------|------------|-----------|
| F01 | 部署命令（暂定 `deploy <需求目录>`） | P1 | US-01 | 读 `workflow.env` 的 `deploy=`，固定先 `futty_golang` 后 `workspace`：提交、`git fetch` 并 merge 默认分支、推开发分支、`git push origin <开发分支>:<默认分支>` 快进合入；任一步冲突或失败即停，不碰默认分支；只到合入默认分支 |
| F02 | 评审写入命令（暂定 `review-approve <需求目录> requirement\|tech --reviewer <人名>`） | P1 | US-02 | 按当前 `requirement.md` 或 `tech-design.md` 的 sha256 写 `requirement-review.json` 或 `tech-review.json`，`status=approved`、`comments=[]`、带 `reviewer`；缺评审人或评审人为「待定」、文档不存在时拒绝 |
| F03 | `workflow-context.md` 生成命令（暂定 `context <需求目录>`） | P1 | US-03 | 用不累计重试的评估结果和目录里已有的文件，重写「进展」表、「上下文文件」表和头部状态字段；「本轮」段和「工作树」「开发分支」原样保留 |
| F04 | 开 RD 命令（暂定 `rd-new <分类> <短名> --title <中文名>`） | P1 | US-04 | 校验分类白名单和目录名，按分类内最大编号加一分配 3 位编号；目标目录已存在或指定编号被占用即停；建 `clarification.md` 骨架、本 RD 索引和 `workflow-context.md`，输出总索引同步清单 |
| F05 | 阶段对照表数据化 | P1 | US-05 | 在 `workflow/` 放一份阶段对照表数据，`print-stages` 加参数输出；`self-test` 校验表里每个 Skill 和知识库路径都存在；`workflow-stage-map` 精简为调用这条命令 |
| F06 | 知识库查找命令（暂定 `kb-lookup <代码路径\|子域>`） | P1 | US-06 | 列出对给定路径或子域生效的 index、spec、manifest；逐级向上找最近的 `base/`；分包、代码规范、函数流程可被下级覆盖，目录、接口、数据规范不可覆盖 |
| F07 | 机器可读路径表与读表的落盘检查 | P1 | US-07 | 在 `spec-directory-structure.md` 和各端 `domain/<端>/base/spec-directory.md` 增加机器可读路径表；`layoutIssue` 改读这些表，删除写死的 `LAYOUT_PREFIXES`；已有 RD 的判定结果不变 |
| F08 | 代码评审比较基点与 diff 范围（暂定 `cr-range <需求目录>`） | P1 | US-08 | 对每个改动仓库输出开发分支相对默认分支的比较基点（merge-base）和 diff 范围 |
| F09 | `cr.json` 写入命令（暂定 `cr-approve <需求目录>`） | P1 | US-08 | 解析 `cr-report.md` 的「代码CR意见」一节：无阻塞项时写 `cr.json`；有阻塞项、缺节或未写明「无阻塞性问题」时拒绝写并列出原因 |
| F10 | 本地部署环境自检子命令（暂定 `start_all.sh doctor`） | P1 | US-09 | 检查 Go 和 Node 版本、端口（被本项目服务以外的进程占用即不通过）、配置文件、脚本权限，逐项输出结果，任一项不满足退出码非 0；不启动、不停止服务 |
| F11 | `local-deployer` 精简 | P1 | US-09 | Skill 精简为命令速查和排查表，手工环境检查改为调用 F10 |
| F12 | 相关 Skill 改为调用新命令 | P1 | US-10 | `delivery-workflow`、`knowledge-aware`、`project-layout`、`project-code-review` 里对应的手工步骤改为调用 F01～F09 的命令，不改任何门禁通过条件 |
| F13 | `self-test` 覆盖新命令 | P1 | US-11 | `self-test` 为 F01～F09 的每条新命令至少各有一条正向和一条反向用例，全部 PASS 且退出码 0 |

---

## 5. 功能详细说明（交互 & 规则）

### 5.1 F01 部署命令

```
deploy <需求目录>
  ↓ 读 workflow.env 的 deploy= 行；没有 deploy= → 退出码非 0，提示先写 deploy=
  ↓ 排序：futty_golang 在前，workspace（.）在后，与 deploy= 行的书写顺序无关
  ↓ 每个仓库依次：
     1. 开发分支是默认分支 → 停
     2. 提交开发分支上的改动（workspace 一并提交子模块新指针）
     3. git fetch origin && git merge origin/<默认分支>   ← 冲突即停
     4. git push -u origin <开发分支>
     5. git push origin <开发分支>:<默认分支>              ← 非快进即停
     6. 用 deployGap 自检
  ↓ 全部通过 → 退出码 0，输出每个仓库的开发分支、默认分支和合入后的提交
```

| 规则 | 说明 |
|------|------|
| 默认分支 | 按远端 `origin/HEAD` 识别；`futty_golang` 是 `master`，`workspace` 是 `main` |
| 冲突即停 | merge 冲突、推送被拒、非快进：立即停止，退出码非 0，输出出错的仓库、步骤和冲突文件；后面的仓库不再执行；远端默认分支保持原样 |
| 工作树 | 在工作树里执行时不 checkout 默认分支 |
| 提交说明 | 由调用方给出，参数形式在技术文档定 |
| 不做 | 公网生产发布、`git push --force`、改远端默认分支以外的分支 |

### 5.2 F02 评审写入命令

| 规则 | 说明 |
|------|------|
| 前提 | 只在人明确说通过后由主 Agent 执行；命令本身不判断人是否通过，只要求显式传入评审人 |
| 写入内容 | `{"status":"approved","reviewer":"<人名>","comments":[],"sha256":"<当前文档 sha256>"}` |
| 拒绝 | 未传评审人、评审人为空或「待定」、对应文档不存在：退出码非 0，不写文件 |
| 覆盖 | 已有评审文件时直接按当前文档重写（文档改过后的重新确认） |

### 5.3 F03 `workflow-context.md` 生成

| 部分 | 来源 | 行为 |
|------|------|------|
| 头部「更新时间」「最近命令」「下一步」「需要人工」 | 当前时间；本命令；评估结果的 `next_action`；需求评审或技术评审待人确认、或 `needs_human` | 重写 |
| 头部「需求目录」 | 需求目录路径 | 重写 |
| 头部「工作树」「开发分支」 | 人或主 Agent 写入 | 原样保留；文件新建时按 §3.0 模板的默认值 |
| 「进展」表 | 十段的 `state` 和 `reason` | 重写 |
| 「上下文文件」表 | 需求目录里实际存在的文件，按 §3.0 模板的用途顺序 | 重写；不存在的文件不列 |
| 「本轮」 | 人或主 Agent 写入 | 原样保留 |

命令不累计重试次数，执行前后 `.gate-attempts.json` 不变。

### 5.4 F04 开 RD 命令

| 规则 | 说明 |
|------|------|
| 分类白名单 | `baby-journal`、`drama_walker`、`drama_operations`、`drama_maker`、`drama_seller`、`ai-workbench`、`data-display`、`frontier-intel`、`wechat-minigame`；不在其中即停 |
| 短名 | 只用小写字母、数字和连字符；不合法即停 |
| 编号 | 只扫 `doc/rd/<分类>/RD*`，用 `^RD(\d{3})-` 取本分类最大编号加一，3 位补零；本分类没有 RD 就是 `001`；不跳号、不复用 |
| 冲突 | 目标目录已存在，或调用方指定的编号已被占用：停，退出码非 0，不覆盖、不新建任何文件 |
| 产出 | `clarification.md` 骨架（提出人、修改背景、修改的项目、修改的具体内容、边界五节留空，`## 技术评审` / `关闭`，`## 工作树` / `关闭`）；`rd-RD<NNN>-<短名>-index.md`（按 `rd-docs` §2 第 1 条格式）；`workflow-context.md`（十段「未开始」） |
| 分类索引 | 分类目录缺 `<分类>-index.md` 时，按其他分类格式补建 |
| 不做 | 不写 `doc/rd/rd-index.md` 和已有的 `<分类>-index.md`；输出要追加的行，等人确认 |

骨架里五件事留空，所以刚建完时 `status` 的需求澄清段是「未通过」，这是预期结果。

### 5.5 F06 知识库查找规则

| 规范类别 | 查找方式 |
|----------|----------|
| index | 从知识库根 `index-knowledge.md` 到目标子域每一级目录的索引，全部列出 |
| 分包、代码规范、函数流程（可覆盖） | 从目标子域的 `base/` 逐级向上，用离目标最近的那一份；都没有再用项目级 `base/` |
| 目录、接口、数据规范（不可覆盖） | 固定用 `main/spec-directory-structure.md`、对应端 `domain/<端>/base/spec-directory.md`、`domain/back_end/base/` 下的接口和数据规范，不被下级覆盖 |
| manifest | 目标子域 `base/` 以及各级上级 `base/` 里的清单全部列出 |

输入为代码路径时，先按 `main/manifest-domain.md` 的代码路径映射到子域；映射不到时退出码非 0 并说明原因，不猜。

### 5.6 F09 `cr.json` 写入

阻塞判定与门禁 `checkCrReport` 完全一致：

| `cr-report.md` 状态 | 命令行为 |
|---------------------|----------|
| 文件不存在，或缺「代码实现的功能」「对现有系统的影响」「代码CR意见」任一节，或某节为空 | 拒绝写，退出码非 0，输出缺哪一节 |
| 「代码CR意见」里有阻塞行 | 拒绝写，退出码非 0，逐条输出阻塞项原文 |
| 无阻塞行，但没写明「无阻塞性问题」 | 拒绝写，退出码非 0 |
| 无阻塞行且写明「无阻塞性问题」 | 写 `cr.json` 为 `{"status":"approved","skill":"code-review","blocking":[]}`，退出码 0 |

---

## 6. 非功能需求（NFR）

| 类型 | 验收标准 |
|------|---------|
| **兼容** | 已有 RD 的 `status` 结果与改动前逐项一致（§7.3 R-1）；`status`、`next` 的 JSON 字段与 stderr 行格式只增不改；`print-stages` 无参数输出不变 |
| **可机器核对** | 每条新命令：成功退出码 0；拒绝或失败退出码非 0；stdout 输出 JSON，便于 Agent 解析 |
| **安全** | 部署命令不使用 `--force`；评审写入命令不自行判断通过；所有命令不读写密钥、`.env` 和 `data/` 运行时数据 |
| **幂等** | F02、F03、F09 重复执行结果一致；F04 第二次执行同一编号必须拒绝 |
| **环境** | 在主工作区和独立工作树里行为一致 |

---

## 7. 验收标准（AC — Acceptance Criteria）

> 全部可由命令输出、退出码、文件内容核对。命令名按技术文档最终命名替换。

### 7.1 功能验收清单

| AC 编号 | 验收项 | 操作步骤 / 输入 | 预期结果 | 通过标记 |
|--------|-------|---------------|---------|---------|
| AC-F01-01 | F01 部署顺序与成功路径 | 在 `self-test` 的 git 夹具里造 `futty_golang` 与 `workspace` 两个仓库，`deploy=` 先写 `.` 后写 `futty_golang`，跑部署命令 | 退出码 0；输出里 `futty_golang` 先于 `workspace` 完成；两个远端默认分支都包含各自开发分支；随后 `status` 的部署段为「通过」 | ☐ |
| AC-F01-02 | F01 冲突即停 | 夹具里让远端默认分支与开发分支改同一行，跑部署命令 | 退出码非 0；输出点名冲突的仓库、步骤和文件；远端默认分支提交号与执行前相同；后一个仓库未执行 | ☐ |
| AC-F01-03 | F01 拒绝默认分支 | `deploy=` 的开发分支写 `main` | 退出码非 0，提示开发分支不能是默认分支，无任何推送 | ☐ |
| AC-F02-01 | F02 写入后需求评审通过 | 对一个需求文档段已通过的样例目录跑评审写入命令，评审人 `glstr` | 退出码 0；`requirement-review.json` 内容为 `status=approved`、`reviewer=glstr`、`comments=[]`、`sha256` 等于 `shasum -a 256 requirement.md`；`status` 的需求评审段为「通过」 | ☐ |
| AC-F02-02 | F02 文档改动后失效 | 接上条，改 `requirement.md` 一个字后跑 `status` | 需求评审段「未通过」，原因含「须重新人工确认」 | ☐ |
| AC-F02-03 | F02 拒绝无评审人 | 不传评审人，或传「待定」 | 退出码非 0；评审文件不存在或内容未变 | ☐ |
| AC-F03-01 | F03 生成进展与上下文文件 | 对一个停在需求评审的样例目录跑生成命令 | 「进展」表十行与 `status` 的十段 `state` 一一对应；「下一步」等于 `next_action`；「上下文文件」只列目录里存在的文件 | ☐ |
| AC-F03-02 | F03 保留「本轮」 | 在「本轮」写一段自定义文字、「开发分支」写 `feat-x`，再跑生成命令 | 这段文字和 `feat-x` 原样保留，逐字节相同 | ☐ |
| AC-F03-03 | F03 不累计重试 | 记录 `.gate-attempts.json` 后跑生成命令 | `.gate-attempts.json` 执行前后内容相同（或都不存在） | ☐ |
| AC-F04-01 | F04 分配编号并建骨架 | 临时 `doc/rd/ai-workbench/` 下已有 `RD001-a`、`RD003-b`，跑开 RD 命令，短名 `demo` | 退出码 0；新建 `RD004-demo/`，含 `clarification.md`（五节、技术评审关闭、工作树关闭）、`rd-RD004-demo-index.md`、`workflow-context.md`；输出含索引同步清单；`rd-index.md` 未被改动 | ☐ |
| AC-F04-02 | F04 冲突与非法输入即停 | 分别：指定已占用的编号；分类写 `foo`；短名写 `Demo_X` | 三种情况退出码均非 0；没有新建或改动任何文件 | ☐ |
| AC-F05-01 | F05 输出对照表 | 跑 `print-stages` 加对照表参数 | 输出覆盖十段以及「开工」「十段通过后」「任意阶段」，每行有 CLI 命令、Skill、知识库文档 | ☐ |
| AC-F05-02 | F05 无参数输出不变 | 跑 `print-stages` 不带参数 | 输出与改动前逐字节相同 | ☐ |
| AC-F05-03 | F05 自测校验路径 | 在对照表数据里写一个不存在的 Skill 名后跑 `self-test` | `self-test` 报出该 Skill 不存在，退出码非 0；恢复后 PASS | ☐ |
| AC-F05-04 | F05 Skill 精简 | 查看 `agents/skills/workflow-stage-map/SKILL.md` | 不再含阶段对照表全文，改为调用对照表输出命令 | ☐ |
| AC-F06-01 | F06 可覆盖规范取最近一份 | 查 `futty_golang/back_end/projects/drama_walker/` 下的一个路径 | 分包规范指向 `domain/back_end/drama/drama_walker/base/spec-code-packaging.md`，不是 `domain/back_end/base/` 那份 | ☐ |
| AC-F06-02 | F06 不可覆盖规范固定 | 同上路径 | 目录规范为 `main/spec-directory-structure.md` 和 `domain/back_end/base/spec-directory.md`；接口、数据规范为 `domain/back_end/base/` 下的文件 | ☐ |
| AC-F06-03 | F06 映射不到即报错 | 输入一个不在任何代码端下的路径 | 退出码非 0，说明映射不到子域 | ☐ |
| AC-F07-01 | F07 读表判定 | 在 `self-test` 夹具的知识库路径表里删掉 `minigame/`，`code=` 指向 `minigame/` 下的文件 | 代码段「未通过」，原因含「不在知识库允许的落盘目录」；恢复路径表后通过 | ☐ |
| AC-F07-02 | F07 删除写死前缀 | 在 `workflow/src/` 搜索 `LAYOUT_PREFIXES` | 无结果 | ☐ |
| AC-F07-03 | F07 知识库路径表存在 | 查看 `spec-directory-structure.md` 和各端 `spec-directory.md` | 每份有一张机器可读路径表；原有条文含义不变 | ☐ |
| AC-F08-01 | F08 输出比较基点 | 夹具里开发分支比默认分支多 2 个提交，跑比较基点命令 | 每个仓库输出 merge-base 提交号（等于 `git merge-base <默认分支> <开发分支>`）和 diff 范围；按该范围 `git log` 恰好 2 个提交 | ☐ |
| AC-F09-01 | F09 无阻塞写入 | `cr-report.md` 三节齐全，「代码CR意见」写「无阻塞性问题」 | 退出码 0；`cr.json` 为 `{"status":"approved","skill":"code-review","blocking":[]}`；`status` 的代码评审段通过 | ☐ |
| AC-F09-02 | F09 有阻塞拒绝 | 「代码CR意见」含一行「严重程度：阻塞」 | 退出码非 0；输出该阻塞行；`cr.json` 不存在或内容未变 | ☐ |
| AC-F09-03 | F09 缺节拒绝 | 删掉「对现有系统的影响」一节 | 退出码非 0，输出缺这一节 | ☐ |
| AC-F10-01 | F10 自检全通过 | 本机环境满足要求时跑 `bash futty_golang/scripts/start_all.sh doctor` | 逐项输出 Go 版本、Node 版本、端口、配置文件、脚本权限的结果，全部通过，退出码 0；运行前后 `start_all.sh status` 的服务状态不变 | ☐ |
| AC-F10-02 | F10 自检发现问题 | 先停掉本项目服务，再用其他进程占用 8882 端口（例如 `python3 -m http.server 8882`），或临时把 PATH 里的 `go` 去掉，再跑自检 | 对应项标为不通过并写出原因，退出码非 0 | ☐ |
| AC-F11-01 | F11 Skill 精简 | 查看 `agents/skills/local-deployer/SKILL.md` | 只有命令速查和排查表；手工环境检查命令块（`go version`、`node -v`、`lsof`、`bash -n` 等）改为调用 F10 | ☐ |
| AC-F12-01 | F12 Skill 调用新命令 | 查看 `delivery-workflow`、`knowledge-aware`、`project-layout`、`project-code-review` | 部署 git 步骤、评审 sha256 写入、上下文重写、开 RD 编号、逐级向上查找、diff 范围、`cr.json` 写入，各处都写成调用对应命令；十段通过条件的文字没有变化 | ☐ |
| AC-F13-01 | F13 自测覆盖 | 跑 `npx --yes tsx workflow/src/cli.ts self-test` | 退出码 0；F01～F09 每条命令至少一条正向、一条反向 PASS 用例 | ☐ |

### 7.2 冲突兼容验收

| AC 编号 | 验收项 | 操作步骤 / 输入 | 预期结果 | 通过标记 |
|--------|-------|---------------|---------|---------|
| AC-C-01 | 已有评审文件仍有效 | 改动后对已有 `requirement-review.json` 的 RD 跑 `status` | 需求评审段结果与改动前相同 | ☐ |
| AC-C-02 | ai-workbench 解析不受影响 | 改动后跑 `status`，按 delivery 服务的解析规则取「下一动作:」和各阶段行 | 能取到十段状态和下一动作，与 JSON 一致 | ☐ |
| AC-C-03 | `start_all.sh` 现有子命令不变 | 跑 `start_all.sh -h` | 原有子命令全部还在，只多出自检子命令 | ☐ |

### 7.3 全局回归要求

| # | 回归项 | 通过标准 |
|---|-------|---------|
| R-1 | 已有 RD 门禁结果不变 | 改动前对 `doc/rd/*/RD*/`（不含本 RD）逐个跑 `status`，记录每段 `state` 和 `reason`；改动后再跑一次，逐个比对完全一致 |
| R-2 | CLI 自测 | `npx --yes tsx workflow/src/cli.ts self-test` 退出码 0 |
| R-3 | 类型检查 | 在 `workflow/` 下 `npx tsc --noEmit -p tsconfig.json` 无报错 |
| R-4 | 原有命令 | `status`、`next`、`worktree-init`、`worktree-clean`、`reset-retry`、`print-stages`（无参数）行为与改动前一致，已有 `self-test` 用例全部 PASS |
| R-5 | 本地部署 | `bash futty_golang/scripts/start_all.sh status` 与 `health` 正常输出，已有 `deploy_local=` 命令不用改 |

---

## 8. 里程碑 & 排期（WHEN）

| 里程碑 | 交付物 | 计划完成时间 | 验收人 |
|-------|-------|-------------|-------|
| **M1：PRD 评审通过** | 本文档人工明确通过，写入 `requirement-review.json` | 待定 | glstr |
| **M2：技术文档完成** | `tech-design.md`、`test-cases.md`；技术评审本 RD 关闭 | 待定 | glstr |
| **M3：代码与评审** | F01～F13 落地，`cr-report.md` 无阻塞 | 待定 | glstr |
| **M4：自测通过并合入** | §7 全部 AC 打勾；十段门禁全部通过，合入默认分支 | 待定 | glstr |

---

## 9. 风险与依赖（产品视角）

| # | 风险 / 依赖项 | 发生概率 | 影响程度 | 应对预案 |
|---|-------------|---------|---------|------------------------|
| 1 | 知识库路径表和现有 `LAYOUT_PREFIXES` 口径不一致，导致已有 RD 判定变化 | 中 | 高（违反「已有 RD 评估结果不变」） | 先做 R-1 改动前快照；路径表初版照搬现有集合；比对不一致就不合入 |
| 2 | 部署命令在真实远端上出错，把半成品推进默认分支 | 低 | 高 | 冲突、非快进一律即停；只用快进推送，不用 `--force`；自测只在本地裸仓库夹具里跑 |
| 3 | 评审写入命令被 Agent 在人未通过时调用 | 中 | 高 | 必须显式传评审人；`delivery-workflow` 写明只在人明确通过后由主 Agent 调用；命令不提供默认评审人 |
| 4 | `workflow-context.md` 自动生成覆盖人写内容 | 中 | 中 | 「本轮」「工作树」「开发分支」原样保留，AC-F03-02 逐字节校验 |
| 5 | Skill 精简后丢了原有的排查经验 | 中 | 中 | `local-deployer` 保留排查表；只删被自检子命令替代的手工命令 |

---

## 10. 发布 & 运营

- 发布方式：十段门禁全部通过后合入 `workspace` 的 `main` 和 `futty_golang` 的 `master`，没有灰度。
- 回滚：`git revert` 本 RD 的合入提交；已有 RD 的文件格式不变，回滚后旧 CLI 仍能读。
- 交接：合入后主 Agent 开新 RD、写评审、部署都改用新命令；旧的手工步骤在 Skill 里不再出现。

---

## 11. 附录 A：竞品 / 参考

不适用。本 RD 是仓库内交付工具的改造，没有外部竞品。

---

## 12. 附录 B：链接索引

### 12.1 本项目内链

- 需求澄清：[clarification.md](./clarification.md)
- 技术设计文档：`./tech-design.md`（需求评审通过后再写）
- 本 RD 索引：[rd-RD004-workflow-cli-index.md](./rd-RD004-workflow-cli-index.md)
- 工作流上下文：[workflow-context.md](./workflow-context.md)
- 交付门禁规范：[spec-ai-delivery.md](../../../knowledge/main/spec-ai-delivery.md)
- 需求文档的知识库规范：[spec-workflow-requirement.md](../../../knowledge/main/spec-workflow-requirement.md)
- 目录规范：[spec-directory-structure.md](../../../knowledge/main/spec-directory-structure.md)
- 知识库自身规范：[spec-knowledge.md](../../../knowledge/spec-knowledge.md)
- 领域划分：[manifest-domain.md](../../../knowledge/main/manifest-domain.md)
- 项目代码清单：[base/manifest-codebase.md](../../../knowledge/base/manifest-codebase.md)
- Delivery CLI：`workflow/src/cli.ts`、`workflow/src/evaluate.ts`、`workflow/src/worktree.ts`、`workflow/src/self_test.ts`
- 相关 Skill：`agents/skills/` 下 `delivery-workflow`、`workflow-stage-map`、`knowledge-aware`、`project-layout`、`project-code-review`、`local-deployer`
- 本地启动脚本：`futty_golang/scripts/start_all.sh`

### 12.2 外部链接

无。

---

## 变更记录

| 日期 | 版本 | 修改人 | 变更内容 |
|------|------|-------|---------|
| 2026-12-27 | v0.1（草稿） | glstr | 初稿：按 clarification.md 拆出 F01～F13；写「现状与复用」（领域范围、现状、复用、十条冲突与兼容、新增能力）；用户动线与动线图；§7 每个 F 至少一条 AC，另有冲突兼容验收与全局回归 |
