/* 共用小工具、五萬年一天、挖考古（不用等地圖資料 data.js，先執行）
   第三單元主頁（unit3.html）的程式。原本整段寫在 unit3.html 裡，2026-12-26 拆開。
   各檔依 unit3.html 裡的順序執行，共用最上層的變數，所以順序不能換；改了檔案要把 unit3.html 的 ?v= 加一。 */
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
  svg.append('rect').attr('width',VW).attr('height',VH).attr('fill','var(--sea)');
  const g=svg.append('g'),inner=g.append('g').attr('transform',`translate(${-a[0]},${-a[1]})`);
  const img=inner.append('image').attr('href',opts.src||R.src).attr('x',0).attr('y',0).attr('width',R.w*kx).attr('height',R.h).attr('preserveAspectRatio','none');
  let K=1,S=1;const upd=()=>svg.selectAll('.zs').attr('transform',function(){const p=this.dataset.p.split(',');return `translate(${p[0]},${p[1]}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`;});
  const z=d3.zoom().scaleExtent([1,opts.maxZoom||8]).translateExtent([[0,0],[VW,VH]]).extent([[0,0],[VW,VH]])
    .on('zoom',e=>{K=e.transform.k;g.attr('transform',e.transform);upd();opts.onZoom&&opts.onZoom(K);});
  svg.call(z).on('dblclick.zoom',null);
  if(opts.scrollZoom===false)svg.on('wheel.zoom',null);
  new ResizeObserver(()=>{const r=svg.node().getBoundingClientRect();if(r.width){S=Math.min(r.width/VW,r.height/VH);upd();opts.onZoom&&opts.onZoom(K);}}).observe(svg.node());
  const zoomTarget=duration=>{
    svg.interrupt();
    return opts.respectReducedMotion&&matchMedia('(prefers-reduced-motion: reduce)').matches?svg:svg.transition().duration(duration);
  };
  const pinAt=(x,y)=>inner.append('g').attr('class','zs').attr('data-p',`${x},${y}`)
    .attr('transform',`translate(${x},${y}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`);
  const api={svg,g:inner,P,k:()=>K,s:()=>S,VW,VH,img,
    zoomIn:()=>zoomTarget(300).call(z.scaleBy,1.6),zoomOut:()=>zoomTarget(300).call(z.scaleBy,1/1.6),
    home:()=>zoomTarget(500).call(z.transform,d3.zoomIdentity),
    fitPoints:(points,maxScale=3)=>{
      const locations=points.map(([lon,lat])=>P(lon,lat));
      const [left,right]=d3.extent(locations,p=>p[0]);
      const [top,bottom]=d3.extent(locations,p=>p[1]);
      const scale=clamp(Math.min(0.73*VW/(right-left),0.78*VH/(bottom-top)),1,maxScale);
      const transform=d3.zoomIdentity.translate(VW/2,VH/2).scale(scale).translate(a[0]-(left+right)/2,a[1]-(top+bottom)/2);
      zoomTarget(240).call(z.transform,z.constrain()(transform,[[0,0],[VW,VH]],z.translateExtent()));
    },
    flyTo:(lon,lat,k)=>{const p=P(lon,lat);svg.transition().duration(700).call(z.transform,d3.zoomIdentity.translate(VW/2,VH/2).scale(k).translate(-(p[0]-a[0]),-(p[1]-a[1])));},
    // a group that stays the same size on screen while zooming
    pin:(lon,lat)=>pinAt(...P(lon,lat)),pinAt};
  return api;}
function zoomButtons(box,api){const z=document.createElement('div');z.className='zoomer';
  z.innerHTML='<button aria-label="放大">＋</button><button aria-label="縮小">－</button><button aria-label="回到整張地圖">⤢</button>';
  const [i,o,h]=z.querySelectorAll('button');i.onclick=api.zoomIn;o.onclick=api.zoomOut;h.onclick=api.home;box.appendChild(z);}

/* flat map (world or East Asia) with land shapes from LANDS */
function flatMap(svgSel,feats,proj,opts={}){
  const svg=d3.select(svgSel);const W=+svg.attr('data-w'),H=+svg.attr('data-h');svg.attr('viewBox',`0 0 ${W} ${H}`);
  svg.append('rect').attr('width',W).attr('height',H).attr('fill','var(--sea)');
  const g=svg.append('g');const path=d3.geoPath(proj);
  g.append('g').selectAll('path').data(feats).join('path').attr('class','land plain').attr('d',path);
  let K=1,S=1;const upd=()=>svg.selectAll('.zs').attr('transform',function(){const p=this.dataset.p.split(',');return `translate(${p[0]},${p[1]}) scale(${Math.min(1,Math.max(S,0.72))/(K*S)})`;});
  const z=d3.zoom().scaleExtent([1,opts.maxZoom||6]).translateExtent([[0,0],[W,H]]).extent([[0,0],[W,H]])
    .on('zoom',e=>{K=e.transform.k;g.attr('transform',e.transform);upd();});
  svg.call(z).on('dblclick.zoom',null);
  new ResizeObserver(()=>{const r=svg.node().getBoundingClientRect();if(r.width){S=Math.min(r.width/W,r.height/H);upd();}}).observe(svg.node());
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
function railSpy(){const links=$$('#rail a'),secs=$$('section.unit');
  const set=()=>{const mid=innerHeight*0.35;let cur=null;secs.forEach(x=>{const r=x.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)cur=x;});if(!cur&&scrollY<200)cur=secs[0];links.forEach(a=>a.classList.toggle('on',!!cur&&a.getAttribute('href')==='#'+cur.id));};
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

/* =========================================================
   1. fifty thousand years as one day
   ========================================================= */
const ERAS=[
 {k:'old',n:'舊石器時代',ago:50000,c:'#C77C00',site:'八仙洞考古遺址（臺東縣長濱鄉）',
  life:'住在海邊的天然岩洞裡，取水方便，又能遮風避雨。用火燒烤食物、照明取暖，靠採集野果、狩獵和捕魚過生活。',
  tools:'把石頭敲打成工具，叫做「打製石器」。',
  q:'舊石器時代的人怎麼解決吃和住的問題？'},
 {k:'neo',n:'新石器時代',ago:7000,c:'#009E73',site:'卑南考古遺址（臺東縣臺東市）',
  life:'除了採集和漁獵，也開始種田、養動物。食物比較穩定，人們定居下來，慢慢形成聚落。還會織布、用玉做漂亮的飾品。',
  tools:'把石頭磨得更好用（磨製石器），也會用泥土做陶罐來煮東西、裝食物。',
  q:'人們開始定居以後，生活和舊石器時代比起來有什麼改變？'},
 {k:'iron',n:'金屬器時代',ago:2000,c:'#0072B2',site:'十三行考古遺址（新北市八里區）',
  life:'開始使用鐵器，種田、做事更有效率，石器變少了。住在架高的房屋，避開潮溼和野獸。會用獸皮、陶器和外地人交換玻璃、玉飾。',
  tools:'會煉鐵、做鐵器（鐵鋤、鐵刀），也做出人面陶罐、陶偶等精美的陶器。',
  q:'十三行人為什麼選擇住在觀音山和淡水河交界的平原上？'}];
const DAY=50000,toH=ago=>24-ago/DAY*24,hm=h=>{const t=Math.round(h*60);return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;};
const MARKS=[[400,'約 400 年前　大航海時代'],[0,'現在']];
let era='old';
(function clock(){const svg=d3.select('#clockSvg'),cx=260,cy=260,R=200;
  const ang=h=>h/24*2*Math.PI;
  svg.append('circle').attr('cx',cx).attr('cy',cy).attr('r',R+14).attr('fill','var(--surface-2)').attr('stroke','var(--line)');
  const arc=d3.arc().innerRadius(R-58).outerRadius(R);
  ERAS.forEach((e,i)=>{const h0=toH(e.ago),h1=i<ERAS.length-1?toH(ERAS[i+1].ago):24;
    svg.append('path').attr('class','era-arc').attr('data-k',e.k).attr('transform',`translate(${cx},${cy})`).attr('d',arc({startAngle:ang(h0),endAngle:ang(h1)})).attr('fill',e.c).attr('tabindex',0).attr('role','button').attr('aria-label',e.n)
      .on('click',()=>pick(e.k)).on('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();pick(e.k);}});});
  // a real clock face: small tick every hour, numbers every 3 hours, outside the ring
  for(let h=0;h<24;h++){const a=ang(h)-Math.PI/2,big=h%3===0;svg.append('line').attr('x1',cx+Math.cos(a)*(R+2)).attr('y1',cy+Math.sin(a)*(R+2)).attr('x2',cx+Math.cos(a)*(R+(big?12:7))).attr('y2',cy+Math.sin(a)*(R+(big?12:7))).attr('stroke','var(--muted)').attr('stroke-width',big?2:1);
    if(big)svg.append('text').attr('x',cx+Math.cos(a)*(R+30)).attr('y',cy+Math.sin(a)*(R+30)+5).attr('text-anchor','middle').attr('class','clk-n hr').attr('data-h',h).text(h+' 時');}
  svg.append('g').attr('id','clkCall');
  // markers
  const mk=(h,txt,col,out)=>{const a=ang(h)-Math.PI/2;svg.append('line').attr('x1',cx+Math.cos(a)*(R-62)).attr('y1',cy+Math.sin(a)*(R-62)).attr('x2',cx+Math.cos(a)*(R+18)).attr('y2',cy+Math.sin(a)*(R+18)).attr('stroke',col).attr('stroke-width',2.5);};

  svg.append('text').attr('x',cx).attr('y',cy-18).attr('text-anchor','middle').attr('class','clk-big').attr('id','clkBig');
  svg.append('text').attr('x',cx).attr('y',cy+14).attr('text-anchor','middle').attr('class','clk-sub').attr('id','clkSub');
  svg.append('text').attr('x',cx).attr('y',cy+40).attr('text-anchor','middle').attr('class','clk-sub2').attr('id','clkSub2');
  // labels around the last hour (they are very close together)
  const lab=(h,t,dy)=>{const a=ang(h)-Math.PI/2;const x=cx+Math.cos(a)*(R+24),y=cy+Math.sin(a)*(R+24)+dy;svg.append('text').attr('x',x-4).attr('y',y).attr('text-anchor','end').attr('class','clk-l').text(t);};
})();
(function(){const s=d3.select('#lastHour'),x=d3.scaleLinear().domain([23,24]).range([40,490]);
  s.append('line').attr('x1',40).attr('x2',490).attr('y1',40).attr('y2',40).attr('stroke','var(--line)').attr('stroke-width',8).attr('stroke-linecap','round');
  s.append('line').attr('x1',x(toH(2000))).attr('x2',490).attr('y1',40).attr('y2',40).attr('stroke','#0072B2').attr('stroke-width',8);
  s.append('text').attr('x',40).attr('y',64).attr('class','clk-n').attr('text-anchor','middle').text('23:00');s.append('text').attr('x',490).attr('y',64).attr('class','clk-n').attr('text-anchor','middle').text('24:00');
  [[2000,'金屬器時代開始','#0072B2'],[400,'大航海時代','var(--typhoon)']].forEach(([ago,t,c],i)=>{const h=toH(ago);s.append('circle').attr('cx',x(h)).attr('cy',40).attr('r',7).attr('fill',c).attr('stroke','#fff').attr('stroke-width',2);
    s.append('text').attr('x',i?x(h)+8:x(h)-8).attr('y',22).attr('text-anchor',i?'end':'start').attr('class','clk-l').text(`${hm(h)} ${t}`);});
  s.append('text').attr('x',265).attr('y',64).attr('class','clk-n').attr('text-anchor','middle').text('一天的最後一小時，放大來看');})();
$('#eraTabs').innerHTML=ERAS.map(e=>`<button role="tab" data-k="${e.k}" aria-selected="false">${e.n}</button>`).join('');
$('#eraTabs').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)pick(b.dataset.k);});
function pick(k){era=k;const e=ERAS.find(x=>x.k===k);
  $$('#eraTabs [data-k]').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k));
  d3.selectAll('.era-arc').attr('opacity',function(){return this.dataset.k===k?1:0.35;});
  $('#clkBig').textContent=e.n;$('#clkSub').textContent=`約 ${e.ago.toLocaleString()} 年前開始`;$('#clkSub2').textContent=`在這個時鐘上，從 ${hm(toH(e.ago))} 開始`;
  {const cx=260,cy=260,R=200,h=toH(e.ago),a=h/24*2*Math.PI-Math.PI/2,g=d3.select('#clkCall');g.selectAll('*').remove();
   const x0=cx+Math.cos(a)*(R-62),y0=cy+Math.sin(a)*(R-62),x1=cx+Math.cos(a)*(R+46),y1=cy+Math.sin(a)*(R+46),left=Math.cos(a)<0;
   g.append('line').attr('x1',x0).attr('y1',y0).attr('x2',x1).attr('y2',y1).attr('stroke','var(--ink)').attr('stroke-width',3);
   g.append('circle').attr('cx',x1).attr('cy',y1).attr('r',4).attr('fill','var(--ink)');
   d3.selectAll('#clockSvg .hr').style('display',function(){const dd=Math.abs(+this.dataset.h-h)%24;return Math.min(dd,24-dd)<0.9?'none':null;});const t=g.append('text').attr('x',x1+(left?-8:8)).attr('y',y1-4).attr('text-anchor',left?'end':'start').attr('class','clk-call');t.append('tspan').text(hm(h)+' 開始');
   t.append('tspan').attr('x',x1+(left?-8:8)).attr('dy',20).attr('class','clk-call2').text(e.n);}
  $('#eraCard').innerHTML=`<span class="pill" style="background:${e.c}">約 ${e.ago.toLocaleString()} 年前</span><h3 style="margin-top:8px">${e.n}</h3><div class="meta">代表遺址：${e.site}</div>
   <span class="k">怎麼生活</span><p style="margin-top:2px">${e.life}</p><span class="k">會做什麼器物</span><p style="margin-top:2px">${e.tools}</p>
   <div class="qbox"><b>想一想</b>${e.q}</div>
   <p class="note" style="margin-top:10px">把五萬年縮成一天，${e.n}從 ${hm(toH(e.ago))} 開始（時鐘上黑色指針指的地方）。大航海時代（約 400 年前）要到 23:48 才出現，只占一天最後的 12 分鐘！</p>`;
  drawSkills();}
// skills matrix
const SK=[['使用火','old'],['採集','old'],['漁獵','old'],['打製石器','old'],['農耕','neo'],['畜養動物','neo'],['磨製石器','neo'],['製作陶罐','neo'],['對外貿易','neo'],['製作鐵器','iron']];
let skSel=null;
$('#skillChips').innerHTML=SK.map(([s])=>`<button class="chip" data-s="${s}" aria-pressed="false">${s}</button>`).join('');
$('#skillChips').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;skSel=skSel===b.dataset.s?null:b.dataset.s;drawSkills();});
function drawSkills(){const ord=['old','neo','iron'];
  $$('#skillChips [data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===skSel));
  $('#skillGrid').innerHTML=ERAS.map(e=>{const has=SK.filter(([s,k])=>ord.indexOf(k)<=ord.indexOf(e.k));
    return `<div class="sg-col${e.k===era?' cur':''}" style="--c:${e.c}"><div class="sg-h">${e.n}<small>約 ${e.ago.toLocaleString()} 年前</small></div><div class="sg-items">${has.map(([s,k])=>`<span class="${s===skSel?'hit':''}${k===e.k?' new':''}">${s}</span>`).join('')}</div></div>`;}).join('');
  if(skSel){const k=SK.find(x=>x[0]===skSel)[1];const e=ERAS.find(x=>x.k===k);$('#skillGrid').insertAdjacentHTML('beforeend',`<p class="sg-say">「${skSel}」從<b style="color:${e.c}">${e.n}</b>開始出現，之後的時代也一直保留下來。</p>`);}}
pick('old');

/* =========================================================
   2. dig
   ========================================================= */
const LAYERS=[
 {n:'表土（現在）',c:'#8c6a4a',h:46,items:[]},
 {n:'金屬器時代的土層（約 2000 年前）',c:'#a77b52',h:120,era:'iron',items:[
  {n:'鐵鋤（仿製）',x:120,ic:'hoe',t:'用來翻土種田。鐵器比石器堅固，讓工作更有效率。鐵容易生鏽，博物館展示的多半是仿製品。'},
  {n:'煉鐵留下的鐵渣',x:250,ic:'slag',t:'煉鐵時留下的殘渣，證明十三行人自己會煉鐵、做鐵器。'},
  {n:'人面陶罐',x:380,ic:'jar2',t:'在墓葬裡發現，臉的造型很特別，推測和宗教有關，平常生活不會使用。'},
  {n:'玻璃環、瑪瑙珠',x:500,ic:'beads',t:'原料和做法可能來自亞洲其他地方，證明當時和島外的人持續交流。'}]},
 {n:'新石器時代的土層（約 7000 年前）',c:'#c09466',h:130,era:'neo',items:[
  {n:'磨製石刀',x:130,ic:'knife',t:'把石頭磨得又薄又利，用來收割農作物。'},
  {n:'陶罐',x:270,ic:'jar',t:'用泥土做成，可以煮東西、裝食物。會做陶器，代表人們已經定居下來。'},
  {n:'人獸形玉耳飾',x:410,ic:'jade',t:'卑南遺址出土，上面是人站在動物上的造型，展現精良的玉器製作技術。'},
  {n:'石板棺',x:520,ic:'coffin',t:'用石板圍成的棺材。卑南遺址在 1980 年蓋鐵路和車站時，挖到很多石板棺。'}]},
 {n:'舊石器時代的土層（約 5 萬年前）',c:'#d2ad7e',h:120,era:'old',items:[
  {n:'打製石器',x:170,ic:'chop',t:'把石頭敲打出鋒利的邊，用來切肉、砍東西，是最早的工具。'},
  {n:'燒過的灰燼和骨頭',x:340,ic:'fire',t:'表示當時的人會用火燒烤食物、照明和取暖。'},
  {n:'貝殼和魚骨',x:490,ic:'shell',t:'表示他們會在海邊撿貝殼、捕魚。'}]}];
const ICON={
 hoe:'<path d="M-14 -16h22l4 10h-30z" fill="#6b6f74"/><rect x="-3" y="-6" width="6" height="26" rx="2" fill="#8b5a2b"/>',
 slag:'<path d="M-16 6c-4-10 4-18 12-16 6-8 18-2 16 6 8 4 4 16-6 14-6 6-18 4-22-4z" fill="#4a4f55"/>',
 jar2:'<path d="M-12 -18h24v6c8 6 10 18 4 26h-32c-6-8-4-20 4-26z" fill="#b5653d"/><circle cx="-5" cy="2" r="2" fill="#3a1d0c"/><circle cx="5" cy="2" r="2" fill="#3a1d0c"/><path d="M-4 9h8" stroke="#3a1d0c" stroke-width="2"/>',
 beads:'<circle cx="0" cy="0" r="13" fill="none" stroke="#3aa9a0" stroke-width="5"/><circle cx="-16" cy="12" r="4" fill="#d24a3a"/><circle cx="-6" cy="16" r="4" fill="#e07a3a"/><circle cx="5" cy="17" r="4" fill="#d24a3a"/>',
 knife:'<path d="M-20 4c10-12 30-12 40-2l-4 6c-10-4-24-4-34 2z" fill="#7d8578"/><circle cx="-4" cy="2" r="2" fill="#3d4038"/><circle cx="6" cy="1" r="2" fill="#3d4038"/>',
 jar:'<path d="M-10 -18h20v5c9 5 12 16 6 27h-32c-6-11-3-22 6-27z" fill="#c7743f"/><path d="M-14 -2h28" stroke="#8a4a22" stroke-width="2"/>',
 jade:'<path d="M-6 -20h12v8h6v8h-6v6h8v8h-8v10h-12v-10h-8v-8h8v-6h-6v-8h6z" fill="#3f9d5d"/>',
 coffin:'<rect x="-22" y="-10" width="44" height="22" fill="#9c9a93" stroke="#6b6962" stroke-width="2"/><path d="M-22 1h44" stroke="#6b6962"/>',
 chop:'<path d="M-14 12l6-26 12-4 12 14-6 16z" fill="#8a7f70"/><path d="M-8 -14l10 6 6 18" stroke="#5d5448" stroke-width="2" fill="none"/>',
 fire:'<path d="M-16 12h32" stroke="#3a3a3a" stroke-width="4"/><path d="M-10 10c-2-10 6-14 4-22 8 6 12 12 10 22z" fill="#e2702e"/><path d="M-12 14h8M6 14h10" stroke="#e8dfcf" stroke-width="3"/>',
 shell:'<path d="M0 -14c12 0 18 10 14 22h-28c-4-12 2-22 14-22z" fill="#f0e2c8" stroke="#b89c6a" stroke-width="2"/><path d="M0 -12v20M-7 -9l3 17M7 -9l-3 17" stroke="#b89c6a" stroke-width="1.5"/>'};
let dug=0;
const dsv=d3.select('#digSvg');
function drawDig(){dsv.selectAll('*').remove();
  dsv.append('rect').attr('width',600).attr('height',40).attr('fill','var(--surface-2)');
  dsv.append('text').attr('x',300).attr('y',26).attr('text-anchor','middle').attr('class','dig-sky').text('地面');
  let y=40;LAYERS.forEach((L,i)=>{const open=i<=dug;
    dsv.append('rect').attr('x',0).attr('y',y).attr('width',600).attr('height',L.h).attr('fill',L.c).attr('opacity',open?1:0.9);
    if(!open){for(let k=0;k<40;k++){const rx=(k*137)%600,ry=y+((k*53)%L.h);dsv.append('circle').attr('cx',rx).attr('cy',ry).attr('r',2+(k%3)).attr('fill','#00000022');}
      dsv.append('text').attr('x',300).attr('y',y+L.h/2+6).attr('text-anchor','middle').attr('class','dig-q').text('？　還沒挖開　？');}
    else{dsv.append('text').attr('x',12).attr('y',y+20).attr('class','dig-n').text(L.n);
      L.items.forEach(it=>{const g=dsv.append('g').attr('class','art').attr('transform',`translate(${it.x},${y+L.h/2+12})`).attr('tabindex',0).attr('role','button').attr('aria-label',it.n)
        .on('click',()=>showArt(L,it,g)).on('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();showArt(L,it,g);}});
        g.append('circle').attr('r',30).attr('class','art-bg');g.html(g.html()+ICON[it.ic]);});}
    y+=L.h;});
  dsv.append('path').attr('d','M560 40v400').attr('stroke','#fff').attr('stroke-width',2).attr('stroke-dasharray','4 4').attr('opacity',.7);
  dsv.append('text').attr('x',585).attr('y',70).attr('class','dig-arrow').attr('text-anchor','middle').text('新');
  dsv.append('text').attr('x',585).attr('y',455).attr('class','dig-arrow').attr('text-anchor','middle').text('舊');
  $('#digBtn').disabled=dug>=LAYERS.length-1;$('#digBtn').textContent=dug>=LAYERS.length-1?'挖到最底了':'往下挖一層';
  if(dug===0)$('#digCard').innerHTML='<h3>準備開挖！</h3><p>考古學家會一層一層小心地往下挖，記錄每一層挖到的東西。按「往下挖一層」開始吧。</p><div class="qbox"><b>猜猜看</b>最上面的土層和最下面的土層，哪一層比較古老？</div>';
  else if(dug>=LAYERS.length-1&&!$('#digCard').dataset.art)$('#digCard').innerHTML='<h3>挖到最底了！</h3><p>越下面的土層越古老：最下面是約五萬年前的舊石器時代，往上是新石器時代，再往上是金屬器時代。點土層裡的器物，看看它們告訴我們什麼。</p>';}
function showArt(L,it,g){dsv.selectAll('.art').classed('sel',false);g.classed('sel',true);const e=ERAS.find(x=>x.k===L.era);$('#digCard').dataset.art='1';
  $('#digCard').innerHTML=`<span class="pill" style="background:${e.c}">${e.n}</span><h3 style="margin-top:8px">${it.n}</h3><p>${it.t}</p><p class="note" style="margin-top:10px">挖到的土層：${L.n}</p>`;}
$('#digBtn').onclick=()=>{if(dug<LAYERS.length-1){dug++;delete $('#digCard').dataset.art;drawDig();const L=LAYERS[dug];if(L.items.length)$('#digCard').innerHTML=`<h3>挖到了「${L.n}」</h3><p>這一層找到 ${L.items.length} 件東西：${L.items.map(i=>i.n).join('、')}。點一下看看它們是什麼。</p>${dug===LAYERS.length-1?'<div class="qbox"><b>發現了嗎？</b>越下面的土層越古老。</div>':''}`;}};
$('#digReset').onclick=()=>{dug=0;delete $('#digCard').dataset.art;drawDig();};
drawDig();
