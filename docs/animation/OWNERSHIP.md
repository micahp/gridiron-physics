# Animation ownership — isolated QB CMU prototype

Physical root position/heading, ball, possession and outcomes: existing immutable trace. Renderer.draw alone consumes these. No motion-library writes to physics.
 
| Layer | Owns | When |
|---|---|---|
| applyReplayPose | Base limb rotations, torso/body tilt and vertical offset, head/feet neutral | Every render; clears all axes so seeking is independent |
| Existing coordinated mode | Throwing-side shoulder/elbow | Existing recorded anchor path; unchanged |
| CMU candidate | Body yaw, torso rotation, both hip/knee and arm chains, foot orientation, helmet pivot | Explicit lab mode; planted feasible release only; source-driven relative limb directions |
| CMU grounding | Presentation body Y only | Candidate clip active; lowest shoe corner on turf |
| Bounded IK | Throwing-side shoulder/elbow only | Held/release sample, after CMU; 0.12 m maximum accepted wrist displacement; rejects worse gap or larger displacement |
| Recovery | CMU source through follow-through, then blends to base | No post-release ball chasing |

The simplified existing rig has no independent pelvis translation, clavicle, wrist articulation or anatomical ankle pivot. Retargeting uses observed segment directions, not an assertion of recovered twist. Shoe orientation is an approximation on existing shoe mesh; no horizontal foot pin. Head uses source orientation relative to conversion T-pose. Physical release frame drives timing; source wrist-speed peak is an estimate, not observed ball release. CMU mode is unavailable for moving, retreating, no-release or ordinary replay records. No default behavior or production pin change.

## Contact A/B witness (research only)
The exact packed native pass replay supplies timestamped contest contact. Base pose owns all joints first; the existing recorded-contact swat adjusts the contacted defender's shoulder/elbow parameters only during its 65 ms lead / 160 ms recovery window. No CMU throw layer is enabled on these native contact witnesses. Body tips have no authored swat. Physical root, ball and possession remain engine-owned. Neither the swat nor its geometric contact is calibrated.
