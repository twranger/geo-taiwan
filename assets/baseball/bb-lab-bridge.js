/* Opt-in lab modes: ?bbLab=1 V2; ?bbLab=3 V3; ?bbClassic=1 classic production path. */
(function(root){'use strict';
const core=root.BBLabCore,phys=root.BBPhysics,live=root.BBLiveBall;
if(!core||!phys)throw Error('Missing lab dependencies');
const legacy=phys.evaluateSwing;let mode=0;
function aeroParamsForLegacy(hit){
  // Classic evaluateSwing produces drag-free synthetic EV (~115-155 km/h); map to realistic pro aerodynamic EV & launch-angle backspin.
  const ev=Math.min(185,Math.max(85,hit.exitVelo*1.110));
  const spinRpm=hit.battedType==='grounder'||hit.battedType==='bunt'?300:(hit.battedType==='fly'?2150:1200);
  return {ev,spinRpm};
}
function evaluateSwing(...args){
  const meta=args[2]?.labContactInput;
  if(mode===5&&meta&&root.BBBatting&&live){
    delete args[2].labContactInput;
    const out=root.BBBatting.resolve(root.BBBatting.swing({batter:args[0],pitch:args[2],...meta,mode:args[6],rng:args[7]}),live);
    if(out&&out.outcome==='inplay')out.labPhysics=true;
    return out;
  }
  const hit=legacy.apply(phys,args);if(!hit||hit.outcome!=='inplay')return hit;
  const {ev,spinRpm}=aeroParamsForLegacy(hit);
  if(([3,4,5].includes(mode))&&live){
    const f=live.liveBall({speedKmh:ev,launchDeg:hit.launchAngle,sprayDeg:hit.sprayAngle,spinRpm});
    if(!['fly','liner'].includes(hit.battedType))return {...hit,labLiveBall:f};
    const extra={labLiveBall:f,labPhysics:true};
    const wallFirst=f.wallCrossing&&(!f.firstGround||f.wallCrossing.t<f.firstGround.t);
    const landing=wallFirst?f.wallCrossing:f.firstGround;
    return {...hit,...extra,exitVelo:Math.round(ev),distanceM:Math.round(landing?Math.hypot(...landing.p.slice(0,2)):f.carryM),hangTime:Math.round((landing?landing.t:f.time)*100)/100,isHomeRun:f.homeRun};
  }
  if(!['fly','liner'].includes(hit.battedType))return hit;
  const f=core.hitFlight({speedKmh:ev,launchDeg:hit.launchAngle,sprayDeg:hit.sprayAngle,spinRpm,wallHeight:3});
  const wallStop=f.wallCrossing&&!f.homeRun;
  return {...hit,labPhysics:true,exitVelo:Math.round(ev),distanceM:Math.round(wallStop?Math.hypot(...f.wallCrossing.p.slice(0,2)):f.distanceM),hangTime:Math.round((wallStop?f.wallCrossing.t:f.hangTime)*100)/100,isHomeRun:f.homeRun,labTrajectory:f.samples,labWallCrossing:f.wallCrossing};
}
function install(n=1){if(![1,3,4,5].includes(n))throw Error('Unknown lab mode');if(([3,4,5].includes(n))&&!live)throw Error('Load BBLiveBall');mode=n;phys.evaluateSwing=evaluateSwing;}
function uninstall(){mode=0;phys.evaluateSwing=legacy;}
root.BBLabBridge={install,uninstall,isActive:()=>mode!==0,mode:()=>mode};
if(typeof location!=='undefined'){const sp=new URLSearchParams(location.search);const q=sp.get('bbLab');if(sp.get('bbClassic')!=='1'&&q!=='0'){install(['1','3','4','5'].includes(q)?Number(q):5);}}
})(typeof window==='undefined'?globalThis:window);
