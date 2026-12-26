# domain/snow_world/common 清单

本方向是 `domain/snow_world/common`。目录索引见 [index-domain-snow_world-common.md](./index-domain-snow_world-common.md)。

## 清单
- [overview-common.md](./overview-common.md) - 分类总体设计
- [llm.md](./llm.md) - 大模型/聊天子主题（原 domain/llm）
- [router.md](./router.md) - 路由追踪/网络工具（原 domain/router）
- [video.md](./video.md) - 视频资源（原 domain/video）
- [file.md](./file.md) - 文件上传下载（原 domain/file）
- [cmd.md](./cmd.md) - 命令执行（原 domain/cmd）
- [debug.md](./debug.md) - 通用调试（原 domain/debug）

## 引用目录
- `back_end/projects/common/` - media/video/chat/cmd/debug/router/svcerr 等
- `back_end/infra/` - db/cache/rpc（含 llm）等横切
- `application/snow_world/` - 多数 common 路由仍挂 snow :8882
