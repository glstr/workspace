#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { writeContext } from './context.js'
import { deploy } from './deploy.js'
import { evaluate, exitCode, findRepoRoot, printHuman, resolveRdDir } from './evaluate.js'
import { kbLookup } from './kb.js'
import { rdNew } from './rd_new.js'
import { crApprove, crRange, reviewApprove } from './review.js'
import { selfTest } from './self_test.js'
import { loadStageMap, pickStage, renderStageMapMd, validateStageMap } from './stage_map.js'
import { CLI_COMMANDS, WORKFLOW } from './types.js'
import { branchFor, cleanWorktree, initWorktree, isLinkedWorktree, worktreeGap } from './worktree.js'

function usage(): never {
  console.error(`用法: npx tsx workflow/src/cli.ts status <需求目录>
       npx tsx workflow/src/cli.ts next <需求目录>
       npx tsx workflow/src/cli.ts worktree-init <需求名|RD<NNN>-<短名>|feat-<短名>> [--from <基线分支>]
       npx tsx workflow/src/cli.ts worktree-clean <需求名|RD<NNN>-<短名>|feat-<短名>> [--force]
       npx tsx workflow/src/cli.ts self-test
       npx tsx workflow/src/cli.ts reset-retry <需求目录>
       npx tsx workflow/src/cli.ts print-stages [--map [--stage <阶段名>] [--md]]
       npx tsx workflow/src/cli.ts deploy <需求目录> [--message <提交说明>]
       npx tsx workflow/src/cli.ts review-approve <需求目录> requirement|tech --reviewer <人名>
       npx tsx workflow/src/cli.ts context <需求目录> [--report <next 或 status 的 JSON 文件>]
       npx tsx workflow/src/cli.ts rd-new <分类> <短名> --title <中文名> [--no <NNN>] [--summary <一句话>] [--dry-run]
       npx tsx workflow/src/cli.ts kb-lookup <代码路径|子域>
       npx tsx workflow/src/cli.ts cr-range <需求目录> [--branch <开发分支>]
       npx tsx workflow/src/cli.ts cr-approve <需求目录> [--group <组名>]`)
  process.exit(1)
}

function fail(e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e)
  console.error(msg)
  process.exit(1)
}

/** 取 `--name value`；出现了却没有值时打印用法。 */
function option(name: string): string | undefined {
  const at = process.argv.indexOf(name)
  if (at < 0) return undefined
  const v = process.argv[at + 1]
  if (v === undefined || v.startsWith('--')) usage()
  return v
}

/** stdout 打 JSON，stderr 打可读行并以「下一动作:」收尾；ok 时退出码 0，否则 2。 */
function emit(report: object, ok: boolean, lines: string[], next: string): never {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n')
  process.stderr.write([...lines, `下一动作: ${next}`].join('\n') + '\n')
  process.exit(ok ? 0 : 2)
}

function main() {
  const cmd = process.argv[2]
  const root = findRepoRoot()
  if (!(CLI_COMMANDS as readonly string[]).includes(cmd)) usage()

  if (cmd === 'print-stages' && !process.argv.includes('--map')) {
    process.stdout.write(JSON.stringify({ workflow: [...WORKFLOW] }, null, 2) + '\n')
    process.exit(0)
  }

  if (cmd === 'print-stages') {
    try {
      const stage = option('--stage')
      const data = loadStageMap()
      const errs = validateStageMap(root, data)
      if (errs.length) emit({ reason: errs[0], problems: errs }, false, errs.map((e) => `校验不通过: ${e}`), '修正 workflow/src/stage-map.json 后重跑')
      const picked = pickStage(data, stage)
      if (!picked) emit({ reason: `没有阶段: ${stage}` }, false, [], `--stage 取值见 print-stages --map 的 rows[].stage`)
      if (process.argv.includes('--md')) {
        process.stdout.write(renderStageMapMd(picked))
        process.exit(0)
      }
      process.stdout.write(JSON.stringify({ workflow: [...WORKFLOW], ...picked }, null, 2) + '\n')
      process.exit(0)
    } catch (e) {
      fail(e)
    }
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

  if (cmd === 'rd-new') {
    const [category, short] = [process.argv[3], process.argv[4]]
    if (!category || !short || category.startsWith('--') || short.startsWith('--')) usage()
    try {
      const report = rdNew(root, {
        category,
        short,
        title: option('--title'),
        no: option('--no'),
        summary: option('--summary'),
        dryRun: process.argv.includes('--dry-run'),
      })
      const ok = !report.reason
      const lines = ok
        ? [
            `需求目录: ${report.dir}`,
            ...report.created.map((f) => `${report.dry_run ? '将新建' : '新建'}: ${f}`),
            ...(report.index_sync ? ['同步到 rd-index.md:', ...report.index_sync.rd_index, '同步到分类索引:', ...report.index_sync.category_index] : []),
          ]
        : [`拒绝: ${report.reason}`]
      emit(report, ok, lines, report.next_action || '修正参数后重跑 rd-new')
    } catch (e) {
      fail(e)
    }
  }

  if (cmd === 'kb-lookup') {
    const arg = process.argv[3]
    if (!arg) usage()
    try {
      const report = kbLookup(root, arg)
      const ok = !report.reason
      const lines = ok
        ? [
            `子域: ${report.subdomain}`,
            ...(report.index || []).map((p) => `index: ${p}`),
            ...(report.spec || []).map((s) => `spec: ${s.path}（${s.rule}）`),
            ...(report.manifest || []).map((p) => `manifest: ${p}`),
          ]
        : [`拒绝: ${report.reason}`]
      emit(report, ok, lines, ok ? '按 index → spec → manifest 的顺序读上面的文档' : '换成 futty_golang/ 下某一端的代码路径，或直接给 doc/knowledge/domain/ 下的子域')
    } catch (e) {
      fail(e)
    }
  }

  // 以下命令的第一个参数都是需求目录
  const arg = process.argv[3]
  if (!arg || arg.startsWith('--')) usage()
  let dir: string
  let rdRoot: string
  try {
    dir = resolveRdDir(root, arg)
    rdRoot = findRepoRoot(dir)
  } catch (e) {
    fail(e)
  }

  try {
    if (cmd === 'review-approve') {
      const kind = process.argv[4]
      if (kind !== 'requirement' && kind !== 'tech') usage()
      const report = reviewApprove(rdRoot, dir, kind, option('--reviewer'))
      const ok = report.written && !report.reason
      emit(
        report,
        ok,
        ok ? [`已写: ${report.file}`, `评审人: ${report.reviewer}`, `自检: ${report.verify || '通过'}`] : [`拒绝: ${report.reason}`],
        ok ? '跑 next 确认评审段通过' : '人明确通过后，带 --reviewer <人名> 重跑',
      )
    }

    if (cmd === 'cr-approve') {
      const report = crApprove(rdRoot, dir, option('--group'))
      const ok = report.written && !report.reason
      emit(
        report,
        ok,
        ok ? [`已写: ${report.file}`] : [`拒绝: ${report.reason}`, ...(report.missing ? [`缺的节: ${report.missing}`] : []), ...report.blocking.map((b) => `阻塞: ${b}`)],
        ok ? '跑 next 确认代码评审段通过' : '修复阻塞项或补齐 cr-report.md 后重跑 cr-approve',
      )
    }

    if (cmd === 'cr-range') {
      const report = crRange(rdRoot, dir, option('--branch'))
      const ok = !report.reason
      emit(
        report,
        ok,
        ok
          ? report.repos.map((r) => `${r.repo}: ${r.range}，${r.commits} 个提交，${r.files.length} 个文件${r.dirty ? '，有未提交改动' : ''}`)
          : [`拒绝: ${report.reason}`],
        ok ? '按各仓库的 diff_cmd 取 diff 做评审' : '确认开发分支存在且不是默认分支后重跑',
      )
    }

    if (cmd === 'context') {
      const report = writeContext(rdRoot, dir, option('--report'))
      const ok = report.written && !report.reason
      emit(
        report,
        ok,
        ok ? [`已写: ${report.file}`] : [`拒绝: ${report.reason}`],
        ok ? report.next_action || '按 workflow-context.md 续跑' : '换成本需求目录 status 或 next 的输出后重跑',
      )
    }

    if (cmd === 'deploy') {
      const report = deploy(rdRoot, dir, option('--message'))
      const lines = report.repos.flatMap((r) => r.steps.map((s) => `${r.repo} ${s.step} ${s.ok ? '通过' : '失败'}${s.detail ? ` ${s.detail}` : ''}`))
      if (report.failed) {
        lines.push(`失败: ${report.failed.repo} ${report.failed.step} ${report.failed.reason}`)
        for (const f of report.failed.conflict_files || []) lines.push(`冲突文件: ${f}`)
      }
      emit(report, report.ok, lines, report.next_action)
    }
  } catch (e) {
    fail(e)
  }

  usage()
}

main()
