# front_end 目录规范

本文规定 `futty_golang/front_end/` 内部的目录。顶级目录规则见 [spec-directory-structure.md](../../../main/spec-directory-structure.md)。

所有 Web 前端工程都放 `front_end/`，一个独立工程一个子目录。禁止在 `futty_golang/` 根目录或其他目录新建前端工程。

## 1. 现有工程

| 工程 | 说明 |
|------|------|
| `front_end/snow_world/` | 作品墙，React + Vite + TS |
| `front_end/drama_walker/` | 内容分发用户端 |
| `front_end/drama_operations/` | 配置后台 |

现有工程保持原名，不平行再造一套。

## 2. 工程内目录

```
front_end/<工程名>/
├── public/                # 浏览器直访的静态资源，不经过打包
│   └── images/
├── src/
│   ├── assets/            # 需要打包的静态资源
│   ├── components/        # 可复用组件
│   ├── pages/             # 路由页面
│   ├── config/            # API baseURL、环境变量映射等配置
│   ├── App.tsx            # 路由配置与根组件
│   └── main.tsx           # 入口
├── index.html
├── vite.config.ts
├── package.json
└── tsconfig.json
```

- 页面放 `src/pages/`，可复用组件放 `src/components/`，配置放 `src/config/`。
- 测试图、素材长期放 workspace 的 `data/`，不堆在 `public/`。
- 禁止在前端工程里放后端 Go、知识库 markdown 和启动运维脚本。

## 3. 新增前端工程

1. 在 `front_end/` 下新建目录，名字用 `<项目代号>` 或 `<产品线>-<用途>`，例如 `snow_world`、`admin-dashboard`。
2. 用脚手架初始化工程，例如 `npm create vite@latest`。
3. 作品墙路由在 [snow_world 前端代码清单](../snow_world/base/manifest-codebase.md) 的前端路由表补充说明；新工程的端口写进 [项目代码清单](../../../base/manifest-codebase.md)。
4. 工程调用后端 API 时，在对应 `doc/knowledge/domain/front_end/<产品线>/<主题>/base/manifest-codebase.md` 里登记页面、边界与关联后端。

## 4. 落盘路径表（机器可读）

[spec-directory-structure.md](../../../main/spec-directory-structure.md) §7.1 的下级路径表。Delivery CLI 检查 `code=` 时，`futty_golang/front_end/` 下的路径还必须落在本表某一行下。新增前端工程时同步加一行。格式同 §7.1。

**front_end 落盘路径表**

| 落点 | 说明 |
|------|------|
| `futty_golang/front_end/snow_world/` | 作品墙 |
| `futty_golang/front_end/drama_walker/` | 内容分发用户端 |
| `futty_golang/front_end/drama_operations/` | 配置后台 |
