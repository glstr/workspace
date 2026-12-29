---
name: "local-deployer"
description: "在本地部署和启动项目所有服务（后端API、前端、MySQL、ES/Kibana）。Invoke when user asks to start/deploy/run services locally or troubleshoot service startup."
---

# Local Deployer

所有启动、停止、状态和环境检查都走 `futty_golang/scripts/start_all.sh`，不要手拼零散命令。脚本起不来时先跑 `doctor`，再按 §2 排查表处理。

workspace 根执行时写 `futty_golang/scripts/start_all.sh`；进入 `futty_golang/` 后写 `scripts/start_all.sh`。

## 1. 命令速查

| 命令 | 作用 |
|------|------|
| `start_all.sh start` | 一键启动：snow + drama_walker/maker/seller/operations API + walker/ops 前端 |
| `start_all.sh start --rebuild` | 启动前强制重编后端（代码改动后用） |
| `start_all.sh start --rebuild --restart` | 重编后端，已在运行的 5 个后端 API（snow、drama_walker/maker/seller/operations）先停再启动，drama_operations 前端（:5175）也会重启；snow 前端（:5173）和 drama_walker 前端（:5174）已在运行就保留不动。后端只认第二个参数的 `--restart`，drama_operations 前端第一、二个参数都认，另外两个前端只认第一个参数。单写 `start --restart` 只重启三个前端；全部服务都要重启用 `restart` |
| `start_all.sh start-be` / `start-fe` | 只启 snow 后端 / snow 前端 |
| `start_all.sh start-ch` | 只启 drama_walker API :8883 + 用户端 :5174 |
| `start_all.sh stop` | 停止全部服务 |
| `start_all.sh stop-be` / `stop-fe` / `stop-ch` | 单独停 snow 后端 / snow 前端 / drama_walker |
| `start_all.sh restart` | 全量停止后再启动 |
| `start_all.sh rebuild` | 重编后端二进制并重启全部服务 |
| `start_all.sh status` | 各服务端口、PID、快速访问链接 |
| `start_all.sh health` | 健康检查（snow、drama_* API、Vite 前端） |
| `start_all.sh doctor` | 环境自检：Go 版本对照 `back_end/go.mod`、Node ≥ 18 与 npm、9 个服务端口是否被本项目以外的进程占用、`conf/snow.conf` 与三个前端 `package.json`、脚本执行权限与 `bash -n`、`bin/` `log/` 可写。逐项 `[PASS]`/`[FAIL]`，末行汇总，有不通过退出码 1；不启停服务 |
| `start_all.sh logs be` / `fe` / `ch-be` / `ch-fe` / `maker` / `seller` | 实时跟踪对应日志；不带参数看各日志末 5 行 |
| `start_all.sh -h` | 完整帮助 |

要点：

- 前后端都用双 fork + `setsid` 脱离终端，命令正常结束即可；不要用后台 shell 把 Vite 挂在 Agent 会话里。
- `bin/snow` 已存在时直接复用，代码改了要加 `--rebuild`。
- 健康检查用 `curl --noproxy '*'` 打 `127.0.0.1`，本机有 `http_proxy` 也不受影响。
- pprof（:8764）起不来只告警，不影响主服务。
- drama_walker 要真实 Google 登录时，启动前 export `DRAMA_WALKER_GOOGLE_CLIENT_ID` 与 `VITE_GOOGLE_CLIENT_ID`（同一 Client ID），或放在 workspace 根 `.local/google-oauth.env`，脚本会自动加载。

### 1.1 服务与端口

| 服务 | 端口 | 启动方式 | 日志 |
|------|------|----------|------|
| snow HTTP API | 8882 | `start-be` 或 `start` | `log/snow_backend.log` |
| pprof | 8764 | 随 snow | 同上 |
| snow 前端（Vite） | 5173 | `start-fe` 或 `start` | `log/snow_frontend.log` |
| drama_walker API | 8883 | `start-ch` 或 `start` | `log/drama_walker_backend.log` |
| drama_maker API | 8884 | `start` | `log/drama_maker_backend.log` |
| drama_seller API | 8885 | `start` | `log/drama_seller_backend.log` |
| drama_operations API | 8886 | `start` | `log/drama_operations_backend.log` |
| drama_walker 前端 | 5174 | `start-ch` 或 `start` | `log/drama_walker_frontend.log` |
| drama_operations 前端 | 5175 | `start` | `log/drama_operations_frontend.log` |
| MySQL | 3306 | 外部（Docker / brew），见 §2 | — |
| Elasticsearch / Kibana | 9200 / 5601 | 外部（Docker） | — |

业务聚合日志在 `log/rdguard_go.log`。

### 1.2 交付工作流里的 `deploy_local=`

自动化测试段在 `workflow.env` 写 `deploy_local=`，直接复用本脚本：先停本需求的服务，再 `start-* --rebuild` 重编并启动，然后编译前端。例：

```text
deploy_local=bash futty_golang/scripts/start_all.sh stop-ch; bash futty_golang/scripts/start_all.sh start-ch --rebuild && npm --prefix futty_golang/front_end/drama_walker run build
```

`deploy_local=` 失败时先跑 `bash futty_golang/scripts/start_all.sh doctor`，按 `[FAIL]` 行处理后再重跑。

## 2. 排查表

先跑 `doctor`。`[FAIL]` 行已指明缺什么时直接处理；全部 `[PASS]` 仍起不来，再按下表查日志。

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| `doctor` 报 `go` 低于 `go.mod` 或找不到 `node`/`npm` | 本机工具链版本不够或不在 PATH | 升级或把工具加进 PATH 后重跑 `doctor` |
| `doctor` 报「端口 N 被 X 占用，不是本项目服务」 | 其他进程占了服务端口 | 确认 X 可以停再停掉，或改用其他机器；不要直接杀未知进程 |
| `doctor` 报端口被本项目服务占用，启动却跳过 | 旧进程仍在 | `restart`（全部先停再启，脚本按端口杀进程组）；重编并重启 5 个后端用 `start --rebuild --restart`，它会连带重启 drama_operations 前端，snow 和 drama_walker 前端保留 |
| `doctor` 报脚本没有执行权限 | 权限丢失 | `chmod +x futty_golang/scripts/start_all.sh` |
| `doctor` 报配置文件不可读 | `conf/snow.conf` 缺失，或前端工程没拉全 | 补齐配置或子模块后重跑 |
| `start` 后 `status` 显示已停止 | 进程启动后立刻 panic | `logs be` 看堆栈，修复后 `rebuild` |
| `panic: listen tcp :8764: bind` 连带 HTTP 退出 | 旧版 `initPprof` 用了 `panic(err)` | `restart` 清端口；确认 `back_end/actions/httpserver.go` 已改为 `logger.Warn(...)` 后 `rebuild` |
| `go build` 报 `undefined: logger.Warnf` | 本项目 logger 只有 `Warn(format, v...)` | `Warnf` 改成 `Warn` 后 `rebuild` |
| `./bin/snow: No such file or directory` | 当前目录不是 `futty_golang/` | 用脚本启动（脚本内部切到项目根） |
| MySQL 1045 / 1049 | 库或用户不存在 | 启动 MySQL：`docker run --name snow-mysql -d -p 3306:3306 -e MYSQL_ROOT_PASSWORD=301025 -e MYSQL_DATABASE=snow -e MYSQL_USER=snow -e MYSQL_PASSWORD=301025 mysql:8.0 --character-set-server=utf8mb3 --collation-server=utf8mb3_general_ci`；建表见 `doc/knowledge/domain/back_end/base/spec-db-schema.md` |
| ES / Kibana 页面空白 | 9200 / 5601 没起 | 用 Docker 起 `elasticsearch:8.13.4`（`discovery.type=single-node`、`xpack.security.enabled=false`）和 `kibana:8.13.4` |
| Kibana iframe 报 Refused | X-Frame-Options | Kibana `server.customResponseHeaders` 去掉 `X-Frame-Options` |
| `/snow/chat` 500 | `GEMINI_API_KEY` 无效或无网络 | export 正确的 key 后 `restart` |
| `/snow/router/trace` 报错 | ICMP raw socket 需要权限 | macOS/Linux 用 `sudo` 单独启动 |
| Vite 页面 HMR 不更新 | 旧进程残留 | `restart` |
| 前端 `npm install` 失败 | Node 版本低或 `package.json` 改了 | `doctor` 看 Node 版本；脚本 `start-fe`/`start-ch` 会自动补装依赖 |
| 测试返回体全空 | 请求走了代理，或服务没在测试端口监听 | `status` 核对端口；用 `curl --noproxy '*'` 复现 |
