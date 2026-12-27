# sql 目录规范

本文规定 `futty_golang/sql/` 内部的目录。顶级目录规则见 [spec-directory-structure.md](../../../main/spec-directory-structure.md)。表结构、ORM 约定见 [spec-db-schema.md](./spec-db-schema.md)。

项目的 SQL 文件（DDL、DML、dump）都放 `sql/`。

## 1. 目录

```
sql/
├── snow_schema.sql                 # 主 schema
├── data_collect.sql
└── drama_walker_device_auth.sql
```

- 主 schema 写在 `snow_schema.sql`。单个业务或单次变更可以另起文件，名字写清业务和用途，例如 `drama_walker_device_auth.sql`。
- 文件应可重复执行，建表用 `CREATE TABLE IF NOT EXISTS` 等写法。
- schema 变更不能只改 Go 里的 SQL 字符串，要同步更新 `sql/`。建表、改表走 Skill `mysql-schema-applier`。
- 禁止把独立 `.sql` 放进 `back_end/`、`scripts/` 或 `doc/` 当执行脚本。知识库可以摘录 SQL，源文件仍在 `sql/`。
