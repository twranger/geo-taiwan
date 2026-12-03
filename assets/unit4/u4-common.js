/* 第四單元：共用工具。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){const H='https://geo.twranger.com/';const hd=document.querySelector('header.top');if(!hd)return;const k=hd.querySelector('.kicker'),h=hd.querySelector('h1');if(!k||!h||k.closest('a'))return;
  const a=document.createElement('a');a.href=H;a.className='home-link';a.setAttribute('aria-label','回到海佃地圖首頁：'+h.textContent);k.parentNode.insertBefore(a,k);a.appendChild(k);a.appendChild(h);})();
/* shared helpers for the unit pages */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* Taiwan relief map in an SVG. opts.crop=[lon0,lon1,lat0,lat1] picks the visible area.
   Returns {svg,g,P,k} where P(lon,lat)->[x,y] in map units and k() is the current zoom. */
function reliefMap(svgSel,opts={}){
  const R=opts.relief||RELIEF.tw,kx=Math.cos(23.6*Math.PI/180),cell=(R.lon1-R.lon0)/R.w;
  const P=(lon,lat)=>[(lon-R.lon0)/cell*kx,(R.lat1-lat)/cell];
  const c=opts.crop||[R.lon0,R.lon1,R.lat0,R.lat1];const a=P(c[0],c[3]),b=P(c[1],c[2]);
  const VW=b[0]-a[0],VH=b[1]-a[1];
  const svg=d3.select(svgSel).attr('viewBox',`0 0 ${VW} ${VH}`);
  svg.classed('atlas relief',true);svg.append('rect').attr('class','m-sea').attr('width',VW).attr('height',VH).attr('fill','var(--sea)');
  const g=svg.append('g'),inner=g.append('g').attr('transform',`translate(${-a[0]},${-a[1]})`);
  const img=inner.append('image').attr('class','m-relief').attr('href',opts.src||R.src).attr('x',0).attr('y',0).attr('width',R.w*kx).attr('height',R.h).attr('preserveAspectRatio','none');
  let K=1,S=1;const upd=()=>svg.selectAll('.zs').attr('transform',function(){const p=this.dataset.p.split(',');return `translate(${p[0]},${p[1]}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`;});
  const z=d3.zoom().scaleExtent([1,opts.maxZoom||8]).translateExtent([[0,0],[VW,VH]]).extent([[0,0],[VW,VH]])
    .on('zoom',e=>{K=e.transform.k;g.attr('transform',e.transform);upd();key.setK(K);opts.onZoom&&opts.onZoom(K);});
  const key=mapKey(svg,VW,VH,cell*111.2);
  svg.call(z).on('dblclick.zoom',null);
  new ResizeObserver(()=>{const r=svg.node().getBoundingClientRect();if(r.width){S=Math.min(r.width/VW,r.height/VH);upd();key.setS(S);opts.onZoom&&opts.onZoom(K);}}).observe(svg.node());
  const api={svg,g:inner,P,k:()=>K,s:()=>S,VW,VH,img,
    zoomIn:()=>svg.transition().duration(300).call(z.scaleBy,1.6),zoomOut:()=>svg.transition().duration(300).call(z.scaleBy,1/1.6),
    home:()=>svg.transition().duration(500).call(z.transform,d3.zoomIdentity),
    flyTo:(lon,lat,k)=>{const p=P(lon,lat);svg.transition().duration(700).call(z.transform,d3.zoomIdentity.translate(VW/2,VH/2).scale(k).translate(-(p[0]-a[0]),-(p[1]-a[1])));},
    // a group that stays the same size on screen while zooming
    pin:(lon,lat)=>{const p=P(lon,lat);return inner.append('g').attr('class','zs').attr('data-p',p.join(',')).attr('transform',`translate(${p[0]},${p[1]}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`);}};
  return api;}
/* 地圖上的北方箭頭和比例尺（固定在地圖右下角，大小以螢幕像素計）。kmPerUnit 不給就只畫北方箭頭。 */
function mapKey(svg,VW,VH,kmPerUnit){
  const k=svg.append('g').attr('class','m-key').attr('aria-hidden','true');
  const n=k.append('g').attr('class','m-north');
  n.append('path').attr('d','M0,-15 L6,5 L0,1 L-6,5 Z');
  n.append('text').attr('y',-20).attr('text-anchor','middle').text('北');
  const sb=k.append('g').attr('class','m-scale');const bar=sb.append('path');const lab=sb.append('text').attr('text-anchor','end');
  let S=1,K=1;
  const upd=()=>{const nice=[5,10,20,25,50,100,200,500,1000,2000];
    k.attr('transform',`translate(${VW},${VH}) scale(${1/S})`);
    if(!kmPerUnit){sb.attr('display','none');n.attr('transform','translate(-28,-26)');return;}
    const pxPerKm=S*K/kmPerUnit;let km=nice[0];for(const v of nice)if(v*pxPerKm<=110)km=v;
    const L=km*pxPerKm;sb.attr('transform',`translate(-16,-16)`);
    bar.attr('d',`M${-L},-6 V0 H0 V-6`);lab.attr('x',0).attr('y',-12).text(`${km} 公里`);
    n.attr('transform',`translate(${-L-30},-14)`);};
  return {setS:v=>{S=v;upd();},setK:v=>{K=v;upd();}};}
function zoomButtons(box,api){const z=document.createElement('div');z.className='zoomer';
  const I=d=>`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
  z.innerHTML=`<button type="button" aria-label="放大" title="放大">${I('M10 4.5v11M4.5 10h11')}</button><button type="button" aria-label="縮小" title="縮小">${I('M4.5 10h11')}</button><button type="button" aria-label="回到整張地圖" title="回到整張地圖">${I('M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4')}</button>`;
  const [i,o,h]=z.querySelectorAll('button');i.onclick=api.zoomIn;o.onclick=api.zoomOut;h.onclick=api.home;box.appendChild(z);}

/* flat map (world or East Asia) with land shapes from LANDS */
function flatMap(svgSel,feats,proj,opts={}){
  const svg=d3.select(svgSel);const W=+svg.attr('data-w'),H=+svg.attr('data-h');svg.attr('viewBox',`0 0 ${W} ${H}`);
  svg.classed('atlas',true);
  svg.append('rect').attr('class','m-sea').attr('width',W).attr('height',H).attr('fill','var(--sea)');
  const g=svg.append('g');const path=d3.geoPath(proj);
  /* 海圖風格（2026-12-03）：經緯線、海岸外的淺水帶、陸地加海岸線 */
  g.append('path').attr('class','m-grat').attr('d',path(d3.geoGraticule().step([10,10])()));
  g.append('g').attr('class','m-shelf').selectAll('path').data(feats).join('path').attr('d',path);
  g.append('g').selectAll('path').data(feats).join('path').attr('class','land plain').attr('d',path);
  let K=1,S=1;const upd=()=>svg.selectAll('.zs').attr('transform',function(){const p=this.dataset.p.split(',');return `translate(${p[0]},${p[1]}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`;});
  const z=d3.zoom().scaleExtent([1,opts.maxZoom||6]).translateExtent([[0,0],[W,H]]).extent([[0,0],[W,H]])
    .on('zoom',e=>{K=e.transform.k;g.attr('transform',e.transform);upd();key.setK(K);});
  /* 東亞地圖（麥卡托）用臺灣附近的比例尺；世界地圖只畫北方箭頭 */
  const c=proj.invert([W/2,H/2]),q=proj.invert([W/2+100,H/2]);
  const km=(c&&q&&Math.abs(q[0]-c[0])<15)?d3.geoDistance(proj.invert([W/2,proj([0,23.5])[1]]),proj.invert([W/2+100,proj([0,23.5])[1]]))*6371/100:0;
  const key=mapKey(svg,W,H,km);
  svg.call(z).on('dblclick.zoom',null);
  new ResizeObserver(()=>{const r=svg.node().getBoundingClientRect();if(r.width){S=Math.min(r.width/W,r.height/H);upd();key.setS(S);}}).observe(svg.node());
  return {svg,g,path,proj,W,H,k:()=>K,
    zoomIn:()=>svg.transition().duration(300).call(z.scaleBy,1.6),zoomOut:()=>svg.transition().duration(300).call(z.scaleBy,1/1.6),home:()=>svg.transition().duration(500).call(z.transform,d3.zoomIdentity),
    pin:(lon,lat)=>{const p=proj([lon,lat]);return g.append('g').attr('class','zs').attr('data-p',p.join(',')).attr('transform',`translate(${p[0]},${p[1]}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`);},sc:()=>K*S/Math.min(1,Math.max(S,0.72))};}

/* map marker: coloured dot + label that stays readable when zoomed */
function marker(api,lon,lat,o){const m=api.pin(lon,lat).attr('class','zs mk').attr('tabindex',0).attr('role','button').attr('aria-label',o.label);
  m.append('circle').attr('class','ring').attr('r',(o.r||9)+5);
  m.append('circle').attr('class','dot').attr('r',o.r||9).attr('fill',o.color||'var(--typhoon)');
  if(o.text!==false){const t=m.append('text').text(o.label).attr('dy',5);
    if(o.side==='l')t.attr('x',-(o.r||9)-6).attr('text-anchor','end');else if(o.side==='t')t.attr('y',-(o.r||9)-8).attr('dy',0).attr('text-anchor','middle');else if(o.side==='b')t.attr('y',(o.r||9)+18).attr('dy',0).attr('text-anchor','middle');else t.attr('x',(o.r||9)+6);}
  if(o.onClick){m.on('click',o.onClick);m.on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();o.onClick(e);}});}
  return m;}

/* quiz */
function quiz(box,scoreEl,QZ){const st={};
  const draw=()=>{box.innerHTML=QZ.map((z,i)=>`<div class="panel pad qcard" data-q="${i}"><div class="qn">第 ${i+1} 題</div><h3>${z.q}</h3><div class="qopts">${z.o.map((o,j)=>`<button class="qo" data-j="${j}">${o}</button>`).join('')}</div><div class="qfb"></div></div>`).join('');score();};
  const score=()=>{const n=Object.keys(st).length,c=Object.values(st).filter(Boolean).length;scoreEl.textContent=n?`答對 ${c} / ${QZ.length}`:'';};
  box.addEventListener('click',e=>{const b=e.target.closest('.qo');if(!b)return;const card=b.closest('.qcard'),i=+card.dataset.q;if(i in st)return;const j=+b.dataset.j,ok=j===QZ[i].a;st[i]=ok;
    card.querySelectorAll('.qo').forEach((x,k)=>{if(k===QZ[i].a)x.classList.add('right');else if(k===j)x.classList.add('wrong');x.disabled=true;});
    card.querySelector('.qfb').innerHTML=(ok?'<b style="color:var(--leaf)">答對了！</b> ':'<b style="color:var(--typhoon)">再想想。</b> ')+QZ[i].e;score();});
  draw();return ()=>{for(const k in st)delete st[k];draw();};}

/* rail highlight */
function railSpy(){const links=$$('#rail a'),secs=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const set=()=>{const mid=innerHeight*0.35;let cur=null;secs.forEach(x=>{const r=x.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)cur=x;});links.forEach(a=>a.classList.toggle('on',!!cur&&a.getAttribute('href')==='#'+cur.id));};
  addEventListener('scroll',()=>requestAnimationFrame(set),{passive:true});set();}

/* small line chart for simulations */
function lineChart(svgSel,series,opt){const svg=d3.select(svgSel);const W=opt.w||640,H=opt.h||260,M={l:46,r:30,t:18,b:30};svg.attr('viewBox',`0 0 ${W} ${H}`).selectAll('*').remove();
  const x=d3.scaleLinear().domain(opt.x).range([M.l,W-M.r]),y=d3.scaleLinear().domain(opt.y).range([H-M.b,M.t]);
  svg.append('g').attr('class','ax').attr('transform',`translate(0,${H-M.b})`).call(d3.axisBottom(x).ticks(opt.xt||6).tickFormat(opt.xf||(d=>d)));
  svg.append('g').attr('class','ax').attr('transform',`translate(${M.l},0)`).call(d3.axisLeft(y).ticks(5));
  series.forEach(s=>{svg.append('path').attr('d',d3.line().x(p=>x(p[0])).y(p=>y(p[1]))(s.pts)).attr('fill','none').attr('stroke',s.color).attr('stroke-width',3).attr('stroke-dasharray',s.dash||null);
    if(s.label){const l=s.pts[s.pts.length-1];svg.append('text').attr('x',x(l[0])-4).attr('y',y(l[1])-8).attr('text-anchor','end').attr('font-size',14).attr('font-weight',700).attr('fill',s.color).text(s.label);}});
  if(opt.ylab)svg.append('text').attr('x',M.l).attr('y',M.t-2).attr('font-size',13).attr('fill','var(--muted)').text(opt.ylab);
  return {x,y,svg};}

/* 各小單元共用的顏色 */
const NL='#E69F00',ES='#D55E00',ZH='#0072B2',QG='#CC79A7',NA='#009E73';
