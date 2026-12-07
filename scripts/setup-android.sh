#!/usr/bin/env bash
set -euo pipefail

if ! command -v bun >/dev/null 2>&1; then
  echo "Bun is required. Install Bun first: https://bun.sh"
  exit 1
fi

echo "Installing Capacitor 7 for the Android wrapper..."
bun add @capacitor/core@^7 @capacitor/android@^7
bun add -d @capacitor/cli@^7

if [ ! -d android ]; then
  bunx cap add android
else
  bunx cap sync android
fi

python3 scripts/lock-android-landscape.py

echo
echo "Android project is ready."
echo "Build the web bundle and sync it with: bun run android:build"
echo "Open the native project with: bun run android:open"
