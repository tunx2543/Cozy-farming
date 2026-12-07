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
