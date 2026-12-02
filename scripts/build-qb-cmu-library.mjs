// CMU-only deterministic source importer and checked clip slicer. Node built-ins only.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {parseBvh} from '../web/cmu-bvh.js';
export {parseBvh};
export function extractWindow(parsed,start,end,hz){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>=parsed.rows.length||![60,120].includes(hz))throw Error("Invalid source window");
 return parsed.hierarchy.replace(/\r\n/g,"\n")+"\nMOTION\nFrames: "+(end-start+1)+"\nFrame Time: "+(hz===60?"0.0166666666666667":"0.008333333333333333")+"\n"+parsed.rows.slice(start,end+1).join("\n")+"\n";
}
export function validateWindow(source,clip,start,end,hz=60){
 const a=parseBvh(source),b=parseBvh(clip);
 if(a.columns!==b.columns||JSON.stringify(a.joints)!==JSON.stringify(b.joints)||Math.abs(b.frameTime-1/hz)>1e-12||b.rows.length!==end-start+1||b.rows.some((row,i)=>row!==a.rows[start+i]))throw Error("Window differs from source");
 return b;
}
export function gitBlobSha(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');}
const root=fileURLToPath(new URL('../assets/motion/qb/cmu/',import.meta.url));
export async function run({cache,download=false,check=false}){
 const m=JSON.parse(await fs.readFile(path.join(root,'manifest.json'),'utf8'));
 for(const s of m.sources){
  const file=path.join(cache,s.id+'.bvh');
  let bytes;
  try{bytes=await fs.readFile(file);}catch(e){
   if(e.code!=='ENOENT'||!download)throw e;
   const res=await fetch(s.mirror_url);
   if(!res.ok)throw Error('Source download failed: '+res.status+' '+s.id);
   bytes=Buffer.from(await res.arrayBuffer());
   if(gitBlobSha(bytes)!==s.git_blob_sha1)throw Error('Downloaded source hash mismatch: '+s.id);
   await fs.mkdir(cache,{recursive:true});await fs.writeFile(file,bytes);
  }
  if(bytes.length!==s.byte_count||gitBlobSha(bytes)!==s.git_blob_sha1)throw Error('Source hash mismatch: '+s.id);
  const src=bytes.toString('utf8'),parsed=parseBvh(src);
  if(parsed.rows.length!==s.frame_count_including_t_pose||parsed.columns!==s.channels||JSON.stringify(parsed.frames[0])!==JSON.stringify(s.calibration_t_pose))throw Error('Source metadata mismatch: '+s.id);
  for(const c of m.clips.filter(c=>c.source_id===s.id)){
   const generated=extractWindow(parsed,c.start_frame,c.end_frame,c.hz),dest=path.join(root,c.file);
   if(c.hz!==s.capture_hz)throw Error('Capture rate mismatch: '+c.id);
   validateWindow(src,generated,c.start_frame,c.end_frame,c.hz);
   if(gitBlobSha(Buffer.from(generated))!==c.git_blob_sha1)throw Error('Generated asset differs from pinned library: '+c.id);
   if(check){if(!Buffer.from(generated).equals(await fs.readFile(dest)))throw Error('Committed asset differs: '+c.id);}
   else{await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,generated);}
  }
 }
 return {sources:m.sources.length,clips:m.clips.length,verified:true};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2),cacheArg=args.find(x=>x.startsWith('--cache='));
 if(!cacheArg)throw Error('Usage: node scripts/build-qb-cmu-library.mjs --cache=/external/cache [--download] [--check]');
 console.log(await run({cache:cacheArg.slice(8),download:args.includes('--download'),check:args.includes('--check')}));
}
