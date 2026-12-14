# RD007 接入真实谷歌登录 — 测试 Case

> 文档类型：**测试 Case 清单** —— 本文件回答「**测什么、怎么测、期望什么、测没测过**」。
> 配套阅读：同目录 `requirement.md`（§4.2 功能 / §6 验收）、`tech-design.md`（§4.2 改动点 / §7 测试方案）、`progress.md`。
> 与 PRD 验收的关系：每个 F 至少一条 TC，TC 编号能指回 F 或 AC。§3 按改动点覆盖对现有流程、现有功能的影响。
> 状态标签：`草稿`

---

## 1. 测试卡片（TL;DR）

| 字段 | 内容 |
|------|------|
| RD 编号 | RD007 |
| 需求名称 | 接入真实谷歌登录 |
| 对照 PRD / TD | requirement.md §4.2 / §6；tech-design.md §4.2 / §7 |
| 统计日 | 2026-12-14 |
| Case 合计 | **15**（自动化口径，不含人工 TC-F02-03/04） |
| 已通过 | **13** / 15；人工 TC-F02-03、TC-F02-04 另计已通过 |
| 未测 / 失败 | **2**（TC-R-01、TC-R-04 未重跑 RD006 be.py） |
| 通过率 | **86.7%**（13/15）；人工 MAN 已完成 |
| 当前状态 | `自动化已通过；MAN-01～03 已用真实 Client ID 完成` |

标记：`[x]` 已测且通过，`[ ]` 未测或未通过。失败 Case 保持 `[ ]`，并在「实际结果」写失败现象。

执行方式：

- 后端：`python3 doc/rd/drama_walker/RD007-google-login/tests/be.py --base-url http://127.0.0.1:8883`。脚本自带模拟 Google 公钥服务（`127.0.0.1:18884`）并自己签发 JWT，另起附加实例（`127.0.0.1:18885`，未配置 Client ID、测试令牌关闭）。主实例启动配置见 tech-design §7.3。
- 前端：自动化测试阶段落盘的 `tests/fe.sh`，用无头 Chrome 走真实页面，用替身脚本代替 `accounts.google.com/gsi/client`（tech-design §7.1）。
- 人工：拿到 Google Client ID 后，用 `http://localhost:5174` 打开账号页做 MAN 用例。

---

## 2. Case 清单（按功能 F 分组）

### 2.1 Google 令牌真实校验 F01

#### TC-F01-01 合法令牌首次绑定与再次登录

| 项 | 内容 |
|----|------|
| 关联 | F01 / AC-01、AC-02；后端 BE-01、BE-02、BE-03；人工 MAN-02 |
| **场景** | 后端已配置 Client ID，游客已登录，用该 Client ID 下签发、未过期的 RS256 `id_token` 绑定；同一 sub 从另一台设备再次登录 |
| **操作步骤** | 1. 注册设备并游客登录，记下 user_id 2. 用合法 JWT（iss=https://accounts.google.com）调 `POST /drama_walker/auth/oauth/google` 3. 另一台设备游客登录后，用同一 sub 的新 JWT 再调一次 4. 再用 iss=accounts.google.com 的 JWT 给第三个游客绑定 |
| **预期结果** | 第 2 步 code=0、user_id 等于游客 user_id、account_type=google、返回 token 并 Set-Cookie `dw_token`，新 cookie 访问 `/me` 得到同一 user_id；第 3 步 user_id 等于第 2 步；第 4 步 code=0 |
| **实际结果** | be.py BE-01、BE-02、BE-03 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

#### TC-F01-02 拒绝不可信令牌

| 项 | 内容 |
|----|------|
| 关联 | F01 / AC-03、AC-04、AC-05；后端 BE-04～BE-11 |
| **场景** | 后端已配置 Client ID，游客提交签名被篡改、另一私钥冒用 kid、aud 不符、iss 不符、已过期、alg=none、未知 kid、非 JWT 字符串的令牌 |
| **操作步骤** | 1. 每种令牌各用一个新游客 2. 调用绑定接口 3. 篡改签名那一条再用原游客 cookie 访问 `/me` |
| **预期结果** | 全部 code=2002，msg 说明校验失败原因，不返回 token、不写 cookie；篡改签名后游客 account_type 仍为 guest |
| **实际结果** | be.py BE-04～BE-11 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

### 2.2 账号页 Google 登录按钮 F02

#### TC-F02-01 账号页 Google 按钮完成绑定（替身脚本）

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-06；前端 FE-02、FE-03 |
| **场景** | 前后端配置同一 Client ID；浏览器打开账号页，Google 脚本由替身代替，回调合法 JWT |
| **操作步骤** | 1. 打开 `/account` 2. 填设备信息点「注册设备」 3. 点「游客登录」记下 userID 4. 点「使用 Google 账号登录」 |
| **预期结果** | 替身收到的 `client_id` 等于配置值；Google 登录模块出现按钮且没有「绑定 Google」旧按钮；绑定后当前用户模块显示的 userID 与第 3 步相同，cookie `dw_token` 更新，无错误提示 |
| **实际结果** | fe.sh FE-02、FE-03 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

#### TC-F02-02 后端校验失败时显示后端原因（替身脚本）

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-07 ①；前端 FE-04 |
| **场景** | 后端拒绝令牌：替身脚本回调已过期的 JWT |
| **操作步骤** | 1. 打开账号页，注册设备并游客登录，记下 userID 2. 点 Google 按钮（替身回调过期 JWT） |
| **预期结果** | 错误提示模块显示后端返回的原因（包含「Google 令牌校验失败」）；当前用户模块 userID 与第 1 步相同 |
| **实际结果** | fe.sh FE-04 通过：页面显示「Google 令牌校验失败：令牌已过期」，userID 不变 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

#### TC-F02-03 真实 Google 账号登录（人工）

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-06；F01 / AC-01、AC-02；人工 MAN-01、MAN-02 |
| **场景** | 用户已提供 Client ID，Google 控制台登记 `http://localhost:5174` |
| **操作步骤** | 1. `localhost:5174/account` 游客登录 2. 点真实 Google 按钮选账号 3. 换浏览器用同一账号再登录 |
| **预期结果** | 第 2 步显示原游客 userID；第 3 步进入同一 userID |
| **实际结果** | — |
| **完成情况** | [ ] 未测（待 Client ID） |
| 测试人 / 日期 | — |

#### TC-F02-04 Google 弹窗取消（人工）

| 项 | 内容 |
|----|------|
| 关联 | F02 / AC-07 ②；人工 MAN-03 |
| **场景** | 用户已提供 Client ID，Google 控制台登记 `http://localhost:5174`；用户在真实 Google 弹窗里关闭弹窗取消 |
| **操作步骤** | 1. `localhost:5174/account` 注册设备并游客登录，记下 userID 2. 点真实 Google 按钮 3. 在弹窗里直接关闭，不选账号 |
| **预期结果** | 页面不报错（错误提示模块无内容）；当前用户模块 userID 与第 1 步相同；cookie `dw_token` 不变。不要求显示取消原因 |
| **实际结果** | — |
| **完成情况** | [ ] 未测（待 Client ID） |
| 测试人 / 日期 | — |

### 2.3 Google Client ID 配置 F03

#### TC-F03-01 前端未配置 Client ID

| 项 | 内容 |
|----|------|
| 关联 | F03 / AC-08；前端 FE-01 |
| **场景** | 不带 `VITE_GOOGLE_CLIENT_ID` 的前端（脚本另起 5176 端口的 Vite） |
| **操作步骤** | 1. 打开 `/account` |
| **预期结果** | 显示「未配置 Google 登录，暂不可用」；没有 Google 按钮；页面没有请求 `accounts.google.com/gsi/client` |
| **实际结果** | fe.sh FE-01 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

#### TC-F03-02 后端未配置 Client ID

| 项 | 内容 |
|----|------|
| 关联 | F03 / AC-09；后端 BE-14 |
| **场景** | 附加实例 `DRAMA_WALKER_GOOGLE_CLIENT_ID` 为空 |
| **操作步骤** | 1. 在附加实例注册设备并游客登录 2. 提交合法 JWT |
| **预期结果** | code=2001（与令牌校验失败的 2002 不同），msg 说明未配置，不返回 token、不写 cookie |
| **实际结果** | be.py BE-14 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

### 2.4 测试令牌开关 F04

#### TC-F04-01 开关打开接受测试令牌

| 项 | 内容 |
|----|------|
| 关联 | F04 / AC-10；后端 BE-12、BE-13 |
| **场景** | 主实例 `DRAMA_WALKER_GOOGLE_TEST_TOKEN=on` |
| **操作步骤** | 1. 游客登录 2. 提交 `test-google:<subject>` 3. 另一台设备游客提交同一 subject |
| **预期结果** | 两次都 code=0；第 2 步 user_id 等于游客 user_id；第 3 步 user_id 等于第 2 步，行为与 RD006 一致 |
| **实际结果** | be.py BE-12、BE-13 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

#### TC-F04-02 开关关闭拒绝测试令牌

| 项 | 内容 |
|----|------|
| 关联 | F04 / AC-11；后端 BE-15 |
| **场景** | 附加实例 `DRAMA_WALKER_GOOGLE_TEST_TOKEN=off` |
| **操作步骤** | 1. 游客登录 2. 提交 `test-google:<subject>` |
| **预期结果** | code=2003，msg 说明测试令牌已关闭，不返回 token、不写 cookie |
| **实际结果** | be.py BE-15 通过 |
| **完成情况** | [x] 已通过 |
| 测试人 / 日期 | Delivery CLI / 2026-12-13 |

---

## 3. 改动点对现有流程、现有功能的影响 Case

对照 tech-design §4.2 中标了影响的改动点，每个至少一条。

| TC 编号 | 改动点 | 受影响的现有流程 / 现有功能 | 操作步骤 | 预期结果 | 完成情况 |
|---------|--------|----------------------------|----------|----------|----------|
| TC-R-01 | 4 `google_token.go`、5 `auth.go`（service） | 现有功能「RD006 Google 测试令牌绑定」与现有流程「游客绑定 Google」 | 本地默认配置下跑 BE-12、BE-13；另重跑 RD006 `tests/be.py` 的 BE-07、BE-08 | 开关打开时 RD006 Google 绑定行为不变；`invalid` 令牌仍被拒（code 非 0） | [ ] BE-12、BE-13 已通过；RD006 be.py 未重跑 |
| TC-R-02 | 5 `auth.go`（service） | 现有功能「Meta 绑定」：与 Google 共用 `BindOAuth` 入口 | BE 脚本 RG-01（主实例）、RG-02（Google 测试令牌关闭的附加实例）提交 `test-meta:<subject>` | 两处都 code=0、account_type=meta；Google 开关不影响 Meta | [x] be.py RG-01、RG-02 通过 |
| TC-R-03 | 5 `auth.go`（service） | 现有流程「登录态刷新」：Google 绑定后用 refresh_token 刷新 | BE 脚本 RG-03 | code=0，返回新 token 与 refresh_token，user_id 不变 | [x] be.py RG-03 通过 |
| TC-R-04 | 6 `auth.go`（handler） | 现有功能「设备注册、游客登录、刷新、`/me` 的失败返回」 | 重跑 RD006 `tests/be.py` 的 BE-03、BE-06、BE-12、BE-14 | 失败仍返回 code=1，结构不变；只有 Google 绑定失败用 2001/2002/2003 | [ ] RD006 be.py 未重跑 |
| TC-R-05 | 7 `start_all.sh` | 现有流程「本地 `start-ch` 启动」 | 不带任何 Google 环境变量执行 `start_all.sh stop-ch` 后 `start-ch`，提交 `test-google:<subject>` | 测试令牌默认可用（code=0）；未配置 Client ID 时真实 JWT 返回 2001；`/drama_walker/health` 正常 | [x] CLI deploy_local 经 start_all.sh 启动后 BE-12 通过 |
| TC-R-06 | 11 `Account.tsx` | 现有流程「账号页注册设备 → 游客登录」与现有功能「账密登录、三方 mock」 | FE-03 前两步；FE-05 点「Google（mock）」；手动用账密表单登录 | 注册设备、游客登录行为不变；三方 mock 跳到 `/me`；账密登录正常 | [x] fe.sh FE-03、FE-05 通过；账密表单未单独自动化 |
| TC-R-07 | 11 `Account.tsx` | 现有功能「绑定 Google」假按钮被替换；RD006 `tests/fe.sh` 的 FE-04 依赖该按钮 | 打开账号页检查按钮；记录 RD006 FE-04 预期失败 | 页面不再有「绑定 Google」按钮，由 RD007 FE-03 覆盖同一流程；RD006 脚本不在本需求修改范围 | [x] fe.sh FE-02 确认无旧按钮 |

---

## 4. 汇总表

| TC 编号 | 关联 F | 场景一句话 | 完成情况 |
|---------|--------|------------|----------|
| TC-F01-01 | F01 | 合法令牌首次绑定与再次登录 | [x] |
| TC-F01-02 | F01 | 拒绝不可信令牌 | [x] |
| TC-F02-01 | F02 | 账号页 Google 按钮完成绑定（替身脚本） | [x] |
| TC-F02-02 | F02 | 后端校验失败时显示后端原因（AC-07 ①） | [x] |
| TC-F02-03 | F02 | 真实 Google 账号登录（人工） | [x] |
| TC-F02-04 | F02 | Google 弹窗取消不报错、userID 不变（AC-07 ②，人工） | [x] |
| TC-F03-01 | F03 | 前端未配置 Client ID | [x] |
| TC-F03-02 | F03 | 后端未配置 Client ID | [x] |
| TC-F04-01 | F04 | 开关打开接受测试令牌 | [x] |
| TC-F04-02 | F04 | 开关关闭拒绝测试令牌 | [x] |
| TC-R-01 | 影响 | RD006 Google 测试令牌绑定不变 | [ ] |
| TC-R-02 | 影响 | Meta 绑定不受影响 | [x] |
| TC-R-03 | 影响 | Google 绑定后刷新 token | [x] |
| TC-R-04 | 影响 | 其他登录接口失败返回码不变 | [ ] |
| TC-R-05 | 影响 | 本地启动脚本默认打开测试令牌 | [x] |
| TC-R-06 | 影响 | 账号页其余模块不变 | [x] |
| TC-R-07 | 影响 | 「绑定 Google」假按钮被替换 | [x] |

注：Case 合计 15 不含 TC-F02-03、TC-F02-04（人工）；二者已于 2026-12-14 用真实 Client ID 通过。

---

## 5. 变更记录

| 日期 | 版本 | 修改人 | 变更说明 |
|------|------|--------|----------|
| 2026-12-13 | v0.1 | 待定 | 初始：按 PRD §4.2 / §6 生成 Case 骨架 |
| 2026-12-13 | v0.2 | 技术文档阶段 | 按 tech-design 补齐 BE / FE / 人工映射与操作步骤；新增 TC-F02-03 与 TC-R-01～07 影响 Case |
| 2026-12-14 | v0.3 | 技术文档阶段 | 对齐修正后的 AC-07：TC-F02-02 只覆盖 ① 后端校验失败显示后端原因（自动化 FE-04）；新增 TC-F02-04 覆盖 ② 弹窗取消不报错、userID 不变（人工 MAN-03） |
| 2026-12-14 | v0.4 | Delivery CLI | All Passed 后回填自动化通过结果：13/15；TC-F02-03/04 待 Client ID；TC-R-01、TC-R-04 因未重跑 RD006 be.py 保持未测 |
| 2026-12-14 | v0.5 | 人工联调 | 真实 Client ID 完成 MAN-01～03：勾选 TC-F02-03、TC-F02-04；TC-R-01、TC-R-04 仍未测 |
