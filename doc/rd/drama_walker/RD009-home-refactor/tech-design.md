# RD009 首页重构 - 技术设计

> 对应需求：[requirement.md](./requirement.md)
> 前置：RD002 drama_walker 首页、搜索、目录货架。本版不接入 RD004 推荐。
> 状态：`草稿`
> 覆盖功能：F01 F02 F03 F04 F05
> 范围不超过 PRD §2.3。站名固定 `Drama walker`，介绍固定 `the workd of story makes you happy`。

## 1. 技术卡片

| 字段 | 内容 |
|------|------|
| RD | RD009 |
| 文档名 | 首页重构 - 技术设计 |
| 技术负责人 | glstr |
| 日期 | 2026-12-26 |
| 版本 | v0.1 |
| 状态 | 草稿 |
| 涉及端 | drama_walker 前端首页；内容领域目录列表做最小分页 |
| 涉及存储 | 继续读 `data/gldrama/catalog.json`，进程内缓存。本版不改 MySQL |
| 新增外部依赖 | 无。无限下拉用浏览器 `IntersectionObserver` |
| 开发分支 | `feat-home-refactor`（一组） |
| 预估工期 | 2 人日 |

## 2. 需求映射

| 功能 | 落点 | 说明 |
|------|------|------|
| F01 顶部居中站名和介绍 | 前端 `front_end/drama_walker/src/pages/Home.tsx`、`src/index.css` | 首页最上方水平居中展示 `Drama walker`，其下居中展示 `the workd of story makes you happy`；加载中与失败重试仍保留 |
| F02 首页搜索框 | 前端 `Home.tsx`；搜索结果页继续走现有 `/search` | 站名介绍下方保留搜索框。去掉首尾空格后非空才跳转现有结果页；空词留在首页 |
| F03 popular banner | 前端 `Home.tsx`、`src/components/HomeBanner.tsx`；目录列表按热度取前 9 条 | 默认 1 个 banner，标题 `popular`，3 列最多 9 张。组件可上下排列多个 banner |
| F04 you may also like feed | 前端 `Home.tsx`、`src/config/api.ts`；后端修改目录列表分页 | feed 标题 `you may also like`，2 列。首批 2 张，滑近底部再取下一批。没有更多显示「没有更多了」 |
| F05 首页旧模块下线 | 前端 `Home.tsx`；底栏继续用现有 `src/components/TabBar.tsx` | 首页不再渲染 Tab 入口、热词和搜索历史、本周主推单卡、继续观看、For You、题材栏、新品、Trend |

## 3. 整体架构

浏览器首页通过 Vite 同源代理访问 drama_walker API（`:8883`，前缀 `/drama_walker`）。首页先完成现有游客准备，再按热度分页读取目录：前 9 条给 popular，其后按批给 you may also like。搜索提交只做前端跳转，结果页继续调用现有搜索。点卡片进入现有播放路由。目录正文仍从 `data/gldrama/catalog.json` 读入进程内存。

```mermaid
flowchart TD
  subgraph Browser[浏览器 drama_walker :5174]
    HOME[Home.tsx 三段首页 F01 F02 F05]
    BANNER[HomeBanner.tsx F03]
    FEED[feed 无限下拉 F04]
    APIJS[config/api.ts]
    TAB[TabBar.tsx 不改]
    SEARCHPG[Search.tsx 不改]
  end
  subgraph BE[drama_walker 后端 :8883]
    R[application/drama_walker/router.go]
    H[content/handler/catalog.go]
    S[content/service]
    REPO[content/repo]
    DAL[content/repo/dal/db/catalog.go]
  end
  DISK[(data/gldrama/catalog.json)]
  HOME --> BANNER
  HOME --> FEED
  HOME --> TAB
  HOME --> APIJS
  FEED --> APIJS
  APIJS -->|HTTP JSON| R --> H --> S --> REPO --> DAL --> DISK
  HOME -->|跳转 /search| SEARCHPG
```

### 3.1 功能流程时序图

打开首页并展示三段结构（F01 F03 F05）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant H as Home.tsx
  participant API as content/handler
  participant S as content/service
  U->>H: 打开 / 或底栏点首页
  H-->>U: 立即展示居中站名、介绍和搜索框
  H->>API: 现有游客准备
  H->>API: 目录列表 sort=heat offset=0 limit=11
  API->>S: 过滤后按 heat 降序再切片
  S-->>H: 前 9 条与随后最多 2 条
  H-->>U: popular 3x3 与 you may also like 首批；失败则原因与重试
```

首页搜索（F02）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant H as 首页搜索框
  participant S as 现有搜索结果页
  U->>H: 输入关键词并提交
  alt 去掉首尾空格后为空
    H-->>U: 留在首页，不跳转
  else 关键词非空
    H->>S: 跳转现有搜索结果页并带上关键词
    S-->>U: 现有检索、高亮与结果卡片
  end
```

点击 banner 或 feed 卡片（F03 F04）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant H as 首页卡片
  participant P as 现有播放页
  U->>H: 点击 popular 或 you may also like 中的卡片
  H->>P: 按 type 进入视频、漫画或小说播放路由
  P-->>U: 沿用现有播放或阅读
```

you may also like 无限下拉（F04）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant F as feed
  participant API as 目录列表
  F-->>U: 先展示第一批 2 列卡片
  U->>F: 向下滑近底部
  alt 还有更多
    F->>API: sort=heat offset=9+已展示条数 limit=2
    API-->>F: 下一批 items 与 has_more
    F-->>U: 追加卡片，已展示卡片仍在
  else 没有更多
    F-->>U: 显示没有更多了，不再请求
  else 本批失败
    F-->>U: 保留已展示卡片，显示原因和重试
  end
```

### 3.2 方案对比与选择

无限下拉的数据怎么取：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 首页仍一次拉全量目录，前端按批切开渲染 | 后端零改动，与 PRD「沿用现有目录接口」字面一致 | 首屏仍等全量列表；目录变长后首页请求变重。PRD §6 要求首屏先出第一批、后续批次下拉时再追加 |
| 方案 B | 修改目录列表，增加可选 `sort`、`offset`、`limit`。不传这些参数时仍返回全量，行为与现状相同 | 首页可按批取数；Tab 页、详情页、现有搜索内部读目录都不带新参数，现有调用方不受影响 | 目录列表多三个可选查询参数 |

对比优劣：方案 A 实现短，但把无限下拉做成纯前端切片，对不上「后续批次在下拉时再追加」。交付门禁还要求接口设计里至少有一条标明新增或修改的 HTTP。方案 B 是无限下拉真正需要的最小接口变更，且默认兼容现有调用方。**选择方案 B。** 不新增独立 feed 路径，不接入 RD004 推荐。

多个 banner 的数据从哪来：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 本版新增运营配置接口，后台下发多个 banner | 以后运营可配 | PRD §2.3 明确不做运营后台配置多个 banner |
| 方案 B | `HomeBanner` 接收 banner 数组。默认数据只组装 1 个 `popular`。排列能力用组件入参验证 | 满足 F03 的组件能力，范围不超出 PRD | 本版没有配置入口，AC-06 用测试数据传入两个 banner |

对比优劣：方案 A 超出 IN SCOPE。**选择方案 B。**

feed 批次大小：PRD §7.2 把批次大小留给技术文档。当前种子目录 12 条，popular 取走前 9 条后 feed 剩 3 条。**选择每批 2 张**（正好 2 列一行），这样剩余条数多于首批，AC-08 能在现有目录上验收连续下拉。

## 4. 详细设计

### 4.1 分组、依赖与实现顺序

F01～F05 合成一组，不拆分。原因：五个功能都落在首页 `/`；F03、F04 都依赖按热度分页后的同一份目录；F01、F02、F05 决定同一页的三段骨架；F04 排在全部 banner 下方，必须等 F03 的 banner 列表先定下来。

只有一组，组名 `home-refactor`，开发分支 `feat-home-refactor`。workspace 里代码实际在 `futty_golang/`；知识库路径仍写 `front_end/`、`back_end/`。

依赖关系：目录分页与热度排序 → 前端目录客户端 → 首页骨架 F01/F02/F05 → banner F03 → feed 无限下拉 F04。

实现顺序按下表「顺序」列。先改目录读取与列表接口，再改首页。

### 4.2 全部改动点

路径相对仓库根。落点依据：前端按 `doc/knowledge/domain/front_end/base/spec-directory.md` §2 的 `src/pages/`、`src/components/`、`src/config/`。后端内容领域存量仍在 `back_end/projects/drama_walker/content/{handler,service,repo}/`，见 `doc/knowledge/domain/back_end/drama/drama_walker/content/base/manifest-codebase.md`；本版只改这些已有文件，不新造目录。目录种子按 `spec-directory-structure.md` §5.2 仍用 `data/gldrama/`。路由文件本版不改，列表路径保持原样。

| 顺序 | 功能点 | 改动点（文件） | 变更 | 内容 | 影响面 | 现有流程 | 现有功能 |
|------|--------|----------------|------|------|--------|----------|----------|
| 1 | F03 F04 | `back_end/projects/drama_walker/content/repo/dal/db/catalog.go` | 修改 | `List` 保持原签名与全量返回，供搜索继续调用。新增按 `type`/`q` 过滤后可选 `sort=heat`、再按 `offset`/`limit` 切片的读取。`sort=heat` 时 heat 降序，同分保持文件原顺序 | 目录读取多一种切片方式 | 无 | 无。不传新参数时全量结果与现在一致 |
| 2 | F03 F04 | `back_end/projects/drama_walker/content/repo/repo.go` | 修改 | `CatalogRepo` 增加分页读取方法 | 仓储接口变宽 | 无 | 无 |
| 3 | F03 F04 | `back_end/projects/drama_walker/content/service/service.go` | 修改 | 增加分页列表；校验 `sort` 只能空或 `heat`，`offset` 为大于等于 0 的整数，`limit` 为 1～50 的整数。搜索仍走原来的全量 `List` | 内容服务入口 | 影响现有「内容搜索内部读目录」流程时必须继续走全量 List，不得改成默认分页 | 影响现有搜索所依赖的目录全量读取；本版保持该读取不变 |
| 4 | F03 F04 | `back_end/projects/drama_walker/content/handler/catalog.go` | 修改 | 解析可选 `sort`/`offset`/`limit`。三个都不传则走旧全量列表。任一参数非法则 `error_code=400`、`error_msg=参数无效`。分页成功时在原信封上增加 `total`、`offset`、`limit`、`has_more` | 首页与测试的目录 HTTP 入口 | 影响现有「打开 Tab 页拉取目录」流程：Tab 页不传新参数，仍拿全量 | 影响现有目录列表接口：增加可选分页，默认语义不变 |
| 5 | F03 F04 | `front_end/drama_walker/src/config/api.ts` | 修改 | `catalogAPI.list` 增加可选 `sort`/`offset`/`limit`；返回类型补上 `total`、`has_more`。不传新参数的调用保持原查询串 | 前端目录客户端 | 无 | 影响现有 `catalogAPI.list`：首页改为带分页参数；Tab 页继续无参调用 |
| 6 | F03 | `front_end/drama_walker/src/components/HomeBanner.tsx` | 新建 | 接收 banner 数组。每个 banner 渲染标题和 3 列卡片，最多 9 张。多个 banner 按数组顺序从上到下排列。不足 9 张有几张展示几张。卡片跳转规则与现状首页一致 | 新组件 | 无 | 无 |
| 7 | F01 F02 F03 F04 F05 | `front_end/drama_walker/src/pages/Home.tsx` | 修改 | 改成三段：居中站名介绍、搜索框、banner 加 feed。去掉 Tab 入口、热词和搜索历史、本周主推单卡、继续观看、For You、题材栏、新品、Trend，也不再为这些模块请求首页布局、Tab 配置和观看历史。站名介绍搜索框在内容加载期间也展示。目录失败显示原因和重试。popular 取热度前 9 条。feed 首批 `offset=9`、`limit=2`，滑近底部再取下一批。空目录时 banner 不展示卡片。搜索占位沿用现有文案，不再写入本地搜索历史 | 首页整页 | 影响现有打开首页、首页搜索提交、从首页卡片进入播放的流程 | 影响现有首页：旧模块离开首页；底栏、搜索结果页、播放页、`/tab/:tabKey` 路由保留 |
| 8 | F01 F03 F04 | `front_end/drama_walker/src/index.css` | 修改 | 站名与介绍水平居中；popular 复用 3 列网格；feed 保持 2 列；宽度 360px～430px 时不错位 | 首页相关样式 | 无 | 无 |

不改动：`Search.tsx`、`TabPage.tsx`、`TabBar.tsx`、`App.tsx` 路由表、播放页、个人中心、`i18n.ts` 已有词条、首页布局与 Tab 配置的后端接口、搜索接口语义、MySQL、`catalog.json` 文件内容。`/tab/:tabKey` 仍注册，只是首页不再放入口。

### 4.3 关键技术细节

- **代码现状（设计依据，2026-12-26）**：`Home.tsx` 顶部品牌是靠左的 `Glstr World` 与「短剧 · 网文 · 漫画」。内容区同时渲染 Tab、热词、搜索历史、本周主推单卡、继续观看、For You、题材栏、新品、Trend 3×3 和一次铺开的 Feed。目录列表现在只认 `type`、`q`，返回全量 `items`。前端再按 `heat` 降序。当前种子 12 条，文件顺序已经等于热度降序。现有搜索走独立搜索路径，内部调用目录全量 `List`。Tab 页调用无参或只带 `type=video` 的目录列表。
- **游客准备**：首页继续先走现有游客准备，再拉目录。失败算首页加载失败，显示原因和重试。
- **热度顺序**：popular 与 feed 都使用 `sort=heat`。前端不再自己重排，避免分页切片和全量排序不一致。
- **去重**：popular 固定 `offset=0`、`limit=9`。feed 从 `offset=9` 起按批取，同一 `id` 不会同时出现在两块。
- **首屏请求**：内容区第一次请求 `sort=heat&offset=0&limit=11`，前 9 条给 popular，其后最多 2 条给 feed 首批。这样首屏只打一页目录，后续下拉再请求。
- **has_more**：`offset+len(items) < total` 时为 true。feed 在 `has_more=false` 时显示「没有更多了」。
- **不足与空目录**：popular 不足 9 张不拿 feed 补齐。目录为空时 banner 区可显示空状态，不报错白屏。feed 无剩余时直接「没有更多了」。
- **多个 banner**：页面默认传入 `[{ title: 'popular', items: 前 9 条 }]`。组件按数组渲染。AC-06 由测试向该组件传入两个 banner。
- **文案**：站名、介绍、`popular`、`you may also like` 写死为 PRD 原文，不跟语言切换改这四处。搜索占位继续用现有 `searchPh`。
- **搜索**：提交时 `trim`；空则不跳转。非空则进入现有 `/search?q=`。本版首页不再展示热词和最近 8 条历史，也不再写 `glstr:search`。
- **播放去向**：`video` → `/play/video/:id`，`comic` → `/play/comic/:id`，其余 → `/play/novel/:id`。
- **失败重试**：首屏目录失败时站名、介绍、搜索框仍在，内容区显示原因和重试。feed 某一批失败时已展示卡片保留，只重试本批。
- **无限下拉触发**：feed 底部放哨兵节点，用 `IntersectionObserver` 在滑近时请求下一批；请求进行中不重复触发。
- **兼容**：移动端竖屏 360px～430px 时 3×3 与 2 列不错位。桌面沿用现有窄屏壳。

### 4.4 风险

| 风险 | 影响 | 处理 |
|------|------|------|
| 分页默认值若改成切片，Tab 页会少卡片 | 现有 Tab 页货架不完整 | 三个新参数都不传时返回全量，与现在一致 |
| 搜索内部若改走分页 List | 搜索漏结果 | 搜索继续调用全量 `List` |
| 当前目录 feed 只剩 3 条 | 批次过大则看不到第二次加载 | 每批 2 张 |
| 介绍原文是 `workd` | 可能被误改成 `world` | 按评审通过的原文展示 |
| 种子文件顺序目前已按热度排好 | 以后插入乱序条目时，不传 `sort` 的旧调用方仍看到文件顺序 | 首页显式传 `sort=heat`；旧调用方保持文件顺序，与现状一致 |

## 5. 接口设计

内容类接口沿用现有信封：`error_code`、`error_msg`、`request_id`，列表在 `items`。成功时 `error_code=0`。本版只修改下面这一条 HTTP。首页还会调用现有游客准备和搜索结果页自己的现有搜索；那些路径本版不改，因此不列入变更接口，避免把未改接口标成修改。调用方式：游客准备仍走现有设备注册、游客签发和当前用户读取；搜索结果页仍按关键词请求现有搜索。

### 5.1 目录列表 F03 F04

变更：修改

请求 `GET /drama_walker/catalog/list`

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| type | 否 | 现有过滤：`video` / `novel` / `comic`。空则不过滤 |
| q | 否 | 现有过滤：标题、简介、标签包含该词。空则不过滤 |
| sort | 否 | 新增。空则保持文件顺序。`heat` 表示按热度降序，同分保持文件原顺序。其他值非法 |
| offset | 否 | 新增。从 0 开始的起始下标。出现 `sort` 或 `limit` 但缺省 `offset` 时按 0 |
| limit | 否 | 新增。本批条数，1～50。不传且也不传 `sort`、`offset` 时返回过滤后的全量 |

不传 `sort`、`offset`、`limit` 时，返回与现在相同的全量列表，可只带原有的 `type`、`q`。

请求示例：

```http
GET /drama_walker/catalog/list?sort=heat&offset=0&limit=11
```

兼容旧调用的请求示例：

```http
GET /drama_walker/catalog/list
GET /drama_walker/catalog/list?type=video
```

返回参数：

| 字段 | 说明 |
|------|------|
| error_code | 0 成功；400 参数无效 |
| error_msg | 成功为 `success`；失败为 `参数无效` |
| request_id | 请求追踪 ID |
| items | 本批内容。元素至少含 `id`、`type`、`title`、`cover_url`、`heat`、`summary` |
| total | 过滤并可选排序后的总条数。全量旧调用也可带上，旧调用方可以忽略 |
| offset | 本批起始下标。全量旧调用为 0 |
| limit | 本批请求条数。全量旧调用等于 `total` |
| has_more | 后面是否还有条目 |

成功返回示例（分页，节选字段）：

```json
{"error_code":0,"error_msg":"success","request_id":1,"items":[{"id":"v_night_shift","type":"video","title":"夜班便利店","cover_url":"https://picsum.photos/seed/nightdrama/400/560","heat":99,"summary":"九集短剧：前三集免费，第四集起付费。打烊之后，监控里多了一个人。"}],"total":12,"offset":0,"limit":11,"has_more":true}
```

兼容旧调用的成功返回示例：

```json
{"error_code":0,"error_msg":"success","request_id":1,"items":[{"id":"v_night_shift","type":"video","title":"夜班便利店","cover_url":"https://picsum.photos/seed/nightdrama/400/560","heat":99}],"total":12,"offset":0,"limit":12,"has_more":false}
```

失败返回码：

| error_code | 含义 | error_msg 示例 | 触发 |
|------------|------|----------------|------|
| 400 | 参数无效 | `参数无效` | `sort` 不是空或 `heat`；`offset` 不是大于等于 0 的整数；`limit` 不是 1～50 的整数 |

失败返回示例：

```json
{"error_code":400,"error_msg":"参数无效","request_id":1,"items":[]}
```

`offset` 超出 `total` 时仍成功，`items` 为空数组，`has_more=false`。

## 6. 数据模型

本版不改库，不改 `catalog.json` 结构。目录由 `content/repo/dal/db/catalog.go` 启动后一次读入内存切片，之后只读这份切片。

### 6.1 现有存储、索引与查询语句

| 存储 | 索引 | 值 | 读取方式 |
|------|------|----|----------|
| 文件 `data/gldrama/catalog.json` | 无数据库索引。文件内 `items` 数组下标就是文件顺序 | 内容条目，含 `id`、`type`、`heat`、`title`、`cover_url` | 进程启动后读入内存 |
| 内存切片 `items` | 数组下标；按 `id` 查找详情时线性扫描 | 同一批条目，列表返回时去掉章节、页和分集正文 | 过滤 `type`/`q` 后，可选按 heat 排序，再按下标切片 |
| 内存查找详情 | 按 `id` + `type` | 完整条目 | 现有详情读取，本版不改 |

按热度取 popular 前 9 条的查询语句：

```sql
SELECT id, type, title, cover_url, heat, summary
FROM dw_catalog
ORDER BY heat DESC, file_index ASC
LIMIT 9 OFFSET 0;
```

feed 从第 9 条之后按批读取的查询语句：

```sql
SELECT id, type, title, cover_url, heat, summary
FROM dw_catalog
ORDER BY heat DESC, file_index ASC
LIMIT 2 OFFSET 9;
```

不传分页参数时沿用的全量查询语句：

```sql
SELECT id, type, title, cover_url, heat, summary
FROM dw_catalog
ORDER BY file_index ASC;
```

`type`、`q` 过滤与现在相同：`type` 相等；`q` 对标题、简介、标签做包含匹配。

### 6.2 若落库时的表与索引

本需求范围外不建这些表。若后续把目录迁到 MySQL，建议表 `dw_catalog`：主键 `id`；列 `type`、`heat`、`title`、`cover_url`、`summary`、`tags`、`file_index`。索引：`PRIMARY KEY(id)`，列表用 `KEY idx_heat_file (heat DESC, file_index ASC)`，按类型过滤用 `KEY idx_type (type)`。

```sql
SELECT id, type, title, cover_url, heat, summary
FROM dw_catalog
WHERE type = ?
ORDER BY heat DESC, file_index ASC
LIMIT ? OFFSET ?;
```

## 7. 测试方案

用例断言调用方看得到的页面文案、布局、跳转，以及 HTTP 的 `error_code` 和 `items`。预期来自 PRD AC 与 §5 规则。不断言内部函数调用顺序。每条后端用例打真实 HTTP，可重复执行。

### 7.1 前端测试

自动化测试阶段把浏览器流程落盘为 `tests/fe.sh`（本阶段不写、不执行该脚本）。前端测试用真实浏览器打开 `http://127.0.0.1:5174`，按页面做操作，不断言 React 内部 state。

关键浏览器操作流程：

| 编号 | 功能 | 前端地址 | 操作 | 断言 |
|------|------|----------|------|------|
| FE-01 | F01 | `http://127.0.0.1:5174/` | 打开首页，查看最上方 | 水平居中显示 `Drama walker`，其下居中显示 `the workd of story makes you happy`；看不到 `Glstr World` 和「短剧 · 网文 · 漫画」 |
| FE-02 | F01 | 同上 | 停掉后端后打开首页，再启动后端点重试 | 先出现错误原因与重试；重试后出现站名、搜索框、popular 和 feed |
| FE-03 | F02 | 同上 | 在搜索框输入已有剧名「夜班」并提交 | 进入现有搜索结果页，地址带该关键词，结果页展示现有搜索结果 |
| FE-04 | F02 | 同上 | 搜索框为空或只输入空格，点搜索 | 仍停留在首页 `/` |
| FE-05 | F03 | 同上 | 等目录加载完成 | 搜索框下方标题为 `popular`，卡片 3 列，最多 9 张；默认只有这一个 banner |
| FE-06 | F03 | 同上 | 点击 popular 中一张卡片 | 进入该内容现有播放页 |
| FE-07 | F03 | 同上 | 用可渲染两个 banner 的测试数据打开首页 | 两个 banner 从上到下排列，每个都是 3×3 |
| FE-08 | F04 | 同上 | 查看 popular 下方 | 标题为 `you may also like`，卡片按 2 列排列 |
| FE-09 | F04 | 同上 | 向下滑到 feed 底部附近 | 自动出现下一批卡片，已出现的卡片仍在 |
| FE-10 | F04 | 同上 | 一直下拉直到 feed 数据用尽 | 显示「没有更多了」，不再追加新卡片 |
| FE-11 | F04 | 同上 | 点击 you may also like 中一张卡片 | 进入该内容现有播放页 |
| FE-12 | F05 | 同上 | 打开首页并查看整页 | 看不到 Tab 入口、热词、搜索历史、本周主推、继续观看、For You、题材栏、新品、Trend；底栏「首页 / 我的」仍在 |
| FE-13 | F05 | `http://127.0.0.1:5174/tab/rank` | 直接打开既有 Tab 路由 | 页面仍可打开，货架有卡片 |

### 7.2 后端测试

HTTP 接口测试脚本：`tests/be.py`（即 `doc/rd/drama_walker/RD009-home-refactor/tests/be.py`）。Python 3 标准库 `urllib.request` 发 HTTP，对返回 JSON 的 `error_code`、`items`、`has_more`、`total` 做断言。缺省地址 `http://127.0.0.1:8883`，可用 `--base-url` 覆盖。本阶段只落盘，不执行。

标准输出是测试报告：开头总结（用例总数、通过数、未通过数，以及每条用例的名称、接口和是否通过），后面明细（名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。全部通过退出码 0，任一未通过为 1，参数错误为 2。

| 用例 | 接口 | 变更 | 方向 | 场景 | 断言 |
|------|------|------|------|------|------|
| BE-01 | GET /drama_walker/catalog/list | 修改 | 正向 | 不传 sort、offset、limit 读取目录 | error_code=0；items 为非空数组；条数等于 total；每条含 id、type、title、cover_url、heat |
| BE-02 | GET /drama_walker/catalog/list | 修改 | 正向 | sort=heat、offset=0、limit=9 读取 popular 段 | error_code=0；items 最多 9 条；heat 降序；id 等于全量按 heat 降序后的前 9 条 |
| BE-03 | GET /drama_walker/catalog/list | 修改 | 正向 | sort=heat、offset=9、limit=2 读取 feed 首批 | error_code=0；items 的 id 不与前 9 条重复；等于全量热度序的第 10～11 条 |
| BE-04 | GET /drama_walker/catalog/list | 修改 | 正向 | 只传 type=video、不传分页参数 | error_code=0；items 全部 type=video；条数等于该类型全量 |
| BE-05 | GET /drama_walker/catalog/list | 修改 | 正向 | offset 大于 total | error_code=0；items 为空数组；has_more=false |
| BE-06 | GET /drama_walker/catalog/list | 修改 | 反向 | limit=abc | error_code=400；error_msg 含参数无效 |
| BE-07 | GET /drama_walker/catalog/list | 修改 | 反向 | offset=-1 | error_code=400；error_msg 含参数无效 |
| BE-08 | GET /drama_walker/catalog/list | 修改 | 反向 | sort=title | error_code=400；error_msg 含参数无效 |
| BE-09 | GET /drama_walker/catalog/list | 修改 | 反向 | limit=0 | error_code=400；error_msg 含参数无效 |

回归（同一脚本、同一报告，不属于本需求接口设计表，编号用 RG-）。回归请求不把未改接口写入上面的 BE 表：

| 编号 | 场景 | 断言 |
|------|------|------|
| RG-01 | 用关键词「夜班」走现有搜索 | error_code=0；items 至少 1 条，标题含夜班 |
| RG-02 | 读取一条现有视频详情 | error_code=0；item.id 为 v_night_shift |

### 7.3 测试时后端配置与启动

自动化测试阶段建议：

```
deploy_local=bash futty_golang/scripts/start_all.sh stop-ch; bash futty_golang/scripts/start_all.sh start-ch --rebuild && npm --prefix futty_golang/front_end/drama_walker run build
test_be=python3 doc/rd/drama_walker/RD009-home-refactor/tests/be.py --base-url http://127.0.0.1:8883
```

本需求不新增环境变量。

## 8. 部署与上线

- 部署段只把 `feat-home-refactor` 推到远端并合入默认分支，不做公网发布。
- 上线后确认目录文件仍能从 `data/gldrama/catalog.json` 读到。
- 不把目录改到 MySQL。

## 9. 任务拆解

任务编号与后续 progress 按 F 分组对应。本阶段不改 progress.md。执行方案阶段按本表细化勾选项。「改动点 N」指 §4.2 的「顺序」列。

| 任务编号 | 功能编号 | 任务 | 交付物 | 依赖/顺序 |
|----------|----------|------|--------|-----------|
| A1 | F01 | 首页居中站名和介绍，去掉旧品牌文案 | `Home.tsx`、`index.css` | 改动点 7、8 |
| A2 | F01 | 加载中、失败原因与重试 | `Home.tsx` | 改动点 7 |
| A3 | F01 | 站名介绍与失败重试验收 | FE-01、FE-02、TC-F01-01 | 自动化测试阶段 |
| B1 | F02 | 搜索框提交跳转与空词不跳转 | `Home.tsx` | 改动点 7 |
| B2 | F02 | 搜索跳转验收 | FE-03、FE-04、TC-F02-01 | 自动化测试阶段 |
| C1 | F03 | 目录列表支持 heat 排序与分页，默认全量不变 | 改动点 1～4 | 最先做后端目录 |
| C2 | F03 | popular 3×3 与可排列多个 banner | `HomeBanner.tsx`、`Home.tsx`、`api.ts` | 改动点 5、6、7；依赖 C1 |
| C3 | F03 | banner 展示、点击与多 banner 排列 | BE-02、FE-05～FE-07、TC-F03-01 | 自动化测试阶段 |
| D1 | F04 | feed 首批与无限下拉、结束提示、本批失败重试 | `Home.tsx`、`api.ts` | 改动点 5、7；依赖 C1、C2 |
| D2 | F04 | 下拉、没有更多、分页切片 | BE-03、BE-05、FE-08～FE-11、TC-F04-01 | 自动化测试阶段 |
| E1 | F05 | 首页去掉旧模块，保留底栏与 Tab 路由 | `Home.tsx` | 改动点 7 |
| E2 | F05 | 旧模块离开首页、Tab 路由仍可打开、旧调用方全量列表 | BE-01、BE-04、FE-12、FE-13、TC-F05-01 | 自动化测试阶段 |

## 变更记录

| 日期 | 版本 | 修改人 | 说明 |
|------|------|--------|------|
| 2026-12-26 | v0.1 | glstr | 按已通过的需求评审写首页三段技术方案：目录列表最小分页、popular banner、you may also like 无限下拉 |
