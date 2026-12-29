import fs from 'node:fs'
import path from 'node:path'
import { renderContext } from './context.js'
import { writeAtomic } from './evaluate.js'
import { readMarkdownTable } from './kb.js'
import { WORKFLOW, type RdNewReport } from './types.js'

const CATEGORY_SPEC = path.join('doc', 'knowledge', 'main', 'spec-directory-structure.md')
const SHORT_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const CMD = 'npx --yes tsx workflow/src/cli.ts'

export interface RdNewOptions {
  category: string
  short: string
  title?: string
  no?: string
  summary?: string
  dryRun?: boolean
}

/** spec-directory-structure.md 表 2（rd 分类）：分类-slug → 中文分类。 */
export function rdCategories(root: string): Map<string, string> | null {
  const table = readMarkdownTable(path.join(root, CATEGORY_SPEC), 'rd 分类')
  if (!table) return null
  const slugCol = table.header.indexOf('分类-slug')
  const nameCol = table.header.indexOf('中文分类')
  if (slugCol < 0 || nameCol < 0) return null
  const out = new Map<string, string>()
  for (const row of table.rows) {
    const slug = (row[slugCol] || '').replace(/`/g, '').trim()
    if (slug) out.set(slug, (row[nameCol] || '').trim())
  }
  return out.size ? out : null
}

function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function clarificationSkeleton(rdNo: string, title: string): string {
  const empty = ['提出人', '修改背景', '修改的项目', '修改的具体内容', '边界'].map((h) => `## ${h}\n`).join('\n')
  return `# ${rdNo} ${title} — 需求澄清\n\n${empty}\n## 技术评审\n\n关闭\n\n## 工作树\n\n关闭\n`
}

function rdIndex(rdNo: string, name: string, title: string): string {
  const idx = `rd-${name}-index.md`
  return `# ${rdNo} 需求文档索引 — ${title}

## 1. 文档清单

| 文档 | 链接 |
|------|------|
| 需求澄清 | [clarification.md](./clarification.md) |
| 需求（PRD） | [requirement.md](./requirement.md) |
| 技术设计 | [tech-design.md](./tech-design.md) |
| 进度 | [progress.md](./progress.md) |
| 测试 Case | [test-cases.md](./test-cases.md) |
| 本索引 | [${idx}](./${idx}) |
| 工作流上下文 | [workflow-context.md](./workflow-context.md)（续跑入口，不是四件套） |

## 2. 变更记录

| 日期 | 版本 | 修改人 | 变更说明 |
|------|------|--------|----------|
| ${today()} | v0.1 | 待定 | 初始创建：建立需求目录、本索引和工作流上下文 |
`
}

function categoryIndex(slug: string, cn: string): string {
  return `# ${slug} 索引（${cn}）

> 上级索引：[rd-index.md](../rd-index.md)
> 分类：${cn}
> 本分类 RD 序号独立从 RD001 递增。

本分类下共 **0** 个 RD。
`
}

/** 开 RD：校验分类与短名、分配编号、建 clarification.md、本 RD 索引和 workflow-context.md。全部校验通过才写。 */
export function rdNew(root: string, opts: RdNewOptions): RdNewReport {
  const base = { category: opts.category, short: opts.short, created: [] as string[] }
  const categories = rdCategories(root)
  if (!categories) return { ...base, reason: `知识库分类表缺失或无法解析: ${CATEGORY_SPEC}` }
  if (!categories.has(opts.category)) return { ...base, reason: `分类 ${opts.category} 不在白名单` }
  if (!SHORT_RE.test(opts.short)) return { ...base, reason: `短名 ${opts.short} 只能用小写字母、数字和连字符` }
  const title = (opts.title || '').trim()
  if (!title) return { ...base, reason: '缺少 --title' }
  if (opts.no !== undefined && !/^\d{3}$/.test(opts.no)) return { ...base, reason: `--no 必须是 3 位数字: ${opts.no}` }

  const catDir = path.join(root, 'doc', 'rd', opts.category)
  const existing = fs.existsSync(catDir) ? fs.readdirSync(catDir).filter((d) => /^RD\d{3}-/.test(d)) : []
  let num: number
  if (opts.no !== undefined) {
    const taken = existing.find((d) => d.startsWith(`RD${opts.no}-`))
    if (taken) return { ...base, reason: `编号 RD${opts.no} 已被 ${taken} 占用` }
    num = Number(opts.no)
  } else {
    num = existing.reduce((max, d) => Math.max(max, Number(/^RD(\d{3})-/.exec(d)?.[1] || 0)), 0) + 1
  }
  if (num < 1 || num > 999) return { ...base, reason: `编号超出 001～999: ${num}` }
  const rdNo = `RD${String(num).padStart(3, '0')}`
  const name = `${rdNo}-${opts.short}`
  const rdDir = path.join(catDir, name)
  const rel = (p: string) => path.relative(root, p).split(path.sep).join('/')
  if (fs.existsSync(rdDir)) return { ...base, reason: `目标目录已存在: ${rel(rdDir)}` }

  const summary = (opts.summary || title).trim()
  const idxName = `rd-${name}-index.md`
  const index_sync = {
    rd_index: [
      `- [${rdNo} ${title}](./${opts.category}/${name}/) - ${summary}`,
      `  - [${idxName}](./${opts.category}/${name}/${idxName})`,
    ],
    category_index: [`- [${rdNo} ${title}](./${name}/) - ${summary}`, `  - [${idxName}](./${name}/${idxName})`],
  }
  const catIndexPath = path.join(catDir, `${opts.category}-index.md`)
  const needCatIndex = !fs.existsSync(catIndexPath)
  const report = { ...base, rd_no: rdNo, dir: rel(rdDir), index_sync }
  if (opts.dryRun) {
    return {
      ...report,
      dry_run: true,
      category_index_created: false,
      next_action: `dry-run 未写任何文件。先跑 ${CMD} worktree-init ${name}，再在它指定的工作区去掉 --dry-run 执行`,
    }
  }

  const rdRel = rel(rdDir)
  const context = renderContext({
    rdRel,
    updatedAt: `${today()} ${new Date().toTimeString().slice(0, 5)}`,
    command: `${CMD} rd-new ${opts.category} ${opts.short} --title ${title}`,
    nextAction: '先写 clarification.md，写明提出人、修改背景、修改的项目、具体内容和边界',
    needsHuman: false,
    stages: WORKFLOW.map((s) => ({ name: s, state: '未开始' as const })),
    files: [
      { use: '澄清', path: `${rdRel}/clarification.md`, note: '骨架，五件事待写' },
      { use: '本文件', path: `${rdRel}/workflow-context.md`, note: '续跑入口' },
    ],
  })
  const files: Array<[string, string]> = [
    ['clarification.md', clarificationSkeleton(rdNo, title)],
    [idxName, rdIndex(rdNo, name, title)],
    ['workflow-context.md', context],
  ]
  fs.mkdirSync(catDir, { recursive: true })
  const tmp = path.join(catDir, `.${name}.tmp-${process.pid}`)
  fs.rmSync(tmp, { recursive: true, force: true })
  fs.mkdirSync(tmp)
  try {
    for (const [f, body] of files) fs.writeFileSync(path.join(tmp, f), body)
    fs.renameSync(tmp, rdDir)
  } catch (e) {
    fs.rmSync(tmp, { recursive: true, force: true })
    throw e
  }
  if (needCatIndex) writeAtomic(catIndexPath, categoryIndex(opts.category, categories.get(opts.category) || opts.category))
  return {
    ...report,
    created: files.map(([f]) => `${rdRel}/${f}`),
    category_index_created: needCatIndex,
    next_action: `已建需求目录。人确认后再把 index_sync 的行登记到 doc/rd/rd-index.md 和 ${opts.category}-index.md`,
  }
}
