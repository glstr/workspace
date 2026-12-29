# RD004 交付工作流 CLI 化 — 测试 Case

> 文档类型：**测试 Case 清单** —— 本文件回答「测什么、怎么测、期望什么、测没测过」。  
> 配套阅读：同目录 [requirement.md](./requirement.md)（§4.2 功能 / §7 验收）、[tech-design.md](./tech-design.md)（§6.2 改动点、§8 测试方案）、`progress.md`。  
> 与 PRD §7 的关系：§7 是产品验收门槛；本文件是可执行的测试 Case。每个 F 至少一条 TC，TC 编号指回 F 或 AC。技术文档 §6.2 里标明影响现有流程或现有功能的改动点（C01、C02、C04～C11、C13～C21、C23），在「关联」行写明改动点编号，「场景」点名受影响的流程或功能。C22 标明现有流程、现有功能均为「无」，不单列影响 Case。  
> 状态标签：`测试中`

---

## 1. 测试卡片（TL;DR）

| 字段 | 内容 |
|------|------|
| RD 编号 | RD004 |
| 需求名称 | 交付工作流 CLI 化 |
| 对照 PRD / TD | requirement.md §4.2 / §7；tech-design.md §2、§6.2、§8 |
| 统计日 | 2026-12-30 |
| Case 合计 | **43** |
| 已通过 | **34** |
| 未测 / 失败 | **9** |
| 通过率 | **79%**（34/43） |
| 当前状态 | `测试中` |

标记：`[x]` 已测且通过，`[ ]` 未测或未通过。失败 Case 保持 `[ ]`，并在「实际结果」写失败现象。

执行方式：标了 `CLI-xx` 的 Case 由 `npx --yes tsx workflow/src/cli.ts self-test` 自动执行；标了 `BE-xx` 的 Case 由 `python3 doc/rd/ai-workbench/RD004-workflow-cli/tests/be.py --base http://127.0.0.1:8882` 执行；其余按操作步骤手工执行。

---

## 2. Case 清单（按功能 F 分组）

### 2.1 部署命令 F01

#### TC-F01-01 先 futty_golang 后 workspace 部署成功

| 项 | 内容 |
|----|------|
| 关联 | F01 / AC-F01-01 / CLI-01 / 改动点 C09 |
| **场景** | 现有流程「部署段」改由 `deploy` 执行：self-test 夹具里有 workspace 与 `futty_golang` 子模块两个仓库和各自的本地裸远端，`deploy=` 先写 `.` 后写 `futty_golang`，两边都有未提交改动；验证现有功能「`deployGap` 部署段判定」（`worktree-clean` 用同一检查）在命令执行后通过 |
| **操作步骤** | 1. 跑 `self-test`，看 CLI-01 对应的 PASS 行。2. 或在夹具里手工执行 `deploy <夹具需求目录> --message "demo"`。3. 在两个裸远端执行 `git branch --contains feat-demo`。4. 对夹具需求目录跑评估 |
| **预期结果** | 退出码 0；JSON `repos[0].repo` 为 `futty_golang`，`repos[1].repo` 为 `.`；两个远端默认分支都包含开发分支；部署段「通过」 |
| **实际结果** | 最近一次 next 的 self-test：CLI-01 两行 PASS。夹具里 repos[0] 为 futty_golang、repos[1] 为 `.`，两边远端默认分支包含开发分支，部署段通过。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F01-02 合并冲突即停

| 项 | 内容 |
|----|------|
| 关联 | F01 / AC-F01-02 / CLI-02 / 改动点 C09 |
| **场景** | 现有流程「部署段」遇到冲突：夹具里远端默认分支和开发分支改了同一行 |
| **操作步骤** | 1. 记录远端默认分支提交号。2. 跑 `deploy`。3. 再看远端默认分支提交号和 workspace 远端 |
| **预期结果** | 退出码 2；`failed.repo=futty_golang`、`failed.step=fetch-merge`、`conflict_files` 含冲突文件；远端默认分支提交号不变；workspace 没有执行任何步骤；本地仓库不处于合并中状态 |
| **实际结果** | 最近一次 next 的 self-test：CLI-02 PASS。冲突时 failed.repo=futty_golang、failed.step=fetch-merge、conflict_files 含 a.txt；远端默认分支提交号不变；workspace 未执行；本地不处于合并中。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F01-03 开发分支是默认分支时拒绝

| 项 | 内容 |
|----|------|
| 关联 | F01 / AC-F01-03 / CLI-03 |
| **场景** | `deploy=` 的开发分支误写成 `main` |
| **操作步骤** | 1. 夹具 `workflow.env` 写 `deploy=. main`。2. 跑 `deploy` |
| **预期结果** | 退出码 2；`failed.step=check-branch`，原因含「不能是默认分支」；远端没有任何推送 |
| **实际结果** | 最近一次 next 的 self-test：CLI-03 PASS，原因含「不能是默认分支」，远端无推送。self-test 未断言 failed.step=check-branch 和 CLI 退出码 2；收尾未跑 deploy。 |
| **完成情况** | [ ] 未测 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.2 评审写入命令 F02

#### TC-F02-01 写入需求评审后需求评审段通过

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-F02-01 / CLI-04 / 改动点 C06 |
| **场景** | 现有流程「需求评审通过后写评审文件」改由命令执行；验证现有功能「`humanReviewGap` 对评审文件的校验」接受命令写出的文件 |
| **操作步骤** | 1. 样例目录需求文档段已通过。2. 跑 `review-approve <目录> requirement --reviewer glstr`。3. `shasum -a 256 requirement.md` 与文件里的 `sha256` 比较。4. 跑评估 |
| **预期结果** | 退出码 0；`requirement-review.json` 为 `status=approved`、`reviewer=glstr`、`comments=[]`、`sha256` 相同；需求评审段「通过」 |
| **实际结果** | 最近一次 next 的 self-test：CLI-04 PASS。review-approve 写出 status=approved、reviewer=glstr、comments=[]，sha256 与 requirement.md 一致，需求评审段通过。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F02-02 文档改动后评审失效

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-F02-02 / CLI-04 |
| **场景** | 接上条，人通过后文档又被改了一个字 |
| **操作步骤** | 1. 改 `requirement.md` 一个字。2. 跑评估 |
| **预期结果** | 需求评审段「未通过」，原因含「须重新人工确认」 |
| **实际结果** | 最近一次 next 的 self-test：CLI-04「改文档后评审失效」PASS。需求评审段未通过，原因含「须重新人工确认」。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F02-03 缺评审人时拒绝

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-F02-03 / CLI-05 |
| **场景** | 主 Agent 漏传评审人、传「待定」，或文档不存在 |
| **操作步骤** | 1. 不带 `--reviewer` 跑。2. `--reviewer 待定` 跑。3. 对没有 `tech-design.md` 的目录跑 `tech` |
| **预期结果** | 三次退出码均非 0；评审文件不存在或字节不变 |
| **实际结果** | 最近一次 next 的 self-test：CLI-05 PASS。无评审人、待定、缺 tech-design.md 均拒绝，已有评审文件字节不变，未写 tech-review.json。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.3 workflow-context.md 生成 F03

#### TC-F03-01 进展表与上下文文件和评估一致

| 项 | 内容 |
|----|------|
| 关联 | F03 / AC-F03-01 / CLI-06 / 改动点 C07 |
| **场景** | 现有流程「主 Agent 收工更新 `workflow-context.md`」改由 `context` 执行：样例目录停在需求评审 |
| **操作步骤** | 1. 跑 `context <目录>`。2. 跑 `status <目录>` 取 JSON。3. 对照文件 |
| **预期结果** | 「进展」表十行的状态与 `stages[].state` 一一对应；「下一步」等于 `next_action`；「上下文文件」只列目录里存在的文件；「需要人工」为「是」 |
| **实际结果** | 最近一次 next 的 self-test：CLI-06 PASS。进展表十行状态与评估一致，下一步等于 next_action，上下文文件只列已有文件，停在需求评审时需要人工为是。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F03-02 保留人写的本轮与开发分支

| 项 | 内容 |
|----|------|
| 关联 | F03 / AC-F03-02 / CLI-06 / 改动点 C07 |
| **场景** | 现有功能「`workflow-context.md` 里人写的『本轮』『工作树』『开发分支』」在自动生成后不能丢 |
| **操作步骤** | 1. 在「本轮」写一段自定义文字，「开发分支」写 `feat-x`。2. 跑 `context`。3. 比较前后字节 |
| **预期结果** | 「本轮」段到文件末尾、「工作树」「开发分支」两行逐字节相同 |
| **实际结果** | 收尾在临时根写入「本轮」自定义文字、「工作树：无，主工作区」、「开发分支：`feat-x`」，跑 `context`。退出码 0；「本轮」到文末、「工作树」「开发分支」两行与改前逐字节相同。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F03-03 不累计重试；--report 目录不符时拒绝

| 项 | 内容 |
|----|------|
| 关联 | F03 / AC-F03-03 / CLI-06、CLI-07 |
| **场景** | `context` 不能影响 `next` 的重试计数；传错 `--report` 时不能写错文件 |
| **操作步骤** | 1. 记录 `.gate-attempts.json` 后跑 `context`，再比较。2. 用另一个需求目录的 JSON 作 `--report` 跑 |
| **预期结果** | 1 中 `.gate-attempts.json` 前后相同（或都不存在）；2 中退出码 2，`workflow-context.md` 字节不变 |
| **实际结果** | 最近一次 next 的 self-test：CLI-06 断言 .gate-attempts.json 不变；CLI-07 断言 --report 目录不一致时拒绝且 workflow-context.md 字节不变。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.4 开 RD 命令 F04

#### TC-F04-01 分配编号并建骨架

| 项 | 内容 |
|----|------|
| 关联 | F04 / AC-F04-01 / CLI-08 / 改动点 C08 |
| **场景** | 现有流程「需求澄清段建目录、分配编号」改由 `rd-new` 执行；现有功能「`rd-index.md` 登记要人确认」保持：命令不写总索引 |
| **操作步骤** | 1. 临时根 `doc/rd/ai-workbench/` 下有 `RD001-a`、`RD003-b`。2. 跑 `rd-new ai-workbench demo --title 示例`。3. 比较 `rd-index.md` 前后字节。4. 对新目录跑评估 |
| **预期结果** | 退出码 0；新建 `RD004-demo/`，含 `clarification.md`（五节留空、技术评审关闭、工作树关闭）、`rd-RD004-demo-index.md`、`workflow-context.md`（十段未开始）；输出 `index_sync`；`rd-index.md` 未变；需求澄清段「未通过」（预期） |
| **实际结果** | 收尾在临时根（已有 RD001-a、RD003-b）跑 `rd-new ai-workbench demo --title 示例`：退出码 0；新建 `RD004-demo/`，含澄清骨架（五节、技术评审关闭、工作树关闭）、`rd-RD004-demo-index.md`、`workflow-context.md`（十段未开始）；输出 `index_sync`；`rd-index.md` 未变。对该目录跑 `status`，需求澄清段「未通过」，原因「需求澄清没有提出人」。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F04-02 冲突与非法输入即停

| 项 | 内容 |
|----|------|
| 关联 | F04 / AC-F04-02 / CLI-09 |
| **场景** | 指定已占用编号、分类不在白名单、短名不合法 |
| **操作步骤** | 1. `rd-new ai-workbench x --title x --no 003`。2. `rd-new foo demo --title x`。3. `rd-new ai-workbench Demo_X --title x`。4. 每次前后对比目录树 |
| **预期结果** | 三次退出码均为 2；没有新建或改动任何文件 |
| **实际结果** | 收尾在临时根跑三次拒绝：`--no 003`、分类 `foo`、短名 `Demo_X`，退出码均为 2，`created` 为空；目录树前后快照相同，没有新建或改动任何文件。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.5 阶段对照表数据化 F05

#### TC-F05-01 输出对照表

| 项 | 内容 |
|----|------|
| 关联 | F05 / AC-F05-01 / CLI-10 |
| **场景** | 主 Agent 要一张阶段对照表 |
| **操作步骤** | 1. 跑 `print-stages --map`。2. 跑 `print-stages --map --stage 代码评审 --md` |
| **预期结果** | 1 的 `rows` 覆盖十段和「开工」「十段通过后」「任意阶段」，每行有命令、Skill、知识库文档；2 只输出代码评审一行及其用到的项，为 Markdown 表 |
| **实际结果** | 收尾手工：print-stages --map 退出码 0，rows 覆盖十段与开工、十段通过后、任意阶段，每行有命令、Skill、知识库文档。print-stages --map --stage 代码评审 --md 退出码 0，只输出代码评审一行及所用项，为 Markdown 表。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F05-02 print-stages 无参数输出不变

| 项 | 内容 |
|----|------|
| 关联 | F05 / AC-F05-02 / CLI-11 / 改动点 C10、C11 |
| **场景** | 现有功能「`print-stages` 无参数输出」被外部读取，改动后必须逐字节不变 |
| **操作步骤** | 1. 改动前保存 `print-stages` 输出。2. 改动后再跑并 `cmp` |
| **预期结果** | 字节相同 |
| **实际结果** | 收尾：print-stages 无参数输出与 /tmp/rd004-r1/print-stages.before.txt 字节相同。CLI-11 在最近一次 next 的 self-test 中 PASS。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F05-03 自测校验对照表路径

| 项 | 内容 |
|----|------|
| 关联 | F05 / AC-F05-03 / CLI-12 |
| **场景** | 对照表数据里写了不存在的 Skill |
| **操作步骤** | 1. 在 `stage-map.json` 某行加 `foo-skill`。2. 跑 `self-test`。3. 恢复后再跑 |
| **预期结果** | 2 报出 `foo-skill` 不存在，退出码非 0；3 全部 PASS |
| **实际结果** | CLI-12 只对内存副本调用 validateStageMap，报出 foo-skill。未改仓库 stage-map.json 再跑 self-test，也未做恢复后再跑。 |
| **完成情况** | [ ] 未测 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F05-04 workflow-stage-map 精简

| 项 | 内容 |
|----|------|
| 关联 | F05 / AC-F05-04 / 改动点 C17 |
| **场景** | 现有流程「查询阶段对照表」改为调用命令 |
| **操作步骤** | 1. 打开 `agents/skills/workflow-stage-map/SKILL.md`。2. 搜索原 §5 总表的表头「阶段 \| CLI 命令 \| Skill \| 知识库文档」 |
| **预期结果** | 不含对照表全文；写明调用 `print-stages --map` |
| **实际结果** | 打开 agents/skills/workflow-stage-map/SKILL.md：无「阶段 | CLI 命令 | Skill | 知识库文档」表头；正文写明调用 print-stages --map。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.6 知识库查找命令 F06

#### TC-F06-01 可覆盖规范取最近一份

| 项 | 内容 |
|----|------|
| 关联 | F06 / AC-F06-01 / CLI-13 |
| **场景** | 代码段子 Agent 查 drama_walker 下路径的分包规范 |
| **操作步骤** | 1. 跑 `kb-lookup futty_golang/back_end/projects/drama_walker/handler/user/auth.go` |
| **预期结果** | `spec-code-packaging.md` 指向 `domain/back_end/drama/drama_walker/base/spec-code-packaging.md`，不是 `domain/back_end/base/` 那份 |
| **实际结果** | 收尾手工 kb-lookup drama_walker 路径：spec-code-packaging.md 指向 domain/back_end/drama/drama_walker/base/spec-code-packaging.md。CLI-13 在最近一次 next 中 PASS。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F06-02 不可覆盖规范固定

| 项 | 内容 |
|----|------|
| 关联 | F06 / AC-F06-02 / CLI-13 |
| **场景** | 同上路径的目录、接口、数据规范 |
| **操作步骤** | 1. 看上条输出的 `spec` 列表 |
| **预期结果** | 目录规范为 `main/spec-directory-structure.md` 和 `domain/back_end/base/spec-directory.md`；接口、数据规范为 `domain/back_end/base/` 下的 `spec-http-api.md`、`spec-db-schema.md`、`spec-storage-protocol.md`；`index` 从 `index-knowledge.md` 列到 drama_walker 每一级 |
| **实际结果** | 同上输出：目录规范为 main/spec-directory-structure.md 与 domain/back_end/base/spec-directory.md；接口、数据规范为 domain/back_end/base/ 下 spec-http-api.md、spec-db-schema.md、spec-storage-protocol.md；index 从 index-knowledge.md 列到 drama_walker 共 8 级。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F06-03 映射不到即报错

| 项 | 内容 |
|----|------|
| 关联 | F06 / AC-F06-03 / CLI-14 |
| **场景** | 输入不在任何代码端下的路径 |
| **操作步骤** | 1. 跑 `kb-lookup doc/foo.md` |
| **预期结果** | 退出码 2，`reason` 说明映射不到子域 |
| **实际结果** | 收尾手工 kb-lookup doc/foo.md：退出码 2，reason 为映射不到子域。CLI-14 在最近一次 next 中 PASS。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.7 机器可读路径表与读表的落盘检查 F07

#### TC-F07-01 落盘检查按知识库路径表判定

| 项 | 内容 |
|----|------|
| 关联 | F07 / AC-F07-01 / CLI-15、CLI-16 / 改动点 C02 |
| **场景** | 现有流程「代码段的落盘检查」改读知识库路径表；现有功能「已有 RD 的 `code=` 判定」口径不变 |
| **操作步骤** | 1. 夹具知识库表完整，`code=` 指向 `futty_golang/minigame/` 下文件，跑评估。2. 删掉夹具顶层表的 `minigame/` 行再跑。3. 恢复后再跑 |
| **预期结果** | 1、3 代码段「通过」；2 代码段「未通过」，原因含「不在知识库允许的落盘目录」 |
| **实际结果** | 收尾在临时根评估 `code=futty_golang/minigame/ok.txt`：路径表完整时代码段「通过」；删掉顶层表 `minigame/` 行后再评估，代码段「未通过」，原因含「不在知识库允许的落盘目录」；恢复路径表后再评估，代码段「通过」。最近一次 next 的 CLI-15、CLI-16 也 PASS。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F07-02 删除写死前缀

| 项 | 内容 |
|----|------|
| 关联 | F07 / AC-F07-02 / 改动点 C02 |
| **场景** | 落盘目录只有知识库一份真源 |
| **操作步骤** | 1. `rg LAYOUT_PREFIXES workflow/src` |
| **预期结果** | 无结果 |
| **实际结果** | rg LAYOUT_PREFIXES workflow/src 无结果。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F07-03 知识库路径表存在且复现现有集合

| 项 | 内容 |
|----|------|
| 关联 | F07 / AC-F07-03 / 改动点 C04、C05 |
| **场景** | 现有流程「代码段的落盘检查」的真源改为 `spec-directory-structure.md` §7.1 和各端 `spec-directory.md` 路径表；原有条文含义不变 |
| **操作步骤** | 1. 打开五份文件看路径表。2. `git diff` 这五份文件，确认只有新增一节。3. 核对顶层表八行与原 `LAYOUT_PREFIXES` 一致，端级表覆盖该端现有一级子目录 |
| **预期结果** | 每份有一张路径表；diff 只有新增；顶层八行为 `futty_golang/` 下 back_end、front_end、ios_app、minigame、scripts、sql 与 `agents/`、`workflow/` |
| **实际结果** | 未通过。五份文件都有路径表，顶层八行为 futty_golang 下 back_end、front_end、ios_app、minigame、scripts、sql 与 agents/、workflow/。相对 856290b，四份端级 `spec-directory.md` 只有新增；`spec-directory-structure.md` 另有两处既有句子改写，不满足「diff 只有新增」。 |
| **完成情况** | [ ] 未通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.8 代码评审比较基点与 diff 范围 F08

#### TC-F08-01 输出比较基点

| 项 | 内容 |
|----|------|
| 关联 | F08 / AC-F08-01 / CLI-17 |
| **场景** | 夹具里开发分支比默认分支多 2 个提交 |
| **操作步骤** | 1. 跑 `cr-range <夹具目录>`。2. 手工 `git merge-base <默认分支> <开发分支>`。3. `git log --oneline <range>` |
| **预期结果** | `merge_base` 与 2 的结果相同；3 恰好 2 个提交；`commits=2` |
| **实际结果** | 最近一次 next 的 self-test：CLI-17 PASS。merge_base 与手工 merge-base 相同，range 恰好 2 个提交，commits=2。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F08-02 开发分支不存在时拒绝

| 项 | 内容 |
|----|------|
| 关联 | F08 / CLI-18 |
| **场景** | `deploy=` 写的开发分支在仓库里不存在 |
| **操作步骤** | 1. 跑 `cr-range` |
| **预期结果** | 退出码 2，`reason` 点名缺失的分支 |
| **实际结果** | 收尾在临时夹具对不存在的 feat-nope 跑 `cr-range`：退出码 2，reason 点名没有分支 feat-nope。最近一次 next 的 CLI-18 也 PASS。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.9 cr.json 写入命令 F09

#### TC-F09-01 无阻塞写入

| 项 | 内容 |
|----|------|
| 关联 | F09 / AC-F09-01 / CLI-19 / 改动点 C06 |
| **场景** | 现有流程「代码评审写 `cr.json`」改由命令执行；现有功能「`checkCr` 对 `cr.json` 的校验」接受命令写出的文件 |
| **操作步骤** | 1. `cr-report.md` 三节齐全，「代码CR意见」写「无阻塞性问题」。2. 跑 `cr-approve`。3. 跑评估 |
| **预期结果** | 退出码 0；`cr.json` 为 `{"status":"approved","skill":"code-review","blocking":[]}`；代码评审段「通过」 |
| **实际结果** | 最近一次 next 的 self-test：CLI-19 PASS。无阻塞时写入固定内容 cr.json，代码评审段通过。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F09-02 有阻塞拒绝

| 项 | 内容 |
|----|------|
| 关联 | F09 / AC-F09-02 / CLI-20 |
| **场景** | 「代码CR意见」含一行「严重程度：阻塞」 |
| **操作步骤** | 1. 跑 `cr-approve` |
| **预期结果** | 退出码 2；`blocking` 含该行原文；`cr.json` 不存在或字节不变 |
| **实际结果** | 最近一次 next 的 self-test：CLI-20 PASS。阻塞行拒绝，blocking 含该行原文，cr.json 不存在或字节不变。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F09-03 缺节拒绝

| 项 | 内容 |
|----|------|
| 关联 | F09 / AC-F09-03 / CLI-20 |
| **场景** | 报告删掉了「对现有系统的影响」一节 |
| **操作步骤** | 1. 跑 `cr-approve` |
| **预期结果** | 退出码 2；`reason` 含「对现有系统的影响」 |
| **实际结果** | 最近一次 next 的 self-test：CLI-20 PASS。缺「对现有系统的影响」时拒绝，reason/missing 含该节名。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.10 本地部署环境自检 F10

#### TC-F10-01 自检全通过且不动服务

| 项 | 内容 |
|----|------|
| 关联 | F10 / AC-F10-01 / 改动点 C15 |
| **场景** | 现有流程「自动化测试段 `deploy_local=` 失败后的排查」先跑 `doctor`；本机环境满足要求 |
| **操作步骤** | 1. `bash futty_golang/scripts/start_all.sh status > /tmp/s1`。2. `bash futty_golang/scripts/start_all.sh doctor; echo $?`。3. 再 `status > /tmp/s2` 并比较 |
| **预期结果** | 逐项输出 Go 版本、Node 版本、端口、配置文件、脚本权限，全部 `[PASS]`，退出码 0；前后服务状态相同 |
| **实际结果** | 收尾：先 `status`，再跑 `doctor`，20 项全部 `[PASS]`，退出码 0；再跑 `status`，前后输出相同，服务未被启停。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

#### TC-F10-02 自检发现端口被外部进程占用或缺 go

| 项 | 内容 |
|----|------|
| 关联 | F10 / AC-F10-02 / 改动点 C15 |
| **场景** | 本项目服务已停，8882 被其他进程占用；或 PATH 里没有 `go` |
| **操作步骤** | 1. `start_all.sh stop-be`，`python3 -m http.server 8882 &`，跑 `doctor`。2. 停掉 http.server，`PATH=/usr/bin:/bin bash futty_golang/scripts/start_all.sh doctor` |
| **预期结果** | 1 中端口 8882 为 `[FAIL]` 并写出占用进程；2 中 Go 版本为 `[FAIL]`；两次退出码均非 0 |
| **实际结果** | 未执行。步骤要 stop-be 并占用 8882，会打断当前收尾环境里的后端服务。 |
| **完成情况** | [ ] 未测 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.11 local-deployer 精简 F11

#### TC-F11-01 Skill 只剩命令速查和排查表

| 项 | 内容 |
|----|------|
| 关联 | F11 / AC-F11-01 / 改动点 C16 |
| **场景** | 现有流程「自动化测试段本地部署与排查」改为调用 `doctor`；现有功能「命令速查」保留，已有 `deploy_local=` 写法不用改 |
| **操作步骤** | 1. 打开 `agents/skills/local-deployer/SKILL.md`。2. 搜索 `go version`、`node -v`、`lsof`、`bash -n` 手工命令块。3. 核对 RD008 的 `deploy_local=` 用到的子命令仍在速查里 |
| **预期结果** | 只有命令速查和排查表；手工环境检查改为 `start_all.sh doctor`；`stop-ch`、`start-ch --rebuild` 等仍在速查里 |
| **实际结果** | 打开 local-deployer/SKILL.md：命令速查含 doctor；检索 go version、node -v、lsof、bash -n、ls -la conf 无独立手工检查块。RD008 的 deploy_local= 用到的 stop-ch、start-ch --rebuild 仍在速查里。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.12 相关 Skill 改为调用新命令 F12

#### TC-F12-01 Skill 调用新命令且门禁条件不变

| 项 | 内容 |
|----|------|
| 关联 | F12 / AC-F12-01 / 改动点 C18、C19、C20 |
| **场景** | 现有流程「十段各段的手工步骤」（开 RD、评审写入、上下文更新、代码段读规范、代码评审、部署）改为调用命令；现有功能「十段通过条件」文字不变 |
| **操作步骤** | 1. 查看 `delivery-workflow/SKILL.md`、`references/rd-docs.md`、`knowledge-aware/SKILL.md`、`project-layout/SKILL.md`、`project-code-review/SKILL.md`。2. 对 `delivery-workflow/SKILL.md` 做 `git diff`，逐条核对 §3.2 各段「通过」条件的句子 |
| **预期结果** | 部署 git 步骤→`deploy`；评审 sha256→`review-approve`；上下文重写→`context`；开 RD 编号→`rd-new`；逐级向上查找→`kb-lookup`；diff 范围→`cr-range`；写 `cr.json`→`cr-approve`；通过条件的句子没有变化 |
| **实际结果** | 未通过。五份 Skill 已改为调用 deploy、review-approve、context、rd-new、kb-lookup、cr-range、cr-approve。需求评审、技术评审仍须人明确通过，技术评审默认关闭。相对 856290b，§3.2 各段正文因改成命令调用有增补，不满足「通过条件的句子没有变化」。 |
| **完成情况** | [ ] 未通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

### 2.13 self-test 覆盖新命令 F13

#### TC-F13-01 自测覆盖全部新命令

| 项 | 内容 |
|----|------|
| 关联 | F13 / AC-F13-01 / CLI-01～CLI-20 / 改动点 C14 |
| **场景** | 现有流程「改 `workflow/` 时跑 `self-test`」；现有功能「已有自测用例」全部保留 |
| **操作步骤** | 1. `npx --yes tsx workflow/src/cli.ts self-test; echo $?`。2. 核对输出里 F01～F09 每条命令至少一条正向、一条反向 PASS。3. 与改动前的 PASS 标签列表比较 |
| **预期结果** | 退出码 0；CLI-01～CLI-20 全部 PASS；改动前已有的 PASS 标签全部还在 |
| **实际结果** | 最近一次 next 的 test_be 含 self-test，输出 CLI-01～CLI-20 全部 PASS，末行 self-test 通过。与 /tmp/rd004-r1/pass.before 比较，改动前 60 条 PASS 标签全部还在。 |
| **完成情况** | [x] 已测且通过 |
| 测试人 / 日期 | 自动化脚本 / 收尾核对 / 2026-12-30 |

---

## 3. 全局 / 回归 Case

| TC 编号 | 关联 | 场景 | 操作步骤 | 预期结果 | 完成情况 |
|---------|------|------|----------|----------|----------|
| TC-R-01 | R-1 / C01、C02 | 现有流程「十段门禁评估」与现有功能「已有 RD 的评审、落盘、代码评审、部署段判定」不变 | 按技术文档 §6.3 第 7 条，改动前后对 `doc/rd/*/RD*/`（不含本 RD）逐个跑 `status` 存 JSON，逐个比较每段 `state`、`reason` | 全部一致；一条不同就不合入 | [ ] |
| TC-R-02 | R-2 | CLI 自测 | `npx --yes tsx workflow/src/cli.ts self-test` | 退出码 0 | [x] |
| TC-R-03 | R-3 | 类型检查 | `cd workflow && npx tsc --noEmit -p tsconfig.json` | 无报错 | [x] |
| TC-R-04 | R-4 / C11、C13 | 现有功能「`status`、`next`、`worktree-init`、`worktree-clean`、`reset-retry`、`print-stages`」行为不变；现有流程「所有调用 CLI 的流程」不受影响 | 跑已有自测用例；手工对一个 RD 跑 `status` 与 `next`，确认 JSON 字段与 stderr 行格式同改动前 | 已有用例全部 PASS；字段与行格式不变 | [ ] |
| TC-R-05 | R-5 | 本地部署现有子命令 | `bash futty_golang/scripts/start_all.sh status`、`health` | 正常输出；已有 `deploy_local=` 不用改 | [x] |
| TC-R-06 | C02、C11 / BE-01～BE-09 | 现有功能「ai-workbench 门禁详情与运行门禁」对 CLI `status` 输出的解析不受影响 | 本地服务启动后跑 `python3 doc/rd/ai-workbench/RD004-workflow-cli/tests/be.py --base http://127.0.0.1:8882` | 报告总结里九条全部通过，退出码 0 | [x] |
| TC-R-07 | C11 / 前端 | 现有功能「`/ai-coding` 工作台」展示与改动前一致 | 按技术文档 §8.1 的浏览器流程：打开 `http://127.0.0.1:5173/ai-coding`，看 RD002-ai-coding-workbench 门禁详情并点「跑门禁」，再看 RD004-workflow-cli 门禁详情 | 无「跑门禁失败」；阶段名称、顺序和区块与改动前截图一致 | [ ] |
| TC-R-08 | C21 / 前端 | 现有流程「短剧制作台 `/drama/:id` 的「全部入队渲染」」；现有功能「全部镜头已成功或已跳过时，点「全部入队渲染」不再误报「操作失败」」 | 按技术文档 §8.1 第 6 步：打开 `/drama`，进入镜头全部为 `success` 或 `skipped` 的项目，点「全部入队渲染」，等按钮恢复 | 页面不出现「操作失败」；分镜表仍在，镜头状态不变 | [x] |
| TC-R-09 | C23 / 前端 | 现有流程「从推荐首页或卡片点进 `/recommend/item/:id` 查看物品详情」；现有功能「推荐详情页展示物品信息与「看了又看」」 | 按技术文档 §8.1 第 7 步：打开 `/recommend`，必要时先上架一件物品，点物品标题进入 `/recommend/item/<id>` | 页面不白屏；物品标题可见；「看了又看」标题可见；控制台无 `ReferenceError` | [x] |
| TC-C-01 | AC-C-01 / C01、C06 | 现有功能「已有评审文件仍有效」 | 改动后对已有 `requirement-review.json` 的 RD（drama_walker/RD008、RD009）跑 `status` | 需求评审段结果与改动前相同 | [ ] |
| TC-C-02 | AC-C-02 / C11 | 现有功能「ai-workbench 按解析规则取『下一动作:』和各阶段行」 | 改动后跑 `status`，按 delivery 服务的 `parseGateJSON` 与 `parseGateText` 规则解析 | 能取到十段状态和下一动作，与 JSON 一致 | [x] |
| TC-C-03 | AC-C-03 / C15 | 现有功能「`start_all.sh` 现有子命令」不变 | `bash futty_golang/scripts/start_all.sh -h` | 原有子命令全部还在，只多出 `doctor` | [x] |

### 3.1 回归与兼容实际结果

测试人：自动化脚本 / 收尾核对。日期：2026-12-30。

| TC 编号 | 实际结果 |
|---------|----------|
| TC-R-01 | 未通过。`/tmp/rd004-r1/before/` 与 `after/`（均为 2026-12-27，早于 2026-12-30 最终代码）比对：30 个 RD 的每段 state、reason 一致；`drama_walker/RD008-profile-refactor` 不一致——改前自动化测试「未通过」（前端测试 unsettled top-level await）、部署「未开始」；改后自动化测试「通过」、部署「通过」。2026-12-30 对停在需求澄清、不会跑 `deploy_local` 的 29 个 RD 重跑 `status`，与 before 全部一致。RD008、RD009 的 `status` 会执行 `stop-ch` / `start-ch --rebuild`，收尾未重跑，不能假装全部一致。 |
| TC-R-02 | 最近一次 `next` 的 `test_be` 跑完 `self-test`，输出 `self-test 通过`。 |
| TC-R-03 | 收尾在 `workflow/` 跑 `npx tsc --noEmit -p tsconfig.json`，退出码 0，无报错。 |
| TC-R-04 | 未全部执行。收尾对 RD002 跑了 `status`：JSON 含 `stages`、`next_action`、`all_passed`、`env_ready`、`workflow`、`dir`；stderr 有十行阶段和「下一动作:」。已有 self-test 用例全部 PASS，`print-stages` 无参数输出与改前字节相同。步骤要求再跑 `next`，收尾禁止跑 `next`，未执行。 |
| TC-R-05 | 收尾跑 `start_all.sh status`、`health`：九个服务端口均运行中，健康检查完成。已有 `deploy_local=` 仍复用 `start_all.sh` 原子命令。 |
| TC-R-06 | 最近一次 `next` 的后端报告：用例总数 9，通过 9，BE-01～BE-09 全部通过。 |
| TC-R-07 | 收尾重跑 `bash doc/rd/ai-workbench/RD004-workflow-cli/tests/fe.sh http://127.0.0.1:5173`，退出码 0，FE-01～FE-07 共 7/7 通过。FE-01～FE-05：无「跑门禁失败」；RD002 门禁输出有十段阶段名与「下一动作:」；RD004 详情标题、F01～F13、七段顺序正常；FE-05 面板标题、详情小节、字段行、文档清单与七段流程符合脚本断言。步骤要求与改动前截图比较，脚本不断言截图文件，未做截图比对。 |
| TC-R-08 | 同次 fe.sh：FE-06 通过。项目 2 镜头状态 skipped → skipped → skipped；点「全部入队渲染」后页面无「操作失败」，分镜表仍在，镜头状态不变。 |
| TC-R-09 | 同次 fe.sh：FE-07 通过。打开 `/recommend/item/it_music_7`，不白屏，物品标题「音乐样本7」可见，「看了又看」可见，控制台无 ReferenceError。 |
| TC-C-01 | 未按步骤重跑。RD008、RD009 的 `status` 会执行各自的 `deploy_local`。已有 before/after 快照里，两份 RD 的需求评审段都是「通过」、原因「需求评审已由 glstr 确认」，与改前相同。after 快照早于最终代码。 |
| TC-C-02 | 收尾对 RD002 跑 `status`，把 stdout 与 stderr 拼成与 delivery 服务 `CombinedOutput` 相同的文本，按 `parseGateJSON`（先找 `{`、再取最后一个 `}`）解析：得到十段状态和下一动作，与 JSON 一致。stderr 另有十行阶段和「下一动作:」。 |
| TC-C-03 | 收尾跑 `start_all.sh -h`：原有 start、start-be、start-fe、start-ch、stop、stop-be、stop-fe、stop-ch、restart、status、health、rebuild、logs 都在，只多出 doctor。 |


---

## 4. 汇总表

| TC 编号 | 关联 F | 场景一句话 | 完成情况 |
|---------|--------|------------|----------|
| TC-F01-01 | F01 | 先 futty_golang 后 workspace 部署成功 | [x] |
| TC-F01-02 | F01 | 合并冲突即停 | [x] |
| TC-F01-03 | F01 | 开发分支是默认分支时拒绝 | [ ] |
| TC-F02-01 | F02 | 写入需求评审后需求评审段通过 | [x] |
| TC-F02-02 | F02 | 文档改动后评审失效 | [x] |
| TC-F02-03 | F02 | 缺评审人时拒绝 | [x] |
| TC-F03-01 | F03 | 进展表与上下文文件和评估一致 | [x] |
| TC-F03-02 | F03 | 保留人写的本轮与开发分支 | [x] |
| TC-F03-03 | F03 | 不累计重试；--report 目录不符时拒绝 | [x] |
| TC-F04-01 | F04 | 分配编号并建骨架 | [x] |
| TC-F04-02 | F04 | 冲突与非法输入即停 | [x] |
| TC-F05-01 | F05 | 输出对照表 | [x] |
| TC-F05-02 | F05 | print-stages 无参数输出不变 | [x] |
| TC-F05-03 | F05 | 自测校验对照表路径 | [ ] |
| TC-F05-04 | F05 | workflow-stage-map 精简 | [x] |
| TC-F06-01 | F06 | 可覆盖规范取最近一份 | [x] |
| TC-F06-02 | F06 | 不可覆盖规范固定 | [x] |
| TC-F06-03 | F06 | 映射不到即报错 | [x] |
| TC-F07-01 | F07 | 落盘检查按知识库路径表判定 | [x] |
| TC-F07-02 | F07 | 删除写死前缀 | [x] |
| TC-F07-03 | F07 | 知识库路径表存在且复现现有集合 | [ ] |
| TC-F08-01 | F08 | 输出比较基点 | [x] |
| TC-F08-02 | F08 | 开发分支不存在时拒绝 | [x] |
| TC-F09-01 | F09 | 无阻塞写入 | [x] |
| TC-F09-02 | F09 | 有阻塞拒绝 | [x] |
| TC-F09-03 | F09 | 缺节拒绝 | [x] |
| TC-F10-01 | F10 | 自检全通过且不动服务 | [x] |
| TC-F10-02 | F10 | 自检发现端口被外部进程占用或缺 go | [ ] |
| TC-F11-01 | F11 | Skill 只剩命令速查和排查表 | [x] |
| TC-F12-01 | F12 | Skill 调用新命令且门禁条件不变 | [ ] |
| TC-F13-01 | F13 | 自测覆盖全部新命令 | [x] |
| TC-R-01 | 回归 | 已有 RD 门禁结果不变 | [ ] |
| TC-R-02 | 回归 | CLI 自测 | [x] |
| TC-R-03 | 回归 | 类型检查 | [x] |
| TC-R-04 | 回归 | 原有命令行为不变 | [ ] |
| TC-R-05 | 回归 | start_all.sh status、health 正常 | [x] |
| TC-R-06 | 回归 | ai-workbench 门禁 HTTP 接口兼容 | [x] |
| TC-R-07 | 回归 | /ai-coding 工作台展示不变 | [ ] |
| TC-R-08 | 回归 | 全部入队渲染：镜头已成功时不再误报失败 | [x] |
| TC-R-09 | 回归 | 打开推荐详情页不再崩溃并展示物品 | [x] |
| TC-C-01 | 兼容 | 已有评审文件仍有效 | [ ] |
| TC-C-02 | 兼容 | ai-workbench 解析不受影响 | [x] |
| TC-C-03 | 兼容 | start_all.sh 现有子命令不变 | [x] |

---

## 5. 变更记录

| 日期 | 版本 | 修改人 | 变更说明 |
|------|------|--------|----------|
| 2026-12-27 | v0.1 | glstr | 初始：按 PRD §4.2 / §7 与技术文档 §6.2、§8 生成 41 条 Case 骨架，全部未测 |
| 2026-12-29 | v0.2 | glstr | 补 TC-R-08（C21 全部入队渲染）、TC-R-09（C23 推荐详情），汇总改为 43 条，完成情况仍全部未测 |
| 2026-12-30 | v0.3 | 自动化脚本 / 收尾核对 | 十段通过后填写完成情况：30/43 通过；R-1 因 RD008 前后快照不一致未勾；状态改为测试中 |
| 2026-12-30 | v0.4 | 自动化脚本 / 收尾核对 | 补测 TC-F03-02、TC-F04-01、TC-F04-02、TC-F07-01；重跑前端脚本 7/7；合计 34/43 通过，状态仍为测试中 |
