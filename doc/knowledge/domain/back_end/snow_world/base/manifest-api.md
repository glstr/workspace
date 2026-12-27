# snow_world 接口清单

snow_world 服务（`application/snow_world`，`:8882`）的 HTTP 接口，统一挂在 `/snow/...`。协议、响应格式和中间件见 [spec-http-api.md](../../base/spec-http-api.md)。

## 接口

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| Cmd | POST | `/snow/cmdservice/cmd` | 执行命令服务 |
| Upload | POST | `/snow/file/upload` | 文件上传 |
| Download | POST | `/snow/file/download` | 文件下载 |
| GetVideo | GET | `/snow/get_video` | 获取单个视频资源 |
| GetVideoList | GET | `/snow/get_video_list` | 获取视频列表 |
| GetMaterialList | GET | `/snow/get_material_list` | 获取素材列表 |
| Debug | POST | `/snow/debug` | 通用调试入口 |
| Chat | POST | `/snow/chat` | 与大模型对话 |
| TraceRouter | POST | `/snow/router/trace` | 执行路由追踪 |
| GetRouterInfo | POST | `/snow/router/get` | 获取路由信息或 IP 归属地 |

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 接口清单 | `manifest-api.md` | 某一范围里已登记的 HTTP 接口列表 |
