# 用户领域（user）

## 1. 职责

设备注册、游客/账密/OAuth mock 鉴权、登出、资料（me）、观看历史、收藏。

## 2. 主要路由（`/drama_walker`）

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

## 3. 代码

- `projects/drama_walker/user/handler/`
- `projects/drama_walker/user/service/`（`UserService`）
- `projects/drama_walker/user/repo/model/`（Device、User、Session、History、Favorite）
- 内存事务：`projects/drama_walker/internal/account`
