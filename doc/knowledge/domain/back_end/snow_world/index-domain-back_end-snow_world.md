# knowledge-domain-back_end-snow_world 索引

snow_world 后端：作品墙各分类的 projects 与公共能力，主入口 `back_end/application/snow_world`（`:8882`）。

## 目录

| 名称 | 描述 | 使用场景 |
|------|------|----------|
| [base](./base/index-domain-back_end-snow_world-base.md) | 本领域公用的规范与清单 | 查本领域的定位、边界、代码目录、接口，或修改前要遵守的规范时，先读这里 |
| [baby-journal](./baby-journal/index-domain-back_end-snow_world-baby-journal.md) | 宝宝手账 | 要查或改 baby-journal 相关内容时，进入它的索引 |
| [ai-workbench](./ai-workbench/index-domain-back_end-snow_world-ai-workbench.md) | AI 工作台 | 要查或改 ai-workbench 相关内容时，进入它的索引 |
| [data-display](./data-display/index-domain-back_end-snow_world-data-display.md) | 数据获取和展示 | 要查或改 data-display 相关内容时，进入它的索引 |
| [frontier-intel](./frontier-intel/index-domain-back_end-snow_world-frontier-intel.md) | 前沿信息获取 | 要查或改 frontier-intel 相关内容时，进入它的索引 |
| [common](./common/index-domain-back_end-snow_world-common.md) | 跨分类共享（chat/LLM、router、video、file、cmd、debug） | 要查或改 common 相关内容时，进入它的索引 |

portal、cotton_candy、fetal_movement、snow_baby 没有独立后端：portal 的服务入口就是 `application/snow_world`，三个 iOS App 的接口由 baby-journal 提供。
