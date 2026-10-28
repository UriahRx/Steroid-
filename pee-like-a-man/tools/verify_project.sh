#!/usr/bin/env bash
# Phase 0 verification: import, unit + smoke tests, main-scene boot, optional APK export.
# Usage: tools/verify_project.sh [--export]
set -uo pipefail
cd "$(dirname "$0")/.."
GODOT="${GODOT:-/opt/godot-dl/Godot_v4.7.2-stable_linux.x86_64}"
LOG_DIR=tests/logs; mkdir -p "$LOG_DIR"
fail=0

step() { echo; echo "== $1"; }
scan() { # fail on engine/script errors in a log
  if grep -nE "SCRIPT ERROR|Parse Error|ERROR:" "$1"; then echo "!! errors in $1"; fail=1; fi
}

step "Godot version"; "$GODOT" --version

step "Import / script compile"
timeout 300 "$GODOT" --headless --path . --import >"$LOG_DIR/import.log" 2>&1 || fail=1
scan "$LOG_DIR/import.log"

step "Unit + smoke tests"
timeout 300 "$GODOT" --headless --path . res://tests/TestRunner.tscn >"$LOG_DIR/tests.log" 2>&1 || fail=1
grep -E "^(ok|FAIL)|Unit:|RESULT" "$LOG_DIR/tests.log"; scan "$LOG_DIR/tests.log"

step "Main scene boot (300 frames)"
timeout 120 "$GODOT" --headless --path . --quit-after 300 >"$LOG_DIR/boot.log" 2>&1 || fail=1
scan "$LOG_DIR/boot.log"

if [ "${1:-}" = "--export" ]; then
  step "Export Android Debug APK"
  mkdir -p build/android
  rm -f build/android/pee-like-a-man-debug.apk
  timeout 600 "$GODOT" --headless --path . --export-debug "Android Debug" build/android/pee-like-a-man-debug.apk >"$LOG_DIR/export.log" 2>&1
  APK=build/android/pee-like-a-man-debug.apk
  if [ -f "$APK" ]; then
    ls -la "$APK"
    command -v aapt >/dev/null && aapt dump badging "$APK" | grep -E "^package|sdkVersion|targetSdk|native-code|uses-permission"
    command -v apksigner >/dev/null && apksigner verify --print-certs "$APK" | head -3
  else
    tail -30 "$LOG_DIR/export.log"; echo "!! APK not produced"; fail=1
  fi
fi

echo; [ $fail -eq 0 ] && echo "VERIFY: PASS" || echo "VERIFY: FAIL"
exit $fail
