# RD006 设备注册与登录 - 技术设计

> 对应需求：[requirement.md](./requirement.md)
> 状态：`草稿`
> 覆盖功能：F01 F02 F03 F04

## 1. 技术卡片

| 字段 | 内容 |
|------|------|
| RD | RD006 |
| 技术负责人 | 待定 |
| 日期 | 2026-12-13 |
| 范围 | 只做设备注册、游客登录、Google/Meta 绑定、token 刷新 |

## 2. 需求映射

| 功能 | 落点 |
|------|------|
| F01 | `POST /drama_walker/device/register` |
| F02 | `POST /drama_walker/auth/guest` |
| F03 | `POST /drama_walker/auth/oauth/google` 与 `POST /drama_walker/auth/oauth/meta` |
| F04 | 登录响应 Set-Cookie；`POST /drama_walker/auth/refresh` |

## 3. 整体架构

浏览器把设备唯一标识交给 drama_walker HTTP，用户领域写入设备、用户和会话，cookie 带回 token。

```mermaid
flowchart TD
  FE[drama_walker 前端] --> API[application/drama_walker 路由]
  API --> H[projects/drama_walker/handler/user]
  H --> S[projects/drama_walker/service/user]
  S --> R[projects/drama_walker/repo/user]
  R --> DB[(MySQL)]
  S --> G[Google tokeninfo]
  S --> M[Meta debug_token]
```

### 3.1 功能流程时序图

```mermaid
sequenceDiagram
  participant FE as 前端
  participant API as handler/user
  participant S as service/user
  FE->>API: 设备注册 fingerprint/country/os/app_ver
  API->>S: 生成或返回 device_id
  S-->>FE: device_id
  FE->>API: 游客登录 device_id
  API->>S: 按设备取或创建 userID
  S-->>FE: Set-Cookie token 与 refresh_token
  FE->>API: 绑定 Google 或 Meta
  API->>S: 校验三方令牌并升级账号类型
  S-->>FE: 同一 userID 与新 token
  FE->>API: token 过期后 refresh
  API->>S: 校验 refresh_token
  S-->>FE: 新 token
```

### 3.2 方案对比

| 方案 | 优点 | 缺点 |
|------|------|------|
| 方案一：继续用 content 内存表，补字段 | 改动小 | 进程重启丢失设备注册时间和会话，刷新无法兑现 |
| 方案二：用户领域独立 MySQL 表 | 设备、账号、token 可追溯，符合 handler/service/repo | 要新增表和迁移 |

优劣：方案一不能满足注册时间与过期刷新。选择方案二。

## 4. 详细设计

功能点 F01、F02、F03、F04 在同一条依赖链上，合成一组。没有与这条链无关的功能点，所以不另拆组。组与组之间独立；本需求只有这一组。

### 4.1 组 1：设备登录

依赖关系：F02 依赖 F01；F03 与 F04 都依赖 F02，彼此不依赖。实现顺序：F01 → F02 →（F03 与 F04 可并行）。落点仍按这个顺序写：表和 repo 服务 F01，service / handler 覆盖整组，F03 与 F04 的路由在 F02 之后注册，登录页放在最后。

| 顺序 | 功能点 | 改动点 | 影响面 | 现有流程 | 现有功能 |
|------|--------|--------|--------|----------|----------|
| 1 | F01 设备注册 | `sql/drama_walker_device_auth.sql` 建四张表；`repo/user/auth.go` 读写设备 | 新增 MySQL 表和设备存储入口 | 无。不改内容浏览、支付、推荐 | 影响现有内存游客与三方演示：设备注册不再读内存表 |
| 2 | F02 游客登录 | `service/user/auth.go`、`handler/user/auth.go` 的游客登录 | 同一设备复用 userID，未注册设备不能登录 | 影响现有游客登录流程 | 影响现有游客登录 |
| 3 | F03 三方绑定 | handler 的 Google / Meta 绑定；`router.go` 注册 oauth/google、oauth/meta | 首次绑定升级账号类型，userID 不变 | 无 | 影响现有游客账号：绑定后 account_type 改变，userID 仍是游客那个 |
| 3 | F04 登录态 | handler 的刷新；`router.go` 注册 auth/refresh；me 改用新 token | 刷新后旧 access token 失效 | 影响现有登录态访问流程 | 影响现有 me |
| 4 | F01–F04 的页面 | `front_end/drama_walker/src/pages/Account.tsx` | 先注册再游客登录，再绑定，token 写入 cookie | 影响现有打开登录页的流程 | 影响现有登录页。内容播放、支付入口不改 |

关键技术细节与风险：

- 业务设备 ID 由服务端生成，不直接把硬件标识当 ID。同一 fingerprint 命中已有行则返回原 device_id。
- 游客 userID 只在该设备还没有用户时创建。再次游客登录复用。
- 首次绑定 Google 或 Meta：若该三方 subject 未被别人占用，把当前游客的 account_type 改为 `google` 或 `meta`，userID 不变。
- 该 subject 已绑定其他 userID 时，登录到已绑定用户，不把两个 userID 合并到新 ID。
- access token 短过期，refresh token 单独保存哈希。刷新成功后旧 access token 失效。
- Google、Meta 的客户端密钥只放配置，不进仓库。校验失败时接口返回明确原因，不升级账号。

## 5. 接口

统一外层：`code`、`msg`、`data`。

### 5.1 设备注册 F01

变更：修改

请求 `POST /drama_walker/device/register`

| 参数 | 说明 |
|------|------|
| fingerprint | 设备唯一标识，必填 |
| country | 国家 |
| os | 操作系统 |
| app_ver | 前端版本 |

请求示例：

```json
{"fingerprint":"hw-abc","country":"US","os":"iOS","app_ver":"1.2.0"}
```

返回参数：`device_id`、`registered_at`、`country`、`os`、`app_ver`。

返回示例：

```json
{"code":0,"msg":"OK","data":{"device_id":"dev_1","registered_at":"2026-12-13T00:00:00Z","country":"US","os":"iOS","app_ver":"1.2.0"}}
```

### 5.2 游客登录 F02

变更：修改

请求 `POST /drama_walker/auth/guest`

| 参数 | 说明 |
|------|------|
| device_id | F01 返回的业务设备 ID |

请求示例：`{"device_id":"dev_1"}`

返回参数：`user_id`、`account_type`、`token`、`refresh_token`、`expire_at`，并 `Set-Cookie: dw_token=<token>`。

返回示例：

```json
{"code":0,"msg":"OK","data":{"user_id":"1001","account_type":"guest","token":"atk","refresh_token":"rtk","expire_at":1734048000}}
```

### 5.3 三方绑定 F03

变更：新增

请求 `POST /drama_walker/auth/oauth/google`

请求 `POST /drama_walker/auth/oauth/meta`

cookie 或 body 带当前游客 token。正向用例的 `id_token` 使用测试令牌 `test-google:<subject>` 或 `test-meta:<subject>`；反向用例使用 `invalid`。

| 参数 | 说明 |
|------|------|
| id_token | 三方返回的令牌 |
| device_id | 当前设备 |

请求示例：`{"id_token":"ya29.example","device_id":"dev_1"}`

返回参数与游客登录相同。首次绑定后 `account_type` 为 `google` 或 `meta`，`user_id` 仍是原游客 ID。

返回示例：

```json
{"code":0,"msg":"OK","data":{"user_id":"1001","account_type":"google","token":"atk2","refresh_token":"rtk2","expire_at":1734048000}}
```

### 5.4 刷新 F04

变更：新增

请求 `POST /drama_walker/auth/refresh`

| 参数 | 说明 |
|------|------|
| refresh_token | 登录时下发的刷新令牌 |

请求示例：`{"refresh_token":"rtk"}`

返回参数：新的 `token`、`refresh_token`、`expire_at`、`user_id`、`device_id`。

返回示例：

```json
{"code":0,"msg":"OK","data":{"user_id":"1001","device_id":"dev_1","token":"atk3","refresh_token":"rtk3","expire_at":1734134400}}
```

过期 access token 再访问登录态接口时返回非 0，`msg` 说明 token 已过期。见 5.5。

### 5.5 登录态访问 F04

变更：修改

请求 `GET /drama_walker/me`

携带有效 cookie `dw_token` 时返回当前用户。cookie 缺失或 token 过期时 `code` 非 0。

## 6. 数据模型

### 6.1 `dw_device`

| 列 | 说明 |
|----|------|
| device_id | 主键，业务设备 ID |
| fingerprint | 唯一索引 |
| country / os / app_ver | 注册时记录 |
| registered_at | 注册时间 |

索引：`PRIMARY KEY(device_id)`，`UNIQUE uk_fingerprint(fingerprint)`。

```sql
SELECT device_id, country, os, app_ver, registered_at
FROM dw_device
WHERE fingerprint = ?;
```

### 6.2 `dw_user`

| 列 | 说明 |
|----|------|
| user_id | 主键 |
| account_type | guest / google / meta |
| device_id | 首次游客登录的设备 |

索引：`PRIMARY KEY(user_id)`，`INDEX idx_device(device_id)`。

```sql
SELECT user_id, account_type, device_id
FROM dw_user
WHERE device_id = ? AND account_type = 'guest';
```

### 6.3 `dw_oauth_bind`

| 列 | 说明 |
|----|------|
| provider | google 或 meta |
| subject | 三方用户标识 |
| user_id | 绑定的 userID |

索引：`UNIQUE uk_provider_subject(provider, subject)`。

```sql
SELECT user_id FROM dw_oauth_bind WHERE provider = ? AND subject = ?;
```

### 6.4 `dw_session`

| 列 | 说明 |
|----|------|
| token_hash / refresh_hash | 只存哈希 |
| user_id / device_id | token 对应的账户与设备 |
| expire_at | access token 过期时间 |

索引：`UNIQUE uk_refresh(refresh_hash)`，`INDEX idx_user(user_id)`。

```sql
SELECT user_id, device_id, expire_at
FROM dw_session
WHERE refresh_hash = ? AND expire_at > ?;
```

## 7. 测试方案

### 7.1 前端测试

用浏览器操作走关键流程，脚本落盘为 `doc/rd/drama_walker/RD006-device-auth/tests/fe.sh`（无头浏览器或等价的页面操作脚本）：

1. 打开登录页。
2. 填入设备唯一标识、国家、操作系统、前端版本并提交注册。
3. 点击游客登录，确认 cookie 出现 `dw_token`。
4. 点击绑定 Google，确认页面仍显示原来的 userID。

### 7.2 后端测试

HTTP 接口测试脚本 `tests/be.py`（Python 3，脚本内有使用说明）。每个新增接口、每个修改接口都有正向 case 和反向 case。标准输出是测试报告：开头总结全部用例（用例总数、通过数、未通过数），后面逐条写名称、测试接口、测试场景、测试预期、请求内容、返回结果、是否通过。没通过时退出码为 1，报告里仍能看到实际响应。

| 用例 | 接口 | 变更 | 方向 | 断言 |
|------|------|------|------|------|
| BE-01 合法指纹注册 | POST /drama_walker/device/register | 修改 | 正向 | code=0，返回 device_id、registered_at、country、os、app_ver |
| BE-02 同一指纹再次注册 | POST /drama_walker/device/register | 修改 | 正向 | code=0，device_id 与 BE-01 相同 |
| BE-03 指纹为空 | POST /drama_walker/device/register | 修改 | 反向 | code 非 0 |
| BE-04 游客登录 | POST /drama_walker/auth/guest | 修改 | 正向 | code=0，返回 user_id、token、refresh_token，Set-Cookie dw_token |
| BE-05 同一设备再次游客登录 | POST /drama_walker/auth/guest | 修改 | 正向 | code=0，user_id 与 BE-04 相同 |
| BE-06 未注册设备登录 | POST /drama_walker/auth/guest | 修改 | 反向 | code 非 0 |
| BE-07 Google 首次绑定 | POST /drama_walker/auth/oauth/google | 新增 | 正向 | code=0，account_type=google，user_id 与 BE-04 相同 |
| BE-08 Google 令牌无效 | POST /drama_walker/auth/oauth/google | 新增 | 反向 | code 非 0 |
| BE-09 Meta 首次绑定 | POST /drama_walker/auth/oauth/meta | 新增 | 正向 | code=0，account_type=meta，user_id 不变 |
| BE-10 Meta 令牌无效 | POST /drama_walker/auth/oauth/meta | 新增 | 反向 | code 非 0 |
| BE-11 刷新 token | POST /drama_walker/auth/refresh | 新增 | 正向 | code=0，返回新的 token、refresh_token |
| BE-12 刷新令牌无效 | POST /drama_walker/auth/refresh | 新增 | 反向 | code 非 0 |
| BE-13 有效 token 访问 me | GET /drama_walker/me | 修改 | 正向 | code=0 |
| BE-14 过期 token 访问 me | GET /drama_walker/me | 修改 | 反向 | code 非 0 |

## 8. 部署就绪

`release=` 只检查 SQL 文件和路由注册存在，不发布生产。
