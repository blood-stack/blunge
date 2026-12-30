import type { Actions } from './contracts'

export function createInput(canvas: HTMLCanvasElement, actions: Actions, gyro: () => boolean) {
  const keys = new Set<string>()
  const pointers = new Map<number, { action: string, x: number, y: number }>()
  const stick = document.createElement('div')
  stick.id = 'stick'
  document.body.append(stick)
  let x = 0, y = 0, dx = 0, dy = 0
  let lunge = false, jump = false, parry = false, locked = false
  let enteringLock = false
  let beta = NaN, gamma = NaN
  function clear() {
    keys.clear()
    pointers.clear()
    x = y = dx = dy = 0
    beta = gamma = NaN
    jump = parry = lunge = false
    stick.hidden = true
  }
  clear()

  window.addEventListener('keydown', e => {
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
    if (e.code === 'F3' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    keys.add(e.code)
    switch (e.code) {
      case 'Space': jump = true; break
      case 'KeyE': parry = true; break
      case 'KeyR': actions.restart(); break
      case 'Escape': actions.pause(); break
      case 'F3': actions.togglePerf(); break
    }
  })
  window.addEventListener('keyup', e => keys.delete(e.code))
  window.addEventListener('blur', clear)
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked
    locked = document.pointerLockElement === canvas
    enteringLock = locked
    if (wasLocked && !locked) actions.pause()
  })
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  window.addEventListener('pointerdown', e => {
    const target = e.target as HTMLElement
    let action = target.closest('button')?.dataset.action
    if (e.pointerType === 'mouse') return
    if (target === canvas) action = e.clientX < innerWidth / 2 && stick.hidden ? 'move' : 'look'
    else if (action === 'target') action = 'lunge'
    else if (!action || !['jump','parry','slide','lunge'].includes(action)) return

    e.preventDefault()
    actions.play()
    target.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { action, x:e.clientX, y:e.clientY })
    if (action === 'lunge') lunge = true
    if (action === 'parry') parry = true
    if (action === 'jump') jump = true
    if (action === 'move') {
      stick.hidden = false
      stick.style.left = e.clientX + 'px'
      stick.style.top = e.clientY + 'px'
      stick.style.backgroundPosition = 'center'
    }
  })
  window.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId)
    if (e.pointerType === 'mouse') {
      if (locked || keys.has('MouseLeft')) {
        // Chrome can report the pointer warp as a full half-viewport look delta.
        if (enteringLock) {
          enteringLock = false
          if (Math.abs(e.movementX) >= innerWidth * .45 || Math.abs(e.movementY) >= innerHeight * .45) return
        }
        dx += e.movementX * .0024
        dy -= e.movementY * .0024
      }
      return
    }
    if (!p) return
    if (p.action === 'move') {
      x = e.clientX - p.x
      y = p.y - e.clientY
      const radius = Math.max(44, Math.hypot(x,y))
      x /= radius
      y /= radius
      stick.style.backgroundPosition = `calc(50% + ${x*33}px) calc(50% - ${y*33}px)`
    } else if (p.action === 'look') {
      dx += (e.clientX - p.x) * .005
      dy -= (e.clientY - p.y) * .005
      p.x = e.clientX
      p.y = e.clientY
    }
  })
  function release(e: PointerEvent) {
    if (pointers.get(e.pointerId)?.action === 'move') {
      x = y = 0
      stick.hidden = true
    }
    pointers.delete(e.pointerId)
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  // A second mouse button does not generate another pointerdown.
  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0 && e.button !== 2) return
    actions.play()
    if (!locked) canvas.requestPointerLock?.()?.catch(() => {})
    if (e.button === 2) parry = true
    else {
      lunge = true
      keys.add('MouseLeft')
    }
  })
  window.addEventListener('mouseup', e => {
    if (e.button === 0) keys.delete('MouseLeft')
  })
  window.addEventListener('deviceorientation', e => {
    if (!gyro() || e.beta == null || e.gamma == null) {
      beta = gamma = NaN
      return
    }
    const b = e.beta - beta, g = e.gamma - gamma
    beta = e.beta
    gamma = e.gamma
    if (Math.abs(b) < 15 && Math.abs(g) < 15) {
      const a = (screen.orientation?.angle ?? 0) * Math.PI / 180
      dx += (g * Math.cos(a) + b * Math.sin(a)) * .006
      dy += (g * Math.sin(a) - b * Math.cos(a)) * .006
    }
  })

  const down = (a:string,b:string) => Number(keys.has(a) || keys.has(b))
  return {
    clear,
    write(input: Float32Array) {
      input[0] = x + down('KeyD','ArrowRight') - down('KeyA','ArrowLeft')
      input[1] = y + down('KeyW','ArrowUp') - down('KeyS','ArrowDown')
      input[2] = Number.isFinite(dx) ? dx : 0
      input[3] = Number.isFinite(dy) ? dy : 0
      input[4] = Number(keys.has('MouseLeft'))
      input[5] = Number(lunge)
      input[6] = Number(parry)
      input[7] = Number(keys.has('Space'))
      input[8] = Number(jump)
      input[9] = down('ShiftLeft','ShiftRight') || down('ControlLeft','ControlRight') || Number(keys.has('KeyC'))
      input[10] = 0 // Restart is synchronous through actions.restart().
      for (const p of pointers.values()) {
        if (p.action === 'lunge') input[4] = 1
        if (p.action === 'jump') input[7] = 1
        if (p.action === 'slide') input[9] = 1
      }
      dx = dy = 0
      jump = parry = lunge = false
    }
  }
}
