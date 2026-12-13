/* Independent V8 pitch solver. SI: x catcher-view right, y from mound toward plate, z up.
   Spin assumptions are synthetic, not measured pitch-by-pitch data. */
(function(root){'use strict';
const core=typeof module==='object'&&module.exports?require('./bb-lab-core.js'):root.BBLabCore;
const profiles={'直球':[2250,0.10,.92],'二縫線速球':[2100,.66,.78],'卡特球':[2350,-.55,.67],'滑球':[2500,-1.9,.55],'曲球':[2550,-2.85,.90],'變速球':[1700,.85,.65],'指叉球':[1150,1.5,.28],'伸卡球':[1950,1.25,.72],'快速指叉球':[1450,1.15,.45],'彈指曲球':[2700,-2.65,.90],'螺旋球':[1950,2.0,.78]};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const isFiniteVector=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite);
function spinFor(name,hand='R',level=3){const [rpm,angle,active]=profiles[name]||profiles['直球'];const h=hand==='L'?-1:1,r=rpm*(.85+.05*clamp(level,0,7));return [r*active*Math.cos(angle),r*Math.sqrt(1-active*active),-h*r*active*Math.sin(angle)];}
function solve({speedKmh,target,release=[-.52,0,1.78],length=16.8,spinRpm=[2250,0,0],wind=[0,0,0],rho,cd=.35,dt=1/240}){
 if(!Number.isFinite(speedKmh)||speedKmh<60||speedKmh>180||!isFiniteVector(target,2)||!isFiniteVector(release,3)||!isFiniteVector(spinRpm,3)||!isFiniteVector(wind,3)||!Number.isFinite(length)||length<=release[1]+1||Math.abs(target[0])>2||target[1]<.05||target[1]>3)throw Error('invalid pitch');
 const speed=speedKmh/3.6,d=length-release[1];let ax=(target[0]-release[0])/d,az=(target[1]-release[2])/d;let flight,error,iterations=0;
 function run(x,z,spin=spinRpm,rec=false,stepDt=dt){const k=speed/Math.hypot(x,1,z);return core.integrate({position:release,velocity:[k*x,k,k*z],spinRpm:spin,wind,rho,cd,dt:stepDt,targetY:length,ground:false,maxTime:2,spinDecay:15,recordSamples:rec,sampleEvery:rec?2:1});}
 const solveDt=Math.max(dt,1/120);
 for(let i=0;i<9;i++){iterations=i+1;flight=run(ax,az,spinRpm,false,solveDt);if(flight.reason!=='plane')throw Error('pitch did not reach plate');error=[target[0]-flight.position[0],target[1]-flight.position[2]];if(Math.hypot(...error)<.00015)break;ax+=error[0]/d;az+=error[1]/d;}
 if(Math.hypot(...error)>.002)throw Error('pitch solver did not converge');
 flight=run(ax,az,spinRpm,true,dt);
 error=[target[0]-flight.position[0],target[1]-flight.position[2]];
 const noSpin=run(ax,az,[0,0,0],false,solveDt);const v0=flight.samples[0].v;return {...flight,release:release.slice(),length,target:target.slice(),spinRpm:spinRpm.slice(),releaseKmh:Math.hypot(...v0)*3.6,plateKmh:Math.hypot(...flight.velocity)*3.6,errorM:Math.hypot(...error),iterations,inducedBreak:[flight.position[0]-noSpin.position[0],flight.position[2]-noSpin.position[2]],gravityDrop:(release[2]+v0[2]*flight.time)-flight.position[2]};
}
function sample(path,u){const t=clamp(u,0,1)*path.time,a=path.samples;let lo=0,hi=a.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(a[mid].t<=t)lo=mid;else hi=mid;}const l=a[lo],r=a[hi],f=clamp((t-l.t)/(r.t-l.t||1),0,1);return l.p.map((x,i)=>x+(r.p[i]-x)*f);}
function forGame(p,pitcher){const hand=pitcher?.throws==='L'?'L':'R',rel=[hand==='L'?.48:-.48,0,1.76];const path=solve({speedKmh:p.speedKmh,length:17.1,target:[p.endX*.36,.95+p.endY*.38],release:rel,spinRpm:spinFor(p.name,hand,p.level||0)});return {...p,labPitch:path,physicalFlightTime:path.time,plateSpeedKmh:path.plateKmh};}
function world(path,u){const p=sample(path,u);return [p[0],p[2],p[1]-path.length+.05];}
function zone(path,u){const p=sample(path,u);return {x:p[0]/.36,y:(p[2]-.95)/.38};}
// Catching practice: one pitch, one committed reception; timing and glove position both matter.
function receive({pitch,glove,offsetMs,skill=65,difficulty='normal'}){if(!isFiniteVector(glove,2)||!isFiniteVector(pitch?.target,2)||!Number.isFinite(offsetMs)||!Number.isFinite(skill))throw Error('invalid reception');const scale={easy:1.35,normal:1,hard:.82}[difficulty]||1;const range=(.13+clamp(skill,0,100)*.0011)*scale;const distance=Math.hypot(glove[0]-pitch.target[0],glove[1]-pitch.target[1]);const window=(110+clamp(skill,0,100)*.65)*scale;const quality=Math.max(0,1-(distance/range)**2*.65)*Math.max(0,1-(offsetMs/window)**2*.65);const caught=distance<=range&&Math.abs(offsetMs)<=window&&quality>=.22;return {caught,quality,distanceM:distance,offsetMs:Math.round(offsetMs),rangeM:range,windowMs:window};}
function classify(target){const [x,z]=target;const r=.0366;return Math.abs(x)<=.216+r&&z>=.5-r&&z<=1.18+r;}
const api={profiles,spinFor,solve,sample,forGame,world,zone,receive,classify};if(typeof module==='object'&&module.exports)module.exports=api;else root.BBPitchLab=api;
})(typeof window==='undefined'?globalThis:window);
