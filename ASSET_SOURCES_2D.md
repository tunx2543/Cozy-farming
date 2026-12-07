# Cozy Farming — 2D Asset Source Register

Only import assets after the exact pack license and redistribution terms have been checked. A free download is not automatically CC0. Keep a copy of every license and source URL inside the repository.

## Primary visual direction

- Detailed 2D illustrated / rendered sprites, soft natural colours, consistent light direction and 2:1 isometric projection.
- Prefer transparent PNG sprites and atlas metadata; no runtime hotlinking to third-party hosts.
- Preserve original source files and license documents. Do not repackage the art as a standalone asset pack.

## Free candidates

| Pack | Content useful to Cozy Farming | License / cost | Decision |
|---|---|---|---|
| Grab3D — Cozy Isometric Farm Sprites | Barn, stable, coop, grain bin, windpump, soil/field tiles, 5 crops in growth stages, hay, troughs, fences, tools | CC0 1.0, free; 1x ZIP 17 MB / 278 files | Primary farm candidate |
| Grab3D — Cozy Isometric Nature Sprites | Oak, apple, birch, pine, autumn, willow, sakura, dead trees, shrubs, flowers, rocks, mushrooms, pond, cattails, stone wall | CC0 1.0, free; ZIP 33 MB / 345 files | Primary biome/nature candidate |
| Grab3D — Cozy Isometric Village Sprites | Houses, shops, market, fountain, well, bridge, windmill, benches, lamps, signs, fences, arbor | CC0 1.0, free; 1x ZIP 32 MB / 152 files | Primary village candidate |
| Grab3D — Character Sprites, 8 Directions | 20 animated characters with idle, walk and run in eight isometric directions | CC0 1.0; free | Primary actor candidate |
| Grab3D — Cozy Isometric Furniture Sprites | 16 furniture pieces, five views | CC0 1.0; free | Primary interior/furniture candidate |
| Grab3D — Cozy Item Icons | 150 item icons in four sizes and outline variants | CC0 1.0; free | Primary inventory icon candidate |
| dotplays — Cozy Farm HD Isometric Farming Tileset FREE | 82 ground/autotile sprites, 4 crops × 5 stages, barn, coop, props, nature, 24 icons, FX | Free download; personal and commercial game use permitted; do not resell assets; credit appreciated | Secondary farm terrain/crop candidate; verify exact LICENSE.txt before import |

## Source pages

- https://grab3d.com/sprites/
- https://grab3d.com/sprites/cozy-isometric-farm/
- https://grab3d.com/sprites/cozy-isometric-nature/
- https://grab3d.com/sprites/cozy-isometric-village/
- https://github.com/zuujis-cc0/free-game-assets-backgrounds\n- https://github.com/zuujis-cc0/free-game-assets-nature\n- https://github.com/zuujis-cc0/free-game-assets-buildings\n- https://github.com/zuujis-cc0/free-game-assets-people\n- https://github.com/zuujis-cc0/free-game-assets-props\n- https://github.com/zuujis-cc0/free-game-assets-from-the-ground-up\n- https://opengameart.org/content/oil-painting-landscapes\n- https://dotplays.itch.io/cozy-farm-hd-isometric-farming-tileset

## Region asset mapping

- Greenvale Farm: farm pack, crop stages, fences, barn/coop, fruit trees, nature pack.
- Willowbrook Village: village pack, market/fountain/well, buildings, furniture and character pack.
- Whispering Woods: oak, willow, birch, mushrooms, rocks, logs, fern and pond.
- Crystaldeep Mountain Pass: rocky terrain, stone walls, mine entrance and mountain vegetation; requires additional free cave/rock tiles.
- Crystaldeep Mine F1 / Azure Grotto F2 / Deep Gemstone Vault F3: cave floor/wall/ore/crystal tiles and lighting FX; requires additional license-verified cave pack.
- Sunpetal Coast / Starlight Island: beach/sand/water/shoreline/palm/boat/harbour sprites; requires additional license-verified coast pack.
- Frostpeak Highlands / Frostpeak Ice Cavern: snow/ice/pine/rock/cave sprites; requires additional license-verified winter pack.
- Moonlake: water, pond, reeds, bridge, shoreline, flowers.
- Goldenfield: autumn trees, wheat/field crops, hay and meadow props.
- Sakura Ridge: cherry blossom trees, flowers, rocks and paths.
- Lavender Vale: lavender bushes, flowers, meadow and path props.

## Import status

Asset research only. No external ZIP or binary pack has been imported yet. The current execution environment cannot directly download arbitrary external ZIP files; do not create placeholder files or claim the packs are already in the game. The primary candidates above are selected for integration after the pack files and their license documents are available to the repository workflow.

## Imported background assets\n\n- `public/assets/2d/backgrounds/landscapes/cloudsinthedesert.png`\n- `public/assets/2d/backgrounds/landscapes/coldmountain.png`\n- `public/assets/2d/backgrounds/landscapes/sunsetintheswamp.png`\n- `public/assets/2d/backgrounds/landscapes/wizardtower.png`\n\nThe files are original source PNGs. They are scenic backgrounds, not walkable terrain or collision geometry.\n\n## Additional imported Zuujis art\n\n- `public/assets/2d/zuujis/backgrounds/` — five-layer parallax scenes and town panoramas.\n- `public/assets/2d/zuujis/nature/painted/` — seasonal trees, bushes, hedges and fruit trees.\n- `public/assets/2d/zuujis/buildings/` — farm, village and service buildings; core farm buildings include upgrade levels and windmill animation frames.\n- `public/assets/2d/zuujis/people/painted/` — character action sprite sheets and frame layout JSON.\n- `public/assets/2d/zuujis/props/painted/` — outdoor prop sprites.\n- `public/assets/2d/zuujis/menu/` — title artwork and logo.\n- `public/assets/2d/zuujis/ui-icons/` — 40 painted interface/resource icons.\n- `public/assets/2d/zuujis/vehicles/` — nine isometric vehicles with present/away states.\n- `public/assets/2d/zuujis/LICENSE.txt` and `SOURCES.md` — CC0 terms and source provenance.\n\n## Integration requirements

- Keep a local `public/assets/2d/` tree; never hotlink source images at runtime.
- Add an asset manifest with path, source pack, original filename, dimensions, anchor/pivot, projection, and animation/frame metadata.
- Use one 2:1 grid basis for terrain, buildings, props, actors, and collision.
- Use 1x assets for mobile memory/performance unless a device can benefit from 2x; retain the 2x originals only where justified.
- Do not scale images non-uniformly. Preserve alpha and source aspect ratio.
