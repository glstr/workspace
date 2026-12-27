# 变现领域（monetize）接口清单

挂在 `/drama_walker` 前缀下。协议见 [spec-http-api.md](../../../../base/spec-http-api.md)。

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/wallet/balance` `/wallet/ledger` | 余额与流水 |
| GET | `/vip/status` | VIP |
| POST | `/unlock/coin` | 金币解锁 |
| GET/POST | `/unlock/remaining_*` | 剩余集报价/打包解锁 |
| GET | `/paywall/list` `/campaign/list` | 付费墙与活动 |
| POST | `/pay/checkout` `/pay/confirm_mock` | 结账 |
