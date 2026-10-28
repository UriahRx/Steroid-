# Changelog

## 0.0.1 — Phase 0 (2026-10-28)
- Godot 4.7.2 project, Mobile renderer, portrait 720×1280 base, sensors enabled.
- Home, Calibration, first-person TestRange, SensorDebug, Pause / auto-pause.
- MotionInput (gravity + accelerometer fallback, calibration, dead zone, smoothing, optional leaky gyro yaw),
  TouchInput (drag / mouse / keys), AimController (mode, sensitivity, invert).
- SaveService (versioned JSON, atomic write, corrupt-file recovery).
- Headless test runner: 24 unit tests, 4 scene smoke tests, e2e calibration and pause checks.
- Android Debug APK export without Gradle (targetSdk 36, arm64-v8a, zero permissions).
