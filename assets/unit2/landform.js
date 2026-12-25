/* 地形剖面、板塊時光機
   第二單元主頁（index.html）的程式。原本整段寫在 index.html 裡，2026-12-26 拆開。
   各檔依 index.html 裡的順序執行，共用最上層的變數（$、WORLD、gproj…），所以順序不能換；改了檔案要把 index.html 的 ?v= 加一。 */
"use strict";
/* =========================================================
   2. LANDFORM PROFILE
   ========================================================= */
/* ---------- 板塊時光機（PB2002 歐拉極，以臺灣西部所在的揚子板塊為不動參考） ---------- */
// SIMT（模擬到幾百萬年後）宣告在 globe.js：地球儀一開始就會讀它
const SIM_FRAME='YA';
const SIM_PRESETS=[[0,'現在'],[0.01,'1 萬年後'],[0.1,'10 萬年後'],[1,'100 萬年後'],[5,'500 萬年後'],[10,'1000 萬年後'],[20,'2000 萬年後'],[50,'5000 萬年後']];
const D2R=Math.PI/180;
const poleVec=([la,lo,w])=>{la*=D2R;lo*=D2R;w*=D2R;return [w*Math.cos(la)*Math.cos(lo),w*Math.cos(la)*Math.sin(lo),w*Math.sin(la)];};
const OMEGA={};
(function(){const f=poleVec(SIMD.POLES[SIM_FRAME]);for(const c in SIMD.POLES){const v=poleVec(SIMD.POLES[c]);OMEGA[c]=[v[0]-f[0],v[1]-f[1],v[2]-f[2]];}})();
// rotation of a [lon,lat] point by plate `code` after t Myr (Rodrigues formula)
function rotFn(code,t){
  const w=OMEGA[code];if(!t||!w)return p=>p;
  const n=Math.hypot(w[0],w[1],w[2]);if(!n)return p=>p;
  const k=[w[0]/n,w[1]/n,w[2]/n],a=n*t,c=Math.cos(a),s=Math.sin(a);
  return p=>{const la=p[1]*D2R,lo=p[0]*D2R;const v=[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)];
    const d=k[0]*v[0]+k[1]*v[1]+k[2]*v[2];
    const x=v[0]*c+(k[1]*v[2]-k[2]*v[1])*s+k[0]*d*(1-c),y=v[1]*c+(k[2]*v[0]-k[0]*v[2])*s+k[1]*d*(1-c),z=v[2]*c+(k[0]*v[1]-k[1]*v[0])*s+k[2]*d*(1-c);
    return [Math.atan2(y,x)/D2R,Math.asin(Math.max(-1,Math.min(1,z)))/D2R];};
}
const mapRings=(coords,f)=>coords.map(r=>r.map(f));
function rotGeom(geom,f){
  if(geom.type==='Polygon')return {type:'Polygon',coordinates:mapRings(geom.coordinates,f)};
  if(geom.type==='MultiPolygon')return {type:'MultiPolygon',coordinates:geom.coordinates.map(p=>mapRings(p,f))};
  if(geom.type==='LineString')return {type:'LineString',coordinates:geom.coordinates.map(f)};
  return geom;
}
// keep the 臺灣 country label on western Taiwan (PB2002 puts central Taiwan on the Philippine Sea plate; we follow the textbook split)
SIMD.ctyP[COUNTRIES.findIndex(c=>c[0]==='臺灣')]=SIM_FRAME;
COUNTRIES.forEach((c,i)=>{if(c[3]===0)SIMD.ctyP[i]=null;});   // ocean names stay put
const ringFeat=r=>fixWinding({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[r.map(p=>p.slice())]}});
const kmBetween=(a,b)=>d3.geoDistance(a,b)*6371;
const PLATE_BY={};PLATE_POLY.forEach(p=>{PLATE_BY[p.c]=p;});
const TWD_F=ringFeat(SIMD.TWD), CR_F=ringFeat(SIMD.CR), ISL_F=Object.entries(SIMD.ISL).map(([n,r])=>({n,f:ringFeat(r)}));
const REG_F=SIMD.REG.map(ringFeat);
const landCodes=list=>[...new Set(list.flat())];

/* --- globe layers --- */
const gDefs=gsvg.select('defs');
const gSimG=gsvg.insert('g',()=>gLake.node().parentNode).attr('class','g-simland').style('display','none');
const G_CODES=landCodes(SIMD.contP);
const gSimClips=G_CODES.map(c=>{const cp=gDefs.append('clipPath').attr('id','gsc-'+c);return {c,path:cp.append('path')};});
const gSimGroups=G_CODES.map(c=>{const g=gSimG.append('g').attr('clip-path',`url(#gsc-${c})`);
  const idx=SIMD.contP.map((l,i)=>l.includes(c)?i:-1).filter(i=>i>=0);
  return {c,paths:idx.map(i=>({i,el:g.append('path').attr('class','g-land')}))};});
const gTwW_clip=gDefs.append('clipPath').attr('id','gsc-tw-w');const gTwW_clipPath=gTwW_clip.append('path').attr('clip-rule','evenodd');
const gTwE_clip=gDefs.append('clipPath').attr('id','gsc-tw-e');const gTwE_clipPath=gTwE_clip.append('path');
const gTwW=gSimG.append('path').attr('class','g-tw').attr('clip-path','url(#gsc-tw-w)');
const gTwE=gSimG.append('path').attr('class','g-tw g-tw-cr').attr('clip-path','url(#gsc-tw-e)');
const gIsl=gSimG.selectAll('path.g-isl').data(ISL_F).join('path').attr('class','g-tw g-tw-cr g-isl');
let simGeo=null;   // rotated geometries for the current SIMT
function buildSimGeo(t){
  const rot={};const R=c=>rot[c]||(rot[c]=rotFn(c,t));
  return {
    plates:PLATE_POLY.map(p=>rotGeom(p.geom,R(p.c))),
    clip:Object.fromEntries(G_CODES.map(c=>[c,rotGeom(PLATE_BY[c].geom,R(c))])),
    cont:WORLD.map((f,i)=>Object.fromEntries((SIMD.contP[i]||[]).map(c=>[c,rotGeom(f.geometry,R(c))]))),
    twW:TWD_F.geometry, crW:CR_F.geometry,
    twE:rotGeom(TWD_F.geometry,R('PS')), crE:rotGeom(CR_F.geometry,R('PS')),
    isl:ISL_F.map(o=>rotGeom(o.f.geometry,R('PS'))),
    cty:COUNTRIES.map((d,i)=>SIMD.ctyP[i]?R(SIMD.ctyP[i])([d[1],d[2]]):[d[1],d[2]]),
    pl:PLATES.map((d,i)=>SIMD.plP[i]?R(SIMD.plP[i])(d.at):d.at),
    R
  };
}
function setGlobeSimMode(on){
  [gLand,gLake].forEach(s=>s.style('display',on?'none':null));
  gTw.style('display',on?'none':null);
  gSimG.style('display',on?null:'none');
  if(!on){gPoly.classed('sim',false).attr('d',d=>gpath(d.geom));}
}
function renderGlobeSim(){
  const s=gproj.scale(),G=simGeo;
  gSea.attr('d',gpath);gGrat.attr('d',gpath);
  gPoly.classed('sim',true).attr('d',(d,i)=>gpath(G.plates[i])).style('display',gLayer.poly?null:'none');
  gSimClips.forEach(o=>o.path.attr('d',gpath(G.clip[o.c])||''));
  gSimGroups.forEach(o=>o.paths.forEach(p=>p.el.attr('d',gpath(G.cont[p.i][o.c])||'')));
  gTwW_clipPath.attr('d',(gpath({type:'Sphere'})||'')+(gpath(G.crW)||''));
  gTwE_clipPath.attr('d',gpath(G.crE)||'');
  gTwW.attr('d',gpath(G.twW)||'');gTwE.attr('d',gpath(G.twE)||'');
  gIsl.attr('d',(d,i)=>gpath(G.isl[i])||'');
  gB.style('display','none');gMt.style('display','none');gEq.style('display','none');gPulse.style('opacity',0);
  d3.select('#gHalo').attr('r',s);
  gPl.each(function(d,i){const ll=G.pl[i];const v=vis(ll,0.4);const p=gproj(ll);d3.select(this).attr('x',p[0]).attr('y',p[1]).style('display',v?null:'none');});
  gCty.each(function(d,i){const ll=G.cty[i];const p=gproj(ll);const show=vis(ll,0.2)&&(d[3]<=1||s>R0*1.25)&&ctyFits(d,p);d3.select(this).attr('x',p[0]).attr('y',p[1]).style('display',show?null:'none');});
}

/* --- Taiwan close-up map --- */
const TS_W=600,TS_H=520;
const tsv=d3.select('#twsim');
const tsProj=d3.geoMercator().fitExtent([[0,0],[TS_W,TS_H]],{type:'MultiPoint',coordinates:[[116.6,19.4],[126.4,27.6]]}).clipExtent([[0,0],[TS_W,TS_H]]);
const tsPath=d3.geoPath(tsProj);
const tsDefs=tsv.append('defs');
tsv.append('rect').attr('width',TS_W).attr('height',TS_H).attr('class','ts-sea');
tsv.append('path').datum(d3.geoGraticule().step([2,2]).extent([[110,14],[132,32]])()).attr('class','m-grid').attr('d',tsPath);
const tsGhost=tsv.append('g').attr('class','ts-ghost');
tsGhost.selectAll('path').data(REG_F.concat([TWD_F])).join('path').attr('d',tsPath);
const TS_CODES=landCodes(SIMD.regP);
const tsClips=TS_CODES.map(c=>({c,path:tsDefs.append('clipPath').attr('id','tsc-'+c).append('path')}));
const tsLand=tsv.append('g');
const tsGroups=TS_CODES.map(c=>{const g=tsLand.append('g').attr('clip-path',`url(#tsc-${c})`);
  const idx=SIMD.regP.map((l,i)=>l.includes(c)?i:-1).filter(i=>i>=0);
  return {c,paths:idx.map(i=>({i,el:g.append('path').attr('class','m-land')}))};});
const tsTwWclip=tsDefs.append('clipPath').attr('id','tsc-tw-w').append('path').attr('clip-rule','evenodd');
const tsTwEclip=tsDefs.append('clipPath').attr('id','tsc-tw-e').append('path');
const tsTwW=tsv.append('path').attr('class','m-tw').attr('clip-path','url(#tsc-tw-w)');
const tsTwE=tsv.append('path').attr('class','ts-cr').attr('clip-path','url(#tsc-tw-e)');
const tsIsl=tsv.selectAll('path.ts-isl').data(ISL_F).join('path').attr('class','ts-cr ts-isl');
const VALLEY=SIMD.CR.slice(1,13);
const tsValley=tsv.append('path').attr('class','ts-valley').attr('d',tsPath({type:'LineString',coordinates:VALLEY}));
// labels: [text, lon, lat, plate or null for Taiwan-west, class, anchor]
const TS_LABELS=[['中國大陸',117.6,25.9,'YA','ts-lab',null],['臺灣海峽',119.4,23.55,'YA','ts-sea-lab',null],['臺灣',120.75,23.95,'YA','ts-lab big',null],
  ['海岸山脈',121.95,23.35,'PS','ts-lab cr','start'],['綠島',121.62,22.66,'PS','ts-lab sm','start'],['蘭嶼',121.7,22.04,'PS','ts-lab sm','start'],
  ['琉球群島',124.2,24.85,'ON','ts-lab',null],['菲律賓海',124.6,21.2,'YA','ts-sea-lab',null],['呂宋島',121.1,18.2,'PS','ts-lab',null]];
const tsLab=tsv.selectAll('text.tslab').data(TS_LABELS).join('text').attr('class',d=>'tslab '+d[4]).attr('text-anchor',d=>d[5]||'middle').text(d=>d[0]);
// fixed arrow + caption for present-day motion
const tsArrow=tsv.append('g').attr('class','ts-arrow');
(function(){const a=tsProj([124.6,22.3]),b=rotFn('PS',2.2)([124.6,22.3]),pb=tsProj(b);
  tsArrow.append('line').attr('x1',a[0]).attr('y1',a[1]).attr('x2',pb[0]).attr('y2',pb[1]);
  const ang=Math.atan2(pb[1]-a[1],pb[0]-a[0]);
  tsArrow.append('path').attr('d',`M${pb[0]},${pb[1]} l${-12*Math.cos(ang-0.45)},${-12*Math.sin(ang-0.45)} M${pb[0]},${pb[1]} l${-12*Math.cos(ang+0.45)},${-12*Math.sin(ang+0.45)}`);
  tsArrow.append('text').attr('x',a[0]+6).attr('y',a[1]+22).attr('text-anchor','middle').text('每年約 8 公分');})();
// scale bar (100 km at 23.5°N)
(function(){const p1=tsProj([126.0,19.95]),p0=tsProj([126.0-100/(111.32*Math.cos(23.5*D2R)),19.95]);
  const g=tsv.append('g').attr('class','ts-scale');
  g.append('path').attr('d',`M${p0[0]},${p0[1]-6}V${p0[1]}H${p1[0]}V${p0[1]-6}`);
  g.append('text').attr('x',(p0[0]+p1[0])/2).attr('y',p0[1]-10).attr('text-anchor','middle').text('100 公里');})();
const tsBadge=tsv.append('g').attr('class','ts-badge');
const tsBadgeBg=tsBadge.append('rect').attr('x',12).attr('y',12).attr('rx',10).attr('height',34);
const tsBadgeT=tsBadge.append('text').attr('x',24).attr('y',35);
function renderTwSim(t){
  const rot={};const R=c=>rot[c]||(rot[c]=rotFn(c,t));
  tsClips.forEach(o=>o.path.attr('d',tsPath(rotGeom(PLATE_BY[o.c].geom,R(o.c)))||''));
  tsGroups.forEach(o=>o.paths.forEach(p=>p.el.attr('d',tsPath(rotGeom(REG_F[p.i].geometry,R(o.c)))||'')));
  tsTwWclip.attr('d',`M0,0H${TS_W}V${TS_H}H0Z`+(tsPath(CR_F)||''));
  tsTwEclip.attr('d',tsPath(rotGeom(CR_F.geometry,R('PS')))||'');
  tsTwW.attr('d',tsPath(TWD_F));tsTwE.attr('d',tsPath(rotGeom(TWD_F.geometry,R('PS')))||'');
  tsIsl.attr('d',(d,i)=>tsPath(rotGeom(ISL_F[i].f.geometry,R('PS')))||'');
  tsGhost.style('display',t>0?null:'none');
  tsValley.classed('moved',t>0);
  tsLab.each(function(d){const p=tsProj(d[3]?R(d[3])([d[1],d[2]]):[d[1],d[2]]);
    const inView=p&&p[0]>8&&p[0]<TS_W-8&&p[1]>16&&p[1]<TS_H-6;
    d3.select(this).attr('x',p?p[0]:-99).attr('y',p?p[1]:-99).style('display',inView?null:'none');});
  const lab=simLabel(t);tsBadgeT.text(t>0?lab:'現在的位置');
  {const bb=tsBadgeT.node().getBBox();tsBadgeBg.attr('width',bb.width+24).attr('y',bb.y-7).attr('height',bb.height+14);}
}

/* --- world map (Pacific-centred, same rotations as the globe) --- */
let simView='tw';
const WS_W=600,WS_H=330;
const wsv=d3.select('#worldsim');
const wsProj=d3.geoNaturalEarth1().rotate([-150,0]).fitExtent([[6,6],[WS_W-6,WS_H-6]],{type:'Sphere'});
const wsPath=d3.geoPath(wsProj);
const wsDefs=wsv.append('defs');
wsv.append('rect').attr('width',WS_W).attr('height',WS_H).attr('class','ws-bg');
wsv.append('path').datum({type:'Sphere'}).attr('class','ws-sphere').attr('d',wsPath);
wsv.append('path').datum(d3.geoGraticule10()).attr('class','m-grid').attr('d',wsPath);
const wsGhost=wsv.append('g').attr('class','ts-ghost');
wsGhost.selectAll('path').data(WORLD.concat([TWD_F])).join('path').attr('d',wsPath);
const wsClips=G_CODES.map(c=>({c,path:wsDefs.append('clipPath').attr('id','wsc-'+c).append('path')}));
const wsLand=wsv.append('g');
const wsGroups=G_CODES.map(c=>{const g=wsLand.append('g').attr('clip-path',`url(#wsc-${c})`);
  const idx=SIMD.contP.map((l,i)=>l.includes(c)?i:-1).filter(i=>i>=0);
  return {c,paths:idx.map(i=>({i,el:g.append('path').attr('class','m-land')}))};});
const wsTwWclip=wsDefs.append('clipPath').attr('id','wsc-tw-w').append('path').attr('clip-rule','evenodd');
const wsTwEclip=wsDefs.append('clipPath').attr('id','wsc-tw-e').append('path');
const wsTwW=wsv.append('path').attr('class','m-tw').attr('clip-path','url(#wsc-tw-w)');
const wsTwE=wsv.append('path').attr('class','ts-cr').attr('clip-path','url(#wsc-tw-e)');
// labels: oceans and major countries only, so the small map stays readable
// placement priority: oceans, then Taiwan and its neighbours, then the rest
const WS_KEEP=['臺灣','中國','日本','澳洲','印尼','印度','俄羅斯','美國','加拿大','巴西','阿根廷','南非','墨西哥','格陵蘭','沙烏地阿拉伯','埃及'];
const WS_LAB=COUNTRIES.map((d,i)=>({d,i})).filter(o=>o.d[3]===0||WS_KEEP.includes(o.d[0]))
  .sort((a,b)=>(a.d[3]===0?-1:WS_KEEP.indexOf(a.d[0]))-(b.d[3]===0?-1:WS_KEEP.indexOf(b.d[0])));
const wsLab=wsv.selectAll('text.wslab').data(WS_LAB).join('text').attr('class',o=>'wslab'+(o.d[3]===0?' ocn':'')).attr('text-anchor','middle').text(o=>o.d[0]);
const wsBadge=wsv.append('g').attr('class','ts-badge');
const wsBadgeBg=wsBadge.append('rect').attr('x',10).attr('y',10).attr('rx',10).attr('height',30);
const wsBadgeT=wsBadge.append('text').attr('x',22).attr('y',31);
let wsGeo0=null;
function renderWorldSim(t){
  const G=t>0&&simGeo?simGeo:(wsGeo0||(wsGeo0=buildSimGeo(0)));
  wsClips.forEach(o=>o.path.attr('d',wsPath(G.clip[o.c])||''));
  wsGroups.forEach(o=>o.paths.forEach(p=>p.el.attr('d',wsPath(G.cont[p.i][o.c])||'')));
  wsTwWclip.attr('d',(wsPath({type:'Sphere'})||'')+(wsPath(G.crW)||''));
  wsTwEclip.attr('d',wsPath(G.crE)||'');
  wsTwW.attr('d',wsPath(G.twW)||'');wsTwE.attr('d',wsPath(G.twE)||'');
  wsGhost.style('display',t>0?null:'none');
  wsBadgeT.text(t>0?simLabel(t):'現在的位置');
  const bb0=wsBadgeT.node().getBBox();const placed=[[0,0,bb0.x+bb0.width+18,bb0.y+bb0.height+12]];   // the time badge
  wsLab.each(function(o){const p=wsProj(G.cty[o.i]);const el=d3.select(this).style('display',null).attr('x',p?p[0]:-99).attr('y',p?p[1]:-99);
    if(!p){el.style('display','none');return;}
    const b=this.getBBox();const box=[b.x-2,b.y-1,b.x+b.width+2,b.y+b.height+1];
    const ok=box[0]>3&&box[2]<WS_W-3&&box[1]>3&&box[3]<WS_H-3&&!placed.some(q=>box[0]<q[2]&&box[2]>q[0]&&box[1]<q[3]&&box[3]>q[1]);
    if(ok)placed.push(box);el.style('display',ok?null:'none');});
  wsBadgeT.text(t>0?simLabel(t):'現在的位置');
  {const bb=wsBadgeT.node().getBBox();wsBadgeBg.attr('width',bb.width+24).attr('y',bb.y-6).attr('height',bb.height+12);}
}
function worldText(t,n){
  if(!(t>0))return '全世界的板塊都在動：大西洋每年變寬約 2 公分，澳洲每年往北靠近亞洲約 7 公分，太平洋板塊帶著洛杉磯每年往北走約 5 公分。拉動時間，看看世界地圖會怎麼變。';
  const lab=simLabel(t);
  const atl=n.atl[1]-n.atl[0],syd=n.tpeSyd[0]-n.tpeSyd[1],la=n.laSf[1]-n.laSf[0];
  let s=`${lab}，大西洋變寬了約 ${fmtKm(atl)} 公里，澳洲往亞洲靠近了約 ${fmtKm(syd)} 公里，`;
  s+=la<0?`洛杉磯和舊金山的距離縮短了 ${fmtKm(-la)} 公里。`:`洛杉磯已經往北越過舊金山，兩地又拉開到 ${fmtKm(n.laSf[1])} 公里。`;
  if(t<=0.1)s+='這些變化放在世界地圖上還小到看不出來。';
  else if(t<=1)s+='世界地圖上仍然很難看出差別，一百萬年對地球來說並不長。';
  else if(t<=5)s+='世界地圖上開始看得出一點移動：虛線是現在的位置。';
  else s+='照這個速度，澳洲會撞上東南亞、大西洋越來越寬、印度繼續往北擠。不過這麼長的時間裡板塊本身也會改變，地圖只是「照現在的速度一直走」的想像。';
  return s;
}
function setSimView(v){
  simView=v;
  document.querySelectorAll('#simTabs [data-v]').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));
  $('#twsim').style.display=v==='tw'?'':'none';$('#worldsim').style.display=v==='world'?'':'none';
  if(v==='tw')renderTwSim(SIMT);else renderWorldSim(SIMT);
  simInfo.innerHTML=simInfoHtml(SIMT,simIdx);
}

/* --- numbers + explanation --- */
const SIM_PTS={cr:[[121.38,23.1],'PS'],tpe:[[121.5,25.03],'YA'],syd:[[151.2,-33.87],'AU'],nyc:[[-74.0,40.7],'NA'],lis:[[-9.14,38.72],'EU'],
  la:[[-118.25,34.05],'PA'],sf:[[-122.42,37.77],'NA']};
const fmtKm=v=>v>=100?Math.round(v).toLocaleString('zh-TW'):v>=10?v.toFixed(0):v.toFixed(1);
const simLabel=t=>{const p=SIM_PRESETS.find(p=>Math.abs(p[0]-t)<1e-9);if(p)return p[1];
  const y=t*1e6;return y>=1e8?(y/1e8).toFixed(1)+' 億年後':y>=1e4?Math.round(y/1e4).toLocaleString('zh-TW')+' 萬年後':Math.round(y)+' 年後';};
function simNumbers(t){
  const m={};for(const k in SIM_PTS){const [ll,c]=SIM_PTS[k];m[k]=rotFn(c,t)(ll);}
  const az=(a,b)=>{const [l1,p1,l2,p2]=[a[0],a[1],b[0],b[1]].map(v=>v*D2R);const y=Math.sin(l2-l1)*Math.cos(p2),x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(l2-l1);return (Math.atan2(y,x)/D2R+360)%360;};
  return {cr:kmBetween(SIM_PTS.cr[0],m.cr),crAz:az(SIM_PTS.cr[0],m.cr),
    tpeSyd:[kmBetween(SIM_PTS.tpe[0],SIM_PTS.syd[0]),kmBetween(m.tpe,m.syd)],
    atl:[kmBetween(SIM_PTS.nyc[0],SIM_PTS.lis[0]),kmBetween(m.nyc,m.lis)],
    laSf:[kmBetween(SIM_PTS.la[0],SIM_PTS.sf[0]),kmBetween(m.la,m.sf)]};
}
const dirName=a=>['北','東北','東','東南','南','西南','西','西北'][Math.round(a/45)%8];
const TW_TEXT=[
  '菲律賓海板塊正以每年約 8 公分的速度往西北推向臺灣，和 GPS 量到蘭嶼相對澎湖的移動速度相符。花東縱谷就是兩個板塊的交界：縱谷以東的海岸山脈和綠島、蘭嶼在菲律賓海板塊上，縱谷以西屬於歐亞板塊。',
  '1 萬年對人類很長，對板塊卻很短：海岸山脈只往西北移動了不到 1 公里，地圖上看不出來。不過這段時間累積的推擠，會一次又一次以地震釋放出來。',
  '10 萬年後海岸山脈約往西北移動 8 公里。放大圖上橘色的海岸山脈開始和臺灣其他地方重疊：重疊代表兩塊地殼互相擠壓。',
  '100 萬年後，模擬中的海岸山脈已經「疊」到中央山脈上。真實世界裡岩石不會疊在空中，而是被擠壓、變厚、往上抬升，所以臺灣的山會繼續長高，同時也被河流與雨水侵蝕。',
  '500 萬年後，模擬中的海岸山脈已經推到臺灣海峽。其實臺灣島大約就是在過去 500 至 600 萬年間，由這種碰撞造出來的（蓬萊造山運動）。地質學家推估，碰撞會慢慢往南移動，北部則因沖繩海槽張裂而逐漸下沉，宜蘭平原就是海槽張裂的西端。',
  '1000 萬年以後，板塊邊界本身也會移動、改變形狀，下面這張圖只是「如果照現在的速度一直走」的想像，不是預言。',
  '2000 萬年以後，圖中的重疊與空隙在真實世界會變成新的山脈、海溝和海底，板塊本身的形狀也早已不同。看看地球儀：澳洲越來越靠近亞洲，大西洋越來越寬。',
  '5000 萬年後的世界已經面目全非。這麼長的時間裡板塊會生成、分裂、消失，剛體旋轉的模擬只能當作思考題。'];
function simInfoHtml(t,i){
  const n=simNumbers(t);const lab=simLabel(t);
  const d=(a)=>{const diff=a[1]-a[0];return `${fmtKm(a[1])} 公里 <span class="sim-delta">${t>0?(diff>=0?'＋':'－')+fmtKm(Math.abs(diff)):''}</span>`;};
  return `<div class="label">板塊時光機</div><h3 style="margin-top:2px">${t>0?lab+'的臺灣與世界':'現在的板塊運動'}</h3>
  <p style="margin-top:8px">${simView==='world'?worldText(t,n):TW_TEXT[i]}</p>
  <div class="stats">
    <div class="stat"><div class="k">海岸山脈往${t>0?dirName(n.crAz):'西北'}移動</div><div class="v num">${t>0?fmtKm(n.cr)+' 公里':'每年約 8 公分'}</div></div>
    <div class="stat"><div class="k">臺北到雪梨（澳洲往北靠近亞洲）</div><div class="v num">${d(n.tpeSyd)}</div></div>
    <div class="stat"><div class="k">紐約到里斯本（大西洋變寬）</div><div class="v num">${d(n.atl)}</div></div>
    <div class="stat"><div class="k">洛杉磯到舊金山（洛杉磯在太平洋板塊上往北走）</div><div class="v num">${d(n.laSf)}</div></div>
  </div>
  <details class="sim-faq"><summary>花東縱谷會跑到東海去嗎？</summary><p>不會。花東縱谷是兩個板塊的交界線，菲律賓海板塊是往<b>西北</b>撞進臺灣，不是往北滑向東海（東海在臺灣的北方偏東）。海岸山脈會繼續擠進臺灣、讓山變高；照現在的方向，它是朝臺灣海峽和中國大陸推過去。</p></details>
  <p class="note" style="margin-top:12px">這是怎麼算的？依照科學家量測的各板塊移動速度（PB2002 板塊模型），假設板塊一直照現在的速度移動、而且不會變形，並以臺灣西部為不動的參考點。臺灣附近依課本，以花東縱谷為兩個板塊的交界。地震、板塊邊界和地形標記都是現在的位置，所以時光機啟動時會先隱藏。</p>`;
}
const simInfo=$('#simInfo'),simSlider=$('#simT'),simOut=$('#simLab'),simPlay=$('#simPlay'),gSimBadge=$('#gSimBadge');
let simIdx=0,simAnim=null,simPlaying=false;
function applySim(t,i){
  SIMT=t;
  const on=t>0;
  if(on){simGeo=buildSimGeo(t);}
  setGlobeSimMode(on);
  if(on)renderGlobeSim();else renderGlobe();
  if(simView==='tw')renderTwSim(t);else renderWorldSim(t);
  if(i!=null){simInfo.innerHTML=simInfoHtml(t,i);}
  simOut.textContent=simLabel(t);
  gSimBadge.hidden=!on;if(on)gSimBadge.querySelector('b').textContent=simLabel(t);
}
function goSim(i,animate){
  i=Math.max(0,Math.min(SIM_PRESETS.length-1,i));
  const t0=SIMT,t1=SIM_PRESETS[i][0];simIdx=i;simSlider.value=i;
  if(simAnim){d3.interrupt(document.documentElement,'sim');simAnim=null;}
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!animate||reduce||t0===t1){applySim(t1,i);return Promise.resolve();}
  // interpolate in log-time so each step feels even
  const L=v=>Math.log10(v+0.001);const a=L(t0),b=L(t1);
  return new Promise(res=>{simAnim=d3.transition('sim').duration(1100).ease(d3.easeCubicInOut)
    .tween('sim',()=>k=>{const v=Math.max(0,Math.pow(10,a+(b-a)*k)-0.001);applySim(k===1?t1:v,k===1?i:null);})
    .on('end',()=>{simAnim=null;applySim(t1,i);res();}).on('interrupt',res);});
}
simSlider.addEventListener('input',()=>{stopSimPlay();goSim(+simSlider.value,true);});
function stopSimPlay(){simPlaying=false;simPlay.setAttribute('aria-pressed','false');simPlay.querySelector('.ico').innerHTML='<i class="ic ic-play" aria-hidden="true"></i>';simPlay.querySelector('.txt').textContent='播放';}
simPlay.addEventListener('click',async()=>{
  if(simPlaying){stopSimPlay();return;}
  simPlaying=true;simPlay.setAttribute('aria-pressed','true');simPlay.querySelector('.ico').innerHTML='<i class="ic ic-pause" aria-hidden="true"></i>';simPlay.querySelector('.txt').textContent='暫停';
  let i=simIdx>=SIM_PRESETS.length-1?0:simIdx;
  if(i===0){await goSim(0,false);}
  while(simPlaying&&i<SIM_PRESETS.length-1){i++;await goSim(i,true);if(!simPlaying)break;await new Promise(r=>setTimeout(r,1400));}
  stopSimPlay();
});
$('#gSimReset').addEventListener('click',()=>{stopSimPlay();goSim(0,true);});
$('#simTicks').innerHTML=SIM_PRESETS.map((p,i)=>`<button type="button" data-i="${i}">${p[1].replace('後','')}</button>`).join('');
$('#simTicks').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;stopSimPlay();goSim(+b.dataset.i,true);});
applySim(0,0);
$('#simTabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)setSimView(b.dataset.v);});

const PF=[
 {k:'sea',n:'臺灣海峽',x0:0,x1:90},
 {k:'plain',n:'平原',x0:90,x1:250,d:'平坦廣闊、地勢低。早期人們在西部平原種稻，現在房屋、道路、工廠最密集。',ex:'嘉南平原、宜蘭平原、屏東平原',use:'稻田、魚塭、都市、工業區',ref:'p.43–44'},
 {k:'tab',n:'台地',x0:250,x1:370,d:'地勢比平原稍高，頂部平坦。因為取水不容易，早期居民挖「埤塘」儲存雨水灌溉。',ex:'桃園台地、林口台地、八卦台地',use:'埤塘、稻田；機場擴建時填平埤塘',ref:'p.45'},
 {k:'basin',n:'盆地',x0:370,x1:510,d:'四周高、中間平坦。早期在盆地中央種田，後來因交通和政府機關進駐，發展成都市。',ex:'臺北盆地、臺中盆地、埔里盆地',use:'早期農田 → 現在高樓林立的都市',ref:'p.44'},
 {k:'hill',n:'丘陵',x0:510,x1:620,d:'地勢起伏不平，比山地低。早期利用平緩山坡種茶樹、果樹，後來有些地方發展成高科技產業的城市。',ex:'竹東丘陵、苗栗丘陵',use:'茶園、果園；新竹科學園區',ref:'p.46'},
 {k:'mtn',n:'山地',x0:620,x1:790,d:'高聳陡峭，開發限制多。早期伐木，現在多保護森林，部分轉型為森林遊樂區。河川從山地發源，坡度陡、水流急。',ex:'中央山脈、雪山山脈、玉山山脈、阿里山山脈',use:'森林、水庫、森林遊樂區（八仙山）、高山農業',ref:'p.47–48'},
 {k:'east',n:'縱谷・海岸山脈',x0:790,x1:880,d:'花東縱谷正是兩個板塊碰撞的交界。縱谷東邊的海岸山脈原本是菲律賓海板塊上的火山島弧（呂宋島弧），被推過來撞上臺灣。東部海岸陡峭多斷崖，早期和外地往來不方便，鐵路通車後才方便許多。',ex:'花東縱谷、海岸山脈、清水斷崖',use:'稻田、鐵公路、觀光',ref:'p.51'},
 {k:'pac',n:'太平洋',x0:880,x1:960}
];
const psvg=d3.select('#profile');
const SEA_Y=210;
// ground profile (x,y) west -> east
const prof=[[0,232],[60,226],[90,212],[250,206],[262,184],[370,180],[382,150],[400,140],[420,176],[490,178],[500,146],[515,140],[540,124],[560,134],[580,110],[600,120],[620,96],[640,60],[660,74],[680,30],[692,16],[705,40],[725,22],[745,58],[770,86],[790,150],[805,176],[830,176],[845,128],[860,120],[872,170],[882,212],[930,234],[960,240]];
psvg.append('rect').attr('x',0).attr('y',-28).attr('width',960).attr('height',428).attr('fill','var(--surface)');
// plates under
psvg.append('rect').attr('x',0).attr('y',250).attr('width',960).attr('height',150).attr('fill','var(--surface-2)');
psvg.append('text').attr('class','pf-txt').attr('x',420).attr('y',360).text('地函');
psvg.append('path').attr('class','pf-plate-eu').attr('d','M0,250 L800,250 C840,272 872,322 905,400 L835,400 C808,345 782,308 740,300 L0,300 Z');
psvg.append('path').attr('class','pf-plate-ph').attr('d','M800,250 L960,250 L960,400 L905,400 C872,322 840,272 800,250 Z');
psvg.append('text').attr('class','pf-txt b').attr('x',40).attr('y',290).text('歐亞板塊');
[['菲律賓',918,345],['海板塊',918,363]].forEach(([t,x,y])=>psvg.append('text').attr('class','pf-txt b').attr('x',x).attr('y',y).attr('text-anchor','middle').text(t));
const arr=psvg.append('g').attr('transform','translate(912,288)');
arr.append('path').attr('d','M38,0 L-22,0').attr('stroke','var(--typhoon)').attr('stroke-width',4).attr('fill','none');
arr.append('path').attr('d','M-22,-8 L-36,0 L-22,8Z').attr('fill','var(--typhoon)');
psvg.append('text').attr('class','pf-txt b').attr('x',822).attr('y',372).attr('text-anchor','end').text('歐亞板塊邊緣往東隱沒到菲律賓海板塊下方 ↘');
psvg.append('text').attr('class','pf-txt').attr('x',822).attr('y',392).attr('text-anchor','end').text('菲律賓海板塊往西北推擠，每年約 7–8 公分');
[['中央山脈：歐亞板塊邊緣',612,34],['被擠壓、抬升',612,50]].forEach(([t,x,y])=>psvg.append('text').attr('class','pf-txt').attr('x',x).attr('y',y).attr('text-anchor','end').text(t));
[['海岸山脈：菲律賓海板塊上',955,86],['的呂宋島弧撞上臺灣',955,102]].forEach(([t,x,y])=>psvg.append('text').attr('class','pf-txt').attr('x',x).attr('y',y).attr('text-anchor','end').text(t));
psvg.append('line').attr('x1',852).attr('y1',108).attr('x2',852).attr('y2',122).attr('stroke','var(--muted)');
// sea
psvg.append('rect').attr('class','pf-sea').attr('x',0).attr('y',SEA_Y).attr('width',960).attr('height',40);
const area=d3.area().x(d=>d[0]).y0(250).y1(d=>d[1]).curve(d3.curveCatmullRom.alpha(.5));
psvg.append('path').attr('class','pf-ground').attr('d',area(prof));
psvg.append('line').attr('x1',0).attr('x2',960).attr('y1',SEA_Y).attr('y2',SEA_Y).attr('stroke','var(--wind)').attr('stroke-dasharray','4 4').attr('stroke-opacity',.5);
psvg.append('text').attr('class','pf-txt').attr('x',8).attr('y',SEA_Y-6).text('海平面');
// little details: houses on plain/basin, ponds on tableland, tea rows on hills, trees on mountains
const det=psvg.append('g');
[[120,206],[140,206],[160,206],[200,206],[215,206],[430,178],[445,178],[460,178],[470,178]].forEach(([x,y])=>det.append('path').attr('d',`M${x-5},${y} v-8 l5,-5 l5,5 v8 z`).attr('fill','var(--ink)').attr('fill-opacity',.55));
[[290,182],[335,181]].forEach(([x,y])=>det.append('ellipse').attr('cx',x).attr('cy',y).attr('rx',14).attr('ry',3).attr('fill','var(--rain)'));
[[530,128],[552,128],[574,118],[596,118]].forEach(([x,y])=>det.append('path').attr('d',`M${x-6},${y} q6,-8 12,0`).attr('fill','none').attr('stroke','var(--leaf)').attr('stroke-width',3));
[[640,66],[660,80],[700,40],[730,40],[760,76]].forEach(([x,y])=>det.append('path').attr('d',`M${x},${y-14} l6,12 h-12 z`).attr('fill','var(--leaf)'));
psvg.append('text').attr('class','pf-txt b').attr('x',692).attr('y',10).attr('text-anchor','middle').text('玉山 3,952 m');
const zones=psvg.append('g').selectAll('g').data(PF.filter(z=>z.d)).join('g').attr('class','pf-zone').attr('tabindex',0).attr('role','button');
zones.append('rect').attr('class','hit').attr('x',d=>d.x0).attr('y',0).attr('width',d=>d.x1-d.x0).attr('height',250).attr('rx',8);
zones.append('text').attr('x',d=>(d.x0+d.x1)/2).attr('y',272).text(d=>d.n);
psvg.selectAll('.pf-lab-sea').data(PF.filter(z=>!z.d)).join('text').attr('class','pf-txt').attr('x',d=>(d.x0+d.x1)/2).attr('y',236).attr('text-anchor','middle').text(d=>d.n);
psvg.append('text').attr('class','pf-txt').attr('x',8).attr('y',16).text('臺灣中部東西向剖面示意圖（高度有誇大）');
psvg.append('text').attr('class','pf-txt').attr('x',8).attr('y',395).text('西 ←');
function pickPF(d){
  zones.classed('on',z=>z===d);
  $('#pfInfo').innerHTML=`<div class="label">地形 · 課本 ${d.ref}</div><h3 style="margin-top:2px">${d.n}</h3><p style="margin-top:8px">${d.d}</p>
  <div class="stats"><div class="stat"><div class="k">臺灣的例子</div><div class="v">${d.ex}</div></div><div class="stat"><div class="k">土地利用</div><div class="v">${d.use}</div></div></div>`;
}
zones.on('click',(e,d)=>pickPF(d)).on('keydown',(e,d)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickPF(d);}});
pickPF(PF[2]);
