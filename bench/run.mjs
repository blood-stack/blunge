import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { pathToFileURL } from 'node:url'
import { gzipSync, brotliCompressSync, constants } from 'node:zlib'
import { chromium } from 'playwright'

const out = 'output/bench'
mkdirSync(out,{recursive:true})
const log = (...args) => console.log(process.env.CLI_PLAIN ? '' : '📊', ...args)
function percentiles(values) {
  const sorted = values.slice().sort((a,b)=>a-b)
  const at = q => +sorted[Math.ceil(sorted.length*q)-1].toFixed(3)
  return {n:values.length,p50:at(.5),p95:at(.95)}
}

const wasm = readFileSync('dist/blunge.wasm')
const sizes = JSON.parse(readFileSync('dist/sizes.json'))
sizes.gzip = gzipSync(wasm,{level:9}).length
sizes.brotli = brotliCompressSync(wasm,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length
const sha256 = createHash('sha256').update(readFileSync('dist/index.html')).digest('hex')
log('Bytes',sizes,sha256)
const native = JSON.parse(execFileSync('python3',['bench/native.py']))
const {instance:{exports:core}} = await WebAssembly.instantiate(wasm)
const base = BigInt(core.memory.grow(Math.ceil(core.stress_size()/65536))*65536)
const times = []
assert.equal(native.checks.length,1000)
for (let i=0;i<1000;i++) {
  core.stress_prepare(base,i)
  const start = process.hrtime.bigint()
  core.stress_step(base)
  const elapsed = process.hrtime.bigint()-start
  times.push(Number(elapsed)/1000)
  assert.equal(core.stress_digest(base),native.checks[i],'state mismatch at sample '+i)
}
const ticks = {native:percentiles(native.times),wasm:percentiles(times),last:native.checks.at(-1)}
log('Tick microseconds',ticks)
const url = pathToFileURL('dist/index.html').href
const browser = await chromium.launch({headless:false,args:['--ignore-gpu-blocklist','--enable-precise-memory-info']})
const results = {sha256,sizes,ticks,cpu:cpus()[0].model,node:process.version,v8:process.versions.v8,chromium:browser.version(),frames:{}}
try {
  for (const [name,width,height] of [['desktop',1280,720],['landscape',844,390],['portrait',390,844]]) {
    const touch = name !== 'desktop'
    const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true})
    const requests = []
    page.on('request',r=>requests.push(r.url()))
    page.on('pageerror',e=>console.error(e))
    const rate = touch ? 4 : 1
    log(name,'CPU slowdown',rate)
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setCPUThrottlingRate',{rate})
    const baseline = await page.evaluate(()=>new Promise(resolve=>{
      let first, count = 0
      function frame(now) {
        if (first === undefined) first = now
        else if (++count === 120) return resolve(120000/(now-first))
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    }))
    await page.addInitScript(()=>{
      if (location.search !== '?bench') return
      const intervals = new Float64Array(180)
      let last, initial, peak, first, count = 0, calls = 0
      function observe(now) {
        const game = window.blunge
        if (game?.stats.calls) {
          const {stats,bridge} = game
          if (stats.paused || stats.lost || bridge.hud[11]!==5) throw Error('Wave 5 interrupted')
          const heap = performance.memory.usedJSHeapSize
          if (last === undefined) {
            first = performance.now()
            peak = initial = heap
          } else intervals[count++] = now-last
          last = now
          peak = Math.max(peak,heap)
          calls = Math.max(calls,stats.calls)
          if (count===intervals.length) {
            window.measured = {first,peakDelta:peak-initial,calls,width:stats.width,height:stats.height,intervals:[...intervals]}
            return
          }
        }
        requestAnimationFrame(observe)
      }
      // Observe directly after the first game callback submits its draw calls.
      const raf = window.requestAnimationFrame
      window.requestAnimationFrame = function(callback) {
        if (!window.blunge) return raf(callback)
        window.requestAnimationFrame = raf
        return raf(now=>{ callback(now); observe(now) })
      }
    })
    await page.goto(url+'?bench')
    await page.waitForFunction(()=>window.measured,undefined,{polling:250})
    const {intervals,...data} = await page.evaluate(()=>window.measured)
    const gl = await page.evaluate(()=>{
      const context = document.querySelector('#arena').getContext('webgl2')
      const ext = context.getExtension('WEBGL_debug_renderer_info')
      return context.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : context.RENDERER)
    })
    assert.ok(data.calls>0 && data.calls<=8)
    const fps = 1000*intervals.length/intervals.reduce((a,b)=>a+b)
    results.frames[name] = {gl,rate,baseline,...data,...percentiles(intervals),fps}
    log(name,results.frames[name])
    if (!touch) await page.screenshot({path:out+'/wave5.png'})
    await page.goto(url)
    await page.locator('#hud button').first().waitFor({state:'attached'})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await page.screenshot({path:out+'/'+name+'.png'})
    assert.deepEqual(requests,[url+'?bench',url])
    await page.close()
  }
  writeFileSync(out+'/results.json',JSON.stringify(results,null,2)+'\n')
  log('Verified 1000 digests and offline loads. Saved',out)
} finally { await browser.close() }
