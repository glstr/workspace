#!/usr/bin/env bash
# RD006 前端浏览器测试（tech-design §7.1）。
#
# 使用说明
#   bash doc/rd/drama_walker/RD006-device-auth/tests/fe.sh [前端地址]
#
# 前置：已用 futty_golang/scripts/start_all.sh start-ch 启动 drama_walker 前端 :5174 与 API :8883。
# 默认前端地址 http://127.0.0.1:5174，也可用环境变量 FE_URL。
# 用本机 Google Chrome 无头模式，经 DevTools 协议走真实页面：
#   FE-01 打开登录页
#   FE-02 填设备唯一标识、国家、操作系统、前端版本并点「注册设备」
#   FE-03 点「游客登录」，cookie 出现 dw_token，页面显示 userID
#   FE-04 点「绑定 Google」，页面仍显示原来的 userID
# 全部通过退出码 0，否则 1。
set -euo pipefail

FE_URL="${1:-${FE_URL:-http://127.0.0.1:5174}}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PORT="${CDP_PORT:-9333}"
PROFILE="$(mktemp -d)"

"$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
  --no-proxy-server --remote-debugging-port="$PORT" --user-data-dir="$PROFILE" about:blank \
  >/dev/null 2>&1 &
CHROME_PID=$!
trap 'kill "$CHROME_PID" 2>/dev/null || true; wait "$CHROME_PID" 2>/dev/null || true; rm -rf "$PROFILE" 2>/dev/null || true' EXIT

FE_URL="$FE_URL" CDP_PORT="$PORT" node --input-type=module <<'JS'
const base = process.env.FE_URL
const port = process.env.CDP_PORT
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
let seq = 0
const waiting = new Map()
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg)
    waiting.delete(msg.id)
  }
}
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++seq
    waiting.set(id, r)
    ws.send(JSON.stringify({ id, method, params }))
  })
const evalJs = async (expr) => {
  const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  return res.result?.result?.value
}
const waitFor = async (expr, ms = 8000) => {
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
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    set.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  window.__click = (text) => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === text)
    if (!b || b.disabled) return false
    b.click()
    return true
  }
  window.__uid = () => (document.body.innerText.match(/当前 userID：(\\S+)/) || [])[1] || ''
`

const rows = []
const record = (id, name, ok, detail) => rows.push({ id, name, ok, detail })

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Network.clearBrowserCookies')
await send('Page.navigate', { url: `${base}/account` })
const opened = await waitFor(`[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '注册设备')`)
record('FE-01', '打开登录页', opened, opened ? '看到「注册设备」' : '页面没有「注册设备」按钮')

let uid = ''
if (opened) {
  await evalJs(helpers)
  const fp = `rd006-fe-${Date.now()}`
  const filled =
    (await evalJs(`__fill('设备唯一标识', '${fp}')`)) &&
    (await evalJs(`__fill('国家', 'US')`)) &&
    (await evalJs(`__fill('操作系统', 'iOS')`)) &&
    (await evalJs(`__fill('前端版本', '1.2.0')`))
  await sleep(100)
  const submitted = filled && (await evalJs(`__click('注册设备')`))
  const registered =
    submitted &&
    (await waitFor(`!![...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '游客登录' && !b.disabled)`))
  record('FE-02', '注册设备', registered, registered ? `指纹 ${fp}，游客登录可点` : '注册后「游客登录」仍不可点')

  if (registered) {
    await evalJs(`__click('游客登录')`)
    await waitFor(`!!__uid()`)
    uid = await evalJs(`__uid()`)
    const cookies = (await send('Network.getAllCookies')).result?.cookies || []
    const hasCookie = cookies.some((c) => c.name === 'dw_token' && c.value)
    record('FE-03', '游客登录', !!uid && hasCookie, `userID=${uid || '无'}，cookie dw_token=${hasCookie ? '有' : '无'}`)

    if (uid) {
      await evalJs(`__click('绑定 Google')`)
      await sleep(1500)
      const err = await evalJs(`(document.querySelector('.error, [role=alert]') || {}).textContent || ''`)
      const after = await evalJs(`__uid()`)
      record('FE-04', '绑定 Google', after === uid && !err, `绑定后 userID=${after || '无'}${err ? `，错误：${err}` : ''}`)
    }
  }
}

for (const [id, name] of [['FE-02', '注册设备'], ['FE-03', '游客登录'], ['FE-04', '绑定 Google']]) {
  if (!rows.some((r) => r.id === id)) record(id, name, false, '前一步未通过，未执行')
}

const failed = rows.filter((r) => !r.ok).length
console.log('# 前端测试报告\n')
console.log('## 总结')
console.log(`用例总数: ${rows.length}`)
console.log(`通过: ${rows.length - failed}`)
console.log(`未通过: ${failed}`)
for (const r of rows) console.log(`- ${r.id} ${r.name} | ${r.ok ? '通过' : '未通过'}`)
console.log('\n## 用例')
for (const r of rows) console.log(`### ${r.id} ${r.name}\n结果: ${r.detail}\n是否通过: ${r.ok ? '通过' : '未通过'}\n`)
ws.close()
process.exit(failed ? 1 : 0)
JS
