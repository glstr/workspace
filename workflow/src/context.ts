import fs from 'node:fs'
import path from 'node:path'
import { evaluate, writeAtomic } from './evaluate.js'
import { WORKFLOW, type ContextReport, type GateReport, type Stage } from './types.js'

const FILE = 'workflow-context.md'
const CMD = 'npx --yes tsx workflow/src/cli.ts'

/** delivery-workflow §3.0「上下文文件」表的用途顺序。 */
const CONTEXT_FILES: Array<[string, string]> = [
  ['澄清', 'clarification.md'],
  ['需求', 'requirement.md'],
  ['需求评审', 'requirement-review.json'],
  ['技术', 'tech-design.md'],
  ['技术评审', 'tech-review.json'],
  ['进度', 'progress.md'],
  ['测试 Case', 'test-cases.md'],
  ['后端脚本', 'tests/be.py'],
  ['门禁命令', 'workflow.env'],
  ['评审报告', 'cr-report.md'],
  ['评审证据', 'cr.json'],
  ['本文件', FILE],
]

const DEFAULT_TAIL = '## 本轮\n\n- 做了：\n- 未决：\n'

export interface ContextInput {
  /** 需求目录相对仓库根，如 doc/rd/ai-workbench/RD004-workflow-cli */
  rdRel: string
  updatedAt: string
  command: string
  nextAction: string
  needsHuman: boolean
  /** 旧文件里的整行「- 工作树：…」；没有时写默认值 */
  worktreeLine?: string
  branchLine?: string
  stages: Stage[]
  files: Array<{ use: string; path: string; note: string }>
  /** 旧文件里不认识的 `##` 节，原样放在「上下文文件」与「本轮」之间 */
  extra?: string
  /** 从 `## 本轮` 到文件末尾，逐字节保留 */
  tail?: string
}

function cell(text: string | undefined): string {
  return (text || '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim()
}

/** 按 delivery-workflow §3.0 模板渲染 workflow-context.md。纯函数。 */
export function renderContext(input: ContextInput): string {
  const lines = [
    '# 工作流上下文',
    '',
    `- 需求目录：\`${input.rdRel}/\``,
    `- 更新时间：${input.updatedAt}`,
    `- 最近命令：\`${input.command}\``,
    `- 下一步：${input.nextAction.replace(/\r?\n/g, ' ')}`,
    input.worktreeLine || '- 工作树：无，主工作区',
    input.branchLine || '- 开发分支：无',
    `- 需要人工：${input.needsHuman ? '是' : '否'}`,
    '',
    '## 进展',
    '',
    '| 阶段 | 状态 | 说明 |',
    '|------|------|------|',
    ...input.stages.map((s) => `| ${s.name} | ${s.state} | ${cell(s.reason)} |`),
    '',
    '## 上下文文件',
    '',
    '下一轮先读这些路径，再做「下一步」那一段。路径相对仓库根。只列已经存在、且下一轮必须读的文件。本轮改过的文件在说明列写明。',
    '',
    '| 用途 | 路径 | 说明 |',
    '|------|------|------|',
    ...input.files.map((f) => `| ${f.use} | \`${f.path}\` | ${cell(f.note)} |`),
    '',
  ]
  const extra = input.extra ? `${input.extra.replace(/\s+$/, '')}\n\n` : ''
  return `${lines.join('\n')}\n${extra}${input.tail ?? DEFAULT_TAIL}`
}

interface OldContext {
  worktreeLine?: string
  branchLine?: string
  notes: Map<string, string>
  extra: string
  tail?: string
}

function parseOld(body: string): OldContext {
  const at = body.search(/^## 本轮/m)
  const head = at >= 0 ? body.slice(0, at) : body
  const lines = head.split('\n')
  const notes = new Map<string, string>()
  const extra: string[] = []
  for (const sec of head.split(/^(?=## )/m)) {
    const title = /^## (.+)$/m.exec(sec)?.[1].trim()
    if (!title || !sec.startsWith('## ')) continue
    if (title === '上下文文件') {
      for (const row of sec.split('\n')) {
        const m = /^\|[^|]*\|\s*`([^`]+)`\s*\|(.*)\|\s*$/.exec(row.trim())
        if (m) notes.set(m[1], m[2].trim())
      }
    } else if (title !== '进展') {
      extra.push(sec.replace(/\s+$/, ''))
    }
  }
  return {
    worktreeLine: lines.find((l) => /^- 工作树[:：]/.test(l)),
    branchLine: lines.find((l) => /^- 开发分支[:：]/.test(l)),
    notes,
    extra: extra.join('\n\n'),
    tail: at >= 0 ? body.slice(at) : undefined,
  }
}

function now(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function relDir(root: string, dir: string): string {
  return path.relative(root, dir).split(path.sep).join('/') || '.'
}

/** 需要人工：next 给出 needs_human，或第一个未通过的阶段是需求评审、技术评审。 */
export function needsHuman(report: Pick<GateReport, 'stages' | 'needs_human'>): boolean {
  if (report.needs_human === true) return true
  const failed = report.stages.find((s) => s.state === '未通过')
  return failed?.name === '需求评审' || failed?.name === '技术评审'
}

/** 上下文文件表：按模板用途顺序，只列目录里存在的文件，旧说明保留。 */
export function contextFiles(rdRel: string, dir: string, notes = new Map<string, string>()) {
  return CONTEXT_FILES.filter(([, f]) => f === FILE || fs.existsSync(path.join(dir, f))).map(([use, f]) => {
    const p = `${rdRel}/${f}`
    return { use, path: p, note: f === FILE ? '续跑入口' : notes.get(p) || '' }
  })
}

/** 用评估结果重写 workflow-context.md。report 给定时复用 next/status 的 JSON，不再执行命令。 */
export function writeContext(root: string, dir: string, reportFile?: string): ContextReport {
  let report: GateReport
  if (reportFile) {
    try {
      report = JSON.parse(fs.readFileSync(reportFile, 'utf8')) as GateReport
    } catch {
      return { dir, file: FILE, written: false, reason: `--report 无法读取或解析: ${reportFile}` }
    }
    if (!Array.isArray(report.stages) || report.stages.length !== WORKFLOW.length || typeof report.dir !== 'string') {
      return { dir, file: FILE, written: false, reason: '--report 不是 status 或 next 输出的 JSON' }
    }
    if (path.resolve(report.dir) !== path.resolve(dir)) {
      return { dir, file: FILE, written: false, reason: '--report 的 dir 与需求目录不一致' }
    }
  } else {
    report = evaluate(root, dir, { runCommands: true, recordRetry: false })
  }
  const target = path.join(dir, FILE)
  const created = !fs.existsSync(target)
  const old = parseOld(created ? '' : fs.readFileSync(target, 'utf8'))
  const rdRel = relDir(root, dir)
  const files = contextFiles(rdRel, dir, old.notes)
  const human = needsHuman(report)
  const body = renderContext({
    rdRel,
    updatedAt: now(),
    command: `${CMD} context ${rdRel}${reportFile ? ` --report ${reportFile}` : ''}`,
    nextAction: report.next_action,
    needsHuman: human,
    worktreeLine: old.worktreeLine,
    branchLine: old.branchLine,
    stages: report.stages,
    files,
    extra: old.extra,
    tail: old.tail,
  })
  writeAtomic(target, body)
  return {
    dir,
    file: FILE,
    written: true,
    created,
    next_action: report.next_action,
    needs_human: human,
    context_files: files.map((f) => f.path),
  }
}
