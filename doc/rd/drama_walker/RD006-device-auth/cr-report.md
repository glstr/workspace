# 代码评审报告

固定点：futty_golang `master` 的 merge-base `d55966e`
变更：`git diff --merge-base d55966e`；未跟踪文件为 `handler/user/auth.go`、`service/user/auth.go`、`repo/user/auth.go`、`sql/drama_walker_device_auth.sql`

## 代码实现的功能

- F01 设备注册。`POST /drama_walker/device/register` 用 fingerprint 生成 `dev_N`。同一 fingerprint 再次注册返回同一个 device_id，并带回 registered_at、country、os、app_ver。fingerprint 为空时 `code` 非 0。
- F02 游客登录。`POST /drama_walker/auth/guest` 用已注册 device_id 签发 user_id（从 1001 起）、access token、refresh token，并 `Set-Cookie: dw_token`。同一设备再次游客登录复用同一个 user_id。未注册的 device_id 返回 `code` 非 0。
- F03 三方绑定。`POST /drama_walker/auth/oauth/google` 与 `/auth/oauth/meta` 接受 `test-google:<subject>`、`test-meta:<subject>`。首次绑定不新建 userID，只把 account_type 改为 google 或 meta。该 subject 已绑定其他用户时，登录到已绑定用户。`invalid` 返回 `code` 非 0，不升级账号。
- F04 token 与刷新。登录和刷新都返回 token、refresh_token、expire_at。`POST /drama_walker/auth/refresh` 轮换令牌，旧 access token 失效。`GET /drama_walker/me` 认 cookie `dw_token`；缺失或过期时 `code` 非 0，msg 为「token 已过期」。
- 登录页。`Account.tsx` 增加设备唯一标识、国家、操作系统、前端版本的注册，以及游客登录和绑定 Google。成功后把响应里的 token 交给现有 `setToken`，页面显示 userID。
- 数据。`sql/drama_walker_device_auth.sql` 定义 `dw_device`、`dw_user`、`dw_oauth_bind`、`dw_session`。进程内 repo 按这些表的查询语义保存设备、用户、绑定和会话哈希。

## 对现有系统的影响

- `POST /device/register`、`POST /auth/guest`、`GET /me` 从旧的 `user/handler` 改到新的 `handler/user`。旧的账密注册、账密登录、`/auth/oauth/mock`、登出、历史、收藏、内容、增长、变现路由没有改。
- 新签发的 bearer 经 `MirrorRDSession` 写入既有内存账号表，历史和钱包仍能认出这枚 token。绑定后旧表里的 account_type 跟着变，userID 不变。
- 登录页在原账密表单和三方 mock 按钮之前增加设备注册、游客登录和 Google 绑定。账密表单和 mock 按钮仍在。内容播放和支付入口没有改。
- 运行时会话在进程内存里。SQL 文件已落盘，还没有接到 MySQL。服务重启后新登录态清空。
- 对外 JSON 同时带 `code`/`msg`/`data` 和旧的 `error_code`/`error_msg`，以及 data 字段的顶层拷贝，现有 `ensureDevice` / `ensureGuest` / `me` 仍能读到 device_id 和 token。

## 代码CR意见

- 判断。`service/user/auth.go` 持有具体的内存 `Repo`，并调用 `internal/account`。领域分包写明用户写操作共用这把内存锁，且只有一种存储实现时用具体类型、不预置空的 MySQL 类型。
- 判断。handler 用包级 `Default()` 取 service，没有在处理函数里 new 存储。
- 重要。需求交互图有「绑定 Google 或 Meta」和「过期后用 refresh token 换新 token」。`Account.tsx` 只有 Google 绑定，不保存 refresh_token，页面上没有刷新动作。Meta 绑定和刷新接口已经实现。原型模块和技术文档对页面的改动点只要求设备注册、游客登录、绑定和写入 cookie。
- 重要。越权路径：任意 `test-google:<subject>` / `test-meta:<subject>` 都会被当成三方凭证。subject 已绑定时直接签发该用户的会话。技术文档 5.3 把这种测试令牌规定为正向用例的凭证，所以上线前再加测试开关，不要把它当成规格违背。

无阻塞性问题

## Standards

见上一节两条判断。本轴无阻塞。

## Spec

规格是本需求的 `requirement.md` 与 `tech-design.md`。F01 到 F04 的接口行为与验收表一致。页面缺口见上一节「重要」。

## Security

见上一节测试令牌那条重要意见。本次 diff 没有另外写得出利用步骤、且偏离规格的问题。
