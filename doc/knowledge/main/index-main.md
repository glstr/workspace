# main 索引

**main**：项目整体规范与清单。跨端的规范与清单见 [base](../base/index-base.md)，各端和子域的见 [domain](../domain/index-domain.md)。读取顺序以 [index-knowledge.md](../index-knowledge.md) 为准。

## 文件

| 文件 | 描述 | 使用场景 |
|------|------|----------|
| [manifest-concepts.md](./manifest-concepts.md) | 跨项目总概念（产品线、落点、总分层用语）和交付工作流术语 | 不清楚项目里某个概念或用语时读；走交付工作流前读 §4；新增全项目共用的概念后更新 |
| [manifest-domain.md](./manifest-domain.md) | 领域划分：back_end / front_end / minigame / ios_app，以及 drama、snow_world 子领域 | 判断一项改动属于哪个领域、知识写到哪个 `domain/` 目录时读；新增或调整领域后更新 |
| [spec-directory-structure.md](./spec-directory-structure.md) | workspace 顶层 agents / doc / workflow / data / futty_golang，以及 futty_golang 第一层目录 | 新建、移动文件或选路径之前读 |
| [spec-ai-delivery.md](./spec-ai-delivery.md) | 从需求做到合入主干的门禁入口 | 开新需求、续跑需求或判断下一阶段之前读 |
| [spec-workflow-requirement.md](./spec-workflow-requirement.md) | 工作流写需求文档时知识库的读取和使用：定领域范围、读子域清单、写现状与复用和兼容方案、开发完成后更新清单 | 写或改 `requirement.md` 之前读；十段通过后更新清单时读 |
| [spec-workflow-tech.md](./spec-workflow-tech.md) | 工作流写技术文档时知识库的读取和使用：读子域清单和规范、遵循并扩展现有架构、架构变更写理由和方案对比、接口和存储满足规范、流程完成后更新架构文档 | 写或改 `tech-design.md` 之前读 |
| [spec-workflow-coding.md](./spec-workflow-coding.md) | 工作流代码开发时知识库的读取和使用：读子域清单和规范、按架构实现、代码满足目录、分包、接口、存储规范、流程完成后更新清单和架构文档 | 代码阶段写代码之前读 |
