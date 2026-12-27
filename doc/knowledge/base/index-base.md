# base 索引

**base**：跨端、不属于任何一个子域的项目级规范与清单。目录规范和项目工作流见 [main](../main/index-main.md)。只对某一端或某个子域生效的规范和清单放在 [domain](../domain/index-domain.md) 对应子域的 `base/`：后端架构、分包、接口协议、数据规范在 `domain/back_end/base/`，各端目录规范在 `domain/<端>/base/spec-directory.md`。读取顺序以 [index-knowledge.md](../index-knowledge.md) 为准。

## 文件

| 文件 | 描述 | 使用场景 |
|------|------|----------|
| [manifest-codebase.md](./manifest-codebase.md) | 项目范围、顶层代码目录与服务端口 | 查项目有哪些顶层目录、各服务端口时读；增删顶层目录或端口后更新 |
| [spec-directory-scripts.md](./spec-directory-scripts.md) | `futty_golang/scripts/` 的脚本落点与命名 | 在 `futty_golang/scripts/` 新增脚本之前读 |
| [spec-skill.md](./spec-skill.md) | Skill L0/L1/L2 与校验脚本 | 新建或修改 `agents/skills/` 下的 Skill 之前读 |
