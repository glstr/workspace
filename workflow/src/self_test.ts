import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeContext } from './context.js'
import { deploy, isSecretFile } from './deploy.js'
import { evaluate } from './evaluate.js'
import { kbLookup, loadLayoutTable } from './kb.js'
import { rdNew } from './rd_new.js'
import { crApprove, crRange, reviewApprove } from './review.js'
import { loadStageMap, validateStageMap } from './stage_map.js'
import { WORKFLOW, type GateReport, type StageName } from './types.js'
import { branchFor, cleanWorktree, initWorktree, worktreeDir, worktreeGap } from './worktree.js'

function write(p: string, body: string) {
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, body, 'utf8')
}

const CLARIFY = `# 需求澄清

## 提出人
张三

## 修改背景
现有流程缺这一步

## 修改的项目
drama_walker

## 具体内容
增加示例功能

## 边界
不做支付
`

const CLARIFY_TECH_ON = `${CLARIFY}
## 技术评审

开启
`

const REQ = `### F01 甲
验收：能看见
## 用户动线
从入口到完成。
\`\`\`mermaid
flowchart TD
  A-->B
\`\`\`
`

const TECH = `## 整体架构
架构图
\`\`\`mermaid
flowchart TD
  UI-->API
\`\`\`
## 功能流程
\`\`\`mermaid
sequenceDiagram
  FE->>BE: call
\`\`\`
## 详细设计
改动点：ok.txt
影响面：新增文件
现有流程：无
现有功能：无
依赖：无
实现顺序：1. ok.txt
## 接口
### 创建
变更：新增
请求 POST /demo/item
请求参数 id
返回参数 code
示例 {"code":0}
## 数据模型
索引 idx_id
\`\`\`sql
SELECT id FROM t WHERE id=1
\`\`\`
## 测试方案
### 前端测试
浏览器操作：打开页面并提交
### 后端测试
HTTP 接口测试脚本 tests/be.py。对返回参数做断言。
| 用例 | 接口 | 变更 | 方向 | 断言 |
| BE-01 创建成功 | POST /demo/item | 新增 | 正向 | code=0 |
| BE-02 参数为空 | POST /demo/item | 新增 | 反向 | code 非 0 |
F01 落在 ok.txt
`

const BE_PY = `"""使用说明
python3 tests/be.py
"""
# BE-01 创建成功
# BE-02 参数为空
import urllib.request
print("断言 code")
`

const BE_OK = `#!/bin/sh
cat <<'EOF'
# 测试报告

## 总结
用例总数: 2
通过: 2
未通过: 0
- BE-01 创建成功 | POST /demo/item | 通过
- BE-02 参数为空 | POST /demo/item | 通过

## 用例
### BE-01 创建成功
名称: BE-01 创建成功
测试接口: POST /demo/item
测试场景: 创建成功
测试预期: code=0
请求内容: {"id":"1"}
返回结果: {"code":0}
是否通过: 通过

### BE-02 参数为空
名称: BE-02 参数为空
测试接口: POST /demo/item
测试场景: 参数为空
测试预期: code 非 0
请求内容: {}
返回结果: {"code":1}
是否通过: 通过
EOF
`

const PROG = '## 1. 功能 F01（0/1）\n\n- [ ] A1 待做\n'
const CR_OK = '{"status":"approved","skill":"code-review","blocking":[]}\n'
const CR_REPORT = `# 代码评审报告

## 代码实现的功能
- F01 示例功能

## 对现有系统的影响
- 无

## 代码CR意见
无阻塞性问题
`

/** 建一个带裸远端的仓库：stage 决定开发分支推到哪一步。返回 deploy= 行。 */
function gitFixture(dir: string, stage: 'local' | 'pushed' | 'merged'): string {
  const run = (cwd: string, ...args: string[]) =>
    execFileSync('git', args, { cwd, stdio: 'ignore', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
  const remote = path.join(dir, 'remote.git')
  const repo = path.join(dir, 'repo')
  fs.mkdirSync(repo, { recursive: true })
  run(dir, 'init', '-q', '--bare', '-b', 'master', remote)
  run(repo, 'init', '-q', '-b', 'master')
  run(repo, 'config', 'user.email', 'gate@example.com')
  run(repo, 'config', 'user.name', 'gate')
  write(path.join(repo, 'a.txt'), 'a\n')
  run(repo, 'add', '.')
  run(repo, 'commit', '-q', '-m', 'base')
  run(repo, 'remote', 'add', 'origin', remote)
  run(repo, 'push', '-q', '-u', 'origin', 'master')
  run(repo, 'remote', 'set-head', 'origin', 'master')
  run(repo, 'checkout', '-q', '-b', 'feat-demo')
  write(path.join(repo, 'b.txt'), 'b\n')
  run(repo, 'add', '.')
  run(repo, 'commit', '-q', '-m', 'feature')
  if (stage !== 'local') run(repo, 'push', '-q', '-u', 'origin', 'feat-demo')
  if (stage === 'merged') {
    run(repo, 'checkout', '-q', 'master')
    run(repo, 'merge', '-q', 'feat-demo')
    run(repo, 'push', '-q', 'origin', 'master')
  }
  return `deploy=${repo} feat-demo\n`
}

/** 带子模块的 workspace：远端两个裸仓库，主工作区已初始化子模块，并有被忽略的 data/ 与 .local/。 */
function worktreeFixture(dir: string): string {
  const env = {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_AUTHOR_NAME: 'gate',
    GIT_AUTHOR_EMAIL: 'gate@example.com',
    GIT_COMMITTER_NAME: 'gate',
    GIT_COMMITTER_EMAIL: 'gate@example.com',
  }
  const run = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'protocol.file.allow=always', ...args], { cwd, stdio: 'ignore', env })
  const subRemote = path.join(dir, 'sub.git')
  const wsRemote = path.join(dir, 'ws.git')
  const seed = path.join(dir, 'seed')
  const main = path.join(dir, 'workspace')
  fs.mkdirSync(seed, { recursive: true })
  run(dir, 'init', '-q', '--bare', '-b', 'master', subRemote)
  run(dir, 'init', '-q', '--bare', '-b', 'main', wsRemote)
  const subSeed = path.join(dir, 'sub-seed')
  fs.mkdirSync(subSeed)
  run(subSeed, 'init', '-q', '-b', 'master')
  write(path.join(subSeed, 'a.txt'), 'a\n')
  run(subSeed, 'add', '.')
  run(subSeed, 'commit', '-q', '-m', 'sub base')
  run(subSeed, 'push', '-q', subRemote, 'master')
  run(seed, 'init', '-q', '-b', 'main')
  run(seed, 'submodule', 'add', '-q', subRemote, 'futty_golang')
  write(path.join(seed, 'data.conf'), '{"data_dir": "data"}\n')
  write(path.join(seed, '.gitignore'), '/data/\n/.local/\n')
  write(path.join(seed, 'doc', 'rd', 'demo', '.keep'), '')
  write(path.join(seed, 'workflow', 'src', 'cli.ts'), '// fixture\n')
  run(seed, 'add', '.')
  run(seed, 'commit', '-q', '-m', 'ws base')
  run(seed, 'push', '-q', wsRemote, 'main')
  run(dir, 'clone', '-q', '--recurse-submodules', wsRemote, main)
  run(path.join(main, 'futty_golang'), 'remote', 'set-head', 'origin', 'master')
  write(path.join(main, 'data', 'keep.txt'), 'keep\n')
  write(path.join(main, '.local', 'google-oauth.env'), 'X=1\n')
  return main
}

function worktreeCases(base: string, fail: { n: number }) {
  const check = (label: string, ok: boolean, detail = '') => {
    if (ok) console.log(`PASS ${label}`)
    else {
      console.error(`FAIL ${label}${detail ? `: ${detail}` : ''}`)
      fail.n++
    }
  }
  const env = {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_AUTHOR_NAME: 'gate',
    GIT_AUTHOR_EMAIL: 'gate@example.com',
    GIT_COMMITTER_NAME: 'gate',
    GIT_COMMITTER_EMAIL: 'gate@example.com',
  }
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env }).trim()

  check('分支名取自需求短名', branchFor('RD006-device-auth') === 'feat-device-auth' && branchFor('feat-x-ui') === 'feat-x-ui')

  const main = worktreeFixture(path.join(base, 'wt'))
  const rdInMain = path.join(main, 'doc', 'rd', 'demo', 'RD001-demo')
  write(path.join(rdInMain, 'clarification.md'), CLARIFY)
  const off = initWorktree(main, 'RD001-demo')
  check(
    '工作树默认关闭',
    !off.required && !off.created && worktreeGap(rdInMain) === null && !fs.existsSync(worktreeDir(main, 'feat-demo')),
    JSON.stringify(off),
  )

  write(path.join(rdInMain, 'clarification.md'), `${CLARIFY}\n## 工作树\n\n开启\n`)
  check('需求澄清开启后主工作区里的需求环境未就绪', /需求澄清要求开启工作树/.test(worktreeGap(rdInMain) || ''))
  const first = initWorktree(main, 'RD001-demo')
  const wt = first.worktree
  const sub = path.join(wt, 'futty_golang')
  const rdInWt = path.join(wt, 'doc', 'rd', 'demo', 'RD001-demo')
  check(
    'worktree-init 按需求澄清建工作树与同名分支',
    first.required &&
      first.ready &&
      first.created &&
      fs.existsSync(path.join(wt, 'data.conf')) &&
      git(wt, 'branch', '--show-current') === 'feat-demo' &&
      git(sub, 'branch', '--show-current') === 'feat-demo',
    JSON.stringify(first),
  )
  check(
    'worktree-init 把需求目录从主工作区搬进工作树',
    fs.existsSync(path.join(rdInWt, 'clarification.md')) && !fs.existsSync(rdInMain) && git(main, 'status', '--porcelain') === '',
    JSON.stringify(first.moved),
  )
  check(
    'worktree-init 共享主工作区的 data 与 .local',
    fs.readFileSync(path.join(wt, 'data', 'keep.txt'), 'utf8') === 'keep\n' &&
      fs.existsSync(path.join(wt, '.local', 'google-oauth.env')) &&
      !/(data|\.local)$/m.test(git(wt, 'status', '--porcelain')),
    git(wt, 'status', '--porcelain'),
  )
  const again = initWorktree(wt, 'RD001-demo')
  check(
    'worktree-init 重复执行只报告就绪',
    again.ready && !again.created && fs.realpathSync(again.worktree) === fs.realpathSync(wt),
  )
  check('工作树里的需求环境就绪', worktreeGap(rdInWt) === null, worktreeGap(rdInWt) || '')

  const otherRd = path.join(main, 'doc', 'rd', 'demo', 'RD003-other')
  write(path.join(otherRd, 'clarification.md'), CLARIFY)
  const busy = initWorktree(main, 'RD004-busy')
  check(
    '主工作区已有其他需求在跑时开启工作树',
    busy.required && busy.created && busy.reasons.some((r) => r.includes('RD003-other')),
    JSON.stringify(busy.reasons),
  )
  check('主工作区里正在跑的需求自己不需要工作树', worktreeGap(otherRd) === null, worktreeGap(otherRd) || '')
  cleanWorktree(main, 'RD004-busy', true)
  fs.rmSync(otherRd, { recursive: true })

  write(path.join(sub, 'b.txt'), 'b\n')
  git(sub, 'add', '.')
  git(sub, 'commit', '-q', '-m', 'sub feature')
  git(wt, 'add', '.')
  git(wt, 'commit', '-q', '-m', 'rd and bump')
  const group = initWorktree(main, 'feat-demo-ui', 'feat-demo')
  const groupRd = path.join(group.worktree, 'doc', 'rd', 'demo', 'RD001-demo')
  fs.mkdirSync(groupRd, { recursive: true })
  check(
    'worktree-init --from 从需求分支拉出分组工作树',
    group.ready &&
      git(group.worktree, 'rev-parse', 'HEAD') === git(wt, 'rev-parse', 'HEAD') &&
      git(path.join(group.worktree, 'futty_golang'), 'rev-parse', 'HEAD') === git(sub, 'rev-parse', 'HEAD') &&
      worktreeGap(groupRd) === null,
    JSON.stringify(group),
  )
  cleanWorktree(main, 'feat-demo-ui', true)

  const blocked = cleanWorktree(main, 'RD001-demo')
  check(
    'worktree-clean 未推送时拒绝清理',
    !blocked.cleaned && fs.existsSync(wt) && blocked.problems.some((p) => p.includes('未推送')),
    blocked.problems.join(' | '),
  )

  for (const [dir, def] of [
    [sub, 'master'],
    [wt, 'main'],
  ] as const) {
    git(dir, 'push', '-q', '-u', 'origin', 'feat-demo')
    git(dir, 'push', '-q', 'origin', `feat-demo:${def}`)
  }
  const cleaned = cleanWorktree(main, 'RD001-demo')
  check(
    'worktree-clean 合入后删除工作树和本地分支',
    cleaned.cleaned &&
      !fs.existsSync(wt) &&
      fs.readFileSync(path.join(main, 'data', 'keep.txt'), 'utf8') === 'keep\n' &&
      git(main, 'branch', '--list', 'feat-demo') === '' &&
      git(path.join(main, 'futty_golang'), 'branch', '--list', 'feat-demo') === '',
    JSON.stringify(cleaned),
  )

  const drop = initWorktree(main, 'RD002-drop', 'main')
  write(path.join(drop.worktree, 'scratch.txt'), 'x\n')
  const forced = cleanWorktree(main, 'feat-drop', true)
  check(
    'worktree-clean --force 丢弃工作树但保留分支',
    forced.cleaned &&
      !fs.existsSync(drop.worktree) &&
      fs.existsSync(path.join(main, 'data', 'keep.txt')) &&
      git(main, 'branch', '--list', 'feat-drop') !== '',
    JSON.stringify(forced),
  )
}

/** print-stages 无参数输出，改动前记录的字节。 */
const PRINT_STAGES_BASELINE = `{
  "workflow": [
    "需求澄清",
    "需求文档",
    "需求评审",
    "技术文档",
    "技术评审",
    "执行方案",
    "代码",
    "代码评审",
    "自动化测试",
    "部署"
  ]
}
`

const CLI_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cli.ts')

function runCli(root: string, ...args: string[]) {
  return spawnSync('npx', ['--yes', 'tsx', CLI_PATH, ...args], { cwd: root, encoding: 'utf8' })
}

/** 目录树快照：相对路径 + 文件内容摘要。 */
function treeSnapshot(dir: string): string {
  const out: string[] = []
  const walk = (d: string) => {
    for (const name of fs.readdirSync(d).sort()) {
      const p = path.join(d, name)
      const rel = path.relative(dir, p)
      if (fs.statSync(p).isDirectory()) {
        out.push(`${rel}/`)
        walk(p)
      } else {
        out.push(`${rel} ${createHash('sha256').update(fs.readFileSync(p)).digest('hex')}`)
      }
    }
  }
  walk(dir)
  return out.join('\n')
}

function stageOf(report: GateReport, name: StageName) {
  return report.stages.find((s) => s.name === name)
}

function readOr(p: string, fallback = ''): string {
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : fallback
}

function cliCases(root: string, base: string, fail: { n: number }) {
  const check = (label: string, ok: boolean, detail = '') => {
    if (ok) console.log(`PASS ${label}`)
    else {
      console.error(`FAIL ${label}${detail ? `: ${detail}` : ''}`)
      fail.n++
    }
  }
  const env = {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_AUTHOR_NAME: 'gate',
    GIT_AUTHOR_EMAIL: 'gate@example.com',
    GIT_COMMITTER_NAME: 'gate',
    GIT_COMMITTER_EMAIL: 'gate@example.com',
  }
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env }).trim()
  const isAncestor = (repo: string, a: string, b: string) => {
    try {
      git(repo, 'merge-base', '--is-ancestor', a, b)
      return true
    } catch {
      return false
    }
  }
  const devBranch = (main: string, branch: string) => {
    for (const r of [main, path.join(main, 'futty_golang')]) {
      git(r, 'config', 'user.name', 'gate')
      git(r, 'config', 'user.email', 'gate@example.com')
      git(r, 'checkout', '-q', '-b', branch)
    }
  }

  // CLI-01 deploy 正向：子模块在前，两边都推送并快进合入默认分支
  const ext = path.join(base, 'deploy-ext')
  write(path.join(ext, 'ok.txt'), 'ok\n')
  write(path.join(ext, 'fe.sh'), '#!/bin/sh\nexit 0\n')
  write(path.join(ext, 'be.sh'), BE_OK)
  const main = worktreeFixture(path.join(base, 'deploy-ok'))
  const sub = path.join(main, 'futty_golang')
  devBranch(main, 'feat-x')
  write(path.join(sub, 'b.txt'), 'b\n')
  const rd = path.join(main, 'doc', 'rd', 'demo', 'RD001-x')
  passDocs(rd)
  write(path.join(rd, 'progress.md'), '## 1. 功能 F01（1/1）\n\n- [x] A1 完成\n')
  write(
    path.join(rd, 'workflow.env'),
    `code=${ext}/ok.txt\ndeploy_local=true\ntest_fe=bash ${ext}/fe.sh\ntest_be=bash ${ext}/be.sh\ndeploy=. feat-x\ndeploy=futty_golang feat-x\n`,
  )
  passCr(rd)
  const deployed = deploy(main, rd, 'feat: x')
  git(sub, 'fetch', '-q', 'origin')
  git(main, 'fetch', '-q', 'origin')
  check(
    'CLI-01 deploy 先子模块后 workspace，推送并合入默认分支',
    deployed.ok &&
      deployed.repos.length === 2 &&
      deployed.repos[0].repo === 'futty_golang' &&
      isAncestor(sub, 'origin/feat-x', 'origin/master') &&
      isAncestor(main, 'origin/feat-x', 'origin/main'),
    JSON.stringify(deployed.failed || deployed.repos),
  )
  const afterDeploy = evaluate(main, rd, { runCommands: true })
  check('CLI-01 deploy 后部署段通过', stageOf(afterDeploy, '部署')?.state === '通过', stageOf(afterDeploy, '部署')?.reason)

  // CLI-02 deploy 反向：子模块合并冲突，先 abort 再停，workspace 不执行
  const main2 = worktreeFixture(path.join(base, 'deploy-conflict'))
  const sub2 = path.join(main2, 'futty_golang')
  devBranch(main2, 'feat-y')
  git(sub2, 'checkout', '-q', '-b', 'remote-edit')
  write(path.join(sub2, 'a.txt'), 'remote\n')
  git(sub2, 'commit', '-q', '-am', 'remote edit')
  git(sub2, 'push', '-q', 'origin', 'remote-edit:master')
  const remoteMaster = git(sub2, 'rev-parse', 'HEAD')
  git(sub2, 'checkout', '-q', 'feat-y')
  write(path.join(sub2, 'a.txt'), 'dev\n')
  const rd2 = path.join(main2, 'doc', 'rd', 'demo', 'RD002-y')
  write(path.join(rd2, 'workflow.env'), 'deploy=. feat-y\ndeploy=futty_golang feat-y\n')
  const conflict = deploy(main2, rd2, 'feat: y')
  check(
    'CLI-02 deploy 合并冲突时停下并点名仓库、步骤和文件',
    !conflict.ok &&
      conflict.failed?.repo === 'futty_golang' &&
      conflict.failed.step === 'fetch-merge' &&
      (conflict.failed.conflict_files || []).includes('a.txt') &&
      git(sub2, 'ls-remote', 'origin', 'refs/heads/master').split(/\s+/)[0] === remoteMaster &&
      conflict.repos.length === 1 &&
      git(main2, 'ls-remote', 'origin', 'refs/heads/feat-y') === '' &&
      !fs.existsSync(path.join(sub2, '.git', 'MERGE_HEAD')) &&
      git(sub2, 'status', '--porcelain') === '',
    JSON.stringify(conflict.failed),
  )

  // CLI-03 deploy 反向：开发分支写成默认分支
  write(path.join(rd2, 'workflow.env'), 'deploy=. main\n')
  const remoteBefore = git(main2, 'ls-remote', 'origin')
  const onMain = deploy(main2, rd2)
  check(
    'CLI-03 deploy 拒绝把默认分支当开发分支',
    !onMain.ok && /不能是默认分支/.test(onMain.failed?.reason || '') && git(main2, 'ls-remote', 'origin') === remoteBefore,
    JSON.stringify(onMain.failed),
  )

  // CLI-21 deploy 反向：deploy= 漏写子模块，子模块有本地未推送提交
  const main3 = worktreeFixture(path.join(base, 'deploy-missing-sub'))
  const sub3 = path.join(main3, 'futty_golang')
  devBranch(main3, 'feat-w')
  write(path.join(sub3, 'c.txt'), 'c\n')
  git(sub3, 'add', '.')
  git(sub3, 'commit', '-q', '-m', 'local only')
  const rd3 = path.join(main3, 'doc', 'rd', 'demo', 'RD003-w')
  write(path.join(rd3, 'workflow.env'), 'deploy=. feat-w\n')
  const wsRemote3 = git(main3, 'ls-remote', 'origin')
  const missingSub = deploy(main3, rd3, 'feat: w')
  check(
    'CLI-21 deploy 漏写子模块且子模块指针未合入时拒绝，远端不变',
    !missingSub.ok &&
      missingSub.failed?.repo === '.' &&
      missingSub.failed.step === 'commit' &&
      /deploy=futty_golang feat-w/.test(missingSub.failed.reason) &&
      git(main3, 'ls-remote', 'origin') === wsRemote3,
    JSON.stringify(missingSub.failed),
  )
  write(path.join(rd3, 'workflow.env'), 'deploy=. feat-w\ndeploy=futty_golang feat-w\n')
  const fixedSub = deploy(main3, rd3, 'feat: w')
  git(main3, 'fetch', '-q', 'origin')
  git(sub3, 'fetch', '-q', 'origin')
  const link3 = git(main3, 'ls-tree', 'origin/main', '--', 'futty_golang').split(/\s+/)[2] || ''
  check(
    'CLI-21 补上子模块 deploy= 后部署通过，workspace 指针在子模块默认分支里',
    fixedSub.ok && link3 !== '' && isAncestor(sub3, link3, 'origin/master'),
    JSON.stringify(fixedSub.failed || fixedSub.repos),
  )

  // CLI-22 deploy 密钥文件：workflow.env 可提交，*.env 拒绝；.gate-attempts.json 不进提交
  check(
    'CLI-22 isSecretFile 拦 .env、.env.*、*.env，放过 workflow.env',
    ['.env', '.env.local', 'conf/foo.env', '.stripe.env'].every(isSecretFile) &&
      !['doc/rd/demo/RD001-x/workflow.env', 'workflow.env', 'env.md', 'a.envrc'].some(isSecretFile),
  )
  const main4 = worktreeFixture(path.join(base, 'deploy-secret'))
  devBranch(main4, 'feat-v')
  const rd4 = path.join(main4, 'doc', 'rd', 'demo', 'RD004-v')
  write(path.join(rd4, 'workflow.env'), 'deploy=. feat-v\n')
  write(path.join(rd4, '.gate-attempts.json'), '{}\n')
  write(path.join(main4, 'conf', 'foo.env'), 'KEY=1\n')
  const wsRemote4 = git(main4, 'ls-remote', 'origin')
  const secret = deploy(main4, rd4, 'feat: v')
  check(
    'CLI-22 deploy 拒绝 foo.env，不点名 workflow.env，远端不变',
    !secret.ok &&
      secret.failed?.step === 'commit' &&
      /conf\/foo\.env/.test(secret.failed.reason) &&
      !/workflow\.env/.test(secret.failed.reason) &&
      git(main4, 'ls-remote', 'origin') === wsRemote4,
    JSON.stringify(secret.failed),
  )
  fs.rmSync(path.join(main4, 'conf'), { recursive: true, force: true })
  const clean = deploy(main4, rd4, 'feat: v')
  git(main4, 'fetch', '-q', 'origin')
  const tracked = git(main4, 'ls-tree', '-r', '--name-only', 'origin/main').split('\n')
  check(
    'CLI-22 deploy 提交 workflow.env，不提交 .gate-attempts.json',
    clean.ok &&
      tracked.includes('doc/rd/demo/RD004-v/workflow.env') &&
      !tracked.includes('doc/rd/demo/RD004-v/.gate-attempts.json') &&
      fs.existsSync(path.join(rd4, '.gate-attempts.json')),
    JSON.stringify(clean.failed || clean.repos),
  )

  /** 另一个 RD：子模块推一个新提交进 master，workspace 主干的子模块指针升到它。返回新指针。 */
  const bumpSubOnMain = (fixtureDir: string, sub: string, name: string): string => {
    const cur = git(sub, 'branch', '--show-current')
    git(sub, 'checkout', '-q', '-b', `other-${name}`)
    write(path.join(sub, `${name}.txt`), `${name}\n`)
    git(sub, 'add', '.')
    git(sub, 'commit', '-q', '-m', `other ${name}`)
    git(sub, 'push', '-q', 'origin', `other-${name}:master`)
    const bumped = git(sub, 'rev-parse', 'HEAD')
    git(sub, 'checkout', '-q', cur)
    const other = path.join(fixtureDir, 'other')
    git(fixtureDir, 'clone', '-q', path.join(fixtureDir, 'ws.git'), other)
    git(other, 'update-index', '--cacheinfo', `160000,${bumped},futty_golang`)
    git(other, 'commit', '-q', '-m', 'bump futty_golang')
    git(other, 'push', '-q', 'origin', 'main')
    return bumped
  }
  const mainLink = (main: string) => {
    git(main, 'fetch', '-q', 'origin')
    return git(main, 'ls-tree', 'origin/main', '--', 'futty_golang').split(/\s+/)[2] || ''
  }

  // CLI-23 deploy 子模块指针不后退：其他提交已升级主干的子模块指针，本 RD 不动子模块，连跑两次
  const fx5 = path.join(base, 'deploy-regress')
  const main5 = worktreeFixture(fx5)
  const sub5 = path.join(main5, 'futty_golang')
  devBranch(main5, 'feat-u')
  const bumped5 = bumpSubOnMain(fx5, sub5, 'u')
  const rd5 = path.join(main5, 'doc', 'rd', 'demo', 'RD005-u')
  write(path.join(rd5, 'workflow.env'), 'deploy=. feat-u\n')
  write(path.join(rd5, 'a.md'), 'a\n')
  const first5 = deploy(main5, rd5, 'feat: u1')
  check(
    'CLI-23 本 RD 不动子模块时第一次 deploy 通过，主干指针保持其他提交升级后的值',
    first5.ok && mainLink(main5) === bumped5,
    JSON.stringify(first5.failed || first5.repos),
  )
  write(path.join(rd5, 'b.md'), 'b\n')
  const wsRemote5 = git(main5, 'ls-remote', 'origin')
  const second5 = deploy(main5, rd5, 'feat: u2')
  check(
    'CLI-23 子模块检出落后于主干时第二次 deploy 在 commit 拒绝，写明两个指针，远端主干指针不变',
    !second5.ok &&
      second5.failed?.repo === '.' &&
      second5.failed.step === 'commit' &&
      /指针会后退/.test(second5.failed.reason) &&
      second5.failed.reason.includes(bumped5.slice(0, 7)) &&
      /git submodule update -- futty_golang/.test(second5.failed.reason) &&
      !/deploy=futty_golang/.test(second5.failed.reason) &&
      git(main5, 'ls-remote', 'origin') === wsRemote5 &&
      mainLink(main5) === bumped5,
    JSON.stringify(second5.failed),
  )
  git(sub5, 'fetch', '-q', 'origin')
  git(sub5, 'merge', '-q', '--ff-only', 'origin/master')
  const third5 = deploy(main5, rd5, 'feat: u2')
  const tracked5 = (() => {
    git(main5, 'fetch', '-q', 'origin')
    return git(main5, 'ls-tree', '-r', '--name-only', 'origin/main').split('\n')
  })()
  check(
    'CLI-23 子模块检出跟上主干后重跑 deploy 通过，主干指针不后退',
    third5.ok && mainLink(main5) === bumped5 && tracked5.includes('doc/rd/demo/RD005-u/b.md'),
    JSON.stringify(third5.failed || third5.repos),
  )

  // CLI-24 子模块拒绝原因区分；未检出且本 RD 未改子模块时不因主干指针前进而拒绝
  const fx6 = path.join(base, 'deploy-uninit')
  const main6 = worktreeFixture(fx6)
  const sub6 = path.join(main6, 'futty_golang')
  devBranch(main6, 'feat-t')
  const old6 = git(sub6, 'rev-parse', 'HEAD')
  const bumped6 = bumpSubOnMain(fx6, sub6, 't')
  git(main6, 'submodule', 'deinit', '-q', '-f', 'futty_golang')
  const rd6 = path.join(main6, 'doc', 'rd', 'demo', 'RD006-t')
  write(path.join(rd6, 'workflow.env'), 'deploy=. feat-t\n')
  const uninit = deploy(main6, rd6, 'feat: t')
  check(
    'CLI-24 子模块未检出且本 RD 未改指针时 deploy 通过，主干指针不后退',
    uninit.ok && mainLink(main6) === bumped6,
    JSON.stringify(uninit.failed || uninit.repos),
  )
  git(main6, 'update-index', '--cacheinfo', `160000,${old6},futty_golang`)
  write(path.join(rd6, 'c.md'), 'c\n')
  const wsRemote6 = git(main6, 'ls-remote', 'origin')
  const uninitChanged = deploy(main6, rd6, 'feat: t2')
  check(
    'CLI-24 子模块未检出且暂存了其他指针时拒绝，提示 submodule update --init，不提示补 deploy=',
    !uninitChanged.ok &&
      uninitChanged.failed?.step === 'commit' &&
      /子模块未检出/.test(uninitChanged.failed.reason) &&
      /git submodule update --init -- futty_golang/.test(uninitChanged.failed.reason) &&
      !/deploy=futty_golang/.test(uninitChanged.failed.reason) &&
      git(main6, 'ls-remote', 'origin') === wsRemote6,
    JSON.stringify(uninitChanged.failed),
  )
  const main7 = worktreeFixture(path.join(base, 'deploy-sub-offline'))
  const sub7 = path.join(main7, 'futty_golang')
  devBranch(main7, 'feat-s')
  write(path.join(sub7, 'd.txt'), 'd\n')
  git(sub7, 'add', '.')
  git(sub7, 'commit', '-q', '-m', 'local only')
  git(sub7, 'remote', 'set-url', 'origin', path.join(base, 'no-such-remote.git'))
  const rd7 = path.join(main7, 'doc', 'rd', 'demo', 'RD007-s')
  write(path.join(rd7, 'workflow.env'), 'deploy=. feat-s\n')
  const wsRemote7 = git(main7, 'ls-remote', 'origin')
  const offline = deploy(main7, rd7, 'feat: s')
  check(
    'CLI-24 子模块 fetch 失败时提示检查网络和远端，不提示补 deploy=',
    !offline.ok &&
      offline.failed?.step === 'commit' &&
      /git fetch origin 失败（网络不通或远端不可达）/.test(offline.failed.reason) &&
      !/deploy=futty_golang/.test(offline.failed.reason) &&
      git(main7, 'ls-remote', 'origin') === wsRemote7,
    JSON.stringify(offline.failed),
  )

  // CLI-04 review-approve 正向
  let dir = path.join(base, 'review-ok')
  passClarify(dir)
  write(path.join(dir, 'requirement.md'), REQ)
  const approved = reviewApprove(base, dir, 'requirement', 'glstr')
  const saved = JSON.parse(readOr(path.join(dir, 'requirement-review.json'), '{}'))
  const sha = createHash('sha256').update(fs.readFileSync(path.join(dir, 'requirement.md'))).digest('hex')
  const reviewPass = stageOf(evaluate(base, dir, { runCommands: false }), '需求评审')
  check(
    'CLI-04 review-approve 按文档 sha256 写评审并通过需求评审',
    approved.written &&
      saved.status === 'approved' &&
      saved.reviewer === 'glstr' &&
      Array.isArray(saved.comments) &&
      saved.comments.length === 0 &&
      saved.sha256 === sha &&
      reviewPass?.state === '通过',
    `${JSON.stringify(approved)} ${reviewPass?.reason}`,
  )
  write(path.join(dir, 'requirement.md'), REQ.replace('能看见', '能看到'))
  const stale = stageOf(evaluate(base, dir, { runCommands: false }), '需求评审')
  check('CLI-04 改文档后评审失效', stale?.state === '未通过' && /须重新人工确认/.test(stale.reason || ''), stale?.reason)

  // CLI-05 review-approve 反向：无评审人、待定、文档不存在
  dir = path.join(base, 'review-bad')
  write(path.join(dir, 'requirement.md'), REQ)
  write(path.join(dir, 'requirement-review.json'), 'old\n')
  const noReviewer = reviewApprove(base, dir, 'requirement', undefined)
  const pending = reviewApprove(base, dir, 'requirement', '待定')
  const noDoc = reviewApprove(base, dir, 'tech', 'glstr')
  check(
    'CLI-05 review-approve 拒绝无评审人、待定和缺文档',
    !noReviewer.written &&
      !!noReviewer.reason &&
      !pending.written &&
      /待定/.test(pending.reason || '') &&
      !noDoc.written &&
      /没有 tech-design\.md/.test(noDoc.reason || '') &&
      readOr(path.join(dir, 'requirement-review.json')) === 'old\n' &&
      !fs.existsSync(path.join(dir, 'tech-review.json')),
    JSON.stringify([noReviewer, pending, noDoc]),
  )

  // CLI-06 context 正向：停在需求评审，保留开发分支和本轮
  const ctxRoot = path.join(base, 'ctx')
  dir = path.join(ctxRoot, 'doc', 'rd', 'demo', 'RD001-ctx')
  passClarify(dir)
  write(path.join(dir, 'requirement.md'), REQ)
  const tail = '## 本轮\n\n- 做了：自定义文字 | 保留\n- 未决：无\n'
  write(
    path.join(dir, 'workflow-context.md'),
    `# 工作流上下文\n\n- 需求目录：\`doc/rd/demo/RD001-ctx/\`\n- 工作树：无，主工作区\n- 开发分支：\`feat-x\`\n- 需要人工：否\n\n## 进展\n\n| 阶段 | 状态 | 说明 |\n|------|------|------|\n\n${tail}`,
  )
  write(path.join(dir, '.gate-attempts.json'), '{"counts":{}}\n')
  const ctx = writeContext(ctxRoot, dir)
  const ctxBody = readOr(path.join(dir, 'workflow-context.md'))
  const expect = evaluate(ctxRoot, dir, { runCommands: false })
  const rows = expect.stages.every((s) => ctxBody.includes(`| ${s.name} | ${s.state} |`))
  check(
    'CLI-06 context 按评估结果重写并保留开发分支和本轮',
    ctx.written &&
      rows &&
      ctxBody.includes(`- 下一步：${expect.next_action}`) &&
      ctxBody.includes('- 开发分支：`feat-x`') &&
      ctxBody.endsWith(tail) &&
      ctxBody.includes('`doc/rd/demo/RD001-ctx/requirement.md`') &&
      !ctxBody.includes('`doc/rd/demo/RD001-ctx/requirement-review.json`') &&
      !ctxBody.includes('`doc/rd/demo/RD001-ctx/tech-design.md`') &&
      ctxBody.includes('- 需要人工：是') &&
      readOr(path.join(dir, '.gate-attempts.json')) === '{"counts":{}}\n',
    ctxBody,
  )

  // CLI-07 context 反向：--report 指向另一个需求目录
  const otherDir = path.join(ctxRoot, 'doc', 'rd', 'demo', 'RD002-other')
  passClarify(otherDir)
  const otherReport = path.join(base, 'other-report.json')
  write(otherReport, JSON.stringify(evaluate(ctxRoot, otherDir, { runCommands: false })))
  const ctxBefore = readOr(path.join(dir, 'workflow-context.md'))
  const mismatch = writeContext(ctxRoot, dir, otherReport)
  check(
    'CLI-07 context 拒绝其他需求目录的 --report',
    !mismatch.written && /dir 与需求目录不一致/.test(mismatch.reason || '') && readOr(path.join(dir, 'workflow-context.md')) === ctxBefore,
    JSON.stringify(mismatch),
  )

  // CLI-08 rd-new 正向：取本分类最大编号加一
  const rdRoot = path.join(base, 'rdnew')
  fs.mkdirSync(path.join(rdRoot, 'doc', 'knowledge', 'main'), { recursive: true })
  fs.copyFileSync(
    path.join(root, 'doc', 'knowledge', 'main', 'spec-directory-structure.md'),
    path.join(rdRoot, 'doc', 'knowledge', 'main', 'spec-directory-structure.md'),
  )
  fs.mkdirSync(path.join(rdRoot, 'doc', 'rd', 'ai-workbench', 'RD001-a'), { recursive: true })
  fs.mkdirSync(path.join(rdRoot, 'doc', 'rd', 'ai-workbench', 'RD003-b'), { recursive: true })
  write(path.join(rdRoot, 'doc', 'rd', 'rd-index.md'), '# rd-index\n')
  const created = rdNew(rdRoot, { category: 'ai-workbench', short: 'demo', title: '演示需求' })
  const newDir = path.join(rdRoot, 'doc', 'rd', 'ai-workbench', 'RD004-demo')
  const clar = readOr(path.join(newDir, 'clarification.md'))
  const emptySections = ['提出人', '修改背景', '修改的项目', '修改的具体内容', '边界']
    .map((h, i, all) => `## ${h}\n\n${i + 1 < all.length ? `## ${all[i + 1]}` : ''}`)
    .every((pair) => clar.includes(pair))
  check(
    'CLI-08 rd-new 分配 RD004 并建三份文件',
    !created.reason &&
      created.rd_no === 'RD004' &&
      ['clarification.md', 'rd-RD004-demo-index.md', 'workflow-context.md'].every((f) => fs.existsSync(path.join(newDir, f))) &&
      emptySections &&
      /## 技术评审\n\n关闭/.test(clar) &&
      /## 工作树\n\n关闭/.test(clar) &&
      (created.index_sync?.rd_index.length || 0) > 0 &&
      readOr(path.join(rdRoot, 'doc', 'rd', 'rd-index.md')) === '# rd-index\n',
    JSON.stringify(created),
  )

  // CLI-09 rd-new 反向：编号占用、分类不在白名单、短名不合法，目录树不变
  const treeBefore = treeSnapshot(rdRoot)
  const taken = rdNew(rdRoot, { category: 'ai-workbench', short: 'again', title: '重复', no: '003' })
  const badCat = rdNew(rdRoot, { category: 'foo', short: 'demo', title: '演示' })
  const badShort = rdNew(rdRoot, { category: 'ai-workbench', short: 'Demo_X', title: '演示' })
  check(
    'CLI-09 rd-new 三种拒绝都不改目录树',
    /RD003 已被 RD003-b 占用/.test(taken.reason || '') &&
      /分类 foo 不在白名单/.test(badCat.reason || '') &&
      /短名 Demo_X/.test(badShort.reason || '') &&
      treeSnapshot(rdRoot) === treeBefore,
    JSON.stringify([taken.reason, badCat.reason, badShort.reason]),
  )

  // CLI-10 print-stages --map 正向
  const map = loadStageMap()
  const mapErrs = validateStageMap(root, map)
  const wantStages = [...WORKFLOW, '开工', '十段通过后', '任意阶段']
  check(
    'CLI-10 stage-map 校验通过且覆盖十段与三行额外阶段',
    mapErrs.length === 0 &&
      map.rows.length === wantStages.length &&
      wantStages.every((s) => map.rows.some((r) => r.stage === s)) &&
      map.rows.every((r) => r.commands.length > 0 && r.skills.length > 0 && r.kb.length > 0),
    mapErrs.join(' | '),
  )

  // CLI-11 print-stages 无参数输出逐字节不变
  const bare = runCli(root, 'print-stages')
  check('CLI-11 print-stages 无参数输出与改动前相同', bare.status === 0 && bare.stdout === PRINT_STAGES_BASELINE, bare.stdout + bare.stderr)

  // CLI-12 print-stages --map 反向：不存在的 Skill
  const broken = JSON.parse(JSON.stringify(map)) as typeof map
  broken.skills.push({ name: 'foo-skill', scene: '-', function: '-' })
  broken.rows[0].skills.push('foo-skill')
  const brokenErrs = validateStageMap(root, broken)
  check(
    'CLI-12 stage-map 引用不存在的 Skill 时报出名字',
    brokenErrs.some((e) => e.includes('Skill 不存在') && e.includes('foo-skill')),
    brokenErrs.join(' | '),
  )

  // CLI-13 kb-lookup 正向：drama_walker
  const kb = kbLookup(root, 'futty_golang/back_end/projects/drama_walker/handler/user/auth.go')
  const specPath = (name: string) => (kb.spec || []).filter((s) => s.name === name).map((s) => s.path)
  check(
    'CLI-13 kb-lookup drama_walker 取子域分包规范与固定的目录、接口、数据规范',
    !kb.reason &&
      specPath('spec-code-packaging.md')[0] === 'doc/knowledge/domain/back_end/drama/drama_walker/base/spec-code-packaging.md' &&
      specPath('spec-directory-structure.md')[0] === 'doc/knowledge/main/spec-directory-structure.md' &&
      specPath('spec-directory.md')[0] === 'doc/knowledge/domain/back_end/base/spec-directory.md' &&
      specPath('spec-http-api.md')[0] === 'doc/knowledge/domain/back_end/base/spec-http-api.md' &&
      specPath('spec-db-schema.md')[0] === 'doc/knowledge/domain/back_end/base/spec-db-schema.md',
    JSON.stringify(kb),
  )

  // CLI-14 kb-lookup 反向：映射不到子域，CLI 退出码 2
  const noKb = kbLookup(root, 'doc/foo.md')
  const noKbCli = runCli(root, 'kb-lookup', 'doc/foo.md')
  check(
    'CLI-14 kb-lookup 映射不到子域时拒绝',
    /映射不到子域/.test(noKb.reason || '') && noKbCli.status === 2,
    `${noKb.reason} exit=${noKbCli.status}`,
  )

  // CLI-15 / CLI-16 落盘检查读知识库路径表
  const realLayout = loadLayoutTable(root)
  check(
    '落盘路径表：真实知识库可解析且顶层 8 行',
    !realLayout.broken && realLayout.entries.length === 8,
    JSON.stringify(realLayout),
  )
  const layoutRoot = path.join(base, 'layout')
  for (const rel of [
    'main/spec-directory-structure.md',
    'domain/back_end/base/spec-directory.md',
    'domain/front_end/base/spec-directory.md',
    'domain/ios_app/base/spec-directory.md',
    'domain/minigame/base/spec-directory.md',
  ]) {
    const to = path.join(layoutRoot, 'doc', 'knowledge', rel)
    fs.mkdirSync(path.dirname(to), { recursive: true })
    fs.copyFileSync(path.join(root, 'doc', 'knowledge', rel), to)
  }
  write(path.join(layoutRoot, 'futty_golang', 'minigame', 'ok.txt'), 'ok\n')
  dir = path.join(layoutRoot, 'doc', 'rd', 'demo', 'RD001-layout')
  passDocs(dir)
  write(path.join(dir, 'progress.md'), PROG)
  write(path.join(dir, 'workflow.env'), 'code=futty_golang/minigame/ok.txt\nrelease=true\n')
  const layoutOk = stageOf(evaluate(layoutRoot, dir, { runCommands: false }), '代码')
  check('CLI-15 落盘检查：路径表里的 minigame 路径通过', layoutOk?.state === '通过', layoutOk?.reason)
  const topSpec = path.join(layoutRoot, 'doc', 'knowledge', 'main', 'spec-directory-structure.md')
  write(
    topSpec,
    readOr(topSpec)
      .split('\n')
      .filter((l) => !l.startsWith('| `futty_golang/minigame/`'))
      .join('\n'),
  )
  const layoutBad = stageOf(evaluate(layoutRoot, dir, { runCommands: false }), '代码')
  check(
    'CLI-16 落盘检查：顶层表删掉 minigame 后拒绝',
    layoutBad?.state === '未通过' && /不在知识库允许的落盘目录/.test(layoutBad.reason || ''),
    layoutBad?.reason,
  )

  // CLI-17 / CLI-18 cr-range
  dir = path.join(base, 'cr-range')
  const deployLine = gitFixture(path.join(dir, 'git'), 'local')
  const crRepo = path.join(dir, 'git', 'repo')
  write(path.join(crRepo, 'c.txt'), 'c\n')
  git(crRepo, 'add', '.')
  git(crRepo, 'commit', '-q', '-m', 'second')
  write(path.join(dir, 'workflow.env'), deployLine)
  const range = crRange(base, dir)
  const mb = git(crRepo, 'merge-base', 'origin/master', 'feat-demo')
  const logged = range.repos[0] ? git(crRepo, 'log', '--oneline', range.repos[0].range).split('\n').filter(Boolean).length : -1
  check(
    'CLI-17 cr-range 给出 merge-base 与恰好 2 个提交的范围',
    !range.reason && range.repos[0]?.merge_base === mb && range.repos[0].commits === 2 && logged === 2,
    JSON.stringify(range),
  )
  write(path.join(dir, 'workflow.env'), `deploy=${crRepo} feat-nope\n`)
  const noBranch = crRange(base, dir)
  check('CLI-18 cr-range 开发分支不存在时点名分支', /feat-nope/.test(noBranch.reason || ''), JSON.stringify(noBranch))

  // CLI-19 cr-approve 正向
  dir = path.join(base, 'cr-approve-ok')
  write(path.join(dir, 'ok.txt'), 'ok\n')
  passDocs(dir)
  write(path.join(dir, 'progress.md'), PROG)
  write(path.join(dir, 'workflow.env'), `code=${dir}/ok.txt\nrelease=true\n`)
  write(path.join(dir, 'cr-report.md'), CR_REPORT)
  const crOk = crApprove(base, dir)
  const crStage = stageOf(evaluate(root, dir, { runCommands: false }), '代码评审')
  check(
    'CLI-19 cr-approve 无阻塞时写固定内容的 cr.json',
    crOk.written && readOr(path.join(dir, 'cr.json')) === CR_OK && crStage?.state === '通过',
    `${JSON.stringify(crOk)} ${crStage?.reason}`,
  )

  // CLI-20 cr-approve 反向：阻塞行；缺节
  dir = path.join(base, 'cr-approve-bad')
  const blockLine = '- 严重程度：阻塞 示例问题必须先改'
  write(path.join(dir, 'cr-report.md'), CR_REPORT.replace('无阻塞性问题', blockLine))
  const blocked = crApprove(base, dir)
  const noCrJson = !fs.existsSync(path.join(dir, 'cr.json'))
  write(path.join(dir, 'cr.json'), 'old\n')
  write(path.join(dir, 'cr-report.md'), CR_REPORT.replace('## 对现有系统的影响\n- 无\n', ''))
  const missing = crApprove(base, dir)
  check(
    'CLI-20 cr-approve 有阻塞或缺节时拒绝且不改 cr.json',
    !blocked.written &&
      noCrJson &&
      blocked.blocking.includes(blockLine) &&
      !missing.written &&
      missing.missing === '对现有系统的影响' &&
      readOr(path.join(dir, 'cr.json')) === 'old\n',
    JSON.stringify([blocked, missing]),
  )
}

function passCr(dir: string) {
  write(path.join(dir, 'cr.json'), CR_OK)
  write(path.join(dir, 'cr-report.md'), CR_REPORT)
}

function passClarify(dir: string) {
  write(path.join(dir, 'clarification.md'), CLARIFY)
}

function approveReview(dir: string, file: string, doc: string) {
  const sha = createHash('sha256').update(fs.readFileSync(path.join(dir, doc))).digest('hex')
  write(
    path.join(dir, file),
    JSON.stringify({ status: 'approved', reviewer: '评审人', comments: [], sha256: sha }) + '\n',
  )
}

function passReq(dir: string, req = REQ) {
  passClarify(dir)
  write(path.join(dir, 'requirement.md'), req)
  approveReview(dir, 'requirement-review.json', 'requirement.md')
}

function assertState(
  label: string,
  root: string,
  dir: string,
  expectRc: number,
  stage: StageName,
  expectState: string,
  fail: { n: number },
) {
  const report = evaluate(root, dir, { runCommands: true })
  const rc = report.all_passed ? 0 : 2
  if (rc !== expectRc) {
    console.error(`FAIL ${label}: 退出码 ${rc}，期望 ${expectRc}；${report.next_action}`)
    fail.n++
  }
  const st = report.stages.find((s) => s.name === stage)
  if (!st || st.state !== expectState) {
    console.error(`FAIL ${label}: ${stage} 是 ${st?.state}（${st?.reason || ''}），期望 ${expectState}`)
    fail.n++
  } else {
    console.log(`PASS ${label}`)
  }
  return report
}

function passDocs(dir: string, techExtra = '') {
  passReq(dir)
  write(path.join(dir, 'tech-design.md'), TECH + techExtra)
  approveReview(dir, 'tech-review.json', 'tech-design.md')
  write(path.join(dir, 'tests/be.py'), BE_PY)
  write(path.join(dir, 'test-cases.md'), '现有流程：无\n现有功能：无\n')
}

export function selfTest(root: string): number {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'delivery-wf-'))
  const fail = { n: 0 }
  try {
    let dir = path.join(base, 'empty')
    fs.mkdirSync(dir)
    let report = assertState('缺需求澄清', root, dir, 2, '需求澄清', '未通过', fail)
    if (report.stages[1]?.state !== '未开始') {
      console.error('FAIL 缺需求澄清时后续阶段应未开始')
      fail.n++
    }

    dir = path.join(base, 'clarify-no-owner')
    write(path.join(dir, 'clarification.md'), CLARIFY.replace('## 提出人\n张三\n', '## 提出人\n\n'))
    report = assertState('澄清缺提出人', root, dir, 2, '需求澄清', '未通过', fail)
    if (!report.stages[0]?.reason?.includes('提出人')) {
      console.error(`FAIL 澄清缺提出人原因不对: ${report.stages[0]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'no-req')
    passClarify(dir)
    report = assertState('缺需求文档', root, dir, 2, '需求文档', '未通过', fail)
    if (report.stages[2]?.state !== '未开始') {
      console.error('FAIL 缺需求文档时后续阶段应未开始')
      fail.n++
    }

    dir = path.join(base, 'no-accept')
    passClarify(dir)
    write(path.join(dir, 'requirement.md'), '### F01 示例\n')
    assertState('缺验收', root, dir, 2, '需求文档', '未通过', fail)

    dir = path.join(base, 'no-id')
    passClarify(dir)
    write(path.join(dir, 'requirement.md'), '验收：有说明但没有编号\n')
    assertState('缺功能编号', root, dir, 2, '需求文档', '未通过', fail)

    dir = path.join(base, 'no-journey')
    passClarify(dir)
    write(path.join(dir, 'requirement.md'), '### F01 甲\n验收：要有动线\n')
    assertState('缺用户动线', root, dir, 2, '需求文档', '未通过', fail)

    dir = path.join(base, 'fe-no-proto')
    passClarify(dir)
    write(path.join(dir, 'requirement.md'), REQ + '\n## 功能列表\n前端登录页\n')
    report = assertState('功能列表缺原型图', root, dir, 2, '需求文档', '未通过', fail)
    if (!report.stages[1]?.reason?.includes('原型图')) {
      console.error(`FAIL 功能列表缺原型图原因不对: ${report.stages[1]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'fe-proto-flow')
    passClarify(dir)
    write(
      path.join(dir, 'requirement.md'),
      REQ + '\n## 功能列表\n前端登录页\n## 原型图\n```mermaid\nflowchart TB\n  A[模块：页头] --> B[功能：显示标题]\n```\n## 交互图\n```mermaid\nflowchart TB\n  A-->B\n```\n',
    )
    report = assertState('原型图不能是流程图', root, dir, 2, '需求文档', '未通过', fail)
    if (!report.stages[1]?.reason?.includes('流程图')) {
      console.error(`FAIL 原型图不能是流程图原因不对: ${report.stages[1]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'fe-proto-no-module')
    passClarify(dir)
    write(
      path.join(dir, 'requirement.md'),
      REQ + '\n## 功能列表\n前端登录页\n## 原型图\n登录页一块空白\n## 交互图\n```mermaid\nflowchart TB\n  A-->B\n```\n',
    )
    report = assertState('原型图未标模块', root, dir, 2, '需求文档', '未通过', fail)
    if (!report.stages[1]?.reason?.includes('模块')) {
      console.error(`FAIL 原型图未标模块原因不对: ${report.stages[1]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'no-req-review')
    passClarify(dir)
    write(path.join(dir, 'requirement.md'), REQ)
    report = assertState('需求文档未人工评审', root, dir, 2, '需求评审', '未通过', fail)
    if (!report.stages[2]?.reason?.includes('尚未人工确认')) {
      console.error(`FAIL 需求文档未人工评审原因不对: ${report.stages[2]?.reason}`)
      fail.n++
    }
    if (report.stages[3]?.state !== '未开始') {
      console.error('FAIL 需求评审未过时技术文档应未开始')
      fail.n++
    }

    dir = path.join(base, 'req-review-comment')
    passClarify(dir)
    write(path.join(dir, 'requirement.md'), REQ)
    write(
      path.join(dir, 'requirement-review.json'),
      '{"status":"changes_requested","reviewer":"评审人","comments":["验收要写清"],"sha256":"x"}\n',
    )
    report = assertState('需求评审有意见', root, dir, 2, '需求评审', '未通过', fail)
    const reqComment = evaluate(root, dir, { runCommands: true, recordRetry: true })
    if (reqComment.cause_stage !== '需求文档') {
      console.error(`FAIL 需求评审意见应回到需求文档: ${reqComment.cause_stage}`)
      fail.n++
    } else {
      console.log('PASS 需求评审意见回到需求文档')
    }
    void report

    dir = path.join(base, 'no-tech')
    passReq(dir)
    report = assertState('缺技术文档', root, dir, 2, '技术文档', '未通过', fail)
    if (report.stages[4]?.state !== '未开始') {
      console.error('FAIL 缺技术文档时技术评审应未开始')
      fail.n++
    }

    dir = path.join(base, 'miss-f')
    passReq(dir, REQ.replace('### F01 甲', '### F01 甲\n### F02 乙'))
    write(path.join(dir, 'tech-design.md'), TECH)
    assertState('技术文档漏编号', root, dir, 2, '技术文档', '未通过', fail)

    dir = path.join(base, 'no-arch')
    passReq(dir)
    write(path.join(dir, 'tech-design.md'), 'F01 已写，没有架构图\n')
    assertState('缺架构图', root, dir, 2, '技术文档', '未通过', fail)

    dir = path.join(base, 'no-impact')
    passReq(dir)
    write(path.join(dir, 'tech-design.md'), TECH.replace('影响面：新增文件\n', ''))
    write(path.join(dir, 'tests/be.py'), BE_PY)
    write(path.join(dir, 'test-cases.md'), '现有流程：无\n现有功能：无\n')
    report = assertState('详细设计缺影响面', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('影响面')) {
      console.error(`FAIL 详细设计缺影响面原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'no-http-script')
    passDocs(dir)
    fs.rmSync(path.join(dir, 'tests/be.py'))
    report = assertState('缺 HTTP 测试脚本', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('未落盘')) {
      console.error(`FAIL 缺 HTTP 测试脚本原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'script-miss-case')
    passDocs(dir)
    write(
      path.join(dir, 'tests/be.py'),
      '"""使用说明\\npython3 tests/be.py\\n"""\n# BE-01\nimport urllib.request\nprint("断言 code")\n',
    )
    report = assertState('脚本未包含用例', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('未包含用例')) {
      console.error(`FAIL 脚本未包含用例原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'no-usage')
    passDocs(dir)
    write(
      path.join(dir, 'tests/be.py'),
      '# BE-01\n# BE-02\nimport urllib.request\nprint("断言 code")\n',
    )
    report = assertState('脚本缺少使用说明', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('使用说明')) {
      console.error(`FAIL 脚本缺少使用说明原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'shell-script')
    passReq(dir)
    write(path.join(dir, 'tech-design.md'), TECH.replace('tests/be.py', 'tests/be.sh'))
    write(path.join(dir, 'tests/be.sh'), '#!/bin/sh\ncurl -sS http://127.0.0.1/demo/item\n')
    report = assertState('HTTP 脚本不是 Python', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('Python')) {
      console.error(`FAIL HTTP 脚本不是 Python 原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'miss-negative')
    passReq(dir)
    write(
      path.join(dir, 'tech-design.md'),
      TECH.replace(
        '| BE-02 参数为空 | POST /demo/item | 新增 | 反向 | code 非 0 |\n',
        '| BE-02 创建成功 | POST /demo/item | 新增 | 正向 | code=0 |\n',
      ),
    )
    write(path.join(dir, 'tests/be.py'), BE_PY)
    report = assertState('新增接口缺少反向', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('缺少反向')) {
      console.error(`FAIL 新增接口缺少反向原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'mod-miss')
    passReq(dir)
    write(path.join(dir, 'tech-design.md'), TECH.replace('变更：新增', '变更：修改'))
    write(path.join(dir, 'tests/be.py'), BE_PY)
    report = assertState('修改接口未按变更列用例', root, dir, 2, '技术文档', '未通过', fail)
    if (!report.stages[3]?.reason?.includes('修改接口')) {
      console.error(`FAIL 修改接口未按变更列用例原因不对: ${report.stages[3]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'tech-review-off')
    passReq(dir)
    write(path.join(dir, 'tech-design.md'), TECH)
    write(path.join(dir, 'tests/be.py'), BE_PY)
    write(path.join(dir, 'test-cases.md'), '现有流程：无\n现有功能：无\n')
    report = assertState('技术评审默认关闭', root, dir, 2, '技术评审', '通过', fail)
    if (!report.stages[4]?.reason?.includes('未开启技术评审')) {
      console.error(`FAIL 技术评审默认关闭原因不对: ${report.stages[4]?.reason}`)
      fail.n++
    }
    if (report.stages[5]?.state !== '未通过') {
      console.error('FAIL 技术评审默认关闭后应进入执行方案')
      fail.n++
    }

    dir = path.join(base, 'no-tech-review')
    passReq(dir)
    write(path.join(dir, 'clarification.md'), CLARIFY_TECH_ON)
    write(path.join(dir, 'tech-design.md'), TECH)
    write(path.join(dir, 'tests/be.py'), BE_PY)
    write(path.join(dir, 'test-cases.md'), '现有流程：无\n现有功能：无\n')
    report = assertState('技术文档未人工评审', root, dir, 2, '技术评审', '未通过', fail)
    if (!report.stages[4]?.reason?.includes('尚未人工确认')) {
      console.error(`FAIL 技术文档未人工评审原因不对: ${report.stages[4]?.reason}`)
      fail.n++
    }
    if (report.stages[5]?.state !== '未开始') {
      console.error('FAIL 技术评审未过时执行方案应未开始')
      fail.n++
    }

    dir = path.join(base, 'tech-review-comment')
    passDocs(dir)
    write(path.join(dir, 'clarification.md'), CLARIFY_TECH_ON)
    write(
      path.join(dir, 'tech-review.json'),
      '{"status":"changes_requested","reviewer":"评审人","comments":["影响面要写清"],"sha256":"x"}\n',
    )
    report = assertState('技术评审有意见', root, dir, 2, '技术评审', '未通过', fail)
    const techComment = evaluate(root, dir, { runCommands: true, recordRetry: true })
    if (techComment.cause_stage !== '技术文档') {
      console.error(`FAIL 技术评审意见应回到技术文档: ${techComment.cause_stage}`)
      fail.n++
    } else {
      console.log('PASS 技术评审意见回到技术文档')
    }
    void report

    dir = path.join(base, 'no-progress')
    passDocs(dir)
    assertState('缺执行方案', root, dir, 2, '执行方案', '未通过', fail)

    dir = path.join(base, 'bad-progress')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), '# 进度\n没有分组也没有勾选\n')
    assertState('progress 无 F 分组', root, dir, 2, '执行方案', '未通过', fail)

    dir = path.join(base, 'miss-code')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(path.join(dir, 'workflow.env'), `code=${dir}/missing.txt\n`)
    assertState('代码路径不存在', root, dir, 2, '代码', '未通过', fail)

    const marker = path.join(base, 'should-not-run')
    dir = path.join(base, 'skip-test')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/missing.txt\ntest_fe=touch ${marker}\ntest_be=true\nrelease=true\n`,
    )
    report = assertState('代码未过不跑自测', root, dir, 2, '自动化测试', '未开始', fail)
    if (fs.existsSync(marker)) {
      console.error('FAIL 代码未过时仍执行了自测命令')
      fail.n++
    } else {
      console.log('PASS 代码未过时没有执行自测命令')
    }
    void report

    dir = path.join(base, 'bad-cr')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(path.join(dir, 'workflow.env'), `code=${dir}/ok.txt\nrelease=true\n`)
    write(path.join(dir, 'cr.json'), '{"status":"pending"}\n')
    report = assertState('CR 未批准', root, dir, 2, '代码评审', '未通过', fail)
    if (report.stages[8]?.state !== '未开始') {
      console.error('FAIL CR 未过时测试应未开始')
      fail.n++
    }

    dir = path.join(base, 'group-cr')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ngroups=a\ntest_fe=true\ntest_be=true\nrelease=true\n`,
    )
    passCr(dir)
    report = assertState('分组缺少评审', root, dir, 2, '代码评审', '未通过', fail)
    if (!report.stages[7]?.reason?.includes('组 a')) {
      console.error(`FAIL 分组缺少评审原因不对: ${report.stages[7]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'bad-test')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'fe.sh'), '#!/bin/sh\necho fe-fail\nexit 1\n')
    write(path.join(dir, 'be.sh'), BE_OK)
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ndeploy_local=true\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\nrelease=true\n`,
    )
    passCr(dir)
    report = assertState('自测失败', root, dir, 2, '自动化测试', '未通过', fail)
    if (!report.stages[8]?.reason?.includes('原因')) {
      console.error('FAIL 自测失败未给出原因')
      fail.n++
    }
    if (report.stages[9]?.state !== '未开始') {
      console.error('FAIL 自测失败时部署应未开始')
      fail.n++
    }

    dir = path.join(base, 'no-report')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'fe.sh'), '#!/bin/sh\nexit 0\n')
    write(path.join(dir, 'be.sh'), '#!/bin/sh\necho BE-01 BE-02\necho 断言 code\nexit 0\n')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ndeploy_local=true\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\nrelease=true\n`,
    )
    passCr(dir)
    report = assertState('测试报告缺少总结', root, dir, 2, '自动化测试', '未通过', fail)
    if (!report.stages[8]?.reason?.includes('总结')) {
      console.error(`FAIL 测试报告缺少总结原因不对: ${report.stages[8]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'bad-release')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'fe.sh'), '#!/bin/sh\nexit 0\n')
    write(path.join(dir, 'be.sh'), BE_OK)
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    const testEnv = `code=${dir}/ok.txt\ndeploy_local=true\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\n`
    write(path.join(dir, 'workflow.env'), testEnv)
    passCr(dir)
    report = assertState('缺部署分支', root, dir, 2, '部署', '未通过', fail)
    if (!report.stages[9]?.reason?.includes('deploy=')) {
      console.error(`FAIL 缺部署分支原因不对: ${report.stages[9]?.reason}`)
      fail.n++
    }
    for (const [stage, label, want] of [
      ['local', '开发分支未推送', '未推送'],
      ['pushed', '开发分支未合入默认分支', '未合入'],
    ] as const) {
      const sub = path.join(dir, stage)
      write(path.join(dir, 'workflow.env'), testEnv + gitFixture(sub, stage))
      report = assertState(label, root, dir, 2, '部署', '未通过', fail)
      if (!report.stages[9]?.reason?.includes(want)) {
        console.error(`FAIL ${label}原因不对: ${report.stages[9]?.reason}`)
        fail.n++
      }
    }

    dir = path.join(base, 'all-pass')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'fe.sh'), '#!/bin/sh\nexit 0\n')
    write(path.join(dir, 'be.sh'), BE_OK)
    passDocs(dir)
    write(path.join(dir, 'progress.md'), '## 1. 功能 F01（1/1）\n\n- [x] A1 完成\n')
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ndeploy_local=true\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\n` +
        gitFixture(path.join(dir, 'git'), 'merged'),
    )
    passCr(dir)
    report = assertState('十段通过', root, dir, 0, '部署', '通过', fail)
    if (!report.test_report?.includes('## 总结') || !report.test_report.includes('## 用例')) {
      console.error('FAIL 十段通过时没有带回测试报告')
      fail.n++
    }

    dir = path.join(base, 'cr-skip')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'fe.sh'), '#!/bin/sh\nexit 0\n')
    write(path.join(dir, 'be.sh'), BE_OK)
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ndeploy_local=true\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\ncr_skip=1\n` +
        gitFixture(path.join(dir, 'git'), 'merged'),
    )
    assertState('cr_skip 可通过', root, dir, 0, '代码评审', '通过', fail)

    dir = path.join(base, 'retry')
    fs.mkdirSync(dir)
    const first = evaluate(root, dir, { runCommands: true, recordRetry: true })
    const second = evaluate(root, dir, { runCommands: true, recordRetry: true })
    if (
      first.retry_count !== 1 ||
      first.cause_stage !== '需求澄清' ||
      first.rewind_to !== '需求澄清' ||
      second.needs_human !== true
    ) {
      console.error(
        `FAIL 连续失败回退: first=${first.retry_count}/${first.cause_stage} second_human=${second.needs_human}`,
      )
      fail.n++
    } else {
      console.log('PASS 连续失败两次后转人工')
    }

    dir = path.join(base, 'cr-cause')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ndeploy_local=true\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\nrelease=true\n`,
    )
    const missingCr = evaluate(root, dir, { runCommands: false, recordRetry: true })
    if (missingCr.stages[7]?.state !== '未通过' || missingCr.cause_stage !== '代码评审') {
      console.error(`FAIL 缺 cr.json 应停在代码评审: ${missingCr.cause_stage} ${missingCr.next_action}`)
      fail.n++
    } else {
      console.log('PASS 缺 cr.json 的原因是代码评审')
    }
    write(path.join(dir, 'cr.json'), '{"status":"approved","skill":"code-review","blocking":[{"id":"b1"}]}\n')
    const blocking = evaluate(root, dir, { runCommands: false, recordRetry: true })
    if (!/阻塞/.test(blocking.stages[7]?.reason || '') || blocking.cause_stage !== '代码' || blocking.needs_human) {
      console.error(
        `FAIL 阻塞项应回到代码: cause=${blocking.cause_stage} human=${blocking.needs_human} ${blocking.stages[7]?.reason}`,
      )
      fail.n++
    } else {
      console.log('PASS 评审阻塞项回到代码')
    }

    dir = path.join(base, 'no-deploy')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'fe.sh'), '#!/bin/sh\nexit 0\n')
    write(path.join(dir, 'be.sh'), BE_OK)
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\nrelease=true\n`,
    )
    passCr(dir)
    report = assertState('缺本地部署', root, dir, 2, '自动化测试', '未通过', fail)
    if (!report.stages[8]?.reason?.includes('deploy_local')) {
      console.error(`FAIL 缺本地部署原因不对: ${report.stages[8]?.reason}`)
      fail.n++
    }

    dir = path.join(base, 'bad-deploy')
    const testMarker = path.join(dir, 'tested')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    write(path.join(dir, 'be.sh'), BE_OK)
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(
      path.join(dir, 'workflow.env'),
      `code=${dir}/ok.txt\ndeploy_local=echo "go build failed: undefined: Foo" >&2; exit 1\ntest_fe=bash ${dir}/fe.sh\ntest_be=bash ${dir}/be.sh\nrelease=true\n`,
    )
    write(path.join(dir, 'fe.sh'), `#!/bin/sh\ntouch ${testMarker}\nexit 0\n`)
    passCr(dir)
    const badDeploy = evaluate(root, dir, { runCommands: true, recordRetry: true })
    if (
      badDeploy.stages[8]?.state !== '未通过' ||
      !/本地部署失败/.test(badDeploy.stages[8]?.reason || '') ||
      badDeploy.cause_stage !== '代码' ||
      fs.existsSync(testMarker)
    ) {
      console.error(
        `FAIL 本地部署失败应不跑测试并回到代码: cause=${badDeploy.cause_stage} tested=${fs.existsSync(testMarker)} ${badDeploy.stages[8]?.reason}`,
      )
      fail.n++
    } else {
      console.log('PASS 本地编译失败时不跑测试并回到代码')
    }

    dir = path.join(base, 'cr-report-block')
    write(path.join(dir, 'ok.txt'), 'ok\n')
    passDocs(dir)
    write(path.join(dir, 'progress.md'), PROG)
    write(path.join(dir, 'workflow.env'), `code=${dir}/ok.txt\nrelease=true\n`)
    write(path.join(dir, 'cr.json'), CR_OK)
    write(
      path.join(dir, 'cr-report.md'),
      CR_REPORT.replace('无阻塞性问题', '- **阻塞** 示例问题必须先改\n'),
    )
    const reportBlock = evaluate(root, dir, { runCommands: false, recordRetry: true })
    if (reportBlock.cause_stage !== '代码' || !/阻塞性意见/.test(reportBlock.stages[7]?.reason || '')) {
      console.error(`FAIL 报告中的阻塞意见应回到代码: ${reportBlock.cause_stage} ${reportBlock.stages[7]?.reason}`)
      fail.n++
    } else {
      console.log('PASS 报告中的阻塞意见回到代码')
    }

    cliCases(root, base, fail)
    worktreeCases(base, fail)
  } finally {
    fs.rmSync(base, { recursive: true, force: true })
  }

  if (fail.n !== 0) {
    console.error(`self-test 失败 ${fail.n} 项`)
    return 1
  }
  console.log('self-test 通过')
  return 0
}
