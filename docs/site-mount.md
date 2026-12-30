# Stage Blunge on Bloodstack

Build the offline game and test a local copy of the catalog. Keep production unchanged until a physical Android Chrome run passes.

With the Bloodstack checkout at `../bloodstack` and Playwright Chromium installed, run these commands from the Blunge repository root.

```sh
pnpm build
pnpm stage-site
```

The staging script reads the 28-project catalog and writes to `output/site/`. It appends Blunge as project 29, keeps the featured three and uses the desktop capture as the preview. If the catalog or mount already changed, review the staging script before proceeding. The local test checks the inventory, a simulated 307 from `/blunge` to `/blunge/`, exact HTML bytes, and opening and closing the game from `/#blunge`.

## Release gate

Complete the [Android checklist](smoke-tests.md#android-chrome-release-gate) on the exact release and record the evidence in [benchmark results](../bench/RESULTS.md). Recheck if the bytes change.

After clearance, review the staged changes against the current Bloodstack checkout. Transfer only the reviewed README, redirect, catalog HTML and CSS, inventory test, preview PNG and `plans/prototype/blunge/index.html`. Preserve unrelated files. Run the site checks and deploy through Bloodstack's normal release process.

Verify the live redirect, play from the catalog and open the standalone game at `https://bloodstack.dev/blunge/`. Compare the downloaded HTML SHA-256 with the measured release. If verification fails, roll back the site release.
