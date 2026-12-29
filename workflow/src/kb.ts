import fs from 'node:fs'
import path from 'node:path'

const KB = path.join('doc', 'knowledge')
const TOP_LAYOUT = 'main/spec-directory-structure.md'
const LAYOUT_HEADING = '落盘路径表'
const DOMAIN_MANIFEST = 'main/manifest-domain.md'
const CODE_ENDS = ['back_end', 'front_end', 'ios_app', 'minigame']
/** 目录、接口、数据规范不随子域覆盖，其余 spec 取离子域最近的一份。 */
const FIXED_SPEC = /^spec-directory.*\.md$|^spec-http-api\.md$|^spec-db-schema\.md$|^spec-storage-protocol\.md$/
const BACKEND_FIXED = ['spec-http-api.md', 'spec-db-schema.md', 'spec-storage-protocol.md']

export interface MarkdownTable {
  header: string[]
  rows: string[][]
}

function readText(p: string): string | null {
  try {
    return fs.readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

function splitRow(line: string): string[] {
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return body.split('|').map((c) => c.trim())
}

/** 标题或加粗表题含 headingKeyword 之后的第一张 Markdown 表。找不到返回 null。 */
export function readMarkdownTable(file: string, headingKeyword: string): MarkdownTable | null {
  const body = readText(file)
  if (body === null) return null
  const lines = body.split('\n')
  let i = lines.findIndex((l) => (/^#{1,6}\s/.test(l) || /^\*\*.+\*\*\s*$/.test(l.trim())) && l.includes(headingKeyword))
  if (i < 0) return null
  const level = /^(#{1,6})\s/.exec(lines[i])?.[1].length ?? 7
  for (i = i + 1; i < lines.length; i++) {
    const h = /^(#{1,6})\s/.exec(lines[i])
    if (h && h[1].length <= level) return null
    if (lines[i].trim().startsWith('|') && /^\|?\s*:?-{2,}/.test((lines[i + 1] || '').trim())) break
  }
  if (i >= lines.length) return null
  const header = splitRow(lines[i])
  const rows: string[][] = []
  for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j++) rows.push(splitRow(lines[j]))
  return { header, rows }
}

function backticked(cell: string): string[] {
  return [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim())
}

function stripFutty(p: string): string {
  return p.startsWith('futty_golang/') ? p.slice('futty_golang/'.length) : p
}

function prefixMatch(norm: string, p: string): boolean {
  return p.endsWith('/') ? norm === p.slice(0, -1) || norm.startsWith(p) : norm === p
}

export interface LayoutEntry {
  /** 去掉 futty_golang/ 前缀后的路径 */
  path: string
  /** 下级路径表文件（相对 doc/knowledge） */
  sub: string | null
  subPaths: string[]
}

export interface LayoutTable {
  entries: LayoutEntry[]
  /** 缺失或无法解析的表文件（相对仓库根）；全部正常时为 null */
  broken: string | null
}

function layoutRows(root: string, rel: string): string[][] | null {
  const table = readMarkdownTable(path.join(root, KB, rel), LAYOUT_HEADING)
  if (!table) return null
  const rows = table.rows.filter((r) => backticked(r[0] || '').length > 0)
  return rows.length ? rows : null
}

/** 读知识库路径表：顶层 main/spec-directory-structure.md §7.1，以及它指向的各端下级路径表。 */
export function loadLayoutTable(root: string): LayoutTable {
  const top = layoutRows(root, TOP_LAYOUT)
  if (!top) return { entries: [], broken: path.join(KB, TOP_LAYOUT) }
  const entries: LayoutEntry[] = []
  let broken: string | null = null
  for (const row of top) {
    const p = stripFutty(backticked(row[0])[0])
    const sub = backticked(row[1] || '')[0] || null
    let subPaths: string[] = []
    if (sub) {
      const rows = layoutRows(root, sub)
      if (!rows) broken = broken || path.join(KB, sub)
      else subPaths = rows.map((r) => stripFutty(backticked(r[0])[0]))
    }
    entries.push({ path: p, sub, subPaths })
  }
  return { entries, broken }
}

/** norm 是相对仓库根、去掉 futty_golang/ 前缀的路径。落在路径表里返回 null，否则返回原因。 */
export function layoutVerdict(root: string, norm: string): string | null {
  const table = loadLayoutTable(root)
  if (!table.entries.length) return `知识库落盘路径表缺失或无法解析: ${table.broken}`
  const hit = table.entries
    .filter((e) => prefixMatch(norm, e.path))
    .sort((a, b) => b.path.length - a.path.length)[0]
  if (!hit) return `${norm} 不在知识库允许的落盘目录`
  if (!hit.sub) return null
  if (!hit.subPaths.length) return `知识库落盘路径表缺失或无法解析: ${path.join(KB, hit.sub)}`
  if (!hit.subPaths.some((p) => prefixMatch(norm, p))) {
    return `${norm} 不在知识库允许的落盘目录（${path.join(KB, hit.sub)}）`
  }
  return null
}

interface DomainRoute {
  prefix: string
  /** 相对 doc/knowledge 的子域目录，不带结尾斜杠 */
  subdomain: string
  label: string
}

/** 解析 manifest-domain.md 里带「代码」列和「知识库」列的表。 */
function domainRoutes(root: string): DomainRoute[] {
  const body = readText(path.join(root, KB, DOMAIN_MANIFEST)) || ''
  const lines = body.split('\n')
  const routes: DomainRoute[] = []
  let caption = ''
  for (let i = 0; i < lines.length; i++) {
    const cap = /^\*\*(表\s*\d+)[:：]/.exec(lines[i].trim())
    if (cap) caption = cap[1].replace(/\s+/g, ' ')
    if (!lines[i].trim().startsWith('|') || !/^\|?\s*:?-{2,}/.test((lines[i + 1] || '').trim())) continue
    const header = splitRow(lines[i])
    const codeCol = header.findIndex((h) => h === '代码')
    const kbCol = header.findIndex((h) => h.startsWith('知识库'))
    let j = i + 2
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      if (codeCol < 0 || kbCol < 0) continue
      const row = splitRow(lines[j])
      const kbPath = backticked(row[kbCol] || '').find((p) => p.startsWith('domain/'))
      if (!kbPath) continue
      const subdomain = kbPath.includes('/base/') ? kbPath.slice(0, kbPath.indexOf('/base/')) : kbPath.replace(/\/+$/, '')
      for (const prefix of codePrefixes(row[codeCol] || '')) {
        routes.push({ prefix, subdomain, label: `${DOMAIN_MANIFEST} ${caption || '表'}：${row[0]}` })
      }
    }
    i = j - 1
  }
  return routes
}

/** 「代码」列里的路径：反引号路径，以及「`<前缀>` 下的 A、B」展开成 `<前缀>A/`、`<前缀>B/`。 */
function codePrefixes(cell: string): string[] {
  const out: string[] = []
  const under = /`([^`]+\/)`\s*下的\s*([^|`]+)/.exec(cell)
  if (under) {
    for (const name of under[2].split('、')) {
      const n = name.trim().replace(/[^A-Za-z0-9_.-].*$/, '')
      if (n) out.push(`${under[1]}${n}/`)
    }
    return out
  }
  for (const p of backticked(cell)) {
    if (p.startsWith('/') || !CODE_ENDS.some((end) => p === end || p.startsWith(`${end}/`))) continue
    out.push(p)
  }
  return out
}

export interface SubdomainMapping {
  /** 相对 doc/knowledge 的子域目录，如 domain/back_end/drama/drama_walker */
  subdomain: string | null
  mapped_by: string
  reason?: string
}

function isDir(p: string): boolean {
  try {
    return fs.statSync(p).isDirectory()
  } catch {
    return false
  }
}

/** 代码路径或子域目录映射到知识库子域。映射不到返回原因，不猜。 */
export function mapToSubdomain(root: string, input: string): SubdomainMapping {
  const raw = input.trim().replace(/^\.\//, '').replace(/\/+$/, '')
  const kbRoot = path.join(root, KB)
  const asDomain = raw.startsWith('doc/knowledge/') ? raw.slice('doc/knowledge/'.length) : raw
  if (asDomain.startsWith('domain/') || isDir(path.join(kbRoot, 'domain', asDomain))) {
    const sub = asDomain.startsWith('domain/') ? asDomain : `domain/${asDomain}`
    if (isDir(path.join(kbRoot, sub))) return { subdomain: sub, mapped_by: '输入即子域目录' }
    if (asDomain.startsWith('domain/')) return { subdomain: null, mapped_by: '', reason: `子域目录不存在: doc/knowledge/${sub}` }
  }
  const norm = stripFutty(raw)
  const hit = domainRoutes(root)
    .filter((r) => prefixMatch(norm, r.prefix))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0]
  if (hit && isDir(path.join(kbRoot, hit.subdomain))) return { subdomain: hit.subdomain, mapped_by: hit.label }
  const end = norm.split('/')[0]
  if (CODE_ENDS.includes(end) && isDir(path.join(kbRoot, 'domain', end))) {
    return { subdomain: `domain/${end}`, mapped_by: `${DOMAIN_MANIFEST} 一级领域：${end}` }
  }
  return { subdomain: null, mapped_by: '', reason: `${input} 不在 manifest-domain 列出的任何代码端下，映射不到子域` }
}

export interface KbSpec {
  name: string
  path: string
  rule: '可覆盖，取最近' | '不可覆盖'
}

export interface KbLookupReport {
  input: string
  subdomain?: string
  mapped_by?: string
  index?: string[]
  spec?: KbSpec[]
  manifest?: string[]
  reason?: string
}

function listFiles(dir: string, re: RegExp): string[] {
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => re.test(f))
      .sort()
  } catch {
    return []
  }
}

/** 列出对代码路径或子域生效的 index、spec、manifest。路径相对仓库根。 */
export function kbLookup(root: string, input: string): KbLookupReport {
  const mapping = mapToSubdomain(root, input)
  if (!mapping.subdomain) return { input, reason: mapping.reason }
  const kbRoot = path.join(root, KB)
  const rel = (p: string) => path.join(KB, p).split(path.sep).join('/')
  const parts = mapping.subdomain.split('/')
  const levels: string[] = []
  for (let i = 2; i <= parts.length; i++) levels.push(parts.slice(0, i).join('/'))

  const index = [rel('index-knowledge.md'), ...listFiles(path.join(kbRoot, 'domain'), /^index-.*\.md$/).map((f) => rel(`domain/${f}`))]
  for (const lv of levels) {
    for (const f of listFiles(path.join(kbRoot, lv), /^index-.*\.md$/)) index.push(rel(`${lv}/${f}`))
    for (const f of listFiles(path.join(kbRoot, lv, 'base'), /^index-.*\.md$/)) index.push(rel(`${lv}/base/${f}`))
  }

  const nearestFirst = [...levels].reverse().map((lv) => `${lv}/base`)
  const spec: KbSpec[] = []
  const seen = new Set<string>()
  for (const dir of [...nearestFirst, 'base']) {
    for (const f of listFiles(path.join(kbRoot, dir), /^spec-.*\.md$/)) {
      if (FIXED_SPEC.test(f) || seen.has(f)) continue
      seen.add(f)
      spec.push({ name: f, path: rel(`${dir}/${f}`), rule: '可覆盖，取最近' })
    }
  }
  const end = parts[1]
  const fixed = [`main/spec-directory-structure.md`, `domain/${end}/base/spec-directory.md`, ...BACKEND_FIXED.map((f) => `domain/back_end/base/${f}`)]
  for (const p of fixed) {
    if (fs.existsSync(path.join(kbRoot, p))) spec.push({ name: path.basename(p), path: rel(p), rule: '不可覆盖' })
  }

  const manifest: string[] = []
  for (const dir of [...nearestFirst, 'base']) {
    for (const f of listFiles(path.join(kbRoot, dir), /^manifest-.*\.md$/)) manifest.push(rel(`${dir}/${f}`))
  }
  return { input, subdomain: rel(mapping.subdomain), mapped_by: mapping.mapped_by, index, spec, manifest }
}
