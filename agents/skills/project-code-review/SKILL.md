---
name: "project-code-review"
description: "对固定点以来的 diff 做规范、需求、安全三轴评审，并写出功能、影响和 CR 意见。交付门禁中无阻塞意见时写入 cr.json。Invoke when 用户要求代码评审、CR、review 分支、PR、diff，或合并前看改动。"
---

# 项目代码评审（project-code-review）

对一份已经存在的 diff 出评审报告。报告写明代码实现的全部功能、对现有系统的影响，以及代码 CR 意见。三轴并排，不合成一个通过或拒绝。交付门禁的代码评审：意见里没有阻塞项时，写入 `cr.json` 并进入下一段。有阻塞意见时不写 `approved`。

本 Skill 与全局 builtin `code-review` 不同名。在本仓库，用户要求评审 diff、分支或 PR 时走本 Skill。

## 0. 硬约束

- 固定点解析失败，或相对该点没有 diff、也没有未跟踪文件：停在这里，不开始三轴。
- 三轴分开写。禁止用一条「总体通过」盖住另一轴的问题。
- 规范文件里的规则压过气味。气味只标「判断」。格式化和 lint 已经拦住的不重复报。
- 安全轴只记这次 diff 新引入、并且写得出利用步骤的问题。原有问题、风格、拒绝服务、限流、磁盘上已有密钥，不写进安全发现。
- 没有规格时，Spec 轴写「无规格」，禁止编造需求。
- 报告落盘为需求目录的 `cr-report.md`（交付门禁）或写在回复里（只看 diff、没有 RD 门禁时）。三节缺一不可：`## 代码实现的功能`、`## 对现有系统的影响`、`## 代码CR意见`。
- 交付门禁中，固定点和 diff 范围用 `npx --yes tsx workflow/src/cli.ts cr-range <需求目录>` 取，不手工猜默认分支。
- 交付门禁中，CR 意见没有阻塞项时，该节写明「无阻塞性问题」，并写入 `cr.json`：`{"status":"approved","skill":"code-review","blocking":[]}`。写入用 `npx --yes tsx workflow/src/cli.ts cr-approve <需求目录> [--group <组名>]`，不手写；它按门禁同一口径判定报告，有阻塞或缺节时拒绝。有阻塞意见时不要写 `approved`。禁止合并或推送。

## 1. 作用与触发时机

| 场景 | 是否必须 Invoke |
|------|----------------|
| 代码评审、CR、review 这个分支 / PR / diff、合并前看改动、自从某次提交以来 | 是 |
| 用户给了 commit、分支、tag、`main`、`HEAD~N` | 是 |
| 只问某个 RD 的门禁过了没有、下一阶段是什么 | 否，走 delivery-workflow |
| 开需求、写 PRD、改 tech-design | 否，走 delivery-workflow |
| 按评审意见改代码 | 交付门禁里意见含阻塞项时，先改代码再重评。只看 diff 时，先出完报告，用户明确要求再改 |
| 创建 Skill | 否，走 skill-factory |

## 2. 前置检查

- [ ] 在 git 根目录工作：`git rev-parse --show-toplevel`
- [ ] 用户给了固定点。没给就问，禁止猜 `main`
- [ ] 交付门禁：报告写入该 RD 的 `cr-report.md`。无阻塞意见才写 `cr.json`。只看 diff 时不写 `cr.json`

## 3. 执行流程

### 3.1 钉死固定点并取出变更

交付门禁里跑 `npx --yes tsx workflow/src/cli.ts cr-range <需求目录>`（开发分支不是 `feat-<短名>` 时加 `--branch <开发分支>`）。它对每个改动仓库输出 `merge_base`、`range`、提交数、改动文件和可直接执行的 `diff_cmd`；`dirty=true` 表示工作区还有未提交改动，评审要一并看 `git diff`。退出码 2（分支不存在、开发分支是默认分支）时把 `reason` 告诉用户并停止。按输出的 `diff_cmd` 取 diff，跳过下面第 1、2、4 步。

只看 diff、没有 RD 门禁时：

1. `git rev-parse --verify <固定点>`。失败则把错误原文告诉用户并停止。
2. 工作区相对 merge-base 的 diff：`git diff --merge-base <固定点>`
3. 未跟踪文件：`git ls-files --others --exclude-standard`
4. 提交列表：`git log --oneline <固定点>..HEAD`
5. diff 为空且没有未跟踪文件：停止，并说明没有可评审的变更。

### 3.2 找规格

按这个顺序，找到就停：

1. 用户本次给出的规格路径。
2. 提交说明里的 issue 或 RD 编号；对应读 `doc/rd/**/requirement.md`（以及用户点名的 tech-design）。
3. `docs/`、`specs/`、`.scratch/` 下与分支名或功能名相符的规格文件。
4. 仍没有：问用户规格在哪。用户说没有规格：Spec 轴记「无规格」，不派 Spec 评审。

### 3.3 找规范

搜仓库里写「代码应该怎么写」的文件。存在 `CODING_STANDARDS.md` 或 `CONTRIBUTING.md` 时，必须列入。

本仓库默认列入（文件在才读）：

- [spec-directory-structure.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-directory-structure.md)
- [spec-code-packaging.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-code-packaging.md)。子域目录下另有 `spec-code-packaging.md` 时，该子域以专页为准；没有则用这份项目级正文
- 与本次 diff 路径相关的 `doc/knowledge/base/` 规范（代码、接口协议、存储协议、函数流程、Skill、架构设计）。子域下有代码规范或函数流程规范时，该子域以子域文件为准
- 项目工作流：[spec-ai-delivery.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-ai-delivery.md)

气味清单不在仓库规范里。评审 Standards 轴之前，Read [standards-baseline.md](references/standards-baseline.md)，把全文交给该轴。

### 3.4 分轴评审

能开三个子代理时同时开，各自新上下文，只看一轴。不能并行时按 Standards、Spec、Security 的顺序做完，再写报告。禁止在子代理之间共享彼此的结论。

每轴只收到：diff 命令、提交列表、该轴的材料。材料如下。

- **Standards**：3.3 的规范文件清单，加上气味清单全文。任务：对每个违规引用「文件 + 规则」；对每个气味写出名字并摘出对应 diff。硬违规只来自仓库写成的规范。气味一律标「判断」。跳过工具已执行的检查。
- **Spec**：规格路径或正文。任务：规格要求了但缺失或只做了一部分；diff 里多出来的行为；看起来做了但实现不对。每条引用规格原句。无规格则跳过本轴。
- **Security**：Read [security-baseline.md](references/security-baseline.md) 并传入全文。任务：只评这次 diff 新引入的问题。写得出输入、到达的代码和后果，才记为发现；否则标「假设，未验证」或省略。

### 3.5 汇总报告

用下面的结构输出。三轴原文保留，只做轻量整理（补上文件和行号）。不要重排优先级到跨轴的一张总表里。

```markdown
# 代码评审报告

固定点：<ref>
变更：`git diff --merge-base <ref>`；未跟踪文件 <n> 个

## 代码实现的功能
这次代码实现的全部功能。每条写功能编号（有则写）和调用方看得到的行为。

## 对现有系统的影响
对现有流程、现有功能、接口和数据的影响。没有则写「无」。

## 代码CR意见
每条：严重程度（阻塞 / 重要 / 次要 / 判断）、位置、依据、改法。
三轴发现写在这里，不要收成一句通过。
没有阻塞项时，本节写明：无阻塞性问题。

## Standards
没有发现时写：本轴无发现。

## Spec
无规格时只写：无规格。

## Security
没有发现时写：本次 diff 无高置信安全问题。
```

## 4. 常见失败 → 处理映射

| 现象 | 可能原因 | 处理方式 |
|------|----------|----------|
| 固定点 rev-parse 失败 | 分支名或 SHA 写错 | 把错误原文给用户，停止 |
| diff 为空 | 固定点就是当前提交，或改动还没保存 | 停止。问用户是否要包含未暂存改动；未暂存已包含在 `git diff --merge-base` 里，空就说明工作区也没有差异 |
| Spec 轴在猜需求 | 没找到规格仍继续评 | 改写成「无规格」，删掉猜测 |
| 安全轴全是风格或理论风险 | 没按安全基线排除 | 删掉写不出利用步骤的条目，或降为「假设，未验证」 |
| `cr-range` 退出码 2 | 开发分支不存在，或写成了默认分支 | 把 `reason` 给用户；确认分支后加 `--branch` 重跑 |
| 意见里已有阻塞项仍要写 approved | 用空 blocking 盖住阻塞意见 | 拒绝写入。先改代码再重评；`cr-approve` 也会拒绝并列出阻塞行 |
| `cr-approve` 报缺节 | 三节标题不对或某节没有正文 | 按 §3.5 补齐后重跑 |
| 交付门禁且意见无阻塞 | 报告已写明无阻塞性问题 | 跑 `cr-approve <需求目录>` 写入 cr.json，交给 delivery-workflow 进入下一段 |
| 三轴被收成一个「LGTM」 | 汇总时重排了 | 拆回三个标题，各写最严重的一条 |

## 5. 对应代码 / 文档位置

- 气味清单：[standards-baseline.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-code-review/references/standards-baseline.md)
- 安全基线：[security-baseline.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-code-review/references/security-baseline.md)
- 门禁规则：[delivery-workflow/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/delivery-workflow/SKILL.md)
- 交付摘要：[spec-ai-delivery.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-ai-delivery.md)
- 目录规范：[spec-directory-structure.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/spec-directory-structure.md)
- 分包规范：[spec-code-packaging.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/domain/back_end/base/spec-code-packaging.md)
- 读取步骤：[project-layout/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-layout/SKILL.md)

## 6. 最小示例

- 输入：「review 一下相对 main 的改动」
- 行为：`git rev-parse --verify main` → `git diff --merge-base main` → 找规格和规范 → 三轴并行 → 按 §3.5 输出。只看 diff 时不写 `cr.json`。交付门禁且无阻塞意见时写入。

## 7. 触发评估集

应当命中：代码评审、CR 一下、review 这个 PR、review 这个分支、看这个 diff、合并前帮我看改动、自从 main 以来的改动有没有问题、对照需求看这次实现、这次提交有没有安全问题、按仓库规范审一下未提交的改动。

应当不命中：启动后端、开一个新 RD、写 PRD、建一张表、把文档同步到知识库、创建一个 skill、只问门禁 next 过了没、修这个空指针（先改代码）、部署上线、给技术信息写摘要。
