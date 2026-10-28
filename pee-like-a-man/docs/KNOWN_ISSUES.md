# Known Issues / Blockers — Phase 0

## Blockers (outside the agent's control)
1. **No real-device verification.** The APK has never run on a phone. Sensor axis signs, gravity
   sensor availability, FPS, multitouch and readability at the waist are all unverified.
   → Owner installs the APK and runs `TEST_PLAN.md` §B and §C.
2. **Gate 0 needs human testers** (3 pre-test, 10 full). Not done.
3. **Gradle build / AAB not possible in the agent's environment.** `dl.google.com` (Android SDK
   Platform 36, build-tools, cmdline-tools) is blocked by the sandbox network policy. The Debug APK
   is built from Godot's prebuilt template, which already targets API 36. A Play Store **AAB
   requires Gradle build** → do it on a machine with Android Studio / SDK Platform 36, or in the
   GitHub Actions workflow later (Phase 4). Release keystore must stay with the owner.

## Technical caveats
4. **Sensor axis convention unverified.** Aim uses only *differences* from calibration, so the pose
   can be anything, but the direction of left/right and near/far may be flipped on some devices.
   Invert X / Invert Y toggles exist on Home. Fix defaults after B3.
5. **Pitch singularity**: if the phone is held almost exactly on its side (gravity along X only)
   pitch becomes unstable. Unlikely for the intended poses; untested.
6. **Gyro wrist-twist (yaw) is off** (`yaw_weight = 0`). It is implemented as leaky integration of
   gyro rate around the gravity axis, but needs device tuning before enabling.
7. Debug APK signed with apt `apksigner 31.0.2` via a minimal SDK shim (`/opt/android-sdk-shim`).
   Fine for debug; release should use official build-tools.
8. `aapt dump badging` (old Ubuntu aapt) prints `failed to read attribute 'android:required'` —
   a tooling parse limitation; `apksigner verify` passes.
9. Desktop shows Health `UNAVAILABLE` (no sensors) — expected; desktop defaults to Touch mode.
10. The 3-2-1 countdown digit overlaps the toilet briefly.
11. Invert X/Y switches are visually small (labels are large, tap area is ≥ 96 px tall).
12. UI text is English only; the default font has no CJK glyphs → Traditional Chinese (Phase 4)
    needs a bundled OFL CJK font.
13. Package name `com.peelikeaman.app` is a placeholder — check uniqueness before Play upload.
14. Stream arc is a visual placeholder (no droplets, no collisions, no score). That is Phase 1.
