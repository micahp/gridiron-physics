# American Football Player asset

- **Creator**: Hikky, via BlendSwap
- **Original asset**: [American Football Player, BlendSwap #93542](https://blendswap.com/blend/22654)
- **License**: [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) (CC BY 3.0)
- **Source**: `FOOTBALL_PLAYER.blend` (Blender 2.79) with textures, supplied in the original BlendSwap download
- **Derivative asset**: `football-player-rigged.glb`
- **Changes**: Geometry, per-material primitives, UV coordinates, 56-bone rig, four-influence-per-vertex linear-blend skinning, and available diffuse/color images extracted into glTF 2.0. Large textures downsampled to at most 1024 px. Blender-authored animation clips are **not** included; intended for Gridiron Physics procedural POSE animation driver.
- **Conversion**: Custom Blender 2.79 SDNA extraction, **not** the official Blender glTF exporter. Test rig retargeting and materials in the viewer before replacing the fallback.

## Modifications (Gridiron Physics, 2026-11-09)

`football-player-rigged-animated.glb` is built from the asset above by `scripts/build_football_player.py` (Blender 5.2):

- **Arms lengthened 30%** (upper arm and forearm), baked into the mesh and rest pose, so a player can reach the ground in a three-point stance and reach a handoff.
- **Initial twelve football clips authored for this rig** (`FB_*`: three stance types, pass and run block, tackle wrap, carrier struggle, tackled fall, left/right handoff give and take). They are keyed by where each bone points, with two-bone IK for hands and automatic foot grounding, and are original work.
- **Arms held off the body** in the stock locomotion and idle clips (the retargeted mocap hung them against the hips).
- The original atlas is repainted for older models by `web/rigged-player.js`.
- The 49 stock clips are the Mixamo mocap clips retargeted earlier; see `football-player-rigged-animated.manifest.json`. Clip list and build details: `football-player-build.manifest.json`.

Attribution: **"American Football Player" by Hikky, licensed CC BY 3.0, via BlendSwap.**

See `FOOTBALL_PLAYER_SOURCE_LICENSE.html` for the original download's license notice.

## WR84 modular revision

The animated GLB now combines the WR84 adaptation of Hikky’s player with the
56-joint, longer-arm rig at b7d750b845064833c4e718b0f0368282725f00c4.
WR84 contributes the projected clothing, gloves, cleats, revised head and a
removable helmet rigidly attached to spine.006. The original stock GLB remains
available. The motion set contains 49 imported and 29 authored clips listed in
football-player-build.manifest.json. The earlier animation manifest covers only
the imports. The standalone model wears 84. The viewer uses wr84-kit.js to
apply team colors and roster numbers.

The Blender build script generates the underlying motion donor. Running that
script alone on the old input would restore the old appearance. Keep this GLB
as the skin source when updating motions. The assembly used the donor hierarchy,
inverse binds, sampler data and channels. For each WR84 influence, transform the
vertex into the stock joint frame, scale local Y by 1.3 on upper arms and
forearms only, then apply the corresponding donor joint’s bind transform.
Sum by skin weight and remap joint indices by name. The helmet keeps its own
head-relative transform. No corrective animation pass was added.

[Matched controller poses](../../docs/animation/wr84-comparison.jpg) show the
original above WR84. The columns are stance, sprint, high catch, run block
and wrap at frames 15, 32, 50, 87 and 110 of a 30 Hz synthetic sequence.
Blender renders use the embedded materials and Three.js controller transforms.
These poses do not establish ball contact, opponent interaction or browser
performance. Run `node --test test/rigged-animation-assets.mjs test/wr84.mjs`
for asset and roster checks.
