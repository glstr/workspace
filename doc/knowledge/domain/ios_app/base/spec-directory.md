# ios_app 目录规范

本文规定 `futty_golang/ios_app/` 内部的目录。顶级目录规则见 [spec-directory-structure.md](../../../main/spec-directory-structure.md)。

所有 iOS / Xcode / Swift 工程都放 `ios_app/`，一个工程一个子目录。禁止和 `front_end/` 的 Web 工程混放，禁止新建 `ios/`。

## 1. 现有工程

| 工程 | 说明 |
|------|------|
| `ios_app/cotton_candy/` | 棉花糖家园 |
| `ios_app/snow_baby/` | 宝宝手账 |
| `ios_app/fetal_movement/` | 胎动 |
| `ios_app/gldrama/` | 内容分发客户端 |

## 2. 工程内目录

```
ios_app/<工程名>/
├── <工程名>.xcodeproj
├── <工程名>/               # 源码与资源
├── selftest/              # 自测工程或脚本（可选）
└── README.md              # 工程说明（可选）
```

- 工程名用小写加下划线，与目录名一致。
- 构建、校验脚本放 `futty_golang/scripts/`，例如 `build_fetal_movement.sh`。
- 客户端调用的后端代码在 `back_end/`，知识写在对应 `doc/knowledge/domain/` 子域。
