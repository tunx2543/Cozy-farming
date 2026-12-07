# Remote 3D assets

## Farm Stand

- Source: https://grab3d.com/models/buildings/farm-stand/
- Upstream GLB: https://grab3d.com/dl/farm-stand/farm-stand.glb
- Runtime URL: `/api/assets/farm-stand.glb` (same-origin server proxy)
- Format: GLB with embedded PBR materials and textures
- Licence: CC0 1.0, free for personal and commercial use
- Runtime: loaded with Three.js GLTFLoader in the meadow map at the shipping-bin location
- Fallback: the existing local shipping-bin model remains visible if the upstream host is unavailable

The Node server fetches this fixed, allow-listed upstream URL and caches the validated GLB in memory. It checks the GLB magic header before serving it. The browser only requests the same-origin `/api/assets/farm-stand.glb` route, avoiding Grab3D's missing CORS response header. The model binary is not committed to this repository.


## Expanded live-world CC0 GLB set

The server exposes these fixed, allow-listed same-origin routes. The game loads and places the GLBs in the actual Three.js world (not only in UI previews). The first-party local scenery remains in place as a graceful fallback.

| Asset | Upstream model | In-game use |
|---|---|---|
| `farm-stand` | Grab3D Farm Stand | Greenvale Farm shipping area |
| `market-stall` | Grab3D Market Stall | Willowbrook market square |
| `village-well` | Grab3D Village Well | Willowbrook village square |
| `apple-tree` | Grab3D Apple Tree | Greenvale orchard |
| `oak-tree` | Grab3D Oak Tree | Village green and Whisperwood |
| `pine-tree` | Grab3D Pine Tree | Whisperwood and Crystaldeep Pass |
| `snowy-pine-tree` | Grab3D Snowy Pine Tree | Frostpeak Highlands |

All listed models are published as CC0 assets by Grab3D. The proxy accepts only these fixed asset IDs, validates the GLB magic header, and caches downloaded bytes in memory. GLTF geometry and materials are retained as shared resources across map changes.


## Full-world CC0 expansion

The live-world loader now also supports and places additional CC0 models across the farm, village, coast and Sakura garden. All use the same-origin proxy and retain local scene fallbacks.

| Area | Added live-world models |
|---|---|
| Greenvale Farm | Apple crate, beehive, chicken feeder, compost bin, corn crib, feed trough, hay bale stack, rabbit hutch, vegetable garden, water trough, weathervane, windpump and wooden fence |
| Willowbrook Village | Fruit basket, vegetable crate, flower planter, garden lantern, garden gnome, bird bath, potting bench, pergola, string lights, picket fence and hedge row |
| Suncoast | Stilt house, dry stone wall and duck pond |
| Sakura Ridge | Japanese bridge, stone lantern, zen garden and bamboo stalks |

Sources: Grab3D Farming Sim Pack (CC0 1.0), Cozy Garden & Backyard Kit (CC0 1.0), Cozy Fruit & Vegetables Kit (CC0 1.0), Cozy Homes Around the World Kit (CC0 1.0), and Cozy Japanese Garden Kit (CC0 1.0). Models are loaded on demand per map; no 286 MB bundle is downloaded at startup.


## CC0 nature and biome dressing

A further 20 Grab3D CC0 nature models are now routed and placed by biome: flowering borders on the farm, understory and fallen timber in Whisperwood, rocks and deadwood in the mountain regions, pondside reeds on Starlight Island, and cherry blossoms and garden flowers in Sakura Ridge. Models load only when their map is built.

Source: Grab3D Cozy Isometric Nature Sprites linked 3D models, CC0 1.0.


## Underground mines and remaining wild biomes

The asset set now also covers every remaining world-map theme:
- Moonlake: willow, pond, cattails and reeds
- Goldenfield: autumn trees, wheat stalks and hay harvest props
- Lavender Vale: lavender, foxglove, hydrangea and meadow flowers
- Crystaldeep Mine floors and Frostpeak Ice Cavern: mine entrance, support beams, lamps, rails, loaded cart and floor-specific ore, processing and camp props

Sources: Grab3D Cozy Mining & Resources Kit and Cozy Plants Kit, CC0 1.0. Assets are map-scoped and loaded only for the active scene.


All remaining allow-listed models are now placed in-world as well: the farm uses an egg basket, gate, grain bin and rain barrel; Lavender Vale receives a garden arbor, trellis and hedge. The Farm Stand remains loaded by its existing dedicated scene loader.


## Photorealistic biome ground materials

The active 3D terrain now loads lightweight 1K CC0 PBR color + OpenGL normal maps through a same-origin allow-listed image proxy. The existing locally generated textures remain the immediate fallback if a remote texture is unavailable.

| Biome surface | PBR material | Source |
|---|---|---|
| Farm, village, Sakura and Lavender grasslands | Turf grass color + normal | ambientCG Grass 004 derivative hosted in the RCForge scenery asset pack (CC0) |
| Whisperwood and Moonlake | Mud Forest | Poly Haven, CC0, mirrored by zuujis-cc0 |
| Suncoast, Starlight Island and snowy Frostpeak | Park Sand (Frostpeak uses a cool snow tint) | Poly Haven, CC0, mirrored by zuujis-cc0 |
| Mountain Pass | Rocky Terrain 02 | Poly Haven, CC0, mirrored by zuujis-cc0 |
| Underground caves | Rock Ground 02 | Poly Haven, CC0, mirrored by zuujis-cc0 |
| Dirt paths and Goldenfield paths | Park Dirt / Red Laterite Soil Stones | Poly Haven, CC0, mirrored by zuujis-cc0 |

Textures are loaded only for the active region, use 1K JPEG maps, and keep a procedural local fallback. The proxy accepts fixed texture IDs only, validates JPEG signatures and caps each response at 6 MB.


## CC0 3D biome ground-cover models

Outdoor grass tufts and understory plants are loaded as real GLB models from tevy (all CC0 1.0). The runtime uses pinned v1 LOD1 assets, which are compact enough for mobile; the server exposes them through the existing fixed allow-list `/api/assets/:assetId.glb` proxy and validates GLB signatures. The scene scatters them deterministically on eligible grass tiles only, never on crop, forage, rock, ore, gadget, building or path tiles. Vegetation casts no shadows to reduce GPU cost.

| Runtime asset ID | Model | Placement |
|---|---|---|
| wild-grass-clump | Wild Grass Clump | Farm, village, coast and general meadow edges |
| meadow-grass-patch | Meadow Grass Patch | Dense meadow and lakeside ground cover |
| wildflower-patch | Wildflower Patch | Meadow, Sakura Ridge, Lavender Vale and Goldenfield |
| clover-patch | White Clover Patch | Short meadow borders and garden edges |
| bracken-fern | Bracken Fern | Whisperwood, Moonlake and rocky highland understory |
| male-fern | Male Fern | Deep forest understory |
| bilberry-bush | Bilberry Bush | Forest and lakeside low shrubs |

Pinned model files use `https://tevy.dev/models/<slug>/v1/lod1.glb`. Source model pages: https://tevy.dev/models/grass-clump, https://tevy.dev/models/meadow-grass-patch, https://tevy.dev/models/wildflower-patch, https://tevy.dev/models/clover-patch, https://tevy.dev/models/bracken-fern, https://tevy.dev/models/male-fern, and https://tevy.dev/models/bilberry-bush. tevy documents its GLB files and CC0 licensing at https://tevy.dev/docs.
