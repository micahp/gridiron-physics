import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs/promises';
import {parseBvh,extractWindow,validateWindow,gitBlobSha} from '../scripts/build-qb-cmu-library.mjs';
const root=new URL('../assets/motion/qb/cmu/',import.meta.url);
const m=JSON.parse(await fs.readFile(new URL('manifest.json',root),'utf8'));
test('paired sessions and subject 143 preserve trial-specific timing',()=>{
 assert.equal(m.sources.length,5);assert.equal(m.clips.length,15);
 for(const trial of [1,2]){
  const pair=m.sources.filter(s=>s.trial===trial);
  assert.deepEqual(pair.map(s=>s.subject),[33,34]);
  assert.equal(pair[0].frame_count_including_t_pose,pair[1].frame_count_including_t_pose);
 }
 assert.deepEqual(m.capture_rates_hz,[60,120]);assert.equal(m.mirror_bvh_header_hz,120);
 assert.equal(m.sources.find(s=>s.id==='143_22').capture_hz,120);
 assert.equal(m.clips.filter(c=>c.source_id==='143_22').length,3);
 assert.equal(new Set(m.clips.map(c=>c.id)).size,m.clips.length);
});
test('all candidate assets match pinned hashes, frame bounds, skeleton and conservative labels',async()=>{
 for(const c of m.clips){
  const s=m.sources.find(s=>s.id===c.source_id);
  assert.ok(s);const bytes=await fs.readFile(new URL(c.file,root));
  assert.equal(gitBlobSha(bytes),c.git_blob_sha1);
  const b=parseBvh(bytes.toString('utf8'));
  assert.equal(b.rows.length,c.frame_count);assert.equal(b.columns,96);
  assert.equal(b.joints.length,38);
  assert.ok(Math.abs(b.frameTime-1/c.hz)<1e-12);
  assert.ok(c.start_frame>=1&&c.end_frame<s.frame_count_including_t_pose);
  assert.equal(c.end_frame-c.start_frame+1,c.frame_count);
  assert.equal(c.anchor_frame-c.start_frame,c.anchor_clip_frame);
  assert.equal(c.hz,s.capture_hz);assert.equal(c.duration_s,(c.frame_count-1)/c.hz);
  assert.notDeepEqual(b.frames[0],s.calibration_t_pose);
  for(const joint of ['Hips','Spine','Spine1','Head','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand'])assert.ok(b.joints.some(j=>j.name===joint));
  assert.equal(c.release_frame,null);assert.equal(c.foot_plant_frame,null);assert.equal(c.action,'unclassified');assert.equal(c.runtime_eligible,false);
 }
});
test('extractor excludes calibration pose and rejects invalid bounds and clock',async()=>{
 const text=await fs.readFile(new URL(m.clips[0].file,root),'utf8'),p=parseBvh(text);
 assert.throws(()=>extractWindow(p,0,2,60));assert.throws(()=>extractWindow(p,1,2,30));assert.throws(()=>extractWindow(p,1,p.rows.length,60));
 const slice=extractWindow(p,1,3,60);assert.equal(validateWindow(text,slice,1,3).rows.length,3);
 assert.throws(()=>validateWindow(text,slice,2,4));
});
