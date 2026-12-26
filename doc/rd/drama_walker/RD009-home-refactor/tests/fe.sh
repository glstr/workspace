#!/usr/bin/env bash
# RD009 首页重构的前端浏览器测试（tech-design §7.1 FE-01～FE-13）。
#
# 使用说明
#   bash doc/rd/drama_walker/RD009-home-refactor/tests/fe.sh [前端地址]
#
# 前置：已按 tech-design §7.3 启动 drama_walker API :8883 与前端 :5174：
#   bash futty_golang/scripts/start_all.sh stop-ch
#   bash futty_golang/scripts/start_all.sh start-ch --rebuild
#   npm --prefix futty_golang/front_end/drama_walker run build
#
# 参数与环境变量：
#   前端地址          第一个参数或 FE_URL，缺省 http://127.0.0.1:5174
#   CHROME / CDP_PORT 本机 Chrome 路径与 DevTools 端口，缺省系统 Google Chrome、9336
#   API_HEALTH        后端健康检查地址，缺省 http://127.0.0.1:8883/drama_walker/health
#
# 脚本用无头 Chrome 打开真实页面，按页面做打开、输入、点击、下拉，
# 断言用户看得到的文案、布局、跳转，不断言 React 内部 state。
#   FE-01 打开首页：最上方水平居中 Drama walker，其下居中 the workd of story makes you happy；
#         看不到 Glstr World 和「短剧 · 网文 · 漫画」
#   FE-02 停掉后端后打开首页出现错误原因与重试；启动后端点重试后出现站名、搜索框、popular 和 feed
#   FE-03 搜索「夜班」进入现有搜索结果页，地址带该关键词，结果页有搜索结果
#   FE-04 搜索框为空或只输入空格，点搜索，仍停留在首页 /
#   FE-05 目录加载完成后，搜索框下方标题 popular，卡片 3 列，最多 9 张，默认只有这一个 banner
#   FE-06 点击 popular 中一张卡片，进入该内容现有播放页
#   FE-07 打开真实首页测试数据入口 /?banners=2：两个 banner 从上到下排列，每个 3 列、卡片 1～9 张
#   FE-08 popular 下方标题 you may also like，卡片 2 列
#   FE-09 向下滑到 feed 底部附近，自动出现下一批卡片，已出现的卡片仍在
#   FE-10 一直下拉直到 feed 数据用尽，显示「没有更多了」，不再追加新卡片
#   FE-11 点击 you may also like 中一张卡片，进入该内容现有播放页
#   FE-12 打开首页：看不到 Tab 入口、热词、搜索历史、本周主推、继续观看、For You、题材栏、新品、Trend；
#         底栏「首页 / 我的」仍在
#   FE-13 直接打开 /tab/rank，页面仍可打开，货架有卡片
#
# 标准输出是测试报告（总结在前，明细在后）。全部通过退出码 0，否则 1。
# 退出时停掉本脚本起的 Chrome；若后端被 FE-02 停掉，会再拉起 start-ch。
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../../.." && pwd)"

FE_URL="${1:-${FE_URL:-http://127.0.0.1:5174}}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
CDP_PORT="${CDP_PORT:-9336}"
API_HEALTH="${API_HEALTH:-http://127.0.0.1:8883/drama_walker/health}"

port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
http_code() { curl --noproxy '*' -s -o /dev/null -w '%{http_code}' "$1" 2>/dev/null || true; }

if port_busy "$CDP_PORT"; then
  echo "端口 $CDP_PORT 已被占用，无法开始测试：$(lsof -nP -iTCP:"$CDP_PORT" -sTCP:LISTEN | tail -n +2)"
  exit 1
fi
if [ "$(http_code "$FE_URL/")" != "200" ]; then
  echo "前端 $FE_URL 不可访问，先按使用说明启动 start-ch"
  exit 1
fi
if [ "$(http_code "$API_HEALTH")" != "200" ]; then
  echo "后端 $API_HEALTH 不可访问，先按使用说明启动 start-ch"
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
  if [ "$(http_code "$API_HEALTH")" != "200" ]; then
    bash "$REPO_ROOT/futty_golang/scripts/start_all.sh" start-ch >"$WORK/restart-on-exit.log" 2>&1 || true
  fi
  rm -rf "$WORK" 2>/dev/null || true
}
trap cleanup EXIT

"$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
  --no-proxy-server --remote-debugging-port="$CDP_PORT" --user-data-dir="$WORK/profile" \
  --window-size=390,844 about:blank \
  >"$WORK/chrome.log" 2>&1 &
CHROME_PID=$!

for _ in $(seq 1 50); do
  if curl --noproxy '*' -s "http://127.0.0.1:$CDP_PORT/json/list" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

rc=0
FE_URL="$FE_URL" CDP_PORT="$CDP_PORT" API_HEALTH="$API_HEALTH" REPO_ROOT="$REPO_ROOT" WORK="$WORK" \
  node --input-type=module <<'JS' || rc=$?
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const base = process.env.FE_URL.replace(/\/$/, '')
const port = process.env.CDP_PORT
const apiHealth = process.env.API_HEALTH
const repoRoot = process.env.REPO_ROOT
const work = process.env.WORK
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const httpCode = async (url) => {
  try {
    const r = await fetch(url)
    return r.status
  } catch {
    return 0
  }
}
const waitHealth = async (wantUp, ms = 25000) => {
  for (let t = 0; t < ms; t += 300) {
    const up = (await httpCode(apiHealth)) === 200
    if (up === wantUp) return true
    await sleep(300)
  }
  return (await httpCode(apiHealth) === 200) === wantUp
}
const stopBackend = () => {
  spawnSync('bash', ['-lc', 'pids=$(lsof -tiTCP:8883 -sTCP:LISTEN 2>/dev/null || true); [ -n "$pids" ] && kill $pids; sleep 1'], {
    stdio: 'ignore',
  })
}
const startBackend = () => {
  const log = path.join(work, 'start-ch.log')
  const r = spawnSync('bash', [path.join(repoRoot, 'futty_golang/scripts/start_all.sh'), 'start-ch'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost' },
  })
  fs.writeFileSync(log, `${r.stdout || ''}${r.stderr || ''}`)
  return r.status === 0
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
const evalJs = async (expr) => {
  const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (res.result?.exceptionDetails) {
    pageErrors.push(`evaluate 失败: ${res.result.exceptionDetails.exception?.description || expr}`)
  }
  return res.result?.result?.value
}
const waitFor = async (expr, ms = 12000) => {
  for (let t = 0; t < ms; t += 200) {
    if (await evalJs(expr)) return true
    await sleep(200)
  }
  return false
}

const helpers = `
  window.__text = () => document.body ? document.body.innerText : ''
  window.__path = () => location.pathname
  window.__search = () => location.search
  window.__btn = (text) => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === text)
  window.__click = (text) => {
    const b = __btn(text)
    if (!b || b.disabled) return false
    b.click()
    return true
  }
  window.__brand = () => (document.querySelector('.home-hero .brand') || {}).textContent || ''
  window.__tagline = () => (document.querySelector('.home-tagline') || {}).textContent || ''
  window.__searchBox = () => document.querySelector('.search-row input')
  window.__fillSearch = (value) => {
    const input = __searchBox()
    if (!input) return false
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    set.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  window.__submitSearch = () => {
    const form = document.querySelector('form.search-row')
    if (!form) return false
    form.requestSubmit()
    return true
  }
  window.__centerDelta = (sel) => {
    const el = document.querySelector(sel)
    const hero = document.querySelector('.home-hero')
    if (!el || !hero) return 999
    const range = document.createRange()
    range.selectNodeContents(el)
    const box = range.getBoundingClientRect()
    const parent = hero.getBoundingClientRect()
    if (box.width < 1) return 999
    return Math.abs((box.left + box.right) / 2 - (parent.left + parent.right) / 2)
  }
  window.__bannerBlocks = () => [...document.querySelectorAll('section.section[aria-label]')].map((sec) => {
    const title = (sec.querySelector('h2') || {}).textContent || sec.getAttribute('aria-label') || ''
    const grid = sec.querySelector('.trend-grid')
    const cards = [...(grid ? grid.querySelectorAll('a.card') : [])]
    return {
      title: title.trim(),
      top: sec.getBoundingClientRect().top,
      count: cards.length,
      titles: cards.map((c) => ((c.querySelector('h3') || {}).textContent || '').trim()),
      hrefs: cards.map((c) => c.getAttribute('href') || ''),
      cols: window.__rowCount(cards),
    }
  })
  window.__rowCount = (cards) => {
    if (!cards.length) return 0
    const tops = cards.map((c) => Math.round(c.getBoundingClientRect().top))
    const first = Math.min(...tops)
    return cards.filter((c) => Math.abs(Math.round(c.getBoundingClientRect().top) - first) <= 8).length
  }
  window.__feed = () => {
    const heading = [...document.querySelectorAll('h2')].find((h) => h.textContent.trim() === 'you may also like')
    const sec = heading ? heading.closest('section') : null
    const grid = sec ? sec.querySelector('.feed-grid') : document.querySelector('#feed .feed-grid')
    const cards = [...(grid ? grid.querySelectorAll('a.card') : [])]
    return {
      title: heading ? heading.textContent.trim() : '',
      count: cards.length,
      titles: cards.map((c) => ((c.querySelector('h3') || {}).textContent || '').trim()),
      hrefs: cards.map((c) => c.getAttribute('href') || ''),
      cols: window.__rowCount(cards),
    }
  }
  window.__clickCard = (scopeSel, index) => {
    const root = scopeSel ? document.querySelector(scopeSel) : document
    const cards = [...(root || document).querySelectorAll('a.card')]
    const card = cards[index]
    if (!card) return { ok: false, href: '', title: '' }
    const href = card.getAttribute('href') || ''
    const title = ((card.querySelector('h3') || {}).textContent || '').trim()
    card.click()
    return { ok: true, href, title }
  }
  window.__tabbar = () => {
    const bar = document.querySelector('.tabbar')
    const text = bar ? bar.innerText : ''
    return { has: !!bar, home: text.includes('首页'), me: text.includes('我的') }
  }
  window.__homeReady = () => {
    const text = document.body ? document.body.innerText : ''
    return text.includes('Drama walker') && !!document.querySelector('.search-row input')
      && !text.includes('加载中') && (text.includes('popular') || text.includes('重试') || text.includes('you may also like'))
  }
  window.__homeOk = () => {
    const text = document.body ? document.body.innerText : ''
    return window.__homeReady() && text.includes('popular') && text.includes('you may also like') && !text.includes('重试')
  }
  window.__scrollFeed = () => {
    const sentinel = document.querySelector('.feed-sentinel')
    const feed = document.querySelector('#feed')
    if (sentinel) sentinel.scrollIntoView({ block: 'end' })
    else if (feed) feed.scrollIntoView({ block: 'end' })
    window.scrollTo(0, document.body.scrollHeight)
    return true
  }
  window.__oldModules = () => {
    const text = document.body ? document.body.innerText : ''
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href') || '')
    const labels = ['继续观看', 'For You', 'Trend', '新品', '本周主推', '搜索历史', '热词', '题材']
    const found = labels.filter((x) => text.includes(x))
    const tabLinks = hrefs.filter((h) => h.startsWith('/tab/'))
    return { found, tabLinks, text }
  }
`
const inject = async () => evalJs(helpers)
const open = async (url, readyExpr, ms = 15000) => {
  await send('Page.navigate', { url })
  const ok = await waitFor(readyExpr, ms)
  await inject()
  return ok
}
const openHome = async () => {
  const ok = await open(`${base}/`, `document.body && document.body.innerText.includes('Drama walker')`)
  if (!ok) return false
  await waitFor(`window.__homeReady && window.__homeReady()`, 15000)
  await inject()
  return true
}
const clearLocal = async () => {
  await send('Network.clearBrowserCookies')
  await evalJs(`try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('glstr:lang', 'zh'); } catch (e) {} true`)
}
const playReady = async (href, title) => {
  const moved = await waitFor(`location.pathname === ${JSON.stringify(href)} || location.pathname.startsWith('/play/')`)
  await waitFor(
    `document.body && !document.body.innerText.includes('加载中') && ((document.querySelector('h1') || {}).textContent || '').includes(${JSON.stringify(title || '')})`,
    15000,
  )
  await inject()
  const pathNow = await evalJs('location.pathname')
  const text = await evalJs('window.__text && __text()')
  const blank = !text || text.trim().length < 4
  return { moved, pathNow, text, blank }
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  mobile: true,
})

const rows = []
const record = (id, name, api, scenario, expected, requestText, responseText, ok) =>
  rows.push({ id, name, api, scenario, expected, requestText, responseText, ok })

// FE-01
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  const opened = await openHome()
  const brand = opened ? await evalJs('window.__brand && __brand()') : ''
  const tagline = opened ? await evalJs('window.__tagline && __tagline()') : ''
  const brandDelta = opened ? await evalJs(`window.__centerDelta && __centerDelta('.home-hero .brand')`) : 999
  const tagDelta = opened ? await evalJs(`window.__centerDelta && __centerDelta('.home-tagline')`) : 999
  const brandTop = opened ? await evalJs(`(document.querySelector('.home-hero .brand') || {}).getBoundingClientRect ? document.querySelector('.home-hero .brand').getBoundingClientRect().top : 999`) : 999
  const tagTop = opened ? await evalJs(`(document.querySelector('.home-tagline') || {}).getBoundingClientRect ? document.querySelector('.home-tagline').getBoundingClientRect().top : 0`) : 0
  const text = opened ? await evalJs('window.__text && __text()') : ''
  const oldGone = opened && !text.includes('Glstr World') && !text.includes('短剧 · 网文 · 漫画')
  const ok =
    opened &&
    brand.trim() === 'Drama walker' &&
    tagline.trim() === 'the workd of story makes you happy' &&
    brandDelta <= 8 &&
    tagDelta <= 8 &&
    tagTop > brandTop &&
    oldGone
  record(
    'FE-01',
    '站名和介绍居中',
    `${base}/`,
    '打开首页，查看最上方',
    '水平居中显示 Drama walker，其下居中显示 the workd of story makes you happy；看不到 Glstr World 和「短剧 · 网文 · 漫画」',
    `打开 ${base}/`,
    `站名=${brand || '无'}；介绍=${tagline || '无'}；站名居中偏差=${brandDelta}；介绍居中偏差=${tagDelta}；旧文案=${oldGone ? '已离开' : '仍在'}；正文摘录=${(text || '').slice(0, 160)}`,
    ok,
  )
}

// FE-02
{
  stopBackend()
  const down = await waitHealth(false)
  await open(`${base}/`, `document.body && (document.body.innerText.includes('Drama walker') || document.body.innerText.includes('加载中') || document.body.innerText.includes('重试'))`, 15000)
  await waitFor(`document.body && (document.body.innerText.includes('重试') || document.body.innerText.includes('popular'))`, 15000)
  await inject()
  const textFail = await evalJs('window.__text && __text()')
  const brandFail = await evalJs('window.__brand && __brand()')
  const tagFail = await evalJs('window.__tagline && __tagline()')
  const searchFail = await evalJs(`!!(window.__searchBox && __searchBox())`)
  const retry = await evalJs(`!!(window.__btn && __btn('重试'))`)
  const errText = await evalJs(`(document.querySelector('.state.error') || {}).textContent || ''`)
  const popularBefore = (textFail || '').includes('popular')
  const started = startBackend()
  const up = started && (await waitHealth(true))
  if (up) {
    await evalJs(`window.__click && __click('重试')`)
    await waitFor(`window.__homeOk && window.__homeOk()`, 15000)
    await inject()
  }
  const brandAfter = await evalJs('window.__brand && __brand()')
  const searchAfter = await evalJs(`!!(window.__searchBox && __searchBox())`)
  const textAfter = await evalJs('window.__text && __text()')
  const popularAfter = (textAfter || '').includes('popular')
  const feedAfter = (textAfter || '').includes('you may also like')
  const ok =
    down &&
    brandFail.trim() === 'Drama walker' &&
    tagFail.trim() === 'the workd of story makes you happy' &&
    searchFail &&
    !!errText &&
    retry &&
    !popularBefore &&
    up &&
    brandAfter.trim() === 'Drama walker' &&
    searchAfter &&
    popularAfter &&
    feedAfter
  record(
    'FE-02',
    '加载失败可重试',
    `${base}/`,
    '停掉后端后打开首页，再启动后端点重试',
    '先出现错误原因与重试；重试后出现站名、搜索框、popular 和 feed',
    `停 8883 → 打开 ${base}/ → 启动后端 → 点重试`,
    `后端已停=${down ? '是' : '否'}；失败时站名=${brandFail || '无'}；搜索框=${searchFail ? '有' : '无'}；错误原因=${errText || '无'}；重试=${retry ? '有' : '无'}；失败时 popular=${popularBefore ? '仍在' : '未出现'}；后端已恢复=${up ? '是' : '否'}；重试后 popular=${popularAfter ? '有' : '无'}，feed=${feedAfter ? '有' : '无'}`,
    ok,
  )
}

// FE-03
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const filled = opened && (await evalJs(`window.__fillSearch && __fillSearch('夜班')`))
  const submitted = filled && (await evalJs(`window.__submitSearch && __submitSearch()`))
  const moved = submitted && (await waitFor(`location.pathname === '/search'`))
  const hasCards = await waitFor(`document.querySelectorAll('.feed-grid a.card').length > 0`, 12000)
  await inject()
  const pathNow = await evalJs('location.pathname')
  const query = await evalJs('location.search')
  const q = new URLSearchParams(String(query || '')).get('q') || ''
  const text = await evalJs('window.__text && __text()')
  const hasHit = (text || '').includes('夜班')
  const ok = opened && submitted && moved && pathNow === '/search' && q === '夜班' && hasCards && hasHit
  record(
    'FE-03',
    '搜索跳转现有结果页',
    `${base}/search`,
    '在搜索框输入已有剧名「夜班」并提交',
    '进入现有搜索结果页，地址带该关键词，结果页展示现有搜索结果',
    `首页搜索提交「夜班」`,
    `路径=${pathNow || '无'}；查询=${query || '无'}；q=${q || '无'}；结果含夜班=${hasHit ? '是' : '否'}；正文摘录=${(text || '').slice(0, 160)}`,
    ok,
  )
}

// FE-04
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  await evalJs(`window.__fillSearch && __fillSearch('')`)
  await evalJs(`window.__submitSearch && __submitSearch()`)
  await sleep(400)
  const pathEmpty = await evalJs('location.pathname')
  await evalJs(`window.__fillSearch && __fillSearch('   ')`)
  await evalJs(`window.__submitSearch && __submitSearch()`)
  await sleep(400)
  const pathSpace = await evalJs('location.pathname')
  const stay = pathEmpty === '/' && pathSpace === '/'
  const ok = opened && stay
  record(
    'FE-04',
    '空搜索不跳转',
    `${base}/`,
    '搜索框为空或只输入空格，点搜索',
    '仍停留在首页 /',
    '空关键词提交，再提交三个空格',
    `空词后路径=${pathEmpty || '无'}；空格后路径=${pathSpace || '无'}（期望 /）`,
    ok,
  )
}

// FE-05
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const banners = (await evalJs('window.__bannerBlocks && __bannerBlocks()')) || []
  const popular = banners.find((b) => b.title === 'popular')
  const searchBelow = await evalJs(`(() => {
    const search = document.querySelector('.search-row')
    const banner = document.querySelector('section.section[aria-label="popular"]')
    if (!search || !banner) return false
    return banner.getBoundingClientRect().top >= search.getBoundingClientRect().bottom - 1
  })()`)
  const onlyOne = banners.length === 1 && popular && popular.title === 'popular'
  const ok = opened && onlyOne && searchBelow && popular.count > 0 && popular.count <= 9 && popular.cols === 3
  record(
    'FE-05',
    '默认 popular 3 列最多 9 张',
    `${base}/`,
    '等目录加载完成',
    '搜索框下方标题为 popular，卡片 3 列，最多 9 张；默认只有这一个 banner',
    `打开 ${base}/ 并等待内容加载`,
    `banner 数=${banners.length}；标题=${(banners.map((b) => b.title).join(',') || '无')}；卡片=${popular ? popular.count : 0}；列数=${popular ? popular.cols : 0}；在搜索框下方=${searchBelow ? '是' : '否'}`,
    ok,
  )
}

// FE-06
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const clicked = opened && (await evalJs(`window.__clickCard && __clickCard('section.section[aria-label="popular"]', 0)`))
  const play = clicked && clicked.ok ? await playReady(clicked.href, clicked.title) : { moved: false, pathNow: '', text: '', blank: true }
  const ok = opened && clicked && clicked.ok && play.moved && String(play.pathNow).startsWith('/play/') && !play.blank && (play.text || '').includes(clicked.title)
  record(
    'FE-06',
    '点击 banner 卡片进入播放',
    `${base}/`,
    '点击 popular 中一张卡片',
    '进入该内容现有播放页',
    `点击 popular 第一张卡片 ${clicked && clicked.title ? clicked.title : ''}`,
    `卡片=${clicked && clicked.title ? clicked.title : '无'}；目标=${clicked && clicked.href ? clicked.href : '无'}；实际路径=${play.pathNow || '无'}；白屏=${play.blank ? '是' : '否'}`,
    ok,
  )
}

// FE-07
{
  const twoBannerUrl = `${base}/?banners=2`
  const opened = await open(twoBannerUrl, `document.body && document.body.innerText.includes('Drama walker')`)
  await waitFor(`window.__homeReady && window.__homeReady()`, 15000)
  await waitFor(
    `window.__bannerBlocks && __bannerBlocks().length === 2 && __bannerBlocks().every((b) => b.count > 0)`,
    15000,
  )
  await inject()
  const banners = (await evalJs('window.__bannerBlocks && __bannerBlocks()')) || []
  const pathNow = await evalJs('location.pathname')
  const queryNow = await evalJs('location.search')
  const stacked =
    banners.length === 2 &&
    banners[0].top < banners[1].top &&
    banners.every((b) => b.cols === 3 && b.count >= 1 && b.count <= 9)
  const text = await evalJs('window.__text && __text()')
  const ok = opened && pathNow === '/' && String(queryNow || '').includes('banners=2') && stacked
  record(
    'FE-07',
    '多个 banner 上下排列',
    twoBannerUrl,
    '用可渲染两个 banner 的测试数据打开首页',
    '两个 banner 从上到下排列，每个都是 3×3',
    `打开 ${twoBannerUrl}`,
    `路径=${pathNow || '无'}；查询=${queryNow || '无'}；banner 数=${banners.length}；标题=${banners.map((b) => b.title).join(' → ') || '无'}；各块卡片=${banners.map((b) => b.count).join(',') || '无'}；各块列数=${banners.map((b) => b.cols).join(',') || '无'}；上下排列=${stacked ? '是' : '否'}；正文摘录=${(text || '').slice(0, 160)}`,
    ok,
  )
}

// FE-08
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const feed = (await evalJs('window.__feed && __feed()')) || {}
  const below = await evalJs(`(() => {
    const popular = document.querySelector('section.section[aria-label="popular"]')
    const heading = [...document.querySelectorAll('h2')].find((h) => h.textContent.trim() === 'you may also like')
    if (!popular || !heading) return false
    return heading.getBoundingClientRect().top >= popular.getBoundingClientRect().bottom - 1
  })()`)
  const ok = opened && feed.title === 'you may also like' && below && feed.count > 0 && feed.cols === 2
  record(
    'FE-08',
    'feed 名称和 2 列',
    `${base}/`,
    '查看 popular 下方',
    '标题为 you may also like，卡片按 2 列排列',
    `打开 ${base}/ 并查看 popular 下方`,
    `标题=${feed.title || '无'}；卡片=${feed.count ?? 0}；列数=${feed.cols ?? 0}；在 popular 下方=${below ? '是' : '否'}；标题列表=${(feed.titles || []).join('、') || '无'}`,
    ok,
  )
}

// FE-09
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const before = (await evalJs('window.__feed && __feed()')) || { titles: [], count: 0 }
  await evalJs('window.__scrollFeed && __scrollFeed()')
  const grew = await waitFor(`window.__feed && __feed().count > ${Number(before.count) || 0}`, 10000)
  await inject()
  const after = (await evalJs('window.__feed && __feed()')) || { titles: [], count: 0 }
  const kept = (before.titles || []).every((t) => (after.titles || []).includes(t))
  const ok = opened && before.count > 0 && grew && after.count > before.count && kept
  record(
    'FE-09',
    '无限下拉加载下一批',
    `${base}/`,
    '向下滑到 feed 底部附近',
    '自动出现下一批卡片，已出现的卡片仍在',
    '打开首页后滑到 feed 底部附近',
    `下拉前=${before.count} 张（${(before.titles || []).join('、') || '无'}）；下拉后=${after.count} 张（${(after.titles || []).join('、') || '无'}）；旧卡片仍在=${kept ? '是' : '否'}`,
    ok,
  )
}

// FE-10
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  for (let i = 0; i < 8; i++) {
    await evalJs('window.__scrollFeed && __scrollFeed()')
    await sleep(400)
    await inject()
    const done = await evalJs(`(window.__text && __text() || '').includes('没有更多了')`)
    if (done) break
  }
  const text = await evalJs('window.__text && __text()')
  const endShown = (text || '').includes('没有更多了')
  const before = (await evalJs('window.__feed && __feed()')) || { count: 0, titles: [] }
  await evalJs('window.__scrollFeed && __scrollFeed()')
  await sleep(800)
  await inject()
  const after = (await evalJs('window.__feed && __feed()')) || { count: 0, titles: [] }
  const stable = after.count === before.count
  const ok = opened && endShown && before.count > 0 && stable
  record(
    'FE-10',
    '没有更多时停止加载',
    `${base}/`,
    '一直下拉直到 feed 数据用尽',
    '显示「没有更多了」，不再追加新卡片',
    '打开首页后反复滑到 feed 底部',
    `结束提示=${endShown ? '有' : '无'}；结束时卡片=${before.count}；再滑后卡片=${after.count}；不再追加=${stable ? '是' : '否'}`,
    ok,
  )
}

// FE-11
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const clicked = opened && (await evalJs(`window.__clickCard && __clickCard('#feed', 0)`))
  const play = clicked && clicked.ok ? await playReady(clicked.href, clicked.title) : { moved: false, pathNow: '', text: '', blank: true }
  const ok = opened && clicked && clicked.ok && play.moved && String(play.pathNow).startsWith('/play/') && !play.blank && (play.text || '').includes(clicked.title)
  record(
    'FE-11',
    '点击 feed 卡片进入播放',
    `${base}/`,
    '点击 you may also like 中一张卡片',
    '进入该内容现有播放页',
    `点击 feed 第一张卡片 ${clicked && clicked.title ? clicked.title : ''}`,
    `卡片=${clicked && clicked.title ? clicked.title : '无'}；目标=${clicked && clicked.href ? clicked.href : '无'}；实际路径=${play.pathNow || '无'}；白屏=${play.blank ? '是' : '否'}`,
    ok,
  )
}

// FE-12
{
  const opened = await openHome()
  await waitFor(`window.__homeOk && window.__homeOk()`)
  await inject()
  const old = (await evalJs('window.__oldModules && __oldModules()')) || { found: [], tabLinks: [] }
  const tab = (await evalJs('window.__tabbar && __tabbar()')) || {}
  const text = await evalJs('window.__text && __text()')
  const gone = (old.found || []).length === 0 && (old.tabLinks || []).length === 0
  const ok = opened && gone && tab.has && tab.home && tab.me
  record(
    'FE-12',
    '旧模块已离开首页',
    `${base}/`,
    '打开首页并查看整页',
    '看不到 Tab 入口、热词、搜索历史、本周主推、继续观看、For You、题材栏、新品、Trend；底栏「首页 / 我的」仍在',
    `打开 ${base}/ 并查看整页和底栏`,
    `旧文案=${(old.found || []).join('、') || '无'}；Tab 入口=${(old.tabLinks || []).join('、') || '无'}；底栏首页=${tab.home ? '有' : '无'}；底栏我的=${tab.me ? '有' : '无'}；正文摘录=${(text || '').slice(0, 180)}`,
    ok,
  )
}

// FE-13
{
  const opened = await open(`${base}/tab/rank`, `document.body && document.body.innerText.length > 0`)
  await waitFor(`document.body && document.querySelectorAll('a.card').length > 0`, 15000)
  await inject()
  const pathNow = await evalJs('location.pathname')
  const cards = await evalJs(`document.querySelectorAll('a.card').length`)
  const text = await evalJs('window.__text && __text()')
  const ok = opened && pathNow === '/tab/rank' && Number(cards) > 0
  record(
    'FE-13',
    '既有 Tab 路由仍可打开',
    `${base}/tab/rank`,
    '直接打开既有 Tab 路由',
    '页面仍可打开，货架有卡片',
    `打开 ${base}/tab/rank`,
    `路径=${pathNow || '无'}；卡片数=${cards ?? 0}；正文摘录=${(text || '').slice(0, 160)}`,
    ok,
  )
}

const names = {
  'FE-01': '站名和介绍居中',
  'FE-02': '加载失败可重试',
  'FE-03': '搜索跳转现有结果页',
  'FE-04': '空搜索不跳转',
  'FE-05': '默认 popular 3 列最多 9 张',
  'FE-06': '点击 banner 卡片进入播放',
  'FE-07': '多个 banner 上下排列',
  'FE-08': 'feed 名称和 2 列',
  'FE-09': '无限下拉加载下一批',
  'FE-10': '没有更多时停止加载',
  'FE-11': '点击 feed 卡片进入播放',
  'FE-12': '旧模块已离开首页',
  'FE-13': '既有 Tab 路由仍可打开',
}
for (const [id, name] of Object.entries(names)) {
  if (!rows.some((r) => r.id === id)) {
    record(id, name, base, '未执行', '按技术设计执行', '未执行', '未执行', false)
  }
}
rows.sort((a, b) => a.id.localeCompare(b.id))

const failed = rows.filter((r) => !r.ok).length
console.log('# 前端测试报告\n')
console.log('## 总结')
console.log(`用例总数: ${rows.length}`)
console.log(`通过: ${rows.length - failed}`)
console.log(`未通过: ${failed}`)
for (const r of rows) console.log(`- ${r.id} ${r.name} | ${r.api} | ${r.ok ? '通过' : '未通过'}`)
console.log('\n## 用例')
for (const r of rows) {
  console.log(`### ${r.id} ${r.name}`)
  console.log(`名称: ${r.id} ${r.name}`)
  console.log(`测试接口: ${r.api}`)
  console.log(`测试场景: ${r.scenario}`)
  console.log(`测试预期: ${r.expected}`)
  console.log(`请求内容: ${r.requestText}`)
  console.log(`返回结果: ${r.responseText}`)
  console.log(`是否通过: ${r.ok ? '通过' : '未通过'}\n`)
}
if (failed && pageErrors.length) console.log(`## 页面错误\n${pageErrors.map((e) => `- ${e}`).join('\n')}\n`)
ws.close()
process.exit(failed ? 1 : 0)
JS
if [ "$rc" -ne 0 ] && [ -s "$WORK/chrome.log" ]; then
  echo "## Chrome 日志"
  tail -n 40 "$WORK/chrome.log"
fi
if [ "$rc" -ne 0 ] && [ -s "$WORK/start-ch.log" ]; then
  echo "## 重启后端日志"
  cat "$WORK/start-ch.log"
fi
exit "$rc"
