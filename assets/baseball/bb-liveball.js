/* Original experimental live-ball solver. SI: x right, y center, z up; no external dependencies. */
(function(root){'use strict';
const C=typeof module==='object'&&module.exports?require('./bb-lab-core.js'):root.BBLabCore;
const R=.0366,G=9.80665,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), norm2=v=>Math.hypot(v[0],v[1]);
const lerp=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
const POS={P:[0,18.44],C:[0,-1.5],'1B':[21,25],'2B':[12,38],SS:[-12,38],'3B':[-21,25],LF:[-38,76],CF:[0,88],RF:[38,76]};
const BASE=[[0,0],[19.395,19.395],[0,38.79],[-19.395,19.395],[0,0]];
function liveBall(o){
 const {speedKmh,launchDeg,sprayDeg,spinRpm=1600,wind=[0,0,0],weather,wallHeight=3,wallRestitution=.34,groundRestitution=.42,groundRetain=.72,rollingDecel=3.4,fence=a=>120-22*Math.abs(a)/45,dt=1/120,maxTime=16}=o;
 if(![speedKmh,launchDeg,sprayDeg,spinRpm,wallHeight,wallRestitution,groundRestitution,groundRetain,rollingDecel,dt,maxTime].every(Number.isFinite)||speedKmh<=0||speedKmh>220||Math.abs(launchDeg)>89||Math.abs(sprayDeg)>90||wallHeight<0||[wallRestitution,groundRestitution,groundRetain].some(x=>x<0||x>1)||rollingDecel<=0||dt<=0||dt>.025||maxTime<=0||maxTime>30)throw Error('invalid live ball parameters');
 const a=launchDeg*Math.PI/180,b=sprayDeg*Math.PI/180,s=speedKmh/3.6;
 let p=[0,0,1],v=[s*Math.cos(a)*Math.sin(b),s*Math.cos(a)*Math.cos(b),s*Math.sin(a)],spin=[spinRpm*Math.cos(b),-spinRpm*Math.sin(b),0],t=0,mode='air',firstGround=null,wallCrossing=null,homeRun=false,events=[],samples=[{t,p:p.slice(),v:v.slice(),mode}],wallHits=0,reason='timeout';
 const boundary=q=>{const ang=Math.atan2(q[0],q[1])*180/Math.PI;return Math.abs(ang)<=45.00001?norm2(q)-fence(ang):-Infinity};
 // Polygon-free radial fence; collision normal from local finite difference of fence curve.
 function normal(q){const h=.01,grad=[boundary([q[0]+h,q[1]])-boundary([q[0]-h,q[1]]),boundary([q[0],q[1]+h])-boundary([q[0],q[1]-h])];const n=norm2(grad);return Number.isFinite(n)&&n>1e-8?grad.map(x=>x/n):q.slice(0,2).map(x=>x/(norm2(q)||1));}
 const store=()=>samples.push({t,p:p.slice(),v:v.slice(),mode});
 while(t<maxTime-1e-9){
  if(mode==='roll'&&norm2(v)<.04){v=[0,0,0];reason='stopped';store();break;}
  const h=Math.min(dt,maxTime-t);let nextP,nextV;
  if(mode==='air'){
   const z=C.integrate({position:p,velocity:v,spinRpm:spin,wind,weather,dt:h,maxTime:h,ground:false});nextP=z.position;nextV=z.velocity;
  }else{const speed=norm2(v),h2=Math.min(h,speed/rollingDecel),d=speed*h2-.5*rollingDecel*h2*h2,ratio=speed?Math.max(0,1-rollingDecel*h2/speed):0;nextP=[p[0]+v[0]/speed*d,p[1]+v[1]/speed*d,0];nextV=[v[0]*ratio,v[1]*ratio,0];}
  let f=1,event=null;
  if(mode==='air'&&nextP[2]<=0&&nextV[2]<0){f=clamp(p[2]/(p[2]-nextP[2]),0,1);event='ground';}
  if(boundary(p)<0&&boundary(nextP)>=0){let lo=0,hi=1;for(let j=0;j<20;j++){const mid=(lo+hi)/2;if(boundary(lerp(p,nextP,mid))>=0)hi=mid;else lo=mid;}if(hi<=f){f=hi;event='wall';}}
  p=lerp(p,nextP,f);v=lerp(v,nextV,f);t+=h*f;spin=spin.map(x=>x*Math.exp(-h*f/2));
  if(event==='ground'){
   p[2]=0;if(!firstGround)firstGround={t,p:p.slice()};events.push({type:'bounce',t,p:p.slice()});v=[v[0]*groundRetain,v[1]*groundRetain,-v[2]*groundRestitution];spin=spin.map(x=>x*.65);
   if(v[2]<.65){mode='roll';v[2]=0;}else p[2]=1e-6;
  }else if(event==='wall'){
   const contact={t,p:p.slice()};if(!wallCrossing)wallCrossing=contact;
   if(!firstGround&&p[2]>=wallHeight){homeRun=true;reason='home_run';events.push({type:'home_run',...contact});store();break;}
   // A ball that bounced over the wall is a ground-rule double, not a home run.
   if(firstGround&&p[2]>=wallHeight){reason='ground_rule_double';events.push({type:reason,...contact});store();break;}
   events.push({type:'wall',...contact});wallHits++;const n=normal(p),dot=v[0]*n[0]+v[1]*n[1];if(dot>0){v[0]-=(1+wallRestitution)*dot*n[0];v[1]-=(1+wallRestitution)*dot*n[1];}p[0]-=n[0]*.002;p[1]-=n[1]*.002;spin=spin.map(x=>x*.6);
   if(wallHits>12){reason='collision_limit';store();break;}
  }
  store();if(f<1e-9)t+=1e-7; // guard for simultaneous contacts
 }
 return {samples,events,firstGround,wallCrossing,homeRun,reason,time:t,position:p,velocity:v,distanceM:norm2(p),carryM:firstGround?norm2(firstGround.p):norm2(p)};
}
function sampleAt(ball,t){const a=ball.samples;if(t<=0)return a[0];if(t>=a.at(-1).t)return a.at(-1);let lo=0,hi=a.length-1;while(lo+1<hi){let m=(lo+hi)>>1;if(a[m].t<t)lo=m;else hi=m;}const l=a[lo],r=a[hi],f=(t-l.t)/(r.t-l.t||1);return {t,p:lerp(l.p,r.p,f),v:lerp(l.v,r.v,f),mode:l.mode};}
// Running time with acceleration, reaction delay, and finite reach. All values explicitly tunable.
function travel(distance,{speed=7,accel=4,reaction=.25,reach=.75}={}){if(![distance,speed,accel,reaction,reach].every(Number.isFinite)||distance<0||speed<=0||accel<=0||reaction<0||reach<0)throw Error('invalid movement');const d=Math.max(0,distance-reach),threshold=speed*speed/(2*accel);return reaction+(d<=threshold?Math.sqrt(2*d/accel):speed/accel+(d-threshold)/speed);}
function intercept(ball,fielders={},opts={}){if(ball.homeRun||ball.reason==='ground_rule_double')return null;const stride=opts.stride??3;if(!Number.isInteger(stride)||stride<1)throw Error('invalid stride');let best=null;for(const [id,position] of Object.entries(POS)){const f={position,...fielders[id]};if(!Array.isArray(f.position)||f.position.length!==2||!f.position.every(Number.isFinite))throw Error('invalid position');const maxHeight=f.maxHeight??2.6;if(!Number.isFinite(maxHeight)||maxHeight<0)throw Error('invalid catch height');for(let i=0;i<ball.samples.length;i+=stride){const s=ball.samples[i];if(s.p[2]>maxHeight||s.t<.08)continue;const at=travel(Math.hypot(s.p[0]-f.position[0],s.p[1]-f.position[1]),f);if(at<=s.t){const caught=(!ball.firstGround||s.t<ball.firstGround.t)&&(!ball.wallCrossing||s.t<ball.wallCrossing.t)&&s.mode==='air';const candidate={fielder:id,t:s.t,p:s.p.slice(),arrival:at,caughtInAir:caught};if(!best||candidate.t<best.t-1e-9||(Math.abs(candidate.t-best.t)<1e-9&&at<best.arrival))best=candidate;break;}}}
 // Stopped ball may be retrieved later; cannot become an airborne catch.
 if(!best&&ball.reason==='stopped'){const s=ball.samples.at(-1);for(const [id,position] of Object.entries(POS)){const f={position,...fielders[id]},at=travel(Math.hypot(s.p[0]-f.position[0],s.p[1]-f.position[1]),f),t=Math.max(s.t,at);if(!best||t<best.t)best={fielder:id,t,p:s.p.slice(),arrival:at,caughtInAir:false};}}
 return best;
}
// Throw candidates compare actual ball arrival and receiver arrival against runner arrival.
// Forced base occupancy comes from pre-play state; tag plays are deliberately excluded.
function throwOptions({pickup,fielders={},bases=[false,false,false],outs=0,runnerSpeed=[7.4,7.4,7.4,7.4],runnerLead=[0,2,2,2],throwSpeed=30,exchange=.35}){if(!pickup||pickup.caughtInAir)return [];if(bases.length!==3||runnerSpeed.length!==4||runnerLead.length!==4||!runnerSpeed.every(x=>Number.isFinite(x)&&x>0)||!runnerLead.every(x=>Number.isFinite(x)&&x>=0)||!Number.isFinite(throwSpeed)||throwSpeed<=0||!Number.isFinite(exchange)||exchange<0||!Number.isInteger(outs)||outs<0||outs>2)throw Error('invalid throw options');const eligible=[true,!!bases[0],!!(bases[0]&&bases[1]),bases.every(Boolean)],results=[];for(let i=0;i<4;i++){if(!eligible[i])continue;const p=BASE[i+1],distance=Math.hypot(p[0]-pickup.p[0],p[1]-pickup.p[1]),deadline=travel(Math.max(0,27.43-runnerLead[i]),{speed:runnerSpeed[i],reaction:0,accel:4.5,reach:0});for(const [id,position] of Object.entries(POS)){const f={position,...fielders[id]},self=id===pickup.fielder;const receiver=self?pickup.t+travel(distance,{...f,reaction:0,reach:0}):travel(Math.hypot(p[0]-f.position[0],p[1]-f.position[1]),f);const ballArrival=self?receiver:pickup.t+exchange+distance/throwSpeed;const arrival=Math.max(receiver,ballArrival),slack=deadline-arrival;results.push({base:i+1,receiver:id,arrival,deadline,slack,method:self?'carry':'throw',feasible:slack>0});}}
 return results.sort((a,b)=>(Number(b.feasible)-Number(a.feasible))||(b.slack-a.slack)||a.base-b.base);
}
const api={liveBall,sampleAt,travel,intercept,throwOptions,POS,BASE};if(typeof module==='object'&&module.exports)module.exports=api;else root.BBLiveBall=api;
})(typeof window==='undefined'?globalThis:window);
