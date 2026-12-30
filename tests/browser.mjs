import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try {
  for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]) {
    const page = await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
    page.setDefaultTimeout(10000)
    await page.addInitScript(()=>{
      window.pulses=[]
      Object.defineProperty(navigator,'vibrate',{value:ms=>window.pulses.push(ms)})
    })
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url().startsWith('http')) errors.push(r.url())})
    await page.goto(pathToFileURL(resolve('dist/index.html'))+'?inspect')
    await page.waitForFunction(()=>window.blunge?.stats.calls>0,null,{timeout:8000})
    const probe = () => page.evaluate(()=> {
      const {bridge:b,stats:s} = window.blunge
      return {hud:[...b.hud],stats:{...s},overflow:document.documentElement.scrollWidth>innerWidth ||
        document.documentElement.scrollHeight>innerHeight,selection:getComputedStyle(document.body).userSelect}
    })
    const initial = await probe()
    assert.ok(!initial.overflow && initial.stats.calls<=8)
    assert.equal(initial.selection,'none')
    assert.ok(initial.hud[7]>0)
    if(touch) await page.locator('[data-action=lunge]').tap()
    else await page.mouse.click(width/2,height/2)
    await page.waitForFunction(()=>window.blunge.bridge.hud[27]>0,null,{timeout:8000})
    if(touch) {
      assert.ok(await page.evaluate(()=>window.pulses.includes(28)))
      await page.setViewportSize({width:height,height:width})
      await page.waitForFunction(()=>Math.abs(arena.width/arena.height-innerWidth/innerHeight)<0.01)
      assert.ok(!(await probe()).overflow)
      await page.locator('[data-action=restart]').tap()
    }
    else await page.keyboard.press('r')
    assert.equal((await probe()).hud[27],0)
    if(!touch) {
      await page.keyboard.press('F3')
      assert.ok((await probe()).stats.perf)
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>window.blunge.stats.paused)
      await page.evaluate(()=>{
        window.lose=arena.getContext('webgl2').getExtension('WEBGL_lose_context')
        window.lose.loseContext()
      })
      await page.waitForFunction(()=>window.blunge.stats.lost)
      await page.evaluate(()=>window.lose.restoreContext())
      await page.waitForFunction(()=>!window.blunge.stats.lost && window.blunge.stats.calls>0)
      await page.evaluate(()=>{
        const {bridge,actions}=window.blunge
        actions.mode(true)
        actions.play()
        for(let i=0;i<1200 && !bridge.hud[18];i++) bridge.frame(.05)
      })
      await page.waitForFunction(()=>window.blunge.bridge.hud[18]===1)
      assert.equal((await probe()).hud[16],0)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline controls and retry',width,height,initial.stats.calls,'draws')
    await page.close()
  }
} finally {await browser.close()}
