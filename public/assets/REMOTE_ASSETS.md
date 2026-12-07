# Remote 3D assets

## Farm Stand

- Source: https://grab3d.com/models/buildings/farm-stand/
- Runtime GLB: https://grab3d.com/dl/farm-stand/farm-stand.glb
- Format: GLB (PBR textures embedded)
- Licence: CC0 — free for personal and commercial use, no attribution required
- Runtime: loaded with Three.js GLTFLoader in the meadow map at the shipping-bin location
- Fallback: the existing local shipping-bin model remains visible if the remote host, network, or CORS request fails

The model is streamed from the publisher's public endpoint; it is not copied into this repository. The endpoint is therefore an external runtime dependency.
