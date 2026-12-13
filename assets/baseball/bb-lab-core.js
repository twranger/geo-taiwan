/* Independent experimental core for geo-taiwan. No third-party code copied.
   SI coordinates: x right field, y toward center field, z up. */
(function(root){
'use strict';
const G=9.80665,R=.0366,M=.145,A=Math.PI*R*R;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const vec=(v,n)=>{if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw Error(n+' must be a finite 3-vector');return v.slice()};
function atmosphere({temperature=25,pressure=101325,humidity=.7}={}){
  if(![temperature,pressure,humidity].every(Number.isFinite)||temperature<=-273.15||pressure<=0||humidity<0||humidity>1)throw Error('invalid weather');
  const es=610.94*Math.exp(17.625*temperature/(temperature+243.04)),e=humidity*es;
  if(e>=pressure)throw Error('invalid pressure');
  return (pressure-e)/(287.05*(temperature+273.15))+e/(461.495*(temperature+273.15));
}

// Zero-allocation single RK4 air step with identical physics equations (drag + Magnus lift + spin decay)
const _aBuf=new Float64Array(12);
function _acc(vx0,vy0,vz0,sx,sy,sz,wx,wy,wz,factor,cd,dec,off){
  const rx=vx0-wx,ry=vy0-wy,rz=vz0-wz;
  const s2=rx*rx+ry*ry+rz*rz;
  if(s2>1e-18){
    const s=Math.sqrt(s2);
    const spx=sx*dec,spy=sy*dec,spz=sz*dec;
    const lx=spy*rz-spz*ry,ly=spz*rx-spx*rz,lz=spx*ry-spy*rx;
    const ln2=lx*lx+ly*ly+lz*lz;
    const dC=-factor*cd*s;
    if(ln2>1e-24){
      const ln=Math.sqrt(ln2);
      const S=R*ln/s2;
      const cl=Math.min(.5,1.5*S/(1+S));
      const lC=factor*cl*s2/ln;
      _aBuf[off]=dC*rx+lC*lx;
      _aBuf[off+1]=dC*ry+lC*ly;
      _aBuf[off+2]=-G+dC*rz+lC*lz;
    }else{
      _aBuf[off]=dC*rx;
      _aBuf[off+1]=dC*ry;
      _aBuf[off+2]=-G+dC*rz;
    }
  }else{
    _aBuf[off]=0;_aBuf[off+1]=0;_aBuf[off+2]=-G;
  }
}
function stepAirInto(px,py,pz,vx,vy,vz,sx,sy,sz,wx,wy,wz,factor,cd,tau,t,h,out){
  const hh=h*0.5;
  const d0=Math.exp(-t/tau),dm=Math.exp(-(t+hh)/tau),d1=Math.exp(-(t+h)/tau);
  _acc(vx,vy,vz,sx,sy,sz,wx,wy,wz,factor,cd,d0,0);
  const v2x=vx+_aBuf[0]*hh,v2y=vy+_aBuf[1]*hh,v2z=vz+_aBuf[2]*hh;
  _acc(v2x,v2y,v2z,sx,sy,sz,wx,wy,wz,factor,cd,dm,3);
  const v3x=vx+_aBuf[3]*hh,v3y=vy+_aBuf[4]*hh,v3z=vz+_aBuf[5]*hh;
  _acc(v3x,v3y,v3z,sx,sy,sz,wx,wy,wz,factor,cd,dm,6);
  const v4x=vx+_aBuf[6]*h,v4y=vy+_aBuf[7]*h,v4z=vz+_aBuf[8]*h;
  _acc(v4x,v4y,v4z,sx,sy,sz,wx,wy,wz,factor,cd,d1,9);
  const c=h/6;
  out[0]=px+c*(vx+2*v2x+2*v3x+v4x);
  out[1]=py+c*(vy+2*v2y+2*v3y+v4y);
  out[2]=pz+c*(vz+2*v2z+2*v3z+v4z);
  out[3]=vx+c*(_aBuf[0]+2*_aBuf[3]+2*_aBuf[6]+_aBuf[9]);
  out[4]=vy+c*(_aBuf[1]+2*_aBuf[4]+2*_aBuf[7]+_aBuf[10]);
  out[5]=vz+c*(_aBuf[2]+2*_aBuf[5]+2*_aBuf[8]+_aBuf[11]);
}

const _DEFAULT_RHO=atmosphere();
const _nextBuf=new Float64Array(6);
function integrate(o){
  const p=vec(o.position,'position'),v=vec(o.velocity,'velocity'),sp=vec(o.spinRpm||[0,0,0],'spinRpm'),wind=vec(o.wind||[0,0,0],'wind');
  const rho=o.rho!==undefined?o.rho:(o.weather?atmosphere(o.weather):_DEFAULT_RHO),cd=o.cd??.35,dt=o.dt??1/240,tau=o.spinDecay??2,max=o.maxTime??12,sampleEvery=o.sampleEvery??1;
  if(![rho,cd,dt,max,sampleEvery].every(Number.isFinite)||rho<0||cd<0||dt<=0||dt>.05||max<=0||max>30||!Number.isInteger(sampleEvery)||sampleEvery<1||!(tau>0))throw Error('invalid integration settings');
  const target=o.targetY,ground=o.ground!==false,rec=o.recordSamples!==false;if(target!==undefined&&!Number.isFinite(target))throw Error('invalid target');
  if(ground&&p[2]<0)throw Error('starts underground');
  const kRad=Math.PI/30,sx=sp[0]*kRad,sy=sp[1]*kRad,sz=sp[2]*kRad;
  const wx=wind[0],wy=wind[1],wz=wind[2];
  const factor=0.5*rho*A/M;
  let px=p[0],py=p[1],pz=p[2],vx=v[0],vy=v[1],vz=v[2];
  let t=0,step=0,reason='timeout';
  const samples=rec?[{t,p:[px,py,pz],v:[vx,vy,vz]}]:null;
  const next=_nextBuf;
  while(t<max-1e-12){
    const h=Math.min(dt,max-t);
    stepAirInto(px,py,pz,vx,vy,vz,sx,sy,sz,wx,wy,wz,factor,cd,tau,t,h,next);
    let f=1,hit=null;
    if(ground&&next[2]<=0&&pz>=0&&next[5]<0){f=pz/(pz-next[2]);hit='ground';}
    if(target!==undefined&&(py-target)*(next[1]-target)<=0&&py!==next[1]){
      const z=(target-py)/(next[1]-py);
      if(z>=0&&z<=f){f=z;hit='plane';}
    }
    px+=(next[0]-px)*f;py+=(next[1]-py)*f;pz+=(next[2]-pz)*f;
    vx+=(next[3]-vx)*f;vy+=(next[4]-vy)*f;vz+=(next[5]-vz)*f;
    t+=h*f;step++;
    if(rec&&(hit||step%sampleEvery===0||t>=max-1e-12))samples.push({t,p:[px,py,pz],v:[vx,vy,vz]});
    if(hit){reason=hit;break;}
  }
  return {reason,time:t,position:[px,py,pz],velocity:[vx,vy,vz],samples:samples||[]};
}

function hitFlight({speedKmh,launchDeg,sprayDeg,spinRpm=1800,wind=[0,0,0],weather,wallHeight=3,fence=angle=>120-22*Math.abs(angle)/45,dt=1/240}){
  if(![speedKmh,launchDeg,sprayDeg,spinRpm,wallHeight].every(Number.isFinite)||speedKmh<=0||Math.abs(sprayDeg)>90||wallHeight<0)throw Error('invalid hit');
  const a=launchDeg*Math.PI/180,b=sprayDeg*Math.PI/180,s=speedKmh/3.6;
  const flight=integrate({position:[0,0,1],velocity:[s*Math.cos(a)*Math.sin(b),s*Math.cos(a)*Math.cos(b),s*Math.sin(a)],spinRpm:[spinRpm*Math.cos(b),-spinRpm*Math.sin(b),0],wind,weather,dt});
  let crossing=null;
  for(let i=1;i<flight.samples.length;i++){
    const l=flight.samples[i-1],r=flight.samples[i];
    const dist=q=>Math.hypot(q[0],q[1])-fence(Math.atan2(q[0],q[1])*180/Math.PI);
    const d0=dist(l.p),d1=dist(r.p);
    if(d0<0&&d1>=0){const f=-d0/(d1-d0),p=[l.p[0]+(r.p[0]-l.p[0])*f,l.p[1]+(r.p[1]-l.p[1])*f,l.p[2]+(r.p[2]-l.p[2])*f];crossing={t:l.t+(r.t-l.t)*f,p};break;}
  }
  return {...flight,distanceM:Math.hypot(flight.position[0],flight.position[1]),hangTime:flight.time,wallCrossing:crossing,homeRun:Math.abs(sprayDeg)<=45&&!!crossing&&crossing.p[2]>=wallHeight};
}

const EVENTS=['K','BB','HBP','HR','1B','2B','3B','OUT'];
function matchup(batter,pitcher,league,{prior=100,pitcherFatigue=0}={}){
  if(!Number.isFinite(prior)||prior<=0||!Number.isFinite(pitcherFatigue)||pitcherFatigue<0||pitcherFatigue>1)throw Error('invalid calibration');
  const base=EVENTS.map(k=>league[k]);
  if(!base.every(x=>Number.isFinite(x)&&x>0)||Math.abs(base.reduce((a,b)=>a+b,0)-1)>1e-8)throw Error('league distribution must sum to 1');
  function smooth(c){const n=EVENTS.map(k=>c[k]??0);if(!n.every(x=>Number.isFinite(x)&&x>=0))throw Error('invalid count');const total=n.reduce((a,b)=>a+b,0);return n.map((x,i)=>(x+prior*base[i])/(total+prior));}
  const b=smooth(batter),p=smooth(pitcher),weights=b.map((x,i)=>x*((1-pitcherFatigue)*p[i]+pitcherFatigue*base[i])/base[i]),sum=weights.reduce((a,b)=>a+b,0);
  return Object.fromEntries(EVENTS.map((k,i)=>[k,weights[i]/sum]));
}

const POS={P:[0,18.44],C:[0,-1.5],'1B':[21,25],'2B':[12,38],SS:[-12,38],'3B':[-21,25],LF:[-38,76],CF:[0,88],RF:[38,76]};
const B={home:[0,0],first:[19.4,19.4],second:[0,38.8],third:[-19.4,19.4]};
function planDefense({landing,hangTime,bases=[false,false,false],outs=0,fielders={},batterSpeed=7.5}){
  if(!Array.isArray(landing)||landing.length!==2||!landing.every(Number.isFinite)||!Number.isFinite(hangTime)||hangTime<0||!Number.isInteger(outs)||outs<0||outs>2||bases.length!==3||!Number.isFinite(batterSpeed)||batterSpeed<=0)throw Error('invalid situation');
  const positions=Object.keys(POS),players=positions.map(k=>({id:k,p:fielders[k]?.position||POS[k],speed:fielders[k]?.speed??6.5,reaction:fielders[k]?.reaction??.3}));
  if(players.some(p=>!Array.isArray(p.p)||p.p.length!==2||!p.p.every(Number.isFinite)||!Number.isFinite(p.speed)||p.speed<=0||!Number.isFinite(p.reaction)||p.reaction<0))throw Error('invalid fielder');
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),eta=(p,q)=>p.reaction+dist(p.p,q)/p.speed;
  const force=[true,bases[0],bases[0]&&bases[1],bases.every(Boolean)];const keys=['first','second','third','home'];const targets=keys.map((key,i)=>({key,p:B[key],force:!!force[i],runner:bases[i-1]??true}));const deep=Math.hypot(...landing)>45;let best=null;
  for(const primary of players){const arrive=eta(primary,landing),fieldAt=Math.max(arrive,hangTime),options=targets.filter(x=>x.force||x.runner).map(x=>({...x,throwTime:dist(landing,x.p)/28+.45}));for(const target of options){const deadline=target.key==='first'?27.43/batterSpeed:27.43/7.5;const slack=deadline-fieldAt-target.throwTime;const priority=target.force?(outs===2?1.4:1):.1;const score=slack+priority+(target.key==='home'&&bases[2]?.5:0);if(!best||score>best.score)best={primary,target,arrive,fieldAt,score,slack};}}
  const jobs=[{job:'field',p:landing},{job:'receive',p:best.target.p}];for(const k of keys)if(k!==best.target.key)jobs.push({job:'cover_'+k,p:B[k]});const mid=best.target.p.map((x,i)=>x+(landing[i]-x)*.45);jobs.push({job:deep?'relay':'backup_throw',p:mid});const d=dist(landing,best.target.p)||1;const back=best.target.p.map((x,i)=>x+(x-landing[i])*9/d);jobs.push({job:'backup_receiver',p:back},{job:'backup_field',p:[landing[0]*1.08,landing[1]+8]},{job:'contain',p:[0,55]});
  const rest=players.filter(p=>p.id!==best.primary.id),memo=new Map();function solve(j,mask){if(j===jobs.length)return {cost:0,ids:[]};const key=j+':'+mask;if(memo.has(key))return memo.get(key);let ans=null;for(let i=0;i<rest.length;i++)if(!(mask&(1<<i))){const sub=solve(j+1,mask|(1<<i)),cost=eta(rest[i],jobs[j].p)*(j===1?2:1)+sub.cost;if(!ans||cost<ans.cost)ans={cost,ids:[rest[i].id,...sub.ids]};}memo.set(key,ans);return ans;}const res=solve(1,0);return {target:best.target.key,force:best.target.force,fieldArrival:best.arrive,fieldAt:best.fieldAt,estimatedSlack:best.slack,assignments:jobs.map((j,i)=>({...j,player:i===0?best.primary.id:res.ids[i-1]}))};
}
const api={atmosphere,integrate,stepAirInto,hitFlight,matchup,planDefense,EVENTS};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BBLabCore=api;
})(typeof window==='undefined'?globalThis:window);
