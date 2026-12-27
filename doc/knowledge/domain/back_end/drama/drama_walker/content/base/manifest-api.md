# 内容领域（content）接口清单

挂在 `/drama_walker` 前缀下。协议见 [spec-http-api.md](../../../../base/spec-http-api.md)。

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 探活 |
| GET | `/catalog/list` `/catalog/detail` | 货架 |
| GET | `/search` | 搜索 |
| GET | `/config/home` `/config/tabs` | 布局只读 |
| POST | `/play/ticket` | 播放票据（校验权益） |
