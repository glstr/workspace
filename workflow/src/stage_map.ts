import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CLI_COMMANDS, WORKFLOW, type StageMap, type StageMapRow } from './types.js'

const EXTRA_STAGES = ['开工', '十段通过后', '任意阶段']
const STAGE_MAP_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'stage-map.json')

export function loadStageMap(file = STAGE_MAP_FILE): StageMap {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as StageMap
}

/** 一段路径里 `*` 匹配任意字符，不跨 `/`。 */
function globExists(base: string, pattern: string): boolean {
  const walk = (dir: string, parts: string[]): boolean => {
    if (!parts.length) return fs.existsSync(dir)
    const [head, ...rest] = parts
    if (!head.includes('*')) return walk(path.join(dir, head), rest)
    const re = new RegExp(`^${head.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)
    let names: string[] = []
    try {
      names = fs.readdirSync(dir)
    } catch {
      return false
    }
    return names.some((n) => re.test(n) && walk(path.join(dir, n), rest))
  }
  return walk(base, pattern.split('/'))
}

/** 校验对照表数据：阶段集合、命令登记、Skill 与知识库路径存在。返回全部问题，空数组表示通过。 */
export function validateStageMap(root: string, data: StageMap): string[] {
  const errs: string[] = []
  if (!data || !Array.isArray(data.rows) || !Array.isArray(data.commands) || !Array.isArray(data.skills) || !Array.isArray(data.kb)) {
    return ['stage-map.json 缺少 rows、commands、skills 或 kb']
  }
  const want = [...WORKFLOW, ...EXTRA_STAGES]
  const stages = data.rows.map((r) => r.stage)
  const dup = stages.filter((s, i) => stages.indexOf(s) !== i)
  if (dup.length) errs.push(`stage-map.json 阶段重复: ${[...new Set(dup)].join('、')}`)
  const missing = want.filter((s) => !stages.includes(s))
  if (missing.length) errs.push(`stage-map.json 缺少阶段: ${missing.join('、')}`)
  const extra = stages.filter((s) => !want.includes(s))
  if (extra.length) errs.push(`stage-map.json 有未知阶段: ${extra.join('、')}`)

  const known = new Set<string>(CLI_COMMANDS)
  for (const c of data.commands) {
    if (!known.has(c.name)) errs.push(`stage-map.json 定义的命令不在 CLI_COMMANDS 里: ${c.name}`)
  }
  for (const s of data.skills) {
    if (!fs.existsSync(path.join(root, 'agents', 'skills', s.name, 'SKILL.md'))) {
      errs.push(`stage-map.json 引用的 Skill 不存在: ${s.name}`)
    }
  }
  const kbRoot = path.join(root, 'doc', 'knowledge')
  for (const k of data.kb) {
    if (!globExists(kbRoot, k.path.replace(/<[^>]+>/g, '*'))) errs.push(`stage-map.json 引用的知识库文档不存在: ${k.path}`)
  }

  const cmdNames = new Set(data.commands.map((c) => c.name))
  const skillNames = new Set(data.skills.map((s) => s.name))
  const kbPaths = new Set(data.kb.map((k) => k.path))
  for (const row of data.rows) {
    if (!row.commands?.length || !row.skills?.length || !row.kb?.length) {
      errs.push(`stage-map.json 阶段「${row.stage}」缺少命令、Skill 或知识库文档`)
    }
    for (const c of row.commands || []) if (!cmdNames.has(c)) errs.push(`阶段「${row.stage}」的命令未在 commands 里定义: ${c}`)
    for (const s of row.skills || []) {
      if (!skillNames.has(s)) {
        errs.push(
          fs.existsSync(path.join(root, 'agents', 'skills', s, 'SKILL.md'))
            ? `阶段「${row.stage}」的 Skill 未在 skills 里定义: ${s}`
            : `stage-map.json 引用的 Skill 不存在: ${s}`,
        )
      }
    }
    for (const k of row.kb || []) if (!kbPaths.has(k)) errs.push(`阶段「${row.stage}」的知识库文档未在 kb 里定义: ${k}`)
  }
  return errs
}

/** 只保留某一阶段及其用到的命令、Skill、知识库文档。 */
export function pickStage(data: StageMap, stage?: string): StageMap | null {
  if (!stage) return data
  const row = data.rows.find((r) => r.stage === stage)
  if (!row) return null
  return {
    version: data.version,
    rows: [row],
    commands: data.commands.filter((c) => row.commands.includes(c.name)),
    skills: data.skills.filter((s) => row.skills.includes(s.name)),
    kb: data.kb.filter((k) => row.kb.includes(k.path)),
  }
}

const code = (items: string[]) => items.map((i) => `\`${i}\``).join('、')
const md = (text: string) => text.replace(/\|/g, '\\|')

export function renderStageMapMd(data: StageMap, stage?: string): string {
  const picked = pickStage(data, stage) || data
  const row = (r: StageMapRow) => `| ${r.stage} | ${code(r.commands)} | ${r.skills.join('、')} | ${code(r.kb)} |`
  return [
    '## 阶段总表',
    '',
    '| 阶段 | CLI 命令 | Skill | 知识库文档 |',
    '|------|----------|-------|------------|',
    ...picked.rows.map(row),
    '',
    '## Delivery CLI 命令',
    '',
    '命令前缀统一为 `npx --yes tsx workflow/src/cli.ts`。',
    '',
    '| 命令 | 用法 | 使用场景 | 具体功能 |',
    '|------|------|----------|----------|',
    ...picked.commands.map((c) => `| \`${c.name}\` | \`${md(c.usage)}\` | ${md(c.scene)} | ${md(c.function)} |`),
    '',
    '## Skill',
    '',
    '| Skill | 使用场景 | 具体功能 |',
    '|-------|----------|----------|',
    ...picked.skills.map((s) => `| ${s.name} | ${md(s.scene)} | ${md(s.function)} |`),
    '',
    '## 知识库文档',
    '',
    '路径相对 `doc/knowledge/`。',
    '',
    '| 文档 | 使用场景 | 具体功能 |',
    '|------|----------|----------|',
    ...picked.kb.map((k) => `| \`${k.path}\` | ${md(k.scene)} | ${md(k.function)} |`),
    '',
  ].join('\n')
}
