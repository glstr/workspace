# 用户领域（user）接口清单

挂在 `/drama_walker` 前缀下。协议见 [spec-http-api.md](../../../../base/spec-http-api.md)。

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/device/register` | 设备注册 |
| POST | `/auth/guest` | 游客签发 |
| POST | `/auth/register` `/auth/login` | 账密 |
| POST | `/auth/oauth/mock` | 模拟三方登录 |
| POST | `/auth/logout` | 登出 |
| GET | `/me` | 当前用户 |
| GET/POST | `/history/*` | 历史 |
| GET/POST | `/favorite/*` | 收藏 |
