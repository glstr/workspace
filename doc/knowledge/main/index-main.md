# main 索引

**main**：项目整体规范与清单。跨端的规范与清单见 [base](../base/index-base.md)，各端和子域的见 [domain](../domain/index-domain.md)。读取顺序以 [index-knowledge.md](../index-knowledge.md) 为准。

## 文件

| 文件 | 描述 | 使用场景 |
|------|------|----------|
| [manifest-concepts.md](./manifest-concepts.md) | 跨项目总概念（产品线、落点、总分层用语） | 不清楚项目里某个概念或用语时读；新增全项目共用的概念后更新 |
| [manifest-domain.md](./manifest-domain.md) | 领域划分：back_end / front_end / minigame / ios_app，以及 drama、snow_world 子领域 | 判断一项改动属于哪个领域、知识写到哪个 `domain/` 目录时读；新增或调整领域后更新 |
| [spec-directory-structure.md](./spec-directory-structure.md) | workspace 顶层 agents / doc / workflow / data / futty_golang，以及 futty_golang 第一层目录 | 新建、移动文件或选路径之前读 |
| [spec-ai-delivery.md](./spec-ai-delivery.md) | 从需求做到合入主干的门禁入口 | 开新需求、续跑需求或判断下一阶段之前读 |
