# AI 交付（仓库级规则）

Agent 把需求从文档做到合入主干时，遵守本页。本页是项目工作流规范，放在 `main/`。工作台页面、Skill 管理、第二大脑的领域说明见 [后端 ai-workbench](../domain/back_end/snow_world/ai-workbench/index-domain-back_end-snow_world-ai-workbench.md) 与 [前端 ai-workbench](../domain/front_end/snow_world/ai-workbench/index-domain-front_end-snow_world-ai-workbench.md)。术语以 [manifest-concepts.md](./manifest-concepts.md) §4 为准。入口见 [index-knowledge.md](../index-knowledge.md)。

## 1. 真源

只有 **Delivery CLI**（`workflow`）判定每个 **Delivery Gate** 是否通过。推进 **RD** 可以用 Skill、`/ai-coding` 工作台或 Scratch Work，但 `/ai-coding` 静态预览、Go 未执行命令的摘要、Agent 自述都不算 **All Passed**。不采用「页面显示通过即通过」，也不让页面和 CLI 同时作为判定依据，防止没跑真实测试和就绪检查的进度被当成通过。

**All Passed** 表示开发分支已推到远端并合入默认分支，不等于生产已发布。

## 2. 默认入口

0. 先确认环境就绪：开新需求或续跑之前，在主工作区跑 `npx --yes tsx workflow/src/cli.ts worktree-init <RD<NNN>-<短名>>`。独立工作树默认关闭，满足任一条才开启：需求澄清的 `## 工作树` 写明开启；主工作区已经有其他需求在跑（主工作区或 `futty_golang` 在别的需求分支上，或有别的需求目录的未提交改动）。不开启时输出 `required=false`，在主工作区继续。开启时在 `<workspace 同级>/workspace-worktrees/feat-<短名>` 建工作树，workspace 与子模块 `futty_golang` 同时建并切到同名分支 `feat-<短名>`，`data/` 与 `.local/` 用软链接共享主工作区那份，主工作区里这个需求目录的未提交内容一并搬进去；之后所有修改都在工作树里进行，不改主工作区。`next` 发现本该在工作树里的需求还在主工作区时退出码为 3、`env_ready=false`，不累计重试次数；已全部通过的需求不受此限。
1. 已有 **RD** 目录：先读该目录的 `workflow-context.md`（进展和下一步要读的上下文文件）。没有就在本回合按 delivery-workflow §3.0 建一份。然后跑 `npx --yes tsx workflow/src/cli.ts next <需求目录>`，做 JSON 里 `next_action` 指向的阶段。该阶段通过后自动做下一段，直到某段失败或十段都通过。失败时看 `cause_stage`（与 `rewind_to` 相同），从导致失败的那一段重新执行，通过后自动进入后续阶段。文件和 CLI 不一致时以 CLI 为准，并改写该文件。回合结束前用最新 CLI 结果更新它。该文件是续跑入口，不是门禁真源。
2. 还没有 RD：从需求澄清开始，按 delivery-workflow 的 `references/rd-docs.md` 开目录，先写需求澄清，再据此写需求文档。需求评审人工通过之前不写技术文档。
3. 生成自动化 case（后端用例表、`tests/be.py`、前端自动化脚本）之前，必须先读 poteto-mode 的 Verification，以及 `principle-test-behavior-not-implementation`、`principle-prove-it-works`。断言调用方看得到的请求、返回和外部副作用，预期来自需求，并且每条 case 能对真实 HTTP 或真实页面重跑。迷路再用 **Ask Matt**；要实跑证据或剧本再用 **Poteto Mode**。Skill 不能代替 CLI。
4. 整条工作流在一个**主 Agent** 里执行。主 Agent 只跑 CLI、维护 `workflow-context.md` 并判断下一步；除需求评审和技术评审外，每一段新建一个**子 Agent** 去做，只给本段需要的文件和规则，不给整段聊天记录。需求评审由主 Agent 把文档交给人，人可以提意见并要求修改，人明确通过之前不进入下一段，Agent 不得代写 approved。技术评审默认关闭；只有需求澄清写明开启时，才同样交给人确认。子 Agent 按固定格式返回结果、改动文件、自查、问题和怀疑有问题的前序阶段。主 Agent 先跑 `next`：本段未通过就按 `cause_stage` 新建子 Agent 重做；本段通过但子 Agent 指出前序阶段有问题且核对属实，就从那一段重做；同一问题重做一次仍在，或 `needs_human=true`，就停下来问人。子 Agent 不跑 `next`，除部署段外不提交、不推送。只有代码段多组且组间无依赖时，每组一个子 Agent 并行。细节见 delivery-workflow §3.6。

5. 需求文档、技术文档、代码三段读取和使用知识库时，分别按 [spec-workflow-requirement.md](./spec-workflow-requirement.md)、[spec-workflow-tech.md](./spec-workflow-tech.md)、[spec-workflow-coding.md](./spec-workflow-coding.md) 执行。三份规范要求的清单和架构文档更新，在十段都通过后与勾选 `progress.md` 同一步完成，一起合入默认分支。

操作细节见 Skill [delivery-workflow](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/delivery-workflow/SKILL.md)。

## 3. RD 与 Scratch Work

| 层 | 路径 | 角色 |
|----|------|------|
| **RD** | `doc/rd/<分类>/RD…/` | 正式交付真源（四件套 + `workflow-context.md` + `workflow.env` / `cr.json`） |
| **Scratch Work** | `.scratch/<feature>/` | 单次 Agent 施工（spec / tickets / wayfinder），可丢弃 |

Scratch 结论须人确认后再并回 RD。禁止用 Scratch 票冒充门禁通过。Tracker 约定见 [docs/agents/issue-tracker.md](../../../futty_golang/docs/agents/issue-tracker.md)。

## 4. 十段门禁

顺序短路：需求澄清 → 需求文档 → 需求评审 → 技术文档 → 技术评审 → 执行方案 → 代码 → 代码评审 → 自动化测试 → 部署。前一段未通过，后一段是「未开始」。需求评审必须人工明确通过，不能自动进入下一段。技术评审默认关闭，澄清未写明开启时本段直接通过；只有澄清写明开启时，才必须人工明确通过。部署只在前面各段都通过之后执行。

同一阶段第 1 次未通过：CLI 写出原因，并给出导致失败的阶段 `cause_stage`。从那一段重新执行，通过后自动进入后续阶段。需求评审或技术评审有未关闭意见时，原因分别是需求文档或技术文档。缺 `cr-report.md` 或 `cr.json` 的原因是代码评审本身；报告里的阻塞意见、`blocking` 非空、或测试报出行为未通过，原因是代码；脚本缺用例或报告格式不对，原因是技术文档。不要默认退回紧挨着的上一段。同一阶段以同一原因连续第 2 次仍未通过：停止自动重做，人工决定从哪一段重新开始（`next` 的 `needs_human=true`）。人工重开前执行 `reset-retry <需求目录>` 清掉 `.gate-attempts.json`。`status` 只查看，不累计次数。

| 阶段    | 通过条件                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 需求澄清  | 有 `clarification.md`，并写明需求提出人、修改背景、修改的项目、修改的具体内容和边界。任一项为空、「待定」或「待补充」即未通过。技术评审写在澄清里：没写或写关闭即关闭，只有写明开启才开启。工作树同样写在澄清的 `## 工作树` 里，默认关闭 |
| 需求文档  | 基于已通过的需求澄清写 `requirement.md`。有验收、功能编号，以及**用户动线**和一张动线图（mermaid `flowchart`）。功能列表涉及前端时，还要有对应的原型图和交互图。原型图是实际页面的示意图，标出各前端模块及其功能，禁止用流程图                                                                                                                                                                                                                                                                                                                                                                                                               |
| 需求评审  | 人看过 `requirement.md`。有意见就改文档再看。人明确通过后才写 `requirement-review.json`：`status=approved`、`reviewer` 为人名、`comments` 为空、`sha256` 对应当前需求文档。文档改过则旧评审失效。Agent 不得代写 approved |
| 技术文档  | 覆盖每个功能编号。**整体架构**含架构图（mermaid `flowchart`/`graph`）和功能流程时序图（`sequenceDiagram`）。另有**详细设计**：写清前后端落点、关键技术细节与风险，并列出全部改动点。每个改动点写影响面；影响现有流程或现有功能的要标明，没有则写「无」。功能点多、且不是一条总依赖链时，按依赖关系聚成多组。有依赖的功能点必须在同一组，组内写清依赖关系和实现顺序。组与组之间不互相依赖。`test-cases.md` 为每个有现有影响的改动点至少写一条 Case。有多个方案时对比优劣并写明最终选择。**接口**有请求参数、返回参数和示例，并标明新增或修改。**数据模型**含索引和相关查询语句。**测试方案**含前端浏览器操作的关键流程。**后端测试**列出全部用例：每个新增接口、每个修改接口都有正向 case 和反向 case。写用例表和 `tests/be.py` 之前先读 §2 第 3 步的 poteto skill。HTTP 接口测试脚本（`tests/be.py`，Python，脚本内写使用说明）在本阶段落盘，包含全部用例编号，并发起请求、对返回参数做断言。本阶段不执行脚本 |
| 技术评审  | 默认关闭，需求澄清未写明开启时本段直接通过。澄清写明开启时，人看过 `tech-design.md`。有意见就改文档再看。人明确通过后才写 `tech-review.json`，字段与需求评审相同，`sha256` 对应当前技术文档。文档改过则旧评审失效。Agent 不得代写 approved |
| 执行方案  | `progress.md` 按每个 F 分组，组内有 `- [ ]` / `- [x]`。写文档阶段不把 F 勾成完成                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 代码    | 只有一组时开 `feat-<短名>`：开启了工作树就直接在工作树里写（workspace 与 `futty_golang` 已在该分支上），未开启就在主工作区切到该分支。多组且组之间没有依赖时，每组跑 `worktree-init feat-<短名>-<组名> --from feat-<短名>` 建自己的工作树，同时实现，只改本组改动点。禁止在默认分支上改代码；开启了工作树时禁止在主工作区改代码。分支名和工作树路径写入 `workflow-context.md`。然后按 knowledge-aware 与 project-layout 读知识库正文。目录规范读 `main`，`futty_golang` 子目录再读 `domain/<端>/base/spec-directory.md`（sql 读 `domain/back_end/base/spec-directory-sql.md`，scripts 读 `base/spec-directory-scripts.md`）。后端架构规范和代码分包读 `domain/back_end/base/`。代码分包、代码规范、函数流程：从当前子域的 `base/` 逐级向上找，用最近的那份。`workflow.env` 的 `code=` 路径存在，且能在刚读到的规范里指出对应小节；路径文件名必须出现在技术文档的设计里。对不上就停，不自造目录                                                                                                                                                                                                                       |
| 代码评审  | 使用 **project-code-review**。先写 `cr-report.md`，包含代码实现的全部功能、对现有系统的影响、代码 CR 意见。意见无阻塞项时写明「无阻塞性问题」，并自动写入 `cr.json`：`{"status":"approved","skill":"code-review","blocking":[]}`，然后进入下一段。有阻塞意见则不写 approved，先改代码再评。多组时另有 `cr-<组名>.json`。`cr_skip=1` 仅存量                                                                                                                                                                                                                                                                                         |
| 自动化测试 | 先按 local-deployer 重新编译前后端并启动本地服务：`workflow.env` 的 `deploy_local=` 直接复用 `futty_golang/scripts/start_all.sh`，在测试前执行，退出非 0 则不跑测试（编译错误归代码，启动问题归自动化测试）。然后通过脚本测试。多组时每组单独自测，报告落盘 `tests/report-<组名>.txt`，`workflow.env` 用 `groups=` 列组名。`test_fe=` 与 `test_be=` 各自指向已落盘脚本，并真实执行到退出码 0。`test_be=` 指向技术文档阶段的 Python HTTP 脚本，且脚本包含全部 `BE-` 用例。前端脚本覆盖设计里的浏览器操作流程，后端脚本覆盖 HTTP 接口并对返回参数断言。后端标准输出是测试报告：总结在前（全部用例的总数、通过数、未通过数），明细在后（每条含名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。失败原因写在命令输出里，CLI 带回 `原因:` 和 `test_report`                                                  |
| 部署    | 在开发分支所在的工作区（开启了工作树就在工作树里）先做 `futty_golang` 再做 `workspace`：提交（workspace 带上子模块新指针），`git merge origin/<默认分支>`，`git push -u origin <开发分支>`，再 `git push origin <开发分支>:<默认分支>` 快进合入（`futty_golang` 是 master，`workspace` 是 main）。工作树里不切默认分支，它已在主工作区检出。`workflow.env` 为每个改过的仓库写 `deploy=<仓库路径> <开发分支>`。CLI 检查远端有该分支、本地没有未推送的提交、远端默认分支已包含它。合并冲突的原因是代码。这不是生产发布 |

`progress.md` 的 F 勾选：十段 All Passed 之后再勾，同样提交并合入默认分支。改 Delivery CLI 本身时，用 `test_fe=` / `test_be=` 跑 `self-test`。

开启了工作树的需求，完成后清理本地工作树：回到主工作区跑 `npx --yes tsx workflow/src/cli.ts worktree-clean <RD<NNN>-<短名>>`。CLI 先检查每个仓库的工作树没有未提交的改动、开发分支已推到远端且合入默认分支，再删除子模块工作树、workspace 工作树和本地开发分支；`data/`、`.local/` 只删软链接。检查不过退出码为 2，`problems` 列出原因。需求放弃时加 `--force`：直接丢弃工作树，保留本地分支。

## 5. 工作台

`/ai-coding` 只展示状态并触发 CLI（如 `POST /snow/delivery/gate/run`）。实现落在 `projects/ai-workbench` 与前端工作台页面，领域边界见 `domain/back_end/snow_world/ai-workbench/base/manifest-codebase.md`。
