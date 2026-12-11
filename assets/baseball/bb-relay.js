/* V7 independent two-hop throw planner. World coordinates x,z in metres. */
(function(root){'use strict';const T=typeof module==='object'&&module.exports?require('./bb-tactics.js'):root.BBTactics;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pos=f=>[f.x,f.z];
function speed(f,d,power=.72){return (24+(f.arm??70)*.16+power*8)/(1+Math.max(0,d-35)*.009);}
function time(f,d,power=.72){return Math.max(.22,d/speed(f,d,power));}
function reach(f,q){return T.arrival(dist(pos(f),q),Math.max(1,f.maxSpeed||7),5,Math.hypot(f.vx||0,f.vz||0)*.5);}
function plan(s,base,idx,power=.72){const h=s.fielders[idx],bag=T.bags[base];if(!h||!bag)return null;const q=T.direct(s,base,idx);if(!q)return null;const receiver=s.fielders[q.idx],D=dist(pos(h),bag),direct={type:'direct',idx:q.idx,target:bag,time:time(h,D,power),arrival:Math.max(time(h,D,power),reach(receiver,bag))};let best=direct;
 if(D>=52&&['LF','CF','RF'].includes(h.pos)){const cover=T.refresh(s).cover,held=new Set(Object.values(cover));for(let i=0;i<s.fielders.length;i++){const f=s.fielders[i];if(i===idx||i===q.idx||held.has(i)||!['SS','2B','3B','1B','P'].includes(f.pos)||f.throwAnimT>0||f.diveT>0)continue;for(const fraction of [.38,.48,.58]){const target=bag.map((x,j)=>x+(pos(h)[j]-x)*fraction),a=dist(pos(h),target),b=dist(target,bag),t1=time(h,a,power);if(reach(f,target)>t1+.12)continue;const arrival=Math.max(t1+.32+time(f,b,power),reach(receiver,bag));if(arrival+.08<best.arrival)best={type:'relay',idx:i,finalIdx:q.idx,target,base,time:t1,arrival};}}}
 return {...best,directArrival:direct.arrival};}
function enabled(s){if(!T.enabled(s)||typeof location==='undefined')return false;const sp=new URLSearchParams(location.search);return sp.get('bbClassic')!=='1'&&sp.get('bbRelay')!=='0';}
function begin(s,route,base){s.relayPending=null;s.relayLeg=route?.type==='relay'?{base,idx:route.idx}:null;if(s.relayLeg)s.relayCount=(s.relayCount||0)+1;}
function received(s){const leg=s.relayLeg;s.relayLeg=null;if(!leg)return false;s.relayPending={base:leg.base,at:s.elapsed+.32};return true;}
function pending(s){if(!s.relayPending)return null;if(s.ball.state!=='held'){s.relayPending=null;return null;}if(s.ledger&&s.ledger.outs+s.outsRecorded>=3){s.relayPending=null;return null;}if(s.elapsed<s.relayPending.at)return {wait:true};const q=s.relayPending;s.relayPending=null;return {base:q.base};}
function clear(s){s.relayLeg=null;s.relayPending=null;}
const api={speed,time,plan,enabled,begin,received,pending,clear};if(typeof module==='object'&&module.exports)module.exports=api;else root.BBRelay=api;
})(typeof window==='undefined'?globalThis:window);
