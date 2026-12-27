# 变现领域（monetize）

## 1. 职责

用户侧钱包/VIP、金币与剩余集打包解锁、付费墙与活动列表、结账与 mock 确认。  
商品 CRUD / 模板写配置在 `drama_operations`，本领域消费读模型与用户结账。

## 2. 主要路由（`/drama_walker`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/wallet/balance` `/wallet/ledger` | 余额与流水 |
| GET | `/vip/status` | VIP |
| POST | `/unlock/coin` | 金币解锁 |
| GET/POST | `/unlock/remaining_*` | 剩余集报价/打包解锁 |
| GET | `/paywall/list` `/campaign/list` | 付费墙与活动 |
| POST | `/pay/checkout` `/pay/confirm_mock` | 结账 |

## 3. 代码

- `projects/drama_walker/monetize/handler/`
- `projects/drama_walker/monetize/service/`（`WalletService`、`OrderService`、`PaywallStrategy`）
- `projects/drama_walker/monetize/repo/model/`（Wallet、Ledger、VIP、Unlock、Order、Sku）
- 内存事务：`projects/drama_walker/internal/account`
- 商品模板写配置在 `drama_operations`，本进程只消费用户侧读模型与结账
