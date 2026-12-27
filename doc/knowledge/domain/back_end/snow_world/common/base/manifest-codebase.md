# 跨分类共享（common）后端代码清单

跨业务分类复用的能力：chat/LLM、路由/网络工具、视频、文件、cmd、debug 等。drama 各进程也可复用这里的能力。本目录与 `back_end/projects/common/` 同名对齐，暂无独立的 RD 分类。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表中的后端公共能力。各功能方向的细节见本目录的 `manifest-<方向>.md`。
- **不属于本领域**：各分类自己的业务；对应 Web 工具页见 [front_end/snow_world/common](../../../../front_end/snow_world/common/index-domain-front_end-snow_world-common.md)。接口见 [snow_world 接口清单](../../base/manifest-api.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/common/` | media / video / chat / cmd / debug / router / svcerr 等 |
| `back_end/infra/` | db / cache / rpc（含 llm）等横切 |
| `back_end/application/snow_world/` | 多数 common 路由仍挂 snow `:8882` |

## 3. 功能方向

| 方向 | 清单 |
|------|------|
| cmd | [manifest-cmd.md](./manifest-cmd.md) |
| debug | [manifest-debug.md](./manifest-debug.md) |
| file | [manifest-file.md](./manifest-file.md) |
| llm | [manifest-llm.md](./manifest-llm.md) |
| router | [manifest-router.md](./manifest-router.md) |
| video | [manifest-video.md](./manifest-video.md) |
