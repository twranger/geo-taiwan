/* V4 independent, deterministic play ledger. Coordinate-free; no renderer dependency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BBRules=api;})(typeof window==='undefined'?globalThis:window,function(){'use strict';
const fail=(m)=>{throw new RangeError(m)};
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const unique=(a)=>new Set(a).size===a.length;
const idOk=x=>typeof x==='string'&&x.length>0;
// Input: original bases, batter, outs, ordered events with nondecreasing time.
// Each touch is one forward base; explicit tagup/appeal/reversal are not inferred.
function settle(input){
 const {bases,batter,outs,events,scoreType='out',walkoffNeeded=null}=input;
 if(!Array.isArray(bases)||bases.length!==3||!integer(outs,0,2)||!idOk(batter)||!Array.isArray(events))fail('invalid initial state');
 const ids=[batter,...bases.filter(x=>x!==null)];if(!ids.every(idOk)||!unique(ids))fail('duplicate/invalid runner');
 if(!['out','hit','hr','error','fc','sf','sh','walk','hbp'].includes(scoreType))fail('invalid scoring type');
 if(walkoffNeeded!==null&&!integer(walkoffNeeded,1,1000))fail('invalid walkoff threshold');
 const rs=new Map([[batter,{id:batter,origin:0,base:0,status:'live'}]]);
 bases.forEach((id,i)=>{if(id!==null)rs.set(id,{id,origin:i+1,base:i+1,status:'live'})});
 const original=[batter,...bases],runs=[],decisions=[];let nOut=outs,last=-Infinity,third=null,caught=false,stop=false,hitBase=0;
 const forceTarget=r=>{if(r.status!=='live'||caught||r.base!==r.origin)return null;if(r.origin===0)return 1;for(let i=0;i<r.origin;i++){const x=original[i];if(x===null||rs.get(x).status==='out')return null;}return r.origin+1;};
 for(const ev of events){
  if(!ev||!Number.isFinite(ev.t)||ev.t<0||ev.t<last)fail('events must have nondecreasing nonnegative timestamps');last=ev.t;
  if(stop||nOut===3)break;
  const r=rs.get(ev.runner);if(!r||r.status!=='live')fail('unknown or retired runner: '+ev.runner);
  if(ev.type==='touch'){
   if(ev.base!==r.base+1||!integer(ev.base,1,4))fail('must touch bases in order');
   // A trailing runner cannot touch the same base as an active lead runner, or pass one.
   if([...rs.values()].some(q=>q.origin>r.origin&&q.status==='live'&&q.base<=ev.base))fail('runner passes or overlaps lead runner');
   r.base=ev.base;if(r.id===batter)hitBase=r.base;
   if(r.base===4){r.status='scored';runs.push({runner:r.id,t:ev.t});if(walkoffNeeded!==null&&scoreType!=='hr'&&runs.length>=walkoffNeeded){
     // A forced winning run is not final until batter and forced runners reach the required bases.
     const pending=[...rs.values()].some(q=>forceTarget(q)!==null);
     if(!pending)stop=true;
   }}
  }else if(ev.type==='out'){
   if(!['tag','force','catch','appeal'].includes(ev.kind))fail('invalid out kind');
   const target=forceTarget(r);let kind=ev.kind;
   if(kind==='catch'){if(r.id!==batter||r.base!==0||caught)fail('invalid catch');caught=true;}
   if(kind==='force'&&(target===null||ev.base!==target))fail('not a legal force out');
   // A tag of a forced runner before reaching the forced base is still a force out.
   if(kind==='tag'&&target!==null&&r.origin>0)kind='force';
   // Appeals (missed bases/retouch) need explicit adjudication beyond this version.
   if(kind==='appeal')fail('appeal outs not supported in V4');
   r.status='out';nOut++;decisions.push({runner:r.id,t:ev.t,kind});
   if(nOut===3)third={runner:r.id,t:ev.t,kind,batterBeforeFirst:r.id===batter&&r.base===0};
  }else fail('unknown event type');
  if(walkoffNeeded!==null&&scoreType!=='hr'&&runs.length>=walkoffNeeded&&!third&&![...rs.values()].some(q=>forceTarget(q)!==null))stop=true;
 }
 let valid=third&&(third.kind==='force'||third.batterBeforeFirst)?[]:runs.filter(r=>!third||r.t<third.t);
 if(walkoffNeeded!==null&&scoreType!=='hr')valid=valid.slice(0,walkoffNeeded);
 const ended=nOut===3,walkoff=walkoffNeeded!==null&&valid.length>=walkoffNeeded&&!([...rs.values()].some(q=>forceTarget(q)!==null)&&!ended);
 const next=[null,null,null];
 if(!ended&&!walkoff){if([...rs.values()].some(q=>forceTarget(q)!==null))fail('unfinished forced advancement');for(const r of rs.values())if(r.status==='live'){if(r.base===0)fail('unfinished batter');if(next[r.base-1]!==null)fail('duplicate final base');next[r.base-1]=r.id;}}
 if(scoreType==='hr'&&(hitBase!==4||valid.length!==ids.length||decisions.length))fail('HR requires every runner to score');
 if(['walk','hbp'].includes(scoreType)&&(hitBase!==1||decisions.length))fail('invalid award');
 if(scoreType==='hit'&&hitBase<1)fail('hit requires batter reach first');
 if(scoreType==='hit'&&decisions.some(d=>d.kind==='force'&&d.runner!==batter))fail('force out of preceding runner is not a hit');
 if(scoreType==='sf'&&(!caught||!valid.length))fail('sacrifice fly needs catch and run in this model');
 if(scoreType==='sh'&&(!decisions.some(d=>d.runner===batter)||hitBase>0))fail('invalid sacrifice bunt');
 const stats={pa:1,ab:['walk','hbp','sf','sh'].includes(scoreType)?0:1,h:['hit','hr'].includes(scoreType)?1:0,bb:scoreType==='walk'?1:0,hbp:scoreType==='hbp'?1:0,sf:scoreType==='sf'?1:0,sh:scoreType==='sh'?1:0,hr:scoreType==='hr'?1:0,hitBases:scoreType==='hr'?4:scoreType==='hit'?hitBase:0,rbi:scoreType==='error'||(decisions.length>=2&&decisions.some(d=>d.kind==='force')&&decisions.some(d=>d.runner===batter))?0:valid.length};
 return {bases:next,outs:nOut,outsAdded:nOut-outs,runs:valid.length,scorers:valid.map(x=>x.runner),third,walkoff,ended,decisions,stats,runnerStates:[...rs.values()].map(x=>({...x}))};
}
// Generate advancement ledger for automatic hits. Lead runners move first; trailing runners cannot pass.
function hitPlan({bases,batter,outs,hitBases,extra=()=>0,walkoffNeeded=null}){
 if(!integer(hitBases,1,4))fail('invalid hit length');const events=[];let t=0,lead=4;
 for(let i=3;i>=1;i--){const id=bases[i-1];if(id===null)continue;let dest=Math.min(4,i+hitBases+Math.max(0,Math.min(1,Number(extra(i,id))||0)));if(lead<4)dest=Math.min(dest,lead-1);if(dest<i)fail('invalid destination');for(let b=i+1;b<=dest;b++)events.push({type:'touch',runner:id,base:b,t:++t});lead=dest;}
 for(let b=1;b<=hitBases;b++)events.push({type:'touch',runner:batter,base:b,t:++t});
 // Full ledger is kept for stats; final run cap applied by settle for non-HR.
 return {bases,batter,outs,events,scoreType:hitBases===4?'hr':'hit',walkoffNeeded};
}
function awardPlan({bases,batter,outs,scoreType='walk',walkoffNeeded=null}){let chain=0;while(chain<3&&bases[chain]!==null)chain++;let t=0;const events=[];for(let i=chain;i>=1;i--)events.push({type:'touch',runner:bases[i-1],base:i+1,t:++t});events.push({type:'touch',runner:batter,base:1,t:++t});return {bases,batter,outs,events,scoreType,walkoffNeeded};}
return {settle,hitPlan,awardPlan};});
