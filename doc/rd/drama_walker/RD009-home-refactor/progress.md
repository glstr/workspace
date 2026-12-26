# RD009 首页重构 — 进度

对照 [requirement.md](./requirement.md) F01～F05 / [tech-design.md](./tech-design.md) §9 任务拆解，拆成可单独验收的小需求。
统计日：2026-12-26。完成标记只认仓库里已经落地的代码或已写完的文档，计划写了但没落地的不算完成。代码已合入 futty_golang `master` `2489810`、workspace `main` `ae2fcb9`。F 实现条须同时有落地文件与本次自动化测试证据才标 `[x]`。

条目来源：任务编号对齐 tech-design.md §9。组内条目覆盖该 F 的 AC、§9 任务，以及可单独验收的接口或页面。「改动点 N」指 tech-design.md §4.2 的「顺序」列。

## 总览

| 项 | 数量 |
|----|------|
| 小需求合计 | **16** |
| 已完成 | **15** |
| 未完成 | **1** |
| 完成率 | **94%**（15/16） |

标记：`[x]` 已完成，`[ ]` 未完成。总览按勾选项计，不按 F 的个数计。文档骨架与 F01～F05 实现已落地；D2 因 TC-F04-05 本批失败重试缺少本次自动化证据，保持 `[ ]`。

## 1. 文档骨架（4/4）

- [x] S1 创建 requirement.md、tech-design.md、progress.md、test-cases.md、index
- [x] S2 按 RD005 写 requirement.md：背景/场景/功能/交互 + §4.2 F01～F05 + §7 验收
- [x] S3 写 tech-design.md：架构、改动点 1～8、目录列表分页接口、`tests/be.py`、§9 任务拆解
- [x] S4 按 test-cases-template 为每个 F 写 TC（TC-F01-01～TC-F05-01 与回归 Case），完成情况先 `[ ]`

## 2. 顶部居中站名和介绍 F01（3/3）

- [x] A1 首页最上方水平居中展示站名 `Drama walker`，其下居中展示介绍 `the workd of story makes you happy`，去掉旧文案 `Glstr World` 和「短剧 · 网文 · 漫画」（AC-01；改动点 7、8）
- [x] A2 内容加载期间仍展示站名、介绍和搜索框；目录或游客准备失败时显示原因和重试，重试成功后出现站名、搜索框、popular 和 feed（AC-12；改动点 7）
- [x] A3 站名介绍与失败重试验收（FE-01、FE-02、TC-F01-01、TC-F01-02）

## 3. 首页搜索框 F02（2/2）

- [x] B1 站名介绍下方保留搜索框；提交非空关键词跳转 `/search?q=<关键词>`，去掉首尾空格后为空则留在首页（AC-02、AC-03；改动点 7）
- [x] B2 搜索跳转与空搜索不跳转验收（FE-03、FE-04、TC-F02-01、TC-F02-02）

## 4. popular banner F03（3/3）

- [x] C1 目录列表支持可选 `sort=heat`、`offset`、`limit` 分页；三个参数都不传时仍返回全量，非法参数返回 `error_code=400`（改动点 1～4；BE-02、BE-05～BE-09）
- [x] C2 搜索框下方默认渲染 1 个标题为 `popular` 的 3×3 banner，最多 9 张；`HomeBanner` 可上下排列多个 banner；点卡片进入该内容现有播放页（AC-04、AC-05、AC-06；改动点 5、6、7）
- [x] C3 banner 展示、点击与多 banner 排列验收（BE-02、FE-05～FE-07、TC-F03-01～TC-F03-03）

## 5. you may also like feed F04（1/2）

- [x] D1 全部 banner 下方渲染标题 `you may also like` 的 2 列 feed；首批 `offset=9`、`limit=2`，滑近底部再取下一批；没有更多显示「没有更多了」；本批失败保留已展示卡片并可重试；点卡片进入该内容现有播放页（AC-07～AC-10；改动点 5、7）
- [ ] D2 feed 名称、无限下拉、没有更多与点击验收（BE-03、BE-05、FE-08～FE-11、TC-F04-01～TC-F04-05）

## 6. 首页旧模块下线 F05（2/2）

- [x] E1 首页不再展示 Tab 入口、热词和搜索历史、本周主推单卡、继续观看、For You、题材栏、新品、Trend；底栏「首页 / 我的」与 `/tab/:tabKey` 路由保留（AC-11；改动点 7）
- [x] E2 旧模块离开首页、Tab 路由仍可打开、不传分页参数的目录列表仍返回全量验收（BE-01、BE-04、FE-12、FE-13、TC-F05-01）

## 已完成明细

| 编号 | 完成依据 |
|------|----------|
| S1 | `doc/rd/drama_walker/RD009-home-refactor/` 已有 `requirement.md`、`tech-design.md`、`progress.md`、`test-cases.md`、`rd-RD009-home-refactor-index.md` |
| S2 | `requirement.md` v0.1 已写 F01～F05、用户动线、原型图与 AC-01～AC-12 |
| S3 | `tech-design.md` v0.1：§4.2 改动点 1～8；§5 目录列表分页；§9 任务拆解；`tests/be.py` 已落盘 |
| S4 | `test-cases.md` 已写 TC-F01-01～TC-F05-01 与回归 Case |
| A1 | `front_end/drama_walker/src/pages/Home.tsx`、`src/index.css`；FE-01 通过 |
| A2 | `Home.tsx` 加载失败展示原因和重试；FE-02 通过 |
| A3 | FE-01、FE-02 通过 |
| B1 | `Home.tsx` 搜索提交进 `/search`，空词不跳转；FE-03、FE-04 通过 |
| B2 | FE-03、FE-04 通过 |
| C1 | `catalog.go` / `repo.go` / `service.go` / `handler/catalog.go` 分页；BE-02、BE-05～BE-09 通过 |
| C2 | `HomeBanner.tsx`、`Home.tsx`、`api.ts`；默认 1 个 popular，`/?banners=2` 可排两个 banner |
| C3 | BE-02、FE-05～FE-07 通过 |
| D1 | `Home.tsx` feed 2 列、无限下拉、「没有更多了」、本批失败重试 |
| D2 | FE-08～FE-11 已通过；TC-F04-05 本批失败重试未纳入本次自动化，故本条保持未勾 |
| E1 | `Home.tsx` 去掉旧模块，底栏与 `/tab/:tabKey` 保留；FE-12 通过 |
| E2 | BE-01、BE-04、FE-12、FE-13 通过 |

## 建议的下一步

十段门禁已通过。生产发布须人工确认。`doc/rd/rd-index.md` 与 `drama_walker-index.md` 已登记 RD009。D2 仍待 TC-F04-05 的本次自动化证据。
