# drama_walker 代码分包规范

> 约束 drama_walker 后端的领域名、命名和对象。读者是写该服务 Go 代码的人。同步日期：2026-12-13。层序和目录形态遵守 [架构规范](../../../base/spec-architecture.md) §1，以及 [后端代码分包规范](../../../base/spec-code-packaging.md)。本文不另起一套目录。未写明的条款继承项目代码分包规范。
>
> 新文件落在 `projects/drama_walker/{handler,service,repo}/<领域>/`。存量若仍是「领域目录套 handler/service/repo」，不作为新文件的样板。用户、钱包、激励的写操作仍共用 `internal/account` 的一把内存锁；领域 service 是 handler 的入口。推荐库的存储对象是 `Memory*`（JSON 文件），内容目录的业务对象在 `repo/content/model`。接入 MySQL 时再增加 `Mysql*` 与 dal 转换，不在内存实现上预置空的 Mysql 类型。

代码根目录：`back_end/projects/drama_walker/`。进程与路由仍在 `back_end/application/drama_walker/`，不在领域目录里写启停和路由注册。

## 1. 领域目录

四个领域各自独立，目录名固定为 `content`、`growth`、`user`、`monetize`。它们放在 `handler`、`service`、`repo` 里面，不反过来把这三层套进领域目录。

```
projects/drama_walker/
├── handler/
│   ├── content/
│   ├── growth/
│   ├── user/
│   └── monetize/
├── service/
│   ├── content/
│   ├── growth/
│   ├── user/
│   └── monetize/
└── repo/
    ├── content/
    │   ├── model/
    │   └── dal/
    │       ├── rpc/
    │       └── db/
    ├── growth/
    ├── user/
    └── monetize/
```

无业务含义的工具放 `infra/utils`。领域常量与配置放在对应 `service/<领域>/` 内，不再单开与 handler/service/repo 并列的 `utils`、`conf`、`const` 根目录。

**表 1：四个领域**

| 领域 | 目录 | 职责 |
|------|------|------|
| 内容 | `content/` | 目录、搜索、播放、首页与 Tab 只读配置 |
| 增长 | `growth/` | 签到、任务、激励、推荐 |
| 用户 | `user/` | 设备、鉴权、资料、历史、收藏 |
| 变现 | `monetize/` | 钱包、会员、解锁、付费墙、用户侧结账 |

领域边界与路由见各领域 `base/` 的 `manifest-codebase.md` 与 `manifest-api.md`。跨领域调用走对方的 `service`，不 import 对方的 `repo` 或 `dal`。

**表 2：领域内目录职责**

| 目录 | 职责 | 禁止 |
|------|------|------|
| `handler/` | 接口入口：校验参数、编排 service、封装返回 | 业务规则、访问存储、import `repo` / `dal` |
| `service/` | 原子业务逻辑，供组合复用 | 绑 HTTP 参数、直接访问 `dal`、把 Gin Context 当业务入参 |
| `repo/` | 业务对象的增删改查；对上只暴露业务对象 | HTTP、业务编排、在接口签名中出现存储对象 |
| `repo/model/` | 业务对象与存储对象的定义 | 访问数据库或 RPC |
| `repo/dal/db/` | 按存储对象访问数据库，并做对象转换 | 业务规则 |
| `repo/dal/rpc/` | 请求 RPC，并做对象转换 | 业务规则 |
| `infra/utils` | 无业务含义的工具函数 | 按实体、订单、付费等业务条件分支 |
| `service/<领域>/` 内的配置 | 本领域配置的结构与读取 | 业务流程；不单开顶层 `conf/` |
| `service/<领域>/` 内的常量 | 本领域常量 | 函数逻辑；不单开顶层 `const/` |

常量与配置和领域 service 同包，文件名不要用 Go 关键字 `const`。

**图 1：分层**

```mermaid
flowchart TB
  H["handler / 领域"]
  S["service / 领域"]
  R["repo / 领域"]
  M[model]
  DB[dal/db]
  RPC[dal/rpc]
  U[infra/utils]
  H --> S --> R
  R --> DB
  R --> RPC
  DB --> M
  RPC --> M
  H -.-> U
  S -.-> U
```

依赖只向下。`handler` 只到达 `service`。`service` 只依赖 `repo` 接口。具体落 MySQL 还是 RPC，由工厂注入的 `dal` 实现决定。连接与 SDK 仍用 `back_end/infra/` 的 client，领域 `dal` 不自行新建驱动。

## 2. handler

每个 handler 函数按同一顺序执行，缺步视为未完成。

**图 2：handler 处理顺序**

```mermaid
flowchart TD
  Start([请求进入]) --> Check[校验接口参数]
  Check --> Valid{参数合法?}
  Valid -->|否| Bad[封装参数错误并返回]
  Valid -->|是| Call[按顺序调用 service]
  Call --> Ok{业务成功?}
  Ok -->|否| Biz[封装业务错误并返回]
  Ok -->|是| Wrap[封装成功结果并返回]
  Bad --> End([结束])
  Biz --> End
  Wrap --> End
```

校验失败直接返回，不调用 service。业务规则放在 service：handler 只决定调用哪些 service、以什么顺序调用。同一组规则会被多个接口复用时，抽成 `xxxStrategy`，不在多个 handler 里复制调用序列。

handler 通过启动时注入好依赖的 service 工厂取得 service，不在函数内 new 存储实现。

## 3. service

service 的方法保持原子：一个方法做一件可单独复用的业务动作。组合发生在调用方，而不是在一个方法里塞进整条跨实体流程。

**表 3：两类 service**

| 类型 | 命名 | 何时使用 | 调用方式 |
|------|------|----------|----------|
| 有实体 | `xxxService`，xxx 为实体名，如 `UserService` | 操作围绕一个业务实体 | 先构造该实体，再把实体交给对应 Service |
| 无实体 | `xxxStrategy`，xxx 为规则组合名，如 `PaywallStrategy` | 多条规则的组合，没有单一实体 | 直接调用 Strategy；内部只组合已有原子 Service |

有实体时，Service 绑定的是这次要操作的那个实体，不在方法内部再 new 出另一个聚合根来承担本实体的职责。

```go
user := model.NewUser(...)
err := userSvcFactory.New(user).Register(ctx)
```

只有一种实现时，使用具体类型。一种 service 存在多种实现时，把该 service 声明为 interface，调用方只依赖接口，由工厂返回具体实现。

**图 3：取得 service**

```mermaid
flowchart TD
  Start([需要 service]) --> Multi{存在多种实现?}
  Multi -->|否| Concrete[使用具体的 xxxService 或 xxxStrategy]
  Multi -->|是| Iface[声明为 interface]
  Iface --> Factory[工厂按配置或场景选择实现]
  Factory --> Impl[返回具体实现]
  Concrete --> End([调用原子方法])
  Impl --> End
```

工厂是唯一选择实现的位置。调用方不按存储类型或活动类型自行分支 new。

## 4. repo

repo 对上是业务对象的增删改查。`model` 同时定义业务对象和存储对象，二者不能混用。

**表 4：业务对象与存储对象**

|  | 业务对象 | 存储对象 |
|--|----------|----------|
| 命名 | 无存储前缀，如 `User` | 以存储类型开头，如 `MysqlUser` |
| 定义位置 | `repo/model/` | `repo/model/` |
| 谁可以看见 | service、repo 接口 | 仅 `model` 与对应 `dal` |
| 转换 | — | 写入前由业务对象转成存储对象；读出后转回业务对象 |

**图 4：对象与仓储关系**

```mermaid
classDiagram
  class User {
    业务对象
  }
  class MysqlUser {
    存储对象
  }
  class UserRepo {
    <<interface>>
    Save(User)
    Get() User
  }
  class MysqlUserDAL {
    访问 MySQL
  }
  UserRepo <|.. MysqlUserDAL
  MysqlUserDAL --> User : 读出后转换
  MysqlUserDAL --> MysqlUser : 写入前转换
```

service 只调用 `UserRepo` 这类接口，签名里只有业务对象。`MysqlUser` 不得出现在 service 或 handler。

使用哪种存储，通过依赖倒置决定：repo 接口不依赖具体数据库或 RPC；`dal/db`、`dal/rpc` 实现该接口；工厂在组装时注入实现。service 不 import `dal`。

**图 5：选择存储实现**

```mermaid
flowchart TD
  Start([service 调用 repo 接口]) --> Pick{工厂按配置选择实现}
  Pick -->|MySQL| DB[dal/db]
  Pick -->|RPC| RPC[dal/rpc]
  Pick -->|无可用实现| Fail[返回配置错误]
  DB --> Conv[业务对象与 MysqlXXX 互转]
  Conv --> Store[(数据库)]
  RPC --> Remote[远端服务]
  Store --> End([返回业务对象或错误])
  Remote --> End
  Fail --> End
```

`dal/db` 负责数据库访问，`dal/rpc` 负责 RPC。新增一种存储时，在 `model` 增加对应存储对象（命名仍为 `<存储><实体>`），在 `dal` 下增加实现，并在工厂登记。不在已有 MySQL 实现里用分支假装支持另一种存储。

## 5. 层间依赖

**表 5：import 约束**

| 从 | 可以依赖 | 禁止依赖 |
|----|----------|----------|
| handler | 本领域 service、utils、const；application 的统一响应 | repo、dal、infra/db、infra/rpc |
| service | 本领域 repo 接口、utils、conf、const；其他领域的 service | handler、dal、存储对象 |
| repo 接口 | model 中的业务对象 | handler、service、dal、存储 SDK |
| dal | repo 接口、model 中的业务对象与存储对象、infra 的 db/rpc client | handler、service |
| utils | 标准库与无业务含义的公共工具 | handler、service、repo、dal |
| conf / const | 标准库 | 业务编排与存储访问 |

## 名词解释

| 名词 | 英文 / 缩写 | 定义 |
|------|-------------|------|
| 领域 | domain | drama_walker 内按业务边界划分的目录，仅 content、growth、user、monetize |
| handler | handler | 接口入口，只做参数校验、service 编排和返回封装 |
| xxxService | entity service | 绑定一个业务实体的原子操作服务，xxx 是实体名 |
| xxxStrategy | strategy | 没有单一实体的规则组合，xxx 是这组规则的名字 |
| 业务对象 | business object | 领域内流转的对象，名称不带 Mysql、Redis 等存储前缀 |
| 存储对象 | storage object | 与一种存储对应的结构，名称以存储类型开头，如 MysqlUser |
| repo | repository | 以业务对象为粒度的增删改查抽象 |
| dal | DAL | 数据访问层，在 repo 下分为 db 与 rpc，负责真实访问和对象转换 |
| 依赖倒置 | DIP | 调用方依赖 repo 接口，具体存储实现由工厂注入 |
| 工厂 | factory | 按配置或场景返回 service 或 repo 的具体实现的唯一入口 |
| utils | utils | 不含业务判断的工具函数 |
| conf | conf | 本领域配置的结构与读取 |
| const | const | 本领域常量所在目录；Go 包名使用 `<领域>const` |
