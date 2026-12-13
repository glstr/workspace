# RD006 进度

总览：F01 0/2，F02 0/2，F03 0/2，F04 0/2。文档阶段不把功能勾成完成。

## 1. 功能 F01 设备注册

- [ ] 表 `dw_device` 与按 fingerprint 查询
- [ ] `POST /drama_walker/device/register` 返回稳定 device_id，并记下时间、国家、操作系统、前端版本

## 2. 功能 F02 游客登录

- [ ] 按 device_id 创建或复用 userID
- [ ] 游客登录返回 token，并写入 cookie

## 3. 功能 F03 三方绑定

- [ ] Google / Meta 令牌校验与 subject 绑定
- [ ] 首次绑定升级账号类型且 userID 不变

## 4. 功能 F04 token 刷新

- [ ] access token 过期后拒绝访问
- [ ] `POST /drama_walker/auth/refresh` 签发新 token
