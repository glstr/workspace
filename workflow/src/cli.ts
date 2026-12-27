#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { evaluate, exitCode, findRepoRoot, printHuman, resolveRdDir } from './evaluate.js'
import { selfTest } from './self_test.js'
import { WORKFLOW } from './types.js'
import { branchFor, cleanWorktree, initWorktree, isLinkedWorktree, worktreeGap } from './worktree.js'

function usage(): never {
  console.error(`用法: npx tsx workflow/src/cli.ts status <需求目录>
       npx tsx workflow/src/cli.ts next <需求目录>
       npx tsx workflow/src/cli.ts worktree-init <需求名|RD<NNN>-<短名>|feat-<短名>> [--from <基线分支>]
       npx tsx workflow/src/cli.ts worktree-clean <需求名|RD<NNN>-<短名>|feat-<短名>> [--force]
       npx tsx workflow/src/cli.ts self-test
       npx tsx workflow/src/cli.ts reset-retry <需求目录>
       npx tsx workflow/src/cli.ts print-stages`)
  process.exit(1)
}

function fail(e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e)
  console.error(msg)
  process.exit(1)
}

function main() {
  const cmd = process.argv[2]
  const root = findRepoRoot()

  if (cmd === 'print-stages') {
    process.stdout.write(JSON.stringify({ workflow: [...WORKFLOW] }, null, 2) + '\n')
    process.exit(0)
  }

  if (cmd === 'self-test') {
    process.exit(selfTest(root))
  }

  if (cmd === 'worktree-init') {
    const arg = process.argv[3]
    if (!arg) usage()
    const fromAt = process.argv.indexOf('--from')
    const from = fromAt > 0 ? process.argv[fromAt + 1] : undefined
    if (fromAt > 0 && !from) usage()
    try {
      const report = initWorktree(process.cwd(), arg, from)
      process.stdout.write(JSON.stringify(report, null, 2) + '\n')
      process.stderr.write(
        `${report.required ? `工作树: ${report.worktree}\n` : ''}分支: ${report.branch}\n下一动作: ${report.next_action}\n`,
      )
      process.exit(report.ready ? 0 : 2)
    } catch (e) {
      fail(e)
    }
  }

  if (cmd === 'worktree-clean') {
    const arg = process.argv[3]
    if (!arg) usage()
    try {
      const report = cleanWorktree(process.cwd(), arg, process.argv.includes('--force'))
      process.stdout.write(JSON.stringify(report, null, 2) + '\n')
      const lines = [`工作树: ${report.worktree}`, ...report.problems.map((p) => `未就绪: ${p}`), `下一动作: ${report.next_action}`]
      process.stderr.write(lines.join('\n') + '\n')
      process.exit(report.cleaned ? 0 : 2)
    } catch (e) {
      fail(e)
    }
  }

  if (cmd === 'reset-retry') {
    const arg = process.argv[3]
    if (!arg) usage()
    try {
      const dir = resolveRdDir(root, arg)
      const file = path.join(dir, '.gate-attempts.json')
      if (fs.existsSync(file)) fs.rmSync(file)
      process.stdout.write(JSON.stringify({ dir, reset: true }, null, 2) + '\n')
      process.exit(0)
    } catch (e) {
      fail(e)
    }
  }

  if (cmd === 'status' || cmd === 'next') {
    const arg = process.argv[3]
    if (!arg) usage()
    try {
      const dir = resolveRdDir(root, arg)
      const rdRoot = findRepoRoot(dir)
      const gap = worktreeGap(dir)
      if (cmd === 'next' && gap) {
        // 已全部通过的需求不再要求工作树
        const quick = evaluate(rdRoot, dir, { runCommands: false })
        if (!quick.all_passed) {
          quick.env_ready = false
          quick.next_action = `环境未就绪：${gap}。先运行 npx --yes tsx workflow/src/cli.ts worktree-init ${path.basename(dir)}，进入输出的 worktree 目录后再跑 next；后续所有修改都在工作树内进行`
          process.stdout.write(JSON.stringify(quick, null, 2) + '\n')
          printHuman(quick)
          process.exit(3)
        }
      }
      const report = evaluate(rdRoot, dir, { runCommands: true, recordRetry: cmd === 'next' })
      const linked = isLinkedWorktree(dir)
      report.env_ready = !gap
      if (linked) report.worktree = rdRoot
      if (cmd === 'next' && report.all_passed && !gap && linked) {
        report.next_action += `。需求已完成：运行 npx --yes tsx workflow/src/cli.ts worktree-clean ${branchFor(path.basename(dir))} 清理本地工作树`
      }
      // 机器可读：stdout JSON
      process.stdout.write(JSON.stringify(report, null, 2) + '\n')
      printHuman(report)
      process.exit(exitCode(report))
    } catch (e) {
      fail(e)
    }
  }

  usage()
}

main()
