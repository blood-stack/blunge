# Headless WebGL context lost during startup

Chromium returned GL error 37442 before the first draw on a headless renderer probe. This blocked automated pixel tests. The renderer worker reproduced it on a minimal context without the game. The lookup for headless Chromium SwiftShader WEBGL_CONTEXT_LOST gave no directly applicable fix.

The default headless graphics selection was unreliable on this host. Select ANGLE SwiftShader explicitly for software tests. Keep performance measurements separate and record the actual GPU renderer. Headed Chromium reported a GTX 1070 and rendered the initial frame at all three sizes. Confirm software pixels and context restoration in the integrated checks.

The integrated renderer test passed with the explicit backend. It found 6650 crimson pixels and 3904 amber pixels at 390×844, restored a deliberately lost context, rendered Wave 5 with four draws and returned GL error zero. This verifies automation on this machine only.

The integrated desktop test then timed out waiting for the first shatter. The page rendered and exposed a live lock in the opening view. Inspect pointer routing and frame state before changing the test. Headed Chromium also reported a fractional device pixel ratio just above 1. Round the UI label to avoid exposing floating point noise.

The timeout came from pointer lock. The observed initial yaw and pitch were −1.536 and +0.864 radians, exactly a 640×360 pixel warp at sensitivity 0.0024. Ignore a half-viewport jump only on entering lock. The full offline first-shatter and restart checks passed on desktop, landscape and portrait. Keep these checks in tests/browser.mjs.
