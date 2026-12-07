# Cozy Farming — Complete 2D Migration

## Objective
Replace the active Three.js 3D presentation with a complete 2D illustrated world using detailed painterly artwork and natural colors. Keep gameplay rules, player progression, account identity, save compatibility, multiplayer protocol, Supabase persistence, Render server APIs, and Capacitor support intact.

## Current branch progress (2026-12-07)

- Draft PR: https://github.com/tunx2543/Cozy-farming/pull/32
- Working branch: `migration/complete-2d-world`; production `main` remains unchanged.
- A first playable 2D Isometric canvas viewport now exists in `src/game2d/Farm2DViewport.tsx`.
- The 2D viewport reuses the existing viewport prop/handle contract, existing room/tile data, authoritative tile collision rules, player movement callback, portal callback, animal/NPC/building/tile callbacks, zoom callback, and online-player state.
- Preview is opt-in with URL query `?renderer=2d`; without it the existing 3D renderer remains the default. This is a branch preview, not yet deployed to the production Render service.
- Painted CC0 Zuujis assets have been imported locally with license/source records: seasonal nature sprites, village/farm buildings, parallax/town backgrounds, painted people sheets, props, menu artwork, UI icons and vehicles. Four CC0 landscape PNGs are also present.
- Player, village NPC and online-player rendering now use the painted people sprite sheet. All 15 maps now resolve to local parallax or panorama background art; coastal/island maps use the desert-noon pack, cave maps use a darkened forest-dusk atmosphere pending dedicated cave art, and unique palm/sakura/willow/orchard trees use matching imported sprites. Painted menu image URLs were corrected to match the actual nested asset folder. The latest renderer pass now uses the repository's imported PNG ground, path, plaza, water, tilled-soil, crop-stage, animal, gadget, rock and forage sprites instead of procedural geometric placeholders for those world objects; the ground sprites are clipped to the existing isometric tile footprint. Missing nature/building sprites no longer fall back to crude vector silhouettes. The existing NPC schedule, map-presence and walk-path movement logic is reused in the 2D viewport. House interior has clickable bed, stove, storage chest, service station and exit targets.
- Latest verified GitHub Actions run: TypeScript check and production build passed on commit `cc0b9ff5f32f2ce9c67d4145dd1afaf4e6c384d4`. Newer commits, including the current depth-ordering change, have no reported workflow run/status yet and must not be treated as verified.
- Still incomplete: full illustrated ground/autotile and crop asset coverage; unique coast, island and cave environment packs; painted animal sprites and full animal animation; NPC work/idle animation parity and schedule visual QA; interaction/prompt parity and complete interior art; visual tuning of depth/occlusion; mobile/device and end-to-end gameplay regression tests; save/backend/Android regression validation. Do not merge or deploy yet.

## Safety and migration rules
- Work only on `migration/complete-2d-world`; do not modify `main` directly.
- Keep all existing 3D models, textures, source files, and user-created art during migration. Do not delete them as part of renderer replacement.
- Do not reset, rewrite, or migrate player save data unless a separately tested schema migration proves it necessary.
- Preserve existing local-save keys and Supabase payload shapes.
- Preserve WebSocket message types, room IDs, movement semantics, tile interactions, portal travel, interior transitions, and server-authoritative actions.
- Do not hotlink third-party art in production. Import assets into the repository with source and license metadata.
- Use only free assets with a verified license permitting game redistribution. Prefer CC0/public-domain; retain attribution and notices for CC-BY/other licenses.
- No paid assets, ripped commercial-game art, or unlicensed AI training/reference material.
- Do not switch the active renderer until the 2D implementation builds and passes interaction/regression checks.

## Repository baseline (main at migration start)
- Base commit: `71436def90545c80c556963361bed92eb6a4363c`.
- React 19 + Vite + TypeScript application; Express/WebSocket server.
- Active renderer is `src/game3d/Farm3DViewport.tsx`, mounted directly from `src/App.tsx`.
- Existing 2D canvas implementation: `src/components/FarmCanvas.tsx` (pixel-art pipeline; not a complete drop-in replacement because it does not currently expose all 3D viewport interactions).
- Existing sprite helpers: `src/game/pixelSprites.ts`; existing sprite directory contains 158 PNG files.
- Existing 3D modules: `src/game3d/Farm3DViewport.tsx`, `characterRig.ts`, `fashionMesh.ts`, `meshyCharacter.ts`, `models.ts`, `npcCharacter.ts`, `npcSchedule.ts`, `produceModels.ts`, `regionModels.ts`, `regionScenery.ts`, `textures.ts`.
- Existing maps are defined in `src/game/worldMaps.ts`; map layouts and tile rules are in `src/game/worldLayouts.ts` and `src/game/rules.ts`.
- Existing account and multiplayer integration lives in `src/App.tsx`, `server.ts`, `src/server/worldStore.ts`, `src/server/supabaseStore.ts`, and `src/platform/nativeRuntime.ts`.

## Regions that must remain playable
1. Greenvale Farm (`meadow`)
2. Willowbrook Village (`willowbrook`)
3. Whispering Woods (`whisperwood`)
4. Crystaldeep Mountain Pass (`mountain_pass`)
5. Crystaldeep Mine F1 (`crystal_cave`)
6. Azure Grotto F2 (`azure_grotto`)
7. Deep Gemstone Vault F3 (`deep_cavern`)
8. Sunpetal Coast (`suncoast`)
9. Starlight Island (`starlight_island`)
10. Frostpeak Highlands (`frostpeak`)
11. Frostpeak Ice Cavern (`ice_cavern`)
12. Moonlake (`moonlake`)
13. Goldenfield (`goldenfield`)
14. Sakura Ridge (`sakura_ridge`)
15. Lavender Vale (`lavender_vale`)

## Full asset scope
- Ground: grass, soil, paths, plazas, bridges, shallow/deep water, shorelines, cliffs, cave floors, snow, ice, biome transitions.
- Nature: region-specific trees, shrubs, flowers, rocks, mushrooms, herbs, reeds, coral, waterfalls, weather and seasonal variants.
- Farm: plots, crop growth stages, fruit trees, fences, gates, sprinklers, scarecrows, greenhouse, storage, shipping bin.
- Buildings/interiors: farmhouse, barn, coop, village services, shops, inn, clinic, blacksmith, market, mine entrances, furniture and indoor props.
- Actors: player body variants, outfits, hats/accessories, NPCs, visitors/online players, farm animals, wildlife and fish.
- Items: tools, seeds, produce, food, crafting goods, gifts, forageables, icons and inventory art.
- Motion/VFX: four-direction walk cycles, idle, tool use, watering, harvesting, animal movement, water animation, foliage sway, particles, weather and seasonal ambience.
- UI: title screen, HUD, minimap/world map, inventory, shop, cooking, calendar, relationships, employment, guild/market, settings, dialogs and mobile controls.

## Art direction
Detailed 2D painted/illustrated assets, natural earthy colors, soft daylight, clear silhouettes, consistent perspective and scale. Avoid pixel art, placeholder blocks, crude vector geometry, and mismatched asset packs. Prefer top-down 3/4 view because current movement and world maps are tile-based; maintain consistent tile anchors and occlusion ordering.

## Free asset discovery — candidates requiring per-pack verification before import
- Kenney asset library: https://kenney.nl/assets — many packs are CC0; verify the specific pack page and retain its license record.
- Curated CC0 2D asset index: https://github.com/Tiddybub/2d-assets — useful discovery index; verify each pack's original source and included SOURCE.md before importing.
- OpenGameArt: https://opengameart.org — filter for CC0 or compatible licenses; verify each asset page and attribution requirements.
- itch.io free farming/2D/tileset search: https://itch.io/game-assets/free/tag-2d/tag-farming/tag-tileset — free price does not itself establish redistribution rights; verify each listing's license.
- AssetHoard CC0 index: https://assethoard.com/free-game-assets/cc0 — discovery index only; verify original license and files.

## Implementation sequence
1. Finish source inventory: inspect every renderer callback and all game-state contracts; inventory current assets by dimensions, alpha, animation frames, style, and usage.
2. Establish the 2D renderer contract: same external props/handle as the active 3D viewport so App and server behavior remain stable.
3. Build a 2D world renderer with camera follow/zoom, deterministic tile drawing, y-sorted actors/props, collision, pointer/touch/keyboard controls, prompt detection, and portal/interior transitions.
4. Replace pixel-only visuals with a coherent illustrated asset set; import assets locally with an asset manifest and per-file license/source records.
5. Cover all 15 regions and interiors with distinct palettes, terrain, landmarks, transitions, and map-specific assets.
6. Connect player appearance, NPC schedules, animal behavior, crops, buildings, furniture, fishing, weather, time-of-day, and online players.
7. Keep existing UI/game rules and validate every interaction against the 3D baseline.
8. Run typecheck, unit tests, production build, server/WebSocket checks, save compatibility checks, and Android build checks where available.
9. Open a draft PR with screenshots, test evidence, remaining gaps, and rollback instructions. Do not merge or deploy until the user has reviewed a working build.

## Acceptance criteria
- No active Three.js/WebGL world renderer is required for normal gameplay.
- All 15 regions and their portals are traversable.
- Player movement and camera work on desktop and mobile.
- Farming, tools, crops, animals, fishing, buildings, interiors, NPC interactions, menus, and online players remain functional.
- Existing saves load without reset and persist through the same backend contracts.
- The project builds cleanly; no broken asset paths, external runtime asset hotlinks, or unlicensed files.
- 2D art is consistently illustrated, detailed, and natural-colored rather than pixel-art.
