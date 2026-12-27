# 变现领域（monetize）代码清单

用户侧钱包/VIP、金币与剩余集打包解锁、付费墙与活动列表、结账与 mock 确认。代码路径相对 `futty_golang/`。

## 1. 边界

- **属于本领域**：用户侧读模型与结账。
- **不属于本领域**：商品 CRUD / 模板写配置见 [drama_operations](../../../drama_operations/index-domain-back_end-drama-drama_operations.md)。接口见 [manifest-api.md](./manifest-api.md)。

## 2. 目录清单

| 路径 | 说明 |
|------|------|
| `back_end/projects/drama_walker/monetize/handler/` | 流程编排 |
| `back_end/projects/drama_walker/monetize/service/` | `WalletService`、`OrderService`、`PaywallStrategy` |
| `back_end/projects/drama_walker/monetize/repo/model/` | Wallet、Ledger、VIP、Unlock、Order、Sku |
| `back_end/projects/drama_walker/internal/account` | 内存事务（共用） |
