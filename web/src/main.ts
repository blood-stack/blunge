import {load} from './wasm'
import {createRenderer} from './renderer'
import {createAudio} from './audio'
import {createInput} from './input'
import {createHud} from './hud'
import type {Actions,Stats} from './contracts'

const root = document.querySelector<HTMLElement>('#hud')!
function fail(error: unknown) {
  console.error(error)
  root.setAttribute('role','alert')
  root.textContent = 'Blunge could not start. Enable WebGL2 and reload. ' +
    (error instanceof Error ? error.message : String(error))
}

async function boot() {
  const query = new URLSearchParams(location.search)
  const bench = query.has('bench')
  const canvas = document.querySelector<HTMLCanvasElement>('#arena')!
  const bridge = await load(document.getElementById('wasm')!.textContent!.trim())
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const stats: Stats = {started:bench,paused:false,perf:false,fps:0,ms:0,width:0,height:0,calls:0,scale:1,lost:false}
  let rush = false
  bridge.init(rush,touch)
  const renderer = createRenderer(canvas,bridge)
  const audio = createAudio()
  let last = 0
  const actions: Actions = {
    play() {
      if (!stats.started || stats.paused) last = 0
      stats.started = true
      stats.paused = false
      audio.unlock()
    },
    pause() {
      if (!stats.started || stats.paused || bridge.hud[18]) return
      stats.paused = true
      input.clear()
      audio.stop()
      if (document.pointerLockElement) document.exitPointerLock()
    },
    restart() {
      input.clear()
      bridge.init(rush,touch)
      last = 0
      actions.play()
    },
    togglePerf() { stats.perf = !stats.perf },
    mode(next) {
      rush = next
      input.clear()
      bridge.init(rush,touch)
      last = 0
    }
  }
  const hud = createHud(root,actions,touch)
  const input = createInput(canvas,actions,()=>hud.gyro)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) actions.pause() })
  if (bench || query.has('inspect')) Object.assign(window,{blunge:{bridge,stats,actions}})
  let sample = 0
  const haptics = [0,6,16,28,20]
  function draw(now: number) {
    try {
      const ms = last ? Math.max(0,now-last) : 0
      last = now
      if (ms>0) stats.ms = stats.ms ? stats.ms*0.9+ms*0.1 : ms
      stats.fps = stats.ms ? Math.round(1000/stats.ms) : 0
      stats.lost = renderer.lost
      if (stats.started && !stats.paused && !stats.lost && !bridge.hud[18]) {
        input.write(bridge.input)
        if (bench) bridge.stress(sample++ % 1000)
        bridge.frame(ms/1000)
        const count = bridge.header[7]
        audio.update(bridge.hud,bridge.events,count,hud.muted || bench)
        if (touch && !bench && navigator.vibrate) {
          let pulse = 0
          for (let i=0;i<count;i++) pulse = Math.max(pulse,haptics[bridge.events[i*3]] || 0)
          if (pulse) navigator.vibrate(pulse)
        }
        if (bridge.hud[18]) {
          audio.stop()
          if (document.pointerLockElement) document.exitPointerLock()
        }
      }
      if (stats.lost) audio.stop()
      else renderer.draw(ms,hud.dpr,reduced.matches)
      stats.calls = renderer.calls
      stats.scale = renderer.scale
      stats.width = canvas.width
      stats.height = canvas.height
      const h = bridge.hud
      hud.update(h,h[7] ? renderer.project(h[8],h[9],h[10]) : null,stats)
      requestAnimationFrame(draw)
    } catch (error) { fail(error) }
  }
  requestAnimationFrame(draw)
}

boot().catch(fail)
