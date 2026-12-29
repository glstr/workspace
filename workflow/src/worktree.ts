import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { deployGap, findRepoRoot, worktreeEnabled } from './evaluate.js'

/** 主工作区里被忽略、但本地服务要用的目录。工作树里用软链接指回主工作区，不复制。 */
const SHARED_LOCAL = ['.local']

const DEFAULT_BRANCHES = new Set(['main', 'master'])

const RD_PATH = /^doc\/rd\/[^/]+\/(RD\d+-[^/]+)(?:\/|$)/

export interface WorktreeDecision {
  required: boolean
  reasons: string[]
}

export interface RepoBranch {
  repo: string
  path: string
  branch: string
}

export interface WorktreeInitReport {
  /** 是否需要独立工作树；false 时在主工作区继续 */
  required: boolean
  /** 需要工作树的原因 */
  reasons: string[]
  ready: boolean
  created: boolean
  /** 从主工作区搬进工作树的需求目录 */
  moved: string[]
  worktree: string
  branch: string
  base?: string
  repos: RepoBranch[]
  links: string[]
  main_dirty: boolean
  next_action: string
}

export interface WorktreeCleanReport {
  cleaned: boolean
  worktree: string
  branch: string
  problems: string[]
  removed: string[]
  deleted_branches: string[]
  next_action: string
}

function gitEnv(): NodeJS.ProcessEnv {
  return { ...process.env, GIT_TERMINAL_PROMPT: '0' }
}

export function run(repo: string, args: string[]): string {
  try {
    return execFileSync('git', ['-C', repo, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: gitEnv(),
      timeout: 120_000,
    }).trim()
  } catch (e) {
    const err = e as { stderr?: string; message?: string }
    throw new Error(`git ${args.join(' ')} 失败: ${String(err.stderr || err.message || '').trim()}`)
  }
}

export function tryRun(repo: string, args: string[]): string | null {
  try {
    return run(repo, args)
  } catch {
    return null
  }
}

/** `RD006-device-auth` → `feat-device-auth`；已是 `feat-` 开头的按原样用。 */
export function branchFor(name: string): string {
  const base = path.basename(name.trim().replace(/\/+$/, ''))
  const m = /^RD\d+-(.+)$/.exec(base)
  const branch = base.startsWith('feat-') ? base : `feat-${m ? m[1] : base}`
  if (!/^feat-[A-Za-z0-9][A-Za-z0-9._-]*$/.test(branch)) {
    throw new Error(`分支名不合法: ${branch}（只用字母、数字、点、下划线、连字符）`)
  }
  return branch
}

/** 主工作区根目录。在工作树或子模块里调用，也返回主工作区。 */
export function mainRoot(start: string): string {
  const root = findRepoRoot(start)
  const common = run(root, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return path.dirname(common)
}

export function worktreeDir(main: string, branch: string): string {
  return path.join(path.dirname(main), `${path.basename(main)}-worktrees`, branch)
}

function listWorktrees(repo: string): Array<{ path: string; branch: string }> {
  const out = tryRun(repo, ['worktree', 'list', '--porcelain']) || ''
  const items: Array<{ path: string; branch: string }> = []
  let cur: { path: string; branch: string } | null = null
  for (const line of out.split('\n')) {
    if (line.startsWith('worktree ')) {
      cur = { path: line.slice('worktree '.length), branch: '' }
      items.push(cur)
    } else if (cur && line.startsWith('branch refs/heads/')) {
      cur.branch = line.slice('branch refs/heads/'.length)
    }
  }
  return items
}

export function submodulePaths(root: string): string[] {
  if (!fs.existsSync(path.join(root, '.gitmodules'))) return []
  const out = tryRun(root, ['config', '-f', '.gitmodules', '--get-regexp', '^submodule\\..*\\.path$']) || ''
  return out
    .split('\n')
    .map((l) => l.trim().split(/\s+/)[1])
    .filter((p): p is string => Boolean(p))
}

function hasCheckout(dir: string): boolean {
  return fs.existsSync(path.join(dir, '.git'))
}

function isEmptyDir(dir: string): boolean {
  return !fs.existsSync(dir) || (fs.statSync(dir).isDirectory() && fs.readdirSync(dir).length === 0)
}

function refExists(repo: string, ref: string): boolean {
  return tryRun(repo, ['rev-parse', '--verify', '-q', ref]) !== null
}

function isAncestor(repo: string, a: string, b: string): boolean {
  return tryRun(repo, ['merge-base', '--is-ancestor', a, b]) !== null
}

/** 新分支的基线：本地默认分支和 origin 默认分支里更新的那个。 */
function baseRef(repo: string): string {
  const head = tryRun(repo, ['symbolic-ref', '-q', '--short', 'refs/remotes/origin/HEAD'])
  const name =
    head?.replace(/^origin\//, '') ||
    ['main', 'master'].find((b) => refExists(repo, `refs/heads/${b}`) || refExists(repo, `refs/remotes/origin/${b}`))
  if (!name) throw new Error(`找不到默认分支: ${repo}`)
  const local = refExists(repo, `refs/heads/${name}`) ? name : ''
  const remote = refExists(repo, `refs/remotes/origin/${name}`) ? `origin/${name}` : ''
  if (local && remote) return isAncestor(repo, local, remote) && !isAncestor(repo, remote, local) ? remote : local
  return local || remote
}

/** data.conf 指向的相对数据目录，加上 SHARED_LOCAL。 */
function sharedPaths(main: string): string[] {
  const out = [...SHARED_LOCAL]
  try {
    const conf = JSON.parse(fs.readFileSync(path.join(main, 'data.conf'), 'utf8')) as { data_dir?: string }
    const dir = conf.data_dir?.trim()
    if (dir && !path.isAbsolute(dir) && !dir.startsWith('..')) out.unshift(dir.replace(/\/+$/, ''))
  } catch {
    // 没有 data.conf 就只共享 SHARED_LOCAL
  }
  return out
}

/** 软链接不匹配 `.gitignore` 里只匹配目录的 `/data/`，在共享的 info/exclude 里补上。 */
function excludeShared(main: string, rels: string[]): void {
  const common = run(main, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  const file = path.join(common, 'info', 'exclude')
  const body = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  const have = new Set(body.split('\n').map((l) => l.trim()))
  const add = rels.map((rel) => `/${rel}`).filter((p) => !have.has(p))
  if (!add.length) return
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${body}${body && !body.endsWith('\n') ? '\n' : ''}${add.join('\n')}\n`)
}

function linkShared(main: string, wt: string): string[] {
  excludeShared(main, sharedPaths(main))
  const links: string[] = []
  for (const rel of sharedPaths(main)) {
    const src = path.join(main, rel)
    const dst = path.join(wt, rel)
    if (!fs.existsSync(src)) continue
    let st: fs.Stats | null = null
    try {
      st = fs.lstatSync(dst)
    } catch {
      st = null
    }
    if (!st) {
      fs.mkdirSync(path.dirname(dst), { recursive: true })
      fs.symlinkSync(src, dst)
    }
    if (fs.lstatSync(dst).isSymbolicLink()) links.push(`${rel} -> ${src}`)
  }
  return links
}

function unlinkShared(main: string, wt: string): void {
  for (const rel of sharedPaths(main)) {
    const dst = path.join(wt, rel)
    try {
      if (fs.lstatSync(dst).isSymbolicLink()) fs.unlinkSync(dst)
    } catch {
      // 不存在就跳过
    }
  }
}

function dirtyLines(repo: string, ignore: string[]): string[] {
  const out = run(repo, ['status', '--porcelain', '--untracked-files=all'])
  return out
    .split('\n')
    .filter(Boolean)
    .filter((l) => !ignore.includes(l.slice(3).replace(/\/$/, '')))
}

function belongsTo(branch: string, expected: string): boolean {
  return branch === expected || branch.startsWith(`${expected}-`)
}

function safeBranch(name: string): string {
  try {
    return branchFor(name)
  } catch {
    return ''
  }
}

export function isLinkedWorktree(dir: string): boolean {
  const root = findRepoRoot(dir)
  const gitDir = tryRun(root, ['rev-parse', '--path-format=absolute', '--git-dir'])
  const common = tryRun(root, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return Boolean(gitDir && common && path.resolve(gitDir) !== path.resolve(common))
}

/** 主工作区里需求名对应的需求目录，如 `doc/rd/<分类>/RD010-foo`。 */
function findRdDir(root: string, name: string): string | null {
  const expected = safeBranch(name)
  const rd = path.join(root, 'doc', 'rd')
  if (!expected || !fs.existsSync(rd)) return null
  for (const cat of fs.readdirSync(rd)) {
    const catDir = path.join(rd, cat)
    if (!fs.statSync(catDir).isDirectory()) continue
    for (const d of fs.readdirSync(catDir)) {
      if (/^RD\d+-/.test(d) && safeBranch(d) === expected && fs.statSync(path.join(catDir, d)).isDirectory()) {
        return path.join(catDir, d)
      }
    }
  }
  return null
}

/** 主工作区里正在跑的其他需求：主工作区或子模块切在别的需求分支上，或有别的需求目录的未提交改动。 */
export function otherRequirements(main: string, expected: string): string[] {
  const reasons: string[] = []
  const repos: Array<[string, string]> = [
    ['workspace', main],
    ...submodulePaths(main)
      .filter((sub) => hasCheckout(path.join(main, sub)))
      .map((sub): [string, string] => [sub, path.join(main, sub)]),
  ]
  for (const [rel, dir] of repos) {
    const b = tryRun(dir, ['branch', '--show-current']) || ''
    if (b && !DEFAULT_BRANCHES.has(b) && !belongsTo(b, expected)) reasons.push(`主工作区的 ${rel} 在其他需求的分支 ${b} 上`)
  }
  const seen = new Set<string>()
  for (const line of (tryRun(main, ['status', '--porcelain']) || '').split('\n')) {
    const p = line.slice(3).replace(/^"|"$/g, '')
    const m = RD_PATH.exec(p.includes(' -> ') ? p.split(' -> ')[1] || p : p)
    if (!m?.[1] || seen.has(m[1])) continue
    seen.add(m[1])
    if (safeBranch(m[1]) !== expected) reasons.push(`主工作区有需求 ${m[1]} 的未提交改动`)
  }
  return reasons
}

/** 工作树默认关闭。需求澄清写明开启、主工作区已有其他需求在跑、或要拉分组工作树时才开启。 */
export function worktreeDecision(main: string, name: string, from?: string): WorktreeDecision {
  const expected = branchFor(name)
  const reasons: string[] = []
  if (from) reasons.push(`从 ${from} 拉出分组工作树`)
  const rd = findRdDir(main, name)
  if (rd) {
    let body = ''
    try {
      body = fs.readFileSync(path.join(rd, 'clarification.md'), 'utf8')
    } catch {
      body = ''
    }
    if (worktreeEnabled(body)) reasons.push('需求澄清要求开启工作树')
  }
  reasons.push(...otherRequirements(main, expected))
  return { required: reasons.length > 0, reasons }
}

/** 工作树刚建好时，把主工作区里这个需求目录的未提交内容搬进工作树，主工作区恢复原样。 */
function moveRdDir(main: string, wt: string, name: string): string[] {
  const rd = findRdDir(main, name)
  if (!rd) return []
  const rel = path.relative(main, rd)
  if (!run(main, ['status', '--porcelain', '--untracked-files=all', '--', rel])) return []
  fs.cpSync(rd, path.join(wt, rel), { recursive: true, force: true })
  if (run(main, ['ls-files', '--', rel])) {
    run(main, ['checkout', '--', rel])
    run(main, ['clean', '-fdq', '--', rel])
  } else {
    fs.rmSync(rd, { recursive: true, force: true })
  }
  return [rel]
}

/**
 * 需求目录所在环境是否就绪。
 * 在工作树里：workspace 分支是 feat-<短名>（或 feat-<短名>-<组名>），每个子模块都检出在同名分支上。
 * 在主工作区：工作树默认关闭；只有 worktreeDecision 认为需要时才算未就绪。
 */
export function worktreeGap(rdDir: string): string | null {
  const root = findRepoRoot(rdDir)
  const gitDir = tryRun(root, ['rev-parse', '--path-format=absolute', '--git-dir'])
  const common = tryRun(root, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  if (!gitDir || !common) return `不是 git 仓库: ${root}`
  if (path.resolve(gitDir) === path.resolve(common)) {
    const d = worktreeDecision(root, path.basename(rdDir))
    return d.required ? `需要独立工作树（${d.reasons.join('；')}），需求目录还在主工作区` : null
  }
  const expected = branchFor(path.basename(rdDir))
  const branch = tryRun(root, ['branch', '--show-current']) || ''
  if (!branch) return `工作树 ${root} 处于游离 HEAD，应在 ${expected}`
  if (!belongsTo(branch, expected)) {
    return `工作树分支是 ${branch}，与需求不符，应为 ${expected}`
  }
  for (const sub of submodulePaths(root)) {
    const dir = path.join(root, sub)
    if (!hasCheckout(dir)) return `子模块 ${sub} 未在工作树里检出`
    const subBranch = tryRun(dir, ['branch', '--show-current']) || ''
    if (subBranch !== branch) return `子模块 ${sub} 的分支是 ${subBranch || '游离 HEAD'}，应与 workspace 同为 ${branch}`
  }
  return null
}

function mainIsDirty(main: string): boolean {
  return (
    dirtyLines(main, []).length > 0 ||
    submodulePaths(main).some((sub) => hasCheckout(path.join(main, sub)) && dirtyLines(path.join(main, sub), []).length > 0)
  )
}

/**
 * 判断环境是否就绪。工作树默认关闭，worktreeDecision 认为需要时才建独立工作树，
 * workspace 和每个子模块都建同名分支，并把主工作区里这个需求目录的未提交内容搬进去。重复执行只补缺。
 * from 给定时（如分组分支从需求分支拉出），新分支以各仓库里的 from 为基线；某仓库没有 from 时按默认规则。
 */
export function initWorktree(start: string, name: string, from?: string): WorktreeInitReport {
  const main = mainRoot(start)
  const branch = branchFor(name)
  const existing = listWorktrees(main).find(
    (w) => w.branch === branch && path.resolve(w.path) !== path.resolve(main),
  )
  const decision: WorktreeDecision = existing
    ? { required: true, reasons: [`已有工作树 ${existing.path}`] }
    : worktreeDecision(main, name, from)
  if (!decision.required) {
    return {
      required: false,
      reasons: [],
      ready: true,
      created: false,
      moved: [],
      worktree: main,
      branch,
      repos: [],
      links: [],
      main_dirty: mainIsDirty(main),
      next_action: `工作树未开启：需求澄清没有要求，主工作区也没有其他需求在跑。在主工作区继续，代码段再开 ${branch}`,
    }
  }
  if (!existing && (tryRun(main, ['branch', '--show-current']) || '') === branch) {
    throw new Error(`主工作区正检出 ${branch}。先把主工作区切回默认分支，再建工作树`)
  }
  const wt = existing ? existing.path : worktreeDir(main, branch)
  let created = false
  let base: string | undefined

  if (!existing) {
    if (!isEmptyDir(wt)) throw new Error(`目标目录已存在且非空: ${wt}`)
    tryRun(main, ['fetch', '-q', 'origin'])
    fs.mkdirSync(path.dirname(wt), { recursive: true })
    if (refExists(main, `refs/heads/${branch}`)) {
      run(main, ['worktree', 'add', wt, branch])
    } else {
      if (from && !refExists(main, `refs/heads/${from}`)) throw new Error(`workspace 没有基线分支 ${from}`)
      base = from || baseRef(main)
      run(main, ['worktree', 'add', '--no-track', '-b', branch, wt, base])
    }
    created = true
  }

  const repos: RepoBranch[] = [{ repo: '.', path: wt, branch: run(wt, ['branch', '--show-current']) }]
  for (const sub of submodulePaths(wt)) {
    const subMain = path.join(main, sub)
    const subWt = path.join(wt, sub)
    if (!hasCheckout(subMain)) throw new Error(`主工作区的子模块 ${sub} 未初始化，先 git submodule update --init`)
    if (!hasCheckout(subWt)) {
      if (!isEmptyDir(subWt)) throw new Error(`子模块目录非空却没有检出: ${subWt}`)
      if (refExists(subMain, `refs/heads/${branch}`)) {
        run(subMain, ['worktree', 'add', subWt, branch])
      } else if (from && refExists(subMain, `refs/heads/${from}`)) {
        run(subMain, ['worktree', 'add', '--no-track', '-b', branch, subWt, from])
      } else {
        const pinned = run(wt, ['rev-parse', `HEAD:${sub}`])
        if (!refExists(subMain, `${pinned}^{commit}`)) tryRun(subMain, ['fetch', '-q', 'origin'])
        run(subMain, ['worktree', 'add', '--no-track', '-b', branch, subWt, pinned])
      }
      created = true
    }
    repos.push({ repo: sub, path: subWt, branch: run(subWt, ['branch', '--show-current']) })
  }

  const links = linkShared(main, wt)
  const moved = existing ? [] : moveRdDir(main, wt, name)
  const wrong = repos.filter((r) => r.branch !== branch)
  const mainDirty = mainIsDirty(main)
  const common = { required: true, reasons: decision.reasons, created, moved, worktree: wt }
  if (wrong.length) {
    return {
      ...common,
      ready: false,
      branch,
      base,
      repos,
      links,
      main_dirty: mainDirty,
      next_action: `工作树里这些仓库不在 ${branch} 上：${wrong.map((r) => `${r.repo}@${r.branch || '游离 HEAD'}`).join(' ')}。切到 ${branch} 后再跑 worktree-init`,
    }
  }
  return {
    ...common,
    ready: true,
    branch,
    base,
    repos,
    links,
    main_dirty: mainDirty,
    next_action: `工作树已开启（${decision.reasons.join('；')}）。进入 ${wt}，后续所有修改都在这个工作树里进行${moved.length ? `；已把 ${moved.join('、')} 从主工作区搬进工作树` : ''}${mainDirty ? '（主工作区还有其他未提交的改动，它们不在工作树里）' : ''}`,
  }
}

/**
 * 需求完成后清理本地工作树：先确认工作树干净、每个仓库的开发分支已推到远端并合入默认分支，
 * 再删子模块工作树、workspace 工作树和本地开发分支。force 跳过检查、直接丢弃工作树，但保留本地分支。
 */
export function cleanWorktree(start: string, name: string, force = false): WorktreeCleanReport {
  const main = mainRoot(start)
  const branch = branchFor(name)
  const entry = listWorktrees(main).find((w) => w.branch === branch)
  const result: WorktreeCleanReport = {
    cleaned: false,
    worktree: entry?.path || worktreeDir(main, branch),
    branch,
    problems: [],
    removed: [],
    deleted_branches: [],
    next_action: '',
  }
  if (!entry) {
    tryRun(main, ['worktree', 'prune'])
    result.cleaned = true
    result.next_action = `没有检出 ${branch} 的工作树，无需清理`
    return result
  }
  const wt = entry.path
  if (path.resolve(wt) === path.resolve(main)) throw new Error('不能清理主工作区')

  const subs = submodulePaths(wt).filter((sub) => hasCheckout(path.join(wt, sub)))
  const shared = sharedPaths(main)
  if (!force) {
    const repos = [{ rel: '.', dir: wt }, ...subs.map((sub) => ({ rel: sub, dir: path.join(wt, sub) }))]
    for (const r of repos) {
      const dirty = dirtyLines(r.dir, r.rel === '.' ? shared : [])
      if (dirty.length) result.problems.push(`${r.rel} 有未提交的改动: ${dirty.slice(0, 5).join('; ')}`)
      const gap = deployGap(r.dir, branch, true)
      if (gap) result.problems.push(`${r.rel}: ${gap}`)
    }
    if (result.problems.length) {
      result.next_action =
        '先完成部署段（提交、推送开发分支并合入默认分支），再清理。确认放弃本需求的本地改动时加 --force'
      return result
    }
  }

  unlinkShared(main, wt)
  for (const sub of subs) {
    const subWt = path.join(wt, sub)
    run(path.join(main, sub), ['worktree', 'remove', '--force', subWt])
    result.removed.push(subWt)
  }
  run(main, ['worktree', 'remove', '--force', wt])
  result.removed.push(wt)
  tryRun(main, ['worktree', 'prune'])
  for (const sub of subs) tryRun(path.join(main, sub), ['worktree', 'prune'])
  const parent = path.dirname(wt)
  if (parent === path.dirname(worktreeDir(main, branch)) && isEmptyDir(parent)) fs.rmdirSync(parent)

  if (!force) {
    for (const [rel, repo] of [['.', main], ...subs.map((sub) => [sub, path.join(main, sub)])] as Array<
      [string, string]
    >) {
      if (refExists(repo, `refs/heads/${branch}`) && tryRun(repo, ['branch', '-D', branch]) !== null) {
        result.deleted_branches.push(`${rel}@${branch}`)
      }
    }
  }
  result.cleaned = true
  const inside = path.resolve(process.cwd()).startsWith(path.resolve(wt))
  result.next_action = force
    ? `已丢弃工作树 ${wt}，本地分支 ${branch} 保留${inside ? '。当前目录已被删除，回到主工作区' : ''}`
    : `已清理工作树 ${wt} 和本地分支 ${branch}。主工作区的默认分支落后时，在主工作区执行 git pull --ff-only${inside ? '。当前目录已被删除，回到主工作区' : ''}`
  return result
}
