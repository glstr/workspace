# RD004 项目进度

对照 [requirement.md](./requirement.md) v0.1 §4.2（F01～F13）与 [tech-design.md](./tech-design.md) v0.2 §6.2（改动点 C01～C23）、§6.4（分组与实现顺序）、§11（任务拆解）拆成可单独验收的小需求。  
统计日：2026-12-30。完成标记只认仓库里已经落地的代码或已经写完的文档，计划写了但没落地的不算完成。

## 总览

| 项 | 数量 |
|----|------|
| 小需求合计 | **71** |
| 已完成 | **67** |
| 未完成 | **4** |
| 完成率 | **94%**（67/71） |

标记：`[x]` 已完成，`[ ]` 未完成。每条末尾括号写对应的改动点编号（C..）和验收依据（AC / CLI 用例 / 回归项）。

## 分组与实现顺序

分组：一组（tech-design §6.4，全部功能在一条依赖链上；C21～C23 与 F01～F13 没有代码依赖，但必须一起改完 `snow_world` 的 `run build` 才能通过，共用同一条分支，不另拆一组）。workspace 与 `futty_golang` 都用分支 `feat-workflow-cli`。

按 tech-design §6.4 的实现顺序，下面各节的任务按这个顺序做：

| 步骤 | 任务 | 改动点 |
|------|------|--------|
| 1 | P1 改动前快照 | — |
| 2 | P2～P6 抽取与导出 | C01、C13 |
| 3 | A1～A8 路径表与读表的落盘检查（F07） | C04、C05、C03、C02 |
| 4 | B1～B2 知识库查找（F06） | C03 |
| 5 | C1～C2、D1～D2、E1～E2 评审证据（F02、F08、F09） | C06 |
| 6 | G1～G3（F03），然后 H1～H3（F04） | C07、C08 |
| 7 | J1～J4 部署（F01） | C09 |
| 8 | K1～K4 对照表数据与输出（F05），以及各组的命令注册 B3、C3、D3、E3、G4、H4、J5 | C10、C12、C11 |
| 9 | L1～L4（F10）、M1（F11） | C15、C16 |
| 10 | K5（F05 的 Skill 精简）、N1～N9（F12） | C17～C20 |
| 11 | Q1～Q10 自测补全与回归（F13）；用例随第 2～8 步逐步补，本步补全 | C14 |
| 12 | S1～S3 存量编译修复（T12～T14），然后 `npm --prefix futty_golang/front_end/snow_world run build` | C21、C22、C23 |

## 0. 前置与共用改动（6/6）

tech-design §6.3 第 7 条、§6.4 第 1～2 步。F01、F02、F03、F08、F09 依赖这些导出；只做抽取，`status`、`next` 行为不变。

- [x] P1 改动前快照：对 `doc/rd/*/RD*/`（不含 RD004）逐个跑 `status`，stdout JSON 存到 `/tmp/rd004-r1/before/`；记录 `print-stages` 无参数输出和现有 `self-test` 结果（R-1、AC-F05-02 的基线）
- [x] P2 `workflow/src/evaluate.ts`：导出 `docSha256`、`humanReviewGap`、`parseEnv`（C01）
- [x] P3 `workflow/src/evaluate.ts`：把 `deployGap` 里的默认分支识别抽成 `remoteDefaultBranch(repo)` 并导出，`deployGap` 改为调用它，返回值逐项不变（C01）
- [x] P4 `workflow/src/evaluate.ts`：从 `checkCrReport` 抽出 `crReportVerdict(dir)`、`blockerLines(section)` 并导出；`opinionBlockers` 改为 `blockerLines(section).length`，`checkCrReport` 改为调用 `crReportVerdict` 取 `ok`、`reason`，判定口径不变（C01）
- [x] P5 `workflow/src/worktree.ts`：给 `run`、`tryRun`、`submodulePaths` 加 `export`，`worktree-init`、`worktree-clean` 行为不变（C13）
- [x] P6 跑现有 `self-test` 全部 PASS（C01、C13；R-4）

## 1. 机器可读路径表与读表的落盘检查 F07（6/8）

tech-design §3.3.1、§3.4、§5.2。落盘检查的真源从 `LAYOUT_PREFIXES` 移到知识库路径表。

- [ ] A1 `doc/knowledge/main/spec-directory-structure.md`：新增 `### 7.1 落盘路径表（机器可读）`，八行与现有 `LAYOUT_PREFIXES` 一致，四个端行的「下级路径表」指向各端 `spec-directory.md`；原有条文不改（C04；AC-F07-03）
- [x] A2 `doc/knowledge/domain/back_end/base/spec-directory.md`：新增「落盘路径表（机器可读）」一节，覆盖 `actions/`、`application/`、`conf/`、`infra/`、`projects/` 和文件 `main.go`、`go.mod`、`go.sum`，每行写全路径（C05；AC-F07-03）
- [x] A3 `doc/knowledge/domain/front_end/base/spec-directory.md`：新增路径表，覆盖 `snow_world/`、`drama_walker/`、`drama_operations/`（C05；AC-F07-03）
- [x] A4 `doc/knowledge/domain/ios_app/base/spec-directory.md`：新增路径表，覆盖 `cotton_candy/`、`snow_baby/`、`fetal_movement/`、`gldrama/`（C05；AC-F07-03）
- [x] A5 `doc/knowledge/domain/minigame/base/spec-directory.md`：新增路径表，一行 `futty_golang/minigame/`（C05；AC-F07-03）
- [x] A6 新建 `workflow/src/kb.ts` 的路径表部分：`readMarkdownTable(file, headingKeyword)`、`loadLayoutTable(root)`、`layoutVerdict(root, norm)`；先匹配顶层表，命中带下级表的行时还须匹配下级表；表缺失或解析不出行时原因为 `知识库落盘路径表缺失或无法解析: <文件>`；只依赖 `fs`、`path`（C03）
- [x] A7 `workflow/src/evaluate.ts`：`layoutIssue` 改为调用 `layoutVerdict`，删除 `LAYOUT_PREFIXES`；不匹配原因仍为 `<路径> 不在知识库允许的落盘目录`；两条分包规则和仓库根之外绝对路径放行保持不变（C02；AC-F07-01、AC-F07-02）
- [ ] A8 改动后快照存到 `/tmp/rd004-r1/after/`，与 `before/` 逐个比对每段 `state`、`reason`，一条不同就修到一致（C02；R-1、AC-C-01）

## 2. 知识库查找命令 kb-lookup F06（3/3）

tech-design §4.1.6。

- [x] B1 `workflow/src/kb.ts`：新增 `mapToSubdomain(root, input)`，解析 `main/manifest-domain.md` 表 2～表 7「代码」列，展开「<前缀> 下的 A、B」，取最长前缀匹配；只命中一级领域时映射到 `domain/<端>/`；映射不到返回原因，不猜（C03；AC-F06-03）
- [x] B2 `workflow/src/kb.ts`：新增 `kbLookup(root, input)`，输出 index（根到子域各级索引及各级 `base/` 索引）、spec（目录、接口、数据规范固定不可覆盖；分包、代码规范、函数流程从子域 `base/` 逐级向上取最近一份）、manifest（各级 `base/` 清单及项目级 `base/`）（C03；AC-F06-01、AC-F06-02）
- [x] B3 `workflow/src/cli.ts`：注册 `kb-lookup <代码路径|子域>`，stdout JSON，成功退出码 0，映射不到退出码 2（C11）

## 3. 评审写入命令 review-approve F02（3/3）

tech-design §4.1.2。

- [x] C1 新建 `workflow/src/review.ts` 的 `reviewApprove(root, dir, kind, reviewer)`：`requirement` 写 `requirement-review.json`，`tech` 写 `tech-review.json`；用 `docSha256` 算当前文档 sha256，内容 `{"status":"approved","reviewer","comments":[],"sha256"}`，2 空格缩进、末尾换行；先写临时文件再 `rename`；写后调用 `humanReviewGap` 自检；已有评审文件按当前文档重写（C06；AC-F02-01、AC-F02-02）
- [x] C2 `reviewApprove` 拒绝路径：评审人为空或「待定」、对应文档不存在时退出码 2，不写文件，`reason` 写明原因（C06；AC-F02-03）
- [x] C3 `workflow/src/cli.ts`：注册 `review-approve <需求目录> requirement|tech --reviewer <人名>`，不提供默认评审人（C11）

## 4. 代码评审比较基点与 diff 范围 cr-range F08（3/3）

tech-design §4.1.7。

- [x] D1 `workflow/src/review.ts`：新增 `crRange(root, dir, branch?)`，仓库与开发分支取 `deploy=`；没有时取 `code=` 路径所在仓库，分支取 `--branch`，再没有用 `branchFor`；先 `git fetch -q origin`（失败不阻断），默认分支用 `remoteDefaultBranch`，无远端时退回本地默认分支（C06）
- [x] D2 `crRange` 输出每个仓库的 `merge_base`（`git merge-base <默认分支> <开发分支>`）、`range`、`commits`、`files`、`diff_cmd`、`dirty`；分支不存在或开发分支是默认分支时退出码 2 并点名分支（C06；AC-F08-01）
- [x] D3 `workflow/src/cli.ts`：注册 `cr-range <需求目录> [--branch <开发分支>]`（C11）

## 5. cr.json 写入命令 cr-approve F09（3/3）

tech-design §4.1.8。判定口径与门禁 `checkCrReport` 一致。

- [x] E1 `workflow/src/review.ts`：新增 `crApprove(root, dir, group?)`，调用 `crReportVerdict`；缺 `cr-report.md`、缺三节任一节或某节为空、「代码CR意见」有阻塞行、未写「无阻塞性问题」时退出码 2，输出缺的节或阻塞行原文，`cr.json` 不写不改（C06；AC-F09-02、AC-F09-03）
- [x] E2 `crApprove` 通过时原子写 `cr.json`（给了 `--group` 写 `cr-<组名>.json`），内容固定 `{"status":"approved","skill":"code-review","blocking":[]}`，重复执行字节相同（C06；AC-F09-01）
- [x] E3 `workflow/src/cli.ts`：注册 `cr-approve <需求目录> [--group <组名>]`（C11）

## 6. workflow-context.md 生成命令 context F03（4/4）

tech-design §3.3.3、§4.1.3。

- [x] G1 新建 `workflow/src/context.ts` 的纯函数 `renderContext(input)`：按 `delivery-workflow` §3.0 模板渲染头部 7 行、「进展」十行（`state`、`reason`）、「上下文文件」表；新建时「工作树」「开发分支」写「无，主工作区」「无」；供 `rd_new.ts` 复用（C07）
- [x] G2 `context.ts` 的 `writeContext(root, dir, report?)`：没有 `--report` 时用 `evaluate(..., { runCommands: true, recordRetry: false })`；有 `--report` 时读该 JSON，`dir` 与目标目录不同则退出码 2、文件不变；「需要人工」按 `needs_human` 或首个未通过阶段是需求评审、技术评审判定（C07；AC-F03-01、CLI-07）
- [x] G3 保留规则：旧文件「工作树」「开发分支」逐字保留；`## 本轮` 到文件末尾逐字节保留；不认识的 `##` 节放在「上下文文件」与「本轮」之间；「上下文文件」只列实际存在的文件并保留旧说明；不读不写 `.gate-attempts.json`；原子写（C07；AC-F03-02、AC-F03-03）
- [x] G4 `workflow/src/cli.ts`：注册 `context <需求目录> [--report <JSON 文件>]`（C11）

## 7. 开 RD 命令 rd-new F04（4/4）

tech-design §3.3.5、§4.1.4。

- [x] H1 新建 `workflow/src/rd_new.ts` 的 `rdNew(root, opts)`：经 `kb.ts` 读 `spec-directory-structure.md` 表 2 作分类白名单；短名校验 `^[a-z0-9]+(-[a-z0-9]+)*$`；扫 `doc/rd/<分类>/RD*` 用 `^RD(\d{3})-` 取最大编号加一，3 位补零，没有就是 `001`（C08）
- [x] H2 `rdNew` 拒绝路径：目标目录已存在、`--no` 指定的编号被占用、分类不在表 2、短名非法时退出码 2；全部校验在写文件前完成，不新建、不覆盖任何文件（C08；AC-F04-02）
- [x] H3 `rdNew` 产出：`clarification.md` 骨架（五节留空，`## 技术评审` / `关闭`，`## 工作树` / `关闭`）、`rd-RD<NNN>-<短名>-index.md`（rd-docs §2 第 1 条格式）、`workflow-context.md`（复用 `renderContext`，十段「未开始」）；分类缺 `<分类>-index.md` 时补建；输出 `index_sync`，不写 `rd-index.md` 和已有分类索引；`--dry-run` 不写任何文件（C08；AC-F04-01）
- [x] H4 `workflow/src/cli.ts`：注册 `rd-new <分类> <短名> --title <中文名> [--no <NNN>] [--summary <一句话>] [--dry-run]`（C11）

## 8. 部署命令 deploy F01（5/5）

tech-design §3.3.4、§4.1.1。

- [x] J1 新建 `workflow/src/deploy.ts` 的 `deploy(root, dir, message?)`：读全部 `deploy=`，按 `submodulePaths(root)` 排成子模块（`futty_golang`）在前、`.` 在后，与书写顺序无关；没有 `deploy=` 时退出码 2 提示先写（C09）
- [x] J2 步骤 `check-branch`、`commit`：当前分支须等于 `deploy=` 的开发分支且不是默认分支；有改动但没给 `--message`、或改动含 `.env*` 与数据目录文件即停；workspace 一并提交子模块新指针（C09；AC-F01-03）
- [x] J3 步骤 `fetch-merge`、`push-branch`、`push-default`：合并冲突时记录 `git diff --name-only --diff-filter=U` 的文件，`git merge --abort` 后停；推送不加 `--force`，非快进即停；任一步失败后面的仓库不执行，`failed` 点名仓库、步骤、文件（C09；AC-F01-02）
- [x] J4 步骤 `verify` 调用 `deployGap(repo, 开发分支, true)`；所有 git 调用设 `GIT_TERMINAL_PROMPT=0` 并沿用 `localEnv()` 的 `NO_PROXY`；全程不 checkout 默认分支，工作树里同样可用（C09；AC-F01-01）
- [x] J5 `workflow/src/cli.ts`：注册 `deploy <需求目录> [--message <提交说明>]`（C11）

## 9. 阶段对照表数据化 F05（5/5）

tech-design §3.3.2、§4.1.5、§5.2。

- [x] K1 `workflow/src/types.ts`：新增 `CLI_COMMANDS` 和各命令报告类型，`GateReport` 不改（C12）
- [x] K2 新建 `workflow/src/stage-map.json`：`rows` 覆盖十段与「开工」「十段通过后」「任意阶段」，每行有命令、Skill、知识库文档；附 `commands`、`skills`、`kb` 的用法、场景、功能（C10；AC-F05-01）
- [x] K3 新建 `workflow/src/stage_map.ts`：`loadStageMap`、`validateStageMap`（阶段集合、命令在 `CLI_COMMANDS` 里、Skill 的 `SKILL.md` 存在、知识库路径存在）、`renderStageMapMd`（C10；AC-F05-03）
- [x] K4 `workflow/src/cli.ts`：新增 `print-stages --map [--stage <阶段名>] [--md]`，无参数分支不动、输出逐字节不变；`usage()` 增加全部新命令，分发用 `CLI_COMMANDS`；`status`、`next` 的 JSON 字段和 stderr 行格式不变（C11；AC-F05-01、AC-F05-02、AC-C-02）
- [x] K5 `agents/skills/workflow-stage-map/SKILL.md`：删除阶段对照表全文，改为调用 `print-stages --map`（C17；AC-F05-04）

## 10. 本地部署环境自检 start_all.sh doctor F10（4/4）

tech-design §4.1.9。

- [x] L1 `futty_golang/scripts/start_all.sh`：新增 `doctor` 子命令，检查 `go version` 不低于 `back_end/go.mod` 的 `go` 指令，`node -v` 主版本不低于 `NODE_MIN_MAJOR`（18），`npm -v` 存在（C15）
- [x] L2 `doctor` 端口检查：8882、8764、5173、8883、8884、8885、8886、5174、5175；被本项目服务以外的进程占用为 FAIL 并写进程与 PID，被本项目服务占用为 PASS 并注明（C15；AC-F10-02）
- [x] L3 `doctor` 配置与权限检查：`back_end/conf/snow.conf` 和三个前端 `package.json` 可读；`start_all.sh` 有执行权限且 `bash -n` 通过；`bin/`、`log/` 可写（C15）
- [x] L4 `doctor` 输出与兼容：每项一行 `[PASS]` / `[FAIL]`，末行汇总；在 `set -e` 下用 `if` 或 `|| true` 收集，任一失败退出 1；不启动、不停止服务；`show_help` 加 `doctor` 一行，其他子命令不变（C15；AC-F10-01、AC-C-03、R-5）

## 11. local-deployer 精简 F11（1/1）

- [x] M1 `agents/skills/local-deployer/SKILL.md`：精简为命令速查和排查表；`go version`、`node -v`、`lsof`、`ls -la conf`、`bash -n` 等手工检查块改为调用 `start_all.sh doctor`；保留排查表和现有 `deploy_local=` 写法（C16；AC-F11-01）

## 12. 相关 Skill 改为调用新命令 F12（8/9）

不改任何一段的门禁通过条件，需求评审、技术评审仍须人明确通过。

- [x] N1 `agents/skills/delivery-workflow/SKILL.md` §3.0、§3.1 第 2 条：手工重写 `workflow-context.md` 改为调用 `context`（C18）
- [x] N2 `agents/skills/delivery-workflow/SKILL.md` §3.2 第 1 条与 `agents/skills/delivery-workflow/references/rd-docs.md` §1、§2：手工分配编号、建目录改为调用 `rd-new`，总索引仍等人确认后登记（C18）
- [x] N3 `agents/skills/delivery-workflow/SKILL.md` §3.2 第 3、5 条：手算 sha256 改为调用 `review-approve`，写明只在人明确通过后由主 Agent 调用（C18）
- [x] N4 `agents/skills/delivery-workflow/SKILL.md` §3.2 第 8 条：diff 范围改为 `cr-range`，写 `cr.json` 改为 `cr-approve`（C18）
- [x] N5 `agents/skills/delivery-workflow/SKILL.md` §3.2 第 9 条：写明 `deploy_local=` 失败先跑 `start_all.sh doctor`（C18）
- [x] N6 `agents/skills/delivery-workflow/SKILL.md` §3.2 第 10 条：部署 git 步骤改为调用 `deploy`（C18）
- [ ] N7 核对 `delivery-workflow` 改动后十段通过条件的文字与改动前一致（C18；AC-F12-01）
- [x] N8 `agents/skills/knowledge-aware/SKILL.md` §2、§3.1 与 `agents/skills/project-layout/SKILL.md` §3.2 第 2 条：逐级向上查找改为调用 `kb-lookup`（C19；AC-F12-01）
- [x] N9 `agents/skills/project-code-review/SKILL.md` §0、§3.1、§4：固定点与 diff 改为 `cr-range`，写 `cr.json` 改为 `cr-approve`（C20；AC-F12-01）

## 13. self-test 覆盖新命令 F13（9/10）

tech-design §8.2.2、§8.3。用例写进 `workflow/src/self_test.ts`，在临时目录和本地裸仓库夹具里跑，已有用例全部保留。

- [x] Q1 `workflow/src/self_test.ts`：CLI-01 部署成功且 `futty_golang` 先于 workspace、CLI-02 合并冲突即停、CLI-03 拒绝默认分支（C14；AC-F01-01～03）
- [x] Q2 `workflow/src/self_test.ts`：CLI-04 评审写入后通过、改一个字后失效，CLI-05 拒绝无评审人、「待定」、文档不存在（C14；AC-F02-01～03）
- [x] Q3 `workflow/src/self_test.ts`：CLI-06 进展表与评估一致、「本轮」与 `feat-x` 逐字节保留、`.gate-attempts.json` 不变，CLI-07 `--report` 目录不一致拒绝（C14；AC-F03-01～03）
- [x] Q4 `workflow/src/self_test.ts`：CLI-08 已有 `RD001-a`、`RD003-b` 时分配 `RD004-demo`，CLI-09 占用编号、分类 `foo`、短名 `Demo_X` 三种拒绝且目录树不变（C14；AC-F04-01、AC-F04-02）
- [x] Q5 `workflow/src/self_test.ts`：CLI-10 真实 `stage-map.json` 校验通过，CLI-11 `print-stages` 无参数输出与基线相同，CLI-12 不存在的 Skill 名被报出（C14；AC-F05-01～03）
- [x] Q6 `workflow/src/self_test.ts`：CLI-13 drama_walker 路径取最近的分包规范、不可覆盖规范固定，CLI-14 `doc/foo.md` 映射不到退出码 2（C14；AC-F06-01～03）
- [x] Q7 `workflow/src/self_test.ts`：CLI-15 `minigame/` 落点通过，CLI-16 删掉 `minigame/` 后未通过；另断言真实知识库路径表能解析且覆盖顶层八项（C14；AC-F07-01）
- [x] Q8 `workflow/src/self_test.ts`：CLI-17 多 2 个提交时 `merge_base` 与 `range` 正确，CLI-18 分支不存在退出码 2（C14；AC-F08-01）
- [x] Q9 `workflow/src/self_test.ts`：CLI-19 无阻塞写入 `cr.json` 且代码评审通过，CLI-20 阻塞行与缺节拒绝、`cr.json` 不变（C14；AC-F09-01～03）
- [ ] Q10 最终回归：`self-test` 退出码 0（R-2、R-4、AC-F13-01）；`workflow/` 下 `npx tsc --noEmit -p tsconfig.json` 无报错（R-3）；R-1 最终比对一致；`start_all.sh status`、`health` 正常（R-5）

## 14. 存量编译修复（3/3）

用户决定在本 RD 修 `futty_golang/front_end/snow_world/` 三份已有页面的存量 tsc 报错，否则自动化测试段的 `deploy_local=` 会因 `npm --prefix futty_golang/front_end/snow_world run build` 退出 2。本节对应 tech-design v0.2 的 C21～C23、§6.4 第 12 步、§11 的 T12～T14，**不属于 F01～F13**，也不塞进上面任一 F 分组。三处须一起改完，`run build` 才能通过。

- [x] S1 `futty_golang/front_end/snow_world/src/pages/DramaStudio/DramaBoard.tsx`：「全部入队渲染」里 `last` 改为 `shotAction` 返回类型或 `null`；循环只对状态不是 `success`/`skipped` 的镜头调用 `shotAction`（`action: 'enqueue'`）；仅当至少一次入队、`last` 非空时才 `apply(last)`。全部镜头已是 `success` 或 `skipped` 时点「全部入队渲染」，页面不出现「操作失败」，分镜表仍在、镜头状态不变（T12；C21；TC-R-08）
- [x] S2 `futty_golang/front_end/snow_world/src/pages/InteractiveNovel/NovelEditor.tsx`：`normalizeDoc` 里节点默认字段改为先展开 `...{ speaker_id: '', …, unlock_bgm: false }`，再 `...n`，再补 `effects`、`choices`；字段名和默认值与改前相同；打开 `/novels/:id`、保存、刷新后的节点字段不因这次改动变化；该文件不再触发 tsc 报错（T13；C22）
- [x] S3 `futty_golang/front_end/snow_world/src/pages/Recommend/Recommend.tsx`：详情组件 `Detail` 补上原先缺失的 `item`（`RecItem | null`）和 `cards`（`RecCard[]`）两个 `useState`，请求逻辑与渲染仍用这两个名字。打开 `/recommend/item/<id>` 不白屏、控制台无 `ReferenceError`，物品标题和「看了又看」可见。S1～S3 都改完后，`npm --prefix futty_golang/front_end/snow_world run build` 退出码 0（T14；C23；TC-R-09）

## 已完成明细

| 编号 | 完成依据 |
|------|----------|
| P1 | `/tmp/rd004-r1/before/` 有 31 份 RD 的 `status` JSON；另有 `/tmp/rd004-r1/print-stages.before.txt`、`selftest.before.txt`、`pass.before`。快照不在仓库里 |
| P2 | `workflow/src/evaluate.ts` 导出 `docSha256`、`humanReviewGap`、`parseEnv` |
| P3 | `workflow/src/evaluate.ts` 导出 `remoteDefaultBranch`；`deployGap` 调用它 |
| P4 | `workflow/src/evaluate.ts` 导出 `crReportVerdict`、`blockerLines` |
| P5 | `workflow/src/worktree.ts` 导出 `run`、`tryRun`、`submodulePaths` |
| P6 | 最近一次 `next` 的 `test_be` 跑完 `self-test`，输出 `self-test 通过`；`/tmp/rd004-r1/pass.before` 里改动前的 PASS 标签全部还在 |
| A2 | `doc/knowledge/domain/back_end/base/spec-directory.md` §3 落盘路径表 |
| A3 | `doc/knowledge/domain/front_end/base/spec-directory.md` §4 落盘路径表 |
| A4 | `doc/knowledge/domain/ios_app/base/spec-directory.md` §3 落盘路径表 |
| A5 | `doc/knowledge/domain/minigame/base/spec-directory.md` §2 落盘路径表 |
| A6 | `workflow/src/kb.ts` 的 `readMarkdownTable`、`loadLayoutTable`、`layoutVerdict` |
| A7 | `workflow/src/evaluate.ts` 的 `layoutIssue` 调用 `layoutVerdict`；`workflow/src` 无 `LAYOUT_PREFIXES` |
| B1 | `workflow/src/kb.ts` 的 `mapToSubdomain` |
| B2 | `workflow/src/kb.ts` 的 `kbLookup` |
| B3 | `workflow/src/cli.ts` 注册 `kb-lookup` |
| C1 | `workflow/src/review.ts` 的 `reviewApprove` |
| C2 | `reviewApprove` 拒绝空评审人、「待定」、缺文档 |
| C3 | `workflow/src/cli.ts` 注册 `review-approve` |
| D1 | `workflow/src/review.ts` 的 `crRange` |
| D2 | `crRange` 输出 `merge_base`、`range`、`commits`、`files`、`diff_cmd`、`dirty` |
| D3 | `workflow/src/cli.ts` 注册 `cr-range` |
| E1 | `workflow/src/review.ts` 的 `crApprove` 拒绝路径 |
| E2 | `crApprove` 写入固定内容的 `cr.json` / `cr-<组名>.json` |
| E3 | `workflow/src/cli.ts` 注册 `cr-approve` |
| G1 | `workflow/src/context.ts` 的 `renderContext` |
| G2 | `workflow/src/context.ts` 的 `writeContext` |
| G3 | `writeContext` 保留「工作树」「开发分支」和 `## 本轮` 到文末 |
| G4 | `workflow/src/cli.ts` 注册 `context` |
| H1 | `workflow/src/rd_new.ts` 的 `rdNew` 读表 2、校验短名、分配编号 |
| H2 | `rdNew` 拒绝占用编号、非法分类、非法短名 |
| H3 | `rdNew` 写澄清骨架、本 RD 索引、`workflow-context.md`；`--dry-run` 不写文件 |
| H4 | `workflow/src/cli.ts` 注册 `rd-new` |
| J1 | `workflow/src/deploy.ts` 的 `deploy`，子模块在前 |
| J2 | `deploy.ts` 的 `check-branch`、`commit` |
| J3 | `deploy.ts` 的 `fetch-merge`、`push-branch`、`push-default` |
| J4 | `deploy.ts` 的 `verify` 调用 `deployGap`；git 调用设 `GIT_TERMINAL_PROMPT=0` |
| J5 | `workflow/src/cli.ts` 注册 `deploy` |
| K1 | `workflow/src/types.ts` 的 `CLI_COMMANDS` |
| K2 | `workflow/src/stage-map.json` |
| K3 | `workflow/src/stage_map.ts` 的 `loadStageMap`、`validateStageMap`、`renderStageMapMd` |
| K4 | `workflow/src/cli.ts` 的 `print-stages --map`；无参数分支仍只输出十段 JSON |
| K5 | `agents/skills/workflow-stage-map/SKILL.md` 改为调用 `print-stages --map` |
| L1 | `futty_golang/scripts/start_all.sh` 的 `run_doctor` 检查 Go / Node / npm |
| L2 | 同文件 `doctor_ports` 检查 9 个端口 |
| L3 | `run_doctor` 检查配置可读、脚本权限与 `bash -n`、`bin/` `log/` 可写 |
| L4 | `doctor` 逐项 `[PASS]`/`[FAIL]`；`start_all.sh -h` 含 `doctor` |
| M1 | `agents/skills/local-deployer/SKILL.md` 命令速查含 `doctor`，保留排查表和 `deploy_local=` 写法 |
| N1 | `agents/skills/delivery-workflow/SKILL.md` §3.0 调用 `context` |
| N2 | 同文件 §3.2 第 1 条与 `references/rd-docs.md` §1、§2 调用 `rd-new` |
| N3 | 同文件 §3.2 第 3、5 条调用 `review-approve` |
| N4 | 同文件 §3.2 第 8 条调用 `cr-range`、`cr-approve` |
| N5 | 同文件 §3.2 第 9 条写明先跑 `start_all.sh doctor` |
| N6 | 同文件 §3.2 第 10 条调用 `deploy` |
| N8 | `agents/skills/knowledge-aware/SKILL.md`、`agents/skills/project-layout/SKILL.md` 调用 `kb-lookup` |
| N9 | `agents/skills/project-code-review/SKILL.md` 调用 `cr-range`、`cr-approve` |
| Q1 | `workflow/src/self_test.ts` CLI-01～CLI-03，最近一次 `next` 全部 PASS |
| Q2 | 同文件 CLI-04、CLI-05，最近一次 `next` 全部 PASS |
| Q3 | 同文件 CLI-06、CLI-07，最近一次 `next` 全部 PASS |
| Q4 | 同文件 CLI-08、CLI-09，最近一次 `next` 全部 PASS |
| Q5 | 同文件 CLI-10～CLI-12，最近一次 `next` 全部 PASS |
| Q6 | 同文件 CLI-13、CLI-14，最近一次 `next` 全部 PASS |
| Q7 | 同文件 CLI-15、CLI-16 与顶层 8 行断言，最近一次 `next` 全部 PASS |
| Q8 | 同文件 CLI-17、CLI-18，最近一次 `next` 全部 PASS |
| Q9 | 同文件 CLI-19、CLI-20，最近一次 `next` 全部 PASS |
| S1 | `futty_golang/front_end/snow_world/src/pages/DramaStudio/DramaBoard.tsx`：跳过 `success`/`skipped`，`last` 非空才 `apply(last)` |
| S2 | `futty_golang/front_end/snow_world/src/pages/InteractiveNovel/NovelEditor.tsx`：`normalizeDoc` 先默认字段再 `...n` 再补 `effects`、`choices` |
| S3 | `futty_golang/front_end/snow_world/src/pages/Recommend/Recommend.tsx` 的 `Detail` 补 `item`、`cards`；最近一次 `next` 的 `deploy_local=` 含 `snow_world` 的 `run build` 且自动化测试通过 |

未完成：

- A1：§7.1 路径表已写入，八行与原落点集合一致。相对 `856290b` 的 diff 另有两处既有句子改写（开新需求从 `rd-workflow` 改为 `delivery-workflow`；补交付术语不写 `GLOSSARY.md`），条目要求的「原有条文不改」未满足。
- A8：`/tmp/rd004-r1/after/`（2026-12-27）与 `before/` 比对，31 个 RD 里 `drama_walker/RD008-profile-refactor` 的自动化测试、部署两段 `state`/`reason` 不一致。2026-12-30 对停在需求澄清、不会跑 `deploy_local` 的 29 个 RD 重跑 `status`，与 `before/` 全部一致。RD008、RD009 的 `status` 会执行 `stop-ch` / `start-ch --rebuild`，收尾未重跑。
- N7：需求评审、技术评审仍须人明确通过，技术评审默认关闭。§3.2 各段正文因改成命令调用而有增补，不能写成与改动前逐句一致。
- Q10：`self-test`、`tsc`、`start_all.sh status`/`health` 已核对；R-1 最终比对未做到全部一致，本条保持未完成。
