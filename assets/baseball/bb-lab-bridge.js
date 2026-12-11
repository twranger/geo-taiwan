/* Opt-in lab modes: ?bbLab=1 V2; ?bbLab=3 V3 (default production unchanged). */
(function(root){'use strict';
const core=root.BBLabCore,phys=root.BBPhysics,live=root.BBLiveBall;
if(!core||!phys)throw Error('Missing lab dependencies');
const legacy=phys.evaluateSwing;let mode=0;
function evaluateSwing(...args){const meta=args[2]?.labContactInput; if(mode===5&&meta&&root.BBBatting&&live){delete args[2].labContactInput;return root.BBBatting.resolve(root.BBBatting.swing({batter:args[0],pitch:args[2],...meta,mode:args[6],rng:args[7]}),live);}
 const hit=legacy.apply(phys,args);if(!hit||hit.outcome!=='inplay')return hit;
 if(([3,4,5].includes(mode))&&live){const f=live.liveBall({speedKmh:hit.exitVelo,launchDeg:hit.launchAngle,sprayDeg:hit.sprayAngle,spinRpm:hit.battedType==='grounder'||hit.battedType==='bunt'?300:1600});
 // Keep the legacy automatic ground-ball resolver's distance and time semantics.
 // A manual fielding patch consumes this trajectory, not its legacy approximations.
 const extra={labLiveBall:f};if(!['fly','liner'].includes(hit.battedType))return {...hit,...extra};
 const wallFirst=f.wallCrossing&&(!f.firstGround||f.wallCrossing.t<f.firstGround.t);const landing=wallFirst?f.wallCrossing:f.firstGround;
 return {...hit,...extra,distanceM:Math.round(landing?Math.hypot(...landing.p.slice(0,2)):f.carryM),hangTime:Math.round((landing?landing.t:f.time)*100)/100,isHomeRun:f.homeRun};
 }
 if(!['fly','liner'].includes(hit.battedType))return hit;
 const f=core.hitFlight({speedKmh:hit.exitVelo,launchDeg:hit.launchAngle,sprayDeg:hit.sprayAngle,spinRpm:1600,wallHeight:3});const wallStop=f.wallCrossing&&!f.homeRun;
 return {...hit,distanceM:Math.round(wallStop?Math.hypot(...f.wallCrossing.p.slice(0,2)):f.distanceM),hangTime:Math.round((wallStop?f.wallCrossing.t:f.hangTime)*100)/100,isHomeRun:f.homeRun,labTrajectory:f.samples,labWallCrossing:f.wallCrossing};
}
function install(n=1){if(![1,3,4,5].includes(n))throw Error('Unknown lab mode');if(([3,4,5].includes(n))&&!live)throw Error('Load BBLiveBall');mode=n;phys.evaluateSwing=evaluateSwing;}
function uninstall(){mode=0;phys.evaluateSwing=legacy;}
root.BBLabBridge={install,uninstall,isActive:()=>mode!==0,mode:()=>mode};
if(typeof location!=='undefined'){const sp=new URLSearchParams(location.search);const q=sp.get('bbLab');if(sp.get('bbClassic')!=='1'&&q!=='0'){install(['1','3','4','5'].includes(q)?Number(q):5);}}
})(typeof window==='undefined'?globalThis:window);
