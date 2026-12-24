# RD008 个人中心重构 — 进度

对照 [requirement.md](./requirement.md) F01～F05 / [tech-design.md](./tech-design.md) §9 任务拆解，拆成可单独验收的小需求。
统计日：2026-12-24。完成标记只认仓库里已经落地的代码或已写完的文档，计划写了但没落地的不算完成。执行方案阶段不把 F 实现条勾成完成；七段门禁都通过后再勾。

条目来源：任务编号对齐 tech-design.md §9。F03 把 AC-10 / 改动点 18 单列为 C5，§9 原 C5 验收任务记为 C6。「改动点 N」指 tech-design.md §4.2 的「顺序」列。

## 总览

| 项 | 数量 |
|----|------|
| 小需求合计 | **23** |
| 已完成 | **4** |
| 未完成 | **19** |
| 完成率 | **17%**（4/23） |

标记：`[x]` 已完成，`[ ]` 未完成。总览按勾选项计，不按 F 的个数计。文档骨架已完成；F01～F05 实现条保持 `[ ]`。

## 1. 文档骨架（4/4）

- [x] S1 创建 requirement.md、tech-design.md、progress.md、test-cases.md、index
- [x] S2 按 RD005 写 requirement.md：背景/场景/功能/交互 + §4.2 F01～F05 + §7 验收
- [x] S3 写 tech-design.md：架构、改动点 1～19（含 `features_v08.go` 与 `repo/user/auth.go`）、接口协议、`tests/be.py`、§9 任务拆解
- [x] S4 按 test-cases-template 为每个 F 写 TC（含 TC-F03-03、TC-F05-04），完成情况先 `[ ]`

## 2. 个人中心布局与视觉改版 F01（0/4）

- [ ] A1 个人中心五区块布局与头部卡片：头像/默认头像、昵称、账号类型中文标签、userID、编辑资料入口（AC-01、AC-02；改动点 12、16、17）
- [ ] A2 功能宫格四个入口跳转现有页面 `/history`、`/favorites`、`/paywall`、`/rewards`（AC-03；改动点 12）
- [ ] A3 加载中、加载失败与重试（AC-04；改动点 12）
- [ ] A4 分块布局与头部卡片页面验收（FE-01、FE-02、TC-F01-01）

## 3. 资产区 F02（0/2）

- [ ] B1 金币卡与 VIP 卡按规则展示余额、已开通+到期日或未开通，点击跳转 `/paywall`，返回后刷新（AC-05、AC-06；改动点 12）
- [ ] B2 资产展示与跳转验收（FE-05、TC-F02-01）

## 4. 编辑资料 F03（0/6）

- [ ] C1 账号表头像字段、昵称更新、头像落盘（改动点 1～5、7）
- [ ] C2 修改 `/drama_walker/me` 恢复原字段并返回 `avatar_url`（AC-07；改动点 6、8）
- [ ] C3 昵称与头像写接口、读头像接口与路由；前后端校验昵称 1～20 字、头像 JPG/PNG/WEBP ≤2MB（AC-08、AC-09；改动点 9、10）
- [ ] C4 编辑资料页与前端 API：`ProfileEdit.tsx`、`api.ts`、`App.tsx` 增加 `/me/edit`（改动点 11、13、15）
- [ ] C5 游客 mock 升级时 `features_v08.go` 的 `OAuthMock` 保留去空白后非空的原昵称，资料随 userID 保留（AC-10；改动点 18；TC-F03-03）
- [ ] C6 改资料成功与校验验收（BE-05～BE-14、FE-06、FE-07、TC-F03-01～TC-F03-03）

## 5. 独立设置页 F04（0/3）

- [ ] D1 通知开关存储与首次发奖：开关由后端保存，首次打开走现有通知奖励 20 金币，游客不可设置（AC-13、AC-14；改动点 1、4、7、9）
- [ ] D2 设置页与个人中心迁出语言和通知按钮：语言切换沿用 `getLang` / `setLang`，路由 `/settings`（AC-11、AC-12；改动点 12、14、15）
- [ ] D3 开关、首次奖励、游客不可见验收（BE-15～BE-19、FE-08～FE-11、RG-01、TC-F04-01～TC-F04-03）

## 6. 账号区 F05（0/4）

- [ ] E1 `/drama_walker/me` 返回 `bindings`，双路径 token 解析；`repo/user/auth.go` 新增 `MethodsByUserID` 反查 RD006 已绑定 google/meta（AC-17；改动点 6、8、19）
- [ ] E2 账号区游客升级、已绑定展示、退出确认后回到游客状态（AC-15、AC-16、AC-18；改动点 12）
- [ ] E3 账密 `/me`、mock 升级后 `/me`、bindings，以及账号页 Google 真实登录后个人中心展示已绑定（BE-03、BE-04、FE-12、FE-13、TC-F05-03、TC-F05-04）
- [ ] E4 游客改昵称后升级仍保留（改动点 18；FE-14、TC-F03-03）

## 已完成明细

| 编号 | 完成依据 |
|------|----------|
| S1 | `doc/rd/drama_walker/RD008-profile-refactor/` 四件套 + 索引已存在 |
| S2 | `requirement.md` 已写 F01～F05、用户动线、原型图与 AC-01～AC-18 |
| S3 | `tech-design.md` v0.3：§4.2 改动点 18 `features_v08.go`、改动点 19 `repo/user/auth.go`；§9 任务拆解；`tests/be.py` 已落盘 |
| S4 | `test-cases.md` v0.3：TC-F01-01～TC-F05-04 与回归 Case 已写，完成情况均为 `[ ]` |

## 建议的下一步

代码已在 `feat-profile-refactor` 实现。下一步把遗漏文件 `back_end/projects/drama_walker/internal/account/features_v08.go` 补进 `workflow.env` 的 `code=` 并重新评审，然后做自动化测试。
