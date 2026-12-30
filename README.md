# Blunge

You brought a blade to an arena full of plasma cannons. Shatter the armed constructs guarding five waves of obsidian towers, ramps and jump pads. A clean strike sends fragments flying and lets you launch again immediately.

![The opening arena with a locked target](bench/desktop.png)

## Your first run

Choose **Five waves**. Aim at the sentry straight ahead until the reticle shows its distance. Click or tap the target to launch. Try holding Lunge and releasing for a stronger charge. As the sentry breaks, turn toward your next target. Strike within 1.2 seconds to keep the chain alive.

Sentries fire from fixed positions. Lead moving Striders and approach shielded Bastions from behind. Watch for a warning beam. Parry the incoming bolt to send it back, or skim past it for a speed boost. Jump beside a wall to kick away and change direction.

In **Five waves**, finish quickly to earn a better rank. Every hit costs three seconds. **Endless Rush** starts with one minute. Each shatter earns three seconds and each hit takes three away. Beat your previous score before time runs out. Bests stay in the browser when storage is available.

| Action | Computer | Touch |
| --- | --- | --- |
| Move and aim | WASD or arrows, mouse | Drag left side to move and right side to aim |
| Strike | Left click or hold and release | Tap the reticle or hold and release Lunge |
| Parry | Right click or E | Parry |
| Jump and slide | Space and Shift | Jump and Slide |
| Pause, restart, show performance | Escape, R, F3 | Pause, ↻, FPS |

Click inside the arena to capture the mouse. Sound starts with interaction. Optional gyro aiming depends on sensor access and browser permissions.

## Build and play offline

Use Linux with Blood 0.0.26, wasm-ld-19, llvm-strip-19, Node 22 and pnpm. Run these from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm build
```

Open **dist/index.html** in a WebGL2 browser. The single file contains the entire game. Blood handles movement, combat, meshes and the 120 Hz simulation. TypeScript handles controls, WebGL2 instancing, synthesized audio and the HUD.

For a phone preview, run `pnpm dev` and open the printed Phone URL from a device on the same tailnet. Use `pnpm start` to serve an existing build.

## Check the game

Install browser binaries with `pnpm exec playwright install chromium firefox`. Run `pnpm test` for core, type, release and browser checks. Run `scripts/bench-wasm` with Python 3 and a graphical display for [measurements and screenshots](bench/RESULTS.md).

See [motion](docs/physics-design.md), [WASM layout](docs/wasm-bridge.md), [manual checks](docs/smoke-tests.md) and [site staging](docs/site-mount.md). Physical Android Chrome verification is pending. Production publication remains on hold.
