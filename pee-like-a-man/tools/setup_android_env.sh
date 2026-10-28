#!/usr/bin/env bash
# Prepares a machine to export the Phase 0 Debug APK WITHOUT Gradle.
# - Godot 4.7.2-stable editor + export templates (from GitHub releases)
# - apksigner / zipalign / adb from Ubuntu apt, arranged into a minimal SDK layout
# - a LOCAL debug keystore (never committed; release keys are managed by the owner)
# Gradle builds / AAB need the full Android SDK (Platform 36 + build-tools) instead.
set -euo pipefail

GODOT_VERSION="4.7.2-stable"
GODOT_DIR="${GODOT_DIR:-/opt/godot-dl}"
GODOT_BIN="$GODOT_DIR/Godot_v${GODOT_VERSION}_linux.x86_64"
SDK_DIR="${ANDROID_SDK_SHIM:-/opt/android-sdk-shim}"
TPL_DIR="$HOME/.local/share/godot/export_templates/${GODOT_VERSION/-/.}"
KEYSTORE="$HOME/.android/debug.keystore"
JAVA_HOME_DIR="${JAVA_HOME:-$(dirname "$(dirname "$(readlink -f "$(command -v java)")")")}"
REL="https://github.com/godotengine/godot/releases/download/$GODOT_VERSION"

mkdir -p "$GODOT_DIR"
if [ ! -x "$GODOT_BIN" ]; then
  curl -fsSL -o "$GODOT_DIR/godot.zip" "$REL/Godot_v${GODOT_VERSION}_linux.x86_64.zip"
  unzip -oq "$GODOT_DIR/godot.zip" -d "$GODOT_DIR" && rm "$GODOT_DIR/godot.zip"
fi
if [ ! -f "$TPL_DIR/android_debug.apk" ]; then
  mkdir -p "$TPL_DIR"
  curl -fsSL -o "$GODOT_DIR/templates.tpz" "$REL/Godot_v${GODOT_VERSION}_export_templates.tpz"
  unzip -ojq "$GODOT_DIR/templates.tpz" 'templates/version.txt' 'templates/android_*' -d "$TPL_DIR"
  rm "$GODOT_DIR/templates.tpz"
fi

for t in apksigner zipalign adb; do
  command -v "$t" >/dev/null || { sudo -n true 2>/dev/null && SUDO=sudo || SUDO=""; $SUDO apt-get install -y -qq apksigner zipalign adb aapt; break; }
done
mkdir -p "$SDK_DIR/platform-tools" "$SDK_DIR/build-tools/36.0.0"
ln -sf "$(command -v adb)" "$SDK_DIR/platform-tools/adb"
ln -sf "$(command -v apksigner)" "$SDK_DIR/build-tools/36.0.0/apksigner"
ln -sf "$(command -v zipalign)" "$SDK_DIR/build-tools/36.0.0/zipalign"

if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -v -keystore "$KEYSTORE" -storepass android -alias androiddebugkey \
    -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
fi

mkdir -p "$HOME/.config/godot"
cat > "$HOME/.config/godot/editor_settings-4.7.tres" <<TRES
[gd_resource type="EditorSettings" format=3]

[resource]
export/android/android_sdk_path = "$SDK_DIR"
export/android/java_sdk_path = "$JAVA_HOME_DIR"
export/android/debug_keystore = "$KEYSTORE"
export/android/debug_keystore_user = "androiddebugkey"
export/android/debug_keystore_pass = "android"
TRES
echo "GODOT_BIN=$GODOT_BIN"
