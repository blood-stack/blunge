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

- [ ] Run Day 0, freeze interfaces, verify both pnpm dev and start including Phone URLs, check GitHub destination and publish reviewed source.
- [ ] Verify math, arena, movement and pools with scripts/check FILE MIN using the minima above.
- [ ] Verify combat and ABI with the same runner, replay inputs and inspect exports.
- [ ] Typecheck, build and play the self-contained page offline. Exercise touch, keyboard, lost context, preferences and restart.
- [ ] Run scripts/bench-wasm at 1280×720, 844×390 and 390×844. Report resolution, frame percentiles, heap, draws, size and tick cost without claiming unmeasured targets.
- [ ] Verify local catalog, redirect and byte-identical mount. Keep production unchanged until hardware passes.
- [ ] On physical Android Chrome test both rotations, touch, vibration, recovery, sustained FPS and heat. Then verify production URLs and bytes.

## Risk and rollback

Stop dependent work on a failed gate. Check memory growth and malformed layouts before attaching views. Test the 64 m/s cap and earliest contacts. Review public files for machine data. Revert the affected integration commit to roll back source. Keep site changes isolated from production until release approval criteria hold.

## Evidence and review

Baseline established. No Android device listed by adb devices at intake.
