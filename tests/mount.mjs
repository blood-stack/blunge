import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { once } from 'node:events'

const staged = 'output/site/'
const dir = staged + 'plans/prototype'
const config = JSON.parse(readFileSync(staged + 'vercel.json'))
const redirect = config.redirects.find(r => r.source === '/blunge')
assert.equal(redirect.destination,'/blunge/')
assert.equal(redirect.permanent,false)
execFileSync(process.execPath,[staged+'plans/prototype-checks/inventory.test.mjs'],{stdio:'inherit'})
const server = createServer((req,res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (path === redirect.source) return res.writeHead(307,{location:redirect.destination}).end()
  const file = dir + path + (path.endsWith('/')?'index.html':'')
  const type = {html:'text/html',css:'text/css',js:'text/javascript',wasm:'application/wasm',png:'image/png'}
  try {
    const bytes = readFileSync(file)
    res.writeHead(200,{'Content-Type':type[file.split('.').at(-1)] || 'application/octet-stream'}).end(bytes)
  } catch { res.writeHead(404).end() }
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url = 'http://127.0.0.1:' + server.address().port
try {
  const first = await fetch(url+'/blunge',{redirect:'manual'})
  assert.equal(first.status,307)
  assert.equal(first.headers.get('location'),'/blunge/')
  const res = await fetch(url+'/blunge/')
  assert.equal(res.status,200)
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync('dist/index.html'))
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  try {
    const page = await browser.newPage()
    await page.goto(url+'/#blunge')
    await page.locator('#blunge .play').click()
    const frame = page.frameLocator('#blunge iframe')
    await frame.locator('#arena').waitFor()
    await frame.locator('#hud button').first().waitFor({state:'attached'})
    await page.locator('#blunge .controls button').click()
    assert.ok(await page.locator('#blunge iframe').isHidden())
    console.log('PASS staged redirect, offline bytes, catalog, embedded game and close')
  } finally { await browser.close() }
} finally { server.close() }
