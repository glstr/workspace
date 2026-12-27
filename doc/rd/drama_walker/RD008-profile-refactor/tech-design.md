# RD008 个人中心重构 - 技术设计

> 对应需求：[requirement.md](./requirement.md)
> 前置：RD002 个人中心与激励、RD006 设备注册与登录、RD007 谷歌登录
> 状态：`草稿`
> 覆盖功能：F01 F02 F03 F04 F05 F06
> 范围不超过 PRD §2.3。头像、昵称、通知开关规则按 PRD §7.2 暂定落地。本轮以当前 requirement.md 为准：游客点头像进登录页；三方登录后展示该三方返回的头像和昵称；退登只在设置页。

## 1. 技术卡片

| 字段 | 内容 |
|------|------|
| RD | RD008 |
| 文档名 | 个人中心重构 - 技术设计 |
| 技术负责人 | 待定 |
| 日期 | 2026-12-26 |
| 版本 | v0.6 |
| 状态 | 草稿 |
| 涉及端 | drama_walker 前端、drama_walker 后端（用户领域；激励领奖记录只读复用） |
| 涉及存储 | 账号、钱包、VIP、会话、通知领奖记录继续进程内存；头像文件写入 `data/drama_walker/avatars/`。本版不改 MySQL |
| 新增外部依赖 | 无。Google 真实校验沿用 RD007；Facebook(Meta) / TT(TikTok) 沿用现有 mock 升级 |
| 开发分支 | `feat-profile-refactor`（一组） |
| 预估工期 | 2 人日（本轮入口、登录页、三方资料、退登位置） |

## 2. 需求映射

§2 每个功能恰好一行。

| 功能 | 落点 | 说明 |
|------|------|------|
| F01 个人中心布局与头像登录入口 | 前端 `front_end/drama_walker/src/pages/Me.tsx`、`src/index.css`、`src/App.tsx`；读取当前用户资料 | `/me` 保持五区块；游客点头像进入登录页 F06；已正式登录用户点头像不进入登录页；「编辑资料」入口保留；三方登录后头部展示该三方账号头像和昵称 |
| F02 资产区 | 前端 `Me.tsx` 资产卡片 | 金币、VIP 来自当前用户资料的 `coins`、`vip`、`vip_expire_at`；点击跳转 `/paywall`；本轮不改资产区既有能力 |
| F03 编辑资料 | 前端 `src/pages/ProfileEdit.tsx`；后端资料读写接口 | 昵称 1～20 字；头像 JPG/PNG/WEBP ≤2MB；入口保留；三方登录后仍可用本功能再改昵称和头像 |
| F04 独立设置页与退登 | 前端 `src/pages/Settings.tsx`；通知开关接口；语言沿用 `src/i18n.ts` 的 `getLang` / `setLang`；退登后个人中心再调现有 `POST /drama_walker/auth/guest` | 语言切换、通知开关保持；退登入口只出现在设置页且仅已正式登录用户可见；退出需确认。确认后清 token，个人中心再游客签发。设备映射用户若已不是游客，新开游客号并改映射，这样 Google / Facebook / TT 退登后回到游客。设备仍对应游客时继续回到这个游客。账密退登仍回到原游客。同一三方 subject 再次登录仍按现有绑定回到原账号。退出接口路径不改 |
| F05 账号区 | 前端 `Me.tsx` 账号区；当前用户资料的 `bindings` | 账号区只展示绑定状态；游客提示点击头像登录；不再放升级按钮、账密入口或退出登录 |
| F06 登录页 | 前端新建 `src/pages/Login.tsx`，路由 `/login`；Google 走 RD007 真实校验接口；Facebook / TT 走现有 mock 升级接口 | 游客点头像进入；页面只提供 Google、Facebook、TT；不提供账密；登录后 userID 不变；头部展示该三方返回的头像和昵称 |

## 3. 整体架构

浏览器个人中心、登录页、编辑资料页、设置页通过 Vite 同源代理访问 drama_walker API（`:8883`，前缀 `/drama_walker`）。用户领域解析登录态（RD006/RD007 会话或账密/mock 会话），资料读写 `internal/account` 内存表，头像文件落在 `data/drama_walker/avatars/`。登录页 Google 复用 RD007 的 `id_token` 校验与绑定，不改账号页 `/account`。Facebook / TT 复用现有 mock 升级。三方登录成功后把该渠道返回的昵称和头像写入账号表，个人中心再读当前用户资料展示。设置页确认退出后，前端清 token，个人中心再调现有 `POST /drama_walker/auth/guest`。游客签发走 `service/user/auth.go` 接到 `repo/user/auth.go`：映射用户已不是游客时新开游客号并改映射，这样 Google / Facebook / TT 退登后回到游客；设备仍对应游客时继续回到这个游客。账密退登仍回到原游客。同一三方 subject 再次登录仍按现有绑定回到原账号。退出接口路径不改。

**图 1：RD008 前后端架构**

```mermaid
flowchart TD
  subgraph Browser[浏览器 drama_walker :5174]
    ME[Me.tsx 个人中心 F01 F02 F05]
    LOGIN[Login.tsx 登录页 F06]
    EDIT[ProfileEdit.tsx 编辑资料 F03]
    SET[Settings.tsx 设置页 F04]
    ACC[Account.tsx 账号页 本轮不改]
    GIS[Google Identity Services]
    APIJS[config/api.ts]
  end
  subgraph BE[drama_walker 后端 :8883]
    R[application/drama_walker/router.go]
    H[handler/user]
    S[service/user]
    ACCMEM[internal/account 内存账号]
    GTOK[google_token.go RD007]
    AUTHREPO[repo/user/auth.go 设备游客映射]
    AV[repo/user/avatar.go]
  end
  DISK[(data/drama_walker/avatars)]
  ME --> APIJS
  LOGIN --> APIJS
  LOGIN --> GIS
  EDIT --> APIJS
  SET --> APIJS
  ACC --> APIJS
  APIJS -->|HTTP JSON 或 multipart| R --> H --> S
  S --> ACCMEM
  S --> GTOK
  S --> AUTHREPO
  S --> AV --> DISK
```

读图说明：登录页与账号页共用后端校验入口；账号页页面本身本轮不改。三方头像昵称由后端写入账号表后，经当前用户资料接口给个人中心展示。设置页退登后个人中心再游客签发：`service/user` 先问账号表映射用户是否仍是游客，再由 `repo/user/auth.go` 复用或新开游客。

### 3.1 功能流程时序图

打开个人中心并加载资料（F01 F02 F05）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant ME as Me.tsx
  participant API as handler/user
  participant S as service/user
  participant A as internal/account
  U->>ME: 打开 /me
  ME->>API: 游客签发（无有效 token 时）
  ME->>API: 读取当前用户
  API->>S: 解析 RD006 token 或账号表 token
  S->>A: 读昵称头像金币VIP绑定开关
  A-->>S: 资料
  S-->>ME: 原有字段加 avatar_url bindings notify_enabled
  ME-->>U: 五区块展示；失败则原因与重试
```

游客点头像进入登录页（F01 F06）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant ME as Me.tsx
  participant L as Login.tsx
  U->>ME: 游客点击头部头像
  ME->>L: 进入 /login
  L-->>U: 展示 Google、Facebook、TT
  U->>ME: 已正式登录用户点击头像
  ME-->>U: 停留在个人中心，不进入登录页
```

登录页三方登录并展示头像昵称（F06 F01）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant L as Login.tsx
  participant G as Google Identity Services
  participant API as 后端
  participant ME as Me.tsx
  U->>L: 点 Google 或 Facebook 或 TT
  alt Google
    L->>G: 取得 id_token
    G-->>L: id_token
    L->>API: RD007 Google 绑定，校验方式不变
    API->>API: 校验通过后写入 Google 昵称和头像
  else Facebook 或 TT
    L->>API: 现有 mock 升级，Facebook=meta，TT=tiktok
    API->>API: 写入该渠道稳定昵称和头像文件
  end
  alt 成功
    API-->>L: 新 token，userID 不变
    L->>ME: 回到 /me
    ME->>API: 读取当前用户
    ME-->>U: 头部展示该三方头像和昵称
  else 失败
    API-->>L: 错误原因
    L-->>U: 停留在登录页，仍为游客
  end
```

编辑资料（F03）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant E as ProfileEdit.tsx
  participant API as handler/user
  participant S as service/user
  participant F as repo/user/avatar.go
  U->>E: 点编辑资料
  E->>API: 读取当前昵称与头像地址
  U->>E: 选图并改昵称后点保存
  alt 改了头像
    E->>API: multipart 上传头像
    API->>S: 校验格式与大小
    S->>F: 写入 data/drama_walker/avatars
    S-->>E: avatar_url
  end
  alt 改了昵称
    E->>API: JSON 提交昵称
    API->>S: trim 后 1 到 20 字
    S-->>E: nickname
  end
  E-->>U: 回到 /me 显示新资料
```

设置页通知开关与退登（F04）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant ST as Settings.tsx
  participant API as handler/user
  participant S as service/user
  participant A as internal/account
  participant R as repo/user/auth.go
  participant ME as Me.tsx
  U->>ST: 打开 /settings
  ST->>API: 读取当前用户
  ST-->>U: 已登录显示开关和退出登录；游客只显示语言
  U->>ST: 打开通知
  ST->>API: 开关为开
  API->>S: 非游客才允许
  S->>A: 写开关；若从未领过通知奖励则发奖
  A-->>ST: notify_enabled reward coins
  U->>ST: 已正式登录用户点退出登录并确认
  ST->>API: 现有退出接口，路径不改
  ST->>ME: 清本地 token 后回到个人中心
  ME->>API: POST /drama_walker/auth/guest
  API->>S: GuestLogin
  S->>A: AccountStillGuest 判断映射用户是否仍是游客
  S->>R: 复用原游客或新开游客并改映射
  R-->>S: 游客会话
  S-->>API: 游客 token 与 user_id，account_type=guest
  API-->>ME: 游客 token 与 user_id，account_type=guest
  ME-->>U: 游客状态，不显示原账号昵称、头像、资产
```

账号区只展示绑定（F05）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant ME as Me.tsx 账号区
  participant API as 后端
  ME->>API: 读取当前用户
  API-->>ME: account_type 与 bindings
  alt 游客
    ME-->>U: 未绑定任何账号，提示点击头像登录
  else 已登录
    ME-->>U: 已绑定账号列表；无退出登录按钮
  end
```

### 3.2 方案对比与选择

当前用户接口的登录态：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 只认 RD006 会话 | 与 RD006/RD007 实现一致 | 账密 token、mock 升级 token 无法打开个人中心 |
| 方案 B | 先认 RD006 会话，失败再认账号表会话；资料从账号表按 userID 组装 | 游客、Google 真实绑定、账密、mock 升级都能打开个人中心 | 要写双路径解析 |

对比优劣：方案 A 无法满足账密展示与 mock 登录后刷新。**选择方案 B。** 本轮保持该解析，不改 `/account`。

三方头像和昵称从哪里来：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 前端登录成功后再向三方拉资料 | 后端改动少 | Google 要在浏览器持有额外资料；mock 渠道没有可拉的三方资料；刷新后 `/me` 仍可能是游客资料，HTTP 观察不到 |
| 方案 B | 登录成功时由后端写入账号表的 nickname、avatar_url，个人中心只读当前用户资料 | 前端和 HTTP 都能观察到同一份资料；不改三方校验方式 | 要在 mock 升级与 Google 绑定成功后补写资料 |

对比优劣：AC-10 要求登录后头部展示三方返回的头像和昵称，且游客改过的本地资料被覆盖。**选择方案 B。**

mock 登录如何给出可验收的头像和昵称：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 继续保留游客已改昵称和头像 | 与上一轮改动点 18 一致 | 与本轮 AC-10 冲突 |
| 方案 B | 按 provider 与 subject 写入稳定昵称，并把该渠道预置 PNG 落到头像目录，返回可 GET 的 avatar_url | 昵称和头像都可被 `/me` 与头像读取接口断言；同一 subject 重跑结果稳定 | 头像不是外网三方 CDN |

对比优劣：本轮验收要看到三方资料，不能再断言升级后仍显示游客昵称。**选择方案 B。** mock 昵称规则：`google用户` / `meta用户` / `tiktok用户` 加上 subject。mock 头像：登录成功时写入该渠道预置 PNG，`avatar_url` 为 `/drama_walker/profile/avatar_file/<文件名>`。

登录页 Google 如何沿用 RD007 真实校验且不改 `/account`：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 登录页 Google 也走 mock 升级 | 自动化简单 | 违反「Google 真实校验沿用 RD007」 |
| 方案 B | 登录页复用 RD007 的 Google 绑定接口与 GIS；账号页继续用官方按钮和既有请求；绑定成功后只追加写资料，不改校验顺序与错误码 | `/account` 请求与页面行为保持；登录页 Google 走真实校验 | 登录页按钮文案必须是「Google」，不能直接露出 GIS 官方按钮上的其它文案 |

对比优劣：澄清已确认不改三方校验、不改 `/account`。**选择方案 B。** 登录页用文案为「Google」的按钮触发 GIS；拿到 `id_token` 后调用现有 Google 绑定接口。账号页 `Account.tsx` 本轮不改。

Google 真实令牌没有 name/picture 时：昵称回退为 `google用户` + subject，头像回退为 Google 渠道预置 PNG。本地测试令牌 `test-google:<subject>` 走同一回退，便于 HTTP 断言。真实 JWT 若带 `name`、`picture`，写入这两项；`picture` 为 https 地址时直接作为 `avatar_url`。

头像存储、昵称与头像是否合成一个接口：沿用已合入的方案，头像文件落盘，昵称 JSON、头像 multipart 分开。本轮不改这两项选择。

三方退登后游客签发如何回到游客（AC-18）：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 继续按设备映射复用原 userID，即使该用户已升级为正式号 | 与改动前游客签发一致 | 设置页退登后再次游客签发仍回到原正式号，个人中心继续显示原账号昵称、头像、资产，不满足 AC-18 |
| 方案 B | 映射用户在 RD006 已不是 guest，或账号表已不是游客时，新开游客号并改映射；仍是游客则复用。账密登录不改设备游客映射。同一三方 subject 再次登录仍走现有绑定 | Google / Facebook / TT 退登后回到游客；账密退登仍回到原游客；设备仍对应游客时行为保持 | 要同时看 RD006 用户类型和账号表类型 |

对比优劣：AC-18 要求确认退出后页面回到游客状态，不再显示原账号资料。**选择方案 B。** 退出接口路径不改。前端仍清 token 后由个人中心调现有 `POST /drama_walker/auth/guest`。

## 4. 详细设计

### 4.1 分组、依赖与实现顺序

F01～F06 合成一组，不拆分。原因：

- F01 头像入口依赖 F06 登录页。
- F06 登录成功后依赖当前用户资料返回三方头像和昵称，F01 头部才能展示。
- F05 账号区改为提示点头像登录，依赖 F01 头像入口与 F06。
- F04 退登从个人中心迁到设置页，依赖 F01 去掉账号区退出按钮。确认退登后回到游客，依赖游客签发在映射用户已非正式号时新开游客。
- F02、F03、F04 通知与语言仍依赖当前用户资料字段。
- F03 在三方登录后仍要能改资料，依赖 F06 写完三方资料。

只有一组，组名 `profile-refactor`，开发分支 `feat-profile-refactor`（workspace 与 futty_golang 同名；代码实际在 futty_golang，workspace 里 `back_end` / `front_end` 是软链）。

依赖关系：后端三方登录写资料 → 当前用户资料可读到新头像昵称 → 前端登录页 F06 → 个人中心头像入口与账号区 F01/F05 → 游客签发按映射用户是否仍为游客决定复用或新开 → 设置页退登后回到游客 F04。F02、F03 沿用已合入页面，本轮只回归。

实现顺序按下表「顺序」列。

### 4.2 全部改动点

路径相对仓库根。落点依据：后端新改动按 `doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md` §1；路由只在 `application/drama_walker/router.go` 注册。前端按 `doc/knowledge/domain/front_end/base/spec-directory.md` §2 的 `src/pages/`、`src/config/`、`src/App.tsx`。本轮新增登录页落在现有页面目录 `front_end/drama_walker/src/pages/Login.tsx`。不改知识库。账号页 `Account.tsx` 不列入改动。

F02、F03 既有页面与资料写接口本轮不改实现，只回归。下面列出本轮要动的文件，以及为读准落点仍有效的存量文件。已合入的存量文件本轮不改其实现：`internal/account/store.go` 仍承载账号内存模型，`user/repo/model/user.go` 仍承载用户资料结构，`front_end/drama_walker/public/images/default-avatar.svg` 仍供个人中心默认头像使用。

| 顺序 | 功能点 | 改动点（文件） | 变更 | 内容 | 影响面 | 现有流程 | 现有功能 |
|------|--------|----------------|------|------|--------|----------|----------|
| 1 | F06 | `back_end/projects/drama_walker/internal/account/features_v08.go` | 修改 | `OAuthMock` 在游客升级或再次 mock 登录成功后，把昵称写成该渠道 `providerNick`，把头像写成该渠道预置 PNG 对应的 `avatar_url`。覆盖游客阶段改过的昵称和头像。不再保留升级前本地昵称 | mock 升级写资料 | 影响现有「个人中心或账号页 mock 升级」流程：成功后昵称和头像换成该三方渠道资料 | 影响现有 mock 升级改写昵称的行为；`/drama_walker/me` 与运营后台用户列表读到登录后的三方昵称 |
| 2 | F04 F06 | `back_end/projects/drama_walker/internal/account/service.go` | 修改 | 新增按 userID 写入三方昵称和头像的方法，供 Google 绑定成功后调用。新增 `AccountStillGuest`：账号表没有该用户，或账号类型仍是游客时返回 true。Facebook / TT mock 升级只改账号表时，游客签发靠它判断映射用户不能再复用 | 账号资料写入；游客签发是否复用映射用户 | 影响现有游客签发流程：mock 升级后设备再次游客签发不再签回已升级正式号。影响现有设置页退登后回到个人中心的流程 | 影响现有账号资料字段：Google 登录后昵称和头像可被当前用户资料读到。影响现有游客签发结果 |
| 3 | F06 | `back_end/projects/drama_walker/service/user/google_token.go` | 修改 | 校验顺序、错误码、测试令牌分流保持 RD007。校验通过后额外取出 JWT 的 `name`、`picture`；测试令牌没有这两项时走回退昵称和预置头像 | Google 令牌解析多返回资料字段 | 无 | 影响现有 Google 绑定成功后的资料：个人中心能展示 Google 昵称和头像。校验方式本身不改 |
| 4 | F04 F06 | `back_end/projects/drama_walker/service/user/auth.go` | 修改 | `BindOAuth` 成功后把 Google 昵称和头像写入账号表。`BindOAuth` 的校验与绑定语义不改。游客签发接线：`GuestLogin` 先把 `SetGuestReusable` 接到账号表 `AccountStillGuest`，再调仓储 `GuestLogin` | Google 绑定成功后的资料；游客签发入口 | 影响现有「账号页 Google 真实登录后再进个人中心」流程：头部展示 Google 昵称和头像。影响现有游客签发、设置页退登后个人中心再签发的流程 | 影响现有 Google 绑定成功后的账号资料展示。影响现有 `POST /drama_walker/auth/guest` 在映射用户已非正式号时的签发结果 |
| 5 | F06 | `back_end/projects/drama_walker/user/handler/handler.go` | 修改 | mock 升级成功返回里增加 `avatar_url`，与写入后的头像一致；原有 token、user_id、nickname 字段保留 | mock 升级响应多一个可观察字段 | 影响现有 mock 升级调用方：多读到 avatar_url，旧字段仍在 | 影响现有 `POST /drama_walker/auth/oauth/mock` 返回 |
| 6 | F01 F05 F06 | `back_end/projects/drama_walker/handler/user/auth.go` | 修改 | 当前用户资料继续返回 nickname、avatar_url。本轮不增字段；三方登录后这两项必须是该三方写入的值 | 个人中心展示资料 | 影响现有打开个人中心流程：三方登录后看到的是三方头像和昵称 | 影响现有当前用户资料读取结果中的 nickname、avatar_url 取值 |
| 7 | F06 | `front_end/drama_walker/src/pages/Login.tsx` | 新建 | 独立登录页：返回、三个按钮文案 Google / Facebook / TT；Google 走 RD007；Facebook 调 mock `meta`；TT 调 mock `tiktok`；失败停留本页 | 新页面 | 无 | 无 |
| 8 | F01 F05 F06 | `front_end/drama_walker/src/pages/Me.tsx` | 修改 | 游客头像可点进 `/login`；已正式登录点头像不跳转；账号区去掉三个升级按钮、账密登录入口和退出登录；游客提示点击头像登录 | 个人中心整页 | 影响现有打开 `/me`、游客升级、个人中心退出登录的流程 | 影响现有个人中心账号区：升级按钮、账密入口、退出登录迁出 |
| 9 | F04 | `front_end/drama_walker/src/pages/Settings.tsx` | 修改 | 已正式登录用户显示「退出登录」，确认后调现有退出接口、清本地 token，回到个人中心后再游客签发；游客不显示退登 | 设置页 | 影响现有设置页浏览流程：已登录用户多出退登。影响现有设置页退登后回到个人中心的流程 | 影响现有设置页：在语言和通知之外增加退登 |
| 10 | F06 | `front_end/drama_walker/src/App.tsx` | 修改 | 增加路由 `/login` | 前端路由 | 无 | 无 |
| 11 | F06 | `front_end/drama_walker/src/config/api.ts` | 修改 | 增加 Google 绑定请求封装，供登录页调用现有 Google 接口；`oauthMock` 继续给 Facebook / TT | 前端 API 客户端 | 无 | 无 |
| 12 | F01 F06 | `front_end/drama_walker/src/index.css` | 修改 | 头像可点样式、登录页按钮 | 样式 | 无 | 无 |
| 13 | F03 | `front_end/drama_walker/src/pages/ProfileEdit.tsx` | 保持 | 本轮不改编辑资料页 | 无 | 无 | 无 |
| 14 | F02 F03 F04 | `back_end/projects/drama_walker/handler/user/profile.go` 及资料、通知接口 | 保持 | 本轮不改昵称、上传头像、读头像、通知开关 | 无 | 无 | 无 |
| 15 | F01 F02 F05 F06 | `back_end/projects/drama_walker/internal/account/store.go` | 保持 | 已合入的存量文件。本轮不改其实现。账号内存模型仍依赖该文件中的 `users`、`sessions`、`wallets`、`vips`、`notifySet` / `notifyOn` 等内存表；个人中心读资料、三方登录写资料都按这套内存模型落盘 | 无 | 无 | 无 |
| 16 | F01 F02 F03 F05 F06 | `back_end/projects/drama_walker/user/repo/model/user.go` | 保持 | 已合入的存量文件。本轮不改其实现。用户资料结构仍依赖该文件的 `User`（含 `nickname`、`avatar_url`、`account_type`、`username`）；`internal/account` 的 `User` 别名指向这份模型 | 无 | 无 | 无 |
| 17 | F01 | `front_end/drama_walker/public/images/default-avatar.svg` | 保持 | 已合入的存量文件。本轮不改其实现。个人中心默认头像仍依赖该静态资源；`Me.tsx` 在 `avatar_url` 为空时展示 `/images/default-avatar.svg` | 无 | 无 | 无 |
| 18 | F04 | `back_end/projects/drama_walker/repo/user/auth.go` | 修改 | `SetGuestReusable` 登记账号表是否仍是游客的判断。`GuestLogin`：设备映射用户若 RD006 类型已不是 guest，或可复用判断为否，则新开游客号并改写 `guestByDevice`；映射用户仍是游客则继续签发该游客。设备不存在仍返回设备不存在 | 设备游客映射与游客签发结果 | 影响现有游客签发流程、token 失效后重新签发流程、设置页退登后个人中心再游客签发流程：映射用户已是 Google / Facebook / TT 正式号时改为新开游客。设备仍对应游客、账密退登后设备仍对应原游客时复用原游客 | 影响现有 `POST /drama_walker/auth/guest`：正向成功时 `account_type=guest`；映射用户已非正式号时 `user_id` 不再是原正式号 |
| 19 | F04 | `back_end/projects/drama_walker/repo/user/auth_guest_test.go` | 新建 | 本轮新增仓储单测：映射用户仍是游客时复用；Google 升级后再游客签发新开游客，同一 subject 再绑定回到原账号；账号表已非正式号时不复用映射用户 | 仓储单测 | 无 | 无 |

不改动：付费墙、充值、VIP 计费、`/history` `/favorites` `/rewards`、账号页 `/account` 页面与既有请求、RD007 Google 校验顺序与错误码、`POST /drama_walker/auth/oauth/meta`、退出接口路径 `POST /drama_walker/auth/logout`、MySQL、`i18n.ts` 已有词条。不把账密登录放进新登录页。不删除「编辑资料」。游客签发路径仍是 `POST /drama_walker/auth/guest`，本轮按 AC-18 修改签发结果。

### 4.3 关键技术细节

- **代码现状（设计依据，2026-12-26）**：个人中心账号区仍有 Google / Meta / TikTok 升级按钮、「账密登录」和「退出登录」。设置页没有退登。`OAuthMock` 在游客昵称非空时保留原昵称，且不写三方头像。`GET /drama_walker/me` 已返回 `nickname`、`avatar_url`、`bindings`。Google 绑定 `POST /drama_walker/auth/oauth/google` 只取 `sub`，不写昵称和头像。`MirrorRDSession` 只同步账号类型。账号页 Google 用 GIS 官方按钮。本地 `start_all.sh` 默认打开 `DRAMA_WALKER_GOOGLE_TEST_TOKEN`。
- **登录页渠道**：文案 Google / Facebook / TT。Facebook 请求 mock `provider=meta`。TT 请求 mock `provider=tiktok`。Google 请求现有 Google 绑定接口，不走 mock。
- **userID**：游客升级/绑定后 userID 不变。
- **三方资料写入时机**：仅在对应登录成功之后。失败不改昵称和头像。账密登录不改资料来源，继续展示本地昵称和头像。
- **登录后再编辑**：F03 保存后，再次打开 `/me` 展示用户刚保存的资料。
- **头像点击**：`account_type` 为空或 `guest` 视为游客，点头像进 `/login`。其它账号类型点头像不跳转。
- **退登**：只在设置页。确认框沿用 `window.confirm('确认退出登录？')`。确认后调用现有退出接口，路径不改。退出接口失败仍清本地 token，与现状一致。前端清 token 后回到个人中心，个人中心再调现有 `POST /drama_walker/auth/guest`。
- **退登后游客签发**：设备映射用户若已不是游客，游客签发新开游客号并改映射，这样 Google / Facebook / TT 退登后回到游客。Google 绑定会把 RD006 用户改成正式类型。Facebook / TT mock 升级只改账号表，靠 `AccountStillGuest` 识别不能复用。设备仍对应游客时继续回到这个游客。账密登录不改设备上的游客映射，账密退登仍回到原游客。同一三方 subject 再次登录仍按现有绑定回到原账号。新开游客之后，同一设备再次游客签发复用这个新游客。设备不存在时游客签发失败。
- **Google 登录页按钮**：可见文案必须是「Google」。点击后加载 GIS 并完成 RD007 流程。未配置 Client ID 时提示不可用，与账号页同类原因，但不改账号页。
- **`/me` 字段**：原 8 字段名与含义保持。本轮不新增字段。
- **个人中心首屏**：除游客签发外只请求一次当前用户资料。

### 4.4 风险

| 风险 | 影响 | 处理 |
|------|------|------|
| 继续保留游客昵称会导致 AC-10 失败 | 登录后认不出三方账号 | 改动点 1 覆盖本地昵称和头像 |
| Google JWT 不一定带 name/picture | 真实登录后可能没有三方资料 | 回退到稳定昵称和预置头像；有声明则用声明 |
| 登录页若直接渲染 GIS 官方按钮 | 可见文案可能不是「Google」 | 登录页用文案为 Google 的按钮触发 GIS |
| 改 Google 绑定后账号页再进 `/me` 也会看到 Google 资料 | 账号页进个人中心的展示变化 | 账号页自身请求与按钮不改；资料展示跟本轮需求一致 |
| mock 头像落盘、账号在内存 | 重启后 URL 失效 | 与现有存储方式一致，本版不持久化账号 |
| 退出只清账号表会话 | RD006 旧 token 若被重放仍能访问资料 | 前端清本地 token；与现状一致，本版不改退出接口 |
| 三方升级后游客签发仍复用映射 userID | 设置页退登后个人中心继续显示原正式号资料，AC-18 失败 | 改动点 2、4、18：映射用户已不是游客时新开游客并改映射 |

## 5. 接口设计

统一 JSON 外层沿用现有约定：`code`、`msg`、`error_code`、`error_msg`、`data`，成功时 `data` 字段平铺到顶层。登录态：`Authorization: Bearer`、cookie `dw_token`。头像读取接口返回图片字节，不是 JSON。账号页继续调用下列登录接口，本轮不改账号页代码。

### 5.1 当前用户资料 F01 F02 F03 F04 F05 F06

变更：修改

请求 `GET /drama_walker/me`

无 JSON 请求体。请求头带 Bearer token，或 cookie `dw_token`。

请求参数：无 query。登录态见上。

请求示例：

```http
GET /drama_walker/me
Authorization: Bearer <token>
```

返回参数：

| 字段 | 说明 |
|------|------|
| user_id | 用户 ID |
| username | 账密用户名，游客与三方账号可为空串 |
| nickname | 昵称。三方登录成功后为该三方写入的昵称 |
| account_type | `guest` / `password` / `google` / `meta` / `oauth_google` / `oauth_meta` / `oauth_tiktok` 等 |
| coins | 金币余额 |
| vip | 是否在有效期内 |
| vip_expire_at | 到期毫秒时间戳，未开通为 0 |
| device_id | 设备 ID，可能为空串 |
| avatar_url | 头像地址。三方登录成功后为该三方写入的地址；未设置时为空串 |
| bindings | 已绑定登录方式数组 |
| notify_enabled | 通知开关是否为开 |

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"user_id":1001,"username":"","nickname":"meta用户web-1","account_type":"oauth_meta","coins":50,"vip":false,"vip_expire_at":0,"device_id":"dev_1","avatar_url":"/drama_walker/profile/avatar_file/1001_ab12.png","bindings":[{"method":"meta"}],"notify_enabled":false},"user_id":1001,"username":"","nickname":"meta用户web-1","account_type":"oauth_meta","coins":50,"vip":false,"vip_expire_at":0,"device_id":"dev_1","avatar_url":"/drama_walker/profile/avatar_file/1001_ab12.png","bindings":[{"method":"meta"}],"notify_enabled":false}
```

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 未登录或 token 无效 | `token 已过期` | 无 token、两种会话表都找不到、已过期 |

失败返回示例：

```json
{"code":1,"msg":"token 已过期","error_code":1,"error_msg":"token 已过期","data":{}}
```

### 5.2 修改昵称 F03

变更：新增

请求 `POST /drama_walker/profile/update`

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| nickname | 是 | 去掉首尾空格后 1～20 个字符 |

请求示例：

```json
{"nickname":"新昵称"}
```

返回参数：`nickname`、`avatar_url`。

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"nickname":"新昵称","avatar_url":""},"nickname":"新昵称","avatar_url":""}
```

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 未登录 | `token 已过期` | 无有效 token |
| 1 | 昵称不合法 | `昵称须为 1～20 个字符` | 空、全空格、超过 20 字、缺字段 |

失败返回示例：

```json
{"code":1,"msg":"昵称须为 1～20 个字符","error_code":1,"error_msg":"昵称须为 1～20 个字符","data":{}}
```

### 5.3 上传头像 F03

变更：新增

请求 `POST /drama_walker/profile/avatar`

`Content-Type: multipart/form-data`。字段名 `file`。

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| file | 是 | JPG / PNG / WEBP，不超过 2MB |

请求示例：multipart 表单，文件字段 `file`，文件名 `avatar.png`。

返回参数：`avatar_url`、`nickname`。

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"nickname":"游客1001","avatar_url":"/drama_walker/profile/avatar_file/1001_ab12.png"},"nickname":"游客1001","avatar_url":"/drama_walker/profile/avatar_file/1001_ab12.png"}
```

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 未登录 | `token 已过期` | 无有效 token |
| 1 | 头像不合法 | `头像仅支持 JPG、PNG、WEBP` / `头像不能超过 2MB` / `请选择头像文件` | 类型不符、超限、缺文件 |

失败返回示例：

```json
{"code":1,"msg":"头像仅支持 JPG、PNG、WEBP","error_code":1,"error_msg":"头像仅支持 JPG、PNG、WEBP","data":{}}
```

### 5.4 读取头像 F03 F06

变更：新增

请求 `GET /drama_walker/profile/avatar_file/{name}`

请求参数：路径参数 `name` 为上传或三方登录写入后地址中的文件名。

请求示例：

```http
GET /drama_walker/profile/avatar_file/{name}
```

示例文件名 `1001_ab12.png`。

返回参数：成功时 HTTP 200，正文为图片字节，`Content-Type` 为 `image/jpeg`、`image/png` 或 `image/webp`。

成功返回示例：二进制图片，不是 JSON。

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 文件不存在或文件名非法 | `头像不存在` | 未上传过、名字含 `..` 或斜杠 |

失败返回示例：

```json
{"code":1,"msg":"头像不存在","error_code":1,"error_msg":"头像不存在","data":{}}
```

### 5.5 设置通知开关 F04

变更：新增

请求 `POST /drama_walker/settings/notify`

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| enabled | 是 | `true` 打开，`false` 关闭 |

请求示例：

```json
{"enabled":true}
```

返回参数：`notify_enabled`、`reward`（本次发放金币，未发放为 0）、`coins`（当前余额）。

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"notify_enabled":true,"reward":20,"coins":70},"notify_enabled":true,"reward":20,"coins":70}
```

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 未登录 | `token 已过期` | 无有效 token |
| 1 | 游客不可用 | `游客不能设置通知开关` | 当前账号仍是游客 |
| 1 | 参数无效 | `参数无效` | 缺 `enabled` 或请求体不是 JSON |

失败返回示例：

```json
{"code":1,"msg":"游客不能设置通知开关","error_code":1,"error_msg":"游客不能设置通知开关","data":{}}
```

### 5.6 mock 三方升级 F06

变更：修改

请求 `POST /drama_walker/auth/oauth/mock`

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| provider | 是 | `google` / `meta` / `tiktok`。登录页 Facebook 传 `meta`，TT 传 `tiktok` |
| mock_id_token | 是 | 格式 `mock:<provider>:<subject>` |
| platform | 否 | 如 `web` |
| channel | 否 | 如 `organic` |

请求头带当前游客 Bearer。设备 ID 走 `X-Device-Id`。

请求示例：

```json
{"provider":"meta","mock_id_token":"mock:meta:web-1","platform":"web","channel":"organic"}
```

返回参数：`token`、`user_id`、`nickname`、`account_type`、`expire_at`、`avatar_url`。成功后 nickname 为 `meta用户` + subject，avatar_url 非空。user_id 与升级前游客相同。

成功返回示例：

```json
{"error_code":0,"error_msg":"success","token":"<token>","user_id":1001,"nickname":"meta用户web-1","account_type":"oauth_meta","expire_at":1770000000000,"avatar_url":"/drama_walker/profile/avatar_file/1001_ab12.png"}
```

失败返回码：

| error_code | 含义 | error_msg 示例 | 触发 |
|------|------|----------|------|
| 400 | 参数无效 | `参数无效` | provider 非法、mock_id_token 格式不对、subject 为空 |

失败返回示例：

```json
{"error_code":400,"error_msg":"参数无效"}
```

### 5.7 Google 真实绑定 F06

变更：修改

请求 `POST /drama_walker/auth/oauth/google`

校验方式、错误码沿用 RD007。本轮只在绑定成功后把 Google 昵称和头像写入账号资料。成功响应字段与 RD007 相同，不要求本接口直接返回昵称；调用方再用当前用户资料读取。

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| id_token | 是 | Google `id_token`。本地测试令牌开关打开时接受 `test-google:<subject>` |
| device_id | 否 | 设备 ID |
| token | 否 | 也可放在请求体；优先用 Bearer / cookie |

请求示例：

```json
{"id_token":"test-google:rd008-sub","device_id":"dev_1"}
```

返回参数：`user_id`、`device_id`、`account_type`、`token`、`refresh_token`、`expire_at`。

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"user_id":"1001","device_id":"dev_1","account_type":"google","token":"<token>","refresh_token":"<refresh>","expire_at":1770000000},"user_id":"1001","device_id":"dev_1","account_type":"google","token":"<token>","refresh_token":"<refresh>","expire_at":1770000000}
```

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 参数或未登录 | `参数无效` / 未授权类原因 | 缺字段、无有效游客会话 |
| 2001 | 未配置 Google Client ID | `未配置 Google Client ID` | 真实 JWT 且未配置 Client ID |
| 2002 | 令牌校验失败 | `Google 令牌校验失败` | 签名、aud、iss、exp、格式不通过 |
| 2003 | 测试令牌已关闭 | `测试令牌已关闭` | 开关关闭时提交 `test-google:` |

失败返回示例：

```json
{"code":2002,"msg":"Google 令牌校验失败：格式错误","error_code":2002,"error_msg":"Google 令牌校验失败：格式错误","data":{}}
```

### 5.8 游客签发 F04

变更：修改

请求 `POST /drama_walker/auth/guest`

请求参数：

| 参数 | 必填 | 说明 |
|------|------|------|
| device_id | 是 | 已注册设备 ID |
| platform | 否 | 如 `web`，前端可带 |
| channel | 否 | 如 `organic`，前端可带 |

请求示例：

```json
{"device_id":"dev_1"}
```

返回参数：`user_id`、`device_id`、`account_type`、`token`、`refresh_token`、`expire_at`，并 `Set-Cookie: dw_token=<token>`。

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"user_id":"1001","device_id":"dev_1","account_type":"guest","token":"<token>","refresh_token":"<refresh>","expire_at":1770000000},"user_id":"1001","device_id":"dev_1","account_type":"guest","token":"<token>","refresh_token":"<refresh>","expire_at":1770000000}
```

本轮行为：

- 设备映射用户仍是游客时，继续签发该游客，`account_type` 为 `guest`，`user_id` 与上次相同。
- 设备映射用户已是正式号（Google / Facebook / TT 升级后）时，新开游客号并改映射。返回的 `account_type` 为 `guest`，`user_id` 不等于原正式号。再用该 token 读 `GET /drama_walker/me` 得到游客资料，不是原正式号昵称、头像、资产。
- 账密登录不改设备游客映射。账密退登后再次游客签发仍回到原游客。
- 同一三方 subject 再次登录仍按现有绑定回到原账号。
- 设置页确认退出后，前端清 token，个人中心再调本接口。退出接口路径不改。

失败返回码：

| code | 含义 | msg 示例 | 触发 |
|------|------|----------|------|
| 1 | 参数无效 | `参数无效` | 请求体无法解析 |
| 1 | 设备不存在 | `设备不存在` | `device_id` 未注册或为空后查不到设备 |

失败返回示例：

```json
{"code":1,"msg":"设备不存在","error_code":1,"error_msg":"设备不存在","data":{}}
```

## 6. 数据模型

本版账号与开关继续内存，不改 MySQL。头像文件在磁盘。内存索引与若落库时的查询语义如下。

### 6.1 内存对象与索引

| 存储 | 索引（map key） | 值 | 等价含义 |
|------|-----------------|----|----------|
| `internal/account` `users` | `userID`（uint64） | 用户，含 nickname、avatar_url、account_type、username | 按用户读资料 |
| `wallets` | `userID` | 余额 | 金币 |
| `vips` | `userID` | 到期时间 | VIP |
| `oauthBind` | `provider:subject` | userID | mock 三方绑定；按 userID 反查要扫表 |
| `pushClaimed` | `userID` | bool | 是否已领通知奖励 |
| `notifySet` / `notifyOn` | `userID` | 是否写过开关 / 开关值 | 通知开关 |
| RD006 `users` | `userID` 字符串 | account_type、device_id | 登录态 |
| RD006 `oauth` | `provider\|subject` | userID | RD006/RD007 绑定 |
| RD006 `guestByDevice` | `deviceID` | 游客 userID | 设备当前映射的游客；映射用户已非正式号时改写为新游客 |
| RD006 `byAccess` | token 的 sha256 | 会话 | access token |
| 账号表 `sessions` | token 原文 | userID | 账密与 mock 会话 |
| 磁盘头像 | 文件名 | 图片字节 | 按文件名读取 |

按 userID 读资料的等价查询：

```sql
SELECT user_id, username, nickname, avatar_url, account_type
FROM dw_profile
WHERE user_id = ?;
```

三方登录成功后写资料：

```sql
UPDATE dw_profile
SET nickname = ?, avatar_url = ?, account_type = ?
WHERE user_id = ?;
```

已绑定登录方式：

```sql
SELECT provider, subject FROM dw_oauth_bind WHERE user_id = ?;
SELECT username FROM dw_profile WHERE user_id = ? AND account_type = 'password';
```

通知开关（未写过则用领奖记录推断）：

```sql
SELECT notify_enabled FROM dw_profile WHERE user_id = ?;
SELECT claimed FROM dw_push_claim WHERE user_id = ?;
```

### 6.2 若落库时的表、索引与查询语句

本需求范围外不建这些表。若后续持久化，建议：

`dw_profile`：主键 `user_id`；列 `username`、`nickname`、`avatar_url`、`account_type`、`notify_enabled`（NULL 表示从未写过开关）。索引：`PRIMARY KEY(user_id)`。

```sql
SELECT user_id, username, nickname, avatar_url, account_type, notify_enabled
FROM dw_profile
WHERE user_id = ?;
```

`dw_oauth_bind` 沿用 RD006：唯一索引 `uk_provider_subject(provider, subject)`，另加 `KEY idx_user(user_id)`。

```sql
SELECT provider FROM dw_oauth_bind WHERE user_id = ? AND status = 1;
```

`dw_push_claim`：主键 `user_id`。

```sql
SELECT user_id FROM dw_push_claim WHERE user_id = ?;
```

头像文件名不入库以外的第二份索引：`avatar_url` 指向读取路径，或为 Google `picture` 的 https 地址。

## 7. 测试方案

用例断言调用方看得到的 HTTP 状态、JSON 字段、错误码、页面文案和再次读取后的资料，预期来自 PRD AC 与 §5 规则。不断言内部函数调用顺序。每条后端用例打真实 HTTP，可重复执行。每条前端用例走真实浏览器操作。

### 7.1 前端测试

前端测试用真实浏览器打开 `http://127.0.0.1:5174`，按页面做操作，不断言 React 内部 state。自动化测试阶段执行已落盘的 `tests/fe.sh`。本阶段不执行脚本。标题与正文含「前端测试」「浏览器」「操作」。

关键浏览器操作流程：

| 编号 | 功能 | 前端地址 | 操作 | 断言 |
|------|------|----------|------|------|
| FE-01 | F01 | `http://127.0.0.1:5174/me` | 清空本地存储后打开个人中心 | 自上而下出现头部用户卡片、资产区、功能宫格、账号区、设置区；底部 TabBar 仍在；标题为「我的」 |
| FE-02 | F01 | 同上 | 查看头部卡片并点击游客头像 | 有默认头像、昵称、中文标签「游客」、`ID：`、编辑资料入口；点头像进入 `/login` |
| FE-03 | F01 | 同上 | 依次点击播放历史、我的收藏、付费墙、激励中心，每次返回 | 分别进入 `/history`、`/favorites`、`/paywall`、`/rewards` |
| FE-04 | F01 | 同上 | 停掉后端后打开 `/me`，再启动后端点「重试」 | 先出现错误原因与「重试」；重试后五区块出现 |
| FE-05 | F02 | 同上 | 看金币卡与 VIP 卡，点金币卡，返回后再点 VIP 卡 | 金币与接口一致；未开通显示「未开通」；两次都进入 `/paywall` |
| FE-06 | F03 | `/me` → 编辑资料 | 改昵称为「新昵称」，选一张小于 2MB 的 PNG，点保存，再刷新 `/me` | 回到个人中心后头部显示新昵称与新头像；刷新后仍在 |
| FE-07 | F03 | 编辑资料页 | 昵称输入全空格；再输入 21 字；再选 GIF；再选超过 2MB 的 JPG | 分别提示且不能保存或不预览 |
| FE-08 | F04 | `/me` | 确认个人中心没有「中文」「English」「开启通知」按钮，点「设置」 | 进入 `/settings` |
| FE-09 | F04 | `/settings` | 点「English」，回到首页再进设置页 | 界面语言变为英文，选项高亮；刷新后仍为英文 |
| FE-10 | F04 | 已登录账号进 `/settings` | 打开通知，关闭，再打开，刷新 | 首次提示「+20 金币」；再次打开不发奖；刷新后开关与最后一次操作一致 |
| FE-11 | F04 | 游客进 `/settings` | 查看页面 | 只有语言模块，没有通知开关，没有「退出登录」 |
| FE-12 | F05 F06 | 游客 `/me` | 看账号区，点头像进入登录页，点「Facebook」 | 账号区有「未绑定任何账号」和点击头像登录提示；没有升级按钮、账密登录、退出登录；登录后 userID 不变，标签为「Meta」，头部昵称以 `meta用户` 开头，头像地址含 `avatar_file` |
| FE-13 | F04 F05 | 账密登录后 `/me` 与 `/settings` | 看已绑定列表；确认个人中心无退出登录；进设置页点退出，先取消再确认 | 显示「账密」和用户名；取消无变化；确认后回到游客，原昵称头像资产不再显示 |
| FE-14 | F03 F06 | 游客先改昵称和头像再登录 | 编辑资料改昵称并上传 PNG，回个人中心点头像，登录页点「TT」 | userID 不变，昵称以 `tiktok用户` 开头且不等于刚改的游客昵称，头像不再是刚才上传的那张 |
| FE-15 | F06 | `/login` | 游客从 `/me` 点头像进入登录页 | 只出现文案为 Google、Facebook、TT 的三个按钮，没有账密登录 |
| FE-16 | F01 | 已正式登录 `/me` | 账密登录后点击头像 | 仍停留在 `/me`，不进入登录页；「编辑资料」仍在 |
| FE-17 | F06 | `/login` | 用非法方式触发一次失败后点返回 | 失败时仍为游客并停留登录页；返回后 `/me` 仍为游客 |
| FE-18 | F04 | 已登录 `/settings` | 查看设置页 | 出现「退出登录」 |
| FE-19 | F04 | 游客 `/me` → `/login` → `/settings` | 游客点头像进入登录页，点「Facebook」登录成功后进设置页，点「退出登录」并确认 | 回到 `/me` 后标签为「游客」，不再显示刚才 Meta 账号的昵称和头像，账号区回到「未绑定任何账号」 |

Google 真实弹窗不在无头浏览器里强制完成。登录页 Google 按钮文案由 FE-15 断言；Google 登录成功后的头像昵称由后端 BE-24、BE-26 用本地测试令牌断言。三方登录后设置页退登回到游客由 FE-19 走真实页面操作。

### 7.2 后端测试

HTTP 接口测试脚本：`tests/be.py`（即 `doc/rd/drama_walker/RD008-profile-refactor/tests/be.py`）。Python 3 标准库 `urllib.request` 发 HTTP，对返回 JSON 的 `code`、业务字段做断言；头像读取断言 HTTP 状态与 `Content-Type`。缺省地址 `http://127.0.0.1:8883`，可用 `--base-url` 覆盖。本阶段只落盘，不执行。

标准输出是测试报告：开头总结（用例总数、通过数、未通过数，以及每条用例的名称、接口和是否通过），后面明细（名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。全部通过退出码 0，任一未通过为 1，参数错误为 2。

| 用例 | 接口 | 变更 | 方向 | 场景 | 断言 |
|------|------|------|------|------|------|
| BE-01 | GET /drama_walker/me | 修改 | 正向 | 游客登录后读取当前用户 | code=0；含原 8 字段与 avatar_url、bindings、notify_enabled；account_type=guest；bindings 为空数组；nickname 非空 |
| BE-02 | GET /drama_walker/me | 修改 | 反向 | 不带 token 读取当前用户 | code=1；msg 含 token；data 无 nickname |
| BE-03 | GET /drama_walker/me | 修改 | 正向 | 账密登录 token 读取当前用户 | code=0；account_type=password；username 等于注册名；bindings 含 method=password |
| BE-04 | GET /drama_walker/me | 修改 | 正向 | mock 升级后用新 token 读取 | code=0；user_id 等于升级前游客；account_type 为 oauth_meta；bindings 含 meta；nickname 为 meta用户加 subject；avatar_url 非空 |
| BE-05 | POST /drama_walker/profile/update | 新增 | 正向 | 已登录用户把昵称改为「新昵称」 | code=0；返回 nickname=新昵称；再次读取当前用户 nickname 相同 |
| BE-06 | POST /drama_walker/profile/update | 新增 | 反向 | 提交空串昵称 | code=1；msg 非空；再次读取昵称未变 |
| BE-07 | POST /drama_walker/profile/update | 新增 | 反向 | 提交 21 个字符的昵称 | code=1；再次读取昵称未变 |
| BE-08 | POST /drama_walker/profile/update | 新增 | 反向 | 不带 token 改昵称 | code=1 |
| BE-09 | POST /drama_walker/profile/avatar | 新增 | 正向 | 上传合法 PNG | code=0；avatar_url 非空；再次读取当前用户 avatar_url 相同 |
| BE-10 | POST /drama_walker/profile/avatar | 新增 | 反向 | 上传 GIF | code=1；再次读取 avatar_url 仍为空或保持原值 |
| BE-11 | POST /drama_walker/profile/avatar | 新增 | 反向 | 上传超过 2MB 的 JPEG 头文件 | code=1；头像不变 |
| BE-12 | POST /drama_walker/profile/avatar | 新增 | 反向 | 不带 token 上传 PNG | code=1 |
| BE-13 | GET /drama_walker/profile/avatar_file/{name} | 新增 | 正向 | 用 BE-09 返回的文件名读取 | HTTP 200；Content-Type 含 image/png；正文长度大于 0 |
| BE-14 | GET /drama_walker/profile/avatar_file/{name} | 新增 | 反向 | 读取不存在的文件名 | code=1；msg 含头像不存在 |
| BE-15 | POST /drama_walker/settings/notify | 新增 | 正向 | 从未领奖的已登录账号第一次打开开关 | code=0；notify_enabled=true；reward=20；coins 增加 20；再次读取当前用户 notify_enabled=true |
| BE-16 | POST /drama_walker/settings/notify | 新增 | 正向 | 同一账号关闭后再打开 | code=0；reward=0；coins 与关闭前相同；notify_enabled=true |
| BE-17 | POST /drama_walker/settings/notify | 新增 | 反向 | 游客打开开关 | code=1；msg 含游客 |
| BE-18 | POST /drama_walker/settings/notify | 新增 | 反向 | 不带 token 打开开关 | code=1 |
| BE-19 | POST /drama_walker/settings/notify | 新增 | 正向 | 已领过通知奖励的账号读取当前用户时开关为开，再关闭 | 领取现有通知奖励后 notify_enabled=true；关闭后 notify_enabled=false 且 reward=0 |
| BE-20 | POST /drama_walker/auth/oauth/mock | 修改 | 正向 | 游客 mock 升级 Meta | error_code=0；user_id 不变；nickname 为 meta用户加 subject；avatar_url 非空 |
| BE-21 | POST /drama_walker/auth/oauth/mock | 修改 | 反向 | mock_id_token 格式错误 | error_code 非 0；不返回可用 token |
| BE-22 | POST /drama_walker/auth/oauth/mock | 修改 | 正向 | 游客 mock 升级 TikTok | error_code=0；nickname 为 tiktok用户加 subject；avatar_url 非空 |
| BE-23 | GET /drama_walker/me | 修改 | 正向 | 游客先改昵称并上传头像，再 mock 升级 Meta | 登录后 nickname 为 meta用户加 subject，不等于游客改过的昵称；avatar_url 不等于升级前上传地址 |
| BE-24 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | 游客提交本地测试令牌 test-google:subject | code=0；返回 token；user_id 与游客相同 |
| BE-25 | POST /drama_walker/auth/oauth/google | 修改 | 反向 | 提交非法 id_token | code 非 0；不返回可用 token |
| BE-26 | GET /drama_walker/me | 修改 | 正向 | Google 测试令牌登录成功后读取当前用户 | nickname 为 google用户加 subject；avatar_url 非空；account_type 为 google |
| BE-27 | GET /drama_walker/profile/avatar_file/{name} | 新增 | 正向 | 用 BE-20 返回的 avatar_url 文件名读取 mock 头像 | HTTP 200；正文长度大于 0 |
| BE-28 | POST /drama_walker/auth/oauth/mock | 修改 | 反向 | provider 非法 | error_code 非 0 |
| BE-29 | POST /drama_walker/auth/guest | 修改 | 正向 | 设备映射用户已是 Google 正式号时再次游客签发 | code=0；account_type=guest；user_id 不等于原正式号；再用新 token 读当前用户 account_type 为 guest |
| BE-30 | POST /drama_walker/auth/guest | 修改 | 反向 | 设备不存在 | code 非 0；msg 含设备不存在；不返回可用 token |
| BE-31 | POST /drama_walker/auth/guest | 修改 | 正向 | 设备仍对应游客时再次游客签发 | code=0；account_type=guest；user_id 与第一次游客签发相同 |
| BE-32 | POST /drama_walker/auth/guest | 修改 | 正向 | 设备映射用户已是 Meta mock 正式号时再次游客签发 | code=0；account_type=guest；user_id 不等于升级后的正式号；再用新 token 读当前用户不是 oauth_meta |
| BE-33 | POST /drama_walker/auth/guest | 修改 | 正向 | 账密登录并退出后，用原设备再次游客签发 | code=0；account_type=guest；user_id 等于该设备升级前的原游客 |
| BE-34 | POST /drama_walker/auth/oauth/google | 修改 | 正向 | Google 正式号退登并新开游客后，同一 subject 再次绑定 | code=0；user_id 等于原来的 Google 正式号 |

回归（同一脚本、同一报告，不属于本需求接口设计表里的新增或修改接口，编号用 RG-）：

| 编号 | 接口 | 场景 | 断言 |
|------|------|------|------|
| RG-01 | POST /drama_walker/reward/push | 设置页首次打开已发奖后，再调现有通知领奖 | error_code 非 0；余额不再增加 |
| RG-02 | POST /drama_walker/auth/logout | 账密 token 退出后再用该 token 读当前用户 | 退出 error_code=0；随后当前用户 code=1 |
| RG-03 | GET /drama_walker/me | 游客 cookie 与账密 Bearer 同时存在 | 按账密解析 |

### 7.3 测试时后端配置与启动

自动化测试阶段建议：

```
deploy_local=bash futty_golang/scripts/start_all.sh stop-ch; bash futty_golang/scripts/start_all.sh start-ch --rebuild && npm --prefix futty_golang/front_end/drama_walker run build
test_be=python3 doc/rd/drama_walker/RD008-profile-refactor/tests/be.py --base-url http://127.0.0.1:8883
test_fe=bash doc/rd/drama_walker/RD008-profile-refactor/tests/fe.sh http://127.0.0.1:5174
```

本需求不新增环境变量。Google 测试令牌开关保持 RD007 本地缺省打开。BE-24、BE-26 使用 `test-google:<subject>`。

## 8. 部署与上线

- 部署段只把 `feat-profile-refactor` 推到远端并合入默认分支，不做公网发布。
- 上线后确认进程能写 `data/drama_walker/avatars/`。
- 不把账号改到 MySQL。

## 9. 任务拆解

任务编号与后续 progress 按 F 分组对应。本阶段不改 progress.md。执行方案阶段按本表细化勾选项。「改动点 N」指 §4.2 的「顺序」列。

| 任务编号 | 功能编号 | 任务 | 交付物 | 依赖/顺序 |
|----------|----------|------|--------|-----------|
| A1 | F01 | 个人中心五区块、头部卡片、游客头像进入登录页 | `Me.tsx`、`index.css` | 改动点 8、12；依赖 F06 路由 |
| A2 | F01 | 已正式登录点头像不进登录页 | `Me.tsx` | 改动点 8 |
| A3 | F01 | 宫格跳转、加载失败与重试回归 | FE-03、FE-04 | 自动化测试阶段 |
| B1 | F02 | 资产区既有能力回归 | FE-05 | 本轮不改资产区 |
| C1 | F03 | 编辑资料入口与保存回归；登录后仍可再改 | FE-06、FE-07 | 依赖 F06 写完三方资料 |
| D1 | F04 | 设置页退登仅正式用户可见 | `Settings.tsx` | 改动点 9 |
| D2 | F04 | 语言、通知、游客设置页回归 | FE-08～FE-11 | 既有能力 |
| D3 | F04 | 三方退登后游客签发新开游客，账密退登回到原游客 | `repo/user/auth.go`、`service/user/auth.go`、`internal/account/service.go`、`auth_guest_test.go` | 改动点 2、4、18、19；BE-29～BE-34、FE-19 |
| E1 | F05 | 账号区只展示绑定，去掉升级、账密、退登 | `Me.tsx` | 改动点 8 |
| F1 | F06 | mock 升级写入三方昵称和头像 | 改动点 1、5 | 最先做后端资料 |
| F2 | F06 | Google 绑定成功后写入昵称和头像，校验不改 | 改动点 2、3、4 | 依赖 F1 的资料写入方法 |
| F3 | F06 | 登录页与路由、Google / Facebook / TT | `Login.tsx`、`App.tsx`、`api.ts` | 改动点 7、10、11 |
| F4 | F06 | 登录后 `/me` 展示三方头像昵称 | BE-04、BE-20～BE-27、FE-12、FE-14、FE-15 | 自动化测试阶段 |

## 变更记录

| 日期 | 版本 | 修改人 | 说明 |
|------|------|--------|------|
| 2026-12-22 | v0.1 | 待定 | 创建骨架 |
| 2026-12-22 | v0.2 | 技术文档阶段 | 按实测接口补齐架构、改动点、接口、数据模型、测试与 `tests/be.py` |
| 2026-12-23 | v0.3 | 技术文档阶段 | 补列 mock 升级保留非空昵称与 RD006 oauth 反查 |
| 2026-12-26 | v0.4 | 技术文档阶段 | 覆盖 F06：头像进登录页；三方登录后展示该三方头像和昵称；退登迁到设置页；mock 不再保留游客昵称 |
| 2026-12-26 | v0.5 | 技术文档阶段 | 补点名三个已合入存量文件：`store.go`、`user.go`、`default-avatar.svg`。本轮不改其实现，个人中心默认头像、账号内存模型和用户资料结构仍依赖它们 |
| 2026-12-26 | v0.6 | 技术文档阶段 | 补 AC-18 已落地的游客签发：点名 `repo/user/auth.go`、`service/user/auth.go` 接线、`internal/account/service.go` 的 `AccountStillGuest`、新增 `auth_guest_test.go`；补 `POST /drama_walker/auth/guest` 接口与正反向用例。架构图补上设备游客映射仓储 |
