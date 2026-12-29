# RD004 交付工作流 CLI 化 — 代码评审报告

固定点：workspace `origin/main`（merge-base `856290be6ab3ec029df90b764f003aad66df5a6c`），futty_golang `origin/master`（merge-base `4acb587a4b6595c4912fd25bbe674d5cf8dc145c`），由 `cr-range` 给出。两个仓库都在 `feat-workflow-cli`，范围上 0 个提交、`dirty=true`。本轮按任务要求取未提交改动：`git diff 856290be6ab3ec029df90b764f003aad66df5a6c`、`git -C futty_golang diff 4acb587a4b6595c4912fd25bbe674d5cf8dc145c`，以及两边未跟踪文件。旧报告写于前端改动之前，本轮按当前 diff 重评，不沿用旧结论。

变更范围：`workflow.env` 的 `code=`（`workflow/src/`、`agents/skills/` 下对应 Skill、`futty_golang/scripts/start_all.sh`，以及 C21～C23 三份页面），外加技术文档点名、不进 `code=` 的五份目录规范路径表（`doc/knowledge/main/spec-directory-structure.md` 与 `domain/{back_end,front_end,ios_app,minigame}/base/spec-directory.md`）。

本轮评审了技术文档 v0.2 的 C21、C22、C23，对应文件：

- `futty_golang/front_end/snow_world/src/pages/DramaStudio/DramaBoard.tsx`
- `futty_golang/front_end/snow_world/src/pages/InteractiveNovel/NovelEditor.tsx`
- `futty_golang/front_end/snow_world/src/pages/Recommend/Recommend.tsx`

不在本次范围、不据此写意见：futty_golang 的 `.gitignore`、`GLOSSARY.md`、`front_end/snow_world/src/pages/InteractiveMap/data/`；workspace 里本轮之前就有的前序改动（`AGENTS.md`、`spec-workflow-*.md`、`manifest-concepts.md`、各 index、`rd-workflow` 删除、`spec-ai-delivery.md` / `spec-knowledge.md` 等），以及 `spec-directory-structure.md` 里 §7.1 以外的两处措辞（`rd-workflow` 改称、`GLOSSARY.md` 术语落点）。

规格：同目录 `requirement.md`（F01～F13、§2.3、§2.4.4）、`tech-design.md` v0.2（C01～C23）。规范：`main/spec-directory-structure.md`、`domain/front_end/base/spec-directory.md`、`spec-knowledge.md`、`main/spec-ai-delivery.md`、`delivery-workflow` §3.2 第 8 条，以及 `project-code-review` 的规范、安全基线。`kb-lookup`：DramaBoard、NovelEditor 映射到 `domain/front_end/drama/drama_maker`；Recommend 映射到 `domain/front_end/snow_world/portal`。两处页面路径与对应 `manifest-codebase.md` 一致，落在 `front_end/snow_world/`。

## 代码实现的功能

- **F01 `deploy <需求目录> [--message]`**（`workflow/src/deploy.ts`）：读 `deploy=`，子模块在前、workspace 在后。每个仓库依次校验开发分支、检查子模块指针（未改则跳过；改了则要求已合入子模块默认分支且主干指针不后退）、拦截 `.env` / `*.env`（放行 `workflow.env`）和数据目录、提交、`fetch` 后合并远端默认分支（冲突则 `merge --abort`）、推开发分支、快进合入默认分支、`deployGap` 自检。不用 `--force`，不 checkout 默认分支。
- **F02 `review-approve`**（`review.ts`）：按当前文档 `docSha256` 写 `requirement-review.json` / `tech-review.json`。缺评审人、评审人为「待定」、文档不存在时拒绝。
- **F03 `context`**（`context.ts`）：按 `status` 口径评估或复用 `--report`，重写进展表和上下文文件表；「工作树」「开发分支」和 `## 本轮` 到文件末尾原样保留。
- **F04 `rd-new`**（`rd_new.ts`）：分类读知识库表 2，短名正则校验，编号取分类内最大加一；冲突即停；建澄清骨架、本 RD 索引和 `workflow-context.md`；只输出 `index_sync`。
- **F05 `print-stages --map`**（`stage_map.ts`、`stage-map.json`）：加载并校验对照表。无参数 `print-stages` 仍只输出十段名称。`workflow-stage-map` Skill 改为调用这条命令。
- **F06 `kb-lookup`**（`kb.ts`）：按 `manifest-domain.md` 映射子域，列出 index、可覆盖 spec（取最近）、不可覆盖的目录/接口/数据规范，以及各级 manifest。映射不到退出码 2。
- **F07 读表落盘检查**：删除 `LAYOUT_PREFIXES`，`layoutIssue` 改读 §7.1 和四份端级路径表。表缺失时原因点名表文件。两条分包规则保留。
- **F08 `cr-range`**：输出每个仓库的 merge-base、range、提交数、文件、`diff_cmd`、`dirty`。
- **F09 `cr-approve`**：与 `checkCrReport` 同一口径；无阻塞且写明「无阻塞性问题」时写固定内容的 `cr.json`。
- **F10 `start_all.sh doctor`**：检查 Go/Node 版本、9 个端口、配置文件、脚本权限与 `bash -n`、`bin/` `log/` 可写。逐项 `[PASS]`/`[FAIL]`，不启停服务。
- **F11** `local-deployer` 精简为命令速查和排查表，手工检查改为 `doctor`。
- **F12** `delivery-workflow`、`rd-docs`、`knowledge-aware`、`project-layout`、`project-code-review` 把对应手工步骤改成调用新命令。
- **F13** `self-test` 覆盖 CLI-01～CLI-24，原有用例保留。
- **C21**（`DramaBoard.tsx`）：「全部入队渲染」里 `last` 改为 `shotAction` 返回类型或 `null`；循环跳过 `success`/`skipped`；只在至少一次入队且 `last` 非空时 `apply(last)`。全部镜头已成功或已跳过时不再把看板状态 `p` 交给 `apply`，因此不再误报「操作失败」。
- **C22**（`NovelEditor.tsx`）：`normalizeDoc` 的节点默认字段改成先展开 `...{ speaker_id: '', …, unlock_bgm: false }`，再 `...n`，再补 `effects`、`choices`。字段名和默认值与改前相同。
- **C23**（`Recommend.tsx`）：`Detail` 补上 `item`（`RecItem | null`）和 `cards`（`RecCard[]`）两个 `useState`，请求与渲染仍用这两个名字。打开 `/recommend/item/:id` 不再因未声明变量抛 `ReferenceError`。

## 对现有系统的影响

- **`status` / `next`**：评估路径只动 C01 抽取和 C02 读表落盘。`GateReport` 字段未改。ai-workbench 门禁详情、运行门禁解析的 JSON 与 stderr 格式不受影响。
- **落盘检查新增运行时依赖**：代码段要读五份目录规范的路径表。表写坏时，走到代码段的 RD 会未通过，原因点名表文件。
- **落盘口径**：下级表只放行已列出的一级子目录。已有 RD 里 `front_end/gldrama` 两条过期 `code=` 字面上会被新表拒绝，目录本身不存在，存在性检查先拦下（见意见第 3 条）。
- **部署段**：`deploy` 会 `git add -A` 提交开发分支上未忽略的改动。当前工作区里与本 RD 无关的 `.gitignore`、`GLOSSARY.md`、未跟踪的 `InteractiveMap/data/` 若在部署时仍未处理，会被一并提交。子模块指针检查、密钥拦截、`.gate-attempts.json` 排除仍在。
- **`start_all.sh`**：只新增 `doctor` 和帮助行，原有子命令还在。
- **Skill 与知识库路径表**：Skill 只把步骤换成命令；五份规范新增路径表。C04 要求「只加一节」，`spec-directory-structure.md` 另有两处前序措辞，不计入本次范围。
- **短剧制作台 `/drama/:id`（C21）**：全部镜头已是 `success` 或 `skipped` 时，点「全部入队渲染」不再出现「操作失败」，分镜表仍靠 2 秒轮询刷新。仍有待入队镜头时，行为与改前相同：逐个 `enqueue`，用最后一次 `shotAction` 的返回刷新看板。单镜「入队」按钮未改。
- **互动小说 `/novels/:id`（C22）**：`normalizeDoc` 的运行结果与改前相同，打开、保存、刷新后的节点字段不因这次改动变化。
- **推荐详情 `/recommend/item/:id`（C23）**：原先 `Detail` 读写未声明的 `item`/`cards`，页面崩溃。现在详情能挂载，请求返回后展示标题、类目、标签、在架状态、「喜欢」和「看了又看」。推荐首页 Feed 的 `cards` state 未改。

## 代码CR意见

无阻塞性问题。以下按严重程度排列。本轮按当前 diff 重评；第 14～16 条仍在，已重新判断。

### C21～C23 单独评价

1. 严重程度：判断。位置：`DramaBoard.tsx` 第 231–246 行。与设计一致：`last` 类型、跳过已完成镜头、仅 `last` 非空才 `apply`，都按 C21 落地。行为风险可接受：全部镜头已完成时不再误报，这是设计写明的行为变化；仍有待入队镜头时继续用最后一次接口返回刷新。`apply`/`load`/轮询未改。本机 `npx tsc -b`（`front_end/snow_world`）退出码 0。
2. 严重程度：判断。位置：`NovelEditor.tsx` 第 32–43 行。与设计一致：展开顺序仍是默认字段在前、节点数据覆盖，字段和默认值未改。运行结果与改前相同，没有行为风险。`tsc -b` 通过。
3. 严重程度：判断。位置：`Recommend.tsx` 第 206–207 行。与设计一致：只补两个 `useState`。行为变化符合设计：详情页不再崩溃，能展示物品和「看了又看」。渲染仍用 React 文本节点，没有新的 HTML 注入点。`item` 找不到时标题不出现，与改前请求逻辑相同。`tsc -b` 通过。

### 其余意见

4. 严重程度：次要（仍在）。位置：`doc/knowledge/domain/front_end/base/spec-directory.md` §4。依据：需求 §2.4.4 第 3 条要求各端路径表覆盖已有 RD 用到的全部子目录。`drama_walker/RD002`、`drama_maker/RD004` 的 `code=futty_golang/front_end/gldrama` 旧规则放行，新表不覆盖。目录不存在，存在性检查先返回「代码路径不存在」。改法：在进度或 R-1 记录里写明这两条是过期路径；不要为不存在的目录加表行。
5. 严重程度：次要（仍在）。位置：`workflow/src/review.ts` 第 70–77 行、第 121 行。有 `deploy=` 时 `--branch` 被静默忽略；`dirty=true` 时 `diff_cmd` 只覆盖已提交范围。本次两个仓库都是 0 提交、dirty，评审必须另取未提交 diff 和未跟踪文件。改法：冲突时在返回里报出；dirty 时给出 `git diff <merge_base>` 和未跟踪列表。
6. 严重程度：判断（仍在）。位置：`workflow/src/rd_new.ts` 第 93–108 行。不检查已有 RD 是否用过相同短名。两个 RD 会得到同一个 `feat-<短名>`。需求没有要求，建议同短名时警告。
7. 严重程度：判断（仍在）。位置：`workflow/src/kb.ts` 第 10 行、第 259 行。`FIXED_SPEC` 把 `spec-directory-sql.md`、`spec-directory-scripts.md` 排除出可覆盖列表，固定列表又只加了端级 `spec-directory.md`，所以这两份不会出现在 `kb-lookup` 输出里。Skill 已另外点名，不影响使用。
8. 严重程度：判断（仍在）。默认分支判断在 `deploy.ts`（`DEFAULT_NAMES`）和 `review.ts`（字面量 `'main'/'master'`）各写一遍。建议收到 `remoteDefaultBranch` 附近。
9. 严重程度：次要（仍在，重新判断）。位置：`deploy.ts` 第 99–106 行。not-checked-out 提示固定写「将提交的指针」。子模块未检出时若 HEAD 记录的指针与主干不同、暂存区却等于主干，提示里两个短哈希可能相同，读起来矛盾。拒绝本身是保守的，没有放行错误指针。改法：列出 `pending` 里与主干不同的指针。
10. 严重程度：次要（仍在，重新判断）。位置：`deploy.ts` 第 226–238 行、第 260 行。其他 RD 升级过主干子模块指针、本 RD 不动子模块时，第一次 `deploy` 可以成功，但 workspace 可能留下 ` M futty_golang`，因为检出没跟上合并进来的新指针。`next_action` 没有提示 `git submodule update`。指针不会因此后退，只是后续清理或重跑要多绕一圈。
11. 严重程度：判断（仍在，重新判断）。位置：`deploy.ts` 第 132–141 行。regressed 提示固定写「子模块检出落后于主干」。分叉、或本地有提交且主干已升级时，实际是分叉。同一句里的 `git submodule update` 在有本地提交时会把检出切走。改法：用 `merge-base --is-ancestor` 区分落后和分叉。

上轮已确认修复、本轮对照当前代码仍成立，不再单列待修：`deploy=` 漏写子模块时拒绝未合入指针；`.gate-attempts.json` 不进提交；`isSecretFile` 拦 `*.env`；无 `lsof` 时端口检查失败；`local-deployer` 对 `--restart` 参数的说明；子模块指针后退拒绝；拒绝原因按 not-checked-out / fetch-failed / no-default / not-merged / regressed 区分。

## Standards

无硬违规。新 CLI 文件在 `workflow/`，Skill 在 `agents/`，`start_all.sh` 在 `futty_golang/scripts/`。三份前端页面在既有 `src/pages/`，符合 `domain/front_end/base/spec-directory.md`。`code=` 未写 `doc/`。气味见意见第 8 条（判断）。C22 用展开包默认字段，是为通过 `tsc` 的写法，设计已写明。

## Spec

F01～F13 已实现，`self-test` 中 CLI-01～CLI-24 通过。C21～C23 与技术文档 v0.2 一致。需求 §2.3 禁止新增前端页面、工作台不在修改范围；本次三份页面是用户决定的存量 tsc 修复，技术文档已写入范围，没有新增页面，没有改 `/ai-coding`。兼容第 3 条的实际判定见意见第 4 条。C21、C23 的行为变化与设计「影响的现有功能」一致。

## Security

本次 diff 无高置信安全问题。CLI 的 git 调用用参数数组。`rd-new`、`cr-approve` 组名在写文件前校验。三份前端改动没有新的未转义 HTML，没有新接口，没有读写密钥。`Recommend.tsx` 的物品标题仍走 JSX 文本。

## 验证记录

- `npx --yes tsx workflow/src/cli.ts cr-range doc/rd/ai-workbench/RD004-workflow-cli`：两个仓库 merge-base 与任务给出的一致，0 提交，`dirty=true`。
- `npx --yes tsx workflow/src/cli.ts self-test`：退出码 0，含 CLI-01～CLI-24。
- `cd workflow && npx tsc --noEmit -p tsconfig.json`：退出码 0。
- `npx tsc -b`（`futty_golang/front_end/snow_world`）：退出码 0。
- `kb-lookup` 三份前端路径：退出码 0，子域分别是 drama_maker、drama_maker、portal。
- `print-stages` 无参数：仍只输出十段 `workflow` 数组。
- 对照当前源码：C21 第 234–243 行、C22 第 33–39 行、C23 第 206–207 行与设计一致；意见第 9～11 条对应的 `deploy.ts` 提示仍是旧措辞。
- 误在旧 `cr.json` 仍为 approved 时跑了一次 `status`：CLI 进入了自动化测试并跑完 `deploy_local=`（含 snow_world `npm run build`）和前后端脚本，退出码 2，当前停在部署段（`workflow.env` 尚未写 `deploy=`）。这不代替本轮评审结论；本轮报告覆盖写完后重新 `cr-approve`。
