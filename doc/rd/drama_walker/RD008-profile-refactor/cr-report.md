# 代码评审报告

固定点：`futty_golang` 的 `master`（`0231f8b25c9a9ceb577ebb0dea741f6e0c3e07af`）。分支 `feat-profile-refactor`。`master..HEAD` 无提交，改动均未提交。
变更：`git -C futty_golang diff --merge-base master`（13 个已跟踪文件）；未跟踪代码文件 6 个（`handler/user/profile.go`、`service/user/profile.go`、`repo/user/avatar.go`、`ProfileEdit.tsx`、`Settings.tsx`、`public/images/default-avatar.svg`）。workspace 相对 `main` 另有 `agents/` 下 visual-research-doc 改动，以及未跟踪的 RD008 需求目录。只有一组 `profile-refactor`。本报告按当前 diff 与当前源码独立评审。

`workflow.env` 的 `code=` 为 19 条，与本次代码改动路径一致，文件均存在，文件名均出现在 `tech-design.md` §4.2。

对照当前工作区源码编译独立进程 `127.0.0.1:18893` 后实测：

- 游客发号：先发游客 `1001`，再注册账密得到 `1002`，再对新设备发游客得到 `1003`，没有占用账密 `1002`。随后用账密 token 读 `/drama_walker/me` 仍为 `account_type=password`、昵称「账密昵称CR」、`bindings` 含账密用户名。
- 账密退出后再发新游客：新游客 `1004`，昵称「游客1004」，不是账密昵称；账密账号重新登录后仍是 `password` 与改过的昵称。
- 游客 cookie 与账密 Bearer 同时出现且两枚 token 不同时，`GET /drama_walker/me` 与 `POST /drama_walker/profile/update` 落到账密 userID；只带 cookie 或只带 Bearer 时仍按该枚 token 解析。
- Google：`127.0.0.1:8883` 上非 JWT 的 `id_token` 返回 2002；Client ID 为空的独立进程返回 2001；测试令牌关闭且已配置 Client ID 的独立进程上 `test-google:` 返回 2003。`google_token.go`、`google_conf.go` 相对 `master` 无 diff。
- 同一独立进程上 `tests/be.py` 22 条全部通过，含 RG-03。

## 代码实现的功能

这次代码实现了 RD008 的 F01～F05。调用方能看到的行为如下。

- **F01 个人中心布局**：`/me` 标题为「我的」。自上而下为头部用户卡片（有 `avatar_url` 则显示该地址，否则 `/images/default-avatar.svg`；昵称；账号类型中文标签；`ID：<user_id>`；「编辑资料」）、资产区、四宫格（播放历史 `/history`、我的收藏 `/favorites`、付费墙 `/paywall`、激励中心 `/rewards`）、账号区、设置入口「设置」。加载中显示「加载中…」；失败显示原因和「重试」；底部 TabBar 仍在。个人中心不再出现「中文 / English」和「开启通知」按钮。宽度不超过 430px 时用户卡片与四宫格改为更窄的栅格。
- **F02 资产区**：金币卡按千分位显示 `coins`。VIP 卡在 `vip=true` 且 `vip_expire_at` 晚于当前时间时显示「已开通」和「到期 YYYY-MM-DD」，否则「未开通」。两张卡都跳转 `/paywall`。数据来自 `GET /drama_walker/me`。从付费墙回到 `/me` 会重新挂载并加载。
- **F03 编辑资料**：新增路由 `/me/edit`。可改昵称、选择 JPG/PNG/WEBP（不超过 2MB）并预览；格式或大小不符时在头像模块提示且不预览。昵称去空格后须 1～20 字，否则保存按钮不可用。两项都未改时保存直接回 `/me`；两项都改时先上传头像再改昵称；失败停在编辑页并显示后端原因。后端新增 `POST /drama_walker/profile/update`、`POST /drama_walker/profile/avatar`、`GET /drama_walker/profile/avatar_file/{name}`。昵称后端 `TrimSpace` 后按 Unicode 字符数校验。头像按文件头识别 JPEG/PNG/WEBP，大小按实际上传字节不超过 2MB。`/me` 增加 `avatar_url`。写接口从 token 取 userID。游客与已登录都可编辑。游客 mock 升级时，当前昵称去空白后非空则保留原昵称。独立进程实测：游客改昵称「游客新名」后 mock 升级，userID 不变，昵称仍为「游客新名」，`bindings` 含 google。
- **F04 独立设置页**：新增路由 `/settings`。语言切换沿用 `getLang` / `setLang`，当前项高亮，写入本地后立即生效。仅非游客显示通知开关；进入页时读 `/me` 的 `notify_enabled`。开关接口为 `POST /drama_walker/settings/notify`。首次打开且尚未领过通知奖励时走现有 `PushReward`（20 金币），前端在 `reward>0` 时提示「+N 金币」；再关再开 `reward=0`。关闭不扣回金币、不清 `pushClaimed`。从未写过开关时：已领过通知奖励则开关为开，否则为关。游客调开关返回「游客不能设置通知开关」。前端保存失败时把开关拨回操作前状态。服务端发奖失败且不是 `ErrAlreadyDone` 时回滚本次开关写入。
- **F05 账号区**：游客显示「未绑定任何账号」、Google/Meta/TikTok 升级（仍走现有 `oauthMock`）和「账密登录」进入 `/account`。已登录显示 `bindings`：账密带用户名，Google/Meta/TikTok 显示「已绑定」。退出先 `confirm`，确认后调现有退出接口；接口失败仍清本地 token，再按游客签发回到游客态。`/me` 先认 RD006 会话，失败再认账号表会话。`bindings` 合并账号表绑定与 RD006 oauth 表的 google/meta。
- **游客发号避开已占用 userID**：`repo/user/auth.go` 的 `GuestLogin` 在为本设备新建游客时，跳过 RD006 `users` 里已有的 ID，以及 `userIDOccupied` 回报已占用的 ID。`service/user/auth.go` 在 `New` 与每次 `GuestLogin` 时把占用检查接到 `account.DefaultService.UserIDOccupied`，查询账号表是否已有该 userID。独立进程上，账密账号注册后再发新游客，新游客拿到未占用 ID，账密 `/me` 仍是正式账号。
- **游客镜像不改正式账号**：`internal/account/service.go` 的 `MirrorRDSession` 在入站类型为 `guest`、且账号表里已有非 guest 账号时直接返回，不改 `AccountType`，也不把该游客 token 写入账号表会话。
- **登录态取值**：`handler/user/auth.go` 的 `accessToken` 同时读 cookie `dw_token` 与 `Authorization: Bearer`。两枚都非空且内容不同时返回 Bearer；只带其一，或两枚相同，则 cookie 优先、否则 Bearer。`Me`、`ProfileUpdate`、`ProfileAvatar`、`SettingsNotify` 都调用该函数。浏览器在游客签发后会带上 `dw_token`，账密登录只改 `localStorage` 的 Bearer，两枚会同时出现且不同；此时个人中心、改昵称、传头像、改通知开关都按账密 token 解析。账号页真实 Google 登录走 `postAuth`，请求不带 Bearer，只带 cookie，行为与只带 cookie 时一致。
- **`GET /drama_walker/me`**：返回 `user_id`、`username`、`nickname`、`account_type`、`coins`、`vip`、`vip_expire_at`、`device_id`，并新增 `avatar_url`、`bindings`、`notify_enabled`。`user_id` 为数字。无 token 或两种会话都无效时返回 `code=1`「token 已过期」。
- **RD007 Google 登录（账号页）**：`BindOAuth` 的 google 分支仍走 `GoogleTokenVerifier.Subject`；`oauthCode` 仍映射 2001/2002/2003。个人中心 Google 升级仍走 mock，与 PRD §7.2 第 1 条及技术文档「不改三方校验方式」一致。独立进程上真实 Google 绑定后 `/me` 的 `account_type=google`，`bindings` 含 google，userID 与绑定前游客相同。

## 对现有系统的影响

- **打开个人中心 / 账号页登录后进 `/me`**：`/me` 从只返回 `user_id`、`account_type`、`device_id` 变为返回完整资料。账密 token 与 mock 升级 token 可以读到资料。浏览器同时带游客 cookie 与账密 Bearer 时，按 Bearer 解析账密身份，个人中心显示账密卡片与已绑定列表。播放页 `PlayVideo` 用 `/me` 的 `vip` 决定是否出插屏；`/me` 恢复 `vip` 后，识别到 VIP 身份时会跳过插屏。
- **个人中心旧流程**：平铺按钮改为分块；语言切换和通知领奖从个人中心迁到设置页；退出登录增加确认。宫格仍进原路由，目标页未改。
- **游客签发**：新设备游客不再领取账号表里已被账密或其他账号占用的 userID。同一设备再次游客登录仍复用该设备已有游客。退出账密后前端清 token 再游客签发，新游客是独立游客资料，不会沿用账密昵称。
- **游客 mock 升级**：`OAuthMock` 在昵称非空时保留原昵称，不再改写成「google用户…」一类默认名。运营后台用户列表仍读 `Nickname`，改过的昵称会同步可见。mock 升级不改 RD006 的 `dw_token` cookie；升级后前端把新 token 写入 `localStorage`，随后 `/me` 因 cookie 与 Bearer 不同而走 Bearer，读到升级后的账号表资料。
- **通知奖励**：设置页首次打开与 `POST /drama_walker/reward/push` 共用 `pushClaimed`；已领过则 `reward=0`。关闭开关不扣回金币。激励中心页面本身没有通知领奖按钮。
- **账号内存**：`User`（`user/repo/model/user.go`）增加 `AvatarURL`；`memStore` 新增 `notifySet` / `notifyOn`。进程重启后账号与开关仍丢失。头像文件写入 `data/drama_walker/avatars/`（`data/` 已被 gitignore）。
- **RD007 Google 登录（账号页）**：本次 diff 未改 google 校验路径，账号页真实 Google 登录与 `master` 一致。真实 Google 登录会写入新的 `dw_token`，`postAuth` 同时 `setToken`，随后 cookie 与 Bearer 相同，`/me` 按该 token 解析。
- **RD006 绑定接口**：`oauth()` 也走 `accessToken`。账号页 Google/Meta 绑定请求不带 Bearer，仍用 cookie。若某次请求同时带上与 cookie 不同的 Bearer，绑定会按 Bearer 找 RD006 会话；账密 token 不在 RD006 会话表里时返回未授权。现有账号页前端不会发出这种组合。
- **路由**：`application/drama_walker/router.go` 增加四条资料/设置路由；`GET /me` 仍指向 `userauth.Me`。
- **前端 API 类型**：`MeInfo` 增加可选新字段；新增 `updateProfile`、`uploadAvatar`、`setNotify`。上传头像不强制 `Content-Type: application/json`。`getJSON` / `postJSON` / 头像上传都未设置 `credentials: 'omit'`，同源请求会带上 `dw_token`。
- **退出**：`POST /drama_walker/auth/logout` 仍只删账号表会话，不删 RD006 会话；前端清本地 token 后重新游客签发。与技术文档 §4.4 所记现状一致。

未改付费墙计费、历史/收藏/激励页功能、MySQL、`i18n.ts` 已有词条。workspace 上 `agents/` 的 visual-research-doc 改动不属于本需求实现。

## 代码CR意见

无阻塞性问题。

1. **严重程度：次要**  
   位置：`doc/rd/drama_walker/RD008-profile-refactor/tests/be.py`。  
   依据：FE-13 依赖「账密注册后，退出再游客签发不得领到账密 userID」。当前 `GuestLogin` 已跳过账号表占用 ID，独立进程实测账密 `/me` 在后续游客签发后仍为 `password`。现有 BE 用例覆盖账密 `/me`、退出失效、cookie 与 Bearer 不一致，没有单独断言「新游客 user_id 不等于刚注册的账密 user_id」。  
   改法：补一条先注册账密、再对新设备游客登录的用例，断言新游客 ID 不同于账密 ID，且账密 `/me` 仍为 `account_type=password`。本条只记测试缺口，当前代码行为已正确。

2. **严重程度：次要**  
   位置：`handler/user/auth.go` 的 `Me`（约 110–113 行）；`service/user/profile.go` 的 `LoadProfile`（约 34–44 行）。  
   依据：技术文档 §5.1 失败只约定无 token / 会话无效时返回「token 已过期」。`LoadProfile` 在 token 已解析成功、但 `account.Me` 失败时，handler 仍统一返回「token 已过期」。  
   改法：仅在 `ResolveUserID` 失败时返回「token 已过期」；资料组装失败用单独错误文案。

3. **严重程度：次要**  
   位置：`front_end/drama_walker/src/pages/ProfileEdit.tsx` 的 `onPick`（约 71–72 行）。  
   依据：多次选图会反复 `URL.createObjectURL`，成功、失败或卸载都未 `revokeObjectURL`。  
   改法：替换预览或卸载时释放旧 blob URL。

4. **严重程度：次要**  
   位置：`front_end/drama_walker/src/pages/Settings.tsx`（约 14–31、98–99 行）；`ProfileEdit.tsx`（约 26–45、114 行）。  
   依据：PRD F04 要求进入设置页读取开关。`/me` 失败时设置页只显示错误，没有重试，已登录用户看不到开关。编辑资料页加载失败同样没有重试。个人中心 F01 才把重试写成页面状态。  
   改法：加载失败时给出重试，或失败时允许再拉一次 `/me`。

5. **严重程度：判断**  
   位置：`repo/user/avatar.go` 的 `ReadAvatar`（约 78–89 行）。  
   依据：魔数识别失败时按扩展名回填 `Content-Type`。上传路径已校验魔数，正常文件走不到该分支；若磁盘上被换成非图片，仍可能按扩展名当图片返回。  
   改法：读取时魔数失败直接当「头像不存在」。

6. **严重程度：判断**  
   位置：`user/service/service.go` 新增的 `UpdateNickname` / `SetAvatarURL` / `Bindings` / `NotifyEnabled` / `SetNotify`。  
   依据：气味「中间人」。方法体只转发 `account.GetService()`，与该文件原有存量转发一致。新 handler 走的是 `service/user/profile.go`，并未调用这些转发方法。  
   改法：维持存量即可；不必再为新接口加一层未使用的转发。

7. **严重程度：判断**  
   位置：`internal/account/service.go` 的 `SetNotify`（约 471–517 行）。  
   依据：写开关与 `PushReward` 不在同一把锁内。失败回滚已覆盖单请求发奖失败。并发两次首次打开时，后一次可能在前一次回滚之后仍看到开关被改过。当前 `PushReward` 在内存路径上几乎只会返回成功或 `ErrAlreadyDone`，单用户设置页也有 `busy`。  
   改法：若要收紧，把写开关与发奖放进同一临界区，回滚时核对当前值仍是本次写入。

8. **严重程度：判断**  
   位置：`service/user/auth.go` 的 `bindOccupiedIDs`（约 34–45 行）。  
   依据：占用检查通过把 `account.GetService()` 断言成 `*account.DefaultService` 再调 `UserIDOccupied`。当前 `GetService` 只返回这一种实现，独立进程实测跳号生效。若以后换成其他 `Service` 实现，断言失败时回调返回 false，游客发号会重新可能撞上账密 ID。  
   改法：把占用查询放到 `account.Service` 接口上，或在断言失败时视为占用并继续跳号。

## Standards

硬违规：无。

- 交付与代码阶段：`workflow.env` 已列出本次 19 个代码路径；`tech-design.md` §4.2 已点名 `features_v08.go` 与 `repo/user/auth.go`。路径能对上领域分包专页与目录规范。
- 分包：新增 `handler/user/profile.go`、`service/user/profile.go`、`repo/user/avatar.go` 落在 `projects/drama_walker/{handler,service,repo}/user/`；路由只在 `application/drama_walker/router.go` 注册。handler 未 import repo。头像目录走 `data/`。`service/user` 调用 `internal/account` 与存量用户服务一致。
- 目录：前端页面在 `src/pages/`，默认头像在 `public/images/`，符合 `spec-directory-structure.md` §3.2。上传头像是运行时媒体，落 `data/`。

气味（均为判断）：见意见 5、6、8。未发现神秘命名，或本次变更新增到必须抽公共模块的大段重复业务逻辑。格式化与 lint 已能拦住的项不重复报。当前源码 `go build` 通过。

## Spec

规格：`requirement.md`、`tech-design.md`。

已覆盖、抽查通过的主路径：

- 游客发号跳过账号表已占用 userID；游客镜像不把正式账号改成 guest。独立进程上账密注册后再发新游客，账密 `/me` 仍为 password。对应 FE-13、AC-17、AC-18，以及 PRD §7.3「游客签发、token 失效后重新签发」。
- 登录态：cookie 与 Bearer 都非空且不同时取 Bearer；只带其一保持原行为。`/me`、改昵称、传头像、改通知开关都走 `accessToken`。独立端口实测账密登录后的浏览器组合能读到账密资料并改到账密账号。对应 AC-17、AC-07，以及 PRD §6「修改资料只能改当前 token 对应的 userID」。技术文档方案 B 在浏览器同时带游客 cookie 时成立。
- F01 五区块、加载/失败重试、宫格四路由、去掉语言与通知按钮。
- F02 金币千分位、VIP 过期当未开通、点击进 `/paywall`。
- F03 独立编辑页、前后端昵称与头像校验、部分修改、`/me` 返回头像；mock 升级保留已有昵称。
- F04 设置页、游客无开关、开关写入内存、首次打开复用 `PushReward`、老账号已领奖则开关默认开；发奖失败回滚开关。
- F05 游客三按钮与账密入口、`bindings` 组装、退出确认、双路径 token。账密 `/me` 返回 `bindings` 含 `method=password` 与用户名；退出后原账密 token 读 `/me` 为 code=1；再游客签发得到游客资料。
- PRD §2.3 / §7.3：账号页 Google 真实校验与 2001/2002/2003 仍在；个人中心升级仍走 mock。

未挡住验收主路径的缺口：意见 1 的撞号回归用例；意见 2～4 为失败文案、预览释放、设置页/编辑页失败重试。

多出来的行为：`/me` 的 `user_id` 用数字（技术文档 §4.3 要求用数字）。mock 升级不再覆盖已有昵称，对应 AC-10。cookie 与 Bearer 不同时优先 Bearer，相对 `master` 上「cookie 优先」是本次为双登录态补上的取值规则。游客发号跳过已占用 ID、游客镜像拒绝覆盖正式账号，相对技术文档改动点 19「`GuestLogin` 原方法不改」是 FE-13 失败后的修补，调用方看到的游客签发仍成功，只是新游客不再领到账密已用的 ID。

## Security

本次 diff 无高置信安全问题。

核对过的新入口：

- 头像上传按文件头识别类型并限制 2MB；读文件拒绝 `..`、斜杠、反斜杠和 `filepath.Base` 不一致的名字。路径里带 `../` 的请求由路由层返回 404，没有读到目录外文件。
- 写接口从 token 取 userID，不接受请求里的 user_id。cookie 与 Bearer 不一致时按 Bearer 解析，账密登录后改资料落到账密 userID。
- 游客发号跳过账号表已占用 ID；游客镜像遇到已有正式账号时直接返回，不把正式账号改成 guest。
- 昵称由 React 文本节点渲染。
- 头像读取按技术文档不要求登录，文件名含随机段。
- `POST /drama_walker/auth/oauth/google` 未改校验：非测试令牌走 JWT；`test-google:` 仅在测试令牌开关打开时可用。现网 8883 上错误令牌返回 2002；独立进程上未配置 Client ID 返回 2001，测试令牌关闭返回 2003。

未把拒绝服务、限流、原有退出只清账号表会话记为本次发现。跨站带着 `dw_token` 打新的写接口：现网 CORS 允许任意 Origin 且 `AllowCredentials`，属于原有跨域策略加上本次新增写入口；未在浏览器里复现完整跨站步骤，不记为高置信发现。
