# Android APK build

Cozy-farming remains one game with two clients:

- **Web:** the existing Render website.
- **Android:** a Capacitor shell containing the built Vite app in `dist/`.
- **Online services:** both clients use the same Render HTTP API, WebSocket server, Supabase persistence, accounts, rooms, and player data.

The Android app does not create a second game server or a separate database. The native runtime bridge sends `/api/*` requests and the multiplayer WebSocket to the existing Render service. Normal bundled assets continue to load locally from the APK.

## Build locally

Requirements: Bun, Node-compatible tooling, Android Studio, Android SDK, and a JDK supported by the installed Capacitor/Gradle version.

1. Run `bun run android:setup` once. This installs Capacitor 7 and generates the local `android/` project.
2. Run `bun run android:build` to build the web game and synchronize it into Android.
3. Open Android Studio with `bun run android:open`.
4. In Android Studio, build a debug APK for device testing. For public distribution, create a signed release APK/AAB and protect the signing key.

The generated `android/` directory is ignored by Git; the repository keeps the source configuration and can regenerate it.

## Build from GitHub Actions

Run **Actions → Build Android APK → Run workflow** on the branch you want to test. The workflow generates the Android project in the runner and uploads a debug APK artifact. Download that artifact and install it on an Android device.

## Server URL

The native shell defaults to `https://cozy-farming-l65c.onrender.com`. If the game server is moved, set `VITE_SERVER_URL` to the new HTTPS origin when building the APK. The web client continues to use its own same-origin API and WebSocket URLs.

## Important testing notes

- A successful APK build only proves that the Android package compiled. Test login, token refresh, WebSocket reconnect, same-room multiplayer, 3D model loading, save/load, and background/resume on real devices.
- Render's free service may sleep when idle, so the first connection can take longer while it wakes.
- This first APK is an online client and requires an internet connection. Offline gameplay and push notifications are not included.
- Do not publish a release until the app icon, signing identity, privacy disclosures, performance, and real-device multiplayer checks are complete.
