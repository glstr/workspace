---
name: "project-code-review"
description: "对固定点以来的 diff 做规范、需求、安全三轴评审并输出分档报告，禁止写 cr.json 或自评合入。Invoke when 用户要求代码评审、CR、review 分支、PR、diff，或合并前看改动。"
---

# 项目代码评审（project-code-review）

对一份已经存在的 diff 出三轴报告：规范、需求、安全。三轴并排，不合成一个通过或拒绝。报告给评审人看。Delivery Gate 的代码评审段仍由人把 `cr.json` 写成 `approved`，或由 `cr=` 退出 0。

本 Skill 与全局 builtin `code-review` 不同名。在本仓库，用户要求评审 diff、分支或 PR 时走本 Skill。

## 0. 硬约束

- 固定点解析失败，或相对该点没有 diff、也没有未跟踪文件：停在这里，不开始三轴。
- 三轴分开写。禁止用一条「总体通过」盖住另一轴的问题。
- 规范文件里的规则压过气味。气味只标「判断」。格式化和 lint 已经拦住的不重复报。
- 安全轴只记这次 diff 新引入、并且写得出利用步骤的问题。原有问题、风格、拒绝服务、限流、磁盘上已有密钥，不写进安全发现。
- 没有规格时，Spec 轴写「无规格」，禁止编造需求。
- 禁止修改 `cr.json`，禁止把 `status` 写成 `approved`，禁止合并或推送。用户要求自批时，停下来说明须由人批。

## 1. 作用与触发时机

| 场景 | 是否必须 Invoke |
|------|----------------|
| 代码评审、CR、review 这个分支 / PR / diff、合并前看改动、自从某次提交以来 | 是 |
| 用户给了 commit、分支、tag、`main`、`HEAD~N` | 是 |
| 只问某个 RD 的门禁过了没有、下一阶段是什么 | 否，走 delivery-workflow |
| 开需求、写 PRD、改 tech-design | 否，走 rd-workflow |
| 按评审意见改代码 | 否。先出完报告；用户明确要求再改。改完仍不得自批 |
| 创建 Skill | 否，走 skill-factory |

## 2. 前置检查

- [ ] 在 git 根目录工作：`git rev-parse --show-toplevel`
- [ ] 用户给了固定点。没给就问，禁止猜 `main`
- [ ] 确认本次只出报告，不写 `doc/rd/**/cr.json`

## 3. 执行流程

### 3.1 钉死固定点并取出变更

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

- [directory-structure-spec.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/directory-structure-spec.md)
- [code-packaging-spec.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/code-packaging-spec.md)。层序与目录形态以 [project-overview.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/project-overview.md) 为准。领域专页只补充命名，不改写该层序
- 与本次 diff 路径相关的 `doc/knowledge/base/` 规范（接口、数据、目录、交付）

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
# 代码评审

固定点：<ref>
变更：`git diff --merge-base <ref>`；未跟踪文件 <n> 个

## Standards
每条：严重程度（阻塞 / 重要 / 次要 / 判断）、位置、规范引用或气味名、证据、影响、改法
没有发现时写：本轴无发现。

## Spec
每条：严重程度、规格原句、位置、缺了什么或多了什么或实现哪里不对、改法
无规格时只写：无规格。

## Security
每条：严重程度（阻塞 / 重要）、文件与行号、类别、利用步骤、改法
写不出利用步骤的放在「假设，未验证」。
没有发现时写：本次 diff 无高置信安全问题。

## 测试
已看到的测试，以及哪段新行为没有对应测试。

## 分轴摘要
- Standards：<条数>。最严重：<一句话或无>
- Spec：<条数>。最严重：<一句话或无规格>
- Security：<条数>。最严重：<一句话或无>

本报告不写入 cr.json，也不表示代码评审门禁通过。合入须人把 cr.json 的 status 设为 approved，或让 workflow.env 的 cr= 退出 0。
```

## 4. 常见失败 → 处理映射

| 现象 | 可能原因 | 处理方式 |
|------|----------|----------|
| 固定点 rev-parse 失败 | 分支名或 SHA 写错 | 把错误原文给用户，停止 |
| diff 为空 | 固定点就是当前提交，或改动还没保存 | 停止。问用户是否要包含未暂存改动；未暂存已包含在 `git diff --merge-base` 里，空就说明工作区也没有差异 |
| Spec 轴在猜需求 | 没找到规格仍继续评 | 改写成「无规格」，删掉猜测 |
| 安全轴全是风格或理论风险 | 没按安全基线排除 | 删掉写不出利用步骤的条目，或降为「假设，未验证」 |
| 用户要求把 cr.json 改成 approved | 把报告当成了门禁 | 拒绝写入。说明须人批 |
| 三轴被收成一个「LGTM」 | 汇总时重排了 | 拆回三个标题，各写最严重的一条 |

## 5. 对应代码 / 文档位置

- 气味清单：[standards-baseline.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-code-review/references/standards-baseline.md)
- 安全基线：[security-baseline.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-code-review/references/security-baseline.md)
- 门禁规则：[delivery-workflow/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/delivery-workflow/SKILL.md)
- 交付摘要：[ai-delivery.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/base/ai-delivery.md)
- 目录规范：[directory-structure-spec.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/directory-structure-spec.md)
- 分包规范：[code-packaging-spec.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/doc/knowledge/main/code-packaging-spec.md)
- 读取步骤：[project-layout/SKILL.md](file:///Users/sweetie/pengbaojiang/code/gosrc/gopath/src/github.com/glstr/workspace/agents/skills/project-layout/SKILL.md)

## 6. 最小示例

- 输入：「review 一下相对 main 的改动」
- 行为：`git rev-parse --verify main` → `git diff --merge-base main` → 找规格和规范 → 三轴并行 → 按 §3.5 输出。不改 `cr.json`。

## 7. 触发评估集

应当命中：代码评审、CR 一下、review 这个 PR、review 这个分支、看这个 diff、合并前帮我看改动、自从 main 以来的改动有没有问题、对照需求看这次实现、这次提交有没有安全问题、按仓库规范审一下未提交的改动。

应当不命中：启动后端、开一个新 RD、写 PRD、建一张表、把文档同步到知识库、创建一个 skill、只问门禁 next 过了没、修这个空指针（先改代码）、部署上线、给技术信息写摘要。
