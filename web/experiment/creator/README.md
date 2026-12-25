# Forma character studio

From the repository root, run `python -m http.server 8162 --bind 127.0.0.1` and open
http://127.0.0.1:8162/web/experiment/creator/ in a WebGL2 browser.

The isolated viewer loads the female mh_player.glb and vendored Three.js. No simulation
or production renderer imports the studio. Drag to orbit, wheel to zoom, click the
character name to rename, or use the camera button for a transparent PNG.

Profiles are version 1 JSON with asset "mh_player" and a parameters object. Height
is in cm (uniform actor scaling). All other geometry sliders use relative units.
Rest-space offsets are evaluated from the source positions every time, keeping
original skin weights and both armatures. These are static visual edits. They
do not reposition joints, re-author normals, or change gameplay measurements.
Original restores the four body dimensions. Reset also restores face, name and kit.
The browser remembers the last profile when local storage is available.

The kit, cropped hair, eyebrows and tints are material effects for this specific
mesh. There are no garment meshes, hair grooms or animation clips in this editor.
The JSON is a studio preset, not Unreal DNA or a new GLB.

## Integration

Keep the source GLB unchanged. New exports should have distinct asset IDs with
a declared scale, neutral pose, material map, skeleton map and supported morphs.
Substitute authored morph targets for the preview offsets once verified.
The animation adapter must coordinate both armatures. Validate neck continuity,
shoulders, garment coverage and foot contacts across presets before gameplay use.

## Smoke check

1. Verify the full model loads at 172 cm. Select Curvy and check 170 cm.
2. Edit waist, name, face and kit. Save, reset and import. Check all values.
3. Import invalid JSON and confirm the previous state stays intact.
4. Check portrait, torso, full length, reverse view, orbit and PNG capture.
