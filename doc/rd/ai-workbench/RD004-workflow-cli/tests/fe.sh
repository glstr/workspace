#!/usr/bin/env bash
# RD004 前端浏览器测试（tech-design §8.1）：
#   /ai-coding 工作台在 CLI 改动后展示不变；
#   C21 全部镜头已成功或已跳过时点「全部入队渲染」不再误报「操作失败」；
#   C23 打开 /recommend/item/<id> 不再因 ReferenceError 白屏。
#
# 使用说明
#   bash doc/rd/ai-workbench/RD004-workflow-cli/tests/fe.sh [前端地址]
#
# 前置：snow 后端 :8882、drama_maker :8884、drama_operations :8886 与作品墙前端 :5173 已启动：
#   bash futty_golang/scripts/start_all.sh start-be --rebuild
#   bash futty_golang/scripts/start_all.sh start-fe
#   bash futty_golang/scripts/start_all.sh start
# /drama 的接口由前端代理到 drama_maker，/recommend 的接口代理到 drama_operations。
#
# 参数与环境变量：
#   前端地址          第一个参数或 FE_URL，缺省 http://127.0.0.1:5173
#   API_BASE          snow 后端地址，缺省 http://127.0.0.1:8882（只用来取需求标题与健康检查）
#   CHROME / CDP_PORT 本机 Chrome 路径与 DevTools 端口，缺省系统 Google Chrome、9336
#   GATE_TIMEOUT_MS   等「跑门禁」结束的毫秒数，缺省 180000
#
# 脚本用无头 Chrome 打开真实页面，按页面点击，只断言页面上看得到的内容，不断言 React 内部 state。
#   FE-01 打开 /ai-coding：标题「AI Coding 工作台」，需求列表加载出 RD002、RD004 卡片，无错误提示，流程为 Go 侧七段
#   FE-02 点 RD002-ai-coding-workbench 卡片：地址带 id，标题、当前步骤、下一动作有内容，阶段明细为七段且顺序一致
#   FE-03 点「跑门禁」等「执行中…」结束：无「跑门禁失败」，门禁输出有十段阶段名与「下一动作:」，阶段明细与下一动作仍在
#   FE-04 点 RD004-workflow-cli 卡片（不跑门禁，避免递归）：标题、功能编号 F01～F13、阶段明细七段正常，无门禁输出
#   FE-05 区块与字段与改动前一致：三个面板标题、详情的五个小节、详情字段行、流程七段名称与顺序
#   FE-06 打开 /drama，进入镜头全部为 success 或 skipped 的项目，点「全部入队渲染」，等按钮恢复：
#         页面不出现「操作失败」；分镜表仍在，镜头状态不变
#   FE-07 打开 /recommend，必要时先上架一件物品，点物品标题进入 /recommend/item/<id>：
#         不白屏、控制台无 ReferenceError；物品标题可见，「看了又看」可见
#
# FE-06 数据：先用页面同源接口 GET /snow/drama/project/list 与 detail，找分镜表里镜头全部为
# success 或 skipped 的项目。没有则调用该页自己用的接口准备一份，不改已有「MVP试跑」：
#   POST /snow/drama/project/create
#   POST /snow/drama/script/generate
#   POST /snow/drama/episode/storyboard
#   POST /snow/drama/shot/action  action=skip
# 准备好后再按 §8.1 第 6 步从 /drama 点进该项目做页面操作。
#
# FE-07 数据：首页已有物品标题就直接点。列表为空时按设计到「物品」页填标题并点「上架新物品」，再回首页点标题。
#
# 标准输出是测试报告（总结在前，明细在后）。全部通过退出码 0，否则 1。
# 退出时停掉本脚本起的 Chrome。
set -euo pipefail

FE_URL="${1:-${FE_URL:-http://127.0.0.1:5173}}"
API_BASE="${API_BASE:-http://127.0.0.1:8882}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
CDP_PORT="${CDP_PORT:-9336}"
GATE_TIMEOUT_MS="${GATE_TIMEOUT_MS:-180000}"

port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
http_code() { curl --noproxy '*' -s -o /dev/null -w '%{http_code}' "$1" 2>/dev/null || true; }

if port_busy "$CDP_PORT"; then
  echo "端口 $CDP_PORT 已被占用，无法开始测试：$(lsof -nP -iTCP:"$CDP_PORT" -sTCP:LISTEN | tail -n +2)"
  exit 1
fi
if [ "$(http_code "$FE_URL/ai-coding")" != "200" ]; then
  echo "前端 $FE_URL 不可访问，先按使用说明启动 start-fe"
  exit 1
fi
if [ "$(http_code "$FE_URL/drama")" != "200" ]; then
  echo "前端 $FE_URL/drama 不可访问，先按使用说明启动 start-fe"
  exit 1
fi
if [ "$(http_code "$FE_URL/recommend")" != "200" ]; then
  echo "前端 $FE_URL/recommend 不可访问，先按使用说明启动 start-fe"
  exit 1
fi
if [ "$(http_code "$API_BASE/snow/delivery/list")" != "200" ]; then
  echo "后端 $API_BASE/snow/delivery/list 不可访问，先按使用说明启动 start-be"
  exit 1
fi
if [ "$(http_code "$FE_URL/snow/drama/project/list")" != "200" ]; then
  echo "前端代理 $FE_URL/snow/drama/project/list 不可访问，先启动 drama_maker（:8884）"
  exit 1
fi
if [ "$(http_code "$FE_URL/snow/recommend/items")" != "200" ]; then
  echo "前端代理 $FE_URL/snow/recommend/items 不可访问，先启动 drama_operations（:8886）"
  exit 1
fi
if [ ! -x "$CHROME" ]; then
  echo "找不到 Chrome：$CHROME"
  exit 1
fi

WORK="$(mktemp -d)"
CHROME_PID=""
cleanup() {
  if [ -n "$CHROME_PID" ]; then
    kill "$CHROME_PID" 2>/dev/null || true
    wait "$CHROME_PID" 2>/dev/null || true
  fi
  rm -rf "$WORK" 2>/dev/null || true
}
trap cleanup EXIT

"$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
  --no-proxy-server --remote-debugging-port="$CDP_PORT" --user-data-dir="$WORK/profile" \
  --window-size=1440,2000 about:blank >"$WORK/chrome.log" 2>&1 &
CHROME_PID=$!

for _ in $(seq 1 50); do
  if curl --noproxy '*' -s "http://127.0.0.1:$CDP_PORT/json/list" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

rc=0
FE_URL="$FE_URL" API_BASE="$API_BASE" CDP_PORT="$CDP_PORT" GATE_TIMEOUT_MS="$GATE_TIMEOUT_MS" \
  node --input-type=module <<'JS' || rc=$?
const base = process.env.FE_URL.replace(/\/$/, '')
const apiBase = process.env.API_BASE.replace(/\/$/, '')
const port = process.env.CDP_PORT
const gateTimeout = Number(process.env.GATE_TIMEOUT_MS) || 180000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const WORKFLOW7 = ['需求文档', '技术文档', '执行方案', '代码', '代码评审', '自动化测试', '部署']
const WORKFLOW10 = ['需求澄清', '需求文档', '需求评审', '技术文档', '技术评审', '执行方案', '代码', '代码评审', '自动化测试', '部署']
const FEATURES = Array.from({ length: 13 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`)
const RD_RUN = 'RD002-ai-coding-workbench'
const RD_STATIC = 'RD004-workflow-cli'
const FE06_TITLE = 'RD004-FE-06 全跳过镜头'
const FE07_TITLE = 'RD004-FE-07 测试物品'

const rows = []
const record = (id, name, page, steps, expect, ok, actual) =>
  rows.push({ id, name, page, steps, expect, ok: !!ok, actual })

// 列表卡片只显示 rd_no 与标题，多个分类下有同号 RD，用接口里的标题定位卡片
let cards = {}
try {
  const r = await (await fetch(`${apiBase}/snow/delivery/list`)).json()
  for (const it of r.list || []) cards[it.id] = { rd: it.rd_no || it.id, title: it.title || '' }
} catch (e) {
  console.log(`取需求列表失败：${e}`)
  process.exit(1)
}
for (const id of [RD_RUN, RD_STATIC]) {
  if (!cards[id]) {
    console.log(`需求列表里没有 ${id}，无法开始测试`)
    process.exit(1)
  }
}

const pageJson = async (path, method = 'GET', body) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${method} ${path} 返回不是 JSON：HTTP ${res.status} ${text.slice(0, 120)}`)
  }
}

const shotsOf = (p) => (p.episodes || []).flatMap((ep) => ep.shots || [])
const allShotsReady = (p) => {
  const shots = shotsOf(p)
  return shots.length > 0 && shots.every((s) => s.status === 'success' || s.status === 'skipped')
}

// 用短剧页自己调用的接口准备「镜头全部 success/skipped」的项目；不改已有演示项目。
const prepareDramaProject = async () => {
  const listed = await pageJson('/snow/drama/project/list')
  if (listed.error_code !== 0) throw new Error(listed.error_msg || '短剧项目列表失败')
  const list = listed.list || []
  for (const it of list) {
    const detail = await pageJson(`/snow/drama/project/detail?id=${it.id}`)
    if (detail.error_code === 0 && allShotsReady(detail)) {
      return { id: detail.id, title: detail.title || it.title, prepared: false, statuses: shotsOf(detail).map((s) => s.status) }
    }
  }

  let project = list.find((it) => it.title === FE06_TITLE)
  if (!project) {
    const created = await pageJson('/snow/drama/project/create', 'POST', {
      title: FE06_TITLE,
      genre: '都市逆袭',
      episode_count: 1,
      seconds_per_ep: 75,
    })
    if (created.error_code !== 0 || !created.id) throw new Error(created.error_msg || '创建短剧项目失败')
    project = { id: created.id, title: created.title || FE06_TITLE }
  }

  let detail = await pageJson(`/snow/drama/project/detail?id=${project.id}`)
  if (detail.error_code !== 0) throw new Error(detail.error_msg || '读取短剧项目失败')
  if (!(detail.episodes || []).length) {
    const gen = await pageJson('/snow/drama/script/generate', 'POST', { id: project.id })
    if (gen.error_code !== 0) throw new Error(gen.error_msg || '生成剧本失败')
    detail = gen.episodes ? gen : await pageJson(`/snow/drama/project/detail?id=${project.id}`)
  }
  if (!shotsOf(detail).length) {
    const sb = await pageJson('/snow/drama/episode/storyboard', 'POST', { project_id: project.id })
    if (sb.error_code !== 0) throw new Error(sb.error_msg || '拆分镜头失败')
    detail = shotsOf(sb).length ? sb : await pageJson(`/snow/drama/project/detail?id=${project.id}`)
  }
  for (const sh of shotsOf(detail)) {
    if (sh.status === 'success' || sh.status === 'skipped') continue
    const skipped = await pageJson('/snow/drama/shot/action', 'POST', {
      project_id: project.id,
      shot_id: sh.id,
      action: 'skip',
    })
    if (skipped.error_code !== 0) throw new Error(skipped.error_msg || `跳过镜头 ${sh.id} 失败`)
    detail = skipped.episodes ? skipped : detail
  }
  detail = await pageJson(`/snow/drama/project/detail?id=${project.id}`)
  if (!allShotsReady(detail)) {
    throw new Error(`项目 ${project.id} 准备后仍有未完成镜头：${shotsOf(detail).map((s) => s.status).join(',')}`)
  }
  return { id: detail.id, title: detail.title || project.title, prepared: true, statuses: shotsOf(detail).map((s) => s.status) }
}

let target
for (let i = 0; i < 50 && !target; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    target = list.find((t) => t.type === 'page')
  } catch {}
  if (!target) await sleep(200)
}
if (!target) {
  console.log('无法连接 Chrome DevTools')
  process.exit(1)
}

const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r, j) => {
  ws.onopen = r
  ws.onerror = j
})
let seq = 0
const waiting = new Map()
const pageErrors = []
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++seq
    waiting.set(id, r)
    ws.send(JSON.stringify({ id, method, params }))
  })
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg)
    waiting.delete(msg.id)
    return
  }
  const p = msg.params || {}
  if (msg.method === 'Runtime.exceptionThrown') {
    pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '未知异常')
  } else if (msg.method === 'Runtime.consoleAPICalled' && p.type === 'error') {
    pageErrors.push((p.args || []).map((a) => a.value ?? a.description ?? '').join(' '))
  }
}
await send('Runtime.enable')
await send('Page.enable')

const evalJs = async (expr) => {
  const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (res.result?.exceptionDetails) {
    pageErrors.push(`evaluate 失败: ${res.result.exceptionDetails.exception?.description || expr}`)
  }
  return res.result?.result?.value
}
const waitFor = async (expr, ms = 15000) => {
  for (let t = 0; t < ms; t += 200) {
    if (await evalJs(expr)) return true
    await sleep(200)
  }
  return false
}

// 页面读取：只看 DOM 上的文字与结构
const helpers = `
  window.__q = (s) => document.querySelector(s)
  window.__qa = (s) => [...document.querySelectorAll(s)]
  window.__t = (el) => (el ? el.textContent.trim() : '')
  window.__err = () => __t(__q('.acw-err'))
  window.__pipeline = () => __qa('.acw-pipeline .acw-step-name').map(__t)
  window.__stages = () => __qa('.acw-stage-list li').map((li) => __t(li.querySelector('span')))
  window.__title = () => __t(__q('.acw-detail-title'))
  window.__lines = () => __qa('.acw-detail .acw-detail-line').map(__t)
  window.__line = (prefix) => __lines().find((x) => x.startsWith(prefix)) || ''
  window.__h2 = () => __qa('.acw-panel h2').map(__t)
  window.__h4 = () => __qa('.acw-detail h4').map(__t)
  window.__gateBtn = () => __qa('.acw-detail .acw-panel-head button')[0]
  window.__gateBtnText = () => __t(__gateBtn())
  window.__gateRaw = () => {
    const h = __qa('.acw-detail h4').find((x) => __t(x) === '门禁输出')
    const pre = h && h.nextElementSibling
    return pre ? pre.textContent : ''
  }
  window.__card = (rd, title) => __qa('.acw-card').find((b) => __t(b.querySelector('.acw-rd')) === rd && __t(b.querySelector('.acw-card-title')) === title)
  window.__clickCard = (rd, title) => {
    const b = __card(rd, title)
    if (!b) return false
    b.click()
    return true
  }
  window.__idle = () => !!__title() && __gateBtnText() === '跑门禁'
  window.__btn = (label) => __qa('button').find((b) => __t(b) === label)
  window.__clickBtn = (label) => {
    const b = __btn(label)
    if (!b || b.disabled) return false
    b.click()
    return true
  }
  window.__dsCard = (title) => __qa('a.ds-card').find((a) => __t(a.querySelector('h3')) === title)
  window.__clickDsCard = (title) => {
    const a = __dsCard(title)
    if (!a) return false
    a.click()
    return true
  }
  window.__shotPanel = () => __qa('.ds-panel').find((p) => __t(p.querySelector('h2')) === '3. 分镜与渲染队列')
  window.__shotTable = () => {
    const p = __shotPanel()
    return !!(p && p.querySelector('table.ds-table'))
  }
  window.__shotStatuses = () => {
    const p = __shotPanel()
    return p ? [...p.querySelectorAll('.ds-status')].map(__t) : []
  }
  window.__dsPageErr = () => __qa('.ds-wrap p.ds-err').map(__t).filter(Boolean)
  window.__enqueueIdle = () => {
    const b = __btn('全部入队渲染')
    return !!b && !b.disabled
  }
  window.__setInput = (el, value) => {
    if (!el) return false
    const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')
    proto.set.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  }
  window.__recItemLinks = () => __qa('article.rec-card h2 a[href*="/recommend/item/"]')
  window.__clickNav = (label) => {
    const a = __qa('.rec-nav a').find((x) => __t(x) === label)
    if (!a) return false
    a.click()
    return true
  }
  true
`
const inject = async () => evalJs(helpers)
const sameList = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i])
const fmt = (a) => (Array.isArray(a) && a.length ? a.join(' → ') : '无')
const navigate = async (url) => {
  await send('Page.navigate', { url })
  await waitFor('document.readyState === "complete" && document.body')
  await inject()
}

// FE-01
let pageOpened = false
{
  await navigate(`${base}/ai-coding`)
  pageOpened = await waitFor(`document.body && document.body.innerText.includes('AI Coding 工作台')`)
  await inject()
  const listed = await waitFor(`!!window.__card && document.querySelectorAll('.acw-card').length > 0`)
  await waitFor(`window.__idle && __idle()`)
  await inject()
  const h1 = await evalJs(`__t(__q('h1'))`)
  const cardCount = await evalJs(`__qa('.acw-card').length`)
  const has002 = await evalJs(`!!__card(${JSON.stringify(cards[RD_RUN].rd)}, ${JSON.stringify(cards[RD_RUN].title)})`)
  const has004 = await evalJs(`!!__card(${JSON.stringify(cards[RD_STATIC].rd)}, ${JSON.stringify(cards[RD_STATIC].title)})`)
  const err = await evalJs('__err()')
  const pipeline = await evalJs('__pipeline()')
  const ok = pageOpened && listed && h1 === 'AI Coding 工作台' && has002 && has004 && !err && sameList(pipeline, WORKFLOW7)
  record(
    'FE-01',
    '打开工作台并加载需求列表',
    `${base}/ai-coding`,
    `打开 ${base}/ai-coding，等待需求列表加载`,
    '标题「AI Coding 工作台」；列表有 RD002-ai-coding-workbench 与 RD004-workflow-cli 卡片；无错误提示；流程为 Go 侧七段',
    ok,
    `标题=${h1 || '无'}；卡片数=${cardCount}；RD002 卡片=${has002 ? '有' : '无'}；RD004 卡片=${has004 ? '有' : '无'}；错误提示=${err || '无'}；流程=${fmt(pipeline)}`,
  )
}

// FE-02
let rd002Opened = false
{
  const c = cards[RD_RUN]
  const clicked = pageOpened && (await evalJs(`__clickCard(${JSON.stringify(c.rd)}, ${JSON.stringify(c.title)})`))
  rd002Opened =
    clicked &&
    (await waitFor(`new URLSearchParams(location.search).get('id') === ${JSON.stringify(RD_RUN)} && __idle() && __title().includes(${JSON.stringify(c.title)})`))
  await inject()
  const search = await evalJs('location.search')
  const title = await evalJs('__title()')
  const cur = await evalJs(`__line('当前步骤：')`)
  const next = await evalJs(`__line('下一动作：')`)
  const stages = await evalJs('__stages()')
  const err = await evalJs('__err()')
  const curOk = cur.replace('当前步骤：', '').trim() !== ''
  const nextOk = !['', '—'].includes(next.replace('下一动作：', '').trim())
  const ok = rd002Opened && title === `${c.rd} · ${c.title}` && curOk && nextOk && sameList(stages, WORKFLOW7) && !err
  record(
    'FE-02',
    '查看 RD002 门禁详情',
    `${base}/ai-coding`,
    `在需求列表点「${c.rd} ${c.title}」卡片`,
    `地址带 id=${RD_RUN}；标题为「${c.rd} · ${c.title}」；当前步骤、下一动作有内容；阶段明细为七段且顺序一致；无错误提示`,
    ok,
    `点击=${clicked ? '成功' : '失败'}；地址参数=${search || '无'}；标题=${title || '无'}；${cur || '当前步骤：无'}；${next || '下一动作：无'}；阶段明细=${fmt(stages)}；错误提示=${err || '无'}`,
  )
}

// FE-03
{
  const clicked = rd002Opened && (await evalJs(`(() => { const b = __gateBtn(); if (!b || b.disabled) return false; b.click(); return true })()`))
  const sawBusy = clicked && (await waitFor(`__gateBtnText() === '执行中…'`, 5000))
  const finished = clicked && (await waitFor(`__gateBtnText() === '跑门禁'`, gateTimeout))
  await waitFor(`!!__gateRaw()`, 3000)
  await inject()
  const err = await evalJs('__err()')
  const raw = (await evalJs('__gateRaw()')) || ''
  const lines = raw.split('\n')
  const missing = WORKFLOW10.filter((n) => !lines.some((l) => l.startsWith(n)))
  const hasNext = lines.some((l) => l.startsWith('下一动作:'))
  const stages = await evalJs('__stages()')
  const next = await evalJs(`__line('下一动作：')`)
  const nextOk = !['', '—'].includes(next.replace('下一动作：', '').trim())
  const ok = clicked && finished && !String(err).includes('跑门禁失败') && raw && !missing.length && hasNext && sameList(stages, WORKFLOW7) && nextOk
  record(
    'FE-03',
    'RD002 跑门禁',
    `${base}/ai-coding`,
    '在 RD002 详情点「跑门禁」，等「执行中…」结束',
    '不出现「跑门禁失败」；门禁输出区有十段阶段名开头的行与「下一动作:」行；阶段明细七段、下一动作有内容',
    ok,
    `点击=${clicked ? '成功' : '失败'}；出现执行中=${sawBusy ? '是' : '否（可能很快结束）'}；结束=${finished ? '是' : '否（超时）'}；错误提示=${err || '无'}；门禁输出=${raw ? `${raw.length} 字` : '无'}；缺阶段行=${missing.length ? missing.join('、') : '无'}；下一动作行=${hasNext ? '有' : '无'}；阶段明细=${fmt(stages)}；${next || '下一动作：无'}`,
  )
}

// FE-04
{
  const c = cards[RD_STATIC]
  const clicked = pageOpened && (await evalJs(`__clickCard(${JSON.stringify(c.rd)}, ${JSON.stringify(c.title)})`))
  const opened =
    clicked &&
    (await waitFor(`new URLSearchParams(location.search).get('id') === ${JSON.stringify(RD_STATIC)} && __idle() && __title().includes(${JSON.stringify(c.title)})`))
  await inject()
  const title = await evalJs('__title()')
  const feat = await evalJs(`__line('功能编号：')`)
  const lack = FEATURES.filter((f) => !feat.split(/\s+/).includes(f) && !feat.includes(`：${f}`))
  const stages = await evalJs('__stages()')
  const raw = await evalJs('__gateRaw()')
  const err = await evalJs('__err()')
  const ok = opened && title === `${c.rd} · ${c.title}` && feat && !lack.length && sameList(stages, WORKFLOW7) && !raw && !err
  record(
    'FE-04',
    '查看 RD004 门禁详情（不跑门禁）',
    `${base}/ai-coding`,
    `在需求列表点「${c.rd} ${c.title}」卡片，只看详情`,
    `地址带 id=${RD_STATIC}；标题为「${c.rd} · ${c.title}」；功能编号含 F01～F13；阶段明细七段且顺序一致；没有门禁输出；无错误提示`,
    ok,
    `点击=${clicked ? '成功' : '失败'}；标题=${title || '无'}；${feat || '功能编号：无'}；缺功能编号=${lack.length ? lack.join(' ') : '无'}；阶段明细=${fmt(stages)}；门禁输出=${raw ? '有' : '无'}；错误提示=${err || '无'}`,
  )
}

// FE-05
{
  await inject()
  const h2 = await evalJs('__h2()')
  const h4 = await evalJs('__h4()')
  const lines = await evalJs('__lines()')
  const pipeline = await evalJs('__pipeline()')
  const docs = await evalJs(`__qa('.acw-docs li').map(__t)`)
  const wantH2 = ['完整流程（七段）', '需求项目', '完整情况']
  const wantH4 = ['阶段明细', '文档清单', '证据区', '需求文档', '进度摘要']
  const wantLines = ['当前步骤：', '来源：', '下一动作：', 'CR：']
  const lackLines = wantLines.filter((p) => !lines.some((l) => l.startsWith(p)))
  const wantDocs = ['requirement.md', 'tech-design.md', 'progress.md', 'workflow.env', 'cr.json', 'index']
  const lackDocs = wantDocs.filter((d) => !docs.some((x) => x.endsWith(` ${d}`)))
  const ok = sameList(h2, wantH2) && sameList(h4, wantH4) && !lackLines.length && !lackDocs.length && sameList(pipeline, WORKFLOW7)
  record(
    'FE-05',
    '区块与字段与改动前一致',
    `${base}/ai-coding`,
    '在 RD004 详情页读取面板标题、详情小节、字段行、文档清单与流程',
    `面板标题依次为 ${wantH2.join('、')}；详情小节依次为 ${wantH4.join('、')}；字段行含 ${wantLines.join('、')}；文档清单含 ${wantDocs.join('、')}；流程七段顺序一致`,
    ok,
    `面板标题=${fmt(h2)}；详情小节=${fmt(h4)}；缺字段行=${lackLines.length ? lackLines.join('、') : '无'}；文档清单=${docs.length ? docs.join('，') : '无'}；缺文档项=${lackDocs.length ? lackDocs.join('、') : '无'}；流程=${fmt(pipeline)}`,
  )
}

// FE-06  TC-R-08 / §8.1 第 6 步
{
  let drama = null
  let prepErr = ''
  try {
    drama = await prepareDramaProject()
  } catch (e) {
    prepErr = String(e && e.message ? e.message : e)
  }
  await navigate(`${base}/drama`)
  const listReady = await waitFor(`document.body && document.body.innerText.includes('短剧制作台')`)
  await waitFor(`document.querySelectorAll('a.ds-card').length > 0 || document.body.innerText.includes('还没有项目')`)
  await inject()
  const clickedCard = !!(drama && listReady && (await evalJs(`__clickDsCard(${JSON.stringify(drama.title)})`)))
  const boardReady =
    clickedCard &&
    (await waitFor(
      `location.pathname === ${JSON.stringify(drama ? `/drama/${drama.id}` : '')} && window.__enqueueIdle && __enqueueIdle() && __shotTable()`,
    ))
  await inject()
  const before = (await evalJs('__shotStatuses()')) || []
  const beforeReady = before.length > 0 && before.every((s) => s === 'success' || s === 'skipped')
  const clicked = boardReady && beforeReady && (await evalJs(`__clickBtn('全部入队渲染')`))
  const sawBusy = clicked && (await waitFor(`(() => { const b = __btn('全部入队渲染'); return !!b && b.disabled })()`, 3000))
  const recovered = clicked && (await waitFor(`window.__enqueueIdle && __enqueueIdle()`, 15000))
  await sleep(400)
  await inject()
  const after = (await evalJs('__shotStatuses()')) || []
  const table = await evalJs('__shotTable()')
  const pageErr = (await evalJs('__dsPageErr()')) || []
  const bodyFail = await evalJs(`document.body && document.body.innerText.includes('操作失败')`)
  const path = await evalJs('location.pathname')
  const ok =
    !prepErr &&
    !!drama &&
    clickedCard &&
    boardReady &&
    beforeReady &&
    clicked &&
    recovered &&
    table &&
    sameList(after, before) &&
    !pageErr.length &&
    !bodyFail
  record(
    'FE-06',
    '全部镜头已跳过或成功时全部入队渲染不误报失败',
    `${base}/drama`,
    `打开 ${base}/drama，进入镜头全部为 success 或 skipped 的项目，点「全部入队渲染」，等按钮恢复`,
    '页面不出现「操作失败」；分镜表仍在，镜头状态不变',
    ok,
    `准备=${prepErr || (drama ? `${drama.prepared ? '新建或补齐' : '复用已有'} 项目 ${drama.id} ${drama.title} 状态 ${fmt(drama.statuses)}` : '无')}；列表=${listReady ? '已打开' : '未打开'}；点项目=${clickedCard ? '成功' : '失败'}；看板=${boardReady ? '就绪' : '未就绪'}；点击前状态=${fmt(before)}；点按钮=${clicked ? '成功' : '失败'}；出现忙碌=${sawBusy ? '是' : '否（可能很快结束）'}；按钮恢复=${recovered ? '是' : '否'}；分镜表=${table ? '在' : '无'}；点击后状态=${fmt(after)}；地址=${path || '无'}；页面错误=${pageErr.length ? pageErr.join('；') : '无'}；操作失败=${bodyFail ? '有' : '无'}`,
  )
}

// FE-07  TC-R-09 / §8.1 第 7 步
{
  const errFrom = pageErrors.length
  await navigate(`${base}/recommend`)
  const homeReady = await waitFor(`document.body && document.body.innerText.includes('简易推荐')`)
  await waitFor(
    `document.querySelector('article.rec-card h2 a[href*="/recommend/item/"]') || document.body.innerText.includes('暂时没有更多') || document.querySelector('.rec-error')`,
    12000,
  )
  await inject()
  let listed = false
  let listedHow = '首页已有物品'
  let links = (await evalJs(`__recItemLinks().map((a) => ({ href: a.getAttribute('href'), title: __t(a) }))`)) || []
  if (!links.length) {
    listedHow = '首页为空，到物品页上架'
    const openedItems = await evalJs(`__clickNav('物品')`)
    const formReady = openedItems && (await waitFor(`location.pathname === '/recommend/items' && !!document.querySelector('.rec-form input')`))
    await inject()
    const filled =
      formReady &&
      (await evalJs(`(() => {
        const inputs = __qa('.rec-form input')
        return __setInput(inputs[0], ${JSON.stringify(FE07_TITLE)}) && __setInput(inputs[1], '科幻') && __setInput(inputs[2], '科幻')
      })()`))
    const submitted = filled && (await evalJs(`(() => { const b = __btn('上架新物品'); if (!b) return false; b.click(); return true })()`))
    const appeared = submitted && (await waitFor(`document.body.innerText.includes(${JSON.stringify(FE07_TITLE)})`))
    const back = appeared && (await evalJs(`__clickNav('首页')`))
    const homeAgain = back && (await waitFor(`location.pathname === '/recommend'`))
    await waitFor(`document.querySelector('article.rec-card h2 a[href*="/recommend/item/"]')`, 12000)
    await inject()
    links = (await evalJs(`__recItemLinks().map((a) => ({ href: a.getAttribute('href'), title: __t(a) }))`)) || []
    listed = !!(openedItems && formReady && filled && submitted && appeared && back && homeAgain && links.length)
    if (!listed && !links.length) listedHow += '后仍无标题'
  }
  const targetLink = links[0] || null
  const clicked = !!(targetLink && (await evalJs(`(() => { const a = __recItemLinks()[0]; if (!a) return false; a.click(); return true })()`)))
  const detailReady =
    clicked &&
    (await waitFor(
      `location.pathname.startsWith('/recommend/item/') && [...document.querySelectorAll('h2')].some((h) => h.textContent.trim() === '看了又看')`,
    ))
  if (targetLink) {
    await waitFor(
      `[...document.querySelectorAll('article.rec-card h2')].some((h) => h.textContent.trim() === ${JSON.stringify(targetLink.title)})`,
      10000,
    )
  }
  await inject()
  const path = await evalJs('location.pathname')
  const bodyText = (await evalJs(`document.body ? document.body.innerText.trim() : ''`)) || ''
  const blank = !bodyText || bodyText.length < 8
  const h2s = (await evalJs(`__qa('h2').map(__t)`)) || []
  const titleVisible = !!(targetLink && h2s.includes(targetLink.title))
  const alsoVisible = h2s.includes('看了又看')
  let similarCount = 0
  if (targetLink) {
    const id = (targetLink.href || '').split('/').pop()
    try {
      const feed = await pageJson('/snow/recommend/feed', 'POST', { user_id: 'u_newbie', scene: 'similar', anchor_id: id })
      similarCount = (feed.cards || []).length
    } catch {
      similarCount = 0
    }
  }
  if (similarCount > 0) {
    await waitFor(`document.querySelectorAll('article.rec-card').length > 1`, 8000)
    await inject()
  }
  const cardCount = (await evalJs(`__qa('article.rec-card').length`)) || 0
  const similarListed = similarCount === 0 || cardCount > 1
  const recErr = await evalJs(`__t(__q('.rec-error'))`)
  const newErrors = pageErrors.slice(errFrom)
  const hasRef = newErrors.some((e) => String(e).includes('ReferenceError'))
  const ok =
    homeReady &&
    (links.length > 0 || listed) &&
    clicked &&
    detailReady &&
    !blank &&
    titleVisible &&
    alsoVisible &&
    similarListed &&
    !hasRef
  record(
    'FE-07',
    '打开推荐详情页展示物品与看了又看',
    `${base}/recommend`,
    `打开 ${base}/recommend，必要时先上架一件物品，点物品标题进入详情`,
    '页面不白屏；物品标题可见；「看了又看」标题可见；控制台无 ReferenceError；有相似结果时列出卡片',
    ok,
    `首页=${homeReady ? '已打开' : '未打开'}；列表=${listedHow}；物品标题数=${links.length}；点标题=${clicked ? targetLink.title : '失败'}；地址=${path || '无'}；白屏=${blank ? '是' : '否'}；物品标题=${titleVisible ? targetLink.title : '不可见'}；看了又看=${alsoVisible ? '可见' : '不可见'}；相似结果=${similarCount}；详情卡片数=${cardCount}；页面错误提示=${recErr || '无'}；ReferenceError=${hasRef ? newErrors.filter((e) => String(e).includes('ReferenceError')).join('；') : '无'}`,
  )
}

rows.sort((a, b) => a.id.localeCompare(b.id))
const failed = rows.filter((r) => !r.ok).length
console.log('# 前端测试报告\n')
console.log('## 总结')
console.log(`- 前端地址: ${base}`)
console.log(`- 用例总数: ${rows.length}`)
console.log(`- 通过: ${rows.length - failed}`)
console.log(`- 未通过: ${failed}`)
for (const r of rows) console.log(`- ${r.id} ${r.name} | 页面 ${r.page} | ${r.ok ? '通过' : '未通过'}`)
console.log('\n## 用例\n')
for (const r of rows) {
  console.log(`### ${r.id} ${r.name}\n`)
  console.log(`- 名称: ${r.name}`)
  console.log(`- 测试页面: ${r.page}`)
  console.log(`- 操作: ${r.steps}`)
  console.log(`- 测试预期: ${r.expect}`)
  console.log(`- 实际结果: ${r.actual}`)
  console.log(`- 是否通过: ${r.ok ? '通过' : '未通过'}\n`)
}
if (failed && pageErrors.length) console.log(`## 页面错误\n${pageErrors.map((e) => `- ${e}`).join('\n')}\n`)
ws.close()
process.exit(failed ? 1 : 0)
JS
if [ "$rc" -ne 0 ] && [ -s "$WORK/chrome.log" ]; then
  echo "## Chrome 日志"
  tail -n 40 "$WORK/chrome.log"
fi
exit "$rc"
