# RD006 测试 Case

改动点对现有功能的影响：设备注册、游客登录和 `/me` 的返回改为 `code`/`msg`/`data`。现有流程里首页仍先注册设备再取游客令牌；历史、钱包、收藏继续使用同一枚 bearer。账密登录和 oauth mock 保持原路径。

后端 HTTP 用例见 tech-design「后端测试」BE-01 至 BE-14。前端浏览器操作见 tech-design「前端测试」。
