import fs from 'node:fs'
import path from 'node:path'
import { deployGap, localEnv, parseEnv, remoteDefaultBranch, resolveRepoPath } from './evaluate.js'
import type { DeployFailure, DeployRepo, DeployReport, DeployStepName } from './types.js'
import { run, submodulePaths, tryRun } from './worktree.js'

const DEFAULT_NAMES = new Set(['main', 'master'])
/** 门禁本地重试计数，不进提交。 */
const ATTEMPTS_FILE = '.gate-attempts.json'

/** 密钥类文件：.env、.env.*、*.env。需求目录的门禁配置 workflow.env 要提交，不算。 */
export function isSecretFile(p: string): boolean {
  const name = path.basename(p)
  if (name === 'workflow.env') return false
  return /^\.env/.test(name) || /\.env$/.test(name)
}

/** 数据目录：data.conf 的 data_dir（相对仓库根），没有就是 data。 */
function dataDir(root: string): string {
  try {
    const conf = JSON.parse(fs.readFileSync(path.join(root, 'data.conf'), 'utf8')) as { data_dir?: string }
    const d = conf.data_dir?.trim()
    if (d && !path.isAbsolute(d)) return d.replace(/^\.\//, '').replace(/\/+$/, '')
  } catch {
    // 没有 data.conf 按默认
  }
  return 'data'
}

function changedPaths(repo: string): string[] {
  const out = tryRun(repo, ['status', '--porcelain', '-z', '--untracked-files=all']) || ''
  return out
    .split('\0')
    .filter(Boolean)
    .map((e) => (e.length > 3 && e[2] === ' ' ? e.slice(3) : e))
}

/** git 调用不弹凭据提示，本地地址不走代理。执行完恢复环境变量。 */
function withGitEnv<T>(fn: () => T): T {
  const keys = ['GIT_TERMINAL_PROMPT', 'NO_PROXY', 'no_proxy'] as const
  const saved = keys.map((k) => process.env[k])
  const local = localEnv()
  process.env.GIT_TERMINAL_PROMPT = '0'
  process.env.NO_PROXY = local.NO_PROXY
  process.env.no_proxy = local.no_proxy
  try {
    return fn()
  } finally {
    keys.forEach((k, i) => {
      if (saved[i] === undefined) delete process.env[k]
      else process.env[k] = saved[i]
    })
  }
}

/** rev 里记录的子模块指针；不给 rev 时取暂存区。不是子模块返回空串。 */
function gitlink(repo: string, sub: string, rev?: string): string {
  const out = rev ? tryRun(repo, ['ls-tree', rev, '--', sub]) : tryRun(repo, ['ls-files', '-s', '--', sub])
  return /^160000 (?:commit )?([0-9a-f]{40,64})/.exec(out || '')?.[1] || ''
}

/** 子模块指针检查不通过的原因。只有 not-merged 需要补 deploy= 行。 */
type SubmoduleGapKind = 'not-checked-out' | 'fetch-failed' | 'no-default' | 'not-merged' | 'regressed'
interface SubmoduleGap {
  sub: string
  kind: SubmoduleGapKind
  /** 原因与处理办法，一句话说完。 */
  reason: string
}

const short = (p: string) => p.slice(0, 7)

/**
 * 提交前检查 repo 的每个子模块指针，返回不满足的子模块，空数组表示通过。
 *
 * - 将提交的指针：子模块已检出时是它的 HEAD（git add -A 会记录它），未检出时是暂存区记录的（git add -A 不改它）。
 * - 本 RD 没改该子模块：将提交的指针和 HEAD 记录的指针都等于开发分支与 def 的 merge-base 记录的指针。
 *   这时合并 def 会直接取主干的指针，不检查，也不因主干指针前进而拒绝。
 * - 改了：已提交、已暂存或将提交的指针，凡与 def 记录的不同，都必须已被子模块的远端默认分支包含（not-merged）；
 *   并且 def 记录的指针必须是将提交指针的祖先或相同（regressed），否则合入后主干指针会后退。
 * 只拒绝，不改工作区，不跑 git submodule update。
 */
function submoduleGaps(repo: string, def: string, branch: string): SubmoduleGap[] {
  const gaps: SubmoduleGap[] = []
  tryRun(repo, ['fetch', '-q', 'origin'])
  const mergeBase = tryRun(repo, ['merge-base', 'HEAD', def]) || ''
  for (const sub of submodulePaths(repo)) {
    const dir = path.join(repo, sub)
    const checkedOut = fs.existsSync(path.join(dir, '.git'))
    const base = gitlink(repo, sub, def)
    const head = gitlink(repo, sub, 'HEAD')
    const staged = gitlink(repo, sub)
    const next = checkedOut ? tryRun(dir, ['rev-parse', 'HEAD']) || '' : staged
    const forked = mergeBase ? gitlink(repo, sub, mergeBase) : ''
    if (forked && next === forked && head === forked) continue

    const pending = [...new Set([head, staged, next])].filter((p) => p && p !== base)
    if (!pending.length) continue
    if (!checkedOut) {
      gaps.push({
        sub,
        kind: 'not-checked-out',
        reason: `子模块未检出，将提交的指针 ${short(next || pending[0])} 与主干 ${def} 记录的 ${short(base) || '（无）'} 不同，无法确认已合入、不后退。先执行 git submodule update --init -- ${sub}，再重跑 deploy`,
      })
      continue
    }
    if (tryRun(dir, ['fetch', '-q', 'origin']) === null) {
      gaps.push({
        sub,
        kind: 'fetch-failed',
        reason: `在 ${sub} 里 git fetch origin 失败（网络不通或远端不可达），无法确认指针已合入。检查网络和 ${sub} 的 origin 地址后重跑 deploy`,
      })
      continue
    }
    const subDef = remoteDefaultBranch(dir)
    if (!subDef) {
      gaps.push({
        sub,
        kind: 'no-default',
        reason: `${sub} 找不到远端默认分支 origin/HEAD、origin/master 或 origin/main。在 ${sub} 里执行 git remote set-head origin -a 后重跑 deploy`,
      })
      continue
    }
    const missing = pending.filter((p) => tryRun(dir, ['merge-base', '--is-ancestor', p, subDef]) === null)
    if (missing.length) {
      gaps.push({
        sub,
        kind: 'not-merged',
        reason: `指针 ${missing.map(short).join('、')} 不在 ${subDef} 里。应先部署 ${sub}：在 workflow.env 加 deploy=${sub} ${branch}`,
      })
    }
    if (base && next && next !== base && tryRun(dir, ['merge-base', '--is-ancestor', base, next]) === null) {
      gaps.push({
        sub,
        kind: 'regressed',
        reason:
          `指针会后退：主干 ${def} 记录 ${short(base)}，将提交 ${short(next)}，${short(base)} 不是 ${short(next)} 的祖先。` +
          `子模块检出落后于主干，先在 ${sub} 里 git fetch 并切到包含 ${short(base)} 的提交（例如合并 ${subDef}），` +
          `或执行 git submodule update -- ${sub}，再重跑 deploy`,
      })
    }
  }
  return gaps
}

function errText(e: unknown): string {
  return (e instanceof Error ? e.message : String(e)).split('\n').slice(0, 3).join(' ')
}

/**
 * 部署段：子模块在前、workspace 在后，每个仓库依次提交、合并远端默认分支、推开发分支、快进合入默认分支并自检。
 * 任一步失败立即停止，后面的仓库不执行。不 checkout 默认分支，不 --force。
 */
export function deploy(root: string, dir: string, message?: string): DeployReport {
  return withGitEnv(() => deployInner(root, dir, message))
}

function deployInner(root: string, dir: string, message?: string): DeployReport {
  const env = parseEnv(path.join(dir, 'workflow.env'))
  const report: DeployReport = { dir, ok: false, repos: [], failed: null, next_action: '' }
  if (!env.deploy.length) {
    report.failed = { repo: '', step: 'config', reason: 'workflow.env 没有 deploy= 行' }
    report.next_action = '先在 workflow.env 为每个改动的仓库写 deploy=<仓库路径> <开发分支>，再跑 deploy'
    return report
  }
  const subs = new Set(submodulePaths(root))
  const norm = (r: string) => r.replace(/^\.\//, '').replace(/\/+$/, '') || '.'
  const rank = (r: string) => (subs.has(norm(r)) ? 0 : norm(r) === '.' ? 2 : 1)
  const items = [...env.deploy].sort((a, b) => rank(a.repo) - rank(b.repo))
  const data = dataDir(root)

  for (const item of items) {
    const repo = resolveRepoPath(root, item.repo)
    const entry: DeployRepo = { repo: item.repo, branch: item.branch, default_branch: '', steps: [] }
    report.repos.push(entry)
    const fail = (step: DeployStepName, reason: string, extra: Partial<DeployFailure> = {}, cause = '部署') => {
      entry.steps.push({ step, ok: false, detail: reason })
      report.failed = { repo: item.repo, step, reason, ...extra }
      report.next_action =
        cause === '部署'
          ? `${item.repo} 在 ${step} 停下：${reason}。处理后重跑 deploy`
          : `${item.repo} 在 ${step} 停下：${reason}。导致失败的阶段是「${cause}」：在开发分支上处理后重跑 deploy`
      return report
    }
    const pass = (step: DeployStepName, detail?: string) => entry.steps.push(detail ? { step, ok: true, detail } : { step, ok: true })

    if (tryRun(repo, ['rev-parse', '--git-dir']) === null) return fail('check-branch', `不是 git 仓库: ${item.repo}`)
    const def = remoteDefaultBranch(repo)
    if (!def) return fail('check-branch', '找不到远端默认分支 origin/HEAD、origin/master 或 origin/main')
    const defName = def.replace(/^origin\//, '')
    entry.default_branch = defName
    if (item.branch === defName || DEFAULT_NAMES.has(item.branch)) {
      return fail('check-branch', `开发分支不能是默认分支 ${item.branch}`)
    }
    const current = tryRun(repo, ['branch', '--show-current']) || ''
    if (current !== item.branch) {
      return fail('check-branch', `当前分支是 ${current || '游离 HEAD'}，deploy= 写的是 ${item.branch}`)
    }
    pass('check-branch')

    const gaps = submoduleGaps(repo, def, item.branch)
    if (gaps.length) {
      return fail('commit', `子模块指针检查未通过：${gaps.map((g) => `${g.sub} ${g.reason}`).join('；')}`)
    }

    const changed = changedPaths(repo).filter((p) => path.basename(p) !== ATTEMPTS_FILE)
    if (changed.length) {
      const prefix = path.relative(root, repo).split(path.sep).join('/')
      const forbidden = changed.filter((p) => {
        const full = prefix && !prefix.startsWith('..') ? `${prefix}/${p}` : p
        return isSecretFile(p) || full === data || full.startsWith(`${data}/`)
      })
      if (forbidden.length) return fail('commit', `改动里有 .env 或数据目录文件: ${forbidden.join(' ')}`, {}, '代码')
      if (!message?.trim()) return fail('commit', '开发分支有未提交的改动，需要 --message <提交说明>')
      try {
        run(repo, ['add', '-A', '--', '.', `:(exclude,glob)**/${ATTEMPTS_FILE}`])
        run(repo, ['commit', '-q', '-m', message.trim()])
      } catch (e) {
        return fail('commit', errText(e))
      }
      pass('commit', `提交 ${run(repo, ['rev-parse', '--short', 'HEAD'])}`)
    } else {
      pass('commit', '无改动')
    }

    if (tryRun(repo, ['fetch', '-q', 'origin']) === null) return fail('fetch-merge', 'git fetch origin 失败')
    const before = run(repo, ['rev-parse', 'HEAD'])
    try {
      run(repo, ['merge', '--no-edit', '-q', def])
    } catch (e) {
      const conflicts = (tryRun(repo, ['diff', '--name-only', '--diff-filter=U']) || '').split('\n').filter(Boolean)
      tryRun(repo, ['merge', '--abort'])
      if (conflicts.length) {
        return fail('fetch-merge', `合并 ${def} 冲突，已 git merge --abort`, { conflict_files: conflicts }, '代码')
      }
      return fail('fetch-merge', `合并 ${def} 失败: ${errText(e)}`)
    }
    pass('fetch-merge', run(repo, ['rev-parse', 'HEAD']) === before ? '已是最新' : `已合并 ${def}`)

    try {
      run(repo, ['push', '-q', '-u', 'origin', item.branch])
    } catch (e) {
      return fail('push-branch', `推送开发分支被拒: ${errText(e)}`)
    }
    pass('push-branch')

    try {
      run(repo, ['push', '-q', 'origin', `${item.branch}:${defName}`])
    } catch (e) {
      return fail('push-default', `快进合入 ${defName} 被拒（非快进），远端默认分支未变: ${errText(e)}`)
    }
    pass('push-default')

    const gap = deployGap(repo, item.branch, true)
    if (gap) return fail('verify', gap)
    pass('verify')
    entry.merged_commit = run(repo, ['rev-parse', 'HEAD'])
  }
  report.ok = true
  report.next_action = '各仓库的开发分支已推送并快进合入默认分支。跑 next 确认部署段通过'
  return report
}
