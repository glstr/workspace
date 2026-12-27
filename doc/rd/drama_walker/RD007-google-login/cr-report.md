# 代码评审报告

固定点：futty_golang `master`（merge-base `3bdb408`），分支 `feat-google-login`，改动未提交
变更：`workflow.env` 里 11 条 `code=` 路径。修改 5 个（`git -C futty_golang diff master -- <路径>`），新建未跟踪 6 个（读全文）。工作区里与本需求无关的改动不在范围内。
规格：本目录 `requirement.md`（F01–F04、AC-01–AC-11）、`tech-design.md`（§4、§5）
规范：`doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md`（领域专页）、`doc/knowledge/main/spec-directory-structure.md`、气味基线、安全基线
辅助验证：`go build` / `go vet` / `go test ./projects/drama_walker/...` 全部通过（新包没有单测）。另用 `go test -overlay` 挂了一个只在内存里的临时测试，没有写进磁盘，直接调 `GoogleTokenVerifier.Subject` 跑了 15 个场景，结果见 Security 节。

## 代码实现的功能

- **F01 Google 令牌真实校验**。`POST /drama_walker/auth/oauth/google` 改用 `GoogleTokenVerifier.Subject`（`service/user/google_token.go`）把 `id_token` 换成 sub。JWT 必须是三段；header 的 `alg` 必须是 `RS256`；`kid` 不能为空，按 kid 从公钥缓存取 RSA 公钥；用 `rsa.VerifyPKCS1v15` 对 `header.payload` 的 SHA-256 验签。验签通过后才解析声明：`iss` 只能是 `accounts.google.com` 或 `https://accounts.google.com`，`aud` 是字符串时必须等于 Client ID，是数组时必须包含 Client ID；缺 `exp`、或 `exp` 加 30 秒仍早于当前时间都拒绝；`sub` 不能为空。校验通过后，sub 交给 RD006 的 `repo.BindOAuth("google", sub, ...)`：游客首次绑定 userID 不变，已绑定的账号直接签发会话。
- **F01 公钥获取与缓存**。`repo/user/dal/rpc/google_certs.go` 用 GET 请求拉 JWKS：超时 5 秒，非 200 视为失败，响应体最多读 1 MB，只保留 `kty=RSA`、kid 非空、n/e 能解析且 e≥3 的公钥，并解析 `Cache-Control: max-age`。`repo/user/google_keys.go` 懒加载：按 max-age 过期，缺 max-age 时缓存 1 小时；遇到未知 kid 会重新拉取；两次拉取至少间隔 1 秒，并发请求用 `fetchMu` 合并成一次拉取。拉取失败返回固定的「获取 Google 公钥失败」，未知 kid 返回「未知的 kid」。
- **F03 Client ID 配置**。后端 `service/user/google_conf.go` 在进程启动时读一次 `DRAMA_WALKER_GOOGLE_CLIENT_ID`、`DRAMA_WALKER_GOOGLE_JWKS_URL`（缺省 Google 地址）、`DRAMA_WALKER_GOOGLE_TEST_TOKEN`。Client ID 为空时，真实令牌返回 `code=2001`「未配置 Google Client ID」。前端 `src/config/google.ts` 读取 `VITE_GOOGLE_CLIENT_ID` 并 trim；未配置时账号页显示「未配置 Google 登录，暂不可用」，不加载 GIS 脚本。
- **F04 测试令牌开关**。以 `test-google:` 开头的令牌最先分流：开关打开（`on`/`1`/`true`）时按 RD006 行为把前缀后面的字符串当作 subject；开关关闭时返回 `code=2003`「测试令牌已关闭」。代码缺省关闭；`scripts/start_all.sh` 启动 drama_walker 后端前缺省导出 `on`，调用方显式设置的值优先。
- **错误码**。`handler/user/auth.go` 新增 `failCode`，原来的 `fail` 改为调用 `failCode(c, 1, msg)`。`oauthCode` 用 `errors.Is` 把三类错误映射为 2001 / 2002 / 2003，其他错误仍为 1。`code` 与 `error_code` 相同，`data` 为空对象，失败时不写 cookie。
- **F02 账号页 Google 登录按钮**。`Account.tsx` 删掉了发送 `test-google:<设备标识>` 的「绑定 Google」假按钮，在原位置新增「Google 登录」模块。配置了 Client ID 时渲染 `GoogleSignIn`（`src/components/GoogleSignIn.tsx`）：只插入一次 GIS 脚本，然后 `initialize` 并用 `renderButton` 渲染官方按钮；回调拿到的 `credential` 用 `postAuth` 发给 F01 接口，成功后写 token、显示 userID，失败时原样显示后端返回的 `msg`，userID 不变；脚本加载失败时显示「Google 登录脚本加载失败」。`vite-env.d.ts` 补了 `VITE_GOOGLE_CLIENT_ID` 和 `window.google` 的最小类型声明。

## 对现有系统的影响

- **现有「游客绑定 Google」流程**：后端不再无条件接受 `test-google:<subject>`，只有开关打开时才接受。用 `start_all.sh` 在本地启动时开关缺省打开，所以本地行为不变；不通过该脚本启动、又没有设置这个变量的进程会拒绝测试令牌（2003）。真实令牌必须配置 Client ID。
- **Google 绑定失败的返回码**：原来固定为 1，现在按原因分为 2001 / 2002 / 2003。未绑定且没有游客会话（「token 已过期」）、请求体不是 JSON（「参数无效」）仍为 1。设备注册、游客登录、刷新、`/me` 的失败码仍为 1（`fail` 行为不变）。
- **Meta 绑定**：`BindOAuth` 只在 provider 为 google 时走新的校验器，meta 仍走 `testSubject`，不受开关影响，行为与 RD006 一致。
- **`usersvc.New` 签名**：多了 `google *GoogleTokenVerifier` 参数。全仓只有 `newDefault` 调用它，没有其他调用方受影响。
- **账号页**：「绑定 Google」按钮被替换成官方按钮或未配置提示。设备注册、游客登录、账密表单、三方 mock 区块都没有改。RD006 的 `tests/fe.sh` FE-04 点「绑定 Google」会找不到按钮，技术文档 §4.5 已经说明，由 RD007 的 FE-03 覆盖同一流程。
- **外部依赖**：后端第一次校验真实令牌时，会向 JWKS 地址发起出站 HTTPS 请求（走 `http.ProxyFromEnvironment`）；前端在配置了 Client ID 时加载 `https://accounts.google.com/gsi/client`。没有新增 Go 模块，也没有新增 npm 包。
- **数据**：没有表结构变更。公钥只缓存在进程内存里，进程重启后第一个真实令牌请求会重新拉取。

## 代码CR意见

无阻塞性问题。

1. **重要**：`service/user/google_token.go:64-72`，以及 `futty_golang/scripts/start_all.sh:409`。
   依据：开关打开时，测试令牌的 subject 和真实 Google 令牌的 sub 存在同一个绑定命名空间里（`google|<subject>`）。谁知道某个真实用户的 Google sub（sub 会出现在任何经手过该用户 id_token 的地方），就能提交 `test-google:<该 sub>`，直接拿到这个用户的会话。代码缺省关闭，线上不用 `start_all.sh`，技术文档 §4.5 也把它列为已知风险，所以不算阻塞。但开关打开后，进程不会有任何提示。如果有人用 `start_all.sh` 启动一个连了真实 Google 用户的共享环境，就会在不知不觉中打开这个后门。
   改法：在 `LoadGoogleConf` 或 `newDefault` 里，`TestToken=true` 时打一条明显的启动告警日志；上线检查清单写明「`DRAMA_WALKER_GOOGLE_TEST_TOKEN` 不得设置」。如果之后要更彻底，可以给测试 subject 加独立前缀再入库（比如存成 `test:<subject>`），让它永远撞不上真实 sub。这会改变 RD006 的 subject 语义，需要先改技术文档。

2. **次要**：`repo/user/google_keys.go:53-62`。
   依据：在 1 秒限速窗口内，代码直接读 `g.keys[kid]`，不检查 `expireAt`。如果上一次拉取失败，这 1 秒内仍会用已经过期的旧公钥验签通过。影响只有 1 秒，而且旧公钥本来就是 Google 签发的，不构成可利用路径。
   改法：在窗口分支里也判断 `time.Now().After(g.expireAt)`，或者明确把「拉取失败时沿用旧公钥」定为策略（见第 3 条），二者统一。

3. **判断**：`repo/user/google_keys.go:87-94`。
   依据：缓存过期后如果 Google 暂时不可达，所有真实令牌都会返回 2002「获取 Google 公钥失败」，尽管旧公钥大概率仍然有效（Google 轮换公钥时会保留一段重叠期）。这符合技术文档 §4.4「拉取失败返回 ErrGoogleToken」，属于可用性取舍。
   改法：可以考虑拉取失败时在一个有限的宽限期内沿用旧公钥。

4. **次要**：`service/user/google_token.go:92`。
   依据：拉取公钥用的是 `context.Background()`，不跟随请求取消；`fetchMu` 持锁期间，其他请求最多等 5 秒（受客户端超时约束）。不影响正确性。
   改法：`Subject` 增加 `ctx` 参数，从 handler 透传 `c.Request.Context()`。

5. **次要**：`service/user/google_token.go` 整体（约 150 行自写 JWT 校验）。
   依据：技术文档 §3.2 方案 C 写明「需要自己写约 150 行解析与校验代码，要用测试覆盖」。本次 diff 没有 Go 单测，覆盖靠自动化测试阶段的 `tests/be.py` BE-04～BE-11。评审时用 overlay 临时测试验证了全部反例，结论正确。
   改法：可以把本报告用过的场景（篡改、换私钥、none/HS256、未知 kid、aud 字符串/数组、iss、过期边界、缺 exp、空 sub、三种错误类型）落成 `google_token_test.go`，防止以后改坏。

6. **次要**：`front_end/drama_walker/src/pages/Account.tsx:136-153`。
   依据：原来的「绑定 Google」按钮带 `disabled={busy || !deviceID}`，新的 Google 模块不受 `busy` 和 `deviceID` 控制。还没有游客登录就点 Google 时，后端返回 code=1「token 已过期」（未绑定账号），页面原样显示，符合 AC-07 ①，但用户体验不好；`busy` 期间再次回调会重复提交。
   改法：`onCredential` 开头遇到 `busy` 直接返回；或者在没有 userID 时显示「请先游客登录」。不影响验收。

7. **判断**：`front_end/drama_walker/src/pages/Account.tsx:29`（沿用的 `postAuth`）。
   依据：后端或代理返回非 JSON（比如 502 页面）时，`r.json()` 抛出 SyntaxError，页面显示的是浏览器的解析错误，不是后端原因。这是已有写法，不是本次引入的；正常的后端失败都是 JSON，AC-07 ① 满足。
   改法：可以在 `r.json()` 外面加 try，统一显示「请求失败」。

8. **判断**：`front_end/drama_walker/src/vite-env.d.ts:7-9`。
   依据：`vite/client` 已经声明了 `ImportMeta.env`，这里再声明一次属于冗余（接口合并，不报错）。
   改法：只保留 `ImportMetaEnv` 的扩展。

9. **次要**（不在 11 条路径内，提醒部署阶段）：`futty_golang/front_end/drama_walker/tsconfig.tsbuildinfo` 是未跟踪的构建产物，也没有写进 `.gitignore`。
   改法：部署阶段提交时不要带上它，或者另行加进 `.gitignore`。

## Standards

- 分包符合领域专页 `spec-code-packaging.md`：新文件都在 `projects/drama_walker/{handler,service,repo}/user/` 下；配置 `google_conf.go` 放在 `service/user/` 内，没有单开 `conf/`（表 2「`service/<领域>/` 内的配置」），只依赖标准库（表 5）；JWKS 拉取放在 `repo/user/dal/rpc/`，只做请求和对象转换（表 2）；import 方向是 handler → service → repo → dal/rpc，service 没有 import dal，handler 没有 import repo（表 5）。service 通过自己声明的小接口 `googleKeySource` 依赖公钥来源，具体实现由 `newDefault` 组装注入，与 RD006 的 `NewMemory` 写法一致。
- handler 流程符合 §2：参数校验失败直接返回，然后调 service，业务错误按类型封装返回。错误码映射放在 handler，属于「封装业务错误」。
- 前端落点符合 `spec-directory-structure.md` 的 `src/config/`、`src/components/`、`src/pages/`。
- 气味：没有发现明显的气味。`oauthCode` 是唯一一处 switch，不重复。上面的第 8 条属于冗余声明，标为判断。

## Spec

- F01：签名、aud、iss、exp 四项全部按规则实现，sub 作为绑定账号，绑定语义沿用 RD006（AC-01～AC-05 的代码路径齐全）。
- F02：官方按钮、回调调接口、成功显示 userID、失败原样显示后端 `msg`、取消时不做处理（AC-06、AC-07）。
- F03：前端未配置时显示提示且不加载脚本（AC-08）；后端未配置时返回 2001，与 2002 可以区分（AC-09）。
- F04：开关打开时接受测试令牌（AC-10），关闭时返回 2003（AC-11）；代码缺省关闭，本地脚本缺省打开，与技术文档 §4.3 一致。
- 校验顺序（测试令牌 → Client ID → JWT）与技术文档 §4.4 一致，保证「失败可辨」。
- 技术文档 §4.2 列出的 11 个改动点全部落地，`router.go`、`repo/user/auth.go`、Meta、mock 链路都没有动，与「不改动」清单一致。
- 本轴没有发现缺失或多出来的行为。

## Security

用 overlay 临时测试实测（不落盘）：

| 场景 | 结果 |
|------|------|
| 合法 RS256 令牌；aud 为数组且包含 Client ID；exp 早于当前时间 20 秒（偏差内） | 通过，返回 sub |
| exp 早于当前时间 40 秒；缺 exp | 2002 令牌已过期 |
| 用另一把私钥签名并冒用合法 kid | 2002 签名无效 |
| `alg=none` 且无签名；`alg=HS256` 并用公钥字节做 HMAC 密钥 | 2002 不支持的算法 |
| kid 不在公钥集 | 2002 未知的 kid |
| aud 不符；iss 不符；sub 为空白 | 2002，原因分别对应 |
| 未配置 Client ID 时提交真实令牌 | 2001 |
| 开关关闭时提交 `test-google:abc` / 开关打开时提交 | 2003 / 返回 `abc` |

- 算法混淆：只接受 `RS256`，none 和 HS 系列都在取公钥之前被拒绝；验签固定用 RSA PKCS#1 v1.5 + SHA-256，没有按 header 选算法的路径。
- 先验签、后读声明，未验证的 payload 不参与任何判断。
- JWKS：超时 5 秒，非 200 视为失败，响应体限制 1 MB，e 做了范围校验；未知 kid 每秒最多触发一次出站请求，并发只拉一次，伪造 kid 刷不爆对外请求。
- 错误信息：返回给客户端的都是固定中文原因。JWKS 拉取的底层错误（地址、网络细节）在 `google_keys.go:72-73` 被替换成「获取 Google 公钥失败」，kid 和令牌内容都不回显，不泄露内部细节。
- 前端只把后端 `msg` 或固定文案写进 React 文本节点，没有 `dangerouslySetInnerHTML`；`id_token` 不落 localStorage。
- 测试令牌开关的风险见 CR 意见第 1 条（重要）：它是规格允许的设计，缺省关闭，写不出线上默认配置下的利用步骤，所以不算本次 diff 的高置信安全问题。

本次 diff 无高置信安全问题。
