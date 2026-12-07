# Cozy-farming update strategy

Cozy-farming uses two safe update channels.

## 1. Live server and content updates

These do not require rebuilding or reinstalling the APK:

- Server-side gameplay logic, multiplayer, account services, and shared saves after the Render service is deployed.
- JSON content published in `public/live-game-content.json`, served from `GET /api/game-content`.
- Server announcements and supported feature flags included in the live content document.

The app checks the update endpoints when it starts and every five minutes while open. It never downloads and executes remote JavaScript or native binaries as a silent patch.

To publish a content announcement or supported content value, edit `public/live-game-content.json`, increment `contentVersion`, and deploy the server/web project. The APK fetches the new JSON without a store/install step.

## 2. Android package updates

A new APK is still required when changing:

- Native Android code, Capacitor plugins, permissions, application identity, or native configuration.
- The bundled React/Three.js application code.
- Any code or assets that have not been designed as remotely delivered data.

The endpoint `GET /api/app-update/manifest` publishes `latestAppVersion`, `minimumSupportedAppVersion`, `apkDownloadUrl`, and release notes. When the app version is older, the UI can show an update prompt. The user must download and install the signed APK (or update through Google Play); Android does not allow a normal app to silently replace itself.

Before releasing a new APK:
1. Increase the Android app version in the Capacitor/Android build.
2. Build and test the APK on real devices.
3. Sign the release with the same protected signing key used for prior releases.
4. Upload it to a trusted HTTPS download location or Google Play.
5. Update the manifest with the new version and exact download URL.

## Security and rollback

- Only serve JSON data from the trusted game server.
- Do not use remote JavaScript execution or an unrestricted OTA code loader.
- Keep content schema versioned and validate values before game systems consume them.
- Keep the previous content document and APK available for rollback.
- Do not set a minimum supported app version until the replacement APK is tested and downloadable.
