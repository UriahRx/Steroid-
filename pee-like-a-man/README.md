# Pee Like a Man

Android-only, first-person, cartoon motion-aiming party game. Hold the phone in front of you,
tilt to aim, hold the button to pee, keep it in the bowl. *Aim. Don't Panic.*

Full design + technical spec: [`docs/spec/Game_Design_and_Technical_Spec_v1.md`](docs/spec/Game_Design_and_Technical_Spec_v1.md).

> **Status: Phase 0 (technical prototype).** Not a game yet — no scoring, droplets or results.
> Verified on a Linux build machine only. **Not yet run on a real Android phone.**
> See [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) and [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md).

## Versions actually used

| Tool | Version | Source |
|---|---|---|
| Godot | **4.7.2.stable.official.ed1daf0bf** (GDScript, Mobile renderer) | GitHub release |
| Export templates | 4.7.2.stable (Android `targetSdkVersion 36`, `minSdk 24`) | GitHub release |
| JDK | OpenJDK 21.0.12 (keytool only) | system |
| apksigner / zipalign / adb | Ubuntu 24.04 apt (`apksigner 31.0.2`) | apt |
| Android SDK Platform 36 / Gradle | **not installed** — see Known Issues | — |

## Phase 0 contents

| Screen | Scene | What it does |
|---|---|---|
| Boot | `scenes/boot/Boot.tscn` | Entry, routes to Home |
| Home | `scenes/menus/Home.tscn` | Play, Motion/Touch switch, sensitivity, invert X/Y, Sensor Debug |
| Calibration | `scenes/ui/Calibration.tscn` | Hold pose, CALIBRATE samples gravity for 1 s → new centre; sensor health; Touch switch |
| Test range | `scenes/game/TestRange.tscn` | First-person 3D toilet (primitives), 3-2-1 countdown, reticle + landing marker, HOLD TO PEE preview arc, RECENTER, DEBUG overlay, Pause (Resume / Recalibrate / Home), auto-pause on background, Gate 0 metric "first hit" |
| Sensor Debug | `scenes/ui/SensorDebug.tscn` | Live gravity / accel / gyro XYZ, health, tilt angles, normalized aim, FPS, device model |

### Architecture

```
scripts/
  core/    SaveService (user://save.json, versioned, corrupt-safe)
           GameManager (READY→CALIBRATING→COUNTDOWN→PLAYING⇄PAUSED→RESULTS)
           SceneRouter
  input/   MotionMath   pure functions (tilt, dead zone, smoothing, leaky yaw)  ← unit tested
           MotionInput  gravity → (accelerometer fallback) → calibrated, smoothed aim -1..1
           TouchInput   drag / mouse / arrow keys → same aim contract
           AimController (autoload) mode, sensitivity, invert, landing point; never scores
  config/  InputConfig, TestRangeConfig  (values live in resources/balancing/*.tres)
  ui/      UiKit (palette §5, ≥96 px touch targets, safe area), HoldButton, AimPad, SensorDebugPanel, screens
  game/    TestRange
```

**Sensor approach.** Gravity gives roll/pitch relative to the ground; aim = difference from the
calibrated pose. Gravity cannot give heading (yaw), and the gyroscope reports angular *velocity*,
so the optional wrist-twist term integrates gyro rate around the gravity axis with a leak back to
zero (`yaw_weight`, **off by default**). No `get_device_orientation()` exists in 4.7.2 (checked via
`ClassDB`). Sensors are **off by default** in Godot 4.7.2 and are enabled in `project.godot`
(`input_devices/sensors/enable_*`).

## Run on desktop

```bash
GODOT=/opt/godot-dl/Godot_v4.7.2-stable_linux.x86_64
$GODOT --path .            # or open project.godot in the editor
```
Desktop has no sensors → defaults to Touch mode. Drag with the mouse in the middle area to aim,
arrow keys also aim, hold the yellow button (or Space) to pee.

## Build & test (reproducible)

```bash
tools/setup_android_env.sh       # Godot 4.7.2 + Android templates + apt apksigner shim + local debug keystore
tools/verify_project.sh          # import + 24 unit tests + scene smoke + e2e calibration + main boot
tools/verify_project.sh --export # ...and export build/android/pee-like-a-man-debug.apk
```
Logs land in `tests/logs/`. The same steps run in GitHub Actions
(`.github/workflows/pee-like-a-man.yml`, repo root) and upload the APK as an artifact.

Install on a phone (USB debugging on): `adb install -r build/android/pee-like-a-man-debug.apk`

UI screenshots (rendered with `tests/manual/Screenshot.tscn`, desktop GL Compatibility, not a phone):
![Phase 0 screens](docs/screenshots/phase0_montage.png)

## Rules this project keeps

No camera, location, network permission, ads, login, analytics or cloud. The exported APK
requests **zero** Android permissions. All art is engine primitives; no third-party assets yet
(`LICENSE_ASSETS.md`). Release signing keys are never committed.
