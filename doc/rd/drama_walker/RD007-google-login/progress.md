# RD007 接入真实谷歌登录 — 进度

对照 [requirement.md](./requirement.md) v0.1（含 AC-07 修正）/ [tech-design.md](./tech-design.md) v0.3 拆成可单独验收的小需求。
统计日：2026-12-14。完成标记只认仓库里已经落地的代码或已写完的文档，计划写了但没落地的不算完成。

条目来源：「改动点 N」指 tech-design.md §4.2 全部改动点表的「顺序」列；BE-xx、RG-xx、FE-xx、MAN-xx 指 tech-design.md §7 的测试用例。原标「待 Client ID」的 A11/B6/B7 已于 2026-12-14 用真实 Client ID 完成。

## 总览

| 项 | 数量 |
|----|------|
| 小需求合计 | **26** |
| 已完成 | **26** |
| 未完成 | **0** |
| 完成率 | **100%**（26/26） |
| 其中待 Client ID | **0**（A11、B6、B7 已用真实 Client ID 完成） |

标记：`[x]` 已完成，`[ ]` 未完成。

## 1. Google 令牌真实校验 F01（11/11）

- [x] A1 `repo/user/dal/rpc/google_certs.go` 拉取 JWKS，解析 RSA 公钥与 `Cache-Control: max-age`，超时 5 秒（改动点 2）
- [x] A2 `repo/user/google_keys.go` 按 kid 返回公钥，按 max-age 过期，未知 kid 重拉且间隔至少 1 秒、并发只拉一次（改动点 3）
- [x] A3 `service/user/google_token.go` 校验链落地：只接受 RS256、kid 在公钥集、验签、iss、aud、exp（30 秒偏差）、sub 非空，定义三类错误（改动点 4）
- [x] A4 `service/user/auth.go` 的 `BindOAuth` 对 google 走真实校验、meta 不变，`Default()` 组装配置与公钥缓存；回归 RG-01、RG-03 通过（改动点 5）
- [x] A5 `handler/user/auth.go` 新增 `failCode`，三类错误映射为 2001 / 2002 / 2003，其他失败仍为 1（改动点 6）
- [x] A6 合法 `id_token` 首次绑定：user_id 不变、account_type 为 google、写入 cookie，BE-01、BE-03 通过（AC-01）
- [x] A7 同一 Google 账号的新 `id_token` 再次登录进入同一 user_id，BE-02 通过（AC-02）
- [x] A8 拒绝签名无效的令牌（篡改、换私钥冒用 kid、alg=none、未知 kid、非 JWT），返回 2002 且不签发会话，BE-04、BE-05、BE-09、BE-10、BE-11 通过（AC-03）
- [x] A9 拒绝 aud 不符的令牌并返回 2002，BE-06 通过（AC-04）
- [x] A10 拒绝 iss 不符、已过期的令牌并返回 2002，BE-07、BE-08 通过（AC-05）
- [x] A11 真实 Google 账号在另一设备游客会话再次登录进入同一 userID，MAN-02 通过（AC-01、AC-02）

## 2. 账号页 Google 登录按钮 F02（7/7）

- [x] B1 `src/components/GoogleSignIn.tsx` 用 GIS `initialize` + `renderButton` 渲染官方按钮，脚本加载失败回调「Google 登录脚本加载失败」（改动点 10）
- [x] B2 `src/pages/Account.tsx` 删除「绑定 Google」假按钮，原位放「Google 登录」模块，回调里调用绑定接口（改动点 11）
- [x] B3 已配置 Client ID 时账号页显示 Google 按钮，回调合法令牌后当前用户模块显示与游客相同的 userID，FE-02、FE-03 通过（AC-06）
- [x] B4 后端返回校验失败时错误提示模块原样显示后端返回的原因，userID 与 cookie 不变，FE-04 通过（AC-07 ①）
- [x] B5 三方 mock 区块的「Google（mock）」仍可跳转 `/me`，FE-05 回归通过
- [x] B6 游客登录后点真实 Google 按钮选账号并允许，绑定后 account_type=google 且 userID 保持游客 ID，MAN-01 通过（AC-06）
- [x] B7 在 Google 弹窗里直接关闭取消时页面不报错、userID 与本地 token 不变，MAN-03 通过（AC-07 ②）

## 3. Google Client ID 配置 F03（4/4）

- [x] C1 `service/user/google_conf.go` 启动时读 `DRAMA_WALKER_GOOGLE_CLIENT_ID`、`DRAMA_WALKER_GOOGLE_JWKS_URL`（缺省 Google 地址）（改动点 1）
- [x] C2 前端 `src/config/google.ts` 读 `VITE_GOOGLE_CLIENT_ID` 并只加载一次 GIS 脚本，`src/vite-env.d.ts` 补类型（改动点 8、9）
- [x] C3 前端未配置 Client ID 时不显示真实按钮、不请求 GIS 脚本，显示「未配置 Google 登录，暂不可用」，FE-01 通过（AC-08）
- [x] C4 后端未配置 Client ID 时真实令牌返回 2001「未配置 Google Client ID」，与 2002 可区分，BE-14 通过（AC-09）

## 4. 测试令牌开关 F04（4/4）

- [x] D1 `google_conf.go` 读 `DRAMA_WALKER_GOOGLE_TEST_TOKEN`（`on`/`1`/`true` 打开，代码缺省关闭），`google_token.go` 在校验入口先分流 `test-google:` 前缀（改动点 1、4）
- [x] D2 `scripts/start_all.sh` 启动 drama_walker 后端前缺省导出 `DRAMA_WALKER_GOOGLE_TEST_TOKEN=on`，线上未设置即关闭（改动点 7）
- [x] D3 开关打开时 `test-google:<subject>` 按 RD006 行为绑定：首次 userID 不变、再次进入同一 userID，BE-12、BE-13 通过（AC-10）
- [x] D4 开关关闭时测试令牌返回 2003「测试令牌已关闭」且不签发会话，Meta 不受开关影响，BE-15、RG-02 通过（AC-11）

## 已完成明细

| 编号 | 完成依据 |
|------|----------|
| A1–A5、C1–C2、D1–D2、B1–B2 | futty_golang `master` `4689239`：`google_certs.go`、`google_keys.go`、`google_token.go`、`google_conf.go`、`service/user/auth.go`、`handler/user/auth.go`、`start_all.sh`、`GoogleSignIn.tsx`、`Account.tsx`、`google.ts`、`vite-env.d.ts` |
| A6–A10、C4、D3–D4 | Delivery CLI 跑 `tests/be.py`：BE-01～BE-15、RG-01～RG-03，18/18 通过（2026-12-13） |
| B3–B5、C3 | Delivery CLI 跑 `tests/fe.sh`：FE-01～FE-05，5/5 通过（2026-12-13） |
| A11、B6、B7 | 2026-12-14 真实 Client ID（`drama-walker-dev` / `glstrsnow@gmail.com`）：MAN-01 GIS 选账号+允许后 Profile 为 `· google` 且 userID 不变；MAN-02 另一设备游客再绑同一 Google JWT → 同一 userID；MAN-03 关闭账号选择弹窗后 userID/token 不变且无错误提示 |

## 建议的下一步

交付闭环完成：七段 All Passed、MAN-01～03 完成、已登记 `rd-index.md` / `drama_walker-index.md`。可选：提交本地工作流/启动脚本改动（勿提交 `.local/google-oauth.env`）；补测 TC-R-01/R-04。
