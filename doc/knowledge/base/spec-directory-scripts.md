# scripts 目录规范

本文规定 `futty_golang/scripts/` 内部的目录。顶级目录规则见 [spec-directory-structure.md](../main/spec-directory-structure.md)。

所有项目脚本（Shell、Python、Node 等）都放 `scripts/`。禁止散落在 `futty_golang/` 根目录、`back_end/` 或 `front_end/`。

## 1. 目录

```
scripts/
├── *.sh / *.py            # 项目脚本，默认直接放根下
└── <用途>/                # 同一用途的脚本多了再分子目录
```

- 脚本默认放 `scripts/` 根下，例如 `start_all.sh`、`build_backend.sh`、`init_mysql_schema.sh`、`validate_skill.sh`。
- 同一用途的脚本多了，再按用途建子目录，例如 `build/`、`deploy/`、`data-migration/`、`validation/`、`tooling/`。
- SQL 文件不放这里，放 `futty_golang/sql/`。
- 工作流门禁代码不放这里，放 workspace 的 `workflow/`。

## 2. 命名

- 用 `<动作>_<对象>[_<环境>].sh`，例如 `import_images_to_seaweedfs.sh`、`build_fetal_movement.sh`。
- 要直接执行的脚本加可执行权限，首行写 Shebang，例如 `#!/bin/bash`、`#!/usr/bin/env python3`。

## 3. 历史遗留

| 位置 | 现状 | 处理 |
|------|------|------|
| `scripts/pytool/` | 早期 Python 工具和 notebook | 不再新增；迁移需人明确要求 |
| `scripts/sql/` | `snow_schema.sql` 副本 | 以 `futty_golang/sql/` 为准 |
| `scripts/delivery_workflow/` | 只剩 `node_modules` | 门禁代码在 workspace 的 `workflow/` |
