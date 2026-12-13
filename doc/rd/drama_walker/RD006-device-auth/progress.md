# RD006 进度

总览：F01 2/2，F02 2/2，F03 2/2，F04 2/2。七段门禁 All Passed 后勾选（2026-12-13）。

## 1. 功能 F01 设备注册

- [x] 表 `dw_device` 与按 fingerprint 查询
- [x] `POST /drama_walker/device/register` 返回稳定 device_id，并记下时间、国家、操作系统、前端版本

## 2. 功能 F02 游客登录

- [x] 按 device_id 创建或复用 userID
- [x] 游客登录返回 token，并写入 cookie

## 3. 功能 F03 三方绑定

- [x] Google / Meta 令牌校验与 subject 绑定
- [x] 首次绑定升级账号类型且 userID 不变

## 4. 功能 F04 token 刷新

- [x] access token 过期后拒绝访问
- [x] `POST /drama_walker/auth/refresh` 签发新 token
