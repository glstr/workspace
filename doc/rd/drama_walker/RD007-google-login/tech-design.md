# RD007 接入真实谷歌登录 - 技术设计

> 对应需求：[requirement.md](./requirement.md)
> 前置：RD006 [tech-design.md](../RD006-device-auth/tech-design.md)（本需求在 RD006 的 Google 绑定接口上改造）
> 状态：`草稿`
> 覆盖功能：F01 F02 F03 F04

## 1. 技术卡片

| 字段 | 内容 |
|------|------|
| RD | RD007 |
| 技术负责人 | 待定 |
| 日期 | 2026-12-13 |
| 涉及端 | drama_walker 后端（用户领域）、drama_walker 前端账号页、本地启动脚本 |
| 涉及存储 | 无变化。账号、设备、会话继续存在进程内存；Google 公钥在内存缓存 |
| 新增外部依赖 | 后端无新增 Go 模块（只用标准库）；前端运行时加载 Google Identity Services 脚本 `https://accounts.google.com/gsi/client`，不新增 npm 包 |
| 开发分支 | `feat-google-login`（一组） |
| 预估工期 | 2 人日 |

## 2. 需求映射

| 功能 | 落点 | 说明 |
|------|------|------|
| F01 Google 令牌真实校验 | 后端 `service/user/google_token.go`、`repo/user/google_keys.go`、`repo/user/dal/rpc/google_certs.go`；接口 `POST /drama_walker/auth/oauth/google` | 校验 RS256 签名、aud、iss、exp 后取 sub；绑定语义沿用 RD006 的 `repo/user/auth.go` |
| F02 账号页 Google 登录按钮 | 前端 `src/pages/Account.tsx`、`src/components/GoogleSignIn.tsx` | 用 Google Identity Services 渲染官方按钮，回调拿到 `id_token` 后调 F01 接口 |
| F03 Google Client ID 配置 | 后端 `service/user/google_conf.go` 读环境变量 `DRAMA_WALKER_GOOGLE_CLIENT_ID`；前端 `src/config/google.ts` 读 `VITE_GOOGLE_CLIENT_ID` | 未配置时后端返回 `code=2001`，前端显示「未配置 Google 登录，暂不可用」 |
| F04 测试令牌开关 | 后端 `service/user/google_conf.go` 读 `DRAMA_WALKER_GOOGLE_TEST_TOKEN`；`scripts/start_all.sh` 本地默认打开 | 开关打开时接受 `test-google:<subject>`；关闭时返回 `code=2003` |

## 3. 整体架构

浏览器在账号页通过 Google Identity Services 拿到 `id_token`，交给 drama_walker 后端。后端用户领域按配置决定走测试令牌还是真实校验：真实校验时从可配置的 JWKS 地址取 Google 公钥（内存缓存），验签并检查声明，通过后沿用 RD006 的内存绑定逻辑签发会话。

```mermaid
flowchart TD
  subgraph Browser[浏览器 · 账号页 Account]
    GIS[Google Identity Services 官方按钮]
    ACC[Account.tsx Google 登录模块]
    CFG[config/google.ts 读 VITE_GOOGLE_CLIENT_ID]
  end
  subgraph Google[Google]
    POP[账号选择弹窗]
    JWKS[(JWKS 公钥 oauth2/v3/certs)]
  end
  subgraph BE[drama_walker 后端 :8883]
    R[application/drama_walker/router.go]
    H[handler/user/auth.go 错误码映射]
    S[service/user/auth.go BindOAuth]
    V[service/user/google_token.go 令牌校验]
    C[service/user/google_conf.go 环境变量配置]
    K[repo/user/google_keys.go 公钥缓存]
    D[repo/user/dal/rpc/google_certs.go 拉取 JWKS]
    M[repo/user/auth.go 内存绑定与会话]
  end
  CFG --> ACC
  ACC --> GIS --> POP
  POP -- id_token --> ACC
  ACC -- POST /drama_walker/auth/oauth/google --> R --> H --> S
  S --> V
  V --> C
  V --> K --> D --> JWKS
  S --> M
```

本地自动化测试时，JWKS 地址指向测试脚本自己起的模拟公钥服务（`http://127.0.0.1:18884/certs`），测试脚本用自己生成的 RSA 私钥签发 JWT，后端走的仍是同一条真实校验代码。

### 3.1 功能流程时序图

真实令牌首次绑定与再次登录（F01、F02、F03）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant FE as Account.tsx
  participant G as Google Identity Services
  participant H as handler/user
  participant S as service/user
  participant K as repo 公钥缓存
  participant J as JWKS 地址
  participant R as repo/user 内存
  FE->>FE: 读 VITE_GOOGLE_CLIENT_ID
  alt 未配置
    FE-->>U: 显示「未配置 Google 登录，暂不可用」
  else 已配置
    FE->>G: 加载 gsi/client，initialize(client_id) 并 renderButton
    U->>G: 点击按钮并在弹窗选择账号
    G-->>FE: callback(credential = id_token)
    FE->>H: POST /drama_walker/auth/oauth/google {id_token, device_id} + cookie dw_token
    H->>S: BindOAuth("google", id_token, device_id, 游客 token)
    S->>S: 后端 Client ID 为空则返回 ErrGoogleNotConfigured
    S->>K: 按 header.kid 取公钥
    alt 缓存没有该 kid 或已过期
      K->>J: GET JWKS（间隔至少 1 秒）
      J-->>K: keys + Cache-Control max-age
    end
    K-->>S: RSA 公钥
    S->>S: 验 RS256 签名，检查 iss、aud、exp，取 sub
    S->>R: BindOAuth("google", sub, device_id, 游客 token)
    alt sub 未绑定
      R-->>S: 游客升级为 google，userID 不变，签发新会话
    else sub 已绑定
      R-->>S: 签发已绑定 userID 的会话
    end
    S-->>H: Session
    H-->>FE: code=0 + Set-Cookie dw_token
    FE-->>U: 当前用户模块显示 userID
  end
```

测试令牌与失败分支（F04、F03）：

```mermaid
sequenceDiagram
  participant T as 调用方
  participant H as handler/user
  participant S as service/user GoogleTokenVerifier
  T->>H: POST /drama_walker/auth/oauth/google {id_token}
  H->>S: Subject(id_token)
  alt id_token 以 test-google: 开头
    alt 测试令牌开关关闭
      S-->>H: ErrTestTokenDisabled
      H-->>T: code=2003 测试令牌已关闭
    else 开关打开
      S-->>H: subject = 前缀后的字符串，按 RD006 绑定
      H-->>T: code=0
    end
  else 真实 id_token
    alt 后端未配置 Client ID
      S-->>H: ErrGoogleNotConfigured
      H-->>T: code=2001 未配置 Google Client ID
    else 签名、kid、alg、iss、aud、exp 任一不通过
      S-->>H: ErrGoogleToken（带原因）
      H-->>T: code=2002 Google 令牌校验失败：原因
    end
  end
```

### 3.2 方案对比与选择

后端校验方式：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 引入 `google.golang.org/api/idtoken`，调用 `idtoken.Validate` | Google 官方库，代码最少 | 公钥地址写死在库里，本地无法换成模拟公钥服务，签名错、iss 错、过期等反向用例只能靠真实 Google 令牌，自动化测试跑不了；引入 `google.golang.org/api` 大依赖 |
| 方案 B | 引入 `github.com/golang-jwt/jwt/v5` 与 JWKS 客户端库 | JWT 解析成熟，JWKS 地址可配置 | 新增两个第三方模块；只用到 RS256 一种算法，库的大部分能力用不上；还要防止库默认接受其他算法 |
| 方案 C | 标准库实现：`encoding/base64` 解 JWT，`crypto/rsa` 的 `VerifyPKCS1v15` 验 RS256，`net/http` 拉 JWKS；JWKS 地址可配置 | 不新增依赖；只接受 RS256，算法混淆攻击面最小；JWKS 地址可配置，本地用模拟公钥服务就能覆盖全部反向用例 | 需要自己写约 150 行解析与校验代码，要用测试覆盖 |

对比优劣：方案 A 无法满足「真实校验路径能在本地被自动化测试覆盖」；方案 B 与方案 C 都能测，方案 C 不加依赖、校验面更小。**选择方案 C。**

自动化测试如何不依赖真实 Google 账号：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 测试方案 A | 测试脚本自己生成 RSA 密钥、起本地模拟 JWKS 服务并签发 JWT；后端 JWKS 地址配置为该服务 | 后端走生产同一条校验代码；签名错、aud、iss、过期、alg、kid 都能构造 | 测试脚本要实现 RSA 签名（Python 标准库约 60 行） |
| 测试方案 B | 后端加「跳过验签」的调试开关 | 实现简单 | 生产代码多一条绕过路径，测的不是真实校验；有误开风险 |
| 测试方案 C | 用真实 Google 账号拿令牌 | 最真实 | 需要 Client ID 和人工登录，无法无头自动化；过期、篡改等场景难构造 |

**选择测试方案 A。** 真实 Google 账号只在拿到 Client ID 后做人工验证（见 §7.3）。

## 4. 详细设计

### 4.1 分组

F01～F04 在一条依赖链上，合成一组，不拆分：

- F03 的后端配置（Client ID、JWKS 地址）是 F01 校验的输入；F04 的开关也在 F03 的配置结构里，并在 F01 的校验入口分流。
- F02 依赖 F01 的接口行为（成功返回、2001/2002/2003 错误码），也依赖 F03 的前端 Client ID。前端依赖后端接口行为，所以同组。

只有一组，组名 `google-login`，开发分支 `feat-google-login`（futty_golang 与 workspace 两个仓库同名）。

依赖关系：F03 → F04 → F01 → F02。实现顺序按下表「顺序」列：先后端配置，再公钥获取，再校验与接入，再错误码，再本地启动脚本，最后前端。

### 4.2 全部改动点

路径相对仓库根（`back_end`、`front_end`、`scripts` 是指向 `futty_golang/` 的软链）。

| 顺序 | 功能点 | 改动点（文件） | 变更 | 内容 | 影响面 | 现有流程 | 现有功能 |
|------|--------|----------------|------|------|--------|----------|----------|
| 1 | F03 F04 | `back_end/projects/drama_walker/service/user/google_conf.go` | 新建 | `GoogleConf{ClientID, JWKSURL, TestToken}` 与 `LoadGoogleConf()`，进程启动时从环境变量读一次（见 §4.3） | 只被 Google 校验使用 | 无 | 无 |
| 2 | F01 | `back_end/projects/drama_walker/repo/user/dal/rpc/google_certs.go` | 新建 | 包 `userrpc`：`FetchGoogleCerts(ctx, url)`，GET JWKS，解析 `kty=RSA` 的 `kid/n/e` 为 `map[kid]*rsa.PublicKey`，解析 `Cache-Control: max-age`；HTTP 超时 5 秒 | 新增一次对外 HTTP 请求（Google 或本地模拟服务） | 无 | 无 |
| 3 | F01 | `back_end/projects/drama_walker/repo/user/google_keys.go` | 新建 | `GoogleKeys`：按 kid 返回公钥；缓存按 max-age 过期（缺省 1 小时）；未知 kid 触发重新拉取，两次拉取间隔至少 1 秒，并发只拉一次 | 公钥在内存缓存，进程重启后首个请求重新拉取 | 无 | 无 |
| 4 | F01 F04 F03 | `back_end/projects/drama_walker/service/user/google_token.go` | 新建 | `GoogleTokenVerifier.Subject(idToken)`：测试令牌分流（F04）→ Client ID 为空返回 `ErrGoogleNotConfigured`（F03）→ JWT 三段解析 → 只接受 `alg=RS256` → 按 kid 取公钥验签 → `iss` 属于 `accounts.google.com` / `https://accounts.google.com` → `aud` 等于 Client ID（字符串或数组）→ `exp` 未过（允许 30 秒时钟偏差）→ `sub` 非空。定义 `ErrGoogleNotConfigured`、`ErrGoogleToken`、`ErrTestTokenDisabled` | Google 绑定从「只认前缀」变为真实校验 | 影响现有「游客绑定 Google」流程：真实令牌才能绑定；测试令牌受开关控制 | 影响现有 RD006 Google 绑定（`test-google:` 前缀只在开关打开时可用） |
| 5 | F01 | `back_end/projects/drama_walker/service/user/auth.go` | 修改 | `AuthService` 增加 `google *GoogleTokenVerifier`；`BindOAuth` 在 provider 为 google 时调 `google.Subject`，meta 仍调 `testSubject`；`Default()` 组装 `LoadGoogleConf()`、`userrepo.NewGoogleKeys(conf.JWKSURL)` | 绑定语义（userID 不变、已绑定直接签发）不变，仍调 `repo/user/auth.go` 的 `BindOAuth` | 影响现有「游客绑定 Google / Meta」流程的入口函数；Meta 行为不变 | 影响现有 Google 绑定；Meta 绑定行为不变，需要回归 |
| 6 | F01 F03 F04 | `back_end/projects/drama_walker/handler/user/auth.go` | 修改 | 新增 `failCode(c, code, msg)`，`fail` 改为调用 `failCode(c, 1, msg)`；`oauth()` 用 `errors.Is` 把三类错误映射为 `2001` / `2002` / `2003`，其他错误仍为 `1` | 只改 Google 绑定失败时的 `code` / `error_code` 值 | 无 | 影响现有 Google 绑定失败返回码（原来固定 1）；设备注册、游客登录、刷新、`/me` 失败仍为 1 |
| 7 | F04 | `scripts/start_all.sh` | 修改 | `start_drama_walker_backend` 在启动前 `export DRAMA_WALKER_GOOGLE_TEST_TOKEN="${DRAMA_WALKER_GOOGLE_TEST_TOKEN:-on}"`；其他 Google 变量随调用方环境透传（脚本本来就把整个环境交给子进程） | 本地用该脚本启动时测试令牌默认打开；线上不用此脚本，未设置即关闭 | 影响现有本地启动流程 `start-ch` / `start` / `restart` 的环境变量 | 无 |
| 8 | F03 | `front_end/drama_walker/src/config/google.ts` | 新建 | `GOOGLE_CLIENT_ID`（读 `import.meta.env.VITE_GOOGLE_CLIENT_ID` 并 trim）；`loadGoogleIdentity()` 只插入一次 `<script src="https://accounts.google.com/gsi/client" async>`，返回 `window.google.accounts.id`；加载失败 reject | 只在配置了 Client ID 时加载外部脚本 | 无 | 无 |
| 9 | F03 | `front_end/drama_walker/src/vite-env.d.ts` | 修改 | 声明 `ImportMetaEnv.VITE_GOOGLE_CLIENT_ID` 与 `Window.google` 的最小类型 | 仅类型 | 无 | 无 |
| 10 | F02 | `front_end/drama_walker/src/components/GoogleSignIn.tsx` | 新建 | 组件：props `clientId`、`onCredential(idToken)`、`onError(msg)`；挂载后 `initialize({client_id, callback})` 并 `renderButton(容器, {type:'standard', theme:'outline', text:'signin_with', locale:'zh_CN'})`；脚本加载失败调 `onError('Google 登录脚本加载失败')` | 新组件，只被账号页使用 | 无 | 无 |
| 11 | F02 F03 | `front_end/drama_walker/src/pages/Account.tsx` | 修改 | 删除「绑定 Google」假按钮（它发 `test-google:<设备标识>`）；在原位置放「Google 登录」模块：配置了 Client ID 渲染 `GoogleSignIn`，回调里 `postAuth('/drama_walker/auth/oauth/google', {id_token, device_id})`，成功显示 userID，失败 `setErr(后端返回的 msg)` 且 userID 不变（AC-07 ①）；未配置显示「未配置 Google 登录，暂不可用」 | 账号页 Google 模块改造；其余模块不动 | 影响现有账号页流程「注册设备 → 游客登录 → 绑定 Google」的最后一步 | 影响现有「绑定 Google」按钮（被替换）；RD006 `tests/fe.sh` 的 FE-04 点「绑定 Google」将找不到按钮。设备注册、游客登录、账密表单、三方 mock 不变 |

不改动：`back_end/application/drama_walker/router.go`（路由已在 RD006 注册，路径不变）、`back_end/projects/drama_walker/repo/user/auth.go`（绑定与会话逻辑不变，只被复用）、`/drama_walker/auth/oauth/mock` 链路与账号页「三方 mock」区块、Meta 校验、`front_end/drama_walker/src/config/api.ts`。

落点依据：后端按 `doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md` §1（新文件落 `projects/drama_walker/{handler,service,repo}/user/`；领域配置放 `service/<领域>/` 内，见表 2）、表 2 `repo/dal/rpc/`（请求外部服务并转换对象）、§5 层间依赖（handler 只依赖 service，service 不 import dal）。前端按 `doc/knowledge/domain/front_end/base/spec-directory.md` §2 的 `src/components/`、`src/pages/`、`src/config/`（环境变量映射）。

### 4.3 配置项

| 端 | 名称 | 缺省 | 说明 |
|----|------|------|------|
| 后端 | `DRAMA_WALKER_GOOGLE_CLIENT_ID` | 空 | Google OAuth Client ID。空表示未配置，Google 真实令牌返回 2001 |
| 后端 | `DRAMA_WALKER_GOOGLE_JWKS_URL` | `https://www.googleapis.com/oauth2/v3/certs` | Google 公钥地址。本地自动化测试设为 `http://127.0.0.1:18884/certs` |
| 后端 | `DRAMA_WALKER_GOOGLE_TEST_TOKEN` | 代码缺省关闭；`scripts/start_all.sh` 缺省 `on` | `on`/`1`/`true` 打开，其他值或未设置关闭 |
| 前端 | `VITE_GOOGLE_CLIENT_ID` | 空 | Vite 构建期与 dev server 启动时注入。必须与后端 Client ID 相同，否则 aud 校验失败 |

后端与现有 `DRAMA_WALKER_LISTEN_ADDR` 一样用环境变量，进程启动时读一次，改配置需重启。Client ID 不是密钥，但仍只放部署环境，不写进仓库。

### 4.4 关键技术细节

- **算法白名单**：header 的 `alg` 必须是 `RS256`，`none`、`HS256` 等一律返回 2002，避免算法混淆。`kid` 必须在公钥集中。
- **校验顺序**：先分流测试令牌（以 `test-google:` 开头），再判 Client ID 是否配置，再做 JWT 校验。因此开关关闭时测试令牌一定得到 2003；Client ID 为空时真实令牌一定得到 2001，与 2002 可区分（需求规则「失败可辨」）。开关打开且未配置 Client ID 时测试令牌仍可用，便于本地没有 Client ID 时走通流程。
- **iss**：只接受 `accounts.google.com` 与 `https://accounts.google.com`。模拟 JWKS 签发的测试令牌也用这两个值，所以 iss 不需要配置项。
- **aud**：Google 令牌的 aud 是字符串；按 JWT 规范同时兼容数组（包含 Client ID 即通过）。
- **exp**：`exp + 30 秒 < 当前时间` 即拒绝；缺 exp 也拒绝。
- **公钥缓存**：懒加载，进程启动不连 Google，所以本地启动时模拟服务不必已在运行。按 `Cache-Control: max-age` 过期；未知 kid 立即重新拉取，限速 1 秒一次，防止伪造 kid 刷爆对外请求。拉取失败返回 `ErrGoogleToken`（原因「获取 Google 公钥失败」）。
- **出站代理**：Go `http.ProxyFromEnvironment` 对 `127.0.0.1` 不走代理，本地模拟 JWKS 不受 `http_proxy` 影响；访问真实 Google 时按部署环境的代理设置。
- **绑定语义**：校验通过后的 `sub` 原样交给 `repo/user/auth.go` 的 `BindOAuth("google", sub, ...)`，RD006 的「首次绑定 userID 不变、已绑定直接签发、无游客会话且未绑定返回 token 已过期」全部保留。
- **前端脚本加载**：只在配置了 Client ID 时插入 GIS 脚本；同页多次挂载只加载一次。GIS 回调的 `credential` 就是 `id_token`。
- **失败与取消（AC-07）**：① 绑定接口返回非 0 时，错误提示模块原样显示后端返回的 `msg`（如「Google 令牌校验失败：令牌已过期」「未配置 Google Client ID」「测试令牌已关闭」），前端不改写、不自拟原因，也不更新当前 userID 与 cookie；② 用户关闭 Google 弹窗时 GIS 官方按钮不回调页面，页面不做任何处理：不报错、userID 不变。

### 4.5 风险

| 风险 | 影响 | 处理 |
|------|------|------|
| 自写 JWT 校验有漏洞 | 伪造令牌通过 | 只接受 RS256；BE 用例覆盖签名篡改、换私钥冒用 kid、alg=none、未知 kid、aud、iss、过期 |
| 线上误开测试令牌 | 可冒充任意 Google 账号 | 代码缺省关闭；只有本地脚本 `start_all.sh` 缺省打开；上线检查清单写明 |
| 前后端 Client ID 不一致 | 真实登录全部 2002（aud 不匹配） | 部署说明写明两处必须相同；2002 的 msg 带「aud 不匹配」原因 |
| GIS 官方按钮在弹窗被用户关闭时不回调页面 | 页面感知不到取消 | 已按需求 AC-07 ② 处理：取消时页面不报错、userID 不变，不显示原因；后端校验失败按 AC-07 ① 显示后端返回的原因（见 §4.4「失败与取消」） |
| Google 控制台未登记前端来源 | 弹窗报 origin 不允许 | 拿到 Client ID 后在「已获授权的 JavaScript 来源」登记 `http://localhost:5174`（Google 不接受裸 IP，人工验证用 localhost 打开） |
| 网络无法访问 Google | 公钥拉取失败或脚本加载失败 | 后端返回 2002「获取 Google 公钥失败」；前端显示「Google 登录脚本加载失败」 |
| RD006 前端脚本 FE-04 失效 | 重跑 RD006 前端测试会失败 | RD006 已合入；由 RD007 前端用例 FE-03 覆盖同一流程，RD006 脚本不在本需求改动范围 |

## 5. 接口设计

统一外层沿用 RD006：`code`、`msg`、`error_code`、`error_msg`、`data`，成功时 `data` 字段同时平铺到顶层。

### 5.1 Google 绑定与登录 F01 F03 F04

变更：修改

请求 `POST /drama_walker/auth/oauth/google`

路径、请求字段、成功返回结构与 RD006 相同。修改点是 `id_token` 的校验方式和失败返回码。游客会话从 cookie `dw_token`、`Authorization: Bearer` 或 body `token` 取（RD006 现状）。

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| id_token | 是 | Google Identity Services 回调的 `credential`（RS256 JWT）；测试令牌开关打开时也可为 `test-google:<subject>` |
| device_id | 否 | 当前业务设备 ID |
| token | 否 | 游客 access token，cookie 缺失时使用 |

请求示例：

```json
{"id_token":"eyJhbGciOiJSUzI1NiIsImtpZCI6Imsx...","device_id":"dev_1"}
```

返回参数（成功）：`user_id`、`device_id`、`account_type`（`google`）、`token`、`refresh_token`、`expire_at`，并 `Set-Cookie: dw_token=<token>`。

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"user_id":"1001","device_id":"dev_1","account_type":"google","token":"atk2","refresh_token":"rtk2","expire_at":1734048000},"user_id":"1001","device_id":"dev_1","account_type":"google","token":"atk2","refresh_token":"rtk2","expire_at":1734048000}
```

失败返回码（`code` 与 `error_code` 相同，`data` 为空对象，不写 cookie）：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 2001 | 未配置 Google Client ID | `未配置 Google Client ID` | 后端 Client ID 为空，且令牌不是测试令牌 |
| 2002 | Google 令牌校验失败 | `Google 令牌校验失败：签名无效` / `aud 不匹配` / `iss 不是 Google` / `令牌已过期` / `不支持的算法` / `未知的 kid` / `格式错误` / `获取 Google 公钥失败` | 真实令牌任一项校验不通过 |
| 2003 | 测试令牌已关闭 | `测试令牌已关闭` | 开关关闭时提交 `test-google:` 前缀 |
| 1 | 其他（沿用 RD006） | `token 已过期`、`参数无效` | 未绑定且无游客会话、请求体不是 JSON |

失败返回示例：

```json
{"code":2002,"msg":"Google 令牌校验失败：aud 不匹配","error_code":2002,"error_msg":"Google 令牌校验失败：aud 不匹配","data":{}}
```

Meta 绑定接口不在本需求修改范围，行为与返回保持 RD006 现状。

## 6. 数据模型

无表结构变更，存储继续用内存（需求范围外不做 MySQL）。

Google 绑定沿用 `repo/user/auth.go` 的内存表 `oauth`，键为 `provider|subject`，等价于 RD006 SQL `sql/drama_walker_device_auth.sql` 中 `dw_oauth_bind` 的唯一索引 `uk_provider_subject(provider, subject)`。本需求只是把 `subject` 从「测试前缀后的字符串」换成「Google 令牌的 sub」。等价查询语句：

```sql
SELECT user_id FROM dw_oauth_bind WHERE provider = 'google' AND subject = ?;
```

新增的公钥缓存只在内存：`map[kid]*rsa.PublicKey`，索引为 `kid`，外加 `expireAt`、`lastFetch` 两个时间戳；不落盘。

## 7. 测试方案

### 7.1 前端测试

浏览器自动化在自动化测试阶段落盘为 `tests/fe.sh`（沿用 RD006 的无头 Chrome + DevTools 协议写法）。Google 弹窗无法在无头浏览器里完成真实登录，所以用 DevTools 协议的 `Fetch` 拦截 `https://accounts.google.com/gsi/client`，返回一个替身脚本：它实现 `google.accounts.id.initialize` 与 `renderButton`，渲染一个「使用 Google 账号登录」按钮，点击后把替身拿到的 JWT 交给页面注册的 callback。页面自己的加载、初始化、回调、调后端、显示 userID 全部是真实代码。替身用的 JWT 由脚本里的 Node 生成 RSA 密钥签发，并在 `127.0.0.1:18884/certs` 起模拟 JWKS（与后端配置一致）。

关键浏览器操作流程：

| 编号 | 功能 | 前端地址 | 操作 | 断言 |
|------|------|----------|------|------|
| FE-01 | F03 | 脚本另起一个不带 `VITE_GOOGLE_CLIENT_ID` 的 Vite dev server（端口 5176） | 打开 `/account` | 页面出现「未配置 Google 登录，暂不可用」；页面没有请求 `accounts.google.com/gsi/client`；没有 Google 按钮 |
| FE-02 | F02 F03 | `http://127.0.0.1:5174`（带 Client ID） | 打开 `/account` | 替身脚本被加载；`initialize` 收到的 `client_id` 等于配置值；Google 登录模块里出现「使用 Google 账号登录」按钮；没有「绑定 Google」旧按钮 |
| FE-03 | F02 F01 | 同上 | 填设备信息并点「注册设备」→ 点「游客登录」记下 userID → 点 Google 按钮（替身回调合法 JWT） | 当前用户模块显示的 userID 与游客登录时相同；cookie `dw_token` 更新为新值；没有错误提示 |
| FE-04 | F02 AC-07 ① | 同上 | 新设备注册并游客登录 → 替身回调已过期的 JWT 后点 Google 按钮 | 错误提示显示后端返回的原因（包含「Google 令牌校验失败」）；userID 不变 |
| FE-05 | 回归 | 同上 | 点「三方 mock」区块的「Google（mock）」 | 跳转到 `/me`，旧 oauth mock 链路可用 |

留给拿到 Client ID 后人工验证（`localhost:5174` 打开，Google 控制台登记该来源）：

| 编号 | 功能 | 操作 | 预期 |
|------|------|------|------|
| MAN-01 | F02 AC-06 | 游客登录后点真实 Google 按钮，在弹窗选账号 | 当前用户模块显示原游客 userID |
| MAN-02 | F01 AC-01 AC-02 | 用同一 Google 账号在另一个浏览器再次登录 | 进入 MAN-01 的同一 userID |
| MAN-03 | F02 AC-07 ② | 游客登录后点真实 Google 按钮，在弹窗里直接关闭 | 页面不报错（错误提示模块无内容）；当前用户模块 userID 不变；cookie `dw_token` 不变 |

### 7.2 后端测试

HTTP 接口测试脚本：`tests/be.py`（即 `doc/rd/drama_walker/RD007-google-login/tests/be.py`，Python 3 标准库，脚本开头有使用说明）。脚本自己生成 RSA 密钥、在 `127.0.0.1:18884` 起模拟 JWKS 并签发 JWT；对主实例 `--base-url`（缺省 `http://127.0.0.1:8883`）断言真实校验与测试令牌；再用同一个 `futty_golang/bin/snow drama_walker` 二进制在 `127.0.0.1:18885` 起一个附加实例（Client ID 为空、测试令牌开关关闭）断言 2001 与 2003，结束时停掉附加实例。每条用例用新的设备指纹和 sub，可重复运行。

标准输出是测试报告：开头总结（用例总数、通过数、未通过数，以及每条用例的名称、接口和是否通过），后面逐条明细（名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。任一未通过退出码为 1，全部通过为 0，参数错误为 2。

| 用例 | 接口 | 变更 | 方向 | 场景 | 断言 |
|------|------|------|------|------|------|
| BE-01 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | 游客用合法 JWT（iss=https://accounts.google.com）首次绑定 | code=0；account_type=google；user_id 等于游客 user_id；token、refresh_token 非空；响应 Set-Cookie dw_token；用返回 token 访问当前用户接口得到同一 user_id 且 account_type=google |
| BE-02 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | 另一台设备的游客会话下提交同一 sub 的新 JWT | code=0；user_id 等于 BE-01 的 user_id，不等于第二台设备的游客 user_id |
| BE-03 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | iss=accounts.google.com（不带 https）的合法 JWT | code=0；account_type=google；user_id 等于该游客 user_id |
| BE-04 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | 签名后篡改 payload 的 sub | code=2002；data 无 token；响应无 Set-Cookie dw_token；游客访问当前用户接口 account_type 仍为 guest |
| BE-05 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | 另一把私钥签名并冒用合法 kid | code=2002；data 无 token |
| BE-06 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | aud 为其他 Client ID | code=2002；data 无 token |
| BE-07 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | iss 为 https://evil.example.com | code=2002；data 无 token |
| BE-08 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | exp 为一小时前 | code=2002；data 无 token |
| BE-09 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | header alg=none 且无签名 | code=2002；data 无 token |
| BE-10 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | kid 不在公钥集 | code=2002；data 无 token |
| BE-11 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | id_token 为非 JWT 字符串 invalid | code=2002；data 无 token |
| BE-12 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | 开关打开，游客提交 test-google:subject 首次绑定 | code=0；account_type=google；user_id 等于游客 user_id |
| BE-13 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | 开关打开，另一台设备的游客提交同一测试 subject | code=0；user_id 等于 BE-12 的 user_id |
| BE-14 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | 附加实例未配置 Client ID，游客提交合法 JWT | code=2001；msg 非空；data 无 token |
| BE-15 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | 附加实例测试令牌开关关闭，游客提交 test-google:subject | code=2003；msg 非空；data 无 token |

回归检查（同一脚本执行、同一报告输出，覆盖改动点 5 对现有功能的影响，不属于本需求接口）：

| 编号 | 接口 | 场景 | 断言 |
|------|------|------|------|
| RG-01 | POST /drama_walker/auth/oauth/meta | 主实例游客提交 test-meta:subject | code=0；account_type=meta；user_id 等于游客 user_id |
| RG-02 | POST /drama_walker/auth/oauth/meta | 附加实例（Google 测试令牌开关关闭）游客提交 test-meta:subject | code=0；开关只管 Google |
| RG-03 | POST /drama_walker/auth/refresh | 用 Google 首次绑定（第一条正向用例）返回的 refresh_token 刷新 | code=0；返回新 token 与 refresh_token；user_id 等于该绑定的 user_id |

### 7.3 测试时后端配置与启动

自动化测试阶段的 `workflow.env` 建议（Client ID 用本地假值，前后端相同）：

```
deploy_local=bash futty_golang/scripts/start_all.sh stop-ch; DRAMA_WALKER_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com DRAMA_WALKER_GOOGLE_JWKS_URL=http://127.0.0.1:18884/certs DRAMA_WALKER_GOOGLE_TEST_TOKEN=on VITE_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com bash futty_golang/scripts/start_all.sh start-ch --rebuild && VITE_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com npm --prefix futty_golang/front_end/drama_walker run build
test_be=python3 doc/rd/drama_walker/RD007-google-login/tests/be.py --base-url http://127.0.0.1:8883
```

- 生效链路：CLI 用 shell 执行 `deploy_local=`，行首的环境变量传给 `start_all.sh`；脚本的 `daemonize_snow_cmd` 用 `os.environ.copy()` 把环境原样交给 `bin/snow drama_walker`；`npm run dev` 也继承环境，Vite 把 `VITE_` 开头的进程环境变量注入 `import.meta.env`。必须先 `stop-ch` 再启动，否则端口已占用时脚本复用旧进程，新配置不生效。
- 主实例启动时不连 JWKS（懒加载），所以 `be.py` 启动模拟服务前后端就能先起来。
- `be.py` 的 `--client-id` 缺省 `rd007-local.apps.googleusercontent.com`，必须与后端 `DRAMA_WALKER_GOOGLE_CLIENT_ID` 一致；`--jwks-port` 缺省 18884，必须与 `DRAMA_WALKER_GOOGLE_JWKS_URL` 的端口一致。
- 附加实例需要 `futty_golang/bin/snow` 已构建（`start-ch --rebuild` 会构建），可用 `--snow-bin` 或环境变量 `SNOW_BIN` 改路径；端口 18885 可用 `--variant-port` 改。

## 8. 部署与上线

- 线上设置 `DRAMA_WALKER_GOOGLE_CLIENT_ID` 与前端构建变量 `VITE_GOOGLE_CLIENT_ID`（同一值）；不设置 `DRAMA_WALKER_GOOGLE_JWKS_URL`（用 Google 缺省地址）；不设置或显式关闭 `DRAMA_WALKER_GOOGLE_TEST_TOKEN`。
- Google 控制台登记前端域名为「已获授权的 JavaScript 来源」。
- 部署段只把 `feat-google-login` 推到远端并合入默认分支，不做公网发布。

## 9. 任务拆解

任务编号与 [progress.md](./progress.md) 一一对应，共 26 条。「改动点 N」指 §4.2 表的「顺序」列；用例编号见 §7。代码任务按改动点顺序在 `feat-google-login` 一组内实现；用例任务在自动化测试阶段落 `tests/be.py`、`tests/fe.sh` 并按 §7.3 部署后验证；标「待 Client ID」的任务等用户提供真实 Google OAuth Client ID 后人工验证，不阻塞其余任务。

| 任务编号 | 功能编号 | 任务 | 交付物（文件或用例编号） | 依赖/顺序 |
|----------|----------|------|--------------------------|-----------|
| A1 | F01 | 拉取 JWKS，解析 RSA 公钥与 `Cache-Control: max-age`，超时 5 秒 | `back_end/projects/drama_walker/repo/user/dal/rpc/google_certs.go` | 改动点 2；无前置 |
| A2 | F01 | 按 kid 返回公钥，按 max-age 过期，未知 kid 重拉且间隔至少 1 秒、并发只拉一次 | `back_end/projects/drama_walker/repo/user/google_keys.go` | 改动点 3；依赖 A1 |
| A3 | F01 | 校验链：只接受 RS256、kid 在公钥集、验签、iss、aud、exp（30 秒偏差）、sub 非空，定义三类错误 | `back_end/projects/drama_walker/service/user/google_token.go` | 改动点 4；依赖 C1、A2 |
| A4 | F01 | `BindOAuth` 对 google 走真实校验、meta 不变，`Default()` 组装配置与公钥缓存 | `back_end/projects/drama_walker/service/user/auth.go`；RG-01、RG-03 | 改动点 5；依赖 A3、D1 |
| A5 | F01 F03 F04 | 新增 `failCode`，三类错误映射为 2001 / 2002 / 2003，其他失败仍为 1 | `back_end/projects/drama_walker/handler/user/auth.go` | 改动点 6；依赖 A3 |
| A6 | F01 | 合法 `id_token` 首次绑定：user_id 不变、account_type 为 google、写入 cookie（AC-01） | `tests/be.py` 的 BE-01、BE-03 | 自动化测试阶段；依赖 A1～A5、D2 |
| A7 | F01 | 同一 Google 账号的新 `id_token` 再次登录进入同一 user_id（AC-02） | `tests/be.py` 的 BE-02 | 自动化测试阶段；依赖 A6 |
| A8 | F01 | 拒绝签名无效的令牌（篡改、换私钥冒用 kid、alg=none、未知 kid、非 JWT），返回 2002 且不签发会话（AC-03） | `tests/be.py` 的 BE-04、BE-05、BE-09、BE-10、BE-11 | 自动化测试阶段；依赖 A1～A5 |
| A9 | F01 | 拒绝 aud 不符的令牌并返回 2002（AC-04） | `tests/be.py` 的 BE-06 | 自动化测试阶段；依赖 A3、A5 |
| A10 | F01 | 拒绝 iss 不符、已过期的令牌并返回 2002（AC-05） | `tests/be.py` 的 BE-07、BE-08 | 自动化测试阶段；依赖 A3、A5 |
| A11 | F01 | 【待 Client ID】真实 Google 账号在另一个浏览器再次登录进入同一 userID（AC-01、AC-02） | MAN-02（人工验证） | 待 Client ID；依赖 B6 |
| B1 | F02 | GIS `initialize` + `renderButton` 渲染官方按钮，脚本加载失败回调「Google 登录脚本加载失败」 | `front_end/drama_walker/src/components/GoogleSignIn.tsx` | 改动点 10；依赖 C2 |
| B2 | F02 F03 | 删除「绑定 Google」假按钮，原位放「Google 登录」模块，回调里调用绑定接口 | `front_end/drama_walker/src/pages/Account.tsx` | 改动点 11；依赖 B1、A5 |
| B3 | F02 | 已配置 Client ID 时显示 Google 按钮，回调合法令牌后 userID 与游客相同（AC-06） | `tests/fe.sh` 的 FE-02、FE-03 | 自动化测试阶段；依赖 B2、A4 |
| B4 | F02 | 后端校验失败时原样显示后端返回的原因，userID 与 cookie 不变（AC-07 ①） | `tests/fe.sh` 的 FE-04 | 自动化测试阶段；依赖 B2、A5 |
| B5 | F02 | 三方 mock 区块的「Google（mock）」仍可跳转 `/me`（回归） | `tests/fe.sh` 的 FE-05 | 自动化测试阶段；依赖 B2 |
| B6 | F02 | 【待 Client ID】游客登录后点真实 Google 按钮选账号，显示原游客 userID（AC-06） | MAN-01（人工验证） | 待 Client ID；依赖 B2、部署 |
| B7 | F02 | 【待 Client ID】在 Google 弹窗里直接关闭取消时页面不报错、userID 与 cookie 不变（AC-07 ②） | MAN-03（人工验证） | 待 Client ID；依赖 B2、部署 |
| C1 | F03 | 启动时读 `DRAMA_WALKER_GOOGLE_CLIENT_ID`、`DRAMA_WALKER_GOOGLE_JWKS_URL`（缺省 Google 地址） | `back_end/projects/drama_walker/service/user/google_conf.go` | 改动点 1；无前置，最先做 |
| C2 | F03 | 读 `VITE_GOOGLE_CLIENT_ID` 并只加载一次 GIS 脚本，补类型声明 | `front_end/drama_walker/src/config/google.ts`、`front_end/drama_walker/src/vite-env.d.ts` | 改动点 8、9；无前置 |
| C3 | F03 | 前端未配置 Client ID 时不显示真实按钮、不请求 GIS 脚本，显示「未配置 Google 登录，暂不可用」（AC-08） | `tests/fe.sh` 的 FE-01 | 自动化测试阶段；依赖 C2、B2 |
| C4 | F03 | 后端未配置 Client ID 时真实令牌返回 2001，与 2002 可区分（AC-09） | `tests/be.py` 的 BE-14 | 自动化测试阶段；依赖 A3、A5 |
| D1 | F04 | 读 `DRAMA_WALKER_GOOGLE_TEST_TOKEN`（代码缺省关闭），校验入口先分流 `test-google:` 前缀 | `back_end/projects/drama_walker/service/user/google_conf.go`、`back_end/projects/drama_walker/service/user/google_token.go` | 改动点 1、4；与 C1、A3 同批 |
| D2 | F04 | 启动 drama_walker 后端前缺省导出 `DRAMA_WALKER_GOOGLE_TEST_TOKEN=on`，线上未设置即关闭 | `scripts/start_all.sh` | 改动点 7；依赖 D1 |
| D3 | F04 | 开关打开时 `test-google:<subject>` 按 RD006 行为绑定（AC-10） | `tests/be.py` 的 BE-12、BE-13 | 自动化测试阶段；依赖 D1、D2、A4 |
| D4 | F04 | 开关关闭时测试令牌返回 2003 且不签发会话，Meta 不受开关影响（AC-11） | `tests/be.py` 的 BE-15、RG-02 | 自动化测试阶段；依赖 D1、A5 |

## 变更记录

| 日期 | 版本 | 修改人 | 变更说明 |
|------|------|--------|----------|
| 2026-12-13 | v0.1 | 待定 | 占位：§1 卡片与章节标题 |
| 2026-12-13 | v0.2 | 技术文档阶段 | 选定标准库 RS256 + 可配置 JWKS；本地模拟 JWKS 测试方案；全部改动点、接口错误码、BE-01～15 与前端浏览器流程 |
| 2026-12-14 | v0.3 | 技术文档阶段 | 对齐需求 v0.1 修正后的 AC-07：§4.5 风险改为「已按 AC-07 ② 处理」，不再列为需求疑点；§4.4 新增「失败与取消」，错误提示只显示后端返回的原因；改动点 11、FE-04 标注 AC-07 ①；MAN-03 预期改为不报错、userID 不变 |
| 2026-12-13 | v0.4 | 技术文档阶段 | 补 §9 任务拆解：26 条任务与 progress.md A1～A11、B1～B7、C1～C4、D1～D4 一一对应，标注交付物、依赖与「待 Client ID」人工验证 |
