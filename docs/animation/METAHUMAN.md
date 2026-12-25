# MetaHuman motion library

The isolated Three.js viewer applies 19 recorded-motion clips to `web/assets/photoreal/mh_player.glb`. Review status applies to this export and these cameras. [Clip manifest](../../web/assets/animation/manifest.json) · [Validation](METAHUMAN-VALIDATION.md) · [Bone ownership](OWNERSHIP.md#metahuman-body-and-face-ownership)

## Inspect the rig

The GLB has separate body and face armature wrappers, each scaled by 0.01. Their skin roots contain independent pelvis and spine chains. The body runs `root → pelvis → spine_01..05 → neck_01..02 → head`, with clavicles branching from `spine_05`. The leg branches run thigh, calf, ankle and ball. Each arm runs clavicle, upper arm, lower arm, wrist and digits. The head skin includes its own shoulder/neck base, face controls, teeth and eyes. The head wrapper root is 0.231 mm above the body wrapper root. The bone map resolves duplicate names within the two roots.

| Bind measurement | Body | Head |
| --- | ---: | ---: |
| Joints | 341 | 874 |
| Primitives | 1 | 9 |
| Weighted joints | 281 | 662 |
| Vertices with 1 / 2 / 3 / 4 influences | 3,948 / 3,314 / 2,520 / 22,552 | 7,335 / 1,738 / 2,178 / 23,374 |

Three.js import weight sums agree with one within `1e-7`. Bind A-pose height is 1.720 m, hip height 0.901 m. Runtime axes are right-handed, +Y up, +Z forward, +X character left. Local rotations are xyzw. Spine offsets run along local +X. Forearm-to-wrist offsets run about +25.94 local X on the left and −25.94 on the right. Knee-to-ankle offsets run about −39.23 local X on the left and +39.23 on the right. A hard-coded left/right Euler sign convention will misapply motion. The bind quaternion and parent basis determine each track.

`hand_l/r`, `foot_l/r` and `ball_l/r` are wrist, ankle and forefoot joint pivots. A grip or equipment socket requires a local placement transform measured for that prop. The body contains 34 joints named for twist, twist correction and corrective roots. Full inventory, raw local axes, parent IDs and bind discrepancies come from `inspect-rig.mjs <GLB> --full`. The export has no animation channels or RigLogic evaluation. Facial expressions, individual finger performance and shoe skinning are outside this validation.

## Rebuild and play

From the repo root, with Node 22+ and a static HTTP server:

```sh
node tools/metahuman-motion/catalog.mjs ../cmu-cache --download --check
node tools/metahuman-motion/inspect-rig.mjs
node tools/metahuman-motion/validate.mjs docs/animation/metahuman-validation.json
node tools/metahuman-motion/export-tracks.mjs ../metahuman-tracks
python -m http.server 8168 --bind 127.0.0.1
```

Open `http://127.0.0.1:8168/web/experiment/animation-inspector.html`. Change clips, scrub, pick a camera, or use quarter-speed playback. Root motion follows the recorded pelvis path. The in-place variant is suitable for external translation and keeps vertical motion and recorded turning. The optional crossfade demonstrates walk to jog with matched phases. Other blend pairs remain exploratory.

Canonical JSON stores model-basis quaternion deltas from a calibrated CMU T-pose and a translation curve expressed in source leg lengths. The target adapter derives virtual bind alignment from target limb directions, scales translation with target thigh-plus-calf length, and reconstructs local rotations against each posed parent. A character instance should be baked in its neutral placement on a Y=0 floor. Place the resulting visual under an external simulation node after baking.

`export-tracks.mjs` produces two geometry-free track sets per clip, keyed by armature and original joint name. It also accepts a target GLB and compatible mapping JSON. For Godot, resolve both Skeleton3D armatures by original names and convert target-local absolute transforms into the imported bones' pose convention. Preserve the wrapper scale or account for it during import. Use linear translation and shortest-path quaternion interpolation. The canonical files are the reusable source for future target adapters. A native Godot adapter and a second physique remain unverified.

## Motion provenance

The included trials use the CMU Graphics Lab captures through a pinned Bruce Hahn BVH conversion. The importer hashes the source bytes and catalog and excludes the inserted calibration sample. The manifest records source IDs, inclusive row ranges, mirroring and the conversion's nominal 120 Hz playback rate. The speed measurements use that clock. Original acquisition rates remain unverified for each newly selected trial. The terms allow incorporation into products and prohibit direct resale of the data, including converted data. [CMU terms](https://mocap.cs.cmu.edu/) · [Pinned conversion](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt)

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The repo's [existing QB CMU windows](../../assets/motion/qb/cmu/README.md) are candidates for the later throwing pass. The existing Saturday motions target its own presentation rig. Other candidates reviewed were [100STYLE](https://www.ianxmason.com/100style/) under CC BY 4.0 and [Bandai Namco Research Motiondataset](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset) under its noncommercial dataset terms. The motion library uses only CMU.
