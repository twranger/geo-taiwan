/* 颱風路徑
   第二單元主頁（index.html）的程式。原本整段寫在 index.html 裡，2026-12-26 拆開。
   各檔依 index.html 裡的順序執行，共用最上層的變數（$、WORLD、gproj…），所以順序不能換；改了檔案要把 index.html 的 ?v= 加一。 */
"use strict";
/* =========================================================
   3. TYPHOONS (1945–2024 IBTrACS + 2025 local records)
   ========================================================= */
const CAT=['','輕度颱風','中度颱風','強烈颱風'];
const catColor=c=>css(['','--cat1','--cat2','--cat3'][c]);
const KT=(ms,k)=>ms==null?(k==null?'—':'約 '+(k*0.5144).toFixed(1)+' m/s（'+k+' 節）'):(ms.toFixed(1)+' m/s（'+k+' 節）');
const linePath=d3.line();
const tsvg=d3.select('#tymap');
const tproj=d3.geoMercator().fitExtent([[0,0],[800,600]],{type:'MultiPoint',coordinates:[[100,4],[160,40]]});
const tpath=d3.geoPath(tproj);
tsvg.append('rect').attr('width',800).attr('height',600).attr('fill','var(--sea)');
const tg=tsvg.append('g');
d3.range(100,161,10).forEach(d=>tg.append('path').attr('class','m-grid').attr('d',linePath([tproj([d,4]),tproj([d,40])])));
d3.range(10,41,10).forEach(d=>tg.append('path').attr('class','m-grid').attr('d',linePath([tproj([100,d]),tproj([160,d])])));
d3.range(100,161,10).forEach(d=>{const p=tproj([d,4]);const rt=p[0]>720;tg.append('text').attr('class','m-grid-t').attr('x',rt?p[0]-3:p[0]+3).attr('y',592).attr('text-anchor',rt?'end':null).text(d+'°E');});
d3.range(10,41,10).forEach(d=>{const p=tproj([100,d]);tg.append('text').attr('class','m-grid-t').attr('x',4).attr('y',p[1]-3).text(d+'°N');});
tg.append('g').selectAll('path').data(WORLD).join('path').attr('class','m-land').attr('d',tpath);
tg.append('g').selectAll('path').data(LAKE).join('path').attr('fill','var(--sea)').attr('d',tpath);
tg.append('path').datum(TAIWAN).attr('class','m-tw').attr('d',tpath);
tg.append('path').attr('class','m-trop').attr('d',linePath([tproj([100,23.44]),tproj([160,23.44])]));
tg.append('text').attr('class','m-trop-t').attr('x',tproj([150,23.44])[0]).attr('y',tproj([150,23.44])[1]-5).text('北回歸線');
COUNTRIES.forEach(c=>{const p=tproj([c[1],c[2]]);if(p[0]<0||p[0]>800||p[1]<0||p[1]>600)return;
  const t=tg.append('text').attr('x',Math.min(770,Math.max(30,p[0]))).attr('y',p[1]).attr('class',c[3]===0?'m-ocn':(c[3]===1?'m-cty':'m-cty'));
  if(c[3]===2)t.attr('font-size',12).attr('fill-opacity',.55);
  if(c[3]===1&&c[0]==='臺灣')t.attr('y',p[1]-18).attr('font-size',15.5).attr('fill-opacity',1);
  t.text(c[0]);});
const trkLayer=tsvg.append('g');
const playDot=tsvg.append('g').style('display','none');
function spiralPath(r){return `M0,${-r} A${r},${r} 0 0 1 ${r*.95},${r*.3} L${r*.3},${r*.15} A${r*.35},${r*.35} 0 0 0 0,${-r*.35} Z M0,${r} A${r},${r} 0 0 1 ${-r*.95},${-r*.3} L${-r*.3},${-r*.15} A${r*.35},${r*.35} 0 0 0 0,${r*.35} Z`;}
playDot.append('circle').attr('r',16).attr('fill','var(--typhoon)').attr('fill-opacity',.18);
playDot.append('path').attr('d',spiralPath(9)).attr('fill','var(--typhoon)').attr('class','pd-sp');
const playLab=playDot.append('text').attr('y',-20).attr('text-anchor','middle').attr('class','m-grid-t').attr('font-size',14.5).attr('fill','var(--ink)');
// split a track into runs of constant category (runs share boundary points)
function segsOf(tr){const segs=[];let cur=[];tr.forEach(p=>{if(p[4]===1&&cur.length){segs.push(cur);cur=[];}cur.push(p);});if(cur.length)segs.push(cur);return segs;}
function runsOf(tr){const runs=[];segsOf(tr).forEach(sg=>{let cur=null;sg.forEach(p=>{if(!cur){cur={c:p[2],pts:[p]};return;}cur.pts.push(p);if(p[2]!==cur.c){runs.push(cur);cur={c:p[2],pts:[p]};}});if(cur&&cur.pts.length>1)runs.push(cur);});return runs;}
const tgroups=trkLayer.selectAll('g').data(STORMS).join('g').attr('class','trk-g');
tgroups.each(function(d){
  const g=d3.select(this);
  const pts=d.tr.map(p=>tproj([p[0],p[1]]));
  if(pts.length<1)return;
  segsOf(d.tr).forEach(sg=>g.append('path').attr('class','hit').attr('d',linePath(sg.map(p=>tproj([p[0],p[1]])))));
  runsOf(d.tr).forEach(r=>g.append('path').attr('class','trk').attr('data-c',r.c).attr('d',linePath(r.pts.map(p=>tproj([p[0],p[1]])))).attr('stroke',catColor(r.c)));
});
tgroups.on('click',(e,d)=>selectTy(tySel===d?null:d));
let tySel=null, tyChip='all', tyDecade='all', tyQ='';
let catSet=new Set([1,2,3]);
const tyCard=d3.select('#tyCard').node();
function spiralSvg(color,spin){return `<svg class="spiral${spin?' spin':''}" viewBox="-12 -12 24 24"><path d="${spiralPath(11)}" fill="${color}"/><circle r="2.2" fill="var(--surface)"/></svg>`;}
function passF(d){
  if(tyChip==='land'&&!d.lf)return false;
  if(tyChip==='pass'&&d.lf)return false;
  if(catSet.size&&!catSet.has(d.cat))return false;
  if(tyDecade!=='all'&&Math.floor(d.y/10)*10!==+tyDecade)return false;
  if(tyQ){const hay=((d.zh||'')+' '+(d.en||'')+' '+d.y+' '+d.id).toLowerCase();if(!hay.includes(tyQ))return false;}
  return true;
}
// decade selector
(function(){const sel=document.getElementById('tyDec');const decs=[...new Set(STORMS.map(d=>Math.floor(d.y/10)*10))].sort((a,b)=>a-b);
  sel.innerHTML='<option value="all">全部年代</option>'+decs.map(x=>`<option value="${x}">${x}s 年代</option>`).join('');
  sel.addEventListener('change',()=>{tyDecade=sel.value;refreshTy();});
  document.getElementById('tySearch').addEventListener('input',e=>{tyQ=e.target.value.trim().toLowerCase();refreshTy();});
})();
const tyListEl=d3.select('#tyList');
function labelsFor(d){
  tgroups.each(function(x){const g=d3.select(this);g.selectAll('.tdt,.tnm').remove();
    if(x!==d||!x.tr.length)return;
    const pt=p=>tproj([p[0],p[1]]);
    g.selectAll('.tdt').data(x.tr.filter(p=>p[3])).join('text').attr('class','tdt').attr('x',p=>pt(p)[0]+6).attr('y',p=>pt(p)[1]+4).text(p=>p[3]);
    const s0=pt(x.tr[0]);g.append('text').attr('class','tnm').attr('x',s0[0]).attr('y',s0[1]-10).attr('text-anchor','middle').text((x.zh||x.en)+' '+x.y);
    g.raise();
  });
}
function refreshTy(){
  tgroups.style('display',d=>passF(d)?null:'none')
         .classed('sel',d=>d===tySel).classed('dim',d=>!!tySel&&d!==tySel);
  if(tySel)tgroups.filter(d=>d===tySel).raise();
  const list=STORMS.filter(passF).slice().reverse();
  d3.select('#tyCount').text(`共 ${list.length} 個颱風${list.length<STORMS.length?`（全部 ${STORMS.length} 個）`:''}${list.length>80?'，名單先列出前 80 個，可以用年代或名稱查詢':''}。`);
  tyListEl.selectAll('button').remove();
  list.slice(0,80).forEach(d=>{
    tyListEl.append('button').attr('class','ty-item').attr('aria-pressed',tySel===d?'true':'false')
      .on('click',()=>selectTy(tySel===d?null:d))
      .html(`<span class="cat c${d.cat}" style="background:${catColor(d.cat)}" title="${CAT[d.cat]}">${['','輕','中','強'][d.cat]}</span><span class="yr num">${d.y}</span><span class="nm">${d.zh||d.en}</span>`);
  });
}
function tyDefaultHtml(){
  const list=STORMS.filter(passF);
  const lf=list.filter(d=>d.lf).length, strong=list.filter(d=>d.cat===3).length;
  const yrs=list.length?`${Math.min(...list.map(d=>d.y))}–${Math.max(...list.map(d=>d.y))}`:'—';
  return `<div class="ty-card-head">${spiralSvg('var(--typhoon)',true)}<div><div class="label">路徑疊圖</div><h3>目前顯示 ${list.length} 個颱風</h3></div></div>
  <p style="margin-top:12px">多數颱風在西北太平洋的南方海面生成，之後往西北或北移動。所以臺灣的東部與北部，最常是颱風路徑的第一線。</p>
  <div class="stats">
    <div class="stat"><div class="k">登陸臺灣</div><div class="v num">${lf} 個</div></div>
    <div class="stat"><div class="k">曾達強烈颱風</div><div class="v num">${strong} 個</div></div>
    <div class="stat"><div class="k">統計年份</div><div class="v num">${yrs}</div></div>
    <div class="stat"><div class="k">資料來源</div><div class="v">IBTrACS、日本氣象廳</div></div>
  </div>
  <div class="think" style="margin-top:14px"><b>想一想</b><br>用「年代」篩選比較看看：颱風登陸臺灣的次數，在不同年代有沒有明顯差別？</div>
  <p class="note" style="margin-top:10px">點地圖上的路徑，或下方的颱風名稱，查看資料卡。</p>`;
}
function tyCardHtml(d){
  return `<div class="ty-card-head">${spiralSvg(catColor(d.cat),true)}<div style="min-width:0"><div class="label"><span class="num">${d.y}</span> · ${d.s}～${d.e}</div><h3>${d.zh?d.zh+'颱風 ':''}<span style="font-size:18px;color:var(--muted);font-family:var(--f-body)">${d.en}</span></h3></div></div>
  <div class="stats">
    <div class="stat"><div class="k">最強強度</div><div class="v"><span class="tag" style="background:${catColor(d.cat)}">${CAT[d.cat]}</span></div></div>
    <div class="stat"><div class="k">最大持續風速（10 分鐘平均）</div><div class="v num">${KT(d.ms,d.max)}</div></div>
    <div class="stat"><div class="k">最低氣壓</div><div class="v num">${d.minp?d.minp+' hPa':'—'}</div></div>
    <div class="stat"><div class="k">離臺灣最近</div><div class="v num">${d.dmin!=null?d.dmin+' 公里':'—'}</div></div>
    <div class="stat" style="grid-column:span 2"><div class="k">登陸臺灣</div><div class="v">${d.lf?'是'+(d.lfd?'（'+d.lfd+'）':''):'否'}</div></div>
  </div>
  ${d.note?`<p class="note" style="margin-top:12px">${d.note}</p>`:''}
  <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn" data-act="play"><i class="ic ic-play" aria-hidden="true"></i>播放路徑</button><button class="btn ghost" data-act="all">回到全部</button></div>
  <p class="note" style="margin-top:10px">${d.src||'資料來源：國際颱風最佳路徑資料庫（IBTrACS），風速為 10 分鐘平均。'}</p>`;
}
function showCard(){tyCard.innerHTML=tySel?tyCardHtml(tySel):tyDefaultHtml();}
function selectTy(d){
  tySel=d;stopPlay();labelsFor(d);refreshTy();showCard();
}
let playTok=0;
function stopPlay(){playTok++;playDot.interrupt().style('display','none');}
function play(d){
  if(!d)return;stopPlay();playDot.style('display',null);
  const pts=d.tr.map(p=>tproj([p[0],p[1]]));
  const tok=playTok;let i=0;playDot.attr('transform',`translate(${pts[0]})`);playLab.text(d.tr[0][3]||'');
  (function step(){
    if(tok!==playTok||i>=pts.length-1)return;
    const b=pts[i+1],lab=d.tr[i+1][3];i++;
    playDot.select('.pd-sp').attr('fill',catColor(d.tr[i][2]));
    if(d.tr[i][4]===1){playDot.attr('transform',`translate(${b})`);if(lab)playLab.text(lab);setTimeout(step,380);return;}
    playDot.transition().duration(380).ease(d3.easeLinear).attr('transform',`translate(${b})`).on('end',()=>{if(lab)playLab.text(lab);step();});
  })();
}
tyCard.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='play')play(tySel);if(a.dataset.act==='all')selectTy(null);});
document.querySelectorAll('#tyFilter .chip').forEach(b=>b.onclick=()=>{
  tyChip=b.dataset.f;
  document.querySelectorAll('#tyFilter .chip').forEach(x=>x.setAttribute('aria-pressed',x===b));
  if(tySel&&!passF(tySel))tySel=null;
  labelsFor(tySel);refreshTy();showCard();
});
document.querySelectorAll('#tyCatF .chip').forEach(b=>b.onclick=()=>{
  const c=+b.dataset.c;const on=b.getAttribute('aria-pressed')!=='true';
  b.setAttribute('aria-pressed',on);
  if(on)catSet.add(c);else catSet.delete(c);
  if(tySel&&!passF(tySel))tySel=null;
  labelsFor(tySel);refreshTy();showCard();
});
refreshTy();showCard();
