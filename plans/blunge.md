# Blunge delivery plan

Build a first-person arena game with a pure Blood simulation, an offline WebGL2 page and repeatable benchmarks. Verify each wave in order. Release only after a physical Android Chrome pass.

## Context and decisions

- [x] G4. Before initialization, `ls -la` and `ls -la prompts` exited 0. Only the authorized build prompt existed. Git status initially exited 128 outside Git. After `git init -b main`, status exited 0 with only the prompts directory. Preserve the prompt locally and keep it out of public history.
- Use the installed compiler and Bullet's linker recipe after verification. No external runtime assets, network services, or clocks in the simulation.
- Lead owns build, lockfiles, integration, site staging and evidence. Each row uses a fresh blunge-<card> branch and isolated worktree. Each writer records a failing check before implementation and commits only the assigned files. Merge sequentially after review and rerun all available checks.

## Ownership and acceptance

| Wave | Card | Files | Required check |
|---|---|---|---|
|1|scaffold-gates|workspace.blood, core/package.blood, core/types*, scripts/check, docs/{wasm-bridge,physics-design,bench-spec}.md, gate probes|G1–4, types 8|
|2|math-arena|core/{math,arena}*|math 14, arena 10, geometry bounds|
|2|physics-swept|core/{physics,input}*|physics 18, sweep, seams, input replay|
|2|pools-audio|core/{particles,audio_events}*|particles 10, saturation|
|3|combat-enemies|core/{combat,enemies}*|combat 22, visibility, timing, both modes|
|3|wasm-abi|core/{render_state,wasm_abi}*|wasm_abi 10, packed bounds|
|4|web-render-audio|web/index.html, web/src/{renderer,audio,wasm}.ts|instancing, recovery, sound, ABI validation|
|4|controls-hud|web/src/{input,hud}.ts, styles.css|touch and PC, PB, restart|
|5|bench-verify|scripts/bench-wasm, bench/, docs/site-mount.md, README.md|payload, matching 1000-tick checksums, screenshots and frame times|

## Execution and verification

- [x] Run Day 0, freeze interfaces, verify both pnpm dev and start including Phone URLs, check GitHub destination and publish reviewed source.
- [x] Verify math, arena, movement and pools with scripts/check FILE MIN using the minima above.
- [x] Verify combat and ABI with the same runner, replay inputs and inspect exports.
- [x] Typecheck, build and play the self-contained page offline. Exercise touch, keyboard, lost context, preferences and restart.
- [x] Run scripts/bench-wasm at 1280×720, 844×390 and 390×844. Report resolution, frame percentiles, heap, draws, size and tick cost without claiming unmeasured targets.
- [x] Verify local catalog, redirect and byte-identical mount. Keep production unchanged until hardware passes.
- [ ] On physical Android Chrome test both rotations, touch, vibration, recovery, sustained FPS and heat. Then verify production URLs and bytes.

## Risk and rollback

Stop dependent work on a failed gate. Check memory growth and malformed layouts before attaching views. Test the 64 m/s cap and earliest contacts. Review public files for machine data. Revert the affected integration commit to roll back source. Keep site changes isolated from production until release approval criteria hold.

## Evidence and review

Baseline established. No Android device listed by adb devices at intake.

### Day 0 integration

- [x] G1–G4 passed. See docs/wasm-bridge.md and docs/physics-design.md for commands and observations. Independently repeated xvfb-run -a scripts/gates/run after integration, exit 0, two native contact tests, 3164/1524/1418 bytes and all three browser probes passed. The temporary probe is excluded from game builds.
- [x] Frozen contracts in docs/contracts.md, core/state.blood and web/src/contracts.ts. State test RED exited 2 on missing Game. scripts/check core/state_tests.blood 5 and scripts/check core/types_tests.blood 8 both exited 0. blood pkg lock found zero dependencies. pnpm check exited 0.
- [x] serve-web --init installed the wrapper. Default generated dev would invoke itself, so both scripts use static mode. Concurrent pnpm dev and pnpm start found distinct available ports and each printed Phone URL served HTTP 200 with the same 43-byte temporary probe. Recheck with final build.
- [x] Confirmed organization admin role. gh-axi repo view initially returned REPO_NOT_FOUND. Created public blood-stack/blunge, confirmed visibility and set origin. Initial fetch showed no remote refs to rebase onto.
- Asset review considered the CC0 [Kenney Prototype Kit](https://kenney.nl/assets/prototype-kit). Use original procedural geometry to share collision dimensions and avoid a model loader.

- [x] Math and arena. Missing length failed the first check, exit 1. After guarding array indices and implementing meshes, scripts/regression exited 0 with 14 math, 10 arena, 5 state and 8 types tests. Day 0 public tip 599717c verified.

- [x] Physics RED could not resolve sweep, exit 1. Integrated scripts/regression passed including 28 movement and accumulator tests, ramp seam, high containment, wall kick and display rate replay. Expanded box corners are conservative. Verified math tip e7b7060.

- [x] Effects RED exited 1 with missing burst, animate, emit and pop. All 79 tests passed via scripts/regression, including 10 particle and 4 audio checks. Physics tip 4f00f3e verified.

- [x] Combat RED exited 1 for missing start and tick. Controlled stress RED exited 2 for missing stress_game. Integrated scripts/regression includes 29 combat and 5 stress checks. A parry now supersedes a later wall. Unguarded constructs shatter in one strike, with chains scaling speed, shards, pitch and score.

- [x] WASM ABI tests failed on missing layout before implementation. scripts/regression passed all 126 cases. scripts/build-wasm and node tests/runtime.mjs exited 0 including restart, Rush, invalid look deltas, 30/60/120/144 Hz replay, Wave 5 load and stable memory. Combat tip e140e69 verified.

- [x] Renderer integration. Missing modules failed node tests/renderer.mjs, exit 1. Added separate hitstop telemetry and an eclipse backdrop after RED assertions at 0 instead of 1. Kept floor stripes in the material shader after extra rail instances saturated the 2048-entry worst-case test. All 15 ABI tests now pass. Node browser checks passed growth, invalid headers, gesture audio, four draws and context recovery under explicit SwiftShader. Headed GPU inspection covered all three sizes. The input-only replay cleared all 46 targets and exercised Rush expiry. Verified ABI tip 87c9618.

- [x] Controls RED failed on missing modules. The release and browser checks first failed on missing WASM and an unloaded game. Fixed the initial pointer warp caught by the integrated click test. pnpm check, pnpm build, node tests/controls.mjs and node tests/browser.mjs passed including offline play, lock, restart, emulated rotations, independent bests and restoration. The renderer commit aca2c17 and host changes were published together because the host package scripts were pending during the earlier fetch. Staged site tooling stays local to output/site until hardware verification.

Final wrapper check ran pnpm dev and pnpm start concurrently, both dynamic ports returned the complete 97631-byte release at the printed Phone URLs. This was an HTTP byte check from the host, not physical mobile evidence.

### Verification and release decision

- [x] Browser integration reached origin/main at 17326c0. The complete page also rendered offline in Firefox 146.0.1, with four draws and a running timer after keyboard restart. The Linux development checks use an available temporary compiler cache because Blood rejected the group-writable user cache.
- [x] Benchmark RED expected a missing results file. Both scripts/bench-wasm runs exited 0, matching every native/WASM digest. Final HTML was 97,631 bytes, WASM 54,103 raw, 21,064 gzip and 17,685 Brotli. See [measurements and screenshots](../bench/RESULTS.md). The independent rerun measured 34.84, 37.11 and 34.29 FPS at 70% scale, desktop then emulated landscape and portrait. Four draws passed the budget, FPS missed and heap samples grew.
- [x] Local catalog staging uses a copy of Bloodstack, preserving its original featured projects and checkout. The first mount test failed before staging, then the local 307, exact game bytes, inventory and iframe open/close checks passed. No site changes were pushed.
- [ ] Physical Android Chrome remains pending. adb devices -l listed no device. Verify the [device checklist](../docs/smoke-tests.md#android-chrome-release-gate) against SHA-256 `8ed153612113a91dbfbc570f2824edcad048776b1b34f192e47eba89ad5e5343` before any live deployment. Do not infer hardware performance from browser emulation.

Final integrated verification exited 0 for pnpm stage-site and pnpm test. This covered two inventory checks, the local redirect, embedded start and close, 128 native Blood tests, strict TypeScript, build, payload, replay, five-wave completion, Rush expiry, renderer, controls and three offline viewport tests. Both loopback and tailnet responses matched the staged release byte for byte.
