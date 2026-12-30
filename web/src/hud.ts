import type { Actions, Stats } from './contracts'

function load(key: string) {
  try {
    const raw = localStorage.getItem('blunge.' + key)
    if (raw && /^\d+(\.\d+)?$/.test(raw) && Number.isFinite(+raw)) return +raw
  } catch { /* Some offline browsers block storage. */ }
  return undefined
}

function save(key: string, value: number) {
  try { localStorage.setItem('blunge.' + key, String(value)) }
  catch { /* Keep session values when storage is unavailable. */ }
}

function label(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

export function createHud(root: HTMLElement, actions: Actions, touch: boolean) {
  let muted = load('muted') === 1
  let gyro = false
  const saved = load('dpr')
  let dpr = !touch && saved && saved >= 1 && saved <= 2 ? saved : Math.round(Math.min(devicePixelRatio,1.75)*100)/100
  let bestTime = load('time') || Infinity
  let bestScore = load('score')
  if (!Number.isSafeInteger(bestScore)) bestScore = undefined
  root.classList.toggle('touch',touch)
  root.innerHTML = `
    <div id="speed"></div>
    <header><strong><i></i>BLUNGE</strong><div id="wave"></div><div id="alive"></div></header>
    <section><b id="time"></b><div id="best"></div></section>
    <nav>
      <button data-action="mute"></button>
      <button data-action="setting"></button>
      <button data-action="perf">FPS</button>
      <button data-action="restart" aria-label="Restart">↻</button>
      <button data-action="pause" aria-label="Pause">Ⅱ</button>
    </nav>
    <pre hidden></pre>
    <div id="aim"></div>
    <button data-action="target" aria-label="Lunge at target"><span></span></button>
    <aside><b id="score"></b><div id="combo"></div><div class="meter"><div id="chain"></div></div></aside>
    <footer><b id="velocity"></b> M/S<div class="meter"><div id="charge"></div></div><div id="status"></div></footer>
    <article>
      <div id="result"></div>
      <div id="modes"><button data-action="waves">Five waves</button><button data-action="rush">Endless Rush</button></div>
      <button data-action="play"></button>
      <div id="hint">${touch ? 'Tap Lunge or hold to charge' : 'Click to lunge · Hold to charge'}</div>
      <div id="guide">${touch ? 'Drag left to move · Right to aim' : 'WASD Move　 Space Jump　 Shift Slide　 E Parry'}</div>
    </article>
    ${touch ? '<button data-action="slide">Slide</button><button data-action="jump">Jump</button><button data-action="parry">Parry</button><button data-action="lunge">Lunge</button>' : ''}
  `
  const get = (selector:string) => root.querySelector<HTMLElement>(selector)!
  const button = (action:string) => get('[data-action="'+action+'"]')
  const mute = button('mute'), setting = button('setting'), play = button('play')
  const pause = button('pause'), modes = get('#modes'), menu = get('article')
  const waves = button('waves'), rush = button('rush'), result = get('#result')
  const target = button('target'), distance = get('span'), perf = get('pre')
  const wave = get('#wave'), alive = get('#alive'), score = get('#score'), combo = get('#combo')
  const time = get('#time'), best = get('#best'), velocity = get('#velocity'), status = get('#status')
  const charge = get('#charge'), chain = get('#chain'), speed = get('#speed')
  function settings() {
    mute.textContent = muted ? 'Muted' : 'Sound'
    mute.setAttribute('aria-pressed',String(!muted))
    setting.textContent = touch ? (gyro ? 'Gyro ✓' : 'Gyro') : dpr + '×'
    setting.title = touch ? 'Gyro fine aim' : 'Render pixel ratio'
  }
  settings()
  mute.onclick = () => { muted = !muted; save('muted',+muted); settings() }
  setting.onclick = async () => {
    if (touch) {
      const sensor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent &
        {requestPermission?: () => Promise<string>}
      try {
        gyro = !gyro && !!sensor && (!sensor.requestPermission || await sensor.requestPermission() === 'granted')
      } catch { gyro = false }
      if (!gyro && !sensor) setting.textContent = 'No gyro'
      else settings()
    } else {
      dpr = [1,1.25,1.5,1.75,2].find(v=>v>dpr) ?? 1
      save('dpr',dpr)
      settings()
    }
  }
  button('restart').onclick = () => actions.restart()
  button('perf').onclick = () => actions.togglePerf()
  waves.onclick = () => actions.mode(false)
  rush.onclick = () => actions.mode(true)
  pause.onclick = () => actions.pause()
  let finished = false
  play.onclick = () => {
    if (finished) actions.restart()
    else actions.play()
    if (!touch) document.querySelector('canvas')?.requestPointerLock?.()?.catch(()=>{})
  }

  return {
    get dpr(){return dpr},
    get muted(){return muted},
    get gyro(){return gyro},
    update(h:Float32Array, lock:[number,number] | null, stats:Stats) {
      const endless = !!h[17]
      finished = !!h[18]
      if (finished && endless && h[13] > (bestScore ?? -1)) save('score',bestScore=h[13])
      if (finished && !endless && h[16]>0 && h[16]<bestTime) save('time',bestTime=h[16])
      label(time,h[16].toFixed(2)+'s')
      label(best,'PB  ' + (endless ? bestScore ?? '—' : isFinite(bestTime) ? bestTime.toFixed(2)+'s' : '—'))
      label(wave,(endless ? 'Rush ' : 'Wave ') + String(h[11]).padStart(2,'0') + (endless ? '' : ' / 05'))
      label(alive,h[12]+' hostiles')
      label(score,String(h[13]).padStart(6,'0'))
      label(combo,h[14] ? 'Chain ×'+h[14] : 'Score')
      label(velocity,String(Math.round(h[5])).padStart(2,'0'))
      label(status,h[6] ? 'Charge' : h[28] ? 'Recovery' : h[21] ? 'Parry' : h[22] ? 'Boost' : 'Lunge ready')
      chain.style.transform = 'scaleX('+h[15]+')'
      charge.style.transform = 'scaleX('+(h[6] || 1-h[28])+')'
      speed.style.opacity = String(Math.max(0,(h[5]-34)/90))
      target.hidden = !lock
      if (lock) {
        target.style.transform = 'translate('+lock[0]+'px,'+lock[1]+'px)'
        label(distance,h[7].toFixed(1)+' m' + (h[7]>19.2 ? ' · Far' : h[7]>11.4 ? ' · Hold' : ''))
      }
      menu.hidden = stats.started && !stats.paused && !finished && !stats.lost
      pause.hidden = !menu.hidden
      if (!menu.hidden) {
        modes.hidden = stats.lost
        waves.setAttribute('aria-pressed',String(!endless))
        rush.setAttribute('aria-pressed',String(endless))
        label(result,stats.lost ? 'Restoring graphics' : finished ? (endless ? 'Rush complete' : 'Rank '+['','S','A','B'][h[19]]) : stats.paused ? 'Paused' : '')
        play.hidden = stats.lost
        label(play,finished ? 'Retry' : stats.paused ? 'Resume' : 'Enter arena')
      }
      perf.hidden = !stats.perf
      if (stats.perf) label(perf,`${Math.round(stats.fps)} FPS   ${stats.ms.toFixed(1)} ms\n${stats.width}×${stats.height}   ${stats.calls} draws   ${Math.round(stats.scale*100)}%`)
    }
  }
}
