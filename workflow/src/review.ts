import fs from 'node:fs'
import path from 'node:path'
import {
  crReportVerdict,
  docSha256,
  humanReviewGap,
  parseEnv,
  remoteDefaultBranch,
  resolveRepoPath,
  writeAtomic,
} from './evaluate.js'
import type { CrApproveReport, CrRangeReport, CrRangeRepo, ReviewApproveReport } from './types.js'
import { branchFor, tryRun } from './worktree.js'

const REVIEW_KINDS = {
  requirement: { doc: 'requirement.md', file: 'requirement-review.json', label: '需求评审' },
  tech: { doc: 'tech-design.md', file: 'tech-review.json', label: '技术评审' },
} as const

export type ReviewKind = keyof typeof REVIEW_KINDS

export const CR_APPROVED = '{"status":"approved","skill":"code-review","blocking":[]}\n'

/** 人明确通过后，按当前文档的 sha256 写评审文件。命令本身不判断人是否通过。 */
export function reviewApprove(_root: string, dir: string, kind: string, reviewer: string | undefined): ReviewApproveReport {
  const spec = REVIEW_KINDS[kind as ReviewKind]
  if (!spec) return { dir, kind, written: false, reason: `评审类型只能是 requirement 或 tech: ${kind}` }
  const name = (reviewer || '').trim()
  if (!name || name === '待定') return { dir, kind, file: spec.file, written: false, reason: '评审人为空或为「待定」' }
  const doc = path.join(dir, spec.doc)
  if (!fs.existsSync(doc)) return { dir, kind, file: spec.file, written: false, reason: `没有 ${spec.doc}` }
  const sha256 = docSha256(doc)
  const body = JSON.stringify({ status: 'approved', reviewer: name, comments: [], sha256 }, null, 2) + '\n'
  writeAtomic(path.join(dir, spec.file), body)
  const verify = humanReviewGap(dir, spec.file, spec.doc, spec.label)
  return { dir, kind, file: spec.file, written: true, reviewer: name, sha256, verify: verify.reason }
}

/** 无阻塞时写 cr.json（或 cr-<组名>.json）；判定口径与门禁 checkCrReport 相同。 */
export function crApprove(_root: string, dir: string, group?: string): CrApproveReport {
  if (group !== undefined && !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(group)) {
    return { dir, written: false, reason: `组名不合法: ${group}`, blocking: [] }
  }
  const file = group ? `cr-${group}.json` : 'cr.json'
  const verdict = crReportVerdict(dir)
  if (!verdict.ok) {
    return { dir, file, written: false, reason: verdict.reason, missing: verdict.missing, blocking: verdict.blocking }
  }
  writeAtomic(path.join(dir, file), CR_APPROVED)
  return { dir, file, written: true, blocking: [] }
}

function repoTop(p: string): string | null {
  const dir = fs.existsSync(p) && fs.statSync(p).isDirectory() ? p : path.dirname(p)
  return fs.existsSync(dir) ? tryRun(dir, ['rev-parse', '--show-toplevel']) : null
}

function label(root: string, repo: string): string {
  const rel = path.relative(root, repo)
  if (!rel) return '.'
  return rel.startsWith('..') || path.isAbsolute(rel) ? repo : rel.split(path.sep).join('/')
}

function localDefault(repo: string): string {
  return ['main', 'master'].find((b) => tryRun(repo, ['rev-parse', '--verify', '-q', `refs/heads/${b}`]) !== null) || ''
}

/** 代码评审的比较基点：每个仓库开发分支相对默认分支的 merge-base 与 diff 范围。 */
export function crRange(root: string, dir: string, branchArg?: string): CrRangeReport {
  const env = parseEnv(path.join(dir, 'workflow.env'))
  let targets: Array<{ repo: string; branch: string }> = env.deploy.map((d) => ({
    repo: resolveRepoPath(root, d.repo),
    branch: d.branch,
  }))
  if (!targets.length) {
    let branch = branchArg
    if (!branch) {
      try {
        branch = branchFor(path.basename(dir))
      } catch (e) {
        return { dir, repos: [], reason: e instanceof Error ? e.message : String(e) }
      }
    }
    const tops = new Set<string>()
    for (const p of env.code) {
      const top = repoTop(resolveRepoPath(root, p))
      if (top) tops.add(top)
    }
    if (!tops.size) return { dir, repos: [], reason: 'workflow.env 没有 deploy=，code= 也不在任何 git 仓库里，无法确定仓库' }
    targets = [...tops].map((repo) => ({ repo, branch: branch as string }))
  }
  const repos: CrRangeRepo[] = []
  for (const t of targets) {
    const name = label(root, t.repo)
    if (tryRun(t.repo, ['rev-parse', '--git-dir']) === null) return { dir, repos, reason: `不是 git 仓库: ${name}` }
    tryRun(t.repo, ['fetch', '-q', 'origin'])
    const def = remoteDefaultBranch(t.repo) || localDefault(t.repo)
    if (!def) return { dir, repos, reason: `${name} 找不到默认分支` }
    const defName = def.replace(/^origin\//, '')
    if (t.branch === defName || t.branch === 'main' || t.branch === 'master') {
      return { dir, repos, reason: `开发分支不能是默认分支 ${t.branch}` }
    }
    const ref = tryRun(t.repo, ['rev-parse', '--verify', '-q', `refs/heads/${t.branch}`])
      ? t.branch
      : tryRun(t.repo, ['rev-parse', '--verify', '-q', `refs/remotes/origin/${t.branch}`])
        ? `origin/${t.branch}`
        : ''
    if (!ref) return { dir, repos, reason: `${name} 没有分支 ${t.branch}` }
    const mergeBase = tryRun(t.repo, ['merge-base', def, ref])
    if (!mergeBase) return { dir, repos, reason: `${name} 的 ${ref} 与 ${def} 没有共同祖先` }
    const range = `${mergeBase}..${ref}`
    const files = (tryRun(t.repo, ['diff', '--name-only', range]) || '').split('\n').filter(Boolean)
    repos.push({
      repo: name,
      branch: t.branch,
      default_branch: def,
      merge_base: mergeBase,
      range,
      commits: Number(tryRun(t.repo, ['rev-list', '--count', range]) || 0),
      files,
      diff_cmd: `git -C ${name} diff ${range}`,
      dirty: (tryRun(t.repo, ['status', '--porcelain']) || '') !== '',
    })
  }
  return { dir, repos }
}
