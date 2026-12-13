# Saturday character ownership

Saturday uses the football action library from the rigged animation branch at b7d750b845064833c4e718b0f0368282725f00c4. The athlete mesh is original. No stock character or external mocap is needed. This path is opt-in. Film Room and Autonomous retain their current models, pose sampler and CMU options.

| Stage | Authority | Limits |
|---|---|---|
| Replay sample | The shared renderer sets the field position, heading and ball from the simulation. | No animation writes a world trace, possession, score, spot or time. |
| Clip | Stance, gait, blocking, handoff, throw, catch, wrap and fall tracks supply pelvis, spine, chest, neck, head, both shoulders, elbows, wrists, hips, knees and ankles. | Distance advances gait. The foot-path solver belongs to the original walk, shuffle and backpedal clips. No live IK. |
| Blend | The action selector crossfades the previous local joint angles into the next. Ball actions can take the upper body while a running gait retains hips and legs. | A catch is a transition, even if pose 5 persists. A throw follows a witnessed release. Contact and down take precedence. |
| Skin | Forward kinematics drives one palette of joint matrices per player. Head owns the whole helmet. Wrists own gloves. Chest owns shoulder caps and player numbers. | One vertical grounding offset for the whole character. No lateral body correction or foot pin. |

## Interaction limits

A block starts on the engine's block state, reaches forward along the player's heading, and releases on disengagement. A wrap starts on contact, using the defender's wrap and the carrier's protected-ball action. A recorded down allows the fall to finish visually after the whistle. No joint pulls the opponent. The handoff and catch target the recorded possession change and recover to a carry or free run. All of these use zero hand or ball correction. Mismatches can remain visible, especially on fast passes, contested catches and tackles. This does not certify hand contact or a synchronized pair solve.

## Evidence and remaining defects

Run `node test/saturday-athletes.mjs`. In the Slants versus man recording (seed 21, user throws to WR1 after 0.74 seconds), the receiver acquires the ball on frame 57. At frame 93 the old sampler still returns 2.8 radians of forward shoulder rotation. Frame 196 starts the wrap. The first failure is the interpretation of a persistent catch flag as an indefinitely held reach. The new controller uses the onset for a 0.30-second catch, then samples the carry cycle. At frame 93 the new right shoulder flexion is 0.279 radians before and after blending.

The test compares the original and new pose selections, prints local angles, forward kinematics and the skinned glove vertex at selected frames, and compares streamed poses with seeks across all 22 players. It also checks a kick beginning on frame zero. The same-camera screenshots use a 29-degree vertical field of view looking at the receiver from a sideline offset of 4.92 yards, 1 yard ahead and 1.37 yards above the turf.

Held-ball presentation attaches the visible prop to the recorded holder's hand or forearm during a carry or exchange. The simulation ball, camera target and airborne ball remain authoritative. Release and catch cues can be late by a frame or more. Quick direction changes may slide, and the wider silhouettes can overlap during a block or tackle. The placekick follow-through also stands in for punts. Performance and touch response on physical phones remain unmeasured.
