#!/usr/bin/env bash
# RD007 前端浏览器测试（tech-design §7.1）。
#
# 使用说明
#   bash doc/rd/drama_walker/RD007-google-login/tests/fe.sh [前端地址]
#
# 前置：已按 tech-design §7.3 启动 drama_walker API :8883 与前端 :5174，前后端 Client ID 相同：
#   bash futty_golang/scripts/start_all.sh stop-ch
#   DRAMA_WALKER_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com \
#   DRAMA_WALKER_GOOGLE_JWKS_URL=http://127.0.0.1:18884/certs \
#   VITE_GOOGLE_CLIENT_ID=rd007-local.apps.googleusercontent.com \
#   bash futty_golang/scripts/start_all.sh start-ch --rebuild
#
# 参数与环境变量：
#   前端地址          第一个参数或 FE_URL，缺省 http://127.0.0.1:5174（带 Client ID 的前端）
#   GOOGLE_CLIENT_ID  与前后端配置相同的 Client ID，缺省 rd007-local.apps.googleusercontent.com
#   JWKS_PORT         本脚本起的模拟 Google 公钥服务端口，须与后端 JWKS 地址一致，缺省 18884
#   NOCONF_PORT       本脚本另起的不带 VITE_GOOGLE_CLIENT_ID 的 Vite 端口，缺省 5176
#   CHROME / CDP_PORT 本机 Chrome 路径与 DevTools 端口，缺省系统 Google Chrome、9334
#
# 脚本做的事：
#   - 用 Node 生成 RSA 密钥，在 127.0.0.1:<JWKS_PORT>/certs 提供模拟 JWKS，并签发 RS256 JWT；
#   - 无头 Chrome 经 DevTools 协议拦截 https://accounts.google.com/gsi/client，返回替身脚本：
#     实现 initialize / renderButton，按钮「使用 Google 账号登录」点击后把预置的 JWT 交给页面 callback。
#     页面自己的加载、初始化、回调、调后端、显示 userID 都是真实代码。
#   FE-01 未配置 Client ID 的前端（:<NOCONF_PORT>）显示「未配置 Google 登录，暂不可用」，不请求 GIS 脚本
#   FE-02 已配置的前端加载替身脚本，initialize 的 client_id 等于配置值，有 Google 按钮，无「绑定 Google」
#   FE-03 注册设备 → 游客登录 → 点 Google 按钮（合法 JWT）：userID 不变，dw_token 更新，/me 为 google
#   FE-04 新设备游客登录 → 点 Google 按钮（过期 JWT）：显示后端原因「Google 令牌校验失败…」，userID 不变
#   FE-05 点「Google（mock）」跳到 /me
#
# 标准输出是测试报告（总结在前，明细在后）。全部通过退出码 0，否则 1。
# 退出时停掉本脚本起的 Chrome、Vite 与模拟 JWKS。
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../../.." && pwd)"
FE_DIR="$REPO_ROOT/futty_golang/front_end/drama_walker"

FE_URL="${1:-${FE_URL:-http://127.0.0.1:5174}}"
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-rd007-local.apps.googleusercontent.com}"
JWKS_PORT="${JWKS_PORT:-18884}"
NOCONF_PORT="${NOCONF_PORT:-5176}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
CDP_PORT="${CDP_PORT:-9334}"

port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
http_code() { curl --noproxy '*' -s -o /dev/null -w '%{http_code}' "$1" 2>/dev/null || true; }

for p in "$JWKS_PORT" "$NOCONF_PORT" "$CDP_PORT"; do
  if port_busy "$p"; then
    echo "端口 $p 已被占用，无法开始测试：$(lsof -nP -iTCP:"$p" -sTCP:LISTEN | tail -n +2)"
    exit 1
  fi
done
if [ "$(http_code "$FE_URL/account")" != "200" ]; then
  echo "前端 $FE_URL 不可访问，先按使用说明启动 start-ch"
  exit 1
fi
if [ ! -x "$FE_DIR/node_modules/.bin/vite" ]; then
  echo "缺少 $FE_DIR/node_modules/.bin/vite，先在前端目录 npm install"
  exit 1
fi

WORK="$(mktemp -d)"
CHROME_PID=""
VITE_PID=""
cleanup() {
  for pid in $VITE_PID $CHROME_PID; do
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  done
  rm -rf "$WORK" 2>/dev/null || true
}
trap cleanup EXIT

(cd "$FE_DIR" && exec env -u VITE_GOOGLE_CLIENT_ID ./node_modules/.bin/vite \
  --host 127.0.0.1 --port "$NOCONF_PORT" --strictPort >"$WORK/vite-noconf.log" 2>&1) &
VITE_PID=$!

"$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
  --no-proxy-server --remote-debugging-port="$CDP_PORT" --user-data-dir="$WORK/profile" about:blank \
  >"$WORK/chrome.log" 2>&1 &
CHROME_PID=$!

NOCONF_URL="http://127.0.0.1:$NOCONF_PORT"
for _ in $(seq 1 60); do
  [ "$(http_code "$NOCONF_URL/account")" = "200" ] && break
  sleep 0.5
done
if [ "$(http_code "$NOCONF_URL/account")" != "200" ]; then
  echo "未配置 Client ID 的 Vite（$NOCONF_URL）没有就绪，日志："
  cat "$WORK/vite-noconf.log"
  exit 1
fi

rc=0
FE_URL="$FE_URL" NOCONF_URL="$NOCONF_URL" GOOGLE_CLIENT_ID="$GOOGLE_CLIENT_ID" JWKS_PORT="$JWKS_PORT" \
  CDP_PORT="$CDP_PORT" node --input-type=module <<'JS' || rc=$?
import crypto from 'node:crypto'
import http from 'node:http'

const base = process.env.FE_URL.replace(/\/$/, '')
const noconf = process.env.NOCONF_URL
const clientId = process.env.GOOGLE_CLIENT_ID
const port = process.env.CDP_PORT
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- 模拟 Google JWKS 与 JWT 签发 ----------
const nonce = crypto.randomBytes(4).toString('hex')
const kid = `rd007-fe-${nonce}`
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
const jwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' }
const jwksBody = JSON.stringify({ keys: [jwk] })
const jwks = http.createServer((req, res) => {
  if (req.url.split('?')[0] !== '/certs') {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' }).end(jwksBody)
})
await new Promise((r, j) => jwks.once('error', j).listen(Number(process.env.JWKS_PORT), '127.0.0.1', r))

const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url')
const makeJwt = (sub, expOffset = 600) => {
  const now = Math.floor(Date.now() / 1000)
  const input = `${b64({ alg: 'RS256', typ: 'JWT', kid })}.${b64({
    iss: 'https://accounts.google.com',
    aud: clientId,
    sub,
    iat: now - 5,
    exp: now + expOffset,
  })}`
  return `${input}.${crypto.sign('sha256', Buffer.from(input), privateKey).toString('base64url')}`
}

// ---------- 替身 Google Identity Services ----------
const stub = `(() => {
  const gis = (window.__gis = { init: null, rendered: 0, callback: null })
  window.google = { accounts: { id: {
    initialize(cfg) { gis.init = { client_id: cfg.client_id }; gis.callback = cfg.callback },
    renderButton(el) {
      gis.rendered++
      el.innerHTML = ''
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = '使用 Google 账号登录'
      b.onclick = () => { if (gis.callback && window.__gisNextToken) gis.callback({ credential: window.__gisNextToken, select_by: 'btn' }) }
      el.appendChild(b)
    },
    prompt() {}, cancel() {}, disableAutoSelect() {},
  } } }
})()`

// ---------- DevTools 协议 ----------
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
  jwks.close()
  process.exit(1)
}

const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r, j) => {
  ws.onopen = r
  ws.onerror = j
})
let seq = 0
const waiting = new Map()
const gisRequests = []
const pageErrors = []
const authResponses = []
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
  if (msg.method === 'Fetch.requestPaused') {
    gisRequests.push(p.request.url)
    send('Fetch.fulfillRequest', {
      requestId: p.requestId,
      responseCode: 200,
      responseHeaders: [
        { name: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        { name: 'Access-Control-Allow-Origin', value: '*' },
      ],
      body: Buffer.from(stub).toString('base64'),
    })
  } else if (msg.method === 'Network.requestWillBeSent' && p.request.url.includes('accounts.google.com/gsi/client')) {
    gisRequests.push(p.request.url)
  } else if (msg.method === 'Network.responseReceived' && p.response.url.includes('/drama_walker/auth/oauth/google')) {
    authResponses.push(`HTTP ${p.response.status} ${p.response.url}`)
  } else if (msg.method === 'Runtime.exceptionThrown') {
    pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '未知异常')
  } else if (msg.method === 'Runtime.consoleAPICalled' && p.type === 'error') {
    pageErrors.push((p.args || []).map((a) => a.value ?? a.description ?? '').join(' '))
  }
}
const evalJs = async (expr) => {
  const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (res.result?.exceptionDetails) pageErrors.push(`evaluate 失败: ${res.result.exceptionDetails.exception?.description || expr}`)
  return res.result?.result?.value
}
const waitFor = async (expr, ms = 10000) => {
  for (let t = 0; t < ms; t += 200) {
    if (await evalJs(expr)) return true
    await sleep(200)
  }
  return false
}
const cookie = async () => {
  const cookies = (await send('Network.getAllCookies')).result?.cookies || []
  return cookies.find((c) => c.name === 'dw_token')?.value || ''
}
const waitCookieChange = async (before, ms = 10000) => {
  for (let t = 0; t < ms; t += 200) {
    const now = await cookie()
    if (now && now !== before) return now
    await sleep(200)
  }
  return await cookie()
}
const helpers = `
  window.__fill = (label, value) => {
    const l = [...document.querySelectorAll('label')].find((x) => x.textContent.trim().startsWith(label))
    const input = l && l.querySelector('input')
    if (!input) return false
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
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
  window.__uid = () => (document.body.innerText.match(/当前 userID：(\\S+)/) || [])[1] || ''
  window.__err = () => (document.querySelector('.state.error') || {}).textContent || ''
  window.__idle = () => !!__btn('注册设备') && !__btn('注册设备').disabled
`
const open = async (url, readyText) => {
  await send('Page.navigate', { url })
  const ok = await waitFor(`document.body && document.body.innerText.includes(${JSON.stringify(readyText)})`)
  if (ok) await evalJs(helpers)
  return ok
}
// 注册设备并游客登录，返回 { uid, token, detail }
const guestLogin = async (fp) => {
  const filled =
    (await evalJs(`__fill('设备唯一标识', '${fp}')`)) &&
    (await evalJs(`__fill('国家', 'US')`)) &&
    (await evalJs(`__fill('操作系统', 'iOS')`)) &&
    (await evalJs(`__fill('前端版本', '1.2.0')`))
  await sleep(100)
  if (!filled) return { uid: '', token: '', detail: '找不到设备信息输入框' }
  if (!(await evalJs(`__click('注册设备')`))) return { uid: '', token: '', detail: '「注册设备」不可点' }
  const ready = await waitFor(`!!__btn('游客登录') && !__btn('游客登录').disabled`)
  if (!ready) return { uid: '', token: '', detail: `注册后「游客登录」仍不可点；错误提示：${(await evalJs('__err()')) || '无'}` }
  const before = await cookie()
  await evalJs(`__click('游客登录')`)
  await waitFor(`!!__uid() && __idle()`)
  const token = await waitCookieChange(before)
  const uid = await evalJs('__uid()')
  return { uid, token, detail: `指纹 ${fp}，游客 userID=${uid || '无'}，dw_token=${token ? '有' : '无'}` }
}

const rows = []
const record = (id, name, ok, detail) => rows.push({ id, name, ok, detail })

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Fetch.enable', { patterns: [{ urlPattern: '*accounts.google.com/gsi/client*', requestStage: 'Request' }] })
await send('Network.clearBrowserCookies')

// FE-01 未配置 Client ID
{
  gisRequests.length = 0
  const opened = await open(`${noconf}/account`, '未配置 Google 登录，暂不可用')
  await sleep(1000)
  const hasButton = opened && (await evalJs(`!!__btn('使用 Google 账号登录')`))
  const hasGoogle = opened && (await evalJs(`typeof window.google !== 'undefined'`))
  const ok = opened && gisRequests.length === 0 && !hasButton && !hasGoogle
  record(
    'FE-01',
    '未配置 Client ID 时不可用',
    ok,
    `地址 ${noconf}/account；提示「未配置 Google 登录，暂不可用」=${opened ? '有' : '无'}；` +
      `GIS 脚本请求=${gisRequests.length ? gisRequests.join(',') : '无'}；Google 按钮=${hasButton ? '有' : '无'}；window.google=${hasGoogle ? '有' : '无'}`,
  )
}

// FE-02 已配置 Client ID
let fe02 = false
{
  gisRequests.length = 0
  const opened = await open(`${base}/account`, '注册设备')
  const hasButton = opened && (await waitFor(`!!__btn('使用 Google 账号登录')`))
  const init = opened ? await evalJs(`JSON.stringify((window.__gis || {}).init)`) : ''
  const initClient = init ? JSON.parse(init)?.client_id : undefined
  const oldButton = opened && (await evalJs(`!!__btn('绑定 Google')`))
  fe02 = opened && gisRequests.length > 0 && hasButton && initClient === clientId && !oldButton
  record(
    'FE-02',
    '已配置 Client ID 时显示 Google 按钮',
    fe02,
    `地址 ${base}/account；GIS 脚本请求=${gisRequests.length ? '已拦截并返回替身' : '无'}；initialize.client_id=${initClient ?? '未调用'}` +
      `（期望 ${clientId}）；「使用 Google 账号登录」=${hasButton ? '有' : '无'}；「绑定 Google」旧按钮=${oldButton ? '有' : '无'}`,
  )
}

// FE-03 合法 JWT 绑定，userID 不变
let pageReady = fe02
if (pageReady) {
  const g = await guestLogin(`rd007-fe-${nonce}-03`)
  if (!g.uid || !g.token) {
    record('FE-03', 'Google 按钮绑定成功', false, `前置失败：${g.detail}`)
  } else {
    authResponses.length = 0
    await evalJs(`window.__gisNextToken = ${JSON.stringify(makeJwt(`rd007-fe-sub-${nonce}`))}; true`)
    await evalJs(`__click('使用 Google 账号登录')`)
    const after = await waitCookieChange(g.token)
    await waitFor(`__idle()`)
    const uid = await evalJs('__uid()')
    const err = await evalJs('__err()')
    const me = await evalJs(
      `fetch('/drama_walker/me', { credentials: 'include' }).then((r) => r.json()).then((j) => JSON.stringify({ user_id: String((j.data || j).user_id ?? ''), account_type: (j.data || j).account_type }))`,
    )
    const meInfo = me ? JSON.parse(me) : {}
    const ok = uid === g.uid && after !== g.token && !!after && !err && meInfo.user_id === g.uid && meInfo.account_type === 'google'
    record(
      'FE-03',
      'Google 按钮绑定成功',
      ok,
      `${g.detail}；点 Google 按钮后 userID=${uid || '无'}，dw_token ${after && after !== g.token ? '已更新' : '未更新'}，` +
        `错误提示=${err || '无'}，/me=${me || '无'}，绑定接口=${authResponses.join(',') || '未请求'}`,
    )
  }
}

// FE-04 过期 JWT，显示后端原因，userID 不变
if (pageReady) {
  const opened = await open(`${base}/account`, '注册设备')
  await waitFor(`!!__btn('使用 Google 账号登录')`)
  const g = opened ? await guestLogin(`rd007-fe-${nonce}-04`) : { uid: '', token: '', detail: '账号页没有打开' }
  if (!g.uid || !g.token) {
    record('FE-04', '过期令牌显示后端原因', false, `前置失败：${g.detail}`)
  } else {
    authResponses.length = 0
    await evalJs(`window.__gisNextToken = ${JSON.stringify(makeJwt(`rd007-fe-exp-${nonce}`, -3600))}; true`)
    await evalJs(`__click('使用 Google 账号登录')`)
    await waitFor(`!!__err()`)
    await waitFor(`__idle()`)
    const err = await evalJs('__err()')
    const uid = await evalJs('__uid()')
    const after = await cookie()
    const ok = err.includes('Google 令牌校验失败') && uid === g.uid && after === g.token
    record(
      'FE-04',
      '过期令牌显示后端原因',
      ok,
      `${g.detail}；点 Google 按钮（过期 JWT）后错误提示=${err || '无'}（期望包含「Google 令牌校验失败」），` +
        `userID=${uid || '无'}，dw_token ${after === g.token ? '未变' : '已变'}，绑定接口=${authResponses.join(',') || '未请求'}`,
    )
  }
}

// FE-05 三方 mock 回归
{
  const opened = await open(`${base}/account`, 'Google（mock）')
  const clicked = opened && (await waitFor(`__click('Google（mock）')`))
  const moved = clicked && (await waitFor(`location.pathname === '/me'`))
  const path = await evalJs('location.pathname')
  record('FE-05', '三方 mock 仍可用（回归）', moved, `点「Google（mock）」=${clicked ? '已点' : '按钮不可点'}；当前路径=${path}（期望 /me）；错误提示=${(await evalJs("(document.querySelector('.state.error') || {}).textContent || ''")) || '无'}`)
}

for (const [id, name] of [['FE-03', 'Google 按钮绑定成功'], ['FE-04', '过期令牌显示后端原因']]) {
  if (!rows.some((r) => r.id === id)) record(id, name, false, 'FE-02 未通过，未执行')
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
jwks.close()
process.exit(failed ? 1 : 0)
JS
if [ "$rc" -ne 0 ] && [ -s "$WORK/vite-noconf.log" ] && grep -qi error "$WORK/vite-noconf.log"; then
  echo "## 未配置 Client ID 的 Vite 日志"
  cat "$WORK/vite-noconf.log"
fi
exit "$rc"
