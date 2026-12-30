# Release measurements

Run `scripts/bench-wasm` against the release build and record results in `bench/RESULTS.md`. Keep the Day 0 probe measurements separate.

- Count raw, gzip level 9 and Brotli quality 11 WASM bytes. Account for JavaScript, CSS, HTML, embedded encoding overhead and exact offline page bytes. Verify zero external sound and mesh requests.
- Compare 1000 identical 120 Hz ticks in native Blood and Node/V8. Use 16 constructs, 80 bolts, 300 active shards and lunge raycasts. Keep clocks outside simulation, report p50 and p95 microseconds and require matching final state checksums.
- Measure Wave 5 in Chromium at 1280×720 and at 844×390 and 390×844 with 4× CPU throttling for mobile. Report first frame latency, effective render dimensions, frame p50 and p95, peak JS heap change and draw calls. Targets are 60–120 FPS and at most eight draws.
- Require physical Android Chrome before deployment. Record browser and device, sustained FPS, touch response, rotation, vibration, heat and recovery after context loss. Emulation alone cannot verify these.
