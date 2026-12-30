# Blood to WebGL2

Run `xvfb-run -a scripts/gates/run` from the repository with the Playwright browsers installed. The script creates a temporary workspace for the probe so its exports never enter the game. Firefox runs headed under Xvfb. Chromium permits software WebGL.

## G1 toolchain and probe

All commands exited 0. `blood --version` reported `blood 0.0.26 (#9278c48e, store vintage #33f2e756)`. `wasm-ld-19 --version` reported `Ubuntu LLD 19.1.1`. The usage lists from `blood --help` and `blood build -h` confirmed build, release, target, cdylib and output flags. The linker and target match Bullet's build script. The dependency-free temporary package builds with

```sh
BLOOD_WASM_LD=wasm-ld-19 blood build core --release --target wasm32-unknown-unknown --emit cdylib -o probe.wasm
```

Output was `ok: built blungecore -> probe.wasm`. Node measured **3164 raw, 1524 gzip level 9 and 1418 Brotli quality 11 bytes** using node:zlib. These sizes describe only the probe.

## G2 memory and instancing

The probe exports `memory`, `step(dt)` and `buffer(base)`. Allocate one page with memory.grow(1) and multiply the returned old page count by 65536. At this base, byte offset 0 holds one little-endian f32, length 4 and alignment 4. The observed pointer was 1114112. Both the buffer and step(1/120) returned 0.5333333611488342 metres. Growing again detached the old view and preserved the value through a new Float32Array.

`xvfb-run -a scripts/gates/run` exited 0. Node verified the memory test. Chromium 145.0.7632.6 at 1280×720 and touch-emulated 844×390 and Firefox 146.0.1 at 1280×720 also rendered two indexed instances per draw. Each browser checked both red triangles and the empty gap via readPixels. The instance attribute came directly from the WASM view. GPU upload still copies data. Physical Android Chrome remains a release gate.

## Core value layout

All offsets below are bytes from the start of the value. All fields use a four-byte aligned f32. A Vec3 stores x, y, z at 0, 4, 8. An Aabb stores min and max vectors at 0 and 12.

| InputFrame field | Offset |
|---|---:|
| move_x | 0 |
| move_y | 4 |
| look_dx | 8 |
| look_dy | 12 |
| lunge_held | 16 |
| lunge_edge | 20 |
| parry_edge | 24 |
| jump_held | 28 |
| jump_edge | 32 |
| slide_held | 36 |
| restart_edge | 40 |

Stride is 44 bytes. Validate version, alignment, bounds and capacity before attaching views. Recreate views whenever memory.buffer changes.

For the versioned production offsets, see [the ABI contract](contracts.md#abi-version-1).

## Game release

Run `scripts/build-wasm` to build and strip the standalone module, then `node tests/runtime.mjs` for replay and growth checks. The production module owns a 281712-byte region at a host-reserved page boundary. Game starts at offset 150576 and the clock at 281648. Only use the scratch stress exports with aligned memory reserved for a whole Game. The host owns allocation and must never pass arbitrary addresses from page input. The release has no WASM imports.
