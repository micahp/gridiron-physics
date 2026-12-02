export function parseBvh(source){
 const split=source.split(/\bMOTION\b/);
 if(split.length!==2)throw Error("Expected a single MOTION section");
 const hierarchy=split[0].trimEnd(),tokens=hierarchy.match(/[{}]|[^\s{}]+/g);
 if(tokens[0]!=="HIERARCHY"||tokens[1]!=="ROOT")throw Error("Invalid hierarchy");
 let i=1,columns=0;const joints=[];
 function readJoint(parent){
  const kind=tokens[i++];let name=tokens[i++];
  if(!["ROOT","JOINT","End"].includes(kind)||((kind==="ROOT")!==(parent===-1)))throw Error("Invalid joint");
  if(kind==="End"){if(name!=="Site")throw Error("Invalid end site");name=joints[parent].name+"_end";}
  if(tokens[i++]!=="{")throw Error("Missing joint brace");
  const joint={name,parent,offset:null,channels:[],start:columns},id=joints.push(joint)-1;
  while(i<tokens.length&&tokens[i]!=="}"){
   if(tokens[i]==="OFFSET"){i++;joint.offset=tokens.slice(i,i+3).map(Number);i+=3;if(joint.offset.length!==3||!joint.offset.every(Number.isFinite))throw Error("Invalid offset");}
   else if(tokens[i]==="CHANNELS"){i++;const k=Number(tokens[i++]);if(!Number.isInteger(k)||k<1||k>6)throw Error("Invalid channel count");joint.start=columns;joint.channels=tokens.slice(i,i+k);i+=k;if(joint.channels.some(x=>!/^[XYZ](position|rotation)$/.test(x)))throw Error("Unknown channel");columns+=k;}
   else readJoint(id);
  }
  if(tokens[i++]!=="}"||!joint.offset)throw Error("Invalid joint closure");
 }
 readJoint(-1);
 if(i!==tokens.length||new Set(joints.map(j=>j.name)).size!==joints.length)throw Error("Invalid joint names");
 const lines=split[1].trim().split(/\r?\n/);
 const a=lines.shift().match(/^Frames:\s*(\d+)$/),b=lines.shift().match(/^Frame Time:\s*([.\d]+)$/);
 if(!a||!b||!(Number(b[1])>0))throw Error("Invalid motion header");
 const rows=lines.map(l=>l.trim());
 if(rows.length!==Number(a[1]))throw Error("Frame count mismatch");
 const frames=rows.map(l=>l.split(/\s+/).map(Number));
 if(frames.some(f=>f.length!==columns||!f.every(Number.isFinite)))throw Error("Invalid frame values");
 return {hierarchy,joints,columns,frameTime:Number(b[1]),rows,frames};
}
