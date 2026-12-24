# RD008 个人中心重构 — 进度

对照 [requirement.md](./requirement.md) F01～F05 / [tech-design.md](./tech-design.md) §9 任务拆解，拆成可单独验收的小需求。
统计日：2026-12-24。完成标记只认仓库里已经落地的代码或已写完的文档，计划写了但没落地的不算完成。代码已合入 futty_golang `master` `6f43733`、workspace `main` `ee819f4`。F 实现条须同时有落地文件与本次自动化测试证据才标 `[x]`。

条目来源：任务编号对齐 tech-design.md §9。F03 把 AC-10 / 改动点 18 单列为 C5，§9 原 C5 验收任务记为 C6。「改动点 N」指 tech-design.md §4.2 的「顺序」列。

## 总览

| 项 | 数量 |
|----|------|
| 小需求合计 | **23** |
| 已完成 | **22** |
| 未完成 | **1** |
| 完成率 | **96%**（22/23） |

标记：`[x]` 已完成，`[ ]` 未完成。总览按勾选项计，不按 F 的个数计。文档骨架与 F01～F04 已完成；F05 中 E3 因账号页 Google 真实登录后的 bindings 展示缺少本次自动化证据，保持 `[ ]`。

## 1. 文档骨架（4/4）

- [x] S1 创建 requirement.md、tech-design.md、progress.md、test-cases.md、index
- [x] S2 按 RD005 写 requirement.md：背景/场景/功能/交互 + §4.2 F01～F05 + §7 验收
- [x] S3 写 tech-design.md：架构、改动点 1～19（含 `features_v08.go` 与 `repo/user/auth.go`）、接口协议、`tests/be.py`、§9 任务拆解
- [x] S4 按 test-cases-template 为每个 F 写 TC（含 TC-F03-03、TC-F05-04），完成情况先 `[ ]`

## 2. 个人中心布局与视觉改版 F01（4/4）

- [x] A1 个人中心五区块布局与头部卡片：头像/默认头像、昵称、账号类型中文标签、userID、编辑资料入口（AC-01、AC-02；改动点 12、16、17）
- [x] A2 功能宫格四个入口跳转现有页面 `/history`、`/favorites`、`/paywall`、`/rewards`（AC-03；改动点 12）
- [x] A3 加载中、加载失败与重试（AC-04；改动点 12）
- [x] A4 分块布局与头部卡片页面验收（FE-01、FE-02、TC-F01-01）

## 3. 资产区 F02（2/2）

- [x] B1 金币卡与 VIP 卡按规则展示余额、已开通+到期日或未开通，点击跳转 `/paywall`，返回后刷新（AC-05、AC-06；改动点 12）
- [x] B2 资产展示与跳转验收（FE-05、TC-F02-01）

## 4. 编辑资料 F03（6/6）

- [x] C1 账号表头像字段、昵称更新、头像落盘（改动点 1～5、7）
- [x] C2 修改 `/drama_walker/me` 恢复原字段并返回 `avatar_url`（AC-07；改动点 6、8）
- [x] C3 昵称与头像写接口、读头像接口与路由；前后端校验昵称 1～20 字、头像 JPG/PNG/WEBP ≤2MB（AC-08、AC-09；改动点 9、10）
- [x] C4 编辑资料页与前端 API：`ProfileEdit.tsx`、`api.ts`、`App.tsx` 增加 `/me/edit`（改动点 11、13、15）
- [x] C5 游客 mock 升级时 `features_v08.go` 的 `OAuthMock` 保留去空白后非空的原昵称，资料随 userID 保留（AC-10；改动点 18；TC-F03-03）
- [x] C6 改资料成功与校验验收（BE-05～BE-14、FE-06、FE-07、TC-F03-01～TC-F03-03）

## 5. 独立设置页 F04（3/3）

- [x] D1 通知开关存储与首次发奖：开关由后端保存，首次打开走现有通知奖励 20 金币，游客不可设置（AC-13、AC-14；改动点 1、4、7、9）
- [x] D2 设置页与个人中心迁出语言和通知按钮：语言切换沿用 `getLang` / `setLang`，路由 `/settings`（AC-11、AC-12；改动点 12、14、15）
- [x] D3 开关、首次奖励、游客不可见验收（BE-15～BE-19、FE-08～FE-11、RG-01、TC-F04-01～TC-F04-03）

## 6. 账号区 F05（3/4）

- [x] E1 `/drama_walker/me` 返回 `bindings`，双路径 token 解析；`repo/user/auth.go` 新增 `MethodsByUserID` 反查 RD006 已绑定 google/meta（AC-17；改动点 6、8、19）
- [x] E2 账号区游客升级、已绑定展示、退出确认后回到游客状态（AC-15、AC-16、AC-18；改动点 12）
- [ ] E3 账密 `/me`、mock 升级后 `/me`、bindings，以及账号页 Google 真实登录后个人中心展示已绑定（BE-03、BE-04、FE-12、FE-13、TC-F05-03、TC-F05-04）
- [x] E4 游客改昵称后升级仍保留（改动点 18；FE-14、TC-F03-03）

## 已完成明细

| 编号 | 完成依据 |
|------|----------|
| S1 | `doc/rd/drama_walker/RD008-profile-refactor/` 四件套 + 索引已存在 |
| S2 | `requirement.md` 已写 F01～F05、用户动线、原型图与 AC-01～AC-18 |
| S3 | `tech-design.md` v0.3：§4.2 改动点 18 `features_v08.go`、改动点 19 `repo/user/auth.go`；§9 任务拆解；`tests/be.py` 已落盘 |
| S4 | `test-cases.md` 已写 TC-F01-01～TC-F05-04 与回归 Case；完成情况于 2026-12-24 按自动化结果回填 |
| A1 | futty_golang `6f43733`：`front_end/drama_walker/src/pages/Me.tsx`、`src/index.css`、`public/images/default-avatar.svg`。CLI 前端 FE-01、FE-02 通过 |
| A2 | `Me.tsx` 宫格链到 `/history`、`/favorites`、`/paywall`、`/rewards`。FE-03 通过 |
| A3 | `Me.tsx` 加载中「加载中…」、失败原因与「重试」。FE-04 通过 |
| A4 | FE-01、FE-02 通过；账密登录后 `/me` 由 FE-13 的 `passwordLogin` 落到标签「账密」 |
| B1 | `Me.tsx`：金币千分位、`vipActive` 显示「已开通」+「到期 YYYY-MM-DD」或「未开通」、两卡 `nav('/paywall')`；`useEffect` 在回到 `/me` 时重新 `load()`。FE-05 覆盖未开通展示与跳转 |
| B2 | CLI 前端 FE-05 通过：金币与接口一致、VIP「未开通」、点金币卡与 VIP 卡都进入 `/paywall` |
| C1 | `internal/account/store.go`、`user/repo/model/user.go` 增加 `AvatarURL`；`repo/user/avatar.go` 校验并写入 `data/drama_walker/avatars/`；`internal/account/service.go`、`user/service/service.go`、`service/user/profile.go` 落地昵称与头像写入。BE-05、BE-09 通过 |
| C2 | `handler/user/auth.go` 的 `Me` 返回原 8 字段与 `avatar_url`；`service/user/auth.go` 的 `ResolveUserID`。BE-01、BE-09 通过 |
| C3 | `handler/user/profile.go`、`application/drama_walker/router.go` 注册修改昵称、上传头像、读取头像；前后端校验昵称 1～20 字、JPG/PNG/WEBP ≤2MB。BE-05～BE-14、FE-07 通过 |
| C4 | `ProfileEdit.tsx`、`src/config/api.ts`、`App.tsx` 路由 `/me/edit`。FE-06 通过 |
| C5 | `internal/account/features_v08.go` 的 `OAuthMock`：昵称去空白后非空则保留。FE-14 通过 |
| C6 | BE-05～BE-14、FE-06、FE-07 通过 |
| D1 | `store.go` 的 `notifySet`/`notifyOn`；`SetNotify` 首次打开调用现有 `PushReward`；游客拒绝。BE-15～BE-19 通过 |
| D2 | `Settings.tsx` 沿用 `getLang`/`setLang`；`Me.tsx` 去掉语言与通知按钮，设置入口进 `/settings`；`App.tsx` 注册 `/settings`。FE-08、FE-09、FE-11 通过 |
| D3 | BE-15～BE-19、FE-08～FE-11、RG-01 通过 |
| E1 | `handler/user/auth.go` 返回 `bindings` 并双路径取 token；`ResolveUserID` 先 RD006 再账号表；`repo/user/auth.go` 的 `MethodsByUserID` 反查 google/meta。BE-01、BE-03、BE-04、RG-03 通过 |
| E2 | `Me.tsx` 游客升级、已绑定列表、退出 `confirm`。FE-12、FE-13 通过 |
| E4 | 改动点 18 已落地；FE-14 通过：游客改昵称后 Google mock 升级，userID 不变、昵称仍为「游客新名」 |

## 建议的下一步

索引已登记。仍缺自动化证据的是 E3 中「账号页 Google 真实登录后展示已绑定」，以及测试 Case 里未覆盖的回归项。生产发布须另行确认。
