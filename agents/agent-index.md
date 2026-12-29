# agents 索引

仓库根目录 Agent 配置：Skill 与 command 均放于此，**禁止再写入 `doc/.agent/`（已废弃）**。

## 子目录

- [skills](./skills) - 项目 Skill，详细清单见 [agent-skills-index.md](./skills/agent-skills-index.md)
- [command](./command) - 操作命令，见 [agent-command-index.md](./command/agent-command-index.md)

## 落盘硬约束

| 类型 | 唯一真实路径 | 软链（只读） |
|------|--------------|--------------|
| 新建 / 修改 Skill | `agents/skills/<name>/SKILL.md` | `.cursor/skills` → `agents/skills` |
| 新建 / 修改 command | `agents/command/` | （按需） |
| Agent 总索引 | `agents/agent-index.md` | — |
| Skill 索引 | `agents/skills/agent-skills-index.md` | — |

后续**新建 Skill 必须先落到仓库根 `agents/skills/`**，并更新 `agent-skills-index.md` + 本文件快速入口（如适用）。

## Skill 快速入口（按场景推荐）

| 场景 | 优先 Invoke 的 Skill |
|------|-------------------|
| 开新需求 / 立项 / 写 PRD / 开 Tech Design / 给已有 RD 加功能 / 更新进度 | **delivery-workflow**（十段门禁；文档规则见其 `references/rd-docs.md`；新增功能：需求→技术文档→代码→最后 progress）|
| 新增 / 修改代码 / 改文档前需先读知识库 | knowledge-aware（先读 spec-knowledge / main / base / domain；用户要求才同步）|
| 建知识库目录骨架 / 新增 domain·main·base 文档 | knowledge-builder（正文目录 main/base/domain；自身规范是根目录 spec-knowledge.md；只有索引 index-xxx、规范 spec-xxx、清单 manifest-xxx 三种文件）|
| 创建 / 新增一个 Skill 本身 | skill-factory（强制写入 `agents/skills/` + 更新索引 + 验证）|
| 启动 / 停止 / 重启 / 看日志 全栈服务 | local-deployer（封装 start_all.sh）|
| 发飞书消息 / 建文档 / 日历 / 审批 | feishu-cli（封装 lark-cli）|
| 建表 / 导入 schema / 同步 MySQL DDL | mysql-schema-applier（双轨建表 + 校验）|
| Stripe CLI 安装登录 / sandbox / Webhook listen·trigger / 资源 API | **stripe-cli**（默认 test/sandbox，禁止未授权 live 写）|
| 新建/移动/输出文件，或在 back_end 写 Go / 加 HTTP 接口 | **project-layout**（先读 main 目录规范；写 Go 再读分包规范，层序遵守 spec-architecture。Skill 不复述这两份正文）|
| 检索 AI Coding 主流方式、知识库、流程、harness、成熟应用模式及优缺点 | **ai-coding-landscape**（应用模式写怎么用、优点、缺点；先读基线再检索；不改仓库）|
| 调研海外支付平台的能力、价格、接入、促销、扣费失败、汇率 | **overseas-payment-research**（苹果、Google Play、Stripe、PayPal；官方文档成文）|
| 从需求做到合入主干 / 检查 RD 下一阶段 | **delivery-workflow**（Delivery CLI 为门禁真源；先 next；部署＝开发分支推远端并合入 master；主 Agent 调度，每段新建子 Agent）|
| 工作流各阶段用什么命令 / Skill / 知识库文档 | **workflow-stage-map**（阶段总表 + 三份清单，标使用场景和具体功能）|
| 代码评审 / CR / review 分支、PR、diff / 合并前看改动 | **project-code-review**（功能、影响、CR 意见；交付门禁无阻塞时写 cr.json 并进入下一段）|
| 明确要调研某项内容并输出调研文档 | **visual-research-doc**（先确认主题与业务/技术偏向；按对应维度成文；关系画图，对比用表）|
