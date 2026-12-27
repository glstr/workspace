# domain 索引

**domain**：各个子域。目录按 [manifest-domain.md](../main/manifest-domain.md) 的领域划分组织：一级按代码端，`back_end` 与 `front_end` 下再按产品线 `drama`、`snow_world` 分子领域。

每层只保留一个索引，文件名规则见 [spec-knowledge.md](../spec-knowledge.md)。每一级子域目录都有 `base/`，放该子域公用的 `spec-xxx` 与 `manifest-xxx`；子域目录本层只放索引、`base/` 和下一级子域。

代码分包规范、代码规范、函数流程规范：从当前子域的 `base/` 逐级向上找，有对应文件就按子域执行，都没有再读项目级 `base`。后端的架构、分包、接口协议、数据规范在 `back_end/base/`，各端目录规范在 `<端>/base/spec-directory.md`。项目目录规范和项目工作流读 `main`。

## 目录

| 名称 | 描述 | 使用场景 |
|------|------|----------|
| [back_end](./back_end/index-domain-back_end.md) | 后端：drama、snow_world | 要查或改 back_end 相关内容时，进入它的索引 |
| [front_end](./front_end/index-domain-front_end.md) | Web 前端：drama、snow_world | 要查或改 front_end 相关内容时，进入它的索引 |
| [minigame](./minigame/index-domain-minigame.md) | 小游戏 | 要查或改 minigame 相关内容时，进入它的索引 |
| [ios_app](./ios_app/index-domain-ios_app.md) | iOS 客户端 | 要查或改 ios_app 相关内容时，进入它的索引 |
