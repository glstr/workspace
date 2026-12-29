# minigame 目录规范

本文规定 `futty_golang/minigame/` 内部的目录。顶级目录规则见 [spec-directory-structure.md](../../../main/spec-directory-structure.md)。

`minigame/` 存放小游戏代码。当前是一个 Cocos Creator 3.3.2 工程，可发布微信小游戏。工程说明见 `minigame/README.md`。

## 1. 工程内目录

```
minigame/
├── assets/                # 场景、脚本、资源
│   ├── scene/             # 场景，入口 main.scene
│   └── scripts/           # TS 脚本，按功能分子目录
├── settings/              # 工程设置
├── profiles/              # 编辑器配置
├── .creator/
├── package.json / tsconfig.json
└── README.md
```

- 游戏脚本放 `assets/scripts/<功能>/`，例如 `ui/`、`day/`、`save/`。
- `settings/`、`profiles/`、`.creator/`、`*.meta` 由编辑器维护，不手工改结构。
- 小游戏的后端代码放 `back_end/projects/wechat-minigame/`，素材数据放 workspace 的 `data/game_material/`。
- 要新增第二个小游戏工程时，先问人确定是否改成 `minigame/<工程名>/` 的多工程结构。

## 2. 落盘路径表（机器可读）

[spec-directory-structure.md](../../../main/spec-directory-structure.md) §7.1 的下级路径表。整个 Cocos 工程是一个落点，编辑器维护的文件不再细分。格式同 §7.1。

**minigame 落盘路径表**

| 落点 | 说明 |
|------|------|
| `futty_golang/minigame/` | Cocos Creator 工程 |
