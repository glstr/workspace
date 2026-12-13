# knowledge-domain 索引

**domain**：各领域的**概念定义、详细设计、服务架构、服务分层**。  
`domain` **按产品项目**分为三个：`snow_world`、`drama`、`minigame`；其下再按主题落子目录。  
每层只保留一个索引，文件名是 `index-` 加该目录相对 `doc/knowledge` 的路径。规则见 [spec-file-naming.md](../spec-file-naming.md)。  
代码分包规范、代码规范、函数流程规范：当前领域目录下有对应文件就按领域执行，没有则按 [index-knowledge.md](../index-knowledge.md) 的项目级正文。目录规范与架构规范只读 `main`。接口协议、存储协议、Skill 规范只读 `base`。项目工作流只读 [spec-ai-delivery.md](../spec-ai-delivery.md)。

## 项目列表

- [snow_world](./snow_world/index-domain-snow_world.md) - 作品墙与门户能力：手账、AI 工作台、数据展示、前沿情报、公共能力及关联原生端
- [drama](./drama/index-domain-drama.md) - 内容分发/制作/变现：walker、operations、maker、seller 与相关客户端
- [minigame](./minigame/index-domain-minigame.md) - 小游戏：微信小游戏与 `minigame/` 工程
