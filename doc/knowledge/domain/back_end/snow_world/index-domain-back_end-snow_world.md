# knowledge-domain-back_end-snow_world 索引

snow_world 后端：作品墙各分类的 projects 与公共能力，主入口 `back_end/application/snow_world`（`:8882`）。

## 文档

- [base](./base/index-domain-back_end-snow_world-base.md) - 本领域公用的规范与清单
- [overview-snow_world.md](./overview-snow_world.md) - snow_world 后端总体设计

## 子领域

- [baby-journal](./baby-journal/index-domain-back_end-snow_world-baby-journal.md) - 宝宝手账
- [ai-workbench](./ai-workbench/index-domain-back_end-snow_world-ai-workbench.md) - AI 工作台
- [data-display](./data-display/index-domain-back_end-snow_world-data-display.md) - 数据获取和展示
- [frontier-intel](./frontier-intel/index-domain-back_end-snow_world-frontier-intel.md) - 前沿信息获取
- [common](./common/index-domain-back_end-snow_world-common.md) - 跨分类共享（chat/LLM、router、video、file、cmd、debug）

portal、cotton_candy、fetal_movement、snow_baby 没有独立后端：portal 的服务入口就是 `application/snow_world`，三个 iOS App 的接口由 baby-journal 提供。
