/* V7 independent contact model: normalized strike zone, displayed milliseconds. */
(function(root){'use strict';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const presets={easy:{window:145,scale:1.36},normal:{window:105,scale:1},hard:{window:78,scale:.88}};
function dimensions(batter,mode='normal',difficulty='normal'){
 const con=clamp(batter?.batting?.con??65,30,100),p=presets[difficulty]||presets.normal,m=mode==='power'?.76:mode==='bunt'?1.33:1;
 const r=(.23+(con-30)*.00265)*p.scale*m;return {rx:r*1.14,ry:r*.88,window:p.window*(mode==='power'?.82:mode==='bunt'?1.2:1)};
}
function swing({batter,pitch,cursorX,cursorY,offsetMs,mode='normal',difficulty='normal',rng=Math.random}){
 if(![cursorX,cursorY,offsetMs,pitch?.endX,pitch?.endY,pitch?.speedKmh].every(Number.isFinite))throw Error('invalid contact inputs');
 const {rx,ry,window}=dimensions(batter,mode,difficulty),dx=(cursorX-pitch.endX)/rx,dy=(cursorY-pitch.endY)/ry,rad=Math.hypot(dx,dy),t=Math.abs(offsetMs)/window;
 const timing=offsetMs<-.22*window?'太早':offsetMs>.22*window?'太晚':'時機準確',location=rad<=.35?'甜蜜點':rad>1?'未對準':Math.abs(dx)>Math.abs(dy)?dx>0?'游標偏右':'游標偏左':dy>0?'游標偏高':'游標偏低';
 const quality=clamp(1-rad*rad*.75,0,1)*clamp(1-t*t*.75,0,1),feedback={offsetMs:Math.round(offsetMs),rad,quality,timing,location,rx,ry,window,dx,dy};
 const result=(outcome,extra={})=>({outcome,label:outcome==='whiff'?'揮空':outcome==='foul'?'界外球':'場內球',feedback,quality,...extra});
 if(rad>1.17||t>1.25)return result('whiff');
 if(rad>.98||t>1||quality<.22)return result('foul');
 const noise=()=>rng()+rng()+rng()-1.5,pow=clamp(batter?.batting?.pow??65,30,100),trajectory=clamp(batter?.batting?.traj??2,1,4),hand=batter?.bats==='L'?-1:1;
 const exitVelo=mode==='bunt'?clamp(49+quality*18+noise()*8,35,75):clamp(66+(65+pow*.55+(pitch.speedKmh-140)*.14+(mode==='power'?10:0))*quality+noise()*9,55,191);
 const launchAngle=mode==='bunt'?clamp(-7-dy*7+noise()*5,-25,14):clamp(6+trajectory*5-dy*30+(mode==='power'?5:0)+noise()*10,-35,70);
 const sprayAngle=offsetMs/window*38*hand+noise()*10;
 if(Math.abs(sprayAngle)>45)return result('foul');
 return result('inplay',{exitVelo:Math.round(exitVelo),launchAngle:Math.round(launchAngle),sprayAngle:Math.round(sprayAngle*10)/10,battedType:mode==='bunt'?'bunt':launchAngle<10?'grounder':launchAngle<22?'liner':'fly',distanceM:0,hangTime:0,isHomeRun:false});
}
function resolve(hit,live){if(hit.outcome!=='inplay')return hit;const ball=live.liveBall({speedKmh:hit.exitVelo,launchDeg:hit.launchAngle,sprayDeg:hit.sprayAngle,spinRpm:hit.launchAngle<0?-550:1400+hit.launchAngle*13});const p=ball.wallCrossing&&(!ball.firstGround||ball.wallCrossing.t<ball.firstGround.t)?ball.wallCrossing:ball.firstGround;const landing=p||{p:ball.position,t:ball.time};const ground=["grounder","bunt"].includes(hit.battedType),distanceM=ground?clamp(18+(hit.exitVelo-87)*.5+7,14,74):Math.round(Math.hypot(...landing.p.slice(0,2)));return {...hit,labLiveBall:ball,distanceM,hangTime:ground?clamp(.42+distanceM/(hit.exitVelo/3.6*1.18),.48,2.1):Math.round(landing.t*100)/100,isHomeRun:ball.homeRun};}
function summarize(attempts){const swings=attempts.filter(x=>x.outcome!=='take'),fair=swings.filter(x=>x.outcome==='inplay'),contact=swings.filter(x=>x.outcome!=='whiff'),mean=(xs,fn)=>xs.length?xs.reduce((s,x)=>s+fn(x),0)/xs.length:0;const zones=Array.from({length:9},()=>({swings:0,contact:0,quality:0}));for(const x of swings){const i=clamp(Math.floor((x.pitchX+1)*1.5),0,2)+3*clamp(Math.floor((1-x.pitchY)*1.5),0,2);if(!Number.isInteger(i))continue;const z=zones[i];z.swings++;z.contact+=Number(x.outcome!=='whiff');z.quality+=x.feedback?.quality??0;}return {pitches:attempts.length,swings:swings.length,contactRate:swings.length?contact.length/swings.length:null,fair:fair.length,hr:fair.filter(x=>x.isHomeRun).length,meanExit:mean(fair,x=>x.exitVelo),meanOffset:mean(swings,x=>x.feedback?.offsetMs??0),meanAbsOffset:mean(swings,x=>Math.abs(x.feedback?.offsetMs??0)),zones};}
const api={dimensions,swing,resolve,summarize};if(typeof module==='object'&&module.exports)module.exports=api;else root.BBBatting=api;
})(typeof window==='undefined'?globalThis:window);
