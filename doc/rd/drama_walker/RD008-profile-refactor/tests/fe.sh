#!/usr/bin/env bash
# RD008 前端浏览器测试（tech-design §7.1）。
#
# 使用说明
#   bash doc/rd/drama_walker/RD008-profile-refactor/tests/fe.sh [前端地址]
#
# 前置：已按 tech-design §7.3 启动 drama_walker API :8883 与前端 :5174：
#   bash futty_golang/scripts/start_all.sh stop-ch
#   bash futty_golang/scripts/start_all.sh start-ch --rebuild
#
# 参数与环境变量：
#   前端地址          第一个参数或 FE_URL，缺省 http://127.0.0.1:5174
#   CHROME / CDP_PORT 本机 Chrome 路径与 DevTools 端口，缺省系统 Google Chrome、9335
#   API_HEALTH        后端健康检查地址，缺省 http://127.0.0.1:8883/drama_walker/health
#
# 脚本用无头 Chrome 打开真实页面，按页面做点击、输入、选文件，不断言 React 内部 state。
#   FE-01 清空本地存储后打开 /me：五区块自上而下、底部 TabBar、标题「我的」
#   FE-02 头部卡片：默认头像、昵称、标签「游客」、ID：、编辑资料入口；点头像进入 /login
#   FE-03 宫格依次进入 /history、/favorites、/paywall、/rewards，每次返回
#   FE-04 停掉后端后打开 /me 出现错误与「重试」；启动后端再点重试后五区块出现
#   FE-05 金币与接口一致，VIP 未开通；点金币卡与 VIP 卡都进入 /paywall
#   FE-06 编辑资料改昵称并上传小于 2MB 的 PNG，回个人中心后刷新仍在
#   FE-07 全空格昵称、21 字昵称、GIF、超过 2MB 的 JPG 分别提示且不能保存或不预览
#   FE-08 个人中心没有「中文」「English」「开启通知」，点「设置」进入 /settings
#   FE-09 设置页点 English，回首页再进设置：界面英文、选项高亮、刷新后仍英文
#   FE-10 已登录账号进设置：首次打开通知提示「+20 金币」，再关再开不发奖，刷新后开关一致
#   FE-11 游客进设置页：只有语言模块，没有通知开关，没有退出登录
#   FE-12 游客账号区提示点头像登录；点头像进登录页再点 Facebook：userID 不变、标签 Meta、展示三方昵称和头像
#   FE-13 账密登录后已绑定列表显示账密和用户名；个人中心无退出；设置页退出先取消无变化，再确认回到游客
#   FE-14 游客改昵称和头像后点头像进登录页再点 TT：userID 不变，展示 TT 昵称和头像，不再显示游客刚改的资料
#   FE-15 登录页只出现文案为 Google、Facebook、TT 的按钮，没有账密登录
#   FE-16 已正式登录用户点头像不进入登录页
#   FE-17 登录页失败后仍为游客；点返回回到 /me 仍为游客
#   FE-18 已正式登录用户进入设置页可见「退出登录」
#   FE-19 三方登录后设置页退登回到游客：Facebook 登录后进设置页确认退出，回到 /me 为游客，不再显示原 Meta 昵称和头像
#
# 标准输出是测试报告（总结在前，明细在后）。全部通过退出码 0，否则 1。
# 退出时停掉本脚本起的 Chrome；若后端被 FE-04 停掉，会再拉起 start-ch。
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../../.." && pwd)"

FE_URL="${1:-${FE_URL:-http://127.0.0.1:5174}}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
CDP_PORT="${CDP_PORT:-9335}"
API_HEALTH="${API_HEALTH:-http://127.0.0.1:8883/drama_walker/health}"

port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
http_code() { curl --noproxy '*' -s -o /dev/null -w '%{http_code}' "$1" 2>/dev/null || true; }

if port_busy "$CDP_PORT"; then
  echo "端口 $CDP_PORT 已被占用，无法开始测试：$(lsof -nP -iTCP:"$CDP_PORT" -sTCP:LISTEN | tail -n +2)"
  exit 1
fi
if [ "$(http_code "$FE_URL/me")" != "200" ]; then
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
  --no-proxy-server --remote-debugging-port="$CDP_PORT" --user-data-dir="$WORK/profile" about:blank \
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
const nonce = Date.now().toString(36)

const PNG_1X1 = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c49444154789c63f80f00000101000518d84e0000000049454e44ae426082',
  'hex',
)
const pngPath = path.join(work, 'avatar.png')
const gifPath = path.join(work, 'avatar.gif')
const bigJpgPath = path.join(work, 'avatar-big.jpg')
fs.writeFileSync(pngPath, PNG_1X1)
fs.writeFileSync(gifPath, Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(32)]))
fs.writeFileSync(bigJpgPath, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2 * 1024 * 1024 + 64)]))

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
let dialogAccept = true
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
  if (msg.method === 'Page.javascriptDialogOpening') {
    send('Page.handleJavaScriptDialog', { accept: dialogAccept })
  } else if (msg.method === 'Runtime.exceptionThrown') {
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
  window.__fill = (label, value) => {
    const l = [...document.querySelectorAll('label')].find((x) => x.textContent.trim().startsWith(label))
    const input = l && l.querySelector('input')
    if (!input) return false
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    const set = Object.getOwnPropertyDescriptor(proto, 'value').set
    set.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  window.__btn = (text) => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === text)
  window.__click = (text) => {
    const b = __btn(text)
    if (!b || b.disabled) return false
    b.click()
    return true
  }
  window.__clickIncludes = (text) => {
    const el = [...document.querySelectorAll('a,button')].find((x) => (x.textContent || '').includes(text))
    if (!el) return false
    el.click()
    return true
  }
  window.__text = () => document.body ? document.body.innerText : ''
  window.__path = () => location.pathname
  window.__title = () => (document.querySelector('.me-title') || {}).textContent || ''
  window.__nick = () => (document.querySelector('.user-meta strong') || {}).textContent || ''
  window.__tag = () => (document.querySelector('.account-tag') || {}).textContent || ''
  window.__uid = () => ((document.querySelector('.user-id') || {}).textContent || '').replace(/^ID：/, '')
  window.__avatar = () => (document.querySelector('.user-avatar') || {}).getAttribute('src') || ''
  window.__clickAvatar = () => {
    const img = document.querySelector('.user-avatar')
    if (!img) return false
    img.click()
    return true
  }
  window.__err = () => (document.querySelector('.state.error') || {}).textContent || ''
  window.__note = () => (document.querySelector('.state.ok') || {}).textContent || ''
  window.__tab = () => !!document.querySelector('.tabbar')
  window.__retry = () => !!__btn('重试')
  window.__five = () => {
    const page = document.querySelector('.me-page')
    if (!page) return false
    const kids = [...page.children]
    return kids.length >= 5
      && kids[0].classList.contains('user-card')
      && kids[1].classList.contains('asset-row')
      && !!kids[2].querySelector('.entry-grid')
      && kids[3].classList.contains('account-block')
      && kids[4].classList.contains('settings-row')
  }
  window.__meReady = () => !document.body.innerText.includes('加载中') && (!!document.querySelector('.me-page') || !!document.querySelector('.me-fail'))
  window.__saveDisabled = () => {
    const b = document.querySelector('.save-btn')
    return !b || b.disabled
  }
  window.__preview = () => (document.querySelector('.avatar-edit img') || {}).getAttribute('src') || ''
  window.__langOn = (text) => {
    const b = __btn(text)
    return !!(b && b.classList.contains('on'))
  }
  window.__notifyText = () => {
    const b = document.querySelector('.notify-switch')
    return b ? b.textContent.trim() : ''
  }
  window.__hasNotify = () => !!document.querySelector('.notify-switch')
`
const inject = async () => evalJs(helpers)
const open = async (url, readyExpr, ms = 12000) => {
  await send('Page.navigate', { url })
  const ok = await waitFor(readyExpr, ms)
  await inject()
  return ok
}
const meReady = `document.body && window.__meReady && window.__meReady()`
const openMe = async () => {
  const ok = await open(`${base}/me`, `document.body && (document.body.innerText.includes('我的') || document.body.innerText.includes('加载中'))`)
  if (!ok) return false
  await waitFor(`document.body && !document.body.innerText.includes('加载中') && (document.querySelector('.me-page') || document.querySelector('.me-fail'))`)
  await inject()
  return true
}
const reloadReady = async (readyText) => {
  await send('Page.reload')
  await waitFor(`document.body && document.body.innerText.includes(${JSON.stringify(readyText)})`)
  await sleep(150)
  await inject()
}
const clearLocal = async () => {
  await send('Network.clearBrowserCookies')
  await evalJs(`try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} true`)
}
const pageMe = async () => {
  const raw = await evalJs(
    `fetch('/drama_walker/me', { credentials: 'include', headers: { Authorization: localStorage.getItem('glstr:token') ? 'Bearer ' + localStorage.getItem('glstr:token') : '' } }).then((r) => r.text())`,
  )
  try {
    return JSON.parse(raw || '{}')
  } catch {
    return { raw }
  }
}
const meData = (j) => (j && j.data && typeof j.data === 'object' ? { ...j, ...j.data } : j || {})
const setFile = async (filePath) => {
  await send('DOM.enable')
  const doc = await send('DOM.getDocument', { depth: 0 })
  const rootId = doc.result?.root?.nodeId
  const q = await send('DOM.querySelector', { nodeId: rootId, selector: 'input[type=file]' })
  const nodeId = q.result?.nodeId
  if (!nodeId) return false
  const set = await send('DOM.setFileInputFiles', { nodeId, files: [filePath] })
  return !set.error
}
  const passwordLogin = async (username, nickname = username) => {
  const opened = await open(`${base}/account`, `document.body && document.body.innerText.includes('去注册')`)
  if (!opened) return { ok: false, detail: '账号页没有打开' }
  if (!(await evalJs(`__click('去注册')`))) return { ok: false, detail: '「去注册」不可点' }
  await waitFor(`!!__btn('注册并登录')`)
  const filled =
    (await evalJs(`__fill('用户名', ${JSON.stringify(username)})`)) &&
    (await evalJs(`__fill('昵称', ${JSON.stringify(nickname)})`)) &&
    (await evalJs(`__fill('密码', 'pass12')`))
  if (!filled) return { ok: false, detail: '找不到用户名、昵称或密码输入框' }
  await sleep(100)
  if (!(await evalJs(`__click('注册并登录')`))) return { ok: false, detail: '「注册并登录」不可点' }
  const moved = await waitFor(`location.pathname === '/me'`)
  await waitFor(`document.body && !document.body.innerText.includes('加载中') && !!document.querySelector('.user-card')`)
  await inject()
  const tag = await evalJs('window.__tag && __tag()')
  return { ok: moved && tag === '账密', detail: `登录后路径=${await evalJs('location.pathname')}，标签=${tag || '无'}，错误=${(await evalJs('window.__err && __err()')) || '无'}` }
}

const rows = []
const record = (id, name, ok, detail) => rows.push({ id, name, ok, detail })

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('DOM.enable')
await send('Network.clearBrowserCookies')

// FE-01
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  const opened = await openMe()
  const title = opened ? await evalJs('window.__title && __title()') : ''
  const five = opened && (await evalJs('window.__five && __five()'))
  const tab = opened && (await evalJs('window.__tab && __tab()'))
  const text = opened ? await evalJs('window.__text && __text()') : ''
  const ok = opened && title === '我的' && five && tab
  record(
    'FE-01',
    '个人中心五区块布局',
    ok,
    `打开 ${base}/me；标题=${title || '无'}（期望「我的」）；五区块顺序=${five ? '正确' : '不符'}；TabBar=${tab ? '有' : '无'}；正文摘录=${(text || '').slice(0, 180)}`,
  )
}

// FE-02
{
  const opened = await openMe()
  const avatar = opened ? await evalJs('window.__avatar && __avatar()') : ''
  const nick = opened ? await evalJs('window.__nick && __nick()') : ''
  const tag = opened ? await evalJs('window.__tag && __tag()') : ''
  const uid = opened ? await evalJs('window.__uid && __uid()') : ''
  const edit = opened && (await evalJs(`(window.__text && __text() || '').includes('编辑资料')`))
  const clicked = opened && (await evalJs('window.__clickAvatar && __clickAvatar()'))
  const toLogin = clicked && (await waitFor(`location.pathname === '/login'`))
  const ok = opened && avatar.includes('default-avatar') && !!nick && tag === '游客' && !!uid && edit && toLogin
  record(
    'FE-02',
    '头部用户卡片与头像入口',
    ok,
    `头像=${avatar || '无'}（期望默认头像）；昵称=${nick || '无'}；标签=${tag || '无'}（期望游客）；ID=${uid || '无'}；编辑资料入口=${edit ? '有' : '无'}；点头像后路径=${await evalJs('location.pathname')}（期望 /login）`,
  )
}

// FE-03
{
  const opened = await openMe()
  const steps = [
    ['播放历史', '/history'],
    ['我的收藏', '/favorites'],
    ['付费墙', '/paywall'],
    ['激励中心', '/rewards'],
  ]
  const details = []
  let ok = opened
  for (const [label, expect] of steps) {
    await openMe()
    const clicked = await evalJs(`window.__clickIncludes && __clickIncludes(${JSON.stringify(label)})`)
    const moved = clicked && (await waitFor(`location.pathname === ${JSON.stringify(expect)}`))
    const pathNow = await evalJs('location.pathname')
    details.push(`${label}→${pathNow}（期望 ${expect}）`)
    if (!moved) ok = false
    await evalJs('history.back(); true')
    await waitFor(`location.pathname === '/me'`)
  }
  record('FE-03', '功能宫格跳转', ok, details.join('；') || '个人中心没有打开')
}

// FE-04
{
  stopBackend()
  const down = await waitHealth(false)
  const opened = await open(`${base}/me`, `document.body && (document.body.innerText.includes('重试') || document.body.innerText.includes('加载中') || document.body.innerText.includes('我的'))`, 15000)
  await waitFor(`window.__meReady && window.__meReady()`, 15000)
  await inject()
  const err = opened ? await evalJs('window.__err && __err()') : ''
  const retry = opened && (await evalJs('window.__retry && __retry()'))
  const fiveBefore = opened && (await evalJs('window.__five && __five()'))
  const started = startBackend()
  const up = started && (await waitHealth(true))
  if (up) {
    await evalJs(`window.__click && __click('重试')`)
    await waitFor(`window.__five && __five()`, 15000)
    await inject()
  }
  const fiveAfter = await evalJs('window.__five && __five()')
  const ok = down && opened && !!err && retry && !fiveBefore && up && fiveAfter
  record(
    'FE-04',
    '加载失败与重试',
    ok,
    `后端已停=${down ? '是' : '否'}；错误原因=${err || '无'}；重试按钮=${retry ? '有' : '无'}；失败时五区块=${fiveBefore ? '仍在' : '未出现'}；后端已恢复=${up ? '是' : '否'}；重试后五区块=${fiveAfter ? '有' : '无'}`,
  )
}

// FE-05
{
  const opened = await openMe()
  await waitFor(`window.__five && __five()`)
  const info = meData(await pageMe())
  const coinsShown = opened ? await evalJs(`((document.querySelectorAll('.asset-card strong')[0] || {}).textContent || '')`) : ''
  const vipShown = opened ? await evalJs(`((document.querySelectorAll('.asset-card strong')[1] || {}).textContent || '')`) : ''
  const expectCoins = Number(info.coins ?? NaN).toLocaleString('en-US')
  const coinsOk = coinsShown === expectCoins
  const vipOk = vipShown === '未开通'
  await evalJs(`document.querySelectorAll('.asset-card')[0] && document.querySelectorAll('.asset-card')[0].click(); true`)
  const coinNav = await waitFor(`location.pathname === '/paywall'`)
  await openMe()
  await evalJs(`document.querySelectorAll('.asset-card')[1] && document.querySelectorAll('.asset-card')[1].click(); true`)
  const vipNav = await waitFor(`location.pathname === '/paywall'`)
  const ok = opened && coinsOk && vipOk && coinNav && vipNav
  record(
    'FE-05',
    '资产展示与跳转付费墙',
    ok,
    `页面金币=${coinsShown || '无'}，接口 coins=${info.coins ?? '无'}（期望 ${expectCoins}）；VIP=${vipShown || '无'}（期望未开通）；点金币卡=${coinNav ? '/paywall' : await evalJs('location.pathname')}；点 VIP 卡=${vipNav ? '/paywall' : '未进入 /paywall'}`,
  )
}

// FE-06
{
  const opened = await openMe()
  const clicked = opened && (await evalJs(`window.__clickIncludes && __clickIncludes('编辑资料')`))
  const onEdit = clicked && (await waitFor(`location.pathname === '/me/edit'`))
  await waitFor(`document.body.innerText.includes('编辑资料') && !document.body.innerText.includes('加载中')`)
  await inject()
  const filled = onEdit && (await evalJs(`__fill('昵称', '新昵称')`))
  const picked = filled && (await setFile(pngPath))
  await sleep(200)
  const preview = await evalJs('window.__preview && __preview()')
  const saved = picked && (await evalJs(`window.__click && __click('保存')`))
  const back = saved && (await waitFor(`location.pathname === '/me'`))
  await waitFor(`window.__meReady && window.__meReady()`)
  await inject()
  const nick = await evalJs('window.__nick && __nick()')
  const avatar = await evalJs('window.__avatar && __avatar()')
  await reloadReady('我的')
  await waitFor(`document.body && !document.body.innerText.includes('加载中') && !!document.querySelector('.user-card')`)
  await inject()
  const nick2 = await evalJs('window.__nick && __nick()')
  const avatar2 = await evalJs('window.__avatar && __avatar()')
  const ok = back && nick === '新昵称' && avatar.includes('avatar_file') && nick2 === '新昵称' && avatar2.includes('avatar_file')
  record(
    'FE-06',
    '修改昵称和头像成功',
    ok,
    `进入编辑页=${onEdit ? '是' : '否'}；选 PNG=${picked ? '是' : '否'}；预览=${preview || '无'}；保存后昵称=${nick || '无'}，头像=${avatar || '无'}；刷新后昵称=${nick2 || '无'}，头像=${avatar2 || '无'}`,
  )
}

// FE-07
{
  const opened = await open(`${base}/me/edit`, `document.body && document.body.innerText.includes('编辑资料')`)
  await waitFor(`document.body.innerText.includes('昵称') && !document.body.innerText.includes('加载中')`)
  await inject()
  await evalJs(`__fill('昵称', '   ')`)
  await sleep(100)
  const spaceErr = await evalJs(`(window.__text && __text() || '').includes('昵称须为 1～20 个字符')`)
  const spaceSave = await evalJs('window.__saveDisabled && __saveDisabled()')
  await evalJs(`__fill('昵称', '一二三四五六七八九十一二三四五六七八九十一')`)
  await sleep(100)
  const longErr = await evalJs(`(window.__text && __text() || '').includes('昵称须为 1～20 个字符')`)
  const longSave = await evalJs('window.__saveDisabled && __saveDisabled()')
  const beforeGif = await evalJs('window.__preview && __preview()')
  const gifPicked = await setFile(gifPath)
  await sleep(200)
  const gifErr = await evalJs(`(window.__text && __text() || '').includes('头像仅支持 JPG、PNG、WEBP')`)
  const gifPreview = await evalJs('window.__preview && __preview()')
  const gifNoBlob = gifPreview === beforeGif || !String(gifPreview).startsWith('blob:')
  const jpgPicked = await setFile(bigJpgPath)
  await sleep(200)
  const jpgErr = await evalJs(`(window.__text && __text() || '').includes('头像不能超过 2MB')`)
  const jpgPreview = await evalJs('window.__preview && __preview()')
  const jpgNoBlob = jpgPreview === beforeGif || !String(jpgPreview).startsWith('blob:')
  const ok = opened && spaceErr && spaceSave && longErr && longSave && gifPicked && gifErr && gifNoBlob && jpgPicked && jpgErr && jpgNoBlob
  record(
    'FE-07',
    '昵称与头像校验',
    ok,
    `全空格提示=${spaceErr ? '有' : '无'}，保存禁用=${spaceSave ? '是' : '否'}；21 字提示=${longErr ? '有' : '无'}，保存禁用=${longSave ? '是' : '否'}；GIF 提示=${gifErr ? '有' : '无'}，预览=${gifPreview || '无'}；超限 JPG 提示=${jpgErr ? '有' : '无'}，预览=${jpgPreview || '无'}`,
  )
}

// FE-08
{
  const opened = await openMe()
  await waitFor(`window.__five && __five()`)
  const hasZh = opened && (await evalJs(`!!__btn('中文')`))
  const hasEn = opened && (await evalJs(`!!__btn('English')`))
  const hasNotifyBtn = opened && (await evalJs(`!!__btn('开启通知')`))
  const clicked = opened && (await evalJs(`window.__clickIncludes && __clickIncludes('设置')`))
  const moved = clicked && (await waitFor(`location.pathname === '/settings'`))
  const pathNow = await evalJs('location.pathname')
  const ok = opened && !hasZh && !hasEn && !hasNotifyBtn && moved
  record(
    'FE-08',
    '设置项迁出个人中心',
    ok,
    `中文按钮=${hasZh ? '有' : '无'}；English 按钮=${hasEn ? '有' : '无'}；开启通知=${hasNotifyBtn ? '有' : '无'}；点设置后路径=${pathNow}（期望 /settings）`,
  )
}

// FE-09
{
  const opened = await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`)
  await waitFor(`!!document.querySelector('.lang-switch')`)
  await inject()
  const clicked = opened && (await evalJs(`window.__click && __click('English')`))
  await sleep(200)
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await waitFor(`document.querySelector('.search-row button') && document.querySelector('.search-row button').textContent.trim() === 'Search'`, 15000)
  const searchBtn = await evalJs(`(document.querySelector('.search-row button') || {}).textContent || ''`)
  const placeholder = await evalJs(`(document.querySelector('.search-row input') || {}).placeholder || ''`)
  await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`)
  await inject()
  const enOn = await evalJs(`window.__langOn && __langOn('English')`)
  await reloadReady('设置')
  await waitFor(`!!document.querySelector('.lang-switch')`)
  await inject()
  const enOn2 = await evalJs(`window.__langOn && __langOn('English')`)
  const stored = await evalJs(`localStorage.getItem('glstr:lang')`)
  const ok = clicked && searchBtn.trim() === 'Search' && placeholder === 'Search title or tag' && enOn && enOn2 && stored === 'en'
  record(
    'FE-09',
    '设置页切换英文',
    ok,
    `点 English=${clicked ? '已点' : '失败'}；首页搜索按钮=${searchBtn.trim() || '无'}（期望 Search）；占位=${placeholder || '无'}；设置页 English 高亮=${enOn ? '是' : '否'}；刷新后高亮=${enOn2 ? '是' : '否'}；lang=${stored || '无'}`,
  )
  await evalJs(`window.__click && __click('中文')`)
}

// FE-10
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const login = await passwordLogin(`rd008fe${nonce}n`)
  const opened = login.ok && (await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`))
  await waitFor(`window.__hasNotify && __hasNotify()`)
  await inject()
  const before = meData(await pageMe())
  const coinsBefore = Number(before.coins ?? NaN)
  const clickNotify = async () =>
    evalJs(`(() => { const b = document.querySelector('.notify-switch'); if (!b || b.disabled) return false; b.click(); return true })()`)
  const waitNotify = async (text) =>
    waitFor(
      `document.querySelector('.notify-switch') && !document.querySelector('.notify-switch').disabled && document.querySelector('.notify-switch').textContent.trim() === ${JSON.stringify(text)}`,
    )
  const firstClick = opened && (await clickNotify())
  await waitFor(`document.body.innerText.includes('+20 金币')`)
  await waitNotify('开')
  const note1 = await evalJs(`(document.querySelector('.state.ok') || {}).textContent || ''`)
  const afterFirst = meData(await pageMe())
  const coinsAfter = Number(afterFirst.coins ?? NaN)
  await clickNotify()
  await waitNotify('关')
  await clickNotify()
  await waitNotify('开')
  await sleep(200)
  const note2 = await evalJs(`(document.querySelector('.state.ok') || {}).textContent || ''`)
  const afterSecond = meData(await pageMe())
  await reloadReady('设置')
  await waitFor(`!!document.querySelector('.notify-switch') && !document.body.innerText.includes('加载中')`)
  await inject()
  const notifyAfter = await evalJs(`(document.querySelector('.notify-switch') || {}).textContent || ''`)
  const meReload = meData(await pageMe())
  const ok =
    login.ok &&
    opened &&
    firstClick &&
    String(note1).includes('+20 金币') &&
    coinsAfter === coinsBefore + 20 &&
    !String(note2).includes('+20 金币') &&
    Number(afterSecond.coins ?? NaN) === coinsAfter &&
    String(notifyAfter).trim() === '开' &&
    meReload.notify_enabled === true
  record(
    'FE-10',
    '已登录通知开关与首次奖励',
    ok,
    `登录=${login.detail}；首次提示=${note1 || '无'}；金币 ${coinsBefore} → ${coinsAfter}；再次打开提示=${note2 || '无'}；再次打开后金币=${afterSecond.coins ?? '无'}；刷新后开关=${String(notifyAfter).trim() || '无'}；刷新后 /me notify_enabled=${String(meReload.notify_enabled)}`,
  )
}

// FE-11
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const opened = await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`)
  await waitFor(`document.body.innerText.includes('语言')`)
  await inject()
  const hasLang = opened && (await evalJs(`document.body.innerText.includes('语言') && !!__btn('中文') && !!__btn('English')`))
  const hasNotify = opened && (await evalJs('window.__hasNotify && __hasNotify()'))
  const hasLogout = opened && (await evalJs(`!!__btn('退出登录')`))
  const text = opened ? await evalJs('window.__text && __text()') : ''
  const ok = opened && hasLang && !hasNotify && !hasLogout
  record('FE-11', '游客设置页无通知开关和退登', ok, `语言模块=${hasLang ? '有' : '无'}；通知开关=${hasNotify ? '有' : '无'}；退出登录=${hasLogout ? '有' : '无'}；正文摘录=${(text || '').slice(0, 160)}`)
}

// FE-12
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const opened = await openMe()
  await waitFor(`window.__five && __five()`)
  const uid = opened ? await evalJs('window.__uid && __uid()') : ''
  const text = opened ? await evalJs('window.__text && __text()') : ''
  const guestUi =
    opened &&
    text.includes('未绑定任何账号') &&
    text.includes('点击头像登录') &&
    !text.includes('Google 升级') &&
    !text.includes('Meta 升级') &&
    !text.includes('TikTok 升级') &&
    !text.includes('账密登录') &&
    !text.includes('退出登录')
  const clickedAvatar = opened && (await evalJs('window.__clickAvatar && __clickAvatar()'))
  const onLogin = clickedAvatar && (await waitFor(`location.pathname === '/login'`))
  await inject()
  const fbClicked = onLogin && (await evalJs(`window.__click && __click('Facebook')`))
  await waitFor(`location.pathname === '/me'`)
  await waitFor(`window.__tag && __tag() === 'Meta'`)
  await inject()
  const uid2 = await evalJs('window.__uid && __uid()')
  const tag = await evalJs('window.__tag && __tag()')
  const nick = await evalJs('window.__nick && __nick()')
  const avatar = await evalJs('window.__avatar && __avatar()')
  const after = await evalJs('window.__text && __text()')
  const bound = after && after.includes('已绑定账号') && after.includes('Meta')
  const ok =
    guestUi &&
    onLogin &&
    fbClicked &&
    uid &&
    uid2 === uid &&
    tag === 'Meta' &&
    String(nick).startsWith('meta用户') &&
    String(avatar).includes('avatar_file') &&
    bound
  record(
    'FE-12',
    '游客账号区与 Facebook 登录',
    ok,
    `游客账号区=${guestUi ? '符合' : text.slice(0, 160)}；点头像进入登录页=${onLogin ? '是' : '否'}；登录前 userID=${uid || '无'}；登录后 userID=${uid2 || '无'}，标签=${tag || '无'}，昵称=${nick || '无'}，头像=${avatar || '无'}；已绑定=${bound ? '是' : '否'}`,
  )
}

// FE-13
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const uname = `rd008fe${nonce}p`
  const nickPwd = `账密昵称${nonce}`
  const login = await passwordLogin(uname, nickPwd)
  await waitFor(`document.body && !document.body.innerText.includes('加载中') && !!document.querySelector('.user-card')`)
  await inject()
  const text = await evalJs('window.__text && __text()')
  const bound = login.ok && text.includes('已绑定账号') && text.includes('账密') && text.includes(`用户名 ${uname}`)
  const meHasLogout = text.includes('退出登录')
  const nickBefore = await evalJs('window.__nick && __nick()')
  const openedSet = await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`)
  await waitFor(`!!__btn('退出登录')`)
  await inject()
  dialogAccept = false
  await evalJs(`window.__click && __click('退出登录')`)
  await sleep(400)
  await inject()
  const stillSettings = (await evalJs('location.pathname')) === '/settings'
  dialogAccept = true
  await evalJs(`window.__click && __click('退出登录')`)
  await waitFor(`location.pathname === '/me' || document.body.innerText.includes('未绑定任何账号')`)
  await openMe()
  await waitFor(`window.__tag && __tag() === '游客'`)
  await inject()
  const tagAfter = await evalJs('window.__tag && __tag()')
  const nickAfter = await evalJs('window.__nick && __nick()')
  const textAfter = await evalJs('window.__text && __text()')
  const ok =
    bound &&
    !meHasLogout &&
    openedSet &&
    nickBefore === nickPwd &&
    stillSettings &&
    tagAfter === '游客' &&
    nickAfter !== nickPwd &&
    !textAfter.includes(nickPwd) &&
    textAfter.includes('未绑定任何账号')
  record(
    'FE-13',
    '账密已绑定与设置页退出确认',
    ok,
    `登录=${login.detail}；已绑定列表=${bound ? '有账密和用户名' : text.slice(0, 160)}；个人中心退出登录=${meHasLogout ? '有' : '无'}；取消后仍在设置页=${stillSettings ? '是' : '否'}；确认后标签=${tagAfter || '无'}，昵称=${nickAfter || '无'}（退出前昵称 ${nickBefore || '无'}）`,
  )
}

// FE-14
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const opened = await openMe()
  await waitFor(`window.__five && __five()`)
  const uid = opened ? await evalJs('window.__uid && __uid()') : ''
  await evalJs(`window.__clickIncludes && __clickIncludes('编辑资料')`)
  await waitFor(`location.pathname === '/me/edit'`)
  await waitFor(`document.body.innerText.includes('昵称') && !document.body.innerText.includes('加载中')`)
  await inject()
  await evalJs(`__fill('昵称', '游客新名')`)
  await sleep(100)
  await setFile(pngPath)
  await sleep(200)
  await evalJs(`window.__click && __click('保存')`)
  await waitFor(`location.pathname === '/me'`)
  await waitFor(`window.__meReady && window.__meReady()`)
  await inject()
  const nickSaved = await evalJs('window.__nick && __nick()')
  const avatarSaved = await evalJs('window.__avatar && __avatar()')
  await evalJs('window.__clickAvatar && __clickAvatar()')
  await waitFor(`location.pathname === '/login'`)
  await inject()
  await evalJs(`window.__click && __click('TT')`)
  await waitFor(`location.pathname === '/me'`)
  await waitFor(`window.__tag && __tag() === 'TikTok'`)
  await inject()
  const uid2 = await evalJs('window.__uid && __uid()')
  const nick2 = await evalJs('window.__nick && __nick()')
  const avatar2 = await evalJs('window.__avatar && __avatar()')
  const tag = await evalJs('window.__tag && __tag()')
  const ok =
    opened &&
    nickSaved === '游客新名' &&
    uid &&
    uid2 === uid &&
    String(nick2).startsWith('tiktok用户') &&
    nick2 !== '游客新名' &&
    String(avatar2).includes('avatar_file') &&
    avatar2 !== avatarSaved &&
    tag === 'TikTok'
  record(
    'FE-14',
    '游客改资料后 TT 登录展示三方资料',
    ok,
    `改名前 userID=${uid || '无'}；保存后昵称=${nickSaved || '无'}，头像=${avatarSaved || '无'}；登录后 userID=${uid2 || '无'}，昵称=${nick2 || '无'}，头像=${avatar2 || '无'}，标签=${tag || '无'}`,
  )
}

// FE-15
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const opened = await openMe()
  await waitFor(`window.__five && __five()`)
  await evalJs('window.__clickAvatar && __clickAvatar()')
  const onLogin = await waitFor(`location.pathname === '/login'`)
  await inject()
  const hasGoogle = await evalJs(`!!__btn('Google')`)
  const hasFacebook = await evalJs(`!!__btn('Facebook')`)
  const hasTT = await evalJs(`!!__btn('TT')`)
  const text = await evalJs('window.__text && __text()')
  const buttons = await evalJs(`[...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean).join('|')`)
  const noPassword = !(text || '').includes('账密') && !(text || '').includes('密码')
  const ok = opened && onLogin && hasGoogle && hasFacebook && hasTT && noPassword
  record(
    'FE-15',
    '登录页三个选项',
    ok,
    `进入登录页=${onLogin ? '是' : '否'}；Google=${hasGoogle ? '有' : '无'}；Facebook=${hasFacebook ? '有' : '无'}；TT=${hasTT ? '有' : '无'}；按钮=${buttons || '无'}；无账密=${noPassword ? '是' : '否'}`,
  )
}

// FE-16
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const login = await passwordLogin(`rd008fe${nonce}g`)
  await waitFor(`document.body && !document.body.innerText.includes('加载中') && !!document.querySelector('.user-card')`)
  await inject()
  await evalJs('window.__clickAvatar && __clickAvatar()')
  await sleep(400)
  const pathNow = await evalJs('location.pathname')
  const edit = await evalJs(`(window.__text && __text() || '').includes('编辑资料')`)
  const ok = login.ok && pathNow === '/me' && edit
  record('FE-16', '已登录点头像不进登录页', ok, `登录=${login.detail}；点头像后路径=${pathNow}（期望 /me）；编辑资料=${edit ? '有' : '无'}`)
}

// FE-17
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  await openMe()
  await waitFor(`window.__five && __five()`)
  const uid = await evalJs('window.__uid && __uid()')
  await evalJs('window.__clickAvatar && __clickAvatar()')
  await waitFor(`location.pathname === '/login'`)
  await inject()
  const failRaw = await evalJs(
    `fetch('/drama_walker/auth/oauth/mock', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', Authorization: localStorage.getItem('glstr:token') ? 'Bearer ' + localStorage.getItem('glstr:token') : '' }, body: JSON.stringify({ provider: 'meta', mock_id_token: 'bad-token', platform: 'web', channel: 'organic' }) }).then((r) => r.text())`,
  )
  let failJson = {}
  try {
    failJson = JSON.parse(failRaw || '{}')
  } catch {
    failJson = { raw: failRaw }
  }
  const failCode = failJson.error_code ?? failJson.code
  const stillLogin = (await evalJs('location.pathname')) === '/login'
  await evalJs(`window.__clickIncludes && __clickIncludes('返回')`)
  const back = await waitFor(`location.pathname === '/me'`)
  await waitFor(`window.__tag && __tag() === '游客'`)
  await inject()
  const tag = await evalJs('window.__tag && __tag()')
  const uid2 = await evalJs('window.__uid && __uid()')
  const ok = failCode !== 0 && failCode !== '0' && stillLogin && back && tag === '游客' && uid && uid2 === uid
  record(
    'FE-17',
    '登录失败与返回仍为游客',
    ok,
    `失败返回=${failRaw || '无'}；失败后仍在登录页=${stillLogin ? '是' : '否'}；返回后路径=${await evalJs('location.pathname')}；标签=${tag || '无'}；userID ${uid || '无'} → ${uid2 || '无'}`,
  )
}

// FE-18
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const login = await passwordLogin(`rd008fe${nonce}s`)
  const opened = login.ok && (await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`))
  await inject()
  const hasLogout = opened && (await evalJs(`!!__btn('退出登录')`))
  const ok = login.ok && opened && hasLogout
  record('FE-18', '已登录设置页有退登', ok, `登录=${login.detail}；退出登录=${hasLogout ? '有' : '无'}`)
}

// FE-19
{
  await open(`${base}/`, `document.body && document.body.innerText.length > 0`)
  await clearLocal()
  await evalJs(`localStorage.setItem('glstr:lang', 'zh'); true`)
  const opened = await openMe()
  await waitFor(`window.__five && __five()`)
  await evalJs('window.__clickAvatar && __clickAvatar()')
  const onLogin = await waitFor(`location.pathname === '/login'`)
  await inject()
  const fbClicked = onLogin && (await evalJs(`window.__click && __click('Facebook')`))
  await waitFor(`location.pathname === '/me'`)
  await waitFor(`window.__tag && __tag() === 'Meta'`)
  await inject()
  const nickMeta = await evalJs('window.__nick && __nick()')
  const avatarMeta = await evalJs('window.__avatar && __avatar()')
  const openedSet = await open(`${base}/settings`, `document.body && document.body.innerText.includes('设置')`)
  await waitFor(`!!__btn('退出登录')`)
  await inject()
  dialogAccept = true
  await evalJs(`window.__click && __click('退出登录')`)
  await waitFor(`location.pathname === '/me' || document.body.innerText.includes('未绑定任何账号')`)
  await openMe()
  await waitFor(`window.__tag && __tag() === '游客'`)
  await inject()
  const tagAfter = await evalJs('window.__tag && __tag()')
  const nickAfter = await evalJs('window.__nick && __nick()')
  const avatarAfter = await evalJs('window.__avatar && __avatar()')
  const textAfter = await evalJs('window.__text && __text()')
  const ok =
    opened &&
    onLogin &&
    fbClicked &&
    openedSet &&
    String(nickMeta).startsWith('meta用户') &&
    tagAfter === '游客' &&
    nickAfter !== nickMeta &&
    !String(nickAfter).startsWith('meta用户') &&
    avatarAfter !== avatarMeta &&
    textAfter.includes('未绑定任何账号')
  record(
    'FE-19',
    '三方登录后设置页退登回到游客',
    ok,
    `进入登录页=${onLogin ? '是' : '否'}；Facebook=${fbClicked ? '已点' : '失败'}；退登前昵称=${nickMeta || '无'}，头像=${avatarMeta || '无'}；确认后标签=${tagAfter || '无'}，昵称=${nickAfter || '无'}，头像=${avatarAfter || '无'}`,
  )
}

const names = {
  'FE-01': '个人中心五区块布局',
  'FE-02': '头部用户卡片与头像入口',
  'FE-03': '功能宫格跳转',
  'FE-04': '加载失败与重试',
  'FE-05': '资产展示与跳转付费墙',
  'FE-06': '修改昵称和头像成功',
  'FE-07': '昵称与头像校验',
  'FE-08': '设置项迁出个人中心',
  'FE-09': '设置页切换英文',
  'FE-10': '已登录通知开关与首次奖励',
  'FE-11': '游客设置页无通知开关和退登',
  'FE-12': '游客账号区与 Facebook 登录',
  'FE-13': '账密已绑定与设置页退出确认',
  'FE-14': '游客改资料后 TT 登录展示三方资料',
  'FE-15': '登录页三个选项',
  'FE-16': '已登录点头像不进登录页',
  'FE-17': '登录返回仍为游客',
  'FE-18': '已登录设置页有退登',
  'FE-19': '三方登录后设置页退登回到游客',
}
for (const [id, name] of Object.entries(names)) {
  if (!rows.some((r) => r.id === id)) record(id, name, false, '未执行')
}
rows.sort((a, b) => a.id.localeCompare(b.id))

const failed = rows.filter((r) => !r.ok).length
console.log('# 前端测试报告\n')
console.log('## 总结')
console.log(`用例总数: ${rows.length}`)
console.log(`通过: ${rows.length - failed}`)
console.log(`未通过: ${failed}`)
for (const r of rows) console.log(`- ${r.id} ${r.name} | ${r.ok ? '通过' : '未通过'}`)
console.log('\n## 用例')
for (const r of rows) console.log(`### ${r.id} ${r.name}\n结果: ${r.detail}\n是否通过: ${r.ok ? '通过' : '未通过'}\n`)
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
