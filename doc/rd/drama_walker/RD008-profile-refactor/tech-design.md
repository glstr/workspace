# RD008 个人中心重构 - 技术设计

> 对应需求：[requirement.md](./requirement.md)
> 前置：RD002 个人中心与激励、RD006 设备注册与登录、RD007 谷歌登录
> 状态：`草稿`
> 覆盖功能：F01 F02 F03 F04 F05
> 范围不超过 PRD §2.3。头像、昵称、通知开关规则按 PRD §7.2 暂定落地。

## 1. 技术卡片

| 字段 | 内容 |
|------|------|
| RD | RD008 |
| 文档名 | 个人中心重构 - 技术设计 |
| 技术负责人 | 待定 |
| 日期 | 2026-12-22 |
| 版本 | v0.3 |
| 状态 | 草稿 |
| 涉及端 | drama_walker 前端、drama_walker 后端（用户领域；激励领奖记录只读复用） |
| 涉及存储 | 账号、钱包、VIP、会话、通知领奖记录继续进程内存；头像文件写入 `data/drama_walker/avatars/`。本版不改 MySQL |
| 新增外部依赖 | 无。头像校验与落盘只用 Go 标准库 |
| 开发分支 | `feat-profile-refactor`（一组） |
| 预估工期 | 3 人日 |

## 2. 需求映射

| 功能 | 落点 | 说明 |
|------|------|------|
| F01 个人中心布局与视觉改版 | 前端 `front_end/drama_walker/src/pages/Me.tsx`、`src/index.css`、`src/App.tsx`；读取 `GET /drama_walker/me` | 把 `/me` 改成头部用户卡片、资产区、功能宫格、账号区、设置区；加载中与失败重试 |
| F02 资产区 | 前端 `Me.tsx` 资产卡片 | 金币、VIP 来自 `/drama_walker/me` 的 `coins`、`vip`、`vip_expire_at`；点击跳转 `/paywall` |
| F03 编辑资料 | 前端 `src/pages/ProfileEdit.tsx`；后端 `handler/user/profile.go`、`service/user/profile.go`、`repo/user/avatar.go`；接口修改 `/drama_walker/me`，新增修改昵称、上传头像、读取头像 | 昵称 1～20 字；头像 JPG/PNG/WEBP ≤2MB；资料挂 userID，游客升级后保留 |
| F04 独立设置页 | 前端 `src/pages/Settings.tsx`；后端通知开关接口；语言沿用 `src/i18n.ts` 的 `getLang` / `setLang` | 个人中心去掉语言与通知按钮；开关由后端保存；首次打开复用现有通知奖励 20 金币 |
| F05 账号区 | 前端 `Me.tsx` 账号区；`/drama_walker/me` 新增 `bindings`；升级沿用现有 mock 升级与 RD006/RD007 绑定；退出沿用现有退出接口 | 游客升级 userID 不变；已登录展示已绑定方式；退出需确认 |

## 3. 整体架构

浏览器个人中心、编辑资料页、设置页通过 Vite 同源代理访问 drama_walker API（`:8883`，前缀 `/drama_walker`）。用户领域 handler 解析登录态（RD006/RD007 会话或账密/mock 会话），资料与开关读写 `internal/account` 内存表，头像文件落在 `data/drama_walker/avatars/`。资产数字仍来自现有钱包与 VIP 内存表。通知首次打开调用现有 `PushReward`，与激励中心共用 `pushClaimed`。

```mermaid
flowchart TD
  subgraph Browser[浏览器 drama_walker :5174]
    ME[Me.tsx 个人中心 F01 F02 F05]
    EDIT[ProfileEdit.tsx 编辑资料 F03]
    SET[Settings.tsx 设置页 F04]
    APIJS[config/api.ts]
    I18N[i18n.ts getLang setLang]
  end
  subgraph BE[drama_walker 后端 :8883]
    R[application/drama_walker/router.go]
    H[handler/user]
    S[service/user]
    ACC[internal/account 内存账号钱包VIP领奖]
    AV[repo/user/avatar.go]
    RD[repo/user/auth.go RD006会话]
  end
  DISK[(data/drama_walker/avatars)]
  ME --> APIJS
  EDIT --> APIJS
  SET --> APIJS
  SET --> I18N
  APIJS -->|HTTP JSON 或 multipart| R --> H --> S
  S --> ACC
  S --> RD
  S --> AV --> DISK
```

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
  ME->>API: GET 当前用户
  API->>S: 解析 RD006 token 或账号表 token
  S->>A: 读昵称头像金币VIP绑定开关
  A-->>S: 资料
  S-->>ME: 原有字段加 avatar_url bindings notify_enabled
  ME-->>U: 五区块展示；失败则原因与重试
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
  alt 只改了头像或也改了头像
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

设置页通知开关（F04）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant ST as Settings.tsx
  participant API as handler/user
  participant S as service/user
  participant A as internal/account
  U->>ST: 打开 /settings
  ST->>API: 读取当前用户（含 notify_enabled）
  ST-->>U: 已登录显示开关；游客只显示语言
  U->>ST: 打开通知
  ST->>API: POST 开关为开
  API->>S: 非游客才允许
  S->>A: 写开关；若从未领过通知奖励则 PushReward
  A-->>ST: notify_enabled reward coins
  ST-->>U: 首次提示 +N 金币
```

账号区升级与退出（F05）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant ME as Me.tsx 账号区
  participant API as 后端
  ME->>API: GET 当前用户
  alt 游客
    U->>ME: 点 Google 或 Meta 或 TikTok 升级
    ME->>API: 现有 oauth mock 升级
    API-->>ME: 新 token，userID 不变
    ME->>API: GET 当前用户
    ME-->>U: 账号区改为已绑定列表
  else 已登录
    U->>ME: 点退出登录并确认
    ME->>API: 现有退出接口
    ME-->>U: 清本地 token，重新游客签发后刷新
  end
```

### 3.2 方案对比与选择

当前用户接口的登录态：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 只认 RD006 会话 | 与 RD006/RD007 的 `/me` 实现一致 | 账密登录 token、个人中心 mock 升级后的 token 实测都返回「token 已过期」；F05 账密展示与升级后刷新无法验收 |
| 方案 B | 先认 RD006 会话，失败再认账号表会话；资料一律从账号表按 userID 组装 | 游客、RD006/RD007 绑定、账密登录、mock 升级四条登录态都能打开个人中心；昵称金币 VIP 与运营后台同一份数据 | `/me` 要写双路径解析 |

对比优劣：方案 A 无法满足 AC-16、AC-17。**选择方案 B。**

头像存储：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 头像字节放进进程内存 map | 与账号内存模型一致，实现短 | 单张最大 2MB，多用户时占内存；`<img>` 仍要另做读取接口 |
| 方案 B | 文件写入 `data/drama_walker/avatars/`，内存只记 `avatar_url` | 符合目录规范里 `data/` 放本地媒体；图片可被浏览器直接 GET | 进程重启后文件还在，但账号内存丢失，旧 URL 会变成无主文件。本版范围就是内存账号，与 PRD「重启资料丢失」一致 |

对比优劣：方案 A 把 2MB 图片放进与会话同一把锁的内存，不合适。**选择方案 B。** 账号字段仍不落 MySQL。

修改昵称与上传头像是否合成一个接口：

| 方案 | 做法 | 优点 | 缺点 |
|------|------|------|------|
| 方案 A | 一个 multipart 接口同时收昵称和文件 | 一次保存一次请求 | 只改昵称也要走 multipart；现有前端 `postJSON` 只发 JSON |
| 方案 B | 昵称走 JSON 修改接口，头像走 multipart 上传接口，编辑页按改动分别调用 | 与现有 JSON 风格一致；只改一项只打一个写接口 | 两项都改时前端连调两次 |

对比优劣：PRD 允许只改昵称或只改头像。**选择方案 B。**

## 4. 详细设计

### 4.1 分组、依赖与实现顺序

F01～F05 合成一组，不拆分。原因：

- F01 页面要展示 F02 资产、F03 头像昵称、F04 设置入口、F05 账号区。
- F02、F03、F04、F05 都依赖修改后的 `GET /drama_walker/me`（恢复原有字段，并返回头像、绑定列表、通知开关）。
- F03 的编辑页、F04 的设置页从 F01 的个人中心进入。
- F05 游客升级后要看到 F03 改过的昵称仍在。

只有一组，组名 `profile-refactor`，开发分支 `feat-profile-refactor`（workspace 与 futty_golang 同名；代码实际在 futty_golang，workspace 里 `back_end` / `front_end` 是软链）。

依赖关系：后端资料字段与 `/me` → 资料与头像写接口 → 通知开关接口 → 前端个人中心 F01/F02/F05 → 编辑页 F03 → 设置页 F04。

实现顺序按下表「顺序」列。

### 4.2 全部改动点

路径相对仓库根。落点依据：后端新文件按 `doc/knowledge/domain/drama/drama_walker/back_end/spec-code-packaging.md` §1（`projects/drama_walker/{handler,service,repo}/user/`）；路由只在 `application/drama_walker/router.go` 注册。前端按 `doc/knowledge/main/spec-directory-structure.md` §3.2 的 `src/pages/`、`src/config/`、`src/App.tsx`、`public/images/`。头像文件按同一规范 §6.2 放 `data/`。存量 `internal/account` 只改字段与方法，不把新 handler 写进旧的 `user/handler` 目录。

| 顺序 | 功能点 | 改动点（文件） | 变更 | 内容 | 影响面 | 现有流程 | 现有功能 |
|------|--------|----------------|------|------|--------|----------|----------|
| 1 | F03 F04 F05 | `back_end/projects/drama_walker/internal/account/store.go` | 修改 | `User` 增加 `AvatarURL`；内存表增加 `notifySet`（userID → 是否写过开关）与 `notifyOn`（userID → 开关值）；`newMemStore` 初始化这两张 map | 账号内存结构变大；重启仍丢失 | 无 | 影响现有账号内存模型：用户对象多一个头像字段 |
| 2 | F03 F04 F05 | `back_end/projects/drama_walker/user/repo/model/user.go` | 修改 | 与账号表对齐，增加 `AvatarURL` 字段，避免运营或资料视图缺字段 | 仅结构体 | 无 | 无 |
| 3 | F03 | `back_end/projects/drama_walker/repo/user/avatar.go` | 新建 | 校验魔数与大小，把文件写到 `data/drama_walker/avatars/<userID>_<随机>.<ext>`，按文件名读回；拒绝路径穿越 | 新增磁盘写入 | 无 | 无 |
| 4 | F03 F04 F05 | `back_end/projects/drama_walker/internal/account/service.go` | 修改 | `Me` 返回头像；新增 `UpdateNickname`、`SetAvatarURL`、`Bindings`、`NotifyEnabled`、`SetNotify`；`SetNotify(true)` 在未领奖时调用现有 `PushReward`；`FilterUsers` 仍读 `Nickname` | 资料读写入口 | 影响现有「读取当前用户资料」流程：返回字段补齐 | 影响现有 `/me` 资料读取；运营后台用户列表继续显示昵称，改过的昵称同步可见 |
| 5 | F03 F04 F05 | `back_end/projects/drama_walker/user/service/service.go` | 修改 | 把上述账号方法转发给 `UserService`，供存量包使用 | 仅转发 | 无 | 无 |
| 6 | F01 F03 F04 F05 | `back_end/projects/drama_walker/service/user/auth.go` | 修改 | `CurrentUser` 之外新增 `ResolveUserID(token)`：先 RD006 `UserByAccess`，失败再 `account.UserByToken` | 登录态解析 | 影响现有「用 token 访问当前用户」流程：账密与 mock token 也能解析 | 影响现有 `/me` 鉴权 |
| 7 | F03 F04 | `back_end/projects/drama_walker/service/user/profile.go` | 新建 | 昵称 trim 与 1～20 字（`utf8.RuneCountInString`）；头像格式大小；游客禁止改通知开关；组装 `bindings` | 新业务规则 | 无 | 无 |
| 8 | F01 F02 F03 F04 F05 | `back_end/projects/drama_walker/handler/user/auth.go` | 修改 | `Me` 改为解析双路径 token，返回原 8 字段加 `avatar_url`、`bindings`、`notify_enabled`；无 token 或失效仍 `code=1`「token 已过期」 | 个人中心首屏唯一业务请求 | 影响现有打开个人中心、账号页登录后进 `/me` 的流程 | 影响现有 `GET /drama_walker/me`：当前只返回 `user_id`/`account_type`/`device_id`，且账密 token 失败 |
| 9 | F03 F04 | `back_end/projects/drama_walker/handler/user/profile.go` | 新建 | 修改昵称、上传头像、读取头像文件、设置通知开关四个入口；JSON 接口沿用 `ok`/`fail` 信封 | 新 HTTP 入口 | 无 | 无 |
| 10 | F03 F04 | `back_end/application/drama_walker/router.go` | 修改 | 注册四个新路由；`GET /me` 仍指向 `userauth.Me` | 路由表 | 无 | 无 |
| 11 | F01 F03 F04 F05 | `front_end/drama_walker/src/config/api.ts` | 修改 | `MeInfo` 增加新字段；新增 `updateProfile`、`uploadAvatar`、`setNotify`；上传不用强制 `Content-Type: application/json` | 前端 API 客户端 | 无 | 影响现有 `glstrAPI.me` 的类型：调用方会读到新字段 |
| 12 | F01 F02 F05 | `front_end/drama_walker/src/pages/Me.tsx` | 修改 | 分块布局；资产卡跳转 `/paywall`；账号区按游客/已登录切换；去掉语言与通知按钮；退出先 `confirm`；加载失败可重试。升级仍走现有 `oauthMock` | 个人中心整页 | 影响现有打开 `/me`、游客升级、退出登录、开启通知领奖的流程 | 影响现有个人中心页：平铺按钮改为分块；通知入口迁到设置页 |
| 13 | F03 | `front_end/drama_walker/src/pages/ProfileEdit.tsx` | 新建 | 选图预览、昵称字数、保存；校验失败不提交 | 新页面 | 无 | 无 |
| 14 | F04 | `front_end/drama_walker/src/pages/Settings.tsx` | 新建 | 语言切换立即 `setLang`；已登录显示通知开关；失败回滚开关 | 新页面 | 影响现有在个人中心切换语言、点「开启通知」的流程 | 影响现有个人中心上的语言按钮与通知领奖按钮（迁出） |
| 15 | F03 F04 | `front_end/drama_walker/src/App.tsx` | 修改 | 增加 `/me/edit`、`/settings` | 前端路由 | 无 | 无 |
| 16 | F01 F02 F03 F04 F05 | `front_end/drama_walker/src/index.css` | 修改 | 用户卡片、资产双卡、四宫格、账号列表、设置行；沿用现有配色变量 | 个人中心相关样式 | 无 | 无 |
| 17 | F01 | `front_end/drama_walker/public/images/default-avatar.svg` | 新建 | 无头像时的默认头像 | 静态资源 | 无 | 无 |
| 18 | F03 F05 | `back_end/projects/drama_walker/internal/account/features_v08.go` | 修改 | `OAuthMock` 在游客升级且当前昵称去空白后非空时保留原昵称，不再改写成 `providerNick`；昵称为空才写入默认三方昵称。对应 AC-10：资料挂在 userID 上，游客升级后保留 | 个人中心 mock 升级写昵称 | 影响现有「个人中心游客 mock 升级」流程：升级后昵称保持升级前已有值 | 影响现有 mock 升级改写昵称的行为；`/drama_walker/me` 与运营后台用户列表读到的昵称与升级前一致 |
| 19 | F05 | `back_end/projects/drama_walker/repo/user/auth.go` | 修改 | 新增 `MethodsByUserID`：按 userID 扫描 RD006 `oauth` 表，只返回已绑定的 `google` / `meta`，供 `/me` 的 `bindings` 合并。`UserByAccess`、`BindOAuth`、`GuestLogin`、`Refresh` 原方法不改 | RD006 会话仓储新增只读反查 | 影响现有「账号页 Google 真实登录后进入个人中心」流程：账号区按 RD006 绑定展示已绑定 | 影响现有 RD006 会话仓储只读能力；个人中心展示已绑定登录方式依赖该反查 |

不改动：付费墙、充值、VIP 计费、`/history` `/favorites` `/rewards` `/account` 页面功能、RD007 Google 校验、`POST /drama_walker/reward/push` 的路径与金额（仍为 20 金币）、MySQL、`i18n.ts` 已有词条。激励中心页面当前没有通知领奖按钮，回归只确认 `push_claimed` 与设置页不重复发奖。

### 4.3 关键技术细节

- **代码现状（设计依据，2026-12-22 对 `127.0.0.1:8883` 实测）**：`GET /drama_walker/me` 由 `handler/user/auth.go` 的 `Me` 处理，只返回 `user_id`、`account_type`、`device_id`。账密登录 token、`POST /drama_walker/auth/oauth/mock` 返回的 token 访问 `/me` 得到 `code=1`「token 已过期」。个人中心升级走 `oauthMock`（`Me.tsx`），不是 RD007 的 Google 绑定接口。PRD §7.2 第 1 条沿用现有升级接口，本设计保持 `oauthMock`。退出接口 `POST /drama_walker/auth/logout` 只删账号表会话，不删 RD006 会话；前端清本地 token 后按现有游客签发回到游客。通知奖励金额 `pushCoins = 20`。
- **`/me` 字段**：`user_id` 用数字（与前端 `MeInfo`、账号表一致）。RD006 路径上的 `user_id` 目前是字符串，前端展示 `ID：` 时用 `String(user_id)`。原 8 字段名与含义按 PRD §7.3 恢复并保持。`vip_expire_at` 继续用账号表现有的毫秒时间戳。`vip=true` 仅当未过期。
- **bindings**：游客返回 `[]`。账密账号含 `{method:"password", username}`。`oauthBind` 的 `google`/`meta`/`tiktok` 以及 RD006 `oauth` 表的 `google`/`meta` 映射为对应 method，展示「已绑定」，不返回 subject。RD006 侧由改动点 19 的 `MethodsByUserID` 反查。`account_type` 为 `google`/`oauth_google` 等时前端标签显示 Google/Meta/TikTok；`password` 显示「账密」；`guest` 显示「游客」。
- **游客 mock 升级昵称**：改动点 18。游客升级时若昵称去空白后非空则保留，空昵称才写入默认三方昵称。
- **notify_enabled**：若该 userID 写过开关，返回所存值。若从未写过：已领过通知奖励（`pushClaimed`）则为 `true`，否则 `false`。游客 `/me` 仍返回该字段，设置页不展示开关。
- **首次打开奖励**：`enabled=true` 且尚未 `pushClaimed` 时调用现有 `PushReward`，`reward=20`；已领过则 `reward=0`。关闭开关不扣回金币、不清 `pushClaimed`。
- **昵称**：`strings.TrimSpace` 后长度 1～20 个 Unicode 字符；允许重名；不做敏感词。只改头像时可以不传昵称。
- **头像**：根据文件头识别 JPEG（`FF D8 FF`）、PNG（`89 50 4E 47`）、WEBP（`RIFF....WEBP`）；大小按实际上传字节 ≤ 2×1024×1024。超限或类型不对拒绝，原头像不变。读取接口不要求登录，文件名含随机段。
- **只能改自己**：写接口从 token 取 userID，忽略请求里的任何 user_id。
- **部分修改**：编辑页若昵称与头像都未改，点保存直接回 `/me`。若两项都改，先上传头像再改昵称；任一步失败停在编辑页并显示后端 `msg`/`error_msg`。
- **个人中心首屏**：除游客签发外只请求一次当前用户接口。设置页同样用这一次读取拿开关状态。

### 4.4 风险

| 风险 | 影响 | 处理 |
|------|------|------|
| `/me` 当前缺字段，前端个人中心金币、昵称实际拿不到 | F01 F02 无法按 PRD 展示 | 本需求修改 `/me` 时恢复 8 字段 |
| 账密与 mock token 无法访问 `/me` | 账密用户打开个人中心会被现有 `ensureGuest` 清掉 token 并重新游客签发 | `/me` 与新接口按方案 B 解析两种 token |
| 通知开关与 `reward/push` 共用领奖记录 | 可能发两次 20 金币 | 发奖只走 `PushReward`；已领则 `reward=0` |
| 头像文件落盘、账号在内存 | 重启后 URL 失效 | 与 PRD 范围一致，本版不持久化账号 |
| 退出只清账号表会话 | RD006 旧 token 若被重放仍能访问 `/me` | 前端清本地 token；与现状一致，本版不改退出接口 |

## 5. 接口设计

统一 JSON 外层沿用 RD006：`code`、`msg`、`error_code`、`error_msg`、`data`，成功时 `data` 字段平铺到顶层。前端现有客户端读 `error_code`。登录态：`Authorization: Bearer`、cookie `dw_token`。头像读取接口返回图片字节，不是 JSON。

### 5.1 当前用户资料 F01 F02 F03 F04 F05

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
| nickname | 昵称 |
| account_type | `guest` / `password` / `google` / `meta` / `oauth_google` / `oauth_meta` / `oauth_tiktok` 等，含义与现状一致 |
| coins | 金币余额 |
| vip | 是否在有效期内 |
| vip_expire_at | 到期毫秒时间戳，未开通为 0 |
| device_id | 设备 ID，可能为空串 |
| avatar_url | 头像地址，未设置时为空串 |
| bindings | 已绑定登录方式数组。元素：`method` 为 `password`/`google`/`meta`/`tiktok`；账密另有 `username` |
| notify_enabled | 通知开关是否为开 |

成功返回示例：

```json
{"code":0,"msg":"OK","error_code":0,"error_msg":"OK","data":{"user_id":1001,"username":"","nickname":"游客1001","account_type":"guest","coins":0,"vip":false,"vip_expire_at":0,"device_id":"dev_1","avatar_url":"","bindings":[],"notify_enabled":false},"user_id":1001,"username":"","nickname":"游客1001","account_type":"guest","coins":0,"vip":false,"vip_expire_at":0,"device_id":"dev_1","avatar_url":"","bindings":[],"notify_enabled":false}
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

### 5.4 读取头像 F03

变更：新增

请求 `GET /drama_walker/profile/avatar_file/{name}`

请求参数：路径参数 `name` 为上传接口返回地址中的文件名。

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

## 6. 数据模型

本版账号与开关继续内存，不改 MySQL。头像文件在磁盘。内存索引与若落库时的查询语义如下。

### 6.1 内存对象与索引

| 存储 | 索引（map key） | 值 | 等价含义 |
|------|-----------------|----|----------|
| `internal/account` `users` | `userID`（uint64） | 用户，含 nickname、avatar_url、account_type、username | 按用户读资料 |
| `wallets` | `userID` | 余额 | 金币 |
| `vips` | `userID` | 到期时间 | VIP |
| `oauthBind` | `provider:subject` | userID | 三方绑定；按 userID 反查要扫表 |
| `pushClaimed` | `userID` | bool | 是否已领通知奖励 |
| `notifySet` / `notifyOn` | `userID` | 是否写过开关 / 开关值 | 通知开关 |
| RD006 `users` | `userID` 字符串 | account_type、device_id | 登录态 |
| RD006 `oauth` | `provider\|subject` | userID | RD006/RD007 绑定 |
| RD006 `byAccess` | token 的 sha256 | 会话 | access token |
| 账号表 `sessions` | token 原文 | userID | 账密与 mock 会话 |
| 磁盘头像 | 文件名 | 图片字节 | 按文件名读取 |

按 userID 读资料的等价查询：

```sql
SELECT user_id, username, nickname, avatar_url, account_type
FROM dw_profile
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

头像文件名不入库以外的第二份索引：`avatar_url` 指向 `GET` 读取路径。

## 7. 测试方案

用例断言调用方看得到的 HTTP 状态、JSON 字段、错误码和再次读取后的资料，预期来自 PRD AC 与 §5 规则。不断言内部函数调用顺序。每条后端用例打真实 HTTP，可重复执行。

### 7.1 前端测试

自动化测试阶段把浏览器流程落盘为 `tests/fe.sh`（本阶段不写、不执行该脚本）。前端测试用真实浏览器打开 `http://127.0.0.1:5174`，按页面做操作，不断言 React 内部 state。

关键浏览器操作流程：

| 编号 | 功能 | 前端地址 | 操作 | 断言 |
|------|------|----------|------|------|
| FE-01 | F01 | `http://127.0.0.1:5174/me` | 清空本地存储后打开个人中心 | 自上而下出现头部用户卡片、资产区、功能宫格、账号区、设置区；底部 TabBar 仍在；标题为「我的」 |
| FE-02 | F01 | 同上 | 查看头部卡片 | 有默认头像、昵称、中文标签「游客」、`ID：`、编辑资料入口 |
| FE-03 | F01 | 同上 | 依次点击播放历史、我的收藏、付费墙、激励中心，每次返回 | 分别进入 `/history`、`/favorites`、`/paywall`、`/rewards` |
| FE-04 | F01 | 同上 | 停掉后端后打开 `/me`，再启动后端点「重试」 | 先出现错误原因与「重试」；重试后五区块出现 |
| FE-05 | F02 | 同上 | 看金币卡与 VIP 卡，点金币卡，返回后再点 VIP 卡 | 金币与接口一致；未开通显示「未开通」；两次都进入 `/paywall` |
| FE-06 | F03 | `/me` → 编辑资料 | 改昵称为「新昵称」，选一张小于 2MB 的 PNG，点保存，再刷新 `/me` | 回到个人中心后头部显示新昵称与新头像；刷新后仍在 |
| FE-07 | F03 | 编辑资料页 | 昵称输入全空格；再输入 21 字；再选 GIF；再选超过 2MB 的 JPG | 分别提示且不能保存或不预览 |
| FE-08 | F04 | `/me` | 确认个人中心没有「中文」「English」「开启通知」按钮，点「设置」 | 进入 `/settings` |
| FE-09 | F04 | `/settings` | 点「English」，回到首页再进设置页 | 界面语言变为英文，选项高亮；刷新后仍为英文 |
| FE-10 | F04 | 已登录账号进 `/settings` | 打开通知，关闭，再打开，刷新 | 首次提示「+20 金币」；再次打开不发奖；刷新后开关与最后一次操作一致 |
| FE-11 | F04 | 游客进 `/settings` | 查看页面 | 只有语言模块，没有通知开关 |
| FE-12 | F05 | 游客 `/me` | 看账号区，点「账密登录」后返回，再点「Meta 升级」 | 游客区有三个升级按钮与账密入口；升级后 userID 不变，标签为「Meta」，升级按钮消失 |
| FE-13 | F05 | 账密登录后 `/me` | 看已绑定列表，点退出先取消再确认 | 显示「账密」和用户名；取消无变化；确认后回到游客，原昵称头像资产不再显示 |
| FE-14 | F03 F05 | 游客先改昵称再升级 | 编辑资料改昵称，回个人中心点 Google 升级 | userID 不变，昵称仍是刚改的 |

### 7.2 后端测试

HTTP 接口测试脚本：`tests/be.py`（即 `doc/rd/drama_walker/RD008-profile-refactor/tests/be.py`）。Python 3 标准库 `urllib.request` 发 HTTP，对返回 JSON 的 `code`、业务字段做断言；头像读取断言 HTTP 状态与 `Content-Type`。缺省地址 `http://127.0.0.1:8883`，可用 `--base-url` 覆盖。本阶段只落盘，不执行。

标准输出是测试报告：开头总结（用例总数、通过数、未通过数，以及每条用例的名称、接口和是否通过），后面明细（名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过）。全部通过退出码 0，任一未通过为 1，参数错误为 2。

| 用例 | 接口 | 变更 | 方向 | 场景 | 断言 |
|------|------|------|------|------|------|
| BE-01 | GET /drama_walker/me | 修改 | 正向 | 游客登录后读取当前用户 | code=0；含原 8 字段与 avatar_url、bindings、notify_enabled；account_type=guest；bindings 为空数组；nickname 非空 |
| BE-02 | GET /drama_walker/me | 修改 | 反向 | 不带 token 读取当前用户 | code=1；msg 含 token；data 无 nickname |
| BE-03 | GET /drama_walker/me | 修改 | 正向 | 账密登录 token 读取当前用户 | code=0；account_type=password；username 等于注册名；bindings 含 method=password |
| BE-04 | GET /drama_walker/me | 修改 | 正向 | mock 升级后用新 token 读取 | code=0；user_id 等于升级前游客；account_type 为 oauth_meta；bindings 含 meta |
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

回归（同一脚本、同一报告，不属于本需求接口设计表，编号用 RG-）：

| 编号 | 接口 | 场景 | 断言 |
|------|------|------|------|
| RG-01 | POST /drama_walker/reward/push | 设置页首次打开已发奖后，再调现有通知领奖 | error_code 非 0；余额不再增加 |
| RG-02 | POST /drama_walker/auth/logout | 账密 token 退出后再用该 token 读当前用户 | 退出 error_code=0；随后当前用户 code=1 |

### 7.3 测试时后端配置与启动

自动化测试阶段建议：

```
deploy_local=bash futty_golang/scripts/start_all.sh stop-ch; bash futty_golang/scripts/start_all.sh start-ch --rebuild && npm --prefix futty_golang/front_end/drama_walker run build
test_be=python3 doc/rd/drama_walker/RD008-profile-refactor/tests/be.py --base-url http://127.0.0.1:8883
```

本需求不新增环境变量。Google 测试令牌开关保持 RD007 本地缺省即可，本脚本的正向升级用 mock 接口，不依赖 Google。

## 8. 部署与上线

- 部署段只把 `feat-profile-refactor` 推到远端并合入默认分支，不做公网发布。
- 上线后确认进程能写 `data/drama_walker/avatars/`。
- 不把账号改到 MySQL。

## 9. 任务拆解

任务编号与后续 progress 按 F 分组对应。本阶段不改 progress.md。执行方案阶段按本表细化勾选项。「改动点 N」指 §4.2 的「顺序」列。

| 任务编号 | 功能编号 | 任务 | 交付物 | 依赖/顺序 |
|----------|----------|------|--------|-----------|
| A1 | F01 | 个人中心五区块布局与头部卡片 | `Me.tsx`、`index.css`、默认头像 | 改动点 12、16、17；依赖后端 `/me` 新字段 |
| A2 | F01 | 宫格跳转现有四页 | `Me.tsx` | 改动点 12 |
| A3 | F01 | 加载中、失败与重试 | `Me.tsx` | 改动点 12 |
| A4 | F01 | 分块布局与头部卡片页面验收 | FE-01、FE-02、TC-F01-01 | 自动化测试阶段 |
| B1 | F02 | 金币卡与 VIP 卡展示及跳转付费墙 | `Me.tsx` | 改动点 12；依赖 `/me` 的 coins/vip |
| B2 | F02 | 资产展示与跳转验收 | FE-05、TC-F02-01 | 自动化测试阶段 |
| C1 | F03 | 账号表头像字段、昵称更新、头像落盘 | 改动点 1～5、7 | 最先做后端资料 |
| C2 | F03 | 修改 `/me` 恢复字段并返回头像 | 改动点 6、8 | 依赖 C1 |
| C3 | F03 | 昵称与头像写接口、读头像接口与路由 | 改动点 9、10 | 依赖 C1 |
| C4 | F03 | 编辑资料页与前端 API | `ProfileEdit.tsx`、`api.ts`、`App.tsx` | 改动点 11、13、15 |
| C5 | F03 | 改资料成功与校验 | BE-05～BE-14、FE-06、FE-07 | 自动化测试阶段 |
| D1 | F04 | 通知开关存储与首次发奖 | 改动点 1、4、7、9 | 依赖 C1 |
| D2 | F04 | 设置页与个人中心迁出语言和通知按钮 | `Settings.tsx`、`Me.tsx` | 改动点 12、14 |
| D3 | F04 | 开关、首次奖励、游客不可见 | BE-15～BE-19、FE-08～FE-11、RG-01 | 自动化测试阶段 |
| E1 | F05 | `/me` 返回 bindings，双路径 token；RD006 oauth 反查 | 改动点 6、8、19 | 依赖 C2 |
| E2 | F05 | 账号区游客升级、已绑定展示、退出确认 | `Me.tsx` | 改动点 12 |
| E3 | F05 | 账密 `/me`、mock 升级后 `/me`、bindings | BE-03、BE-04、FE-12、FE-13 | 自动化测试阶段 |
| E4 | F05 | 游客改昵称后升级仍保留 | 改动点 18；FE-14、TC-F03-03 | 依赖 C4、E2 |

## 变更记录

| 日期 | 版本 | 修改人 | 说明 |
|------|------|--------|------|
| 2026-12-22 | v0.1 | 待定 | 创建骨架 |
| 2026-12-22 | v0.2 | 技术文档阶段 | 按实测接口补齐架构、改动点、接口、数据模型、测试与 `tests/be.py` |
| 2026-12-23 | v0.3 | 技术文档阶段 | §4.2 补列 `features_v08.go`（mock 升级保留非空昵称）与 `repo/user/auth.go`（`MethodsByUserID` 供 `/me` bindings）及影响面 |
