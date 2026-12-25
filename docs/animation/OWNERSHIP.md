# Saturday character ownership

The isolated [MetaHuman motion library](METAHUMAN.md) has its own contract below. Saturday uses the separate rig and playback paths described in the following sections.

Saturday uses the football action library from the rigged animation branch at b7d750b845064833c4e718b0f0368282725f00c4. The athlete mesh is original. No stock character or external mocap is needed. This path is opt-in. Film Room and Autonomous retain their current models, pose sampler and CMU options.

| Stage | Authority | Limits |
|---|---|---|
| Replay sample | The shared renderer sets the field position, heading and ball from the simulation. | No animation writes a world trace, possession, score, spot or time. |
| Clip | Stance, gait, blocking, handoff, throw, catch, wrap and fall tracks supply pelvis, spine, chest, neck, head, both shoulders, elbows, wrists, hips, knees and ankles. | Distance advances gait. The foot-path solver belongs to the original walk, shuffle and backpedal clips. Saturday may retarget pelvis depth in local clip space. |
| Blend | The action selector crossfades the previous local joint angles into the next. Ball actions can take the upper body while a running gait retains hips and legs. | A catch is a transition, even if pose 5 persists. A throw follows a witnessed release. Contact and down take precedence. |
| Skin | Forward kinematics drives one palette of joint matrices per player. Head owns the whole helmet. Wrists own gloves. Chest owns shoulder caps and player numbers. | One vertical grounding offset for the whole character. Saturday alone separates posed equipment after sampling. Both legs bend back to their sampled cleats within reach. |

## Saturday contact

At 3436c78 the default Inside Zone right against Man (21) crossed the line in stance3. At frame 3 O.LG and D.LDT still intersected through the helmet shells with 0.110 yards of engine clearance. Keep the original clip library intact. The Saturday playback layer owns stance depth, interrupted fades and equipment clearance. The shared renderer owns field roots. Resolve equipment before attaching the held ball. Hands and forearms can engage.

## Interaction limits

A block starts on the engine's block state, reaches forward along the player's heading, and releases on disengagement. A wrap starts on contact, using the defender's wrap and the carrier's protected-ball action. A recorded down allows the fall to finish visually after the whistle. No joint pulls the opponent. The handoff and catch target the recorded possession change and recover to a carry or free run. All of these use zero hand or ball correction, except the snap exchange below. Mismatches can remain visible, especially on fast passes, contested catches and tackles. This does not certify hand contact or a synchronized pair solve.

## Snap exchange

The engine now starts every play with the ball in the center's hands and moves it to the QB through `CENTER_EXCHANGE` in `engine/autonomous/scrimmage-mechanics.js`: a 0.10-second hand-to-hand exchange under center, a short swept toss in shotgun. Saturday shows the same chain. The center sets in `snapStance` (authored over the ball, not the three-point stance) and the QB under center sets in `underCenter`.

`motion/playback.js` owns the only hand correction. While the record says the center holds the ball, his right knuckle point reaches for the drawn ball with a damped least-squares solve over shoulder flexion, abduction, twist and elbow, within fixed joint limits. After the release the correction fades over 0.12 seconds from the last held spot. The QB's hands reach the engine's exchange point (center pose plus `CENTER_EXCHANGE.under_center.end`) only while he is in `underCenter` and before he holds the ball. Nothing writes back to the recording.

`motion/contact.js` skips the O.QB and O.C pair while the QB is under center, because the horizontal separating axis cannot see that the QB's hands sit below the center's seat. `settleExchange` in `motion/playback.js` then re-solves both players' arms after any contact shift, so a guard or back pushing the QB does not pull his hands off the exchange. Two contact rules changed with this work. A player in `fallFwd`, `fallBack` or `dive` is shifted rigidly, legs included, instead of replanting cleats under a falling body. Otherwise the horizontal shift is shortened so every planted ankle stays within leg reach of the moved hip.

Run `node test/saturday-snap-hands.mjs`. It draws Inside Zone (21), Power O (5), Slant Flat (21) and Curls (9) both ways through frame 90 exactly as `SaturdayRenderer.draw` does. It requires the center's right knuckle within 0.15 m of the drawn ball while he holds it, the QB's hands within 0.08 m of the exchange point, at least 0.01 m between the QB's and center's equipment on frame zero, and an unchanged recording. On the commit that added it: center 0.079–0.081 m, QB hands 0.019–0.053 m, clearance 0.041 m. Film Room and play.html still use the shared sampler, so their center hands are not placed on the ball.

## Evidence and remaining defects

Run `node test/saturday-athletes.mjs`. In the Slants versus man recording (seed 21, user throws to WR1 after 0.74 seconds), the receiver acquires the ball on frame 57. At frame 93 the old sampler still returns 2.8 radians of forward shoulder rotation. Frame 196 starts the wrap. The first failure is the interpretation of a persistent catch flag as an indefinitely held reach. The new controller uses the onset for a 0.30-second catch, then samples the carry cycle. At frame 93 the new right shoulder flexion is 0.279 radians before and after blending.

The test compares the original and new pose selections, prints local angles, forward kinematics and the skinned glove vertex at selected frames, and compares streamed poses with seeks across all 22 players. It also checks a kick beginning on frame zero. The same-camera screenshots use a 29-degree vertical field of view looking at the receiver from a sideline offset of 4.92 yards, 1 yard ahead and 1.37 yards above the turf.

Held-ball presentation attaches the visible prop to the recorded holder's hand or forearm during a carry or exchange. The simulation ball, camera target and airborne ball remain authoritative. Release and catch cues can be late by a frame or more. Quick direction changes may slide, and the wider silhouettes can overlap during a block or tackle. The placekick follow-through also stands in for punts. Performance and touch response on physical phones remain unmeasured.

## Reproduce Saturday equipment contact

Run `node test/saturday-contact.mjs --matrix --trace > contact.jsonl`. Copy just this test into a clean 3436c78 checkout to see the original failure. Each nearby pair has two arrays in the order ID, sampled action, field x and z in yards, facing in radians. The clearance is centre distance less both physics radii converted to yards. The final record summarizes the sweep. The test intersects triangle edges with the other surface in both directions after posing and scaling the rigid skin. It checks shell, facemask rods, shoulder caps and sleeves, neck, trunk and pelvis. Gloves and forearms are allowed to engage.

The worker sends frame zero in `web/saturday/live.js` and starts the stream at one. The ready handler in `web/saturday/app.js` creates the recording. `Renderer.draw` in `web/render.js` places and turns each group. Saturday samples joints in `motion/playback.js` and separates posed equipment in `motion/contact.js` before placing a held ball. No separate walk-to-line recording exists. The visible set is a breathing stance on frame zero. Three-point hips originally sat at the engine anchor, letting opposing heads extend past each other. At the snap a brief intermediate gait could also discard the unfinished rise. Preserve the interrupted blend and use a low first step.

Austin vs Houston, seed 21, no user input. For all 6 calls against 4 defenses both ways, sample 8 times over the 2.4-second stance and frames 1–15 at 30 Hz. Continue Inside Zone against Man and Slants against Zone in both directions through the whistle and five fall samples. Counts are pair samples with at least one crossing.

| Phase | 3436c78 | Corrected |
|---|---:|---:|
| Ready and hold | 1,664 | 0 |
| First half second | 3,388 | 0 |
| Remaining live and fall samples | 2,317 | 0 |

The 59,139 nearby pair samples include 486 block/block and 28 protect/wrap samples within one yard. Both runs hash to `59f517e749858be81822f660b63f191a79091a4e4f40ab019d0f7293516508da` over recorded frames, terminal results and events. The largest contact adjustment at an ankle was 0.00277 m in unscaled rig space and zero while set. This measures the adjustment to a sampled clip, not how far the clip steps.

Separately, 546 pair samples had circle clearance below −0.00001 yd. The deepest was O.C vs D.RDT, reversed Inside Zone/Man frame 21, −0.004075 yd. These samples include repeated poses at the same simulation time. No radius or shared physics change. Projecting equipment onto a horizontal separating axis is conservative. Crowded and downed players can brace farther apart than necessary. This sweep does not certify other seeds, continuous time between samples, hand placement, or lower-limb clearance.

## MetaHuman body and face ownership

All current MetaHuman actions use this order. The name map resolves original names within each armature. Blender/glTF names may repeat and Three.js sanitizes some loaded names.

| Stage | Owner and writes |
| --- | --- |
| Character | Source GLB supplies hierarchy, rest translations, scales, inverse binds and skin weights. Both armature wrapper transforms stay at bind. |
| Recorded clip | CMU supplies canonical joint rotations and pelvis translation. Import calibration, optional mirroring and loop seam closing run offline in canonical space. |
| Retarget | Body writes local rotations for the 23 mapped joints and the pelvis translation. Unmapped spine links inherit motion from their parents at fixed local rest rotations. Face copies rigid motion for the pelvis and applies bind-relative orientation offsets for 13 body followers. Facial expression bones, fingers, twists and corrective children retain bind-local transforms and inherit their parents. |
| Ground and contact | One vertical registration per clip family. Per-foot correction takes a root-motion-space heel/toe trace and can adjust thigh, calf and ankle local rotations. It preserves the sampled global ankle orientation and observed knee pole. Requested ankle displacement is bounded by 35 mm and each thigh/calf swing by 12°. No other chain is written. |
| Playback | Three.js mixes the resulting local tracks in the inspection viewer. In-place retains pelvis height and removes recorded horizontal travel. Clip yaw is retained. The phase-matched walk-to-jog preview has a 200 ms fade. |
| Simulation | Any game adapter owns entity position, facing, physics contacts, events, and outcomes. Root-motion preview is a visual diagnostic. A game using in-place motion supplies its own translation and reconciles entity heading with clip yaw. |
