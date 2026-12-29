# RD004 交付工作流 CLI 化 - 技术设计文档（Tech Design）

> 文档类型：**技术设计文档 (Tech Design)** —— 本文件回答「怎么做、用什么做、有哪些技术风险、如何合入」。  
> 前置阅读：同目录 [requirement.md](./requirement.md)（已通过人工评审，F01～F13 是唯一需求依据）、[clarification.md](./clarification.md)。范围不超出需求文档 §2.3。  
> 同目录配套：`requirement.md` · `progress.md` · [test-cases.md](./test-cases.md) · [tests/be.py](./tests/be.py)。  
> 关键词：**Delivery CLI · TypeScript · 知识库路径表 · git 部署 · Bash 自检 · snow_world tsc**  
> 状态标签：`草稿`

本 RD 改前端的范围只限于作品墙工程 `futty_golang/front_end/snow_world/` 里三份已有页面文件，用来修掉 `npm --prefix futty_golang/front_end/snow_world run build`（`tsc -b && vite build`）的存量 TypeScript 报错，否则自动化测试段的 `deploy_local=` 会因编译退出 2。不新增前端页面，不改 `/ai-coding` 工作台。需求文档 §2.3 写的是禁止新增前端页面、工作台不在修改范围，没有禁止修编译；这是用户决定的存量编译修复。

---

## 1. 技术卡片（TL;DR）

| 字段 | 内容 |
|------|------|
| 对应 RD | RD004（同目录 `requirement.md`） |
| 设计文档名称 | 交付工作流 CLI 化 技术设计 |
| 技术负责人 | glstr |
| 创建日期 | 2026-12-27 |
| 版本号 | v0.2 |
| 当前状态 | `草稿` |
| **涉及端** | ☑️ 门禁 CLI（TypeScript，`workflow/src/`） / ☑️ 纯脚本（`futty_golang/scripts/start_all.sh`） / ☑️ Skill 与知识库文本 / ☐ 后端 Go / ☑️ 前端（`front_end/snow_world` 存量 tsc 修复，不新增页面、不改 `/ai-coding`） |
| **涉及存储** | 无数据库；只读写需求目录与知识库里的文件（JSON、Markdown） |
| **新增外部依赖** | 无（只用 Node 内置 `fs`、`path`、`child_process`、`crypto`；脚本只用系统自带命令） |
| **分组** | 一组（理由见 §6.4） |
| **架构变更** | 有一处：落盘检查的真源从 CLI 常量移到知识库路径表，CLI 新增对 `doc/knowledge/` 的运行时读依赖（§3.4） |

---

## 2. 需求映射（WHAT → HOW 对照表）

需求文档 §4.2 每个 F 一行。

| PRD F 编号 | 功能名称 | 对应技术方案章节 | 落点（精确到文件） |
|-----------|---------|----------------|--------------------|
| F01 | 部署命令 `deploy` | §4.1.1、§6.2 C09 | `workflow/src/deploy.ts`（新增）；`workflow/src/cli.ts` 注册；复用 `evaluate.ts` 的 `deployGap`、`parseEnv`，`worktree.ts` 的 `run`、`tryRun`、`submodulePaths` |
| F02 | 评审写入命令 `review-approve` | §4.1.2、§6.2 C06 | `workflow/src/review.ts`（新增）；复用 `evaluate.ts` 的 `docSha256`、`humanReviewGap` |
| F03 | `workflow-context.md` 生成命令 `context` | §4.1.3、§6.2 C07 | `workflow/src/context.ts`（新增）；复用 `evaluate()` |
| F04 | 开 RD 命令 `rd-new` | §4.1.4、§6.2 C08 | `workflow/src/rd_new.ts`（新增）；复用 `kb.ts` 的表格解析、`context.ts` 的渲染 |
| F05 | 阶段对照表数据化 `print-stages --map` | §4.1.5、§5.2、§6.2 C10/C17 | `workflow/src/stage-map.json`（新增数据）、`workflow/src/stage_map.ts`（新增）；`agents/skills/workflow-stage-map/SKILL.md` 精简 |
| F06 | 知识库查找命令 `kb-lookup` | §4.1.6、§6.2 C03 | `workflow/src/kb.ts`（新增） |
| F07 | 机器可读路径表与读表的落盘检查 | §5.2、§6.2 C02/C04/C05 | `doc/knowledge/main/spec-directory-structure.md`、`doc/knowledge/domain/{back_end,front_end,ios_app,minigame}/base/spec-directory.md` 加路径表；`evaluate.ts` 的 `layoutIssue` 改读表，删除 `LAYOUT_PREFIXES` |
| F08 | 代码评审比较基点与 diff 范围 `cr-range` | §4.1.7、§6.2 C06 | `workflow/src/review.ts` |
| F09 | `cr.json` 写入命令 `cr-approve` | §4.1.8、§6.2 C06 | `workflow/src/review.ts`；复用 `evaluate.ts` 的 `crReportVerdict`（由 `checkCrReport` 抽出） |
| F10 | 本地部署环境自检 `start_all.sh doctor` | §4.1.9、§6.2 C15 | `futty_golang/scripts/start_all.sh` |
| F11 | `local-deployer` 精简 | §6.2 C16 | `agents/skills/local-deployer/SKILL.md` |
| F12 | 相关 Skill 改为调用新命令 | §6.2 C18/C19/C20 | `agents/skills/delivery-workflow/SKILL.md`、`agents/skills/delivery-workflow/references/rd-docs.md`、`agents/skills/knowledge-aware/SKILL.md`、`agents/skills/project-layout/SKILL.md`、`agents/skills/project-code-review/SKILL.md` |
| F13 | `self-test` 覆盖新命令 | §8.2.2、§6.2 C14 | `workflow/src/self_test.ts` |

---

## 3. 整体架构

### 3.1 架构图

Delivery CLI 仍是单进程 TypeScript 程序，入口 `cli.ts` 只做参数解析和输出，规则放在各模块。新模块与 `evaluate.ts`、`worktree.ts` 同层，复用它们导出的公共函数，不另起平行实现。ai-workbench 的 delivery 服务仍通过 `status` 调 CLI，调用方式不变。

```mermaid
flowchart TB
  subgraph Callers[调用方]
    MA[主 Agent]
    SA[子 Agent]
    HU[人 评审通过后]
    WB[ai-workbench delivery 服务 Go]
  end
  subgraph CLI[workflow/src Delivery CLI]
    CLIENT[cli.ts 命令分发 stdout JSON stderr 可读文本]
    EV[evaluate.ts 十段评估 status next]
    WT[worktree.ts 工作树与 git 封装]
    DP[deploy.ts F01 部署]
    RV[review.ts F02 F08 F09 评审证据]
    CX[context.ts F03 上下文生成]
    RN[rd_new.ts F04 开 RD]
    SM[stage_map.ts F05 对照表]
    KB[kb.ts F06 知识库查找 F07 路径表解析]
    ST[self_test.ts F13 自测]
  end
  subgraph Files[文件数据源]
    RD[doc/rd 需求目录 评审 json cr.json workflow-context.md workflow.env]
    KD[doc/knowledge 路径表 manifest-domain 各级 base]
    SMJ[workflow/src/stage-map.json]
    AG[agents/skills]
    GIT[git 仓库 workspace 与 futty_golang]
  end
  SH[futty_golang/scripts/start_all.sh doctor F10]
  MA --> CLIENT
  SA --> CLIENT
  HU -.明确通过.-> MA
  WB -->|npx tsx cli.ts status| CLIENT
  CLIENT --> EV
  CLIENT --> DP
  CLIENT --> RV
  CLIENT --> CX
  CLIENT --> RN
  CLIENT --> SM
  CLIENT --> KB
  CLIENT --> ST
  EV -->|layoutIssue 读表| KB
  DP --> EV
  DP --> WT
  RV --> EV
  RV --> WT
  CX --> EV
  RN --> KB
  RN --> CX
  SM --> SMJ
  SM --> AG
  SM --> KD
  KB --> KD
  EV --> RD
  RV --> RD
  CX --> RD
  RN --> RD
  DP --> GIT
  RV --> GIT
  MA -->|deploy_local 失败时| SH
```

### 3.2 功能流程时序图

一个 RD 从开目录到合入，新命令在各段的调用顺序：

```mermaid
sequenceDiagram
  participant H as 人
  participant M as 主 Agent
  participant S as 子 Agent
  participant C as Delivery CLI
  participant G as git 远端
  M->>C: rd-new ai-workbench demo --title 示例
  C-->>M: rd_no RD005 已建骨架 index_sync 同步清单
  M->>C: context RD 目录
  C-->>M: 重写进展表 上下文文件 保留本轮
  S->>S: 写 clarification.md requirement.md
  M->>H: 交 requirement.md 评审
  H-->>M: 明确通过 评审人 glstr
  M->>C: review-approve RD requirement --reviewer glstr
  C-->>M: written true sha256
  S->>C: kb-lookup futty_golang/back_end/projects/x/y.go
  C-->>S: index spec manifest 列表
  M->>C: next RD 目录
  C-->>M: 代码段 layoutIssue 按知识库路径表判定
  S->>C: cr-range RD 目录
  C-->>S: merge_base 与 range
  S->>S: 写 cr-report.md
  S->>C: cr-approve RD 目录
  alt 无阻塞
    C-->>S: 写 cr.json 退出码 0
  else 有阻塞或缺节
    C-->>S: 拒绝 退出码 2 列出阻塞项
  end
  M->>M: deploy_local 失败时跑 start_all.sh doctor
  M->>C: deploy RD 目录 --message 说明
  C->>G: futty_golang 提交 合并默认分支 推送 快进合入
  C->>G: workspace 提交 合并默认分支 推送 快进合入
  alt 冲突或推送被拒
    C-->>M: 停 退出码 2 failed 点名仓库 步骤 文件
  else 成功
    C-->>M: 退出码 0 deployGap 自检通过
  end
  M->>C: context RD 目录
```

### 3.3 技术选型与方案对比

#### 3.3.1 落盘检查的规则真源（F07）

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案一：按现有架构扩展 | 保留 `LAYOUT_PREFIXES` 常量，知识库加一张表，`self-test` 比较两者一致 | 门禁运行时不依赖文档；改动最小 | 仍是两份真源，只是多了一致性检查；违反 F07「删除 `LAYOUT_PREFIXES`」和需求「改规范就等于改检查」 |
| 方案二：CLI 读知识库 Markdown 路径表 | 顶层 `spec-directory-structure.md` 一张表定一级落点，表里指向各端 `spec-directory.md` 的下级表；`kb.ts` 解析表格 | 一份真源，人和 CLI 读同一张表；符合 F07 | 门禁运行时依赖文档格式，表格写坏会让代码段判定失败（失败原因会点名哪份表） |
| 方案三：独立 JSON 文件，由知识库引用 | `doc/knowledge/` 下放 `layout.json` | 解析简单 | 知识库只允许 index、spec、manifest 三种文件（`spec-knowledge.md` §2），JSON 不合规；人读不到条文旁的表 |

**选择方案二**。表格格式固定（§5.2），解析失败时给出明确原因；R-1 快照比对保证已有 RD 判定不变。

#### 3.3.2 阶段对照表数据格式（F05）

| 方案 | 优点 | 缺点 |
|------|------|------|
| JSON 文件 `workflow/src/stage-map.json` | 纯数据，可被 `self-test` 和外部工具直接读；改表不用改代码 | 需要运行时校验结构 |
| TS 常量 | 有类型检查 | 数据和代码混在一起，改一个路径也要改源码 |
| 留在 Skill 的 Markdown 表 | 不用改 CLI | 就是现状，CLI 读不到，过时问题依旧 |

**选择 JSON 文件**，由 `stage_map.ts` 加载并做结构与路径校验。

#### 3.3.3 `context` 的评估来源（F03）

| 方案 | 优点 | 缺点 |
|------|------|------|
| 静态评估（不执行 `workflow.env` 命令） | 快、无副作用 | 停在自动化测试段时，结果与 `status` 不一致 |
| 与 `status` 相同（执行命令、不累计重试） | 与 `status` 逐段一致，满足 AC-F03-01 | 在自动化测试段会再跑一遍 `deploy_local=` 和测试 |
| 读取上一次 `next` 的 JSON（`--report <文件>`） | 不重复执行命令，且带 `needs_human` | 需要调用方保存 JSON |

**选择第二种为默认，同时支持 `--report`**：默认与 `status` 一致；主 Agent 刚跑完 `next` 时用 `--report` 复用结果，避免重复执行命令。`--report` 的 `dir` 必须与目标需求目录相同，否则拒绝。

#### 3.3.4 部署遇到合并冲突的处理（F01）

| 方案 | 优点 | 缺点 |
|------|------|------|
| 停在冲突状态，留给人解决 | 冲突现场保留 | 工作区停在半合并状态，重跑命令前必须先手工清理；不幂等 |
| `git merge --abort` 回到合并前，再报告冲突文件 | 工作区回到已提交的开发分支状态；重跑命令结果一致 | 冲突现场要在代码段重新 merge 一次 |

**选择 `git merge --abort`**。冲突的原因是代码，按需求文档动线回到代码段处理；命令只负责停下并点名仓库、步骤、文件。

#### 3.3.5 开 RD 的分类白名单来源（F04）

| 方案 | 优点 | 缺点 |
|------|------|------|
| 在 `rd_new.ts` 写死九个分类 | 简单 | 与 `spec-directory-structure.md` 表 2、`rd-docs` §1 形成第三份拷贝 |
| 读 `spec-directory-structure.md` 表 2（rd 分类） | 白名单和中文分类名只有一份；补建分类索引时直接用中文名 | 依赖表格格式；表 2 解析失败时命令报错退出 |

**选择读表 2**，与 F07 共用 `kb.ts` 的表格解析。当前表 2 正好是需求 §5.4 列出的九个分类。

#### 3.3.6 命令代码的组织

| 方案 | 优点 | 缺点 |
|------|------|------|
| 全部写进 `cli.ts` | 文件少 | `cli.ts` 会膨胀到上千行，规则和参数解析混在一起，`self-test` 无法直接调用 |
| 按职责拆模块，`cli.ts` 只分发 | 与现有 `evaluate.ts`、`worktree.ts` 的拆法一致；`self-test` 直接调用模块函数断言返回值 | 文件数增加 |

**选择按职责拆模块**。每个模块导出一个返回报告对象的函数，`cli.ts` 负责打印 JSON 和映射退出码。

### 3.4 架构变更

**变更内容**：落盘检查（`evaluate.ts` 的 `layoutIssue`）的规则真源从代码常量 `LAYOUT_PREFIXES` 移到知识库：`doc/knowledge/main/spec-directory-structure.md` 的「落盘路径表」和它指向的各端 `spec-directory.md` 路径表。Delivery CLI 运行时新增对 `doc/knowledge/` 的读依赖（此前只读 `doc/rd/`）。影响模块：`workflow/src/evaluate.ts`、新增的 `workflow/src/kb.ts`，以及上述五份知识库文件。

**必须改变的理由**：需求 F07 与澄清第 3 条要求「落盘路径检查改为读知识库目录规范里新增的机器可读路径表，去掉写死的 `LAYOUT_PREFIXES`」；业务目标「真源唯一」要求落盘允许目录只有一份。

**方案对比**：见 §3.3.1。「按现有架构扩展」（保留常量 + 一致性自测）保留了两份真源，不满足 F07；独立 JSON 违反知识库文件类型规范。

**最终选择**：方案二。其余新增模块（`deploy.ts`、`review.ts`、`context.ts`、`rd_new.ts`、`stage_map.ts`、`kb.ts`）是在 `workflow/src/` 现有扁平模块层里扩展，依赖方向仍是 `cli.ts → 各模块 → evaluate.ts / worktree.ts`，不算架构变更。

**流程完成后的文档更新**：`workflow/` 没有独立的 `spec-architecture.md`。按 `spec-workflow-tech.md` §4，十段通过后在 `doc/knowledge/base/manifest-codebase.md` §3「门禁 CLI」一行登记新增模块和「落盘检查读知识库路径表」这条依赖。

---

## 4. 接口设计（CLI 命令与受影响的 HTTP 接口）

本 RD 没有新增 HTTP 接口。新增的是 Delivery CLI 命令和一个脚本子命令，按 CLI 接口写；另有两个现有 HTTP 接口依赖 CLI `status` 的输出，列在 §4.2 作回归。

**CLI 通用约定**（与现有 `status`、`worktree-init` 一致）：

| 项 | 约定 |
|----|------|
| 前缀 | `npx --yes tsx workflow/src/cli.ts` |
| 请求 | 位置参数 + `--选项`；需求目录参数与 `status` 相同，经 `resolveRdDir` 解析 |
| 返回 | stdout 一个 JSON 对象；stderr 一到数行可读文本，最后一行 `下一动作: ...` |
| 退出码 | `0` 成功；`2` 被拒绝（校验不过、冲突、阻塞），JSON 里有 `reason` 或 `failed`；`1` 参数错误或异常（打印用法或错误到 stderr），与现有 `usage()` / `fail()` 一致 |
| 副作用边界 | 不读写密钥、`.env`、`data/` 运行时数据；不使用 `git push --force` |

### 4.1 新增 CLI 命令

#### 4.1.1 deploy（F01）

变更：新增

- **命令**：`deploy <需求目录> [--message <提交说明>]`
- **请求参数**：
  - `<需求目录>`：必填。
  - `--message`：开发分支上有未提交改动时必填，用作两个仓库的提交说明；没有改动时可省略。
- **行为**：读 `workflow.env` 的全部 `deploy=` 行。排序固定为子模块（`.gitmodules` 里的路径，即 `futty_golang`）在前、workspace（`.`）在后，与书写顺序无关。每个仓库依次执行下列步骤，任一步失败立即停止，后面的仓库不执行：

| 步骤 `step` | 动作 | 失败条件 |
|-------------|------|----------|
| `check-branch` | 当前分支必须等于 `deploy=` 写的开发分支；开发分支不能是默认分支 | 分支不符；开发分支为 `main`/`master` 或 `origin/HEAD` 指向的分支 |
| `commit` | 有改动时 `git add -A` 后 `git commit -m <message>`；workspace 一并提交子模块新指针 | 有改动但没给 `--message`；改动里出现 `.env*` 或数据目录下的文件 |
| `fetch-merge` | `git fetch origin`，`git merge --no-edit origin/<默认分支>` | 合并冲突：记录 `git diff --name-only --diff-filter=U` 的文件，执行 `git merge --abort` 后停止 |
| `push-branch` | `git push -u origin <开发分支>` | 推送被拒 |
| `push-default` | `git push origin <开发分支>:<默认分支>` | 非快进被拒（远端默认分支保持原样） |
| `verify` | `deployGap(repo, 开发分支, true)` 必须返回空 | 自检不过 |

- **默认分支**：由 `evaluate.ts` 抽出的 `remoteDefaultBranch(repo)` 识别（`origin/HEAD`，否则 `origin/master` / `origin/main`），与 `deployGap` 同一口径。全程不 checkout 默认分支，工作树里同样可用。
- **返回**：

```json
{
  "dir": "/abs/doc/rd/ai-workbench/RD004-workflow-cli",
  "ok": true,
  "repos": [
    {
      "repo": "futty_golang",
      "branch": "feat-workflow-cli",
      "default_branch": "master",
      "steps": [
        { "step": "check-branch", "ok": true },
        { "step": "commit", "ok": true, "detail": "提交 3f2a1c0" },
        { "step": "fetch-merge", "ok": true, "detail": "已是最新" },
        { "step": "push-branch", "ok": true },
        { "step": "push-default", "ok": true },
        { "step": "verify", "ok": true }
      ],
      "merged_commit": "3f2a1c0d..."
    },
    { "repo": ".", "branch": "feat-workflow-cli", "default_branch": "main", "steps": [], "merged_commit": "9b8e7d6c..." }
  ],
  "failed": null,
  "next_action": "两个仓库的开发分支已推送并快进合入默认分支。跑 next 确认部署段通过"
}
```

- **失败示例**（退出码 2）：

```json
{
  "ok": false,
  "failed": { "repo": "futty_golang", "step": "fetch-merge", "reason": "合并 origin/master 冲突，已 git merge --abort", "conflict_files": ["back_end/main.go"] },
  "next_action": "futty_golang 合并默认分支冲突。导致失败的阶段是「代码」：在开发分支上合并 origin/master 并解决冲突后重跑 deploy"
}
```

- **示例**：`npx --yes tsx workflow/src/cli.ts deploy doc/rd/ai-workbench/RD004-workflow-cli --message "RD004 交付工作流 CLI 化"`

#### 4.1.2 review-approve（F02）

变更：新增

- **命令**：`review-approve <需求目录> requirement|tech --reviewer <人名>`
- **请求参数**：第二个位置参数选评审类型；`--reviewer` 必填，不能为空或「待定」。
- **行为**：`requirement` 对应 `requirement.md` → `requirement-review.json`；`tech` 对应 `tech-design.md` → `tech-review.json`。用 `docSha256`（文件原始字节）算 sha256，写入后调用 `humanReviewGap` 自检。已有评审文件直接按当前文档重写。命令不判断人是否通过，只在主 Agent 收到人的明确通过后调用。
- **写入内容**：`{"status":"approved","reviewer":"<人名>","comments":[],"sha256":"<sha256>"}`，2 空格缩进、末尾换行，与现有评审文件格式一致。
- **返回**：

```json
{ "dir": "/abs/...", "kind": "requirement", "file": "requirement-review.json", "written": true, "reviewer": "glstr", "sha256": "df962da2...", "verify": "需求评审已由 glstr 确认" }
```

- **拒绝示例**（退出码 2，不写文件）：`{"written": false, "reason": "评审人为空或为「待定」"}`；文档不存在时 `reason` 为「没有 requirement.md」。
- **示例**：`npx --yes tsx workflow/src/cli.ts review-approve doc/rd/ai-workbench/RD004-workflow-cli requirement --reviewer glstr`

#### 4.1.3 context（F03）

变更：新增

- **命令**：`context <需求目录> [--report <next 或 status 的 JSON 文件>]`
- **行为**：没有 `--report` 时，用 `evaluate(root, dir, { runCommands: true, recordRetry: false })` 取评估结果（与 `status` 相同，不累计重试，`.gate-attempts.json` 不变）。有 `--report` 时读该 JSON，`dir` 与目标目录不同则拒绝。然后按 `delivery-workflow` §3.0 模板重写 `workflow-context.md`：

| 部分 | 行为 |
|------|------|
| 头部「需求目录」「更新时间」「最近命令」「下一步」「需要人工」 | 重写。「最近命令」写本命令；「下一步」写 `next_action` 原文；「需要人工」在 `needs_human=true`，或第一个未通过的阶段是需求评审、技术评审时为「是」 |
| 头部「工作树」「开发分支」 | 旧文件有这两行时逐字保留；新建时写「无，主工作区」「无」 |
| 「进展」表 | 十行，状态取 `state`，说明取 `reason` |
| 「上下文文件」表 | 按模板用途顺序，只列目录里实际存在的文件；旧表里同一路径的「说明」保留，「本文件」固定写「续跑入口」 |
| 「本轮」及之后的内容 | 从 `## 本轮` 标题到文件末尾逐字节保留；旧文件里不认识的 `##` 节原样放在「上下文文件」与「本轮」之间 |

- **返回**：

```json
{ "dir": "/abs/...", "file": "workflow-context.md", "created": false, "next_action": "「技术文档」未通过。原因：...", "needs_human": false, "context_files": ["doc/rd/ai-workbench/RD004-workflow-cli/clarification.md", "..."] }
```

- **拒绝示例**（退出码 2，文件不变）：`{"written": false, "reason": "--report 的 dir 与需求目录不一致"}`
- **示例**：`npx --yes tsx workflow/src/cli.ts next doc/rd/ai-workbench/RD004-workflow-cli > /tmp/gate.json; npx --yes tsx workflow/src/cli.ts context doc/rd/ai-workbench/RD004-workflow-cli --report /tmp/gate.json`

#### 4.1.4 rd-new（F04）

变更：新增

- **命令**：`rd-new <分类> <短名> --title <中文名> [--no <NNN>] [--summary <一句话>] [--dry-run]`
- **请求参数**：
  - `<分类>`：必须在 `spec-directory-structure.md` 表 2 的「分类-slug」列里。
  - `<短名>`：只能是小写字母、数字、连字符（`^[a-z0-9]+(-[a-z0-9]+)*$`）。
  - `--title`：必填，写进骨架标题和索引。
  - `--no`：可选，指定 3 位编号；被占用即停。不给时扫 `doc/rd/<分类>/RD*`，用 `^RD(\d{3})-` 取最大编号加一，没有就是 `001`。
  - `--summary`：可选，同步清单里的一句话，默认取 `--title`。
  - `--dry-run`：只输出分配的编号和目录，不写任何文件，便于先跑 `worktree-init RD<NNN>-<短名>`。
- **行为**：目标目录已存在或编号被占用时退出码 2，不新建、不覆盖任何文件。成功时建三份文件：`clarification.md` 骨架（提出人、修改背景、修改的项目、修改的具体内容、边界五节留空，`## 技术评审` / `关闭`，`## 工作树` / `关闭`）、`rd-RD<NNN>-<短名>-index.md`（`rd-docs` §2 第 1 条格式）、`workflow-context.md`（十段「未开始」，由 `context.ts` 的渲染函数生成）。分类目录缺 `<分类>-index.md` 时按现有分类索引格式补建。不写 `doc/rd/rd-index.md` 和已有的分类索引。
- **返回**：

```json
{
  "category": "ai-workbench", "short": "demo", "rd_no": "RD005",
  "dir": "doc/rd/ai-workbench/RD005-demo",
  "created": ["doc/rd/ai-workbench/RD005-demo/clarification.md", "doc/rd/ai-workbench/RD005-demo/rd-RD005-demo-index.md", "doc/rd/ai-workbench/RD005-demo/workflow-context.md"],
  "category_index_created": false,
  "index_sync": {
    "rd_index": ["- [RD005 示例](./ai-workbench/RD005-demo/) - 示例", "  - [rd-RD005-demo-index.md](./ai-workbench/RD005-demo/rd-RD005-demo-index.md)"],
    "category_index": ["- [RD005 示例](./RD005-demo/) - 示例"]
  },
  "next_action": "已建需求目录。人确认后再把 index_sync 的行登记到 rd-index.md 和 ai-workbench-index.md"
}
```

- **拒绝示例**（退出码 2）：`{"created": [], "reason": "编号 RD003 已被 RD003-second-brain 占用"}`、`{"reason": "分类 foo 不在白名单"}`、`{"reason": "短名 Demo_X 只能用小写字母、数字和连字符"}`
- **示例**：`npx --yes tsx workflow/src/cli.ts rd-new ai-workbench demo --title 示例需求`

#### 4.1.5 print-stages --map（F05）

变更：修改（只加参数；无参数输出逐字节不变）

- **命令**：`print-stages`（不变，输出 `{"workflow": [十段]}`）；`print-stages --map [--stage <阶段名>] [--md]`
- **行为**：加载 `workflow/src/stage-map.json`，先做结构校验（见 §5.2），通过后输出。`--stage` 只输出该行及其用到的命令、Skill、知识库文档；`--md` 输出 Markdown 表（供 Skill 或飞书文档引用），默认 JSON。
- **返回**：

```json
{
  "workflow": ["需求澄清", "需求文档", "需求评审", "技术文档", "技术评审", "执行方案", "代码", "代码评审", "自动化测试", "部署"],
  "rows": [
    { "stage": "开工", "commands": ["worktree-init", "next", "context"], "skills": ["delivery-workflow"], "kb": ["main/spec-ai-delivery.md", "main/manifest-concepts.md"] },
    { "stage": "代码评审", "commands": ["next", "status", "cr-range", "cr-approve"], "skills": ["delivery-workflow", "project-code-review"], "kb": ["main/spec-directory-structure.md", "domain/back_end/base/spec-code-packaging.md", "main/spec-ai-delivery.md"] }
  ],
  "commands": [{ "name": "cr-approve", "usage": "cr-approve <需求目录> [--group <组名>]", "scene": "代码评审写完 cr-report.md 后", "function": "无阻塞写 cr.json，有阻塞拒绝" }],
  "skills": [{ "name": "project-code-review", "scene": "...", "function": "..." }],
  "kb": [{ "path": "main/spec-ai-delivery.md", "scene": "...", "function": "..." }]
}
```

- **拒绝示例**（退出码 2）：数据校验不过时 `{"reason": "stage-map.json 引用的 Skill 不存在: foo-skill"}`；`--stage` 不在表里时 `{"reason": "没有阶段: 测试"}`。
- **示例**：`npx --yes tsx workflow/src/cli.ts print-stages --map --stage 代码评审 --md`

#### 4.1.6 kb-lookup（F06）

变更：新增

- **命令**：`kb-lookup <代码路径|子域>`
- **请求参数**：代码路径（`futty_golang/back_end/...`、`back_end/...` 均可）或子域目录（`domain/back_end/drama/drama_walker`，可省略 `domain/` 前缀）。
- **行为**：
  1. 代码路径按 `main/manifest-domain.md` 表 2～表 7 映射子域：解析表里「代码」列的反引号路径，`<前缀> 下的 A、B` 展开为 `<前缀>A/`、`<前缀>B/`，取最长前缀匹配；只命中一级领域目录（如 `back_end/infra/`）时映射到 `domain/<端>/`。映射不到（如 `doc/`、`scripts/`、不存在的端）退出码 2，说明原因，不猜。
  2. index：从 `index-knowledge.md` 到目标子域每一级目录的索引，以及每一级 `base/` 的索引。
  3. spec：不可覆盖类（`spec-directory*.md`、`spec-http-api.md`、`spec-db-schema.md`、`spec-storage-protocol.md`）固定取 `main/spec-directory-structure.md`、对应端 `domain/<端>/base/spec-directory.md`、`domain/back_end/base/` 下的接口与数据规范；其余 spec（分包、代码规范、函数流程等）从目标子域 `base/` 逐级向上，同名取最近一份，都没有再看项目级 `base/`。
  4. manifest：目标子域 `base/` 及各级上级 `base/` 的清单全部列出，最后列项目级 `base/` 的清单。
- **返回**：

```json
{
  "input": "futty_golang/back_end/projects/drama_walker/handler/user/auth.go",
  "subdomain": "doc/knowledge/domain/back_end/drama/drama_walker",
  "mapped_by": "main/manifest-domain.md 表 2：drama_walker",
  "index": ["doc/knowledge/index-knowledge.md", "doc/knowledge/domain/index-domain.md", "doc/knowledge/domain/back_end/index-domain-back_end.md", "..."],
  "spec": [
    { "name": "spec-code-packaging.md", "path": "doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md", "rule": "可覆盖，取最近" },
    { "name": "spec-directory-structure.md", "path": "doc/knowledge/main/spec-directory-structure.md", "rule": "不可覆盖" },
    { "name": "spec-directory.md", "path": "doc/knowledge/domain/back_end/base/spec-directory.md", "rule": "不可覆盖" },
    { "name": "spec-http-api.md", "path": "doc/knowledge/domain/back_end/base/spec-http-api.md", "rule": "不可覆盖" }
  ],
  "manifest": ["doc/knowledge/domain/back_end/drama/drama_walker/base/manifest-codebase.md", "doc/knowledge/domain/back_end/drama/base/manifest-codebase.md", "doc/knowledge/domain/back_end/base/manifest-codebase.md", "doc/knowledge/base/manifest-codebase.md"]
}
```

- **拒绝示例**（退出码 2）：`{"input": "doc/foo.md", "reason": "doc/foo.md 不在 manifest-domain 列出的任何代码端下"}`
- **示例**：`npx --yes tsx workflow/src/cli.ts kb-lookup futty_golang/back_end/projects/drama_walker/handler/user/auth.go`

#### 4.1.7 cr-range（F08）

变更：新增

- **命令**：`cr-range <需求目录> [--branch <开发分支>]`
- **行为**：仓库与开发分支取自 `deploy=` 行；没有 `deploy=` 时，仓库取 `code=` 路径所在的 git 仓库，开发分支取 `--branch`，再没有就用 `branchFor(需求目录名)`（`feat-<短名>`）。每个仓库先 `git fetch -q origin`（失败不阻断），默认分支用 `remoteDefaultBranch`，没有远端时退回本地默认分支。输出 `merge_base = git merge-base <默认分支> <开发分支>`，`range = <merge_base>..<开发分支>`，以及该范围的提交数、改动文件和可直接执行的 diff 命令；工作区有未提交改动时 `dirty=true` 提醒评审会漏看。
- **返回**：

```json
{
  "dir": "/abs/...",
  "repos": [
    { "repo": "futty_golang", "branch": "feat-workflow-cli", "default_branch": "origin/master", "merge_base": "1a2b3c4d...", "range": "1a2b3c4d..feat-workflow-cli", "commits": 2, "files": ["scripts/start_all.sh"], "diff_cmd": "git -C futty_golang diff 1a2b3c4d..feat-workflow-cli", "dirty": false }
  ]
}
```

- **拒绝示例**（退出码 2）：`{"reason": "futty_golang 没有分支 feat-x"}`、`{"reason": "开发分支不能是默认分支 master"}`
- **示例**：`npx --yes tsx workflow/src/cli.ts cr-range doc/rd/ai-workbench/RD004-workflow-cli`

#### 4.1.8 cr-approve（F09）

变更：新增

- **命令**：`cr-approve <需求目录> [--group <组名>]`
- **行为**：调用 `crReportVerdict(dir)`（由 `checkCrReport` 抽出，判定口径不变）。缺 `cr-report.md`、缺三节任一节或某节为空、「代码CR意见」有阻塞行、未写「无阻塞性问题」时拒绝；否则写 `cr.json`（给了 `--group` 时写 `cr-<组名>.json`）为 `{"status":"approved","skill":"code-review","blocking":[]}`。重复执行结果一致。
- **返回**：`{"dir": "/abs/...", "file": "cr.json", "written": true, "blocking": []}`
- **拒绝示例**（退出码 2，`cr.json` 不写不改）：

```json
{ "written": false, "reason": "代码评审存在 1 个阻塞性意见", "blocking": ["- 严重程度：阻塞 deploy.ts 未处理推送被拒"] }
```

- **示例**：`npx --yes tsx workflow/src/cli.ts cr-approve doc/rd/ai-workbench/RD004-workflow-cli`

#### 4.1.9 start_all.sh doctor（F10）

变更：新增

- **命令**：`bash futty_golang/scripts/start_all.sh doctor`
- **检查项**（逐项输出一行 `[PASS]` 或 `[FAIL]` 加原因，最后一行汇总）：

| 类别 | 检查 | 不通过条件 |
|------|------|------------|
| Go 版本 | `go version` 与 `back_end/go.mod` 的 `go` 指令比较 | 找不到 `go`，或版本低于 `go.mod` |
| Node 版本 | `node -v`、`npm -v` | 找不到，或 Node 主版本低于脚本常量 `NODE_MIN_MAJOR`（18） |
| 端口 | 脚本已有的端口常量：8882、8764、5173、8883、8884、8885、8886、5174、5175 | 端口被监听，且进程既不在 `log/*.pid` 里、命令行也不含本项目路径（即被本项目服务以外的进程占用）；被本项目服务占用算通过并注明 |
| 配置文件 | `back_end/conf/snow.conf`，三个前端工程的 `package.json` | 不存在或不可读 |
| 脚本权限 | `start_all.sh` 有执行权限且 `bash -n` 通过；`bin/`、`log/` 可写 | 任一不满足 |

- **返回**：标准输出文本，例如 `[FAIL] 端口 8882 被 python3 (PID=4321) 占用，不是本项目服务`，末行 `doctor: 11 项通过，1 项不通过`。全部通过退出码 0，否则 1。不启动、不停止任何服务；`show_help` 增加 `doctor` 一行，其他子命令不变。
- **示例**：`bash futty_golang/scripts/start_all.sh doctor; echo $?`

### 4.2 受影响的现有 HTTP 接口

ai-workbench 的 delivery 服务（`futty_golang/back_end/projects/ai-workbench/service/delivery/delivery.go`）在 `run=1` 或跑门禁时执行 `npx --yes tsx workflow/src/cli.ts status doc/rd/<分类>/<RD>`，用 `CombinedOutput` 取 stdout 与 stderr：退出码 0 时按首个 `{` 到最后一个 `}` 解析 JSON 的 `stages`、`next_action`；全文放进 `gate_raw`；退出码非 0 时保留 Go 侧静态评估的阶段，并在 `gate_raw` 末尾附 `exit status 2`。本 RD 修改了 `status` 内部的落盘检查（读知识库路径表），`status` 的 JSON 字段与 stderr 行格式保持不变（本设计不新增字段，今后也只允许新增）。下面两个接口签名不变，但依赖的 CLI 输出实现变了，需回归兼容。项目列表与统计两个接口只用 Go 侧静态评估、不调 CLI，不受影响。

路由在 `futty_golang/back_end/application/snow_world/router.go`，`/snow` 组，`OptionalLogin`。响应外层为 `middleware.CommonResponse`：`error_code`（0 成功；参数错误 400）、`error_msg`、`request_id`。HTTP 状态码恒为 200。

#### 4.2.1 门禁详情

变更：修改

- **方法 路径**：GET /snow/delivery/detail
- **请求**：query `id`（必填，`RD<NNN>-<名>` 目录名，不含 `/`、`\`、`..`）；`run`（可选，`1` 或 `true` 时执行 CLI `status`）。
- **返回**：`error_code`、`error_msg`、`request_id`，以及 `workflow`（Go 侧七段名称，不变）、`id`、`rd_no`、`title`、`current_stage`、`current_state`、`next_action`、`progress_done`、`progress_total`、`all_passed`、`summary`、`source_dir`、`cr_status`、`stages[{name,state,reason}]`、`documents{requirement,tech_design,progress,workflow_env,index,cr_json}`、`feature_ids`、`progress_summary`、`progress_markdown`、`requirement_markdown`、`gate_raw`（仅 `run=1`）、`deploy_note`。出错时只有外层三字段。
- **变更说明**：接口签名不变，依赖的 CLI 输出只增字段（本设计不新增），需回归兼容：`gate_raw` 里的 JSON 仍是十段 `stages`、`next_action`、`all_passed`；stderr 仍有以阶段名开头的十行和「下一动作:」行；未全部通过时退出码仍为 2。
- **错误**：`id` 为空、含路径字符 → 400「id 非法」；格式不符 → 400「id 须为 RDxxx-name 目录名」；目录不存在 → 400「需求目录不存在」。
- **示例**：

```text
请求：curl 'http://127.0.0.1:8882/snow/delivery/detail?id=RD002-ai-coding-workbench&run=1'
返回：{"error_code":0,"error_msg":"success","request_id":123,"workflow":["需求文档","技术文档","执行方案","代码","代码评审","自动化测试","部署"],
      "id":"RD002-ai-coding-workbench","stages":[{"name":"需求文档","state":"通过"}],"next_action":"...",
      "gate_raw":"{\n  \"workflow\": [\"需求澄清\", ...],\n  \"stages\": [...],\n  \"next_action\": \"先写 clarification.md...\" ...}\n需求目录: ...\n需求澄清   未通过 没有 clarification.md\n...\n下一动作: ...\nexit status 2", ...}
```

#### 4.2.2 运行门禁

变更：修改

- **方法 路径**：POST /snow/delivery/gate/run
- **请求**：JSON body `{"id": "RD<NNN>-<名>"}`；body 没有 `id` 时取 query `id`。
- **返回**：同门禁详情（总是执行 CLI `status`，总有 `gate_raw`）。
- **变更说明**：接口签名不变，依赖的 CLI 输出只增字段（本设计不新增），需回归兼容，断言口径同 §4.2.1。
- **错误**：同 §4.2.1。
- **示例**：

```text
请求：curl -X POST 'http://127.0.0.1:8882/snow/delivery/gate/run' -H 'Content-Type: application/json' -d '{"id":"RD002-ai-coding-workbench"}'
返回：{"error_code":0,"error_msg":"success","id":"RD002-ai-coding-workbench","gate_raw":"{ ... \"stages\": [十段] ... }\n...\n下一动作: ...\nexit status 2", ...}
请求：curl -X POST 'http://127.0.0.1:8882/snow/delivery/gate/run' -d '{}'
返回：{"error_code":400,"error_msg":"id 非法","request_id":124}
```

---

## 5. 数据模型设计

### 5.1 数据库

本 RD 无数据库表，不涉及索引和查询语句。所有状态都在仓库文件里。

### 5.2 文件数据格式

| 文件 | 位置 | 谁写 | 格式 |
|------|------|------|------|
| `requirement-review.json` / `tech-review.json` | 需求目录 | `review-approve`（F02） | `{"status":"approved","reviewer":"<人名>","comments":[],"sha256":"<64 位小写十六进制>"}`；字段与现有 `humanReviewGap` 校验一致，不加字段 |
| `cr.json` / `cr-<组名>.json` | 需求目录 | `cr-approve`（F09） | 固定 `{"status":"approved","skill":"code-review","blocking":[]}` |
| `workflow-context.md` | 需求目录 | `context`（F03）、`rd-new`（F04） | `delivery-workflow` §3.0 模板：头部 7 行 `- 键：值`，`## 进展`（三列表，十行），`## 上下文文件`（引导句 + 三列表），`## 本轮`（人写，原样保留） |
| `.gate-attempts.json` | 需求目录 | 只有 `next` 写 | 不变；`context` 不读不写 |
| `stage-map.json` | `workflow/src/` | 人改 | 见下 |
| 落盘路径表 | `doc/knowledge/main/spec-directory-structure.md` §7.1；各端 `spec-directory.md` 新增一节 | 人改 | 见下 |
| 分类表 | `spec-directory-structure.md` 表 2 | 不变 | `rd-new` 只读：「分类-slug」「中文分类」两列 |

**`stage-map.json` 结构**：

```json
{
  "version": 1,
  "rows": [
    { "stage": "代码评审", "commands": ["next", "status", "cr-range", "cr-approve"], "skills": ["delivery-workflow", "project-code-review"], "kb": ["main/spec-directory-structure.md"] }
  ],
  "commands": [{ "name": "cr-range", "usage": "cr-range <需求目录> [--branch <分支>]", "scene": "...", "function": "..." }],
  "skills": [{ "name": "project-code-review", "scene": "...", "function": "..." }],
  "kb": [{ "path": "domain/<端>/base/spec-directory.md", "scene": "...", "function": "..." }]
}
```

校验规则（`stage_map.ts` 的 `validateStageMap(root, data)`，`print-stages --map` 和 `self-test` 共用）：

1. `rows[].stage` 恰好覆盖 `types.ts` 的十段 `WORKFLOW`，外加「开工」「十段通过后」「任意阶段」，不多不少、不重复。
2. `rows[].commands` 每项在 `commands[]` 里有定义，且 `commands[].name` 都在 `types.ts` 新增的 `CLI_COMMANDS` 里（`cli.ts` 分发用同一个列表）。
3. 每个 Skill 名存在 `agents/skills/<名>/SKILL.md`。
4. 每个知识库路径相对 `doc/knowledge/` 存在；含 `<…>` 的模板路径把 `<…>` 换成 `*` 后至少匹配一个文件。

**落盘路径表格式**：Markdown 表，标题含「落盘路径表」，第一列为反引号包住的路径，以 `/` 结尾表示目录前缀，否则表示单个文件。

顶层 `spec-directory-structure.md` 新增 `### 7.1 落盘路径表（机器可读）`，初版与现有 `LAYOUT_PREFIXES` 完全一致：

| 落点 | 下级路径表 | 说明 |
|------|------------|------|
| `futty_golang/back_end/` | `domain/back_end/base/spec-directory.md` | 后端 |
| `futty_golang/front_end/` | `domain/front_end/base/spec-directory.md` | 前端 |
| `futty_golang/ios_app/` | `domain/ios_app/base/spec-directory.md` | iOS |
| `futty_golang/minigame/` | `domain/minigame/base/spec-directory.md` | 小游戏 |
| `futty_golang/scripts/` | — | 脚本 |
| `futty_golang/sql/` | — | SQL |
| `agents/` | — | Skill 与 command |
| `workflow/` | — | 门禁 CLI |

各端 `spec-directory.md` 新增一节「落盘路径表（机器可读）」，两列「落点」「说明」，初版覆盖该端现有全部一级子目录：

| 端 | 落点 |
|----|------|
| back_end | `futty_golang/back_end/actions/`、`application/`、`conf/`、`infra/`、`projects/`，文件 `main.go`、`go.mod`、`go.sum`（表里每行写全路径） |
| front_end | `futty_golang/front_end/snow_world/`、`drama_walker/`、`drama_operations/` |
| ios_app | `futty_golang/ios_app/cotton_candy/`、`snow_baby/`、`fetal_movement/`、`gldrama/` |
| minigame | `futty_golang/minigame/`（整个 Cocos 工程，编辑器维护的文件不再细分） |

**判定规则**（`layoutIssue`）：路径归一化与现在相同（解析成相对仓库根的路径，去掉 `futty_golang/` 前缀；表里的路径同样去前缀后比较）。先匹配顶层表；命中的行有「下级路径表」时，还必须匹配该表的某一行。不匹配时原因仍为 `<路径> 不在知识库允许的落盘目录`（下级表不匹配时在后面加括号写出表文件）。表文件缺失或解析不出行时原因为 `知识库落盘路径表缺失或无法解析: <文件>`。两条分包规则（禁止 `back_end/service/`、`dal/` 只能在 `repo/` 下）保留在代码里不变。仓库根之外的绝对路径仍直接放行（现有行为，`self-test` 依赖它）。

---

## 6. 详细设计

### 6.1 模块与关键函数

| 模块 | 关键导出 | 说明 |
|------|----------|------|
| `evaluate.ts` | `docSha256`、`humanReviewGap`、`parseEnv`、`remoteDefaultBranch`、`crReportVerdict`、`blockerLines`、`deployGap`（已有） | 只加 `export` 和小范围抽取：`opinionBlockers` 改为 `blockerLines(section).length`；`checkCrReport` 改为调用 `crReportVerdict` 后取 `ok`、`reason`；`deployGap` 里的默认分支识别抽成 `remoteDefaultBranch`。返回值与原函数逐项相同 |
| `kb.ts` | `readMarkdownTable(file, headingKeyword)`、`loadLayoutTable(root)`、`layoutVerdict(root, norm)`、`mapToSubdomain(root, input)`、`kbLookup(root, input)` | 只依赖 `fs`、`path`，不依赖 `evaluate.ts`，避免循环引用 |
| `review.ts` | `reviewApprove(root, dir, kind, reviewer)`、`crRange(root, dir, branch?)`、`crApprove(root, dir, group?)` | 返回报告对象，不直接打印 |
| `context.ts` | `renderContext(input)`、`writeContext(root, dir, report?)` | `renderContext` 是纯函数，`rd_new.ts` 复用它生成十段「未开始」的初始文件 |
| `rd_new.ts` | `rdNew(root, opts)` | 分类表经 `kb.ts` 读；写文件前完成全部校验，任一失败不写 |
| `deploy.ts` | `deploy(root, dir, message?)` | git 调用用 `worktree.ts` 导出的 `run`、`tryRun`；顺序由 `submodulePaths(root)` 决定 |
| `stage_map.ts` | `loadStageMap(root)`、`validateStageMap(root, data)`、`renderStageMapMd(data, stage?)` | |
| `types.ts` | `CLI_COMMANDS` 与各命令报告类型 | `GateReport` 不改 |
| `cli.ts` | 新增分支：`deploy`、`review-approve`、`context`、`rd-new`、`kb-lookup`、`cr-range`、`cr-approve`、`print-stages --map` | 打印 JSON 到 stdout、可读文本与「下一动作:」到 stderr；报告成功 0，拒绝 2，异常 1 |

### 6.2 改动点与影响面

下表列出全部改动点。「现有流程」「现有功能」两列写受影响的流程和功能，没有写「无」。每个有影响的改动点在 `test-cases.md` 至少有一条 Case 点名该流程或功能。

| 编号 | 改动点（文件） | 功能 | 影响面 | 影响的现有流程 | 影响的现有功能 |
|------|----------------|------|--------|----------------|----------------|
| C01 | `workflow/src/evaluate.ts`：导出并抽取 `docSha256`、`humanReviewGap`、`parseEnv`、`remoteDefaultBranch`、`crReportVerdict`、`blockerLines` | F01、F02、F03、F08、F09 | evaluate.ts 内部；`status`、`next`、`worktree-clean`（经 `deployGap`）都走这些函数 | 十段门禁评估（`status`/`next`）：行为必须不变 | 需求评审、技术评审、代码评审、部署段的判定结果 |
| C02 | `workflow/src/evaluate.ts`：`layoutIssue` 改为调用 `kb.ts` 的 `layoutVerdict`，删除 `LAYOUT_PREFIXES` | F07 | 代码段判定；ai-workbench 跑门禁时的 `status` 结果 | 代码段的落盘检查 | 已有 RD 的 `code=` 判定；`GET /snow/delivery/detail?run=1`、`POST /snow/delivery/gate/run` 的门禁结果 |
| C03 | `workflow/src/kb.ts`（新增） | F06、F07、F04 | 新文件；被 C02、C08 调用 | 无（影响记在 C02、C08） | 无 |
| C04 | `doc/knowledge/main/spec-directory-structure.md`：新增 §7.1 落盘路径表 | F07 | 只加一节，原有条文不改 | 代码段的落盘检查（真源改为本表） | 无 |
| C05 | `doc/knowledge/domain/back_end/base/spec-directory.md`、`domain/front_end/base/spec-directory.md`、`domain/ios_app/base/spec-directory.md`、`domain/minigame/base/spec-directory.md`：各加一节路径表 | F07 | 只加一节，原有条文不改 | 代码段的落盘检查（下级路径表） | 无 |
| C06 | `workflow/src/review.ts`（新增） | F02、F08、F09 | 新文件；写评审文件和 `cr.json` | 需求评审、技术评审通过后的写文件步骤；代码评审写 `cr.json` 的步骤（由手写改为命令） | `humanReviewGap`、`checkCr` 对评审文件与 `cr.json` 的校验（格式不变，已有文件不重写） |
| C07 | `workflow/src/context.ts`（新增） | F03 | 新文件；重写 `workflow-context.md` | 主 Agent 每段结束更新 `workflow-context.md` 的收工步骤 | 已有 `workflow-context.md` 里人写的「本轮」「工作树」「开发分支」 |
| C08 | `workflow/src/rd_new.ts`（新增） | F04 | 新文件；在 `doc/rd/<分类>/` 下建目录 | 需求澄清段建目录、分配编号 | `rd-index.md` 与分类索引的人工确认登记（命令不写） |
| C09 | `workflow/src/deploy.ts`（新增） | F01 | 新文件；对两个仓库执行 git 提交与推送 | 部署段 | `deployGap` 部署段判定；`worktree-clean` 的合入检查 |
| C10 | `workflow/src/stage-map.json`、`workflow/src/stage_map.ts`（新增） | F05 | 新文件 | 无 | `print-stages` 无参数输出（必须逐字节不变） |
| C11 | `workflow/src/cli.ts`：注册新命令、`print-stages --map`、`usage()` 增加新命令 | F01～F09 | 所有 CLI 调用方 | 所有调用 CLI 的流程（`status`、`next`、`worktree-init`、`worktree-clean`、`reset-retry`） | `status`/`next` 的 JSON 字段与 stderr 行格式；ai-workbench 门禁详情与运行门禁对 CLI 输出的解析 |
| C12 | `workflow/src/types.ts`：新增 `CLI_COMMANDS` 和报告类型 | F01～F09 | 只加类型和常量 | 无 | 无（`GateReport` 不改） |
| C13 | `workflow/src/worktree.ts`：给 `run`、`tryRun`、`submodulePaths` 加 `export` | F01、F08 | 只加 export | 无 | `worktree-init`、`worktree-clean`（行为不变） |
| C14 | `workflow/src/self_test.ts`：新增用例 | F13 | 自测 | 改 `workflow/` 时跑 `self-test` 的流程 | 已有自测用例（全部保留） |
| C15 | `futty_golang/scripts/start_all.sh`：新增 `doctor` 子命令与帮助行 | F10 | 只加一个 case 分支和函数 | 自动化测试段 `deploy_local=` 启动失败后的排查 | `start`、`stop`、`status`、`health`、`rebuild`、`logs` 等现有子命令（不变） |
| C16 | `agents/skills/local-deployer/SKILL.md`：精简为命令速查和排查表 | F11 | Skill 文本 | 自动化测试段本地部署与排查 | 命令速查（保留）；已有 `deploy_local=` 写法（不变） |
| C17 | `agents/skills/workflow-stage-map/SKILL.md`：删对照表全文，改为调用 `print-stages --map` | F05 | Skill 文本 | 查询阶段对照表 | 无 |
| C18 | `agents/skills/delivery-workflow/SKILL.md`、`agents/skills/delivery-workflow/references/rd-docs.md`：§3.0、§3.1 第 2 条、§3.2 第 1/3/5/8/9/10 条、rd-docs §1/§2 改为调用 `rd-new`、`review-approve`、`context`、`cr-range`、`cr-approve`、`deploy`、`doctor` | F12 | Skill 文本 | 十段各段的手工步骤（开 RD、评审写入、上下文更新、代码评审、部署） | 十段通过条件的文字（不变） |
| C19 | `agents/skills/knowledge-aware/SKILL.md` §2、§3.1；`agents/skills/project-layout/SKILL.md` §3.2 第 2 条：逐级向上查找改为调用 `kb-lookup` | F12 | Skill 文本 | 代码段写代码前读规范 | 无 |
| C20 | `agents/skills/project-code-review/SKILL.md` §0、§3.1、§4：固定点与 diff 改为 `cr-range`，写 `cr.json` 改为 `cr-approve` | F12 | Skill 文本 | 代码评审段 | 无 |
| C21 | `futty_golang/front_end/snow_world/src/pages/DramaStudio/DramaBoard.tsx`：「全部入队渲染」里 `last` 从看板状态 `p`（`DramaProject \| null`）改为 `shotAction` 返回类型或 `null`；循环只对状态不是 `success`/`skipped` 的镜头调用 `shotAction`（`action: 'enqueue'`）；仅当至少一次入队、`last` 非空时才 `apply(last)` | 存量编译修复 | 只改这一份页面的「全部入队渲染」处理函数；`apply`/`load`/轮询不变；使 `snow_world` 的 `tsc -b` 能通过。有行为变化：全部镜头已是 `success` 或 `skipped` 时，原先 `last` 仍是看板状态 `p`，`apply(p)` 因没有 `error_code === 0` 会误报「操作失败」；现在不调用 `apply`，不再误报，看板仍靠 2 秒轮询刷新。仍有待入队镜头时，仍用最后一次 `shotAction` 的返回刷新看板 | 短剧制作台 `/drama/:id` 的「全部入队渲染」 | 全部镜头已成功或已跳过时，点「全部入队渲染」不再把看板状态当成失败结果、不再误报「操作失败」 |
| C22 | `futty_golang/front_end/snow_world/src/pages/InteractiveNovel/NovelEditor.tsx`：`normalizeDoc` 里节点默认字段改成先展开 `...{ speaker_id: '', …, unlock_bgm: false }`，再 `...n`，再补 `effects`、`choices`。字段名和默认值与改前相同，展开顺序仍是默认字段在前、节点数据覆盖 | 存量编译修复 | 只改这一处对象字面量的写法，让 `tsc` 通过；`normalizeDoc` 的运行结果与改前相同。打开 `/novels/:id`、保存、刷新后的节点字段不因这次改动变化 | 无 | 无 |
| C23 | `futty_golang/front_end/snow_world/src/pages/Recommend/Recommend.tsx`：详情组件 `Detail` 补上原先缺失的 `item`（`RecItem \| null`）和 `cards`（`RecCard[]`）两个 `useState`，请求逻辑与渲染仍用这两个名字 | 存量编译修复 | 只补这两个 state。有行为变化：打开 `/recommend/item/:id` 时，原先 `Detail` 读写未声明的 `item`/`cards`，抛 `ReferenceError`，详情无法渲染；现在详情能挂载，请求返回后展示物品卡片（标题、类目、标签、在架状态、「喜欢」）和「看了又看」列表 | 从推荐首页或卡片点进 `/recommend/item/:id` 查看物品详情 | 推荐详情页展示物品信息与「看了又看」；打开该地址不再因缺少 state 崩溃 |

`workflow.env` 的 `code=` 写 `workflow/`、`agents/`、`futty_golang/scripts/` 下的文件（C01～C03、C06～C20），以及 C21～C23 的三份 `front_end/snow_world/src/pages/` 页面。C21～C23 落在前端目录规范 `domain/front_end/base/spec-directory.md` 的 `src/pages/`，页面路径与 `domain/front_end/drama/drama_maker/base/manifest-codebase.md`（DramaStudio、InteractiveNovel）、`domain/front_end/snow_world/portal/base/manifest-codebase.md`（Recommend）一致。C04、C05 在 `doc/` 下，`doc/` 不是 `code=` 的合法落点（F07 兼容要求），这两处由代码评审和 TC-F07-03 覆盖。

### 6.3 关键技术细节

1. **兼容（需求 §2.4.4）**：`status`、`next` 的代码路径只动 C01、C02；C01 是纯抽取，C02 的初版路径表复现现有集合。`print-stages` 无参数分支不动。新命令全部是新分支，不改已有分支。
2. **幂等**：`review-approve`、`cr-approve` 只依赖当前文件内容，重复执行写出相同字节；`context` 在评估结果不变时只有「更新时间」变化；`rd-new` 第二次执行同一编号必拒；`deploy` 成功后重跑每步都是空操作，退出码 0。
3. **原子写**：`review-approve`、`cr-approve`、`context`、`rd-new` 写文件都先写同目录临时文件再 `rename`，校验全部通过后才写，失败不留半成品。
4. **git 安全**：`deploy` 只用 `git push origin <分支>` 与 `git push origin <分支>:<默认分支>`，不加 `--force`；`commit` 前检查改动路径，出现 `.env*` 或 `data.conf` 指向的数据目录就停。所有 git 调用设 `GIT_TERMINAL_PROMPT=0`，并沿用 `localEnv()` 的 `NO_PROXY`。
5. **工作树一致**：所有命令用 `findRepoRoot(dir)` 定仓库根，在工作树里读写的是工作树自己的文件和知识库；`deploy` 不 checkout 默认分支。
6. **`doctor` 与 `set -e`**：`start_all.sh` 开头有 `set -e`，`doctor` 里每项检查用 `if ...; then` 或 `|| true` 收集结果，最后统一按失败计数退出。
7. **R-1 快照**：改动前对 `doc/rd/*/RD*/`（不含本 RD）逐个跑 `status`，把 stdout JSON 存到 `/tmp/rd004-r1/before/`；改动后存到 `after/`，逐个比较每段 `state`、`reason`。会走到自动化测试段的 RD（例如 `drama_walker/RD008`、`RD009`）的 `status` 会执行它们的 `deploy_local=` 并重启 drama_walker 服务，比对前确认本地可以重启。

### 6.4 分组、依赖与实现顺序

**分组：一组。** 依赖关系：

| 功能 | 依赖 |
|------|------|
| F07 | C01 的抽取（`layoutIssue` 在 evaluate.ts 内改动）；C03 `kb.ts` 的表格解析 |
| F06 | `kb.ts`（与 F07 同文件） |
| F02、F08、F09 | C01 导出的 `docSha256`、`humanReviewGap`、`parseEnv`、`remoteDefaultBranch`、`crReportVerdict`；C13 |
| F03 | C01（`evaluate`） |
| F04 | F03 的 `renderContext`；`kb.ts` 的表格解析（读分类表 2） |
| F01 | C01（`deployGap`、`parseEnv`、`remoteDefaultBranch`）；C13 |
| F05 | F01～F09 的命令名（`stage-map.json` 引用它们，校验要求命令存在） |
| F10 | 无 |
| F11 | F10（Skill 改为调用 `doctor`） |
| F12 | F01～F09 的命令名与参数；F10（`delivery-workflow` §3.2 第 9 条写「`deploy_local=` 失败先跑 `doctor`」） |
| F13 | F01～F09 的实现 |

F10、F11 本身和 CLI 无代码依赖，但 F12 修改的 `delivery-workflow` 引用 `doctor`，F12 又依赖全部 CLI 命令，所以 F10、F11 与其他功能连在同一条依赖链上，不能拆成独立组。另外拆组会要求分组工作树、分组评审 `cr-<组名>.json` 和分组测试报告，对两处小改动不划算。

C21～C23 与 F01～F13 没有代码依赖，但三者必须一起改完，`npm --prefix futty_golang/front_end/snow_world run build` 才能通过，自动化测试段的 `deploy_local=` 才跑得下去。它们与本 RD 共用同一条 `feat-workflow-cli`，不另拆一组。

**实现顺序**（同一分支 `feat-workflow-cli`，workspace 与 `futty_golang` 同名）：

1. 改代码前做 R-1「改动前」快照，并记录 `print-stages` 无参数输出和现有 `self-test` 结果。
2. C01、C13：抽取和导出，跑现有 `self-test` 全部 PASS。
3. C04、C05、C03（路径表解析部分）、C02：加路径表，`layoutIssue` 改读表，删除 `LAYOUT_PREFIXES`；跑 R-1「改动后」比对。
4. C03（`kb-lookup` 部分）：F06。
5. C06：F02、F08、F09。
6. C07、C08：F03，然后 F04。
7. C09：F01。
8. C10、C12、C11：F05 和全部命令注册。
9. C15、C16：F10、F11。
10. C17～C20：F05 的 Skill 精简与 F12。
11. C14：F13 用例随第 2～8 步逐步补齐，这一步补全并跑 `self-test`、`npx tsc --noEmit -p tsconfig.json`、R-1 最终比对。
12. C21、C22、C23：同一组内修 snow_world 三份页面的存量 tsc 报错，再跑 `npm --prefix futty_golang/front_end/snow_world run build`。

---

## 7. 关键技术细节与风险

| # | 风险 | 影响 | 应对 |
|---|------|------|------|
| 1 | 路径表口径和 `LAYOUT_PREFIXES` 不一致，已有 RD 判定变化 | 违反「已有 RD 评估结果不变」 | 路径表初版照抄现有集合；端级表覆盖现有一级子目录；R-1 比对一条不同就不合入 |
| 2 | 有人把路径表改坏，代码段全部失败 | 门禁误判 | 解析失败的原因点名表文件；`self-test` 校验真实知识库表能解析且覆盖顶层八项 |
| 3 | `deploy` 在真实远端把半成品推进默认分支 | 默认分支被污染 | 合并冲突先 `--abort` 再停；只快进推送；`verify` 用 `deployGap` 复核；自测只在本地裸仓库夹具里跑 |
| 4 | `review-approve` 在人没通过时被调用 | 评审形同虚设 | 必须显式 `--reviewer`，不提供默认值；`delivery-workflow` 写明只在人明确通过后由主 Agent 调用 |
| 5 | `context` 覆盖人写内容 | 丢失「本轮」记录 | 「本轮」到文件末尾逐字节保留；TC-F03-02 逐字节比较 |
| 6 | `manifest-domain.md` 表格措辞变化导致 `kb-lookup` 映射不到 | 子 Agent 拿不到规范列表 | 映射不到时退出码 2 并说明，不猜；`self-test` 用真实知识库断言 drama_walker 映射 |
| 7 | 自动化测试段 `tests/be.py` 让后端对本 RD 跑 `status`，`status` 又执行本 RD 的 `test_be=`，形成递归 | 测试挂起 | `tests/be.py` 跑门禁只针对停在需求澄清段的 `RD002-ai-coding-workbench`，不对 RD004 跑门禁；脚本「使用说明」写明 |
| 8 | Skill 精简丢失排查经验 | 本地起不来时无从下手 | `local-deployer` 保留排查表；只删被 `doctor` 替代的手工命令块 |

---

## 8. 测试方案

### 8.1 前端测试（浏览器）

浏览器测试分两类：验证 `/ai-coding` 工作台在 CLI 改动后展示不变；验证 C21、C23 两处有行为变化的存量编译修复。C22 运行结果不变，不单列交互步骤；编译是否通过由 `deploy_local=` 里的 `npm --prefix futty_golang/front_end/snow_world run build` 覆盖。前置：`bash futty_golang/scripts/start_all.sh start-be --rebuild` 与 `start-fe` 已启动（后端 :8882，作品墙前端 :5173，见 `doc/knowledge/base/manifest-codebase.md` §4；路由 `/ai-coding`、`/drama/:id`、`/recommend/*` 见 `front_end/snow_world/src/App.tsx`）。

关键操作流程（`/ai-coding` 回归，保持原步骤）：

1. 浏览器打开 `http://127.0.0.1:5173/ai-coding`，确认 RD 列表加载，无报错提示。
2. 在列表点 `RD002-ai-coding-workbench`，查看门禁详情：阶段列表、当前阶段、下一动作有内容。
3. 点「跑门禁」按钮，等待「执行中…」结束：页面不出现「跑门禁失败」；阶段列表与下一动作刷新；门禁原始输出区域能看到十段阶段名和「下一动作:」。
4. 在列表点 `RD004-workflow-cli`，只查看门禁详情（不点跑门禁，避免在自动化测试段对本 RD 递归执行测试），确认标题、功能编号 F01～F13 与阶段列表展示正常。
5. 与改动前同样操作的截图比较：区块、字段、阶段名称和顺序一致。

关键操作流程（C21、C23 行为变化）：

6. 打开 `http://127.0.0.1:5173/drama`，进入一个分镜表里镜头状态全部为 `success` 或 `skipped` 的项目（`/drama/:id`）。点「全部入队渲染」，等按钮从忙碌恢复。页面顶部不出现「操作失败」；分镜表仍在，镜头状态不变。
7. 打开 `http://127.0.0.1:5173/recommend`。若列表为空，先到「物品」页上架一件物品再回首页。点一件物品标题，进入 `/recommend/item/<id>`。页面不白屏、控制台无 `ReferenceError`；物品标题可见，「看了又看」标题可见；有相似结果时列出卡片。

### 8.2 后端测试（HTTP 用例与 CLI 用例）

HTTP 接口测试脚本：`tests/be.py`（Python 标准库 `urllib.request`）。用法：`python3 doc/rd/ai-workbench/RD004-workflow-cli/tests/be.py --base http://127.0.0.1:8882`。脚本对返回参数做断言：外层 `error_code`、`error_msg`；正向用例断言 `gate_raw` 里 CLI JSON 的 `workflow` 与 `stages` 为十段且顺序一致、每段 `state` 属于「通过 / 未通过 / 未开始」、`next_action` 非空、stderr 有十个阶段行和「下一动作:」行、未全部通过时有 `exit status 2`；反向用例断言 400 与错误文案，且响应里没有 `stages`、`gate_raw`（CLI 未被执行）。标准输出是测试报告：先总结，后逐条明细；有用例未通过时退出码 1。

#### 8.2.1 HTTP 用例表

每个受影响接口至少一条正向、一条反向。

| 编号 | 变更 | 方向 | 方法 路径 | 测试场景 | 断言 |
|------|------|------|-----------|----------|------|
| BE-01 | 修改 | 正向 | GET /snow/delivery/detail | `id=RD004-workflow-cli`，不带 `run`：现有功能静态详情不受影响 | `error_code=0`；`id` 相同；`workflow` 等于 Go 侧七段；`feature_ids` 含 F01～F13；`documents.requirement=true`；无 `gate_raw` |
| BE-02 | 修改 | 正向 | GET /snow/delivery/detail | `id=RD002-ai-coding-workbench&run=1`：执行 CLI `status` | `error_code=0`；`gate_raw` 的 JSON 十段名称和顺序与 CLI 一致，`state` 合法，`next_action` 非空；有十个阶段行和「下一动作:」；未全部通过时含 `exit status 2`；响应 `stages`、`next_action` 非空 |
| BE-03 | 修改 | 反向 | GET /snow/delivery/detail | 不带 `id` | `error_code=400`，`error_msg` 含「id 非法」；无 `stages` |
| BE-04 | 修改 | 反向 | GET /snow/delivery/detail | `id=../etc&run=1`（路径穿越） | `error_code=400`，`error_msg` 含「id 非法」；无 `gate_raw` |
| BE-05 | 修改 | 反向 | GET /snow/delivery/detail | `id=RD999-not-exist&run=1`（目录不存在） | `error_code=400`，`error_msg` 含「需求目录不存在」；无 `gate_raw` |
| BE-06 | 修改 | 正向 | POST /snow/delivery/gate/run | JSON body `{"id":"RD002-ai-coding-workbench"}` | 断言同第二条；且十段 `name`、`state` 与第二条用例的 CLI 结果一致 |
| BE-07 | 修改 | 正向 | POST /snow/delivery/gate/run | body 为空，`id` 放在 query | `error_code=0`；`gate_raw` 的 JSON 为十段且顺序一致 |
| BE-08 | 修改 | 反向 | POST /snow/delivery/gate/run | body `{}`、无 query | `error_code=400`，`error_msg` 含「id 非法」；无 `gate_raw` |
| BE-09 | 修改 | 反向 | POST /snow/delivery/gate/run | body `{"id":"rd002"}`（格式不符） | `error_code=400`，`error_msg` 含「id 须为 RDxxx-name 目录名」 |

#### 8.2.2 CLI 用例表（F13 self-test）

CLI 命令的正向、反向用例写进 `workflow/src/self_test.ts`，在临时目录和本地裸仓库夹具里跑，输出 `PASS`/`FAIL` 行，任一 FAIL 退出码非 0。编号用 `CLI-`。

| 编号 | 命令 | 方向 | 场景 | 断言（来自需求 AC） |
|------|------|------|------|----------------------|
| CLI-01 | deploy | 正向 | 夹具 workspace + futty_golang 子模块，`deploy=` 先写 `.` 后写 `futty_golang`，两边各有一个未提交改动 | 退出码 0；`repos[0].repo=futty_golang`；两个远端默认分支都包含开发分支；随后 `evaluate` 部署段「通过」（AC-F01-01） |
| CLI-02 | deploy | 反向 | 远端默认分支与开发分支改同一行 | 退出码 2；`failed.repo`、`failed.step=fetch-merge`、`conflict_files` 含该文件；远端默认分支提交号不变；workspace 没有执行（AC-F01-02） |
| CLI-03 | deploy | 反向 | `deploy=` 的开发分支写 `main` | 退出码 2；提示不能是默认分支；远端无变化（AC-F01-03） |
| CLI-04 | review-approve | 正向 | 需求文档已通过的样例目录，评审人 `glstr` | 文件内容为 approved、`reviewer=glstr`、`comments=[]`、`sha256` 等于独立计算的文件 sha256；`evaluate` 需求评审「通过」；改一个字后变「未通过」且原因含「须重新人工确认」（AC-F02-01、02） |
| CLI-05 | review-approve | 反向 | 不传评审人；传「待定」；文档不存在 | 退出码 2；评审文件不存在或内容未变（AC-F02-03） |
| CLI-06 | context | 正向 | 停在需求评审的样例；旧文件「本轮」写自定义文字、「开发分支」写 `feat-x` | 进展表十行与 `evaluate` 的 `state` 一一对应；「下一步」等于 `next_action`；上下文文件只列存在的文件；「本轮」段与 `feat-x` 逐字节相同；`.gate-attempts.json` 前后相同（AC-F03-01～03） |
| CLI-07 | context | 反向 | `--report` 的 `dir` 指向另一个需求目录 | 退出码 2；`workflow-context.md` 字节不变 |
| CLI-08 | rd-new | 正向 | 临时根下 `doc/rd/ai-workbench/` 已有 `RD001-a`、`RD003-b`，短名 `demo` | 退出码 0；新建 `RD004-demo/` 三份文件，`clarification.md` 五节留空、技术评审与工作树「关闭」；输出有同步清单；`rd-index.md` 字节不变（AC-F04-01） |
| CLI-09 | rd-new | 反向 | 指定已占用编号；分类 `foo`；短名 `Demo_X` | 三种情况退出码 2；目录树前后完全相同（AC-F04-02） |
| CLI-10 | print-stages --map | 正向 | 用真实 `stage-map.json` | 校验通过；行覆盖十段与「开工」「十段通过后」「任意阶段」；每行有命令、Skill、知识库文档（AC-F05-01） |
| CLI-11 | print-stages | 正向 | 不带参数 | 输出与改动前记录的字节相同（AC-F05-02） |
| CLI-12 | print-stages --map | 反向 | 临时副本里写一个不存在的 Skill 名 | `validateStageMap` 报出该 Skill 名（AC-F05-03） |
| CLI-13 | kb-lookup | 正向 | `futty_golang/back_end/projects/drama_walker/` 下的路径 | 分包规范为 drama_walker 的 `base/spec-code-packaging.md`；目录规范为 `main/spec-directory-structure.md` 与 `domain/back_end/base/spec-directory.md`；接口、数据规范在 `domain/back_end/base/`（AC-F06-01、02） |
| CLI-14 | kb-lookup | 反向 | `doc/foo.md` | 退出码 2，原因含映射不到子域（AC-F06-03） |
| CLI-15 | 落盘检查 | 正向 | 夹具知识库表完整，`code=` 指向 `futty_golang/minigame/` 下文件 | 代码段「通过」 |
| CLI-16 | 落盘检查 | 反向 | 夹具顶层表删掉 `minigame/` | 代码段「未通过」，原因含「不在知识库允许的落盘目录」（AC-F07-01） |
| CLI-17 | cr-range | 正向 | 开发分支比默认分支多 2 个提交 | `merge_base` 等于 `git merge-base` 结果；按 `range` 的 `git log` 恰好 2 个提交（AC-F08-01） |
| CLI-18 | cr-range | 反向 | 开发分支不存在 | 退出码 2，原因点名分支 |
| CLI-19 | cr-approve | 正向 | 三节齐全，写「无阻塞性问题」 | 退出码 0；`cr.json` 内容固定；`evaluate` 代码评审「通过」（AC-F09-01） |
| CLI-20 | cr-approve | 反向 | 含「严重程度：阻塞」一行；删掉「对现有系统的影响」一节 | 退出码 2；输出阻塞行或缺的节；`cr.json` 不存在或未变（AC-F09-02、03） |

`start_all.sh doctor` 是 Bash 子命令，不进 `self-test`，按 TC-F10-01、TC-F10-02 手工执行。

### 8.3 全局回归

| 编号 | 回归项 | 通过标准 |
|------|--------|----------|
| R-1 | 已有 RD 门禁结果不变 | §6.3 第 7 条的前后快照逐个比对完全一致 |
| R-2 | CLI 自测 | `npx --yes tsx workflow/src/cli.ts self-test` 退出码 0 |
| R-3 | 类型检查 | `workflow/` 下 `npx tsc --noEmit -p tsconfig.json` 无报错 |
| R-4 | 原有命令 | `status`、`next`、`worktree-init`、`worktree-clean`、`reset-retry`、`print-stages`（无参数）行为不变，已有自测全部 PASS |
| R-5 | 本地部署 | `start_all.sh status`、`health` 正常；已有 `deploy_local=` 不用改 |

---

## 9. 部署 & 发布方案

- 发布方式：十段门禁通过后由 `deploy` 命令自己合入（先 `futty_golang` 的 `master`，后 workspace 的 `main`）。本 RD 交付期间 `deploy` 尚未合入默认分支，部署段可以用本分支上的新命令，也可以按旧步骤手工执行，判定都以 `deployGap` 为准。
- 无灰度，无配置项，无数据迁移。
- 回滚：`git revert` 本 RD 的合入提交；评审文件、`cr.json`、`workflow-context.md` 格式没变，旧 CLI 仍能读。

## 10. 监控 & 报警

不适用。本地 CLI 与脚本，没有常驻服务。失败通过退出码和 stdout JSON 的 `reason` / `failed` 暴露。

## 11. 任务拆解

| 子任务 | 交付物 | 对应 F |
|--------|--------|--------|
| T1 改动前快照（R-1、`print-stages`、`self-test`） | `/tmp/rd004-r1/before/` | F07、F05 |
| T2 evaluate.ts 抽取与 worktree.ts 导出 | C01、C13 | F01、F02、F03、F08、F09 |
| T3 知识库路径表 + `kb.ts` + `layoutIssue` 读表 | C02～C05 | F07 |
| T4 `kb-lookup` | C03 | F06 |
| T5 `review-approve`、`cr-range`、`cr-approve` | C06 | F02、F08、F09 |
| T6 `context`、`rd-new` | C07、C08 | F03、F04 |
| T7 `deploy` | C09 | F01 |
| T8 `stage-map.json`、`print-stages --map`、命令注册 | C10～C12 | F05 |
| T9 `start_all.sh doctor`、`local-deployer` 精简 | C15、C16 | F10、F11 |
| T10 Skill 改为调用命令 | C17～C20 | F05、F12 |
| T11 `self-test` 用例补全，R-1～R-5 | C14 | F13 |
| T12 修 DramaBoard「全部入队渲染」的类型与全部镜头已成功时的误报 | C21 | 存量编译修复 |
| T13 修 NovelEditor `normalizeDoc` 的 tsc 写法，运行结果不变 | C22 | 存量编译修复 |
| T14 给 Recommend 详情补 `item`/`cards` state，打开 `/recommend/item/:id` 不再崩溃 | C23 | 存量编译修复 |

## 12. 参考 & 链接

### 12.1 本项目内链

- 需求：[requirement.md](./requirement.md)、[clarification.md](./clarification.md)
- 测试 Case：[test-cases.md](./test-cases.md)；HTTP 脚本：[tests/be.py](./tests/be.py)
- 门禁规范：[spec-ai-delivery.md](../../../knowledge/main/spec-ai-delivery.md)、[spec-workflow-tech.md](../../../knowledge/main/spec-workflow-tech.md)
- 目录规范：[spec-directory-structure.md](../../../knowledge/main/spec-directory-structure.md)、[back_end](../../../knowledge/domain/back_end/base/spec-directory.md)、[front_end](../../../knowledge/domain/front_end/base/spec-directory.md)、[ios_app](../../../knowledge/domain/ios_app/base/spec-directory.md)、[minigame](../../../knowledge/domain/minigame/base/spec-directory.md)、[scripts](../../../knowledge/base/spec-directory-scripts.md)
- 前端页面清单：[drama_maker 前端](../../../knowledge/domain/front_end/drama/drama_maker/base/manifest-codebase.md)、[portal](../../../knowledge/domain/front_end/snow_world/portal/base/manifest-codebase.md)、[snow_world 路由](../../../knowledge/domain/front_end/snow_world/base/manifest-codebase.md)
- 存量编译修复页面：`futty_golang/front_end/snow_world/src/pages/DramaStudio/DramaBoard.tsx`、`futty_golang/front_end/snow_world/src/pages/InteractiveNovel/NovelEditor.tsx`、`futty_golang/front_end/snow_world/src/pages/Recommend/Recommend.tsx`
- 知识库规范：[spec-knowledge.md](../../../knowledge/spec-knowledge.md)；领域划分：[manifest-domain.md](../../../knowledge/main/manifest-domain.md)；项目代码清单：[manifest-codebase.md](../../../knowledge/base/manifest-codebase.md)
- 现有实现：`workflow/src/cli.ts`、`evaluate.ts`、`worktree.ts`、`self_test.ts`、`types.ts`；`futty_golang/scripts/start_all.sh`；`futty_golang/back_end/projects/ai-workbench/service/delivery/delivery.go`、`handler/delivery/delivery.go`；`futty_golang/back_end/application/snow_world/router.go`

### 12.2 外部链接

无。

---

## 变更记录

| 日期 | 版本 | 修改人 | 变更内容 |
|------|------|-------|---------|
| 2026-12-27 | v0.1 | glstr | 初稿：F01～F13 映射；架构图与时序图；六处方案对比；一处架构变更（落盘真源移到知识库）；CLI 命令与两个受影响 HTTP 接口；文件数据格式；二十个改动点及影响面；一组实现顺序；HTTP 与 CLI 用例表 |
| 2026-12-29 | v0.2 | glstr | 用户决定一并修 snow_world 存量 tsc：§1 勾上前端；新增 C21～C23 与影响面；实现顺序仍一组并补第 12 步；§8.1 补 DramaBoard、Recommend 浏览器操作并保留 `/ai-coding` 回归；§11 补 T12～T14。HTTP 接口结论不变：仍是只受 CLI 输出影响的两个现有接口 |
