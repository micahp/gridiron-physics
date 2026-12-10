// Tiny transport only. The same engine can run directly when a browser cannot start module workers.
import {executeResearchLab} from './research-lab-runtime.js';
self.onmessage=({data})=>{
 try{self.postMessage(executeResearchLab(data));}
 catch(e){self.postMessage({id:data.id,error:String(e.stack??e)});}
};
