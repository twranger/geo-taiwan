/* Opt-in pitch adapter; preserves legacy aim error, gameplay clock and ball/strike rules. */
(function(root){'use strict';
const phys=root.BBPhysics,lab=root.BBPitchLab;if(!phys||!lab)throw Error('Missing pitch dependencies');const compute=phys.computePitch,sample=phys.samplePitchPos;let enabled=false;
function enable(){if(enabled)return;enabled=true;phys.computePitch=function(...a){const p=compute.apply(this,a);return lab.forGame(p,a[0]);};phys.samplePitchPos=function(p,t){return p.labPitch?lab.zone(p.labPitch,t):sample.call(this,p,t);};}
function disable(){enabled=false;phys.computePitch=compute;phys.samplePitchPos=sample;}
root.BBPitchBridge={enable,disable,enabled:()=>enabled};if(typeof location!=='undefined'){const sp=new URLSearchParams(location.search);if(sp.get('bbClassic')!=='1'&&sp.get('bbPitch')!=='0')enable();}
})(typeof window==='undefined'?globalThis:window);
