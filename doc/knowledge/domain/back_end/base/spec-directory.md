# back_end 目录规范

本文规定 `futty_golang/back_end/` 内部的目录。顶级目录规则见 [spec-directory-structure.md](../../../main/spec-directory-structure.md)。`application`、`projects`、`infra` 之间怎么分层、怎么依赖，只看 [spec-code-packaging.md](./spec-code-packaging.md)。本文不复述分层细则。

下文路径都相对 `futty_golang/back_end/`。

## 1. 目录

```
back_end/
├── main.go / go.mod / go.sum
├── actions/                 # CLI action 与进程级 init
├── conf/                    # 配置文件
│   ├── snow.conf
│   └── nginx_conf/
├── application/<server>/    # 每个独立 Server 一个目录
├── projects/<project>/      # 每个业务一个目录：handler / service / repo
└── infra/                   # db cache rpc sqlkit models utils logger context global
```

**表 1：back_end 子目录**

| 目录 | 存放什么 | 不要放 |
|------|----------|--------|
| `actions/` | CLI action、进程级 init；新增 `snow xxx` 子命令在 `main.go` 注册 | 业务逻辑 |
| `conf/` | 主配置 `snow.conf`、Nginx 配置；独立子服务配置放 `conf/<服务名>/` | 密钥明文、运行时数据 |
| `application/` | 独立 Server 的启动、路由、中间件、视图 | 业务 handler、SQL |
| `projects/` | 业务代码，按 `handler/`、`service/`、`repo/` 分层 | 存储 client、跨业务工具 |
| `infra/` | 存储 client、缓存、RPC、日志、配置等基础设施 | 业务状态机 |

- 所有 Go 服务源码放 `back_end/`。
- 禁止新建 `dal/`、顶层扁平 `service/<领域>`，或把业务 handler 放回 `application/`。
- 禁止新建 `back_end/cmd/<tool>/main.go` 独立二进制。工具型命令走 `actions/` + `application/`。
- 禁止在 `back_end/` 顶层新建 `utils/`、`logger/`、`repo/` 等平行目录。
- 启动、运维脚本放 `futty_golang/scripts/`，独立 `.sql` 放 `futty_golang/sql/`。

新增配置项时，同时改 `infra/global/config.go` 的结构体和 `conf/snow.conf` 示例。

## 2. 新增 Go 文件放置

**表 2：新增内容落点**

| 新增内容 | 落点 |
|----------|------|
| 独立 Server 启停、路由、中间件、views | `application/<server>/` |
| 业务流程编排 | `projects/<project>/handler/<领域>/` |
| 业务逻辑 | `projects/<project>/service/<领域>/` |
| 业务对象存储 | `projects/<project>/repo/<领域>/` |
| 持久化存储 client | `infra/db/<名称>/` |
| 缓存 | `infra/cache/` |
| 三方 RPC | `infra/rpc/<名称>/` |
| 跨领域通用工具函数 | `infra/utils/` |
| 全局配置、全局客户端 | `infra/global/` |
| 请求上下文、日志聚合 | `infra/context/` |
| 日志封装 | `infra/logger/` |
| CLI 子命令 | `actions/` + `application/<工具名>/` |

`projects/<project>` 与 `doc/rd/<分类>/` 同名。某个领域若有自己的分包专页，按专页执行，例如 [drama_walker 代码分包规范](../drama/drama_walker/base/spec-code-packaging.md)。

## 3. 落盘路径表（机器可读）

[spec-directory-structure.md](../../../main/spec-directory-structure.md) §7.1 的下级路径表。Delivery CLI 检查 `code=` 时，`futty_golang/back_end/` 下的路径还必须落在本表某一行下。格式同 §7.1：每行写全路径，以 `/` 结尾表示目录前缀，否则表示单个文件。

**表 3：back_end 落盘路径表**

| 落点 | 说明 |
|------|------|
| `futty_golang/back_end/actions/` | CLI action 与进程级 init |
| `futty_golang/back_end/application/` | 独立 Server |
| `futty_golang/back_end/conf/` | 配置文件 |
| `futty_golang/back_end/infra/` | 基础设施 |
| `futty_golang/back_end/projects/` | 业务代码 |
| `futty_golang/back_end/main.go` | 进程入口 |
| `futty_golang/back_end/go.mod` | Go 模块 |
| `futty_golang/back_end/go.sum` | Go 依赖校验 |

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| application | `application/<server>/` | 独立 Server 的进程入口与路由组装 |
| project | `projects/<project>/` | 一块独立业务，内含 handler / service / repo |
| infra | `infra/` | 与业务无关的基础设施与横切包 |
| action | `actions/` | `snow` 命令的子命令实现与进程级初始化 |
