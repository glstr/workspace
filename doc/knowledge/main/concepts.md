# 整体概念定义

本文件收录跨产品项目的总概念。领域专有概念写在对应 `domain/<项目>/<主题>/` 下，不在此重复展开。

## 1. 产品项目

| 概念 | 含义 |
|------|------|
| snow_world | 作品墙门户及附属工具能力（手账、AI 工作台、数据展示、情报等） |
| drama | 内容分发 / 制作 / 变现（walker、operations、maker、seller） |
| minigame | 小游戏产品线（含微信小游戏与 `minigame/` 工程） |

## 2. 仓库落点（总览）

| 概念 | 含义 |
|------|------|
| front_end | Web 前端工程根 |
| back_end | Go 后端工程根（application / projects / infra） |
| ios_app | 原生 iOS 工程根 |
| doc/knowledge | 知识库：main / base / domain；自身规范是根目录 spec-knowledge.md |
| doc/rd | 需求四件套，不按知识库正文目录归类 |

## 3. 后端总分层（概念）

| 概念 | 含义 |
|------|------|
| application | 可独立启动的 HTTP/进程入口，只做组装与路由 |
| projects | 按业务分类的 handler → service → repo |
| infra | 存储 client、日志、配置等横切能力 |

细则见 [spec-code-packaging.md](../base/spec-code-packaging.md)。模块划分见 [spec-architecture.md](../base/spec-architecture.md)。
