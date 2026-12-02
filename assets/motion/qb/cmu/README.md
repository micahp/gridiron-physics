# QB CMU motion library (review assets v0.1)

**Research only.** Actual captured skeletal samples, not hand-authored poses. This library contains 12 candidate windows from all four CMU football recordings, comprising two paired sessions with two subjects. No clip is classified as an accepted QB throw, no ball release or foot plant is claimed, and none is admitted to the renderer or engine.

## Sources and attribution

- [CMU subject 33](https://mocap.cs.cmu.edu/search.php?subjectnumber=33), [subject 34](https://mocap.cs.cmu.edu/search.php?subjectnumber=34).
- [CMU terms](https://mocap.cs.cmu.edu/): research and inclusion in commercial products allowed; no direct resale of the motion data, even converted. Finger/thumb joints are not measured; hand/toe data may be noisy.
- [Bruce Hahne BVH conversion READMEFIRST](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt). The mirror contains a conversion-added frame-zero T-pose, and its blanket 120 Hz header contradicts CMU's specific 60 Hz trial metadata. The library corrects playback metadata only; all 96 motion channels are preserved exactly, with original frame coordinates and unscaled offsets. No finger animation fidelity is asserted.
- The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## Inventory

| Subject | Trial | Source rows including T-pose | Review windows |
|---|---:|---:|---:|
| 33 | 1 | 2705 | 3 |
| 33 | 2 | 1286 | 3 |
| 34 | 1 | 2705 | 3 |
| 34 | 2 | 1286 | 3 |

Each window has 85 samples, spanning 1.4 seconds between its first and last sample at 60 Hz. Twelve windows are not twelve independent throws: some windows overlap and the same event may appear on both participants. Trial 01 has 2,704 recorded samples per subject; trial 02 has 1,285. Raw sequences remain in the upstream mirror and can be cached outside this repository.

The source rows, original skeletons, channel order, T-pose calibration, blob hashes, review anchors and unknown release/plant fields are recorded in [manifest.json](manifest.json). Review anchors were manually selected from a numerical scan of right-hand motion relative to pelvis (central six-frame displacement, 60 Hz), favoring elevated hand; **not a release detector**. No visual review, clip class, throw count, handedness, or biomechanics calibration is certified. No coordinates are converted into meters.

## Reproduce and validate

```sh
node --test test/qb-cmu-motion-library.mjs
node scripts/build-qb-cmu-library.mjs --cache=/tmp/qb-cmu-cache --download --check
```

The second command fetches only the four named source files and verifies their exact Git blob SHA-1 and byte length before re-slicing and comparing every committed asset. Omit `--download` for offline cached inputs; omit `--check` to rebuild. The first command validates the checked-in files without network. A changed mirror source is rejected rather than silently accepted.

## Next acceptance gate

Inspect the original full sessions and candidate windows to label preparation, plant, arm cocking, acceleration, possible release and recovery. Actual ball release is unobserved in these BVH files; mark uncertain frame labels as estimates, not truth. Confirm whether a candidate is a planted football throw before retargeting. The eventual comparison must use the existing QB Throw Lab/Renderer and identical physical trace, bounded IK, release-event alignment, limb length and foot sliding measurements, and actual visual review. No engine, renderer, ratings, animation ownership or production configuration is changed by this data-only library.

## Subject 143, trial 22 addition (2026-12-02)

CMU's [trial index](https://mocap.cs.cmu.edu/search.php?subjectnumber=143) identifies **Catch And Throw Football**, captured at 120 Hz. Added 1,091 original samples (excluding calibration T-pose) to the source inventory, with three 169-sample candidate windows centered on left wrist speed peaks at source rows 381, 603 and 870. Full source remains recoverable by the pinned importer. All three clips preserve native 120 Hz timing. Five source recordings, 9,069 measured samples, 15 candidate windows; the original four recordings still use 60 Hz. No new clip is labeled a verified throw, release or planted action. The previous inventory above describes the initial four-source slice.
