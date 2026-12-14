# RD007 接入真实谷歌登录 — 进度

对照 [requirement.md](./requirement.md) v0.1（含 AC-07 修正）/ [tech-design.md](./tech-design.md) v0.3 拆成可单独验收的小需求。
统计日：2026-12-14。完成标记只认仓库里已经落地的代码或已写完的文档，计划写了但没落地的不算完成。

条目来源：「改动点 N」指 tech-design.md §4.2 全部改动点表的「顺序」列；BE-xx、RG-xx、FE-xx、MAN-xx 指 tech-design.md §7 的测试用例。标「待 Client ID」的条目要等用户提供真实 Google OAuth Client ID 后人工验证，不阻塞其余条目。

## 总览

| 项 | 数量 |
|----|------|
| 小需求合计 | **26** |
| 已完成 | **0** |
| 未完成 | **26** |
| 完成率 | **0%**（0/26） |
| 其中待 Client ID | **3**（A11、B6、B7） |

标记：`[x]` 已完成，`[ ]` 未完成。

## 1. Google 令牌真实校验 F01（0/11）

- [ ] A1 `repo/user/dal/rpc/google_certs.go` 拉取 JWKS，解析 RSA 公钥与 `Cache-Control: max-age`，超时 5 秒（改动点 2）
- [ ] A2 `repo/user/google_keys.go` 按 kid 返回公钥，按 max-age 过期，未知 kid 重拉且间隔至少 1 秒、并发只拉一次（改动点 3）
- [ ] A3 `service/user/google_token.go` 校验链落地：只接受 RS256、kid 在公钥集、验签、iss、aud、exp（30 秒偏差）、sub 非空，定义三类错误（改动点 4）
- [ ] A4 `service/user/auth.go` 的 `BindOAuth` 对 google 走真实校验、meta 不变，`Default()` 组装配置与公钥缓存；回归 RG-01、RG-03 通过（改动点 5）
- [ ] A5 `handler/user/auth.go` 新增 `failCode`，三类错误映射为 2001 / 2002 / 2003，其他失败仍为 1（改动点 6）
- [ ] A6 合法 `id_token` 首次绑定：user_id 不变、account_type 为 google、写入 cookie，BE-01、BE-03 通过（AC-01）
- [ ] A7 同一 Google 账号的新 `id_token` 再次登录进入同一 user_id，BE-02 通过（AC-02）
- [ ] A8 拒绝签名无效的令牌（篡改、换私钥冒用 kid、alg=none、未知 kid、非 JWT），返回 2002 且不签发会话，BE-04、BE-05、BE-09、BE-10、BE-11 通过（AC-03）
- [ ] A9 拒绝 aud 不符的令牌并返回 2002，BE-06 通过（AC-04）
- [ ] A10 拒绝 iss 不符、已过期的令牌并返回 2002，BE-07、BE-08 通过（AC-05）
- [ ] A11 【待 Client ID】真实 Google 账号在另一个浏览器再次登录进入同一 userID，MAN-02 通过（AC-01、AC-02）

## 2. 账号页 Google 登录按钮 F02（0/7）

- [ ] B1 `src/components/GoogleSignIn.tsx` 用 GIS `initialize` + `renderButton` 渲染官方按钮，脚本加载失败回调「Google 登录脚本加载失败」（改动点 10）
- [ ] B2 `src/pages/Account.tsx` 删除「绑定 Google」假按钮，原位放「Google 登录」模块，回调里调用绑定接口（改动点 11）
- [ ] B3 已配置 Client ID 时账号页显示 Google 按钮，回调合法令牌后当前用户模块显示与游客相同的 userID，FE-02、FE-03 通过（AC-06）
- [ ] B4 后端返回校验失败时错误提示模块原样显示后端返回的原因，userID 与 cookie 不变，FE-04 通过（AC-07 ①）
- [ ] B5 三方 mock 区块的「Google（mock）」仍可跳转 `/me`，FE-05 回归通过
- [ ] B6 【待 Client ID】游客登录后点真实 Google 按钮选账号，当前用户模块显示原游客 userID，MAN-01 通过（AC-06）
- [ ] B7 【待 Client ID】在 Google 弹窗里直接关闭取消时页面不报错、userID 与 cookie 不变，MAN-03 通过（AC-07 ②）

## 3. Google Client ID 配置 F03（0/4）

- [ ] C1 `service/user/google_conf.go` 启动时读 `DRAMA_WALKER_GOOGLE_CLIENT_ID`、`DRAMA_WALKER_GOOGLE_JWKS_URL`（缺省 Google 地址）（改动点 1）
- [ ] C2 前端 `src/config/google.ts` 读 `VITE_GOOGLE_CLIENT_ID` 并只加载一次 GIS 脚本，`src/vite-env.d.ts` 补类型（改动点 8、9）
- [ ] C3 前端未配置 Client ID 时不显示真实按钮、不请求 GIS 脚本，显示「未配置 Google 登录，暂不可用」，FE-01 通过（AC-08）
- [ ] C4 后端未配置 Client ID 时真实令牌返回 2001「未配置 Google Client ID」，与 2002 可区分，BE-14 通过（AC-09）

## 4. 测试令牌开关 F04（0/4）

- [ ] D1 `google_conf.go` 读 `DRAMA_WALKER_GOOGLE_TEST_TOKEN`（`on`/`1`/`true` 打开，代码缺省关闭），`google_token.go` 在校验入口先分流 `test-google:` 前缀（改动点 1、4）
- [ ] D2 `scripts/start_all.sh` 启动 drama_walker 后端前缺省导出 `DRAMA_WALKER_GOOGLE_TEST_TOKEN=on`，线上未设置即关闭（改动点 7）
- [ ] D3 开关打开时 `test-google:<subject>` 按 RD006 行为绑定：首次 userID 不变、再次进入同一 userID，BE-12、BE-13 通过（AC-10）
- [ ] D4 开关关闭时测试令牌返回 2003「测试令牌已关闭」且不签发会话，Meta 不受开关影响，BE-15、RG-02 通过（AC-11）

## 已完成明细

| 编号 | 完成依据 |
|------|----------|
| — | 暂无 |

## 建议的下一步

代码阶段在 `feat-google-login` 一组内按改动点顺序实现：C1、D1 → A1 → A2 → A3 → A4 → A5 → D2 → C2 → B1 → B2；自动化测试阶段落 `tests/be.py` 与 `tests/fe.sh` 后勾 A6～A10、B3～B5、C3、C4、D3、D4。A11、B6、B7 等用户提供 Client ID 后人工验证。
