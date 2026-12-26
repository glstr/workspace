# 代码评审报告

固定点：文档仓 `main`（`1be379b931eb94c40f6bdcc36267cd71a9d2f0e8`），代码仓 `futty_golang` 的 `master`（`6f437333cdb14c3b3c05f8f10dcc6d077d3528e3`）。两仓当前分支均为 `feat-home-refactor`，且 `HEAD` 与各自固定点相同；`git log --oneline <固定点>..HEAD` 为空，改动全部未提交。

变更：
- 代码仓 `git diff --merge-base master`：24 个已跟踪文件；未跟踪代码文件 1 个（`front_end/drama_walker/src/components/HomeBanner.tsx`）。
- 文档仓相对 `main`：RD009 目录为本次评审落盘对象，不计入实现 diff。

本需求代码改动集中在 `workflow.env` 的 8 条 `code=` 路径，文件均存在，文件名均出现在 `tech-design.md` §4.2。只有一组 `home-refactor`。本次按当前工作区源码与相对默认分支的 diff 独立重评，不沿用旧报告结论。重评背景：自动化测试 FE-07 失败后，代码阶段在 `Home.tsx` 增加测试入口 `/?banners=2`。

评审时看到、但不纳入本需求结论的无关改动（与本需求同在 `feat-home-refactor` 工作树，部署时可能被一起带上）：

- 代码仓：`GLOSSARY.md`、`agents/skills/*`、`back_end/infra/utils/projectpath.go`、`back_end/projects/ai-workbench/service/delivery/*`、`front_end/snow_world/src/pages/AICodingWorkflow/AICodingWorkflow.tsx`、`front_end/snow_world/src/pages/SkillAdmin/SkillAdmin.tsx`、`scripts/delivery_workflow/src/*`。

本阶段不跑自动化测试、不部署。下列行为结论来自当前源码、目录种子数据和页面结构。

## 代码实现的功能

这次代码实现了 RD009 的 F01～F05，以及技术文档选定的目录列表最小分页。调用方能看到的行为如下。

- **F01 顶部居中站名和介绍**：打开 `/` 时，页面最上方水平居中显示 `Drama walker`，其下居中显示 `the workd of story makes you happy`。看不到 `Glstr World` 和「短剧 · 网文 · 漫画」。内容加载期间站名、介绍和搜索框仍在。游客准备或目录失败时，内容区显示失败原因和「重试」；点重试后重新拉首页数据。
- **F02 首页搜索框**：站名介绍下方是搜索框，占位沿用现有 `searchPh`。点击搜索或回车提交时先去掉首尾空格；非空则进入 `/search?q=<关键词>`；空词留在首页。首页不再写 `glstr:search`，也不再展示热词和最近搜索。
- **F03 popular banner**：新建 `HomeBanner`。默认 `/` 只渲染 1 个 banner，标题 `popular`，3 列，最多 9 张卡片。`/?banners=2` 时同一首页再渲染第二个 banner，标题 `featured`，两个 banner 按数组顺序从上到下排列，每个仍用 3 列、最多 9 张。当前种子目录 12 条、文件顺序已等于热度降序；首屏请求 `limit=11`，popular 取前 9 条，第二 banner 从同批热度序第 2 条起取 9 条，因此 `/?banners=2` 上两个 banner 都能铺满 3×3。不足 9 张时有几张展示几张。目录为空时 banner 显示「暂无内容」，不白屏。点卡片按类型进入 `/play/video/:id`、`/play/comic/:id` 或 `/play/novel/:id`。
- **F04 you may also like feed**：全部 banner 下方标题为 `you may also like`，卡片 2 列。首屏请求 `GET /drama_walker/catalog/list?sort=heat&offset=0&limit=11`，前 9 条给 popular，其后最多 2 条给 feed。滑近 feed 底部时用 `IntersectionObserver` 再请求 `offset=9+已展示条数&limit=2`。没有更多时显示「没有更多了」。某一批失败时保留已展示卡片，显示原因和「重试」。点卡片进入该内容现有播放页。默认 `/` 上，同一 `id` 不会同时出现在 popular 前 9 条和 feed 中。
- **F05 首页旧模块下线**：首页不再渲染 Tab 入口、热词和搜索历史、本周主推单卡、继续观看、For You、题材栏、新品、Trend，也不再为这些模块请求首页布局、Tab 配置和观看历史。底栏「首页 / 我的」仍在。`/tab/:tabKey`、`/search`、播放页路由未改。
- **目录列表分页**：`GET /drama_walker/catalog/list` 增加可选 `sort`、`offset`、`limit`。三个参数都不传时仍按文件顺序返回过滤后的全量 `items`，并带上 `total`、`offset=0`、`limit=total`、`has_more=false`。`sort=heat` 时按热度降序，同分保持文件原顺序。`limit` 出现时须为 1～50 的整数；`offset` 须为大于等于 0 的整数；`sort` 只能空或 `heat`。非法参数返回 `error_code=400`、`error_msg=参数无效`。`offset` 超出 `total` 时仍成功，`items` 为空数组，`has_more=false`。搜索内部继续走全量 `List("", q)`。Tab 页继续 `catalogAPI.list('video')` 无分页参数。

特别核对（对照当前源码）：

| 核对项 | 结论 |
|--------|------|
| 默认 `/` 仍只有 1 个 popular banner | `params.get('banners') === '2'` 才切到双 banner；默认传入 `[{ title: 'popular', items }]` |
| `/?banners=2` 能在真实首页渲染两个上下排列的 3×3 banner | `Home.tsx` 组装 popular + featured，`HomeBanner` 按数组顺序渲染两个 `section`，各 `.trend-grid` 3 列、各 9 张 |
| 站名 / 介绍 / 搜索 / feed / 旧模块下线没有回退 | 当前 `Home.tsx` 仍是三段结构；旧模块文案与请求已离开首页 |
| 介绍原文仍是 `the workd of story makes you happy` | `Home.tsx` 第 128 行按原文写死 |

## 对现有系统的影响

- **打开首页**：首页从多模块货架收成三段。旧首页上的 Tab、热词、继续观看、For You、题材、新品、Trend、本周主推离开首页；用户改从 popular 与 you may also like 进入播放。游客准备仍先执行，失败算首页加载失败。
- **测试入口 `/?banners=2`**：默认 `/` 行为不变。带该查询参数时首页多出一个 `featured` 3×3，卡片与 popular、feed 有重叠，只服务多 banner 排列验收。不新增路由，搜索提交仍跳转 `/search?q=`，会丢掉该查询参数。
- **首页搜索提交**：仍跳转现有 `/search?q=`。首页不再记录本地搜索历史。搜索结果页自身的检索、高亮和结果卡片未改。
- **从首页卡片进入播放**：跳转规则与改版前一致。播放页、付费墙、解锁规则未改。
- **目录列表接口**：默认不传新参数时，Tab 页 `catalogAPI.list('video')` 仍拿该类型全量。成功信封增加 `total`、`offset`、`limit`、`has_more`，旧调用方可忽略。搜索内部仍走 `catalogrepo.NewCatalog().List("", q)` 全量读取。
- **Tab 路由与底栏**：`/tab/:tabKey` 仍注册；`TabPage.tsx`、`TabBar.tsx`、`Search.tsx`、`App.tsx` 本次无 diff。`index.css` 在 360px～430px 把已有 `.trend-grid` / `.feed-grid` 的间距改成 8px，Tab 页和搜索结果页在该宽度下也会用到这组网格类。
- **首页数据请求**：首页不再请求 `/config/home`、`/config/tabs`、观看历史。这些接口本身未改。
- **存储**：继续读 `data/gldrama/catalog.json` 进进程内存。不改 MySQL，不改种子文件内容。当前种子 12 条，文件顺序已等于热度降序。
- **同分支无关脏文件**：`feat-home-refactor` 工作树里还有 Delivery CLI、snow_world 工作台页等改动。它们不属于本需求实现范围；若部署段把整仓未提交改动一并提交，会把这些文件带进开发分支。它们不改变本次首页三段结构，但会影响工作台与门禁脚本行为。

未改个人中心、设置、登录、历史、收藏、付费墙、激励、`i18n.ts` 已有词条。

## 代码CR意见

无阻塞性问题。

1. **严重程度：重要**  
   位置：`doc/rd/drama_walker/RD009-home-refactor/tests/fe.sh` 的 FE-07（约 540–541、556–557 行）；`tech-design.md` §7.1 FE-07 前端地址仍写「同上」即 `/`。  
   依据：PRD AC-04 / F03 要求默认只有 1 个 popular banner。当前 `fe.sh` 的 FE-07 仍打开 `${base}/`，并断言 `banners.length >= 2`。按现实现，默认 `/` 只会有 1 个 banner，FE-07 会继续失败。代码已提供真实页面入口 `/?banners=2`，能渲染两个上下排列的 3×3。这不是首页缺实现，是测试脚本和设计里的打开地址没有接到该入口。本条不阻塞代码评审通过；下一阶段若仍用现脚本，失败原因应落到技术文档或测试脚本，而不是把默认 `/` 改成双 banner。  
   改法：FE-07 打开 `/?banners=2`；默认 `/` 的 FE-05 继续断言只有 1 个 popular。

2. **严重程度：次要**  
   位置：`back_end/projects/drama_walker/content/handler/catalog.go` 的 `List`（约 69–72、88–90 行）。  
   依据：技术文档 §5.1 失败返回示例写 `"items":[]`。当前 `listResponse.Items` 在 400 路径上保持 nil，JSON 会是 `"items": null`。`error_code=400` 与 `error_msg=参数无效` 已符合规格。  
   改法：参数无效或业务失败时把 `Items` 设成空切片再返回。

3. **严重程度：次要**  
   位置：`front_end/drama_walker/src/pages/Home.tsx` 的 `loadMore`（约 80–95 行）。  
   依据：防重入依赖 `feedLoadingRef`，该 ref 要等下一次 render 才从 `feedLoading` 同步。`setFeedLoading(true)` 之后、下一次 render 之前，若哨兵再次触发 `loadMore`，可能对同一 `offset` 发出第二次请求，并把同一批卡片追加两次。当前观察回调在请求进行中通常不会再次相交变化，主路径不易踩中。  
   改法：进入 `loadMore` 时立刻把 `feedLoadingRef.current` 设为 true，结束时再设回 false。

4. **严重程度：次要**  
   位置：`front_end/drama_walker/src/pages/Home.tsx`（约 184 行）；`index.css` 的 `.state`（约 456–459 行）。  
   依据：PRD F04 要求没有更多时显示「没有更多了」。文案已出现。`.state` 带 `padding: 40px 0`，结束提示上下留白偏大，但不挡住阅读。  
   改法：给 feed 结束提示单独收紧 padding，或复用更小的状态样式。

5. **严重程度：判断**  
   位置：`front_end/drama_walker/src/pages/Home.tsx` 的哨兵（约 98–109、185 行）。  
   依据：技术文档写「滑近底部」再请求下一批。`rootMargin: '80px'` 且哨兵在首屏已进入视口时，观察器会在用户滑动前自动再拉一批。现有种子 feed 只剩 3 条，高视口下可能一次出完，手测 AC-08 会依赖视口高度。连续加载本身仍成立。  
   改法：若验收必须看到「先 2 张、再下拉出第 3 张」，把首屏哨兵放到需要滚动才相交的位置，或缩小 `rootMargin`。

6. **严重程度：判断**  
   位置：`front_end/drama_walker/src/pages/Home.tsx` 的 `/?banners=2`（约 12–23、61、117–122 行）。  
   依据：技术文档写 AC-06 由测试向 `HomeBanner` 传入两个 banner，页面默认只组装 popular。当前为了真实页面验收，增加了查询参数测试入口，并让第二 banner 复用首屏 11 条里的卡片。默认 `/` 仍只有 popular。第二 banner 与 popular、feed 有内容重叠，PRD 去重只约束 popular 与 feed。  
   改法：维持测试入口即可；若后续有运营配置，再换成互不重叠的真实多 banner 数据。

7. **严重程度：判断**  
   位置：`back_end/projects/drama_walker/content/repo/dal/db/catalog.go` 的 `ListPage`（约 130–156 行）。  
   依据：领域分包写 dal「禁止业务规则」。热度排序和切片按技术文档改动点 1 落在该文件，与存量 `List` 的 type/q 过滤同一层。气味上接近把列表规则放进 dal。  
   改法：维持本版存量路径即可；若后续把目录迁出文件存储，再把排序切片收到 repo/service。

8. **严重程度：判断**  
   位置：`front_end/drama_walker/src/components/HomeBanner.tsx` 的 `playPath` / `genreLabel`（约 9–28 行）；`TabPage.tsx` 仍保留自己的 `playPath`。  
   依据：气味「重复代码」。本次把首页卡片跳转和题材文案收到 `HomeBanner`，Tab 页仍复制同一跳转函数。  
   改法：若以后再改播放去向，把 `playPath` 抽到一处给首页和 Tab 页共用。

9. **严重程度：判断**  
   位置：`front_end/drama_walker/src/index.css`（约 236–246 行）。  
   依据：默认 `.trend-grid` 已是 3 列、`.feed-grid` 已是 2 列。360px～430px 媒体查询再次声明相同列数，主要把 gap 改成 8px。技术文档要求该宽度不错位，当前默认规则已经满足列数。  
   改法：媒体查询只保留需要覆盖的 gap 即可。

10. **严重程度：判断**  
    位置：`futty_golang` 工作树中与本需求无关的未提交改动（Delivery CLI、snow_world 工作台页、若干 Skill 等）。  
    依据：这些文件不在 `workflow.env` 的 `code=` 里，也不在 RD009 技术文档改动点中。它们与本需求同在 `feat-home-refactor`，部署时若整仓提交会被带上。  
    改法：部署前只提交本需求相关路径，或先把无关改动移出该分支。

## Standards

硬违规：无。

- 交付与代码阶段：`workflow.env` 已列出本次 8 个代码路径；`tech-design.md` §4.2 已点名这些文件。路径能对上目录规范和 drama_walker 存量内容领域落点。
- 分包：本次只改存量 `projects/drama_walker/content/{handler,service,repo}/` 与 `repo/dal/db/catalog.go`，没有新造 Go 目录。handler 只调 service，未 import repo。参数范围校验在 service，handler 做查询串解析和错误封装。
- 目录：`Home.tsx` 在 `src/pages/`，`HomeBanner.tsx` 在 `src/components/`，`api.ts` 在 `src/config/`，符合 `spec-directory-structure.md` §3.2。
- 接口：成功与失败仍走现有信封 `error_code`、`error_msg`、`request_id`；非法分页参数映射为 400。

气味（均为判断）：见意见 7、8、9。未发现必须改名才能看懂的神秘命名。格式化、lint 已经能拦住的项不重复报。本阶段未跑编译或类型检查。

## Spec

规格：`requirement.md`、`tech-design.md`。

已覆盖、按当前源码核对通过的主路径：

- F01：站名与介绍为 PRD 原文且水平居中；旧文案已离开首页。加载中与失败重试仍在。对应 AC-01、AC-12。
- F02：非空关键词跳转 `/search?q=`；空词与纯空格不跳转。对应 AC-02、AC-03。
- F03：默认 `/` 只有 1 个 `popular`、3 列最多 9 张；`HomeBanner` 可按数组上下排列多个 banner；`/?banners=2` 在真实首页渲染 popular 与 featured 两个 3×3。点击进入现有播放路由。对应 AC-04、AC-05、AC-06。
- F04：feed 标题、2 列、首批 2 张、下拉再取、没有更多、本批失败保留已展示卡片并可重试、默认首页与 popular 去重。技术文档选定接口分页与每批 2 张。对应 AC-07～AC-10。
- F05：旧模块已离开首页；底栏保留；Tab 页仍无参调用目录列表。对应 AC-11。
- 目录接口：不传新参数返回全量；`sort=heat` 分页；非法参数 400。搜索继续全量 `List`。对应 BE-01～BE-09、RG-01、RG-02 的接口行为。

未挡住验收主路径的缺口：意见 2 的失败 `items` 空数组示例；意见 4 的结束提示留白；意见 5 的首屏可能提前加载下一批。

多出来的行为：不传分页参数的成功响应也带上 `total`、`offset`、`limit`、`has_more`，技术文档写明旧调用方可以忽略。`/?banners=2` 是为 AC-06 真实页面验收增加的测试入口，默认 `/` 不走该分支。只传 `sort=heat` 而不传 `limit` 时返回排序后的剩余全量，属于可选参数组合，首页不会这样调用。

与规格文档的落差：技术文档仍写 AC-06 由测试向组件传入两个 banner；当前实现改为真实首页查询参数。现有 `fe.sh` FE-07 仍打开默认 `/`，和实现入口不一致。见意见 1。

## Security

本次 diff 无高置信安全问题。

核对过的新入口：

- `sort`、`offset`、`limit` 在进入切片前校验；非法值返回 400，没有拼进 SQL 或命令。目录仍读本地 JSON，过滤仍是内存包含匹配。
- `banners=2` 只切换首页展示数据组装，不增加后端写入口，也不把用户输入写进 HTML。
- 目录列表仍是原公开货架接口，没有新增鉴权绕过或新的写入口。
- 卡片标题、介绍和模块名由 React 文本节点渲染；封面仍走已有 `cover_url`。
- 失败响应没有把堆栈或内部路径写进新字段。目录读取失败仍走原有错误映射。

未把拒绝服务、限流、原有 CORS 策略记为本次发现。
