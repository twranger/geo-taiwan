/* 第四單元：共用工具（方案己，2026-12-03 重寫）。
   地圖引擎：flatMap（世界／東亞海圖）、reliefMap（臺灣地形圖）、marker、zoomButtons 的呼叫方式和以前一樣，
   畫出來的東西換成「海圖」：海有深淺、海岸有一圈淺灘、經緯線、比例尺、航線會一段一段畫出來、船頭跟著走。
   新增 api.route()、api.declutter()。其他：quiz、railSpy、lineChart、顏色 NL ES ZH QG NA。 */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const U4RM=matchMedia('(prefers-reduced-motion: reduce)');
let U4N=0;
const U4IC={
 plus:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>',
 minus:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg>',
 home:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>'};

/* 底：海、縮放、圖釘大小。回傳 {g, K(), S(), fix(), z, onK(fn)} */
function u4Base(svg,VW,VH,opts,defMax){
  const uid='u4m'+(++U4N),node=svg.node();
  svg.attr('viewBox',`0 0 ${VW} ${VH}`).attr('preserveAspectRatio','xMidYMin meet').classed('u4chart',true);
  const defs=svg.append('defs');
  const gr=defs.append('radialGradient').attr('id',uid+'s').attr('gradientUnits','userSpaceOnUse').attr('cx',VW/2).attr('cy',VH/2).attr('r',Math.max(VW,VH)*.78);
  gr.append('stop').attr('offset','0').attr('class','sea-a');gr.append('stop').attr('offset','.6').attr('class','sea-b');gr.append('stop').attr('offset','1').attr('class','sea-c');
  svg.append('rect').attr('class','sea').attr('x',-VW*2).attr('y',-VH*2).attr('width',VW*5).attr('height',VH*5).attr('fill',`url(#${uid}s)`);
  const g=svg.append('g').attr('class','zg');
  let K=1,S=1;const subs=[];
  const fix=()=>clamp(S*.92,.72,1.45);
  const upd=()=>{const inv=fix()/(K*S);node.style.setProperty('--u4inv',inv.toFixed(4));
    svg.selectAll('.zs').attr('transform',function(){const p=this.dataset.p.split(',');return `translate(${p[0]},${p[1]}) scale(${inv})`;});
    subs.forEach(f=>f(K,S));};
  let dcT=0;const declutter=()=>{clearTimeout(dcT);dcT=setTimeout(()=>u4Declutter(svg),80);};
  const z=d3.zoom().scaleExtent([1,opts.maxZoom||defMax]).translateExtent([[0,0],[VW,VH]]).extent([[0,0],[VW,VH]])
    .filter(e=>e.type==='wheel'?(e.ctrlKey||node.dataset.act==='1'):(!e.button))
    .on('zoom',e=>{K=e.transform.k;g.attr('transform',e.transform);node.style.touchAction=K>1.01?'none':'pan-y';upd();opts.onZoom&&opts.onZoom(K);})
    .on('end',declutter);
  svg.call(z).on('dblclick.zoom',null);
  node.style.touchAction='pan-y';
  /* 滾輪：平常留給頁面捲動；點過地圖以後（或按住 Ctrl）才用來縮放，游標離開就還給頁面 */
  node.addEventListener('pointerdown',()=>{node.dataset.act='1';});
  node.addEventListener('pointerleave',()=>{node.dataset.act='0';});
  new ResizeObserver(()=>{const r=node.getBoundingClientRect();if(r.width){const s=Math.min(r.width/VW,r.height/VH);if(Math.abs(s-S)>.004){S=s;upd();opts.onZoom&&opts.onZoom(K);declutter();}}}).observe(node);
  return {uid,defs,g,z,K:()=>K,S:()=>S,fix,upd,declutter,onK:f=>subs.push(f),
    ctl:{zoomIn:()=>svg.transition().duration(300).call(z.scaleBy,1.6),zoomOut:()=>svg.transition().duration(300).call(z.scaleBy,1/1.6),home:()=>svg.transition().duration(500).call(z.transform,d3.zoomIdentity)}};
}

/* 航線：先畫白色襯底再畫色線，從起點一段一段畫到終點，船頭（或箭頭）跟著走。
   d 是 SVG 路徑字串。o：color、dash、delay、dur、head（'ship'｜'arrow'｜false）、cls、width */
function u4Route(layer,d,o={}){
  const g=layer.append('g').attr('class','rt'+(o.cls?' '+o.cls:''));
  const cas=g.append('path').attr('class','rt-case').attr('d',d);
  const ln=g.append('path').attr('class','rt-line'+(o.dash?' dash':'')).attr('d',d).attr('stroke',o.color||'var(--ink)');
  if(o.width){ln.style('--rw',o.width);cas.style('--rw',o.width);}
  const node=ln.node(),L=node.getTotalLength()||1;
  let head=null;
  if(o.head!==false){head=g.append('g').attr('class','rt-head');const hs=head.append('g').attr('class','rt-hs');
    if(o.head==='ship'){hs.append('path').attr('class','rt-hull').attr('d','M-11,-5.2C-2,-7.4 6,-5 12,0C6,5 -2,7.4 -11,5.2Z').attr('fill',o.color||'var(--ink)');hs.append('path').attr('class','rt-sail').attr('d','M-5,0H5M0,-3.4V3.4');}
    else hs.append('path').attr('class','rt-arrow').attr('d','M-9,-6.5L4,0L-9,6.5L-5.5,0Z').attr('fill',o.color||'var(--ink)');}
  const place=t=>{if(!head)return;const l=L*t,p=node.getPointAtLength(l),q=node.getPointAtLength(Math.max(0,l-Math.max(1.5,L*.012)));
    head.attr('transform',`translate(${p.x},${p.y}) rotate(${Math.atan2(p.y-q.y,p.x-q.x)*180/Math.PI})`);};
  const setT=t=>{if(!o.dash){const off=L*(1-t);ln.attr('stroke-dashoffset',off);cas.attr('stroke-dashoffset',off);}else g.style('opacity',Math.min(1,t*3));place(t);};
  if(!o.dash){ln.attr('stroke-dasharray',`${L} ${L}`);cas.attr('stroke-dasharray',`${L} ${L}`);}
  const dur=o.dur||Math.max(700,Math.min(2600,L*5)),delay=o.delay||0;
  let raf=0,alive=true;
  const api={g,node,L,remove(){alive=false;cancelAnimationFrame(raf);g.remove();},done:null};
  api.done=new Promise(res=>{
    if(U4RM.matches||o.instant){setT(1);res();return;}
    setT(0);if(head)head.style('opacity',0);let t0=null;
    const step=ts=>{if(!alive||!node.isConnected){res();return;}if(t0==null)t0=ts+delay;const t=clamp((ts-t0)/dur,0,1);
      if(ts>=t0){if(head)head.style('opacity',null);setT(1-Math.pow(1-t,2.2));}
      if(t<1)raf=requestAnimationFrame(step);else res();};
    raf=requestAnimationFrame(step);});
  return api;
}

/* 標籤不重疊：每個圖釘的字依「原本指定的那一邊 → 右 → 左 → 上 → 下」找一個不壓到別人的位置 */
function u4Side(m,side,r){const t=m.select('text');if(t.empty())return;t.attr('x',null).attr('y',null).attr('dy',5).attr('text-anchor',null);
  if(side==='l')t.attr('x',-r-7).attr('text-anchor','end');else if(side==='t')t.attr('y',-r-9).attr('dy',0).attr('text-anchor','middle');
  else if(side==='b')t.attr('y',r+19).attr('dy',0).attr('text-anchor','middle');else t.attr('x',r+7);}
function u4Declutter(svg){
  if(svg.attr('data-declutter')==='off')return;
  const ms=svg.selectAll('.mk[data-pref]').nodes().filter(n=>n.isConnected);if(ms.length<2)return;
  const hit=(a,b)=>!(a.right<b.left-2||a.left>b.right+2||a.bottom<b.top||a.top>b.bottom);
  const dots=ms.map(n=>n.querySelector('.dot').getBoundingClientRect()),placed=[];
  ms.forEach((n,i)=>{const t=n.querySelector('text');if(!t||!t.getBoundingClientRect().width)return;
    const r=+n.dataset.r,pref=n.dataset.pref,m=d3.select(n);
    for(const s of [pref,'r','l','t','b'].filter((s,k,a)=>a.indexOf(s)===k)){u4Side(m,s,r);const b=t.getBoundingClientRect();
      if(!placed.some(p=>hit(p,b))&&!dots.some((d,k)=>k!==i&&d.width&&hit(d,b))){placed.push(b);return;}}
    u4Side(m,pref,r);placed.push(t.getBoundingClientRect());});
}

/* 世界／東亞海圖。feats 是 LANDS 的陸地形狀，proj 是 d3 的投影。 */
function flatMap(svgSel,feats,proj,opts={}){
  const svg=d3.select(svgSel);const W=+svg.attr('data-w'),H=+svg.attr('data-h');
  const B=u4Base(svg,W,H,opts,6),g=B.g,path=d3.geoPath(proj);
  const st=opts.grat||(feats===LANDS.world?30:5);
  g.append('path').attr('class','grat').attr('d',path(d3.geoGraticule().step([st,st])()));
  const all=path({type:'FeatureCollection',features:feats});
  g.append('path').attr('class','coast c2').attr('d',all);g.append('path').attr('class','coast c1').attr('d',all);
  g.append('g').attr('class','lands').selectAll('path').data(feats).join('path').attr('class','land plain').attr('d',path);
  const rl=g.append('g').attr('class','routes');
  const api={svg,g,path,proj,W,H,k:B.K,routes:rl,declutter:B.declutter,...B.ctl,
    pin:(lon,lat)=>{const p=proj([lon,lat]);return g.append('g').attr('class','zs').attr('data-p',p.join(',')).attr('transform',`translate(${p[0]},${p[1]}) scale(${B.fix()/(B.K()*B.S())})`);},
    sc:()=>B.K()*B.S()/B.fix(),
    /* pts：[[經度,緯度],…] 或已經算好的路徑字串 */
    route:(pts,o={})=>u4Route(o.layer||rl,typeof pts==='string'?pts:path({type:'LineString',coordinates:pts}),o),
    /* 兩點之間的弧線（畫面上彎一點，比直線好看也不會疊在一起） */
    arc:(a,b,bend=.16)=>{const p=proj(a),q=proj(b);return `M${p[0]},${p[1]} Q${(p[0]+q[0])/2+(q[1]-p[1])*bend},${(p[1]+q[1])/2-(q[0]-p[0])*bend} ${q[0]},${q[1]}`;}};
  return api;}

/* 臺灣地形圖。opts.crop=[lon0,lon1,lat0,lat1]。回傳 {svg,g,P,k,…}，P(lon,lat)->[x,y]。 */
const U4HALO={};
function u4Halo(R){
  if(!U4HALO[R.src])U4HALO[R.src]=new Promise(res=>{const im=new Image();im.onload=()=>{try{const pad=48,c=document.createElement('canvas');c.width=R.w+pad*2;c.height=R.h+pad*2;const x=c.getContext('2d');
      x.shadowColor='rgba(255,255,255,.75)';x.shadowBlur=34;x.drawImage(im,pad,pad);      /* 外圈：淺灘 */
      x.shadowColor='rgba(255,255,255,.95)';x.shadowBlur=11;x.drawImage(im,pad,pad);      /* 內圈：更亮的近岸 */
      x.shadowColor='rgba(24,62,74,.95)';x.shadowBlur=2.2;x.drawImage(im,pad,pad);        /* 海岸線 */
      x.shadowColor='transparent';x.globalCompositeOperation='destination-out';x.drawImage(im,pad,pad);
      res({src:c.toDataURL('image/png'),pad});}catch(e){res(null);}};im.onerror=()=>res(null);im.src=R.src;});
  return U4HALO[R.src];}
function reliefMap(svgSel,opts={}){
  const R=opts.relief||RELIEF.tw,kx=Math.cos(23.6*Math.PI/180),cell=(R.lon1-R.lon0)/R.w;
  const P=(lon,lat)=>[(lon-R.lon0)/cell*kx,(R.lat1-lat)/cell];
  const c=opts.crop||[R.lon0,R.lon1,R.lat0,R.lat1];const a=P(c[0],c[3]),b=P(c[1],c[2]);
  const VW=b[0]-a[0],VH=b[1]-a[1];
  const svg=d3.select(svgSel);const B=u4Base(svg,VW,VH,opts,8);
  const g=B.g,inner=g.append('g').attr('transform',`translate(${-a[0]},${-a[1]})`);
  /* 經緯線＋北回歸線 */
  const gr=inner.append('g').attr('class','grat-g');
  for(let lo=Math.ceil(c[0]-2);lo<=c[1]+2;lo++){const p=P(lo,0)[0];gr.append('line').attr('class','grat').attr('x1',p).attr('x2',p).attr('y1',a[1]-VH).attr('y2',b[1]+VH);}
  for(let la=Math.ceil(c[2]-2);la<=c[3]+2;la++){const p=P(0,la)[1];gr.append('line').attr('class','grat').attr('y1',p).attr('y2',p).attr('x1',a[0]-VW).attr('x2',b[0]+VW);}
  if(opts.tropic!==false&&c[2]<23.4&&c[3]>23.5){const y=P(0,23.4366)[1];gr.append('line').attr('class','grat tropic').attr('y1',y).attr('y2',y).attr('x1',a[0]-VW).attr('x2',b[0]+VW);}
  const halo=inner.append('image').attr('class','halo').attr('preserveAspectRatio','none');
  u4Halo(R).then(h=>{if(h)halo.attr('href',h.src).attr('x',-h.pad*kx).attr('y',-h.pad).attr('width',(R.w+h.pad*2)*kx).attr('height',R.h+h.pad*2);});
  const img=inner.append('image').attr('href',opts.src||R.src).attr('x',0).attr('y',0).attr('width',R.w*kx).attr('height',R.h).attr('preserveAspectRatio','none');
  const pinAt=(lon,lat)=>{const p=P(lon,lat);return inner.append('g').attr('class','zs').attr('data-p',p.join(',')).attr('transform',`translate(${p[0]},${p[1]}) scale(${B.fix()/(B.K()*B.S())})`);};
  /* 邊上的經緯度數字（座標用等寬字）、北回歸線的名字 */
  for(let la=Math.ceil(c[2]+.2);la<=c[3]-.2;la++)pinAt(c[0],la).classed('gl',true).append('text').attr('class','grat-t').attr('x',8).attr('y',-4).text(la+'°N');
  for(let lo=Math.ceil(c[0]+.3);lo<=c[1]-.3;lo++)pinAt(lo,c[2]).classed('gl',true).append('text').attr('class','grat-t').attr('x',5).attr('y',-8).text(lo+'°E');
  if(opts.tropic!==false&&c[2]<23.4&&c[3]>23.5)pinAt(c[1],23.4366).classed('gl',true).append('text').attr('class','grat-t tr').attr('x',-8).attr('y',-5).attr('text-anchor','end').text('北回歸線');
  /* 比例尺（不跟著縮放層動，長度跟著倍率換算） */
  if(opts.scale!==false){const sb=svg.append('g').attr('class','scalebar');sb.append('path');sb.append('text');
    const draw=(K,S)=>{const per=K/(111.32*cell);let km=100;for(const v of [100,50,20,10,5,2,1]){km=v;if(v*per*S<=150)break;}const w=km*per,f=1/Math.max(S,.4);
      sb.attr('transform',`translate(${14*f},${VH-16*f})`);sb.select('path').attr('d',`M0,${-6*f}V0H${w}V${-6*f}`).attr('stroke-width',1.6*f);sb.select('text').attr('x',w/2).attr('y',-7*f).attr('font-size',12*f).text(km+' 公里');};
    B.onK(draw);draw(1,1);}
  const api={svg,g:inner,P,k:B.K,s:B.S,VW,VH,img,declutter:B.declutter,...B.ctl,
    flyTo:(lon,lat,k)=>{const p=P(lon,lat);svg.transition().duration(700).call(B.z.transform,d3.zoomIdentity.translate(VW/2,VH/2).scale(k).translate(-(p[0]-a[0]),-(p[1]-a[1])));},
    pin:pinAt,
    route:(pts,o={})=>u4Route(o.layer||inner,typeof pts==='string'?pts:'M'+pts.map(q=>P(q[0],q[1]).join(',')).join('L'),o),
    /* 只蓋在陸地上的色塊（勢力範圍用）：回傳一個已經套上陸地遮罩的 <g> */
    landLayer:()=>{const id=B.uid+'lm';if(B.defs.select('#'+id).empty())B.defs.append('mask').attr('id',id).attr('maskUnits','userSpaceOnUse').attr('x',0).attr('y',0).attr('width',R.w*kx).attr('height',R.h).style('mask-type','alpha')
        .append('image').attr('href',R.src).attr('width',R.w*kx).attr('height',R.h).attr('preserveAspectRatio','none');
      return inner.insert('g','.zs').attr('mask',`url(#${id})`);}};
  return api;}

function zoomButtons(box,api){const z=document.createElement('div');z.className='zoomer';
  z.innerHTML=`<button type="button" aria-label="放大地圖">${U4IC.plus}</button><button type="button" aria-label="縮小地圖">${U4IC.minus}</button><button type="button" aria-label="回到整張地圖">${U4IC.home}</button>`;
  const [i,o,h]=z.querySelectorAll('button');i.onclick=api.zoomIn;o.onclick=api.zoomOut;h.onclick=api.home;box.appendChild(z);box.classList.add('u4box');}

/* 圖釘：外圈白邊的圓點＋有描邊的字。點得到的圖釘有比較大的觸控範圍。 */
function marker(api,lon,lat,o){const r=o.r||9,m=api.pin(lon,lat).attr('class','zs mk').attr('aria-label',o.label).attr('data-r',r).attr('data-pref',o.side||'r');
  if(o.onClick){m.attr('tabindex',0).attr('role','button').classed('tap',true);m.append('circle').attr('class','hit').attr('r',Math.max(22,r+10));}
  m.append('circle').attr('class','ring').attr('r',r+6);
  m.append('circle').attr('class','dot').attr('r',r).attr('fill',o.color||'var(--typhoon)');
  m.append('circle').attr('class','pip').attr('r',Math.max(1.6,r*.3));
  if(o.text!==false){m.append('text').text(o.label);u4Side(m,o.side,r);}
  if(o.onClick){m.on('click',o.onClick);m.on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();o.onClick(e);}});}
  api.declutter&&api.declutter();
  return m;}

/* quiz */
function quiz(box,scoreEl,QZ){const st={};
  const draw=()=>{box.innerHTML=QZ.map((z,i)=>`<div class="panel pad qcard" data-q="${i}"><div class="qn">第 ${i+1} 題</div><h3>${z.q}</h3><div class="qopts">${z.o.map((o,j)=>`<button class="qo" data-j="${j}">${o}</button>`).join('')}</div><div class="qfb"></div></div>`).join('');score();};
  const score=()=>{const n=Object.keys(st).length,c=Object.values(st).filter(Boolean).length;scoreEl.textContent=n?`答對 ${c} / ${QZ.length}`:'';};
  box.addEventListener('click',e=>{const b=e.target.closest('.qo');if(!b)return;const card=b.closest('.qcard'),i=+card.dataset.q;if(i in st)return;const j=+b.dataset.j,ok=j===QZ[i].a;st[i]=ok;
    card.querySelectorAll('.qo').forEach((x,k)=>{if(k===QZ[i].a)x.classList.add('right');else if(k===j)x.classList.add('wrong');x.disabled=true;});
    card.querySelector('.qfb').innerHTML=(ok?'<b style="color:var(--leaf)">答對了！</b> ':'<b style="color:var(--typhoon)">再想想。</b> ')+QZ[i].e;score();});
  draw();return ()=>{for(const k in st)delete st[k];draw();};}

/* 段落列：捲到哪一章就亮哪一章，同時更新進度線 */
function railSpy(){const links=$$('#rail a'),secs=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);let last=null;
  const set=()=>{const mid=innerHeight*0.35;let cur=null;secs.forEach(x=>{const r=x.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)cur=x;});
    const id=cur?cur.id:'';if(id===last)return;last=id;
    links.forEach(a=>{const on=!!cur&&a.getAttribute('href')==='#'+id;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});};
  let tick=0;addEventListener('scroll',()=>{if(!tick){tick=1;requestAnimationFrame(()=>{tick=0;set();});}},{passive:true});set();}

/* small line chart for simulations */
function lineChart(svgSel,series,opt){const svg=d3.select(svgSel);const W=opt.w||640,H=opt.h||260,M={l:46,r:30,t:18,b:30};svg.attr('viewBox',`0 0 ${W} ${H}`).selectAll('*').remove();
  const x=d3.scaleLinear().domain(opt.x).range([M.l,W-M.r]),y=d3.scaleLinear().domain(opt.y).range([H-M.b,M.t]);
  svg.append('g').attr('class','ax').attr('transform',`translate(0,${H-M.b})`).call(d3.axisBottom(x).ticks(opt.xt||6).tickFormat(opt.xf||(d=>d)));
  svg.append('g').attr('class','ax').attr('transform',`translate(${M.l},0)`).call(d3.axisLeft(y).ticks(5));
  series.forEach(s=>{svg.append('path').attr('d',d3.line().x(p=>x(p[0])).y(p=>y(p[1]))(s.pts)).attr('fill','none').attr('stroke',s.color).attr('stroke-width',3).attr('stroke-dasharray',s.dash||null);
    if(s.label){const l=s.pts[s.pts.length-1];svg.append('text').attr('x',x(l[0])-4).attr('y',y(l[1])-8).attr('text-anchor','end').attr('font-size',14).attr('font-weight',700).attr('fill',s.color).text(s.label);}});
  if(opt.ylab)svg.append('text').attr('x',M.l).attr('y',M.t-2).attr('font-size',13).attr('fill','var(--muted)').text(opt.ylab);
  return {x,y,svg};}

/* 各小單元共用的顏色（Okabe–Ito）：荷蘭、西班牙、鄭氏、清國、原住民族 */
const NL='#E69F00',ES='#D55E00',ZH='#0072B2',QG='#CC79A7',NA='#009E73';
