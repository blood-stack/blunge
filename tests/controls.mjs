import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright'

const js = await build({bundle:true, write:false, stdin:{resolveDir:process.cwd(), contents:`
  import {createInput} from './web/src/input'
  import {createHud} from './web/src/hud'
  const stats = {started:false,paused:false,perf:false}
  const frame = new Float32Array(11), state = new Float32Array(32)
  const actions = {
    play(){ stats.started = true; stats.paused = false },
    restart(){ window.restarts++; state[18] = 0 },
    mode(rush){state[17] = +rush},
    pause(){stats.paused = true},
    togglePerf(){stats.perf = !stats.perf}
  }
  const ui = createHud(document.querySelector('#hud'),actions,navigator.maxTouchPoints > 0)
  const controls = createInput(document.querySelector('canvas'),actions,()=>ui.gyro)
  Object.assign(window,{stats,state,restarts:0,read(){ controls.write(frame);return [...frame] },
    show(){ui.update(state,[innerWidth/2,innerHeight/2],stats)}})
  window.show()
`}})
const html = `<meta name="viewport" content="width=device-width,initial-scale=1"><style>${readFileSync('web/src/styles.css')}</style><canvas id="arena"></canvas><div id="hud"></div><script>${js.outputFiles[0].text}</script>`
const browser = await chromium.launch()
try {
  for (const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch})
    await page.route('https://game.test/', route=>route.fulfill({contentType:'text/html',body:html}))
    await page.goto('https://game.test/')
    const control = name=>page.locator('[data-action="'+name+'"]')
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body).userSelect),'none')
    assert.deepEqual(await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height])
    if (hasTouch) {
      for (const name of ['jump','slide','parry','lunge','restart','target']) {
        assert.ok(await control(name).evaluate(el=>{
          const r = el.getBoundingClientRect()
          return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
            el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }),name)
      }
      await control('lunge').tap()
    } else {
      await page.mouse.click(160,200)
      await page.waitForFunction(()=>!!document.pointerLockElement)
    }
    assert.ok(await page.evaluate(()=>stats.started))
    assert.deepEqual(await page.evaluate(()=>read().slice(4,6)),[0,1])
    assert.equal(await page.evaluate(()=>read()[5]),0)
    if (hasTouch) {
      await control('target').tap()
      assert.equal(await page.evaluate(()=>read()[5]),1)
      await control('parry').tap()
      assert.equal(await page.evaluate(()=>read()[6]),1)
      const session = await page.context().newCDPSession(page)
      const send = (type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      const left = {x:75,y:Math.floor(height*.45),id:1}
      const right = {x:Math.floor(width*.68),y:left.y,id:2}
      await send('touchStart',[left,right])
      await send('touchMove',[{...left,y:left.y-52},{...right,x:right.x+30}])
      const moving = await page.evaluate(()=>read())
      assert.equal(moving[1],1)
      assert.ok(moving[2]>0)
      await send('touchEnd',[])
      assert.equal(await page.evaluate(()=>read()[1]),0)
      await control('restart').tap()
    } else {
      await page.keyboard.press('Space')
      assert.equal(await page.evaluate(()=>read()[8]),1)
      await page.keyboard.press('r')
      await page.evaluate(()=>document.exitPointerLock())
      await page.waitForFunction(()=>stats.paused)
    }
    assert.equal(await page.evaluate(()=>restarts),1)
    await control('mute').click()
    if (!hasTouch) await control('setting').click()
    await control('rush').click()
    assert.equal(await page.evaluate(()=>state[17]),1)
    await control('waves').click()
    assert.equal(await page.evaluate(()=>state[17]),0)
    await page.evaluate(()=>{
      state[18]=1;state[16]=52.5;show()
      state[17]=1;state[13]=750;show()
    })
    await page.reload()
    assert.equal(await control('mute').textContent(),'Muted')
    if (!hasTouch) assert.equal(await control('setting').textContent(),'1.25×')
    assert.match(await page.locator('#hud').innerText(),/52\.5/)
    await page.evaluate(()=>{state[17]=1;show()})
    assert.match(await page.locator('#hud').innerText(),/750/)
    await page.close()
    console.log('PASS controls',width,height)
  }
} finally { await browser.close() }
