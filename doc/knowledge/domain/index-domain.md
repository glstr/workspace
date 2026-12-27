# domain 索引

**domain**：各个子域。目录按 [manifest-domain.md](../main/manifest-domain.md) 的领域划分组织：一级按代码端，`back_end` 与 `front_end` 下再按产品线 `drama`、`snow_world` 分子领域。

每层只保留一个索引，文件名规则见 [spec-knowledge.md](../spec-knowledge.md)。每一级子域目录都有 `base/`，放该子域公用的 `spec-xxx` 与 `manifest-xxx`；总体设计、专题文件和索引留在子域目录本层。

代码分包规范、代码规范、函数流程规范：从当前子域的 `base/` 逐级向上找，有对应文件就按子域执行，没有则按 [index-knowledge.md](../index-knowledge.md) 的项目级正文。目录规范和项目工作流读 `main`。架构设计、接口协议、数据规范、Skill 规范的项目级正文读 `base`。

## 领域

- [back_end](./back_end/index-domain-back_end.md) - 后端：drama、snow_world
- [front_end](./front_end/index-domain-front_end.md) - Web 前端：drama、snow_world
- [minigame](./minigame/index-domain-minigame.md) - 小游戏
- [ios_app](./ios_app/index-domain-ios_app.md) - iOS 客户端
