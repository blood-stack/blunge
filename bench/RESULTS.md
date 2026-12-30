# Blunge release measurements

The 97,631-byte offline game made no external requests. All 1,000 native and WASM digests matched. Wave 5 stayed within four draws but missed the 60–120 FPS target in every layout.

Run `scripts/bench-wasm` after [setup](../README.md#build-and-play-offline). Keep the headed browser visible. The script builds both targets, checks the release, and writes JSON and captures to `output/bench/`. Initial timings are a single run on 2026-12-29. The release HTML SHA-256 was `8ed153612113a91dbfbc570f2824edcad048776b1b34f192e47eba89ad5e5343`.

## A. Payload

| Component | Bytes |
| --- | ---: |
| Stripped WASM | 54,103 |
| Base64 overhead | 18,037 |
| JavaScript | 19,318 |
| CSS | 5,594 |
| HTML shell | 579 |
| External audio and meshes | 0 |
| **Complete HTML** | **97,631** |

Compressing the raw module separately yielded **21,064 bytes** with gzip level 9 and **17,685 bytes** with Brotli quality 11. Blood reported no package dependencies. Release checks found no WASM imports, name section, debug info or debug lines. Offline Chromium requested only the two local HTML navigations per viewport.

## B. Independent simulation ticks

Each sample starts on Wave 5 with 16 constructs, 80 bolts, 300 active shards and a lunge in progress. Measure one 120 Hz tick per sample. Clocks surround only the exported step, including host call overhead. Preparation and digest calculation are separate. No warmup was excluded.

| Runtime | Samples | p50 µs | p95 µs |
| --- | ---: | ---: | ---: |
| Native via Python ctypes | 1,000 | 18.685 | 37.249 |
| WASM via Node 22.15.0, V8 12.4.254.21-node.24 | 1,000 | 40.446 | 55.934 |

The last checksum was **917485062** on both targets. Digests include quantized positions and selected game state. Matching them does not prove bitwise identity. Both builds used Blood 0.0.26 (9278c48e) on an AMD Ryzen 5 5500.

## C. Browser stress

Headed Chromium 145.0.7632.6 used ANGLE OpenGL 4.5 on an NVIDIA GeForce GTX 1070. The two touch viewports used 4× CPU slowdown on that same GPU. Each fresh browser context first measured 120 blank-page animation intervals, then loaded the offline page with `?bench`. The game restores heavy Wave 5 state each frame with sound muted.

| Viewport | CPU | Final canvas | First draw ms | p50 ms | p95 ms | FPS | Blank FPS | Peak heap Δ bytes | Max draws |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1280×720 | 1× | 896×504 | 294.1 | 16.7 | 33.3 | 42.35 | 58.01 | 1,183,287 | 4 |
| 844×390 | 4× | 591×273 | 764.9 | 16.7 | 100.0 | 29.75 | 52.94 | 1,276,341 | 4 |
| 390×844 | 4× | 273×591 | 949.0 | 16.7 | 33.4 | 43.37 | 55.73 | 1,378,965 | 4 |

First draw measures navigation start through the first completed render callback, excluding browser startup and display scanout. FPS uses total elapsed time over 180 animation intervals, including stalls. Percentiles use nearest rank. Dynamic resolution fell to 70% in each layout. Heap change is peak sampled JS heap minus the first sample, including instrumentation. These measurements cannot establish zero allocations per frame.

[Desktop opening](desktop.png) · [Touch landscape](landscape.png) · [Touch portrait](portrait.png) · [Wave 5 stress](wave5.png)

## D. Physical Android Chrome

**Pending. Deployment remains blocked.** Follow the [device checklist](../docs/smoke-tests.md#android-chrome-release-gate). Record release hash, device, Chrome version, ten-minute sustained FPS, resolution, simultaneous touches and lunge response, rotation, vibration, gyro, battery and heat, background recovery and context restoration.

## Integration rerun

The lead ran `scripts/bench-wasm` again on the same release and hardware. The command exited 0. All 1,000 digests matched again, ending at 917485062. Native p50/p95 measured 32.240/47.789 µs, versus 40.516/59.030 µs under Node/V8. Host scheduling and graphics load varied between runs.

| Viewport | CPU | Final canvas | First draw ms | p50 ms | p95 ms | FPS | Blank FPS | Peak heap Δ bytes | Max draws |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1280×720 | 1× | 896×504 | 828.2 | 16.7 | 49.9 | 34.84 | 55.22 | 1,028,139 | 4 |
| 844×390 | 4× | 591×273 | 491.9 | 16.7 | 49.9 | 37.11 | 54.78 | 1,018,463 | 4 |
| 390×844 | 4× | 273×591 | 260.7 | 16.7 | 33.4 | 34.29 | 59.77 | 1,277,797 | 4 |

The draw budget passed. The FPS target did not. These touch layouts ran on the desktop GPU. Physical phone performance, heat and vibration remain unknown.
