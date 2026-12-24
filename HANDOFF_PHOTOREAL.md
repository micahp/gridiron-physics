# **Codex Handoff — Photorealistic Gridiron Player Pipeline**

## **Objective**

Create a photorealistic, rigged American football player rendered in Three.js, eventually supporting full 22-player NFL tracking-data replays using Big Data Bowl data.

Do not reuse our existing Gridiron player models.

## **Target pipeline**

Adapt Ilker (@ailker)’s soccer simulation workflow:

| Component           | Original pipeline | Our implementation                          |
| ------------------- | ----------------- | ------------------------------------------- |
| Body reconstruction | SAM 3D Body       | Evaluate SAM 3D Body                        |
| Human geometry      | MetaHuman         | MetaHuman                                   |
| Reference imagery   | Nano Banana       | AI-generated equipment references           |
| Equipment geometry  | Seed3D            | TRELLIS.2                                   |
| Skin materials      | PBR textures      | MetaHuman textures                          |
| Clothing            | Cloth simulation  | Blender cloth simulation and skin weighting |
| Rendering           | Original renderer | Three.js                                    |

## **Completed experiments**

- Successfully generated a complete football player using TRELLIS.2, but the fused mesh was unsuitable for independent equipment customization and animation.
- Pivoted to modular asset generation.
- Successfully generated two independent equipment meshes using the [TRELLIS.2 CUDA Hugging Face Space](https://huggingface.co/spaces/suvadityamuk/trellis2-cuda?utm_source=chatgpt.com).
- Rendered and visually inspected both meshes in Three.js.

| Asset                 | Triangles | Status                               |
| --------------------- | --------- | ------------------------------------ |
| Helmet                | 98,274    | Generated; geometry cleanup required |
| Cleat                 | 94,745    | Generated                            |
| Padded jersey         | —         | Reference generated                  |
| Football pants        | —         | Reference generated                  |
| MetaHuman body        | —         | Pending                              |
| Rigging and animation | —         | Pending                              |

### **Artifacts**

[Modular equipment package]\(https\://chatgpt.com/library?file_id=libfile_fde3_f-ea06ac6403008191bdca5c0db799c6c7_7716e5bbb8248191824289c1e2413db4&account_id=personal&utm_source=chatgpt.com)

[Three.js render comparison]\(https\://chatgpt.com/library?file_id=libfile_fde3_f-def5f68ba1c8819191f1a4eb1ded1ca8_7716e5bbb8248191824289c1e2413db4&account_id=personal&utm_source=chatgpt.com)

The package contains GLB assets, reference images, an interactive Three.js viewer and mesh statistics.

## **Hardware and cost constraints**

- NVIDIA RTX 2060, 6 GB VRAM
- 32 GB system RAM
- No available fal.ai credits
- Hugging Face ZeroGPU free quota exhausted during jersey generation
- Prefer free or inexpensive compute
- RunPod or Vast.ai are fallback options

MetaHuman Creator recommends 8 GB VRAM and 32 GB system RAM. Attempt local execution before renting GPU compute.

## **Next implementation steps**

1\. **MetaHuman**

- Install and test MetaHuman Creator locally.
- Create an athletic wide receiver physique.
- Export skeletal geometry, skeleton and skin textures.
- Preserve anatomical proportions and deformation quality.

2\. **Equipment**

- Complete TRELLIS.2 generation for the padded jersey and football pants.
- Generate gloves if necessary.
- Correct helmet geometry artifacts.
- Inspect topology and hollow interiors.
- Establish real-world dimensions.

3\. **Rigging**

- Use the MetaHuman skeleton as the canonical rig.
- Attach rigid equipment to appropriate bones.
- Transfer skin weights to deformable garments.
- Prevent body penetration and equipment clipping.
- Retarget animation clips.

4\. **Three.js**

- Export the assembled character as GLB.
- Preserve PBR materials, textures, skeleton and animation clips.
- Implement physically based lighting and shadows.
- Validate idle, sprinting, cutting and catching animations.

5\. **Optimization**

- Establish the visual quality baseline before optimization.
- Generate LODs.
- Evaluate texture compression and GPU memory consumption.
- Benchmark 22 simultaneous animated players.

## **Acceptance criteria**

- Photorealistic human anatomy and skin.
- Recognizable, geometrically accurate football equipment.
- No visibly fused equipment or limbs.
- Natural athletic movement without significant clipping or foot sliding.
- Equipment remains correctly positioned during animation.
- Actual Three.js runtime footage demonstrating the assembled player.
- Eventually, acceptable rendering performance for a complete football play.

## **Important engineering constraints**

- Review `AGENTS.md` and existing specifications before modifying Gridiron.
- Keep this experiment isolated from the existing renderer until validated.
- Do not substitute procedural geometry for the requested character-generation pipeline.
- Do not install unreviewed third-party agent skills.
- Independently inspect external packages before executing them.
- Do not mistake a successfully generated mesh for a production-ready animated character.

**The immediate milestone is one photorealistic, fully equipped football player running naturally in Three.js. Do not expand scope to stadiums or full gameplay until that milestone is visually validated.**