# Cozy Farming 3D Models

These are original, editable Wavefront OBJ meshes with a shared MTL material library.
They are actual polygonal 3D geometry, not screenshots or flat sprites. The renderer also builds articulated procedural actors for live walking motion.

## Included
- `farmer_lowpoly.obj`: stylized farmer character, origin at feet, approximately 1.8 units tall.
- `farmhouse_lowpoly.obj`: meadow farmhouse with gabled roof, door, and front windows.
- `chicken_lowpoly.obj`: stylized chicken animal mesh.
- `cozy_farm.mtl`: shared warm, cozy material palette.

## Coordinate convention
Y is up. Models face toward negative Z. OBJ files can be imported by Blender, Three.js OBJLoader, or other Wavefront-compatible tools.

## Current scope
These are first-pass low-poly meshes for the playable 3D scene. The outdoor farmer, villagers, and remote players are assembled from animated 3D body segments at runtime; the OBJ farmer is retained for model-based use. The cabin interior is assembled as a separate in-renderer scene. Full skeletal rigs, UV texture maps, detailed sculpting, and production LODs remain follow-up art tasks.
