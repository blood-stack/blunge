# Play and release checks

Build the offline page, play both modes and test interruption recovery. Keep hardware observations separate from browser emulation. Record the exact release bytes with every device run.

## Computer

**Action** Open dist/index.html offline in Chrome. Click the central sentry, then aim at the strider and hold the mouse before releasing. Circle behind the moving shield. Right-click to parry and use Space against a pillar.

**Expected** The first click hits without an aim jump. Shards tumble, the cooldown resets, a chain becomes available and the shield only blocks the front. Audio starts on interaction. Escape pauses and releases the pointer. Resume and R work immediately.

**Action** Complete Five waves. Restart and choose Endless Rush. Toggle sound, open F3 and reload.

**Expected** Trial rank includes three seconds per hit. Rush begins at 60 seconds, pays three seconds per shatter and deducts three per unblocked hit. Each mode retains its own best when storage is available. Muting persists. F3 reports the actual canvas dimensions, scale and draw count.

## Android Chrome release gate

**Action** Use the verified Phone link from pnpm start on a physical phone over mobile data. Log the phone, browser, release hash, battery level and initial temperature. Play for at least ten minutes. Rotate in both directions with a live run, use both thumbs together and try tap-target, charge, jump, slide, parry, restart, vibration and gyro. Gyro may require a secure origin. For secure local testing use the same file on the phone or a private HTTPS preview.

**Expected** The view resizes and input stays responsive. Record the actual sustained FPS and resolution, missed touches, vibration, gyro permission and thermal comfort. Background and restore Chrome. Deliberately lose and restore the WebGL context through remote debugging. Verify the same run can continue. Save screenshots and evidence before deploying. Software WebGL and emulation do not satisfy this gate.
