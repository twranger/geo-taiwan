/* 水庫蓄水率
   第二單元主頁（index.html）的程式。原本整段寫在 index.html 裡，2026-12-26 拆開。
   各檔依 index.html 裡的順序執行，共用最上層的變數（$、WORLD、gproj…），所以順序不能換；改了檔案要把 index.html 的 ?v= 加一。 */
"use strict";
/* =========================================================
   3b. RESERVOIRS
   ========================================================= */
{
const RS_SITE='https://geo.twranger.com/';
const RS_MAIN=['翡翠','石門','寶山第二','永和山','鯉魚潭','德基','日月潭','湖山','曾文','烏山頭','南化','牡丹'];
const RS_REG=['北部','中部','南部','離島'];
const RS_LIVE={zh:'薔琵',y:2026,before:'2026-10-20'};
const RS_STORY={
  now:'這是全臺水庫現在的蓄水情形。點一座水庫，下方的折線圖會顯示它這幾年的變化。',
  live:'這個星期有颱風要來。「颱風前」是 10 月 20 日以前的紀錄，「最新」會每兩小時自動更新。颱風過後回來看看，哪些水庫的水變多了？',
  kaemi:'凱米颱風 7 月 24 日深夜從宜蘭登陸。颱風走了以後，西南氣流又帶來好幾天豪雨，南部雨量特別多：曾文水庫從大約一半漲到全滿，原本快見底的牡丹水庫也從 13% 升到 85%。',
  krathon:'山陀兒颱風 10 月 3 日在高雄登陸，是很少見從西南方上岸的颱風。颱風來之前，大部分水庫已經很滿，所以變化不大；屏東的牡丹水庫從 80% 升到將近 99%。',
  kongrey:'康芮颱風 10 月 31 日在臺東登陸。北部的翡翠水庫從 80% 升到 96%；德基水庫和日月潭反而下降，因為颱風來之前先放水，空出位置裝颱風帶來的大雨。',
  danas:'丹娜絲颱風 7 月 6 日深夜在嘉義沿海登陸，是少見從臺灣海峽上岸的颱風。南部的曾文水庫從 81% 升到 98%；北部雨不多，翡翠和石門水庫幾乎沒有變化。'
};
let rsLive=RES_SNAP, rsFromSite=false, rsMode='now', rsPhase='a', rsSel='曾文', rsRange='all';
window.GeoRes={sel:()=>rsSel};
const rsShort=n=>n.replace(/水庫$/,'');
const rsIdByName={};Object.entries(RES_POS).forEach(([id,v])=>rsIdByName[v[3]]=id);
const rsFmt=v=>v==null?'—':v.toFixed(1)+'%';
const rsDate=s=>`${+s.slice(5,7)}/${+s.slice(8,10)}`;
const rsTime=s=>`${s.slice(0,4)}/${+s.slice(5,7)}/${+s.slice(8,10)} ${s.slice(11,16)}`; // timestamps carry +08:00
const rsMd=s=>`${+s.slice(5,7)}/${+s.slice(8,10)}`;

/* ---- values for the current mode: {id:{b,a}} ---- */
function rsLatest(){const m={};rsLive.reservoirs.forEach(r=>m[r[0]]=r);return m;}
function rsLiveBefore(){ // last daily reading on or before the "before" day
  let day=null;rsLive.daily.forEach(r=>{if(r[0]<=RS_LIVE.before&&(!day||r[0]>day))day=r[0];});
  const m={};rsLive.daily.forEach(r=>{if(r[0]===day)m[r[1]]=r[2];});return {day,m};}
function rsValues(){
  const L=rsLatest(),out={};
  if(rsMode==='now'){for(const id in L)out[id]={a:L[id][4]};return {v:out};}
  if(rsMode==='live'){const B=rsLiveBefore();RS_MAIN.forEach(n=>{const id=rsIdByName[n];out[id]={b:B.m[id]??null,a:L[id]?L[id][4]:null};});
    return {v:out,bDay:B.day,aTime:rsLive.generated_at};}
  const c=RES_CASES.find(x=>x.k===rsMode);
  RS_MAIN.forEach(n=>{const v=c.v[n]||[null,null];out[rsIdByName[n]]={b:v[0],a:v[1]};});
  return {v:out,c};
}

/* ---- map ---- */
const RSW=460,RSH=600;
const rsSvg=d3.select('#resmap');
const rsProj=d3.geoMercator().fitExtent([[40,26],[RSW-40,RSH-26]],TWD_F);
const rsDefs=rsSvg.append('defs');
rsSvg.append('path').datum(TWD_F).attr('class','rs-land').attr('d',d3.geoPath(rsProj));
const rsTrk=rsSvg.append('g');
const RS_PTS=Object.entries(RES_POS).map(([id,v])=>{const p=rsProj([v[0],v[1]]);return {id,x:p[0],y:p[1],side:v[2],name:v[3],cap:v[4],dx:v[5]||0,dy:v[6]||0,r:Math.max(3.2,Math.sqrt(v[4])*0.1)};})
  .sort((a,b)=>b.cap-a.cap);
const rsG=rsSvg.append('g').selectAll('g').data(RS_PTS).join('g').attr('class','rs');
rsG.each(function(d){
  const g=d3.select(this);
  rsDefs.append('clipPath').attr('id','rsc'+d.id).append('circle').attr('cx',d.x).attr('cy',d.y).attr('r',d.r);
  g.append('circle').attr('class','rs-bg').attr('cx',d.x).attr('cy',d.y).attr('r',d.r);
  d.w=g.append('rect').attr('class','rs-w').attr('clip-path',`url(#rsc${d.id})`).attr('x',d.x-d.r).attr('width',2*d.r).attr('y',d.y+d.r).attr('height',0);
  g.append('circle').attr('class','rs-o').attr('cx',d.x).attr('cy',d.y).attr('r',d.r);
  d.tt=g.append('title');
});
const rsLab=rsSvg.append('g').selectAll('text').data(RS_PTS.filter(d=>d.side)).join('text').attr('class','rslab')
  .attr('x',d=>d.dx+(d.side==='l'?d.x-d.r-5:d.side==='r'?d.x+d.r+5:d.x))
  .attr('y',d=>d.dy+(d.side==='t'?d.y-d.r-8:d.y+6))
  .attr('text-anchor',d=>d.side==='l'?'end':d.side==='r'?'start':'middle');
rsLab.append('tspan').attr('class','nm').text(d=>d.name);
rsLab.append('tspan').attr('class','pv').attr('dx',4);
rsG.on('click',(e,d)=>{if(RES_HIST.s[d.name]){rsSel=d.name;rsRenderAll(false);}});

function rsDrawTrack(sid){
  rsTrk.selectAll('*').remove();
  const s=sid&&STORMS.find(x=>x.id===sid);if(!s)return;
  const segs=[[]];s.tr.forEach(p=>{if(p[4]===1&&segs[segs.length-1].length)segs.push([]);segs[segs.length-1].push(rsProj([p[0],p[1]]));});
  segs.forEach(sg=>rsTrk.append('path').attr('class','rs-trk').attr('d',d3.line()(sg)));
  rsTrk.append('line').attr('class','rs-trk').attr('x1',RSW-150).attr('x2',RSW-124).attr('y1',RSH-22).attr('y2',RSH-22);
  rsTrk.append('text').attr('class','rs-trk-lab').attr('x',RSW-118).attr('y',RSH-16).text(s.zh+'颱風路徑');
}

/* ---- list ---- */
function rsRenderAll(anim=true){
  const V=rsValues(),L=rsLatest();
  document.querySelectorAll('#resMode [data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===rsMode));
  const ph=$('#resPhase');ph.style.display=rsMode==='now'?'none':'';
  let bLab='颱風前',aLab='颱風後',head='',tline='';
  if(rsMode==='now'){head='全臺水庫現在的蓄水率';tline=`資料時間：${rsTime(rsLive.generated_at)}${rsFromSite?'（每兩小時自動更新）':''}`;}
  else if(rsMode==='live'){head=`${RS_LIVE.zh}颱風（${RS_LIVE.y}，觀察中）`;bLab=`颱風前 ${V.bDay?rsMd(V.bDay):''}`;aLab=`最新 ${rsDate(V.aTime)}`;
    tline=`最新資料：${rsTime(rsLive.generated_at)}`+(rsFromSite?'，每兩小時自動更新':`。<a href="${RS_SITE}#reservoir" target="_blank" rel="noopener">到網站版看每兩小時更新的數字 ↗</a>`);}
  else{const c=V.c;head=`${c.zh}颱風（${c.y}）`;bLab=`颱風前 ${rsMd(c.b)}`;aLab=`颱風後 ${rsMd(c.a)}`;tline=`比較 ${c.b.replace(/-/g,'/')} 和 ${c.a.replace(/-/g,'/')} 的紀錄`;}
  $('#resHead').innerHTML=`<div class="res-h">${head}</div><div class="res-t">${tline}</div>`;
  ph.querySelector('[data-p="b"]').textContent=bLab;ph.querySelector('[data-p="a"]').textContent=aLab;
  ph.querySelectorAll('[data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===rsPhase));
  // map glyphs
  const dur=anim?900:0;
  rsG.each(function(d){const v=V.v[d.id];const p=v?(rsMode==='now'?v.a:(rsPhase==='b'?v.b:v.a)):null;
    d3.select(this).classed('na',p==null).classed('sel',d.name===rsSel);
    const h=p==null?0:2*d.r*Math.min(100,Math.max(0,p))/100;
    d.w.transition().duration(dur).attr('y',d.y+d.r-h).attr('height',h);
    d.tt.text(`${d.name}　${rsFmt(p)}`);d.p=p;});
  rsLab.select('.pv').text(d=>d.p==null?'':Math.round(d.p)+'%');
  rsDrawTrack(V.c?V.c.sid:null);
  // rows
  const two=rsMode!=='now';
  $('#resRows').innerHTML=RS_MAIN.map(n=>{const id=rsIdByName[n],v=V.v[id]||{};const reg=L[id]?L[id][2]:'';
    const cur=two?(rsPhase==='b'?v.b:v.a):v.a,oth=two?(rsPhase==='b'?v.a:v.b):null;
    const w=cur==null?0:Math.min(100,cur);
    let val=`${rsFmt(cur)}`;
    if(two){const d=v.a!=null&&v.b!=null?v.a-v.b:null;
      const same=rsMode==='live'&&V.bDay&&rsLive.generated_at.slice(0,10)<=V.bDay;
      val=`${rsFmt(v.b)} → ${rsFmt(v.a)}<small>${same?'颱風還沒來':d==null?'':(d>=0.05?'▲ 多了 ':d<=-0.05?'▼ 少了 ':'差不多 ')+(Math.abs(d)>=0.05?Math.abs(d).toFixed(1)+' 個百分點':'')}</small>`;}
    return `<button class="res-row${n===rsSel?' sel':''}" data-n="${n}"><span>${n}<span class="rg">${reg}</span></span><span class="res-bar"><i style="width:${w}%"></i>${oth!=null?`<b style="left:${Math.min(100,oth)}%"></b>`:''}</span><span class="res-val">${val}</span></button>`;}).join('');
  $('#resStory').innerHTML=RS_STORY[rsMode];
  // all reservoirs
  const byReg={};rsLive.reservoirs.forEach(r=>(byReg[r[2]]=byReg[r[2]]||[]).push(r));
  $('#resAllBody').innerHTML=RS_REG.filter(g=>byReg[g]).map(g=>`<div class="res-grp"><h3>${g}</h3><div class="res-mini">${byReg[g].sort((a,b)=>b[3]-a[3]).map(r=>`<span>${rsShort(r[1])}<em>${r[6]?'※':''}${rsFmt(r[4])}</em></span>`).join('')}</div></div>`).join('')
    +`<p class="note" style="margin-top:8px">資料時間：${rsTime(rsLive.generated_at)}。※ 數字明顯超過 100%，可能是測量或資料誤差。</p>`;
  rsDrawChart();
}
$('#resMode').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;rsMode=b.dataset.m;rsPhase=rsMode==='now'?'a':'b';rsRenderAll(false);
  if(rsMode!=='now')setTimeout(()=>{if(rsPhase==='b'){rsPhase='a';rsRenderAll(true);}},700);});
$('#resPhase').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;rsPhase=b.dataset.p;rsRenderAll(true);});
$('#resRows').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;rsSel=b.dataset.n;rsRenderAll(false);});

/* ---- history chart ---- */
$('#resPick').innerHTML=RS_MAIN.map(n=>`<button class="chip" data-n="${n}" aria-pressed="false">${n}</button>`).join('');
$('#resPick').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;rsSel=b.dataset.n;rsRenderAll(false);});
$('#resRange').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;rsRange=b.dataset.r;
  document.querySelectorAll('#resRange [data-r]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.r===rsRange));rsDrawChart();});
const rsChart=d3.select('#resChart');
const rsDay=s=>new Date(s+'T12:00:00+08:00');
function rsSeries(n){
  const pts=[];RES_HIST.d.forEach((d,i)=>{const v=RES_HIST.s[n][i];if(v!=null)pts.push([rsDay(d),v]);});
  const last=RES_HIST.d[RES_HIST.d.length-1],id=rsIdByName[n];
  rsLive.daily.forEach(r=>{if(r[0]>last&&r[1]===id)pts.push([rsDay(r[0]),r[2]]);});
  return pts.sort((a,b)=>a[0]-b[0]);
}
function rsDrawChart(){
  document.querySelectorAll('#resPick [data-n]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n===rsSel));
  const W=Math.max(320,Math.round($('#resChartBox').clientWidth||900)),narrow=W<600,H=narrow?300:340;
  const M={l:narrow?44:50,r:12,t:narrow?72:54,b:30};
  rsChart.attr('viewBox',`0 0 ${W} ${H}`).selectAll('*').remove();
  const pts=rsSeries(rsSel);if(!pts.length)return;
  const end=pts[pts.length-1][0],start=rsRange==='all'?new Date('2020-01-01T00:00:00+08:00'):new Date(+end-365*864e5);
  const P=pts.filter(p=>p[0]>=start);
  const x=d3.scaleTime().domain([start,end]).range([M.l,W-M.r]);
  const ymax=Math.max(105,d3.max(P,p=>p[1])+2);
  const y=d3.scaleLinear().domain([0,ymax]).range([H-M.b,M.t]);
  const band=[new Date('2021-02-01T00:00:00+08:00'),new Date('2021-05-31T00:00:00+08:00')];
  if(band[1]>start){const x0=x(Math.max(+band[0],+start)),x1=x(band[1]);
    rsChart.append('rect').attr('class','rc-band').attr('x',x0).attr('y',M.t).attr('width',x1-x0).attr('height',H-M.b-M.t);
    rsChart.append('text').attr('class','rc-band-t').attr('x',x0+4).attr('y',M.t+18).text(narrow?'大旱':'2021 年春天大旱');}
  rsChart.append('g').attr('class','rc-grid').selectAll('line').data([25,50,75]).join('line').attr('x1',M.l).attr('x2',W-M.r).attr('y1',d=>y(d)).attr('y2',d=>y(d));
  rsChart.append('line').attr('class','rc-full').attr('x1',M.l).attr('x2',W-M.r).attr('y1',y(100)).attr('y2',y(100));
  rsChart.append('g').attr('class','rc-ax').attr('transform',`translate(${M.l},0)`).call(d3.axisLeft(y).tickValues([0,25,50,75,100]).tickFormat(d=>d+'%').tickSize(4)).select('.domain').remove();
  const xt=rsRange==='all'?d3.timeYear.every(1):d3.timeMonth.every(narrow?3:2);
  rsChart.append('g').attr('class','rc-ax').attr('transform',`translate(0,${H-M.b})`).call(d3.axisBottom(x).ticks(xt).tickFormat(d=>rsRange==='all'?(narrow?"'"+String(d.getFullYear()).slice(2):d.getFullYear()):(d.getMonth()===0?d.getFullYear()+'':(d.getMonth()+1)+'月')).tickSize(4));
  // typhoons that made landfall
  const ty=STORMS.filter(s=>s.lf&&s.lfd&&rsDay(s.lfd)>=start&&rsDay(s.lfd)<=end).map(s=>({s,x:x(rsDay(s.lfd))})).sort((a,b)=>a.x-b.x);
  const rowEnd=[-1e9,-1e9,-1e9];const nRow=narrow?3:2;
  ty.forEach(o=>{const w=o.s.zh.length*15+14;let row=0;while(row<nRow&&rowEnd[row]>=o.x-w/2)row++;if(row===nRow)row=rowEnd.slice(0,nRow).indexOf(Math.min(...rowEnd.slice(0,nRow)));o.row=row;rowEnd[row]=o.x+w/2;});
  const tg=rsChart.append('g').attr('class','rc-ty').selectAll('g').data(ty).join('g');
  tg.append('line').attr('x1',o=>o.x).attr('x2',o=>o.x).attr('y1',o=>M.t-(nRow-1-o.row)*18-6).attr('y2',H-M.b);
  tg.append('text').attr('x',o=>Math.max(M.l+o.s.zh.length*7.5,Math.min(W-M.r-o.s.zh.length*7.5,o.x))).attr('y',o=>M.t-(nRow-1-o.row)*18-10).attr('text-anchor','middle').text(o=>o.s.zh);
  // line (break where the record has a gap of more than 20 days)
  const segs=[];P.forEach((p,i)=>{if(!i||p[0]-P[i-1][0]>20*864e5)segs.push([]);segs[segs.length-1].push(p);});
  segs.forEach(sg=>{rsChart.append('path').attr('class','rc-area').attr('d',d3.area().x(p=>x(p[0])).y0(y(0)).y1(p=>y(p[1]))(sg));
    rsChart.append('path').attr('class','rc-line').attr('d',d3.line().x(p=>x(p[0])).y(p=>y(p[1]))(sg));});
  // hover readout
  const hov=rsChart.append('g').attr('class','rc-hov');
  const hl=hov.append('line').attr('y1',M.t).attr('y2',H-M.b),hc=hov.append('circle').attr('r',5);
  const show=p=>{const px=x(p[0]);hl.attr('x1',px).attr('x2',px);hc.attr('cx',px).attr('cy',y(p[1]));
    $('#resReadout').textContent=`${p[0].getFullYear()}/${p[0].getMonth()+1}/${p[0].getDate()}　${rsSel}水庫 ${p[1].toFixed(1)}%`;};
  show(P[P.length-1]);
  const bis=d3.bisector(p=>p[0]).center;
  rsChart.append('rect').attr('x',M.l).attr('y',M.t).attr('width',W-M.l-M.r).attr('height',H-M.t-M.b).attr('fill','transparent')
    .on('pointermove',e=>{const [mx]=d3.pointer(e);show(P[bis(P,x.invert(mx))]);})
    .on('pointerleave',()=>show(P[P.length-1]));
}
let rsRz=0;window.addEventListener('resize',()=>{clearTimeout(rsRz);rsRz=setTimeout(rsDrawChart,150);});
rsRenderAll(false);

/* ---- newer data when the page is served from the website ---- */
(async()=>{
  try{
    const get=(f,j)=>fetch('https://raw.githubusercontent.com/twranger/geo-taiwan-data/main/data/reservoirs/'+f,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(r.status);return j?r.json():r.text();});
    const [j,d]=await Promise.all([get('latest.json',true),get('daily.csv',false)]);
    if(!j||!Array.isArray(j.reservoirs)||j.reservoirs.length<10)return;
    const isle=id=>id[0]==='5'||id==='31301';
    rsLive={generated_at:j.generated_at,
      reservoirs:j.reservoirs.map(r=>[r.id,r.name,isle(r.id)?'離島':r.region,r.capacity,r.percent,r.observed_at,!!r.suspect]),
      daily:d3.csvParse(d).map(r=>[r.date,r.id,+r.percent])};
    rsFromSite=true;rsRenderAll(false);
  }catch(e){/* keep the built-in snapshot */}
})();
}
