# 领域划分清单

本文件列出项目的领域划分。一级领域按代码端划分：`back_end`、`front_end`、`minigame`、`ios_app`。`back_end` 与 `front_end` 再按产品线分成 `drama` 和 `snow_world` 两个子领域。知识库 `domain/` 目录按本划分组织，各子领域的代码细目见对应目录 `base/` 下的 `manifest-codebase.md`。

**图 1：领域划分**

```mermaid
flowchart LR
  Root[领域] --> BE[back_end]
  Root --> FE[front_end]
  Root --> MG[minigame]
  Root --> IOS[ios_app]
  BE --> BD[drama]
  BE --> BS[snow_world]
  FE --> FD[drama]
  FE --> FS[snow_world]
  BD --> D1[drama_maker / drama_operations / drama_seller / drama_walker]
  FD --> D2[drama_maker / drama_operations / drama_seller / drama_walker]
  BS --> S1[snow_world 子领域]
  FS --> S2[snow_world 子领域]
```

## 1. 领域层级

**表 1：领域层级**

| 一级领域 | 二级领域 | 三级领域 |
|----------|----------|----------|
| back_end | drama | drama_maker、drama_operations、drama_seller、drama_walker |
| back_end | snow_world | ai-workbench、baby-journal、common、cotton_candy、data-display、fetal_movement、frontier-intel、portal、snow_baby |
| front_end | drama | drama_maker、drama_operations、drama_seller、drama_walker |
| front_end | snow_world | ai-workbench、baby-journal、common、cotton_candy、data-display、fetal_movement、frontier-intel、portal、snow_baby |
| minigame | — | — |
| ios_app | — | — |

snow_world 的三级领域沿用原有划分。某一端没有对应代码的子领域，不在该端建知识库目录，下表的知识库目录一列写「—」。

## 2. back_end

代码路径相对 `futty_golang/`，知识库目录相对 `doc/knowledge/`。

**表 2：back_end / drama**

| 三级领域 | 代码 | 知识库目录 |
|----------|------|------------|
| drama_maker | `back_end/projects/drama_maker/`、`back_end/application/drama_maker/` | `domain/back_end/drama/drama_maker/` |
| drama_operations | `back_end/projects/drama_operations/`、`back_end/application/drama_operations/` | `domain/back_end/drama/drama_operations/` |
| drama_seller | `back_end/projects/drama_seller/`、`back_end/application/drama_seller/` | `domain/back_end/drama/drama_seller/` |
| drama_walker | `back_end/projects/drama_walker/`（user、content、monetize、growth）、`back_end/application/drama_walker/` | `domain/back_end/drama/drama_walker/` |

**表 3：back_end / snow_world**

| 三级领域 | 代码 | 知识库目录 |
|----------|------|------------|
| ai-workbench | `back_end/projects/ai-workbench/` | `domain/back_end/snow_world/ai-workbench/` |
| baby-journal | `back_end/projects/baby-journal/` | `domain/back_end/snow_world/baby-journal/` |
| common | `back_end/projects/common/` | `domain/back_end/snow_world/common/` |
| cotton_candy | 无独立后端，接口由 baby-journal 提供 | — |
| data-display | `back_end/projects/data-display/` | `domain/back_end/snow_world/data-display/` |
| fetal_movement | 无独立后端 | — |
| frontier-intel | `back_end/projects/frontier-intel/` | `domain/back_end/snow_world/frontier-intel/` |
| portal | `back_end/application/snow_world/`（snow_world 服务入口） | 写在 `domain/back_end/snow_world/base/manifest-codebase.md` |
| snow_baby | 无独立后端，接口由 baby-journal 提供 | — |

## 3. front_end

**表 4：front_end / drama**

| 三级领域 | 代码 | 知识库目录 |
|----------|------|------------|
| drama_maker | `front_end/snow_world/src/pages/` 下的 DramaStudio、InteractiveNovel、InteractiveMap、StoryJokes | `domain/front_end/drama/drama_maker/` |
| drama_operations | `front_end/drama_operations/` | `domain/front_end/drama/drama_operations/` |
| drama_seller | 暂无前端 | — |
| drama_walker | `front_end/drama_walker/` | `domain/front_end/drama/drama_walker/` |

**表 5：front_end / snow_world**

| 三级领域 | 代码 | 知识库目录 |
|----------|------|------------|
| ai-workbench | `front_end/snow_world/src/pages/` 下的 AICodingProjects、AICodingWorkflow、SkillAdmin、SecondBrain | `domain/front_end/snow_world/ai-workbench/` |
| baby-journal | `front_end/snow_world/src/pages/BabyHome/` 等 `/baby/*` 页面 | `domain/front_end/snow_world/baby-journal/` |
| common | `front_end/snow_world/src/pages/` 下的 TraceRouter、Chat | `domain/front_end/snow_world/common/` |
| cotton_candy | 无 Web 前端 | — |
| data-display | `front_end/snow_world/src/pages/` 下的 Material、ESStorage、DataCollect、CodeLayer、ABTest、DataDisplay | `domain/front_end/snow_world/data-display/` |
| fetal_movement | 无 Web 前端 | — |
| frontier-intel | `front_end/snow_world/src/pages/` 下的 TechInfo、IntelRadar | `domain/front_end/snow_world/frontier-intel/` |
| portal | `front_end/snow_world/`（作品墙外壳、首页、分类配置） | `domain/front_end/snow_world/portal/` |
| snow_baby | 无 Web 前端 | — |

## 4. minigame

minigame 下不再分子领域。

**表 6：minigame**

| 内容 | 代码 | 知识库目录 |
|------|------|------------|
| Cocos 小游戏工程 | `minigame/` | `domain/minigame/` |

## 5. ios_app

ios_app 下不再分子领域，一个工程对应一个 App，四个 App 的定位、边界与代码写在 `domain/ios_app/base/manifest-codebase.md`，内容多的 App 另写 `base/manifest-<工程名>.md`。

**表 7：ios_app 工程**

| 工程 | 所属产品线 | 知识库文件 |
|------|------------|------------|
| cotton_candy | snow_world | `domain/ios_app/base/manifest-codebase.md`、`base/manifest-cotton_candy.md` |
| fetal_movement | snow_world | `domain/ios_app/base/manifest-codebase.md` |
| snow_baby | snow_world | `domain/ios_app/base/manifest-codebase.md` |
| gldrama | drama | `domain/ios_app/base/manifest-codebase.md` |

## 6. 待对齐项

**表 8：代码落点与本划分的差异**

| 现状 | 差异 |
|------|------|
| `back_end/projects/wechat-minigame/` 只有 README | 属于 minigame 领域，但代码放在 back_end 下；知识写在 `domain/minigame/` |
| drama_maker 页面在 `front_end/snow_world/` 工程里 | 属于 front_end / drama，但代码在 snow_world 工程；知识写在 `domain/front_end/drama/drama_maker/` |

## 名词解释

| 名词 | 英文/路径 | 一句话定义 |
|------|-----------|------------|
| 一级领域 | back_end / front_end / minigame / ios_app | 按代码端划分的最上层领域 |
| 二级领域 | drama / snow_world | back_end 与 front_end 下按产品线划分的领域 |
| 三级领域 | 例如 drama_walker、baby-journal | 产品线下的具体业务主题 |
| 知识库目录 | `doc/knowledge/domain/...` | 该领域的规范与清单所在目录 |
