# Photoreal Player Pipeline

Isolated experiment branch (`feat/photoreal-player`). Nothing here is loaded by
`week7.html`, `autonomous.html`, or any production renderer. Do not merge into
`main` until the acceptance milestone is visually validated.

Goal: one photorealistic, fully equipped football player running naturally in
Three.js. No stadiums, no full gameplay, until that milestone is validated.

## Pipeline (adapted from Ilker @ailker's soccer workflow)

| Component           | Original pipeline | Our implementation                          | Status |
| ------------------- | ----------------- | --------------------------------------------- | ------ |
| Body reconstruction | SAM 3D Body       | Evaluate SAM 3D Body                          | pending |
| Human geometry      | MetaHuman         | MetaHuman Creator inside UE 5.9 (`E:/Epic Games/GridironMeta`) | done — rig + textures + build |
| Reference imagery   | Nano Banana       | AI-generated equipment references             | helmet + cleat references done |
| Equipment geometry  | Seed3D            | TRELLIS.2                                     | helmet, cleat generated |
| Skin materials      | PBR textures      | MetaHuman textures                            | pending |
| Clothing            | Cloth simulation  | Blender cloth simulation and skin weighting   | pending |
| Rendering           | Original renderer | Three.js                                      | viewer built (`web/experiment/photoreal.html`) |

## What exists in this branch

- `web/experiment/photoreal.html` + `photoreal.js` — standalone Three.js viewer:
  drag-and-drop GLB loading, PBR key/fill/rim lighting, soft shadows, orbit
  camera, per-file stat cards (triangle counts, bounding boxes in meters,
  real-world scale verdicts, non-manifold edge counts). Grid/shadow/wireframe/
  backface toggles for hollow-interior inspection.
- `web/vendor/GLTFLoader.js` — official three r160 addon, matching the vendored
  `three.module.js` revision.
- `tools/inspect_glb.py` — dependency-free GLB inspector: triangle counts,
  accessor bounding boxes, scale checks against real-world equipment targets,
  non-manifold edge heuristic on the largest primitive, Draco detection.

Serve and open:

```bash
python -m http.server 8162 --bind 127.0.0.1
# open http://127.0.0.1:8162/web/experiment/photoreal.html
# drop the generated helmet/cleat GLBs onto the page
```

## Asset status

| Asset                 | Triangles | Status                               |
| --------------------- | --------- | ------------------------------------ |
| Helmet                | 98,274    | Generated; geometry cleanup required |
| Cleat                 | 94,745    | Generated                            |
| Padded jersey         | —         | Reference generated                  |
| Football pants        | —         | Reference generated                  |
| MetaHuman body        | 124,910   | Built, rigged (341-body / 874-head bones), textured — `web/assets/photoreal/mh_player.glb` |
| Rigging and animation | —         | Skeleton + skin weights done; no clips yet |

## MetaHuman build (UE 5.9, local) — what was done

Project `E:/Epic Games/GridironMeta`, asset `/Game/MetaHumans/MH_Player`
(MetaHumanCharacter, default female preset — needs a custom wide-receiver sculpt).

1. **Sign in** — Editor menu `MetaHuman Character > Authentication` → OK, then the
   browser opens the Epic "Face Mesh Consent" page → ACCEPT → "Continue on this
   device" → CONFIRM. Log shows `LogMetaHumanAuth: User name is gppls`. Without
   this the cloud auto-rig (`mh-uemhc-autorig-service.../v1/autorigs`) 401s and
   `request_auto_rigging` hangs forever.
2. **Rig** — Creator panel `Create Joints Only Rig` → `Auto-Rigging finished in
   145.8 seconds`. Then `Download Texture Sources` (body + face, 11 s).
3. **Save** — `File > Save` (Ctrl+S via synthetic input did NOT save; the Slate
   window ignores injected keystrokes → click the menu).
4. **Build (headless Python)** — `build_mh11.py`:
   `try_add_object_to_edit` → `can_build_meta_human` → `build_meta_human` with
   `MetaHumanCharacterEditorBuildParameters(pipeline_type=CINEMATIC,
   pipeline_quality=LOW, name_override="MH_Player")` → wait for
   `/Game/MetaHumans/Unpacked/MH_Player/` → `export_geometry` → save every asset.
   Do **not** set `absolute_build_path`: it trips "Root Directory in the Assembly
   settings must be set to a valid directory". Output: `/Game/MetaHumans/Unpacked/`
   (materials, baked VT textures, physics assets) + `/Game/MetaHumans/Export/`
   `MH_Player_Body`, `MH_Player_Head`, `MH_Player_FullBody` skeletal meshes.
5. **FBX + textures out** — `export_mh1.py` (`unreal.Exporter.run_asset_export_task`
   with `FbxExportOption`; texture PNGs via the same task). → `Exports/*.fbx`,
   `Exports/tex/*.png`. `MH_Player_FullBody.fbx` is ONE material slot (unusable
   for texturing); use Body + Head separately. Head carries 15 material slots:
   head, teeth, saliva, eyeLeft, eyeRight, eyeshell, eyelashes, eyeEdge, cartilage.
6. **Blender GLB assembly** — import Body.fbx + Head.fbx, rebuild materials:
   body BC/N, head BC/N, teeth, eyes = sclera+iris composited into one eye map
   (both textures are circular planar maps 1:1), cornea alpha 0.08, eyelash
   cards alpha 0.02 (UE hair-card shader not reproduced), export GLB.
   Result: 124,910 tris, 66,959 verts, 10 meshes, 341-bone body skeleton +
   874-bone head skeleton (share names, separate armatures).
7. Textures for the GLB were downscaled to 2048 (originals 4k/8k at `Exports/tex`).

Viewer notes: skinned meshes report bind-pose bounds (0.33 m), so `fitCamera`
expands the Box3 with skeleton bone positions. Loading `mh_player.glb` via the
file input works; the model is in A-pose with no animation clips yet.

The generated GLBs currently live only in the ChatGPT library package. Put them
in `web/assets/photoreal/` (gitignored until cleaned up — large generated
blobs should not be committed casually) and load them in the viewer.

## TODO, in order

1. **MetaHuman (blocked on local install)**
   - Install MetaHuman Creator locally (recommends 8 GB VRAM; host has 6 GB —
     attempt before renting anything).
   - Athletic wide receiver physique; export skeletal geometry, skeleton, skin
     textures. Preserve proportions and deformation quality.
2. **Equipment (blocked on TRELLIS.2 quota)**
   - Generate padded jersey and football pants (gloves if needed) — HuggingFace
     ZeroGPU free quota exhausted; wait for reset or rent minimal GPU.
   - Clean helmet geometry artifacts; verify hollow interior; set real-world
     dimensions (`tools/inspect_glb.py` flags scale drift automatically).
3. **Rigging**
   - MetaHuman skeleton is the canonical rig. Rigid-attach equipment to bones;
     transfer skin weights to deformable garments in Blender.
   - No body penetration or equipment clipping; retarget animation clips.
4. **Three.js integration**
   - Export assembled character as GLB with PBR materials, skeleton, clips.
   - Validate idle, sprint, cut, catch animations in the viewer first, then in
     an isolated page that reuses nothing from `web/render.js`.
5. **Optimization (only after quality is validated)**
   - LODs, texture compression, GPU memory budget, 22-player benchmark.
   - Viewer stat cards warn automatically when per-asset triangle budget
     threatens the 22-player target (~870k tris total is the current rigged
     build's full-scene budget).

## Constraints carried from the handoff

- Do not substitute procedural geometry for the generation pipeline.
- Do not reuse the existing Gridiron player models or renderer paths.
- A successfully generated mesh is not a production-ready animated character.
