import { build } from 'esbuild'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const bundle = await build({stdin:{resolveDir:'web/src',contents:`
  export { load } from './wasm'
  export { createRenderer } from './renderer'
  export { createAudio } from './audio'
`},bundle:true,format:'iife',globalName:'game',write:false})
const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage({viewport:{width:390,height:844}})
  await page.setContent(readFileSync('web/index.html','utf8'))
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  await page.evaluate(async code=>{
    const b = window.b = await game.load(code)
    b.init(false,false)
    const old = b.hud
    b.memory.grow(1)
    b.refresh()
    if(old.length || b.hud[11]!==1) throw Error('stale memory')
    for(const i of [2,7,11,15,19,23]){
      const value = b.header[i]
      b.header[i]=0xffffffff
      let rejected=false
      try { b.refresh() } catch { rejected=true }
      if(!rejected) throw Error('unchecked header '+i)
      b.header[i]=value
    }
    window.r = game.createRenderer(arena,b)
    window.gl = arena.getContext('webgl2')
    window.ext = gl.getExtension('WEBGL_lose_context')
    window.voices=0
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){
      window.voices++
      window.audioContext=this.context
      start.apply(this,args)
    }
    window.a = game.createAudio()
    if(window.voices) throw Error('audio started before gesture')
    arena.onclick=()=>a.unlock()
  },readFileSync('dist/blunge.wasm').toString('base64'))
  await page.click('#arena')
  const pixels = await page.evaluate(()=>{
    r.draw(16,1,false)
    const p = r.project(0,1.6,0)
    if(!p || Math.abs(p[0]-195)>1 || Math.abs(p[1]-422)>1) throw Error('camera')
    const data = new Uint8Array(arena.width*arena.height*4)
    gl.readPixels(0,0,arena.width,arena.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
    let red=0, amber=0
    for(let i=0;i<data.length;i+=4){
      if(data[i]>180 && data[i+1]<70) red++
      if(data[i]>180 && data[i+1]>90 && data[i+2]<85) amber++
    }
    a.update(b.hud,new Float32Array([3,1,1,4,1,1]),2,false)
    if(window.voices<5 || window.audioContext.state!=='running') throw Error('silent synth')
    a.stop()
    ext.loseContext()
    return {red,amber}
  })
  assert.ok(pixels.red>100 && pixels.amber>40,JSON.stringify(pixels))
  await page.waitForFunction(()=>r.lost)
  await page.evaluate(()=>ext.restoreContext())
  await page.waitForFunction(()=>!r.lost)
  const result = await page.evaluate(()=>{
    b.stress(3)
    b.frame(1/60)
    for(let i=0;i<30;i++) r.draw(25,1,true)
    return [b.hud[11],r.scale,r.calls,gl.getError()]
  })
  assert.deepEqual(result,[5,0.85,4,0])
  console.log('PASS Chromium WASM, growth, header, portrait, audio, restoration, scaling',pixels,result)
} finally {
  await browser.close()
}
