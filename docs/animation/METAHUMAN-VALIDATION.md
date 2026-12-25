# MetaHuman motion review

[Rendered review](metahuman-motion-review.mp4) · [Landing at the same frame before and after IK](metahuman-landing-contact.jpg) · [Per-clip measurements](metahuman-validation.json) · [Rig and build instructions](METAHUMAN.md)

The 42-second silent capture uses Three.js and the textured source MetaHuman, with the front, side and rear cameras referenced to the clip's starting heading. It shows all 19 entries at recorded speed, followed by quarter-speed footage and a walk-to-jog fade. The source GLB is pinned in validation to SHA-256 `624f7065bddc8aff3a43a99e1443726c16408b3df8ca6cdd6172016d9e17d20d`.

| Footage | Time | Observations |
| --- | ---: | --- |
| Walk and jog | 1.75–3.75 s | Walk shows a heel-leading swing and a toe-off. Jog adds aerial intervals and tighter arm swing. The trailing walking forefoot still drifts. |
| Stops, back steps and shuffles | 5.71–12.29 s | Stop finishes with the subject looking sideways. Quick backward steps rotate away from the starting direction and keep a visible foot glide. Defensive shuffles keep the hips low and visibly travel sideways. |
| Fast run, quarter speed | 23.50–25.88 s | Knees flex through swing, arms counter-swing and the head remains stable. The hands sometimes curl inward near the waist. |
| Turns, quarter speed | 25.88–37.79 s | The loaded knee bends as the hips rotate. The exit direction changes by roughly a right angle over several steps. Toe drift persists while the body arcs through the turn. |
| Jump and landing, quarter speed | 37.79–41.25 s | The side view shows toe-off, flight and knee/hip flexion at landing. The neck extends as the actor looks up. One forefoot remains tipped up during part of the recovery. |
| Phase-matched crossfade | 41.25–42.17 s | The 200 ms fade keeps the initial support leg through the change into the jog. The end plays the continuing jog. |

## Measurements

Bare-foot heel/toe regions are selected from the actual bind mesh and sampled through Three.js skinning at the BVH header's 120 Hz. Drift is the largest planar excursion from a window's first sample while a region stays within 22 mm of the floor for at least five samples. This screen can include rollover and pivot as well as slide. Heel/toe order is derived from region heights. The regions are proxies for surface contact, and no force measurement is available.

- The deepest sampled region was 31.7 mm below the floor before IK and 2.1 mm after. Actual ankle displacement stayed within 35 mm. Large low-toe excursions remain on the walk (140 mm), backward steps (246 mm), turn in place (161 mm) and running 90-degree turn (83 mm).
- The walk advances 0.958 m per 1.067 s cycle, and the jog 2.198 m per 0.808 s cycle. Their mean path speeds are 0.90 and 2.72 m/s. The fast-run trial peaks at 5.30 m/s over a 100 ms window. It serves as a fast-run proxy for sprinting. The nominal 45-degree clips exit at +46° and −47° relative to the starting body heading. The mirrored 90-degree pair exits at ±94°.
- At the fast run the left knee spans 13–83° and left elbow 92–134° of flexion. In the landing the left knee spans 16–66°. These are unsigned joint angles. The JSON also records knee direction relative to the hips, shoulder excursion, wrist and head step sizes, chest excursion, hip heading and foot geometry. Those measurements do not certify twist or joint alignment.
- Maximum separation between corresponding body and face followers was 1.35 mm. The largest sampled joint step during the matched walk-to-jog fade dropped from 12.63° to 4.75° per 120 Hz sample, and the lowest sole went from −44.2 mm to +0.7 mm.
- Both jump clips share source frame 273 and the same pelvis and heading reference. The source endpoint is checked before contact correction. The four loop poses close in-place. Runtime speed matching and blends between arbitrary clips require separate validation.

All clips remain review candidates. For release, the current blockers are visible contact drift, a top-speed sprint take, sharper planted cuts, a true athletic backpedal and held crouch, equipment skinning, and a second confirmed physique. The clip-baking path has been exercised for this MetaHuman only. The rendered body has no equipment. Shoulder contours flatten on some raised-arm samples with bind-local twist and corrective children. Finger motion and ball interaction have no validation.

Sports production is gated on core motion acceptance. The next source inventory includes CMU `143_22` for football catch/throw, `102_22–29` and `06_02–15` for basketball defense and dribbling, `124_03–06` and `15_12` for shots, layups and passing, `143_18–19` for sit/stand, and `79_34–35` for fishing. Those entries are catalog candidates. Receiver releases, routes, carrying, blocking, rebounds, gesture, celebration and fishing retrieval still need action-specific windows and contact review.

To reproduce the video with Chromium and FFmpeg on PATH:

```sh
node tools/metahuman-motion/capture.mjs "/path/to/chrome" ../metahuman-review
node tools/metahuman-motion/capture.mjs "/path/to/chrome" ../metahuman-pre-ik --raw walk sprint cut-left-90 land
```
