export const WORKFLOW = [
  '需求澄清',
  '需求文档',
  '需求评审',
  '技术文档',
  '技术评审',
  '执行方案',
  '代码',
  '代码评审',
  '自动化测试',
  '部署',
] as const

export type StageName = (typeof WORKFLOW)[number]

/** cli.ts 分发和 stage-map.json 校验共用的命令列表。 */
export const CLI_COMMANDS = [
  'status',
  'next',
  'worktree-init',
  'worktree-clean',
  'self-test',
  'reset-retry',
  'print-stages',
  'deploy',
  'review-approve',
  'context',
  'rd-new',
  'kb-lookup',
  'cr-range',
  'cr-approve',
] as const

export type CliCommand = (typeof CLI_COMMANDS)[number]

export type StageState = '通过' | '未通过' | '未开始'

export interface Stage {
  name: StageName
  state: StageState
  reason?: string
}

export interface GateReport {
  workflow: StageName[]
  dir: string
  stages: Stage[]
  next_action: string
  all_passed: boolean
  /** 同一阶段连续未通过次数；仅 next 会计数 */
  retry_count?: number
  /** 导致本次失败的阶段。通过后从这里重新执行，并自动进入后续阶段 */
  rewind_to?: StageName
  /** 与 rewind_to 相同，写出「导致失败的阶段」 */
  cause_stage?: StageName
  /** 同一阶段连续失败达到 2 次，停止自动重做 */
  needs_human?: boolean
  /** 后端自动化测试打出的测试报告；总结在前，用例明细在后 */
  test_report?: string
  /** 需求目录是否在为它建的独立工作树里，且 workspace 与子模块在同名分支上 */
  env_ready?: boolean
  /** env_ready 时的工作树根目录 */
  worktree?: string
}

export interface WorkflowEnv {
  code: string[]
  test: string
  testFe: string
  testBe: string
  release: string
  /** 部署：每个仓库的开发分支，须已推到远端并合入远端默认分支 */
  deploy: Array<{ repo: string; branch: string }>
  /** 自测前按 local-deployer 重编前后端并启动本地服务的命令 */
  deployLocal: string
  cr: string
  crSkip: boolean
  groups: string[]
}

export interface ReviewApproveReport {
  dir: string
  kind: string
  file?: string
  written: boolean
  reviewer?: string
  sha256?: string
  /** 写入后 humanReviewGap 的自检结论 */
  verify?: string
  reason?: string
}

export interface CrApproveReport {
  dir: string
  file?: string
  written: boolean
  blocking: string[]
  /** 缺失或为空的节名 */
  missing?: string | null
  reason?: string
}

export interface CrRangeRepo {
  repo: string
  branch: string
  default_branch: string
  merge_base: string
  range: string
  commits: number
  files: string[]
  diff_cmd: string
  /** 工作区有未提交改动，评审会漏看 */
  dirty: boolean
}

export interface CrRangeReport {
  dir: string
  repos: CrRangeRepo[]
  reason?: string
}

export interface ContextReport {
  dir: string
  file: string
  written: boolean
  created?: boolean
  next_action?: string
  needs_human?: boolean
  context_files?: string[]
  reason?: string
}

export interface RdNewReport {
  category: string
  short: string
  rd_no?: string
  dir?: string
  dry_run?: boolean
  created: string[]
  category_index_created?: boolean
  index_sync?: { rd_index: string[]; category_index: string[] }
  next_action?: string
  reason?: string
}

export type DeployStepName = 'check-branch' | 'commit' | 'fetch-merge' | 'push-branch' | 'push-default' | 'verify'

export interface DeployStep {
  step: DeployStepName
  ok: boolean
  detail?: string
}

export interface DeployRepo {
  repo: string
  branch: string
  default_branch: string
  steps: DeployStep[]
  merged_commit?: string
}

export interface DeployFailure {
  repo: string
  step: DeployStepName | 'config'
  reason: string
  conflict_files?: string[]
}

export interface DeployReport {
  dir: string
  ok: boolean
  repos: DeployRepo[]
  failed: DeployFailure | null
  next_action: string
}

export interface StageMapRow {
  stage: string
  commands: string[]
  skills: string[]
  kb: string[]
}

export interface StageMapItem {
  scene: string
  function: string
}

export interface StageMap {
  version: number
  rows: StageMapRow[]
  commands: Array<StageMapItem & { name: string; usage: string }>
  skills: Array<StageMapItem & { name: string }>
  kb: Array<StageMapItem & { path: string }>
}
