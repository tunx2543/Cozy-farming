# 2D renderer foundation

This folder contains the new illustrated-isometric renderer foundation.

- `isometric.ts`: 2:1 grid projection, inverse pointer mapping, viewport conversion and deterministic depth sorting.
- `sceneGraph.ts`: pure conversion of existing farm tile state into ordered render items.
- `assetManifest.ts`: free asset source metadata and biome requirements for all 15 maps.

These files are not yet connected to the active viewport. The active Three.js renderer remains in place until the 2D asset packs are imported, the new viewport reaches callback parity, and the complete regression suite passes.

Do not add external runtime image URLs here. Imported assets must live under `public/assets/2d/` with their source and license records.
