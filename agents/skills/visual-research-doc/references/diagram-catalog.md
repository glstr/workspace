# 图类型目录（visual-research-doc）

按关系选图，按维度做表。飞书与本地写法不同。

## 1. 选型速查

| 内容 | 图表类型 | 重点 |
|------|----------|------|
| 流程、步骤、门禁 | 流程图（`flowchart`） | 起止、分支、回退 |
| 业务流程、用户动线 | 流程图（`flowchart`） | 角色动作、页面或触点、失败回退；与数据流程分开画 |
| 架构、模块依赖；技术及上下游 | 架构图（`flowchart` 等） | 边界、依赖方向；每部分的作用 |
| 请求、资金、事件；数据流程 | 流向图或时序图（`sequenceDiagram`） | 谁向谁发送/支付什么；不同类型的流不得混画 |
| 生命周期 | 状态图（`stateDiagram-v2`） | 当前状态、迁移触发条件 |
| 对象/表关系；业务角色关系 | ER 图（`erDiagram`）或类图（`classDiagram`） | 实体、关系、已确认的基数；表补字段、职责或业务约束 |
| 多方案、规则、指标、TOP 玩家占比对照 | 对照表 | 同维度、单位、时间范围和分母 |

## 2. 选图与目录规则

- 按独立关系确定数量；无关键关系不凑数。多个图表达同一链路时合并，单图难读时按关系类型拆开。
- **图题 / 表题禁止用标题语法**（`#`～`####`），以免进入飞书目录 / Markdown TOC。
- 正确：

```markdown
**图 1：实验样本核验与指标分析**

<whiteboard type="mermaid">
sequenceDiagram
  participant Analyst as 分析侧
  participant Data as 实验数据
  Analyst->>Data: 核验样本分流
  Data-->>Analyst: 返回核验结果
  alt 分流符合预期
    Analyst->>Data: 分析结果指标
  else 发现异常
    Analyst->>Data: 排查分流与埋点
  end
</whiteboard>

读图：发现分流异常时暂停结论，先检查分流和埋点。
```

- 错误：`### 图1：一次完整实验六步`（会进目录）
- 错误：单独一节 `## 文档地图` 里用三级标题罗列每张图

## 3. 飞书写法

写入前核对当前 CLI 的 DocxXML 与画板参考。时序图、类图可优先用 Mermaid；不受支持或渲染不完整的样式改用自包含 SVG 画板。飞书回读应有原生画板和原生表格；本地使用 `mermaid` 代码块和 GFM 表。

```xml
<whiteboard type="mermaid">
sequenceDiagram
  participant Buyer as 买方
  participant Seller as 卖方
  Seller->>Buyer: 广告请求
  Buyer-->>Seller: 出价响应
</whiteboard>
```

复杂图可先落到仓库临时 `./_diagram.mmd`，再：

```xml
<whiteboard type="mermaid" path="@./_diagram.mmd"></whiteboard>
```

（`@file` 必须相对 CWD；写完删除临时文件。）

## 4. 命名约定

- 图：正文内 `**图 N：短标题**`（N 全文递增）；**不是**标题块
- 表：正文内 `**表 N：短标题**`
- 读图说明 ≤ 2 句，写在图下，不重复图内已有标签

## 5. 质量底线

- 流程图必须有明确起点和终点（或循环回到监控态）
- 决策节点写出可执行条件，禁止「视情况」
- ER 图关系两端都有实体；字段只列主键与理解关系所需外键/关键属性
- 数据流图区分请求、响应与资金方向，标清「谁向谁传什么」
- 图解释关系，表比较同维度的差异或补足对象约束；删掉重复信息，保留必要的关系图
