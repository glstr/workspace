# 用户领域（user）代码清单

设备注册、游客/账密/OAuth mock 鉴权、登出、资料（me）、观看历史、收藏。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：下表中的用户相关代码。
- **不属于本领域**：钱包与 VIP 见 [monetize](../../monetize/index-domain-back_end-drama-drama_walker-monetize.md)；内存事务由 user、monetize、growth 共用。接口见 [manifest-api.md](./manifest-api.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_walker/user/handler/` | 流程编排 |
| `back_end/projects/drama_walker/user/service/` | `UserService` |
| `back_end/projects/drama_walker/user/repo/model/` | Device、User、Session、History、Favorite |
| `back_end/projects/drama_walker/internal/account` | 内存事务（共用） |
