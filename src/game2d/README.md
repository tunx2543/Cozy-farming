# Illustrated 2D renderer

This folder contains the illustrated-isometric 2D migration.

## Preview

On the migration branch, append `?renderer=2d` to the game URL to select the 2D renderer. Without that query parameter, the existing 3D renderer remains active. The preview switch is intentionally opt-in until the full acceptance checklist passes.

## Current implementation

- `Farm2DViewport.tsx`: canvas-based 2D viewport, camera follow, tile rendering, imported painted backgrounds, seasonal nature/building sprites, player sprite-sheet animation, basic animal/NPC/online-player rendering, pointer interactions, portals, keyboard and joystick movement, collision checks, and interior exit interaction.
- `isometric.ts`: 2:1 grid projection, inverse pointer mapping, viewport conversion, footprint anchors, and deterministic depth sorting.
- `sceneGraph.ts`: pure conversion of existing farm tile state into ordered render items.
- `assetManifest.ts`: free asset source metadata and biome requirements for all 15 regions.
- `regionSceneAssets.ts` and `zuujisCatalog.ts`: local painted background, nature, building, character, prop, and UI asset catalogues.

## Known remaining work before switching the default renderer

- Complete coherent illustrated ground, coast, cave, winter, livestock, furniture, and effect artwork for all 15 regions.
- Replace simplified procedural animal/NPC/online-player drawing with matching final sprite sheets and scheduled movement.
- Reach full interaction parity for fishing, interior stations, building doors, placed furniture, crop actions, tool actions, and all portal transitions.
- Match player outfit, hat, accessory, eyewear, aura, and character gender in the animated sprite rig.
- Add visual review on desktop and mobile, then run save/load, Supabase, multiplayer, Android bridge, and gameplay regression tests.

## Preservation rules

Do not remove the 3D renderer or old assets during migration. Keep player saves, Supabase schema, WebSocket protocol, Render APIs, and the Android bridge unchanged. Only switch the default renderer after the acceptance tests pass.

Imported art must remain local under `public/assets/2d/` with adjacent source/license records. Do not add remote runtime image URLs.
