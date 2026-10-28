# Test Plan — Phase 0

Legend: ✅ passed (with evidence) · ❌ failed · ⏳ not run yet (needs device / people)

## A. Automated — build machine (Linux x86_64, Godot 4.7.2 headless)

Command: `tools/verify_project.sh --export` → logs in `tests/logs/`. Last run 2026-10-28: **VERIFY: PASS**.

| # | Check | Result |
|---|---|---|
| A1 | Project import / all scripts compile, no `ERROR`/`SCRIPT ERROR` in log | ✅ |
| A2 | `MotionMath` (9 tests): roll/pitch, ±π wrap, dead zone rescale, clamp, frame-rate-independent smoothing, leaky yaw decays, calibration mean | ✅ |
| A3 | `MotionInput` with injected sensors (5): WAITING→UNAVAILABLE after grace, accelerometer fallback, calibration on a tilted pose = centre, full tilt reaches ±1, recenter, calibration fails cleanly with no sensor | ✅ |
| A4 | `AimController` / `TouchInput` (3): sensitivity, invert, clamp, landing point, drag gain, recenter | ✅ |
| A5 | `GameManager` (4): legal path, illegal transitions rejected, pause/resume returns to prior state, focus-out auto-pauses | ✅ |
| A6 | `SaveService` (3): JSON round-trip keeps int type, corrupt file → defaults + `.corrupt` backup, sanitize drops wrong types / fills new keys | ✅ |
| A7 | Smoke: Home, Calibration, TestRange, SensorDebug each run 30 frames with autoloads | ✅ |
| A8 | E2E: Motion mode via autoload, injected gravity, 1 s calibration, 25° tilt → final aim.x ≈ 1.0 | ✅ |
| A9 | E2E: pause sets `tree.paused`, resume clears it | ✅ |
| A10 | Main scene boots 300 frames without errors | ✅ |
| A11 | Debug APK exported, `apksigner verify` OK, `targetSdkVersion 36`, `minSdk 24`, arm64-v8a, **0 permissions**, portrait, tests excluded | ✅ |
| A12 | Visual check of 4 screens (desktop GL Compatibility via Xvfb, `docs/screenshots/`) | ✅ desktop only |

## B. Manual — real Android device (NOT DONE: no device available to the agent)

Record: phone model, Android version, date, tester. Install: `adb install -r pee-like-a-man-debug.apk`.

| # | Step | Pass criterion | Result |
|---|---|---|---|
| B1 | Cold install + launch | Home appears, no black screen, portrait locked | ⏳ |
| B2 | Sensor Debug: hold still, then tilt | gravity ≈ 9.8 length, Health = OK; numbers move with tilt; FPS ≥ 30 | ⏳ |
| B3 | Axis direction | Tilting phone right moves dot right; tilting top away moves dot up. If not → note which; use Invert X/Y and report | ⏳ |
| B4 | Calibration ×10 at waist pose | After each CALIBRATE the reticle returns to centre; no drift that makes aiming impossible within 20 s | ⏳ |
| B5 | Comfort pose (chest) | Same as B4 | ⏳ |
| B6 | Hold + drag (Touch mode) | One thumb holds PEE, other finger drags aim at the same time | ⏳ |
| B7 | Background during PLAYING (home button, notification shade, call) | Returns to Paused, stream not stuck on | ⏳ |
| B8 | Release stream | Lifting the finger always stops the arc | ⏳ |
| B9 | Safe area | No button under notch / gesture bar | ⏳ |
| B10 | Airplane mode | Everything above still works | ⏳ |
| B11 | Device without gravity sensor (if available) | ACCEL FALLBACK or "Motion input unavailable — Use Touch" | ⏳ |

## C. Gate 0 — usability (spec §7) (NOT DONE)

Protocol: tester gets the phone on Home, no coaching beyond the on-screen text. Start a timer at
PLAY. The HUD shows **"first hit: X.Xs"** = time from countdown end until the reticle is held
on the bowl for 0.3 s with the button pressed.

- Pre-test: 3 people. Full: 10 people.
- **Pass**: ≥ 7 / 10 calibrate on their own and reach "first hit" in ≤ 30 s.
- Also record per tester: waist vs chest pose preferred, could they read the screen at the waist (Y/N), Motion or Touch used.
- If waist pose is unreadable for most → make Comfort (chest) pose the default before Phase 1.

| Tester | Pose | Mode | First hit (s) | Read screen at waist? | Notes |
|---|---|---|---|---|---|
| | | | | | |
