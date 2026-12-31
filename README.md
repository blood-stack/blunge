# Blunge

**A first-person arena game in a single offline HTML file: you brought a blade to a fight full of plasma cannons, and a clean strike lets you launch again immediately.**

[Play](#build-and-play-offline) · [Benchmarks](bench/RESULTS.md) · [Manual checks](docs/smoke-tests.md) · [Contracts](docs/contracts.md) · [Plan](plans/blunge.md)

![The opening arena with a locked target](bench/desktop.png)

*A 1280 × 720 desktop capture of the opening arena from the offline Chromium run recorded in [bench/RESULTS.md](bench/RESULTS.md). The game is real; the capture is one benchmark viewport, not a hosted build.*

Shatter the armed constructs guarding five waves of obsidian towers, ramps and jump pads. A clean strike sends fragments flying and lets you launch again immediately. Sentries fire from fixed positions; Striders move and must be led; Bastions shield their front. Parry an incoming bolt to send it back, or skim past it for a speed boost. Jump beside a wall to kick away and change direction.

It exists as an exercise in keeping a whole game deterministic and portable: the simulation, arena, combat, physics, particles and HUD layout are Blood compiled to WebAssembly, the renderer is TypeScript on WebGL2, and no asset is fetched at runtime. The game ships as one 97,631-byte page with no external requests.

## Your first run

Choose **Five waves**. Aim at the sentry straight ahead until the reticle shows its distance. Click or tap the target to launch. Try holding Lunge and releasing for a stronger charge. As the sentry breaks, turn toward your next target. Strike within 1.2 seconds to keep the chain alive.

In **Five waves**, finish quickly to earn a better rank; every hit costs three seconds. **Endless Rush** starts with one minute: each shatter earns three seconds and each hit takes three away. Beat your previous score before time runs out. Bests stay in the browser when storage is available.

| Action | Computer | Touch |
| --- | --- | --- |
| Move and aim | WASD or arrows, mouse | Drag left side to move and right side to aim |
| Strike | Left click or hold and release | Tap the reticle or hold and release Lunge |
| Parry | Right click or E | Parry |
| Jump and slide | Space and Shift | Jump and Slide |
| Pause, restart, show performance | Escape, R, F3 | Pause, ↻, FPS |

Click inside the arena to capture the mouse. Sound starts with interaction. Optional gyro aiming depends on sensor access and browser permissions.

## Tech stack

| Layer | Where it lives | Why this choice |
|---|---|---|
| Blood 0.0.26 | `core/`, `workspace.blood` | One deterministic simulation for native and WASM, no clocks or network in the loop. |
| WebGL2 instancing | `web/src/` | Four instanced draws cover the arena, effects and blade; resolution scales from measured frame time. |
| TypeScript and esbuild | `web/`, `scripts/build.mjs` | Controls, audio synthesis and HUD stay in the browser layer; the build inlines style, script and WASM into one page. |
| Playwright | `tests/` | Browser checks cover offline load, renderer recovery, playthrough and controls. |
| Python ctypes plus Node | `bench/run.mjs`, `bench/native.py` | The same 1,000-tick workload runs on the native library and on WASM so the two can be compared. |

## Build and play offline

Linux with Blood 0.0.26, wasm-ld-19, llvm-strip-19, Node 22 and pnpm. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
```

Open **dist/index.html** in a WebGL2 browser. The single file contains the entire game.

```sh
pnpm dev      # build, then serve; prints a Phone URL for a device on the same tailnet
pnpm start    # serve an existing build
```

For a phone preview, open the printed Phone URL from a device on the same tailnet.

## Check the game

```sh
pnpm exec playwright install chromium firefox
pnpm test
```

`pnpm test` runs core regression checks, the TypeScript type check, the build, then the release, runtime, playthrough, renderer, controls and browser suites.

```sh
scripts/bench-wasm     # needs Python 3 and a graphical display
```

The benchmark builds both targets, checks the release, and writes JSON plus captures under `output/bench/`. Individual Blood suites can be checked with `scripts/check FILE MIN`, which requires the real passing count to meet `MIN`.

## Measured, not claimed

| Claim | Measured |
|---|---|
| Complete offline page | 97,631 bytes: 54,103 stripped WASM, 18,037 base64 overhead, 19,318 JavaScript, 5,594 CSS, 579 HTML shell, no external audio or meshes |
| Simulation tick, native | p50 18.685 µs, p95 37.249 µs over 1,000 samples |
| Simulation tick, WASM | p50 40.446 µs, p95 55.934 µs over 1,000 samples |
| Browser frame rate, 1280 × 720 | 42.35 FPS under Wave 5 stress; the blank page measured 58.01 |
| Browser frame rate, 390 × 844 at 4× CPU slowdown | 43.37 FPS; blank page 55.73 |
| Browser frame rate, 844 × 390 at 4× CPU slowdown | 29.75 FPS; blank page 52.94 |

Dynamic resolution fell to 70% in every layout. Both runtimes produced the same 1,000-tick checksum, `917485062`, from Blood 0.0.26 on an AMD Ryzen 5 5500; matching digests do not prove bitwise identity. Full method, payload table and heap numbers are in [bench/RESULTS.md](bench/RESULTS.md).

## Honest limits

- Wave 5 missed the 60–120 FPS target in every measured layout. The benchmark says so rather than rounding it up.
- Physical Android Chrome verification is pending: both rotations, simultaneous touches, vibration, gyro, sustained ten-minute FPS, heat and context restoration are unrecorded. Emulation and software WebGL do not satisfy that gate.
- Production publication is on hold until the device gate passes. Staging writes a local copy under `output/site/` and does not touch production.
- No license file is present in this repository.

## Docs

[Benchmarks](bench/RESULTS.md) · [Manual checks](docs/smoke-tests.md) · [Physics design](docs/physics-design.md) · [WASM bridge](docs/wasm-bridge.md) · [Integration contracts](docs/contracts.md) · [Site staging](docs/site-mount.md) · [Plan](plans/blunge.md)
