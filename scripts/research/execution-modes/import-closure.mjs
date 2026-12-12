// Execution modes inventory (2026-12-12): transitive local import closure per page entry.
// Usage: node import-closure.mjs REPO_ROOT web/app.js web/autonomous.js ... > closure.json
import {readFileSync,existsSync} from 'node:fs';import {resolve,dirname,relative} from 'node:path';
const root=process.argv[2];const entries=process.argv.slice(3);
const re=/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|^import\s*['"]([^'"]+)['"]/gm;
const closure=(e)=>{const seen=new Set();const st=[resolve(root,e)];while(st.length){const f=st.pop();if(seen.has(f)||!existsSync(f))continue;seen.add(f);const src=readFileSync(f,'utf8');for(const m of src.matchAll(re)){const s=m[1]||m[2]||m[3];if(!s||!s.startsWith('.'))continue;st.push(resolve(dirname(f),s));}}return [...seen].map(f=>relative(root,f)).sort();};
const out={};for(const e of entries)out[e]=closure(e);console.log(JSON.stringify(out));
