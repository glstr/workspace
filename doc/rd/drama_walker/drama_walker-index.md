# drama_walker 索引（内容分发 / 变现侧）

> 上级索引：[rd-index.md](../rd-index.md)
> 分类：内容分发与变现（drama_walker）
> 本分类 RD 序号独立从 RD001 递增。
> 商品/广告/画像：**配置在 drama_operations、消费在 walker**。作品墙只保留本分类一个入口。

本分类下共 **9** 个 RD。

- [RD001 商品管理与付费墙](./RD001-product-paywall/) - 在主页提供商品管理和付费墙：单次/订阅商品可售；结账支持 Stripe、PayPal、Apple、Google，到账与订单落库逻辑与 Stripe 一致
  - [rd-RD001-product-paywall-index.md](./RD001-product-paywall/rd-RD001-product-paywall-index.md)
  - [requirement.md 需求文档](./RD001-product-paywall/requirement.md)
  - [tech-design.md 技术设计](./RD001-product-paywall/tech-design.md)
  - [progress.md 进度](./RD001-product-paywall/progress.md)
  - [test-cases.md 测试 Case](./RD001-product-paywall/test-cases.md)
- [RD002 drama_walker](./RD002-drama-walker/) - 面向普通用户的内容应用。短剧按「免费钩子 → 竖屏连播 → 集内付费墙 → 金币解锁或 VIP 畅看 → 签到回币」闭环；补齐游客升级、可配置分发/变现、搜索高亮、激励会员与运营筛选
  - [rd-RD002-drama-walker-index.md](./RD002-drama-walker/rd-RD002-drama-walker-index.md)
  - [requirement.md 需求文档](./RD002-drama-walker/requirement.md)
  - [tech-design.md 技术设计](./RD002-drama-walker/tech-design.md)
  - [progress.md 进度](./RD002-drama-walker/progress.md)
  - [test-cases.md 测试 Case](./RD002-drama-walker/test-cases.md)
- [RD003 广告对接平台](./RD003-ad-network-platform/) - 对接 Meta、TikTok 等多个媒体广告方，在统一平台查看各广告收益数据
  - [rd-RD003-ad-network-platform-index.md](./RD003-ad-network-platform/rd-RD003-ad-network-platform-index.md)
  - [requirement.md 需求文档](./RD003-ad-network-platform/requirement.md)
  - [tech-design.md 技术设计](./RD003-ad-network-platform/tech-design.md)
  - [progress.md 进度](./RD003-ad-network-platform/progress.md)
  - [test-cases.md 测试 Case](./RD003-ad-network-platform/test-cases.md)
- [RD004 简易推荐系统](./RD004-simple-recommender/) - 做一套能演示完整闭环的简易推荐：首页猜你喜欢、详情看了又看，结果随点击、喜欢和不感兴趣变化
  - [rd-RD004-simple-recommender-index.md](./RD004-simple-recommender/rd-RD004-simple-recommender-index.md)
  - [requirement.md 需求文档](./RD004-simple-recommender/requirement.md)
  - [tech-design.md 技术设计](./RD004-simple-recommender/tech-design.md)
  - [progress.md 进度](./RD004-simple-recommender/progress.md)
  - [test-cases.md 测试 Case](./RD004-simple-recommender/test-cases.md)
- [RD005 用户画像](./RD005-user-portrait/) - 用档案、行为、规则标签和手工标签看清单个用户，并按这些条件保存人群
  - [rd-RD005-user-portrait-index.md](./RD005-user-portrait/rd-RD005-user-portrait-index.md)
  - [requirement.md 需求文档](./RD005-user-portrait/requirement.md)
  - [tech-design.md 技术设计](./RD005-user-portrait/tech-design.md)
  - [progress.md 进度](./RD005-user-portrait/progress.md)
  - [test-cases.md 测试 Case](./RD005-user-portrait/test-cases.md)
- [RD006 设备注册与登录](./RD006-device-auth/) - 用户领域：设备唯一标识登记业务设备 ID；游客登录；Google/Meta 绑定且 userID 不变；cookie token 与 refresh
  - [rd-RD006-device-auth-index.md](./RD006-device-auth/rd-RD006-device-auth-index.md)
  - [requirement.md 需求文档](./RD006-device-auth/requirement.md)
  - [tech-design.md 技术设计](./RD006-device-auth/tech-design.md)
  - [progress.md 进度](./RD006-device-auth/progress.md)
- [RD007 接入真实谷歌登录](./RD007-google-login/) - 在 RD006 游客绑定 Google 的基础上，后端真实校验 Google `id_token`，前端账号页接入真实 Google 登录按钮
  - [rd-RD007-google-login-index.md](./RD007-google-login/rd-RD007-google-login-index.md)
  - [requirement.md 需求文档](./RD007-google-login/requirement.md)
  - [tech-design.md 技术设计](./RD007-google-login/tech-design.md)
  - [progress.md 进度](./RD007-google-login/progress.md)
  - [test-cases.md 测试 Case](./RD007-google-login/test-cases.md)
- [RD008 个人中心重构](./RD008-profile-refactor/) - 把个人中心改成用户卡片、资产区、功能宫格、账号区和设置入口，并新增编辑资料与独立设置页
  - [rd-RD008-profile-refactor-index.md](./RD008-profile-refactor/rd-RD008-profile-refactor-index.md)
  - [requirement.md 需求文档](./RD008-profile-refactor/requirement.md)
  - [tech-design.md 技术设计](./RD008-profile-refactor/tech-design.md)
  - [progress.md 进度](./RD008-profile-refactor/progress.md)
  - [test-cases.md 测试 Case](./RD008-profile-refactor/test-cases.md)
- [RD009 首页重构](./RD009-home-refactor/) - 把首页收成居中站名介绍、搜索框和内容区；内容区默认 1 个 popular 3×3 banner，其下 you may also like 两列无限下拉
  - [rd-RD009-home-refactor-index.md](./RD009-home-refactor/rd-RD009-home-refactor-index.md)
  - [requirement.md 需求文档](./RD009-home-refactor/requirement.md)
  - [tech-design.md 技术设计](./RD009-home-refactor/tech-design.md)
  - [progress.md 进度](./RD009-home-refactor/progress.md)
  - [test-cases.md 测试 Case](./RD009-home-refactor/test-cases.md)
