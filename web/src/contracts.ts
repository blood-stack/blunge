export interface Actions {
  play(): void
  pause(): void
  restart(): void
  togglePerf(): void
  mode(rush: boolean): void
}

export interface Stats {
  started: boolean
  paused: boolean
  perf: boolean
  fps: number
  ms: number
  width: number
  height: number
  calls: number
  scale: number
  lost: boolean
}
