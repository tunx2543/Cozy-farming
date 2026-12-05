# Cozy Farming — True 3D Migration (Phase 1)

## Goal
Replace the current 2D Canvas world with a real-time 3D farm scene while preserving the existing React gameplay systems, player progression, room state, farming rules, and multiplayer protocol.

## Verified current architecture
- React 19 + Vite 8 + TypeScript.
- `src/components/FarmCanvas.tsx` is a 2D Canvas renderer and currently owns movement, camera, pointer navigation, world drawing, and visual effects.
- `src/App.tsx` owns gameplay state, persistence, inventory, multiplayer WebSocket, and UI overlays.
- `RoomState` contains dimensions, tiles, season, weather, and animals.
- `FarmTile` contains terrain, crops, farm state, placed gadgets, and optional building IDs.
- `OnlinePlayer` contains world position, direction, appearance, and chat bubble state.
- The repository uses Bun's text lockfile (`bun.lock`); there is no npm `package-lock.json`.

## Migration rules
1. Keep `App.tsx` as the source of truth for player, farm, inventory, room, and multiplayer state.
2. Introduce a separate 3D renderer behind the existing world-component boundary; do not rewrite farming rules or persistence as part of the renderer migration.
3. Preserve the existing interaction callbacks for tile, animal, villager, and building actions.
4. Do not remove the existing 2D renderer until the 3D scene passes build, runtime, and mobile interaction checks.
5. Use actual 3D meshes, perspective camera, lighting, shadows, and animated 3D actors. A static 3D background image is not an acceptable replacement.
6. Keep the scene responsive on Android: cap device pixel ratio, avoid excessive draw calls, and provide touch movement controls.

## Phase 1 — playable 3D vertical slice
- 3D renderer bootstrap and lifecycle cleanup.
- Perspective/isometric-style camera with smooth player follow and zoom.
- Lit terrain and farm grid generated from `RoomState.tiles`.
- A controllable 3D farmer placeholder with four-direction movement.
- Camera bounds based on room dimensions.
- Click/tap tile selection and existing gameplay callback wiring.
- Correct rendering of the existing world state without changing its persistence format.

## Phase 2 — farm world assets
- Replace placeholder geometry with authored 3D models for farmhouse, barn, shop, trees, fences, well, paths, pond, and crops.
- Add animal and villager 3D models and idle/walk animations.
- Add building entry points and interior scenes.

## Phase 3 — gameplay parity
- Tool animations and farming interactions.
- Animal and NPC interactions.
- Weather, season, day/night lighting, and ambient effects.
- Restore all movement and interaction affordances from the current renderer.

## Phase 4 — mobile and online hardening
- Touch joystick/action controls and camera gestures.
- Synchronize remote player transforms and emotes.
- Performance profiling on mid-range Android devices.
- Full regression checks for save/load, farming, inventory, and multiplayer.

## Acceptance criteria for Phase 1
- `bun run build` and `bun run lint` pass.
- The farm is rendered using WebGL/3D geometry, not a 2D canvas or a static image.
- The local character moves in the 3D world and the camera follows smoothly.
- The scene reflects the current `RoomState`.
- Existing UI, save data, and multiplayer messages remain compatible.
- No claim of production readiness until a deployed build is manually verified.
