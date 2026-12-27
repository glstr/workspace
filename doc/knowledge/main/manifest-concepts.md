# 整体概念清单

本文件收录跨产品项目的总概念。领域专有概念写在对应 `domain/<代码端>/<产品线>/<主题>/` 下，不在此重复展开。

## 1. 产品项目

| 概念 | 含义 |
|------|------|
| snow_world | 作品墙门户及附属工具能力（手账、AI 工作台、数据展示、情报等） |
| drama | 内容分发 / 制作 / 变现（walker、operations、maker、seller） |
| minigame | 小游戏产品线（含微信小游戏与 `minigame/` 工程） |

领域怎么按代码端和产品线划分，见 [manifest-domain.md](./manifest-domain.md)。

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

细则见 [spec-code-packaging.md](../domain/back_end/base/spec-code-packaging.md)。模块划分见 [back_end 代码清单](../domain/back_end/base/manifest-codebase.md)，分层见 [spec-architecture.md](../domain/back_end/base/spec-architecture.md)。

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 产品项目 | snow_world / drama / minigame | 仓库里互不混写的三条产品线 |
| 后端总分层 | application / projects / infra | 后端从入口、业务到横切能力的三层划分 |
| 概念清单 | `manifest-concepts.md` | 某一范围里共用概念的清单正文 |
