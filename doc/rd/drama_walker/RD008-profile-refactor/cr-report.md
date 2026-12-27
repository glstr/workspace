# 代码评审报告

固定点：`futty_golang` 的 `master`（`248981031bcef59dd77bc50688e99f56a4217864`）
变更：`git -C futty_golang diff --merge-base master`；`master..HEAD` 无提交。未跟踪产品文件 2 个：`front_end/drama_walker/src/pages/Login.tsx`、`back_end/projects/drama_walker/repo/user/auth_guest_test.go`。本轮产品改动均未提交。HEAD 等于当前 master，其上叠未提交 RD008 改动。当前 master 已含 RD009（`2489810 RD009: 首页重构落地，目录分页与首页三段结构。`）。

本轮按当前源码独立评审，不沿用上一轮 `approved`。评审范围是 RD008 产品路径：后端 `features_v08.go`、`internal/account/service.go`、`repo/user/auth.go`、`service/user/auth.go`、`service/user/google_token.go`、`user/handler/handler.go`；前端 `App.tsx`、`config/api.ts`、`index.css`、`Me.tsx`、`Settings.tsx`；未跟踪的 `Login.tsx` 与 `auth_guest_test.go`。`scripts/delivery_workflow/src` 下 `cli.ts`、`evaluate.ts`、`repair_legacy_rds.ts`、`self_test.ts`、`types.ts` 按指定排除。`.worktrees/` 不纳入。工作区另有 `back_end/infra/utils/projectpath.go`、`ai-workbench` 交付路径和 `SkillAdmin.tsx` 的未提交改动，不属于本需求产品 diff，不纳入。

本轮只有一组 `profile-refactor`。`Account.tsx`、`ProfileEdit.tsx`、`handler/user/auth.go`、`Home.tsx` 相对固定点无 diff。前端退登后回到 `/me`，由现有 `ensureGuest` 调用 `POST /drama_walker/auth/guest`。

相对 master 的当前工作区核对：

- `api.ts`：保留 RD009 的 `CatalogListQuery`、`catalogAPI.list` 的 `sort` / `offset` / `limit` 与返回里的 `total` / `has_more`，以及 `configHome`、搜索、钱包、付费墙等既有封装；同时新增 RD008 的 `oauthGoogle`，并把 `oauthMock` 返回类型补上 `avatar_url`。
- `index.css`：保留 RD009 的 `.home-hero`、`.home-tagline`、`.home-fail`、`.feed-sentinel`、`.shelf`；同时新增 RD008 的 `.user-avatar.clickable` 与 `.login-page` / GIS 覆盖层样式。

## 代码实现的功能

本轮代码覆盖 F01、F04、F05、F06 中「头像登录、登录页、三方头像昵称、设置页退登」，以及为满足 AC-18 而调整的游客签发。F02、F03 既有能力本轮未改实现。调用方能看到的行为如下。

- **F01 头像登录入口**：`/me` 仍按头部用户卡片、资产区、功能宫格、账号区、设置入口分块。头部保留头像、昵称、账号类型标签、`ID：<user_id>` 和「编辑资料」。`account_type` 为空或 `guest` 时，头像带可点样式，点击进入 `/login`。已正式登录用户点击头像不跳转。
- **F05 账号区只展示绑定**：游客账号区显示「未绑定任何账号」和「点击头像登录」。不再出现 Google / Meta / TikTok 升级按钮、「账密登录」入口和「退出登录」。已登录仍展示已绑定列表：账密带用户名，Google / Meta / TikTok 显示「已绑定」。
- **F06 登录页**：新增路由 `/login`。页头可返回 `/me`。页面只提供文案为 Google、Facebook、TT 的三个按钮，没有账密入口。Facebook 调用现有 mock 升级且 `provider=meta`；TT 调用 mock 且 `provider=tiktok`。失败时把原因写在本页，不跳走。返回不改登录态。已正式登录用户打开 `/login` 会回到 `/me`。
- **F06 Google 登录页入口**：配置了 `VITE_GOOGLE_CLIENT_ID` 时，登录页加载 GIS，并用 `renderButton` 承接点击。拿到 `credential`（`id_token`）后调用现有 `POST /drama_walker/auth/oauth/google`。未配置 Client ID 时提示「未配置 Google 登录，暂不可用」并停在登录页。用户取消或超时未完成时提示「Google 登录未完成」，三个按钮恢复可点，仍停在登录页。覆盖层带 `aria-hidden="true"`。
- **F06 三方登录写头像和昵称**：mock 升级先落盘该渠道预置 PNG，成功后再把昵称写成 `google用户` / `meta用户` / `tiktok用户` 加 subject，并覆盖游客阶段已改昵称和头像。头像落盘失败时接口失败，账号保持升级前状态。mock 成功响应增加 `avatar_url`，原有 `token`、`user_id`、`nickname` 仍在。游客升级后 userID 保持为升级前游客。同一 mock subject 再次登录仍走已有绑定，回到原账号。
- **F06 Google 绑定后写资料**：Google 校验顺序与错误码仍走原分流。校验通过后读取 JWT 的 `name`、`picture`。测试令牌没有这两项时，昵称回退为 `google用户` 加 subject，头像回退为 Google 渠道预置 PNG。`picture` 以 `https://` 开头时直接作为 `avatar_url`。资料先写入账号表，再执行绑定；绑定失败则把昵称和头像恢复为写入前的值。同一 Google subject 再次登录仍按 `BoundUserID` 回到原账号。个人中心再读 `/drama_walker/me` 的 `nickname`、`avatar_url` 展示。
- **F04 设置页退登**：已正式登录用户在 `/settings` 看到「退出登录」。点击后 `window.confirm('确认退出登录？')`；取消则留在设置页。确认后调用现有退出接口；接口失败仍清本地 token，然后回到 `/me`。`/me` 再游客签发。游客进入设置页不显示退登。个人中心不再提供退登。
- **退登后游客签发**：设备映射用户在 RD006 已不是 `guest`，或账号表类型已不是游客时，`GuestLogin` 新开游客号并改写设备映射。账密登录不改设备上的游客映射，退登后仍回到该游客。Google 绑定会把 RD006 用户改成正式类型；Facebook / TT mock 升级只改账号表，`AccountStillGuest` 仍能识别不能复用。新开游客之后，同一设备再次游客签发复用这个新游客。
- **`/account`**：本轮未改 `Account.tsx`。账号页仍用既有设备注册、游客登录、Google 官方按钮、账密登录与注册、三方 mock。
- **RD009 首页能力保留**：`Home.tsx` 仍按热度分页拉目录，首页三段结构和 `catalogAPI.list` 分页参数仍在。本次 `api.ts` / `index.css` 的 RD008 增量没有删掉这些 RD009 落点。

## 对现有系统的影响

- **打开 `/me`、游客升级、个人中心退登**：游客不再从账号区点升级或账密登录，改为点头像进 `/login`。个人中心退出登录流程迁出。已登录用户打开 `/me` 的分块、资产区跳转、宫格跳转、编辑资料入口保持。
- **mock 升级**：`POST /drama_walker/auth/oauth/mock` 成功后不再保留升级前本地昵称和头像，改为该渠道昵称和预置头像。`/drama_walker/me` 与运营后台读到的登录后昵称随之变化。账号页若仍走 mock，也会看到同一套资料覆盖。响应多一个 `avatar_url`，旧字段仍在。
- **Google 真实绑定**：校验方式、2001 / 2002 / 2003 分流未改。绑定成功后账号资料会被写成 Google 昵称和头像。账号页 Google 登录后再进 `/me`，头部展示也会变成 Google 资料。账号页自身按钮和请求代码未改。
- **设置页**：语言切换、通知开关保持。已正式登录用户多出退登。游客设置页仍只有语言。
- **当前用户资料接口**：`GET /drama_walker/me` 本轮不增字段。三方登录后 `nickname`、`avatar_url` 的取值改为该次登录写入的值。原 8 字段名未改。
- **`/account`、付费墙、编辑资料写接口、通知开关接口、退出接口路径**：本轮未改这些实现。
- **游客签发**：`POST /drama_walker/auth/guest` 仍走 RD006 设备映射。设备对应用户仍是游客时，继续签发该游客。设备对应用户已是账密以外的正式号（Google / Facebook / TT 升级后）时，改为新开游客。正式账号 token 失效后再次游客签发，也不会再把已升级正式号签回来。账密账号是另一 userID，退登后设备仍对应原游客，签发回到该游客。
- **RD009 首页**：目录分页、首页 hero / shelf / feed 样式与 `Home.tsx` 无本轮 diff。`api.ts` 与 `index.css` 在 RD009 已合入的 master 上只追加 RD008 登录页相关封装和样式。
- **存储**：账号仍在进程内存。mock / Google 回退头像写入 `data/drama_walker/avatars/`。进程重启后账号丢失，与现有存储方式一致。

## 代码CR意见

无阻塞性问题。

- **次要**。位置：`futty_golang/front_end/drama_walker/src/pages/Login.tsx` 第 118–123 行；`index.css` 第 743–747 行。依据：技术设计「登录页用文案为「Google」的按钮触发 GIS」。`renderButton` 仍写 `width: 320`。覆盖层已用 CSS 把内部 `div` / `iframe` 拉到 100%，窄屏点「Google」文字区域可以打开 Google 账号页。改法：按槽位实际宽度调用 `renderButton`，与可见按钮宽度对齐。
- **次要**。位置：`futty_golang/front_end/drama_walker/src/pages/Login.tsx` 第 153 行。依据：PRD F06 登录页提供 Google / Facebook / TT。Facebook / TT 每次用 `web-${Date.now()}` 作为 mock subject，退出后再点同一按钮会得到新 subject，不会走「同一 subject 回到原账号」。后端同一 subject 再登录仍回原账号，单测 `TestGuestLoginOpensNewGuestAfterOAuthUpgrade` 覆盖 Google 这条路径。登录页 subject 生成方式与改版前个人中心 mock 按钮相同。改法：若验收要求同一浏览器再次点 Facebook / TT 回到原账号，登录页需要稳定 subject；本轮规格写的是沿用现有 mock 升级语义。
- **判断**。位置：`futty_golang/back_end/projects/drama_walker/internal/account/features_v08.go` 第 115–133 行、第 170–176 行、第 196–201 行。气味：重复代码。三处都是解锁、写渠道头像、再加锁。改法：收成一处「写渠道头像并回填」再给各分支调用。
- **判断**。位置：`futty_golang/back_end/projects/drama_walker/internal/account/features_v08.go` 第 12 行、`internal/account/service.go` 第 467–480 行。依据：领域分包规范写「跨领域调用走对方的 service，不 import 对方的 repo」。`internal/account` 为写预置头像直接 import `repo/user`。该目录是存量内存账号包，技术设计也把写资料落在这里。气味按存量跨层调用记录，不升为硬违规。

本轮无阻塞项。`cr.json` 写 `approved`。

## Standards

对照文件：`doc/knowledge/main/spec-directory-structure.md`、`doc/knowledge/domain/back_end/base/spec-code-packaging.md`、`doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md`、`doc/knowledge/domain/back_end/base/spec-http-api.md`、`doc/knowledge/domain/back_end/base/spec-storage-protocol.md`、`doc/knowledge/main/spec-ai-delivery.md`、`agents/skills/project-code-review/references/standards-baseline.md`。仓库无 `CODING_STANDARDS.md` / `CONTRIBUTING.md`。`doc/knowledge/base/` 尚无独立成篇的代码规范与函数流程规范。领域无单独代码规范或函数流程专页，分包以领域专页为准。

- 目录：新增 `front_end/drama_walker/src/pages/Login.tsx`，路由加在 `src/App.tsx`，符合目录规范 §3.2 的 `src/pages/` 与 `App.tsx`。未跟踪测试落在既有 `repo/user/`，未新造顶级目录。
- 分包：本轮未新增后端业务目录。改动落在技术设计点名的存量路径，以及 `repo/user/auth.go`、`service/user/auth.go`、`internal/account/service.go`。`BoundUserID`、`SetGuestReusable`、`reusableGuestLocked`、`allocGuestLocked` 都在用户仓储内。领域专页要求新文件落在 `handler|service|repo/<领域>/`；存量「领域目录套 handler」不作为新文件样板。`user/handler/handler.go` 只给 mock 响应补 `avatar_url`，仍由该 handler 调既有 service。`handler/user/auth.go` 的 `GuestLogin` 与 Google 绑定入口仍只调 service。
- 跨层：`internal/account/features_v08.go` 新增 import `repo/user` 写头像文件。领域专页禁止跨领域 import 对方 repo。此处是存量 `internal/account`，且设计指定在 mock 升级时写头像。记入代码CR意见的「判断」，不作为硬违规阻塞。`service/user/auth.go` 通过回调读账号表类型，符合领域 service 入口。
- HTTP：mock 升级仍走原 JSON 字段，只追加 `avatar_url`。Google 绑定响应封装未改。游客签发路径未改。与 `domain/back_end/base/spec-http-api.md` 的通用 `error_code` 约定及 drama_walker 现有 `code`/`error_code` 并存写法一致。
- 存储：头像仍落 `data/drama_walker/avatars/`，未把上传文件写入源码目录。符合目录规范对 `data/` 的约定。
- 气味「重复代码」（判断）：`OAuthMock` 成功路径多处复制了「解锁写头像再回填」片段，见 `features_v08.go` 第 115–133 行、第 170–176 行、第 196–201 行。
- 气味「神秘命名」等其余项：本轮新增名字如 `SetThirdPartyProfile`、`AccountStillGuest`、`SetGuestReusable`、`applyGoogleProfile`、`loginMock`、`BoundUserID`、`oauthGoogle` 能看出职责。未发现其它需单列的气味。

本轴无硬违规。判断项见上。

## Spec

规格：`doc/rd/drama_walker/RD008-profile-refactor/requirement.md`、`tech-design.md`、`clarification.md`。

对照本轮可观察行为：

- 「没有正式登录（游客）时，点击头像进入登录页 F06；已正式登录用户点击头像不进入登录页。」（PRD §5.1）`Me.tsx` 第 82–88 行：游客 `nav('/login')`，非游客点击不跳转。「编辑资料」仍在第 95–97 行。此项已做。
- 「页面只提供 Google、Facebook、TT 三个选项，登录页用户可见文案必须是这三项」「不提供账密登录。」（PRD §5.6）`Login.tsx` 第 187–205 行可见按钮只有这三个文案。此项已做。
- 「Facebook 对应现有渠道 Meta；TT 对应现有渠道 TikTok。」（PRD §5.6）Facebook 调 `loginMock('meta')`，TT 调 `loginMock('tiktok')`。此项已做。
- 「Google 真实校验沿用 RD007」（PRD §5.6）；技术设计：「Google 请求现有 Google 绑定接口，不走 mock。」「登录页用文案为「Google」的按钮触发 GIS；拿到 `id_token` 后调用现有 Google 绑定接口。」当前 `Login.tsx` 没有 `prompt()`。它用 `renderButton` 取 `credential`，再调 `/drama_walker/auth/oauth/google`。点击覆盖层后会打开 Google 账号页。取消或超时后停在登录页并恢复按钮。`renderButton` 宽度仍为 320，见次要项。
- 「失败 | 显示后端返回原因，仍为游客，停留在登录页」（PRD §5.6）前端失败会 `setErr` 且不 `nav('/me')`。mock 先写头像再改账号；Google 先写资料，绑定失败则恢复资料。失败后服务端保持登录前状态。此项已做。
- 「仅游客点击个人中心头像进入」（PRD F06）`Login.tsx` 第 46–63 行：当前用户不是游客则回 `/me`。此项已做。
- 「个人中心账号区只展示绑定状态，不再放三个升级按钮、「账密登录」入口或退出登录。」（PRD F05）`Me.tsx` 账号区已去掉这些按钮，游客提示「点击头像登录」。「编辑资料」保留。此项已做。
- 「三方登录成功后，个人中心头部展示该三方账号返回的头像和昵称；若游客此前改过本地昵称或头像，仍以三方返回的头像和昵称为准。」（PRD F06）mock 覆盖昵称并写渠道头像；Google 绑定成功后写 `name`/`picture` 或回退资料；`/me` 继续返回这两字段，头部读 `me.nickname`、`me.avatar_url`。userID 在游客 mock 升级与 Google `BindOAuth` 中保持当前用户。此项已做。
- 「退登入口只出现在设置页，且仅已正式登录用户可见」「点击后弹出确认」（PRD §5.4）`Settings.tsx` 第 110–115 行仅 `me && !guest` 显示退登，第 62–71 行确认后调退出接口，失败仍清本地 token。个人中心已无退登。入口和确认已做。
- 「确认后退出并回到游客状态」「不再显示原账号的昵称、头像、资产」（PRD F04 / AC-18）设置页清本地 token 后回到 `/me`，`ensureGuest` 再调 `/drama_walker/auth/guest`。账密退登后设备映射仍是原游客，`GuestLogin` 复用该游客，个人中心不再读账密昵称、头像、资产。Google 绑定后 RD006 用户类型不是 `guest`，再次签发新开游客。Facebook / TT mock 升级后 RD006 用户仍可能是 `guest`，`AccountStillGuest` 看到账号表已是 `oauth_meta` / `oauth_tiktok`，同样新开游客。新游客资料是「游客\<id\>」、空头像和该游客自己的资产，不是原正式号。此项已做。
- 「设备仍对应游客时，游客签发仍回到这个游客。」当前 `reusableGuestLocked` 在映射用户仍是游客且账号表仍是游客时返回 true，不新开号。`TestGuestLoginKeepsMappedGuest` 覆盖这条。此项已做。
- 「同一三方 subject 再次登录仍按现有绑定回到原账号。」Google `BindOAuth` 在 `oauth[provider|subject]` 已存在时直接签发原 userID；mock `OAuthMock` 在 `oauthBind` 已存在时登录原账号。Google 路径有单测：退登新开游客后，同一 `sub-logout` 再绑定回到原 userID。登录页 Facebook / TT 每次换新 subject，见次要项；后端同 subject 绑定未改丢。
- 「账号页 `/account` 作为 RD006 / RD007 既有能力保留，行为不变」（PRD §5.6）`Account.tsx` 相对固定点无 diff。此项已做。
- 「不改三方校验方式」（澄清边界）`google_token.go` 把原 `Subject` 校验顺序搬进 `Identity`，测试令牌、Client ID、JWT 顺序未改。此项已做。
- 技术设计改动点 6 写 `handler/user/auth.go`「本轮不增字段」。该文件无 diff。`Me` 已返回 `nickname`、`avatar_url`，三方登录后读到的是账号表新值。不构成缺失。
- 技术设计改动点 11：`api.ts` 增加 Google 绑定封装，`oauthMock` 继续给 Facebook / TT。当前 `oauthGoogle` 调 `/drama_walker/auth/oauth/google`；同时保留 RD009 的目录分页与 `configHome`。此项已做。
- 技术设计改动点 12：`index.css` 补头像可点样式、登录页按钮。当前同时保留 RD009 首页 `.home-hero` / `.shelf` / `.feed-sentinel`。此项已做。
- 技术设计改动点 18、19：`repo/user/auth.go` 的游客可复用判断与 `auth_guest_test.go` 已落地。v0.6 技术文档已点名这些落点。
- 技术设计 §4.3 写「按现有游客签发逻辑回到游客状态」。PRD AC-18 要求退登后回到游客且不显示原账号资料。当前实现按 AC-18 调整了「映射用户已非正式号」时的签发结果；设备仍对应游客时行为保持。规格以 PRD 验收为准，此项按 AC-18 已做。
- 多出来的行为：设备映射用户已非正式号时，游客签发新开游客号。这是为满足 AC-18 增加的行为，没有多做账密或其它登录方式。已正式登录用户打开 `/login` 回到 `/me`，也不改变登录页只服务游客的入口约束。

本轴未发现缺失、做错或多做且违反边界的实现。

## Security

对照 `agents/skills/project-code-review/references/security-baseline.md`。只看这次 diff 新引入、且写得出输入、到达代码和后果的问题。

- 注入：mock `provider` / `mock_id_token` 仍走原解析；头像文件名由 `SaveAvatar` 生成，读取接口沿用既有非法名拒绝。本次未把用户输入拼进路径或命令。
- 越权：登录页仍用当前游客 token 调既有升级/绑定接口，没有新的跳过鉴权分支。`SetThirdPartyProfile` 只按服务端解析出的 userID 写资料。`BoundUserID` 只读已有绑定表。`GuestLogin` 在映射用户已非正式号时新开游客，避免无 token 的游客签发直接拿回正式号资料。
- 加密与密钥：未新增硬编码口令或令牌。Google Client ID 仍来自既有前端环境变量。
- 数据暴露：mock 响应新增的 `avatar_url` 是头像读取路径，不是密钥。
- XSS：昵称、错误文案按 React 文本渲染。Google `picture` 仅在 `https://` 前缀下写入 `avatar_url`，页面用 `<img src>` 展示。
- 预置头像 base64 是 1×1 PNG，不是密钥。

本次 diff 无高置信安全问题。
