# domain 索引

**domain**：各个子域。每个子域一个目录，放该子域的技术规范、架构设计和清单。

`domain` 按产品项目分为三个：`snow_world`、`drama`、`minigame`；其下再按主题落子目录。  
每层只保留一个索引，文件名规则见 [spec-knowledge.md](../spec-knowledge.md)。  
本方向清单见 [manifest-domain.md](./manifest-domain.md)。

代码分包规范、代码规范、函数流程规范：当前子域目录下有对应文件就按子域执行，没有则按 [index-knowledge.md](../index-knowledge.md) 的项目级正文。目录规范和项目工作流只读 `main`。架构设计、接口协议、数据规范、Skill 规范的项目级正文只读 `base`。

## 项目列表

- [snow_world](./snow_world/index-domain-snow_world.md) - 作品墙与门户能力：手账、AI 工作台、数据展示、前沿情报、公共能力及关联原生端
- [drama](./drama/index-domain-drama.md) - 内容分发/制作/变现：walker、operations、maker、seller 与相关客户端
- [minigame](./minigame/index-domain-minigame.md) - 小游戏：微信小游戏与 `minigame/` 工程
