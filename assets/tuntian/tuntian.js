/* tuntian.html — 從地名找回鄭氏的兵營。文字與出處都在 tuntian.json。 */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const NS='http://www.w3.org/2000/svg';
const el=(tag,attrs={},parent)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>n.toLocaleString('en-US');
const CHECK='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
const CROSS='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
let D=null;

const srcLink=id=>{const s=D.sources[id];if(!s)return '';return `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>（${esc(s.type)}）`;};

/* ---------- reveal buttons (think boxes) ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-reveal]');if(!b)return;
  const t=document.getElementById(b.dataset.reveal);const open=t.hidden;t.hidden=!open;b.setAttribute('aria-expanded',String(open));});

fetch('assets/tuntian/tuntian.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{D=d;
  initMap();initMission();initLand();initTimeline();initPeople();initSugar();
}).catch(()=>{
  const msg='資料沒有載入成功。請重新整理頁面；如果是直接打開檔案，請改用網址（http://）開啟。';
  ['#tMapState','#mission','#landSvg','#tl','#nums','#plots','#carRows'].forEach(s=>{const n=$(s);if(n){n.innerHTML=`<p class="state err">${msg}</p>`;}});
});

/* ---------- map ---------- */
const VW=840,VH=1080;let P,svg,gPins,views,pinById={};
function initMap(){
  const [L0,L1,B,T]=D.map.box;
  P=(lon,lat)=>[(lon-L0)/(L1-L0)*VW,(T-lat)/(T-B)*VH];
  const box=$('#tMapBox');box.innerHTML='';
  svg=el('svg',{viewBox:`0 0 ${VW} ${VH}`,class:'tm',role:'group','aria-label':'臺南、高雄一帶的地圖，標出今天的地名'},box);
  el('image',{href:D.map.img,x:0,y:0,width:VW,height:VH,preserveAspectRatio:'none'},svg);
  for(const r of D.map.rivers){
    el('path',{class:'tm-river',d:'M'+r.pts.map(p=>P(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join('L')},svg);
    const [x,y]=P(r.lab[0],r.lab[1]);const t=el('text',{class:'tm-rlab',x,y},svg);
    t.textContent=r.n;if(r.old){const s=el('tspan',{class:'o',x,dy:'1.2em'},t);s.textContent='（'+r.old+'）';}
  }
  const [fx,fy]=P(D.map.fucheng[0],D.map.fucheng[1]);
  el('rect',{class:'tm-city',x:fx-7,y:fy-7,width:14,height:14,transform:`rotate(45 ${fx} ${fy})`},svg);
  const ct=el('text',{class:'tm-clab',x:fx+12,y:fy+5},svg);ct.textContent='府城（今臺南市區）';
  gPins=el('g',{},svg);
  for(const p of D.places){
    const [x,y]=P(p.ll[0],p.ll[1]);
    const g=el('g',{role:'button',tabindex:'0','aria-label':p.n,'data-id':p.id},gPins);
    g.dataset.x=x;g.dataset.y=y;
    const sym=el('g',{class:'sym',transform:`translate(${x},${y})`},g);
    el('circle',{class:'tm-hit',r:22},sym);
    el('circle',{class:'tm-ring',r:13},sym);
    p.k==='not'?el('rect',{class:'tm-dot',x:-7,y:-7,width:14,height:14},sym):el('circle',{class:'tm-dot',r:7},sym);
    const lab=el('text',{class:'tm-lab',x:p.s==='l'?-12:12,y:5,'text-anchor':p.s==='l'?'end':'start'},sym);lab.textContent=p.n;
    g.addEventListener('click',()=>pick(p.id));
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(p.id);}});
    pinById[p.id]=g;
  }
  const v=(l0,l1,b,t)=>{const a=P(l0,t),c=P(l1,b);return [a[0],a[1],c[0]-a[0],c[1]-a[1]];};
  views={all:[0,0,VW,VH],north:v(120.13,120.42,23.02,23.36),south:v(120.15,120.46,22.56,22.93)};
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('[data-view]').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));setView(b.dataset.view);}));
  new ResizeObserver(()=>scaleLabels()).observe(box);
  setView(D.missions[0].view||'all');goView(D.missions[0].view||'all');
}
let curView='all';
function goView(name){document.querySelectorAll('[data-view]').forEach(o=>o.setAttribute('aria-pressed',String(o.dataset.view===name)));setView(name);}
function setView(name){curView=name;svg.setAttribute('viewBox',views[name].join(' '));scaleLabels();}
let lastK=0;
function scaleLabels(){
  const w=svg.getBoundingClientRect().width;if(!w)return;
  const k=w/views[curView][2];if(Math.abs(k-lastK)<1e-3&&svg.dataset.v===curView)return;
  lastK=k;svg.dataset.v=curView;svg.style.setProperty('--k',k.toFixed(4));
  // hide labels that would overlap an earlier one (pins and chips stay)
  const fs=15/k,rd=9/k,boxes=D.places.map(p=>{const g=pinById[p.id],x=+g.dataset.x,y=+g.dataset.y;return [x-rd,y-rd,x+rd,y+rd,p.id];});
  for(const p of D.places){const g=pinById[p.id],t=g.querySelector('.tm-lab');
    g.firstChild.setAttribute('transform',`translate(${g.dataset.x},${g.dataset.y}) scale(${(1/k).toFixed(4)})`);
    const x=+g.dataset.x,y=+g.dataset.y,w=p.n.length*fs*1.02,l=p.s==='l'?x-12/k-w:x+12/k;
    const r=[l,y-fs*0.8,l+w,y+fs*0.35];
    const hit=boxes.some(b=>b[4]!==p.id&&!(r[2]<b[0]||r[0]>b[2]||r[3]<b[1]||r[1]>b[3]));
    t.style.display=hit?'none':'';if(!hit)boxes.push(r);}
}

/* ---------- missions ---------- */
let mi=0,got={},free=false,cur=null;
function initMission(){
  const chips=$('#tChips');chips.innerHTML='';
  for(const p of D.places){const b=document.createElement('button');b.type='button';b.dataset.id=p.id;b.innerHTML=`<span>${esc(p.n)}</span>`;
    b.addEventListener('click',()=>pick(p.id));chips.appendChild(b);}
  drawMission('');
}
function drawMission(fb,cls){
  const box=$('#mission');
  if(free){box.innerHTML=`<h3>任務完成</h3><p class="mq">現在可以點任何一個地名，看看它是怎麼來的。地名卡片下面都有出處。</p>
    <p class="fb ${cls||''}">${fb||''}</p><div class="acts"><button type="button" class="linkbtn" id="mReset">重新玩一次</button></div>`;
    $('#mReset').onclick=reset;return;}
  const m=D.missions[mi],n=m.want.filter(id=>got[id]&&got[id].m===mi).length;
  if(m.view&&m.view!==curView&&!fb)goView(m.view);
  box.innerHTML=`<p class="step">任務 ${mi+1}／${D.missions.length}</p><p class="mq">${esc(m.q)}</p>`+
    (m.quote?`<blockquote>${esc(m.quote)}<cite>${srcLink(m.qsrc)}</cite></blockquote>`:'')+
    `<p class="fb ${cls||''}">${fb||''}</p><div class="acts"><span class="prog">找到 ${n}／${m.need}</span>`+
    `<button type="button" class="linkbtn" id="mSkip">跳過任務，直接看全部地名</button></div>`;
  $('#mSkip').onclick=()=>{free=true;drawMission('');};
}
function mark(id){const p=D.places.find(x=>x.id===id),g=pinById[id],c=$(`#tChips [data-id="${id}"]`);
  g.classList.add('got');c.classList.add('got');if(p.k==='not'){g.classList.add('not');c.classList.add('not');}
  c.innerHTML=(p.k==='not'?CROSS:CHECK)+`<span>${esc(p.n)}</span><span class="sr">${p.k==='not'?'（不是營盤）':'（已找到）'}</span>`;
  g.setAttribute('aria-label',p.n+(p.k==='not'?'，已找到，不是營盤':'，已找到'));}
function pick(id){
  const p=D.places.find(x=>x.id===id);
  if(cur)pinById[cur].classList.remove('on');cur=id;pinById[id].classList.add('on');
  if(free){mark(id);showCard(p);drawMission('');return;}
  const m=D.missions[mi];
  if(m.want.includes(id)){
    if(!got[id])got[id]={m:mi};mark(id);showCard(p);
    const n=m.want.filter(x=>got[x]&&got[x].m===mi).length;
    if(n>=m.need){
      if(mi<D.missions.length-1){const done=m.done;mi++;const nv=D.missions[mi].view;if(nv)goView(nv);drawMission(done+' 接著看下一個任務。','ok');}
      else{free=true;drawMission(m.done,'ok');}
    }else drawMission(`對了！還差 ${m.need-n} 個。`,'ok');
  }else{
    $('#pCard').hidden=true;
    drawMission(got[id]?`「${p.n}」前面已經找過了，這一題要找別的地名。`:`「${p.n}」不是這一題要找的，再看看提示。`,'no');
  }
}
function reset(){mi=0;got={};free=false;
  for(const id in pinById){pinById[id].classList.remove('got','not','on');pinById[id].setAttribute('aria-label',D.places.find(p=>p.id===id).n);}
  initMission();$('#pCard').hidden=true;}
function showCard(p){
  const c=$('#pCard');c.hidden=false;
  c.innerHTML=`<h3>${esc(p.n)}</h3><p class="now">今天：${esc(p.now)}</p><span class="kind">${esc(D.kinds[p.k])}</span>`+
    (p.debate?`<p class="debate">注意：這個地名的由來，說法不只一種。</p>`:'')+
    `<p class="t">${esc(p.t)}</p><p class="srcs">出處：${p.src.map(srcLink).join('；')}</p>`;
}

/* ---------- land chart ---------- */
function initLand(){
  document.querySelectorAll('[data-era]').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('[data-era]').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));drawLand(b.dataset.era);}));
  drawLand('old');
}
function drawLand(era){
  const L=D.land,W=560,rowH=92,top=6,cx=90,lx=176,max=9000,bw=W-lx-96,H=top+L.rows.length*rowH;
  const sx=v=>Math.max(2,v/max*bw);
  const wrap=$('#landSvg');wrap.innerHTML='';
  const s=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':(era==='old'?'鄭氏時期紀錄':'清朝重新登記')+'：'+L.rows.map(r=>`${r.n}官田${r[era][0]}甲、文武官田${r[era][1]}甲`).join('；')},wrap);
  const defs=el('defs',{},s),pat=el('pattern',{id:'hatch',width:7,height:7,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs);
  el('line',{class:'hatch-line',x1:0,y1:0,x2:0,y2:7},pat);
  L.rows.forEach((r,i)=>{const y=top+i*rowH;
    el('text',{class:'ch-lab',x:0,y:y+24},s).textContent=r.n;
    el('text',{class:'ch-sub',x:0,y:y+44},s).textContent=r.sub;
    ['官田','文武官田'].forEach((nm,j)=>{const v=r[era][j],by=y+4+j*36,w=sx(v);
      el('text',{class:'ch-sub',x:cx,y:by+20},s).textContent=nm;
      el('rect',{class:j?'ch-b':'ch-a',x:lx,y:by,width:w,height:28,rx:4},s);
      el('text',{class:'ch-val',x:lx+w+8,y:by+20},s).textContent=fmt(v)+' 甲';
    });
  });
  const T=L.total[era];
  $('#landNote').innerHTML=`全部加起來：官田 ${fmt(T[0])} 甲、文武官田 ${fmt(T[1])} 甲，共 ${fmt(T[0]+T[1])} 甲。${esc(L.note)} 出處：${srcLink(L.src)}`;
}

/* ---------- timeline ---------- */
function initTimeline(){
  const WHO={zheng:'楊英，鄭成功的官員，當時在場',lian:'連橫，1920 年整理'};
  $('#tl').innerHTML=D.timeline.map((e,i)=>`<li class="${i?'':'first'}"><span class="y">${esc(e.y)}</span><div><h3>${esc(e.t)}</h3><p>${e.p}</p>`+
    (e.quote?`<q>${esc(e.quote)}</q>`:'')+
    `<span class="by">寫的人：<b>${WHO[e.who]}</b>。出處：${srcLink(e.src)}${(e.src2||[]).map(x=>'；'+srcLink(x)).join('')}</span></div></li>`).join('');
}

/* ---------- people ---------- */
function initPeople(){
  $('#nums').innerHTML=D.people.map(p=>`<li><span class="v">${esc(p.v)}</span><span class="w">${esc(p.who)}<small>${esc(p.y)}｜${srcLink(p.src)}</small></span></li>`).join('');
  const out=$('#sexOut');
  document.querySelectorAll('#sexGuess button').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('#sexGuess button').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));
    const right=b.dataset.v==='m',M=16274,F=13955;out.hidden=false;
    out.innerHTML=`<p><b>${right?'猜對了！':'答案是：男生比較多。'}</b>清朝接收時登記的漢人：</p>
      <div class="bars"><div><span>男</span><i style="width:100%"></i><b>${fmt(M)}</b></div><div><span>女</span><i class="f" style="width:${(F/M*100).toFixed(1)}%"></i><b>${fmt(F)}</b></div></div>
      <p>第一任臺灣知府蔣毓英寫：「男多女少，匹夫猝難得婦」，意思是男人很多、女人比較少，很多男人娶不到太太。他還說，全臺灣三個縣的成年男子只有一萬六千多人，「不及內地一小邑之戶口」，比福建一個小縣的人還少。</p>
      <p class="src">出處：${srcLink('s-fz7')}；${srcLink('s-fz5')}</p>`;
  }));
}

/* ---------- sugar ---------- */
function initSugar(){
  const box=$('#plots'),pick={};
  box.innerHTML=D.plots.map(p=>`<div class="plot" data-id="${p.id}"><b>${esc(p.k)}</b><span class="d">${esc(p.d)}</span>
    <div class="pick" role="group" aria-label="${esc(p.k)}：${esc(p.d)}，要種什麼"><button type="button" data-c="rice" aria-pressed="false">稻米</button><button type="button" data-c="cane" aria-pressed="false">甘蔗</button></div><span class="res" aria-live="polite"></span></div>`).join('');
  box.addEventListener('click',e=>{const b=e.target.closest('.pick button');if(!b)return;const pl=b.closest('.plot');
    pl.querySelectorAll('.pick button').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));pick[pl.dataset.id]=b.dataset.c;pl.querySelector('.res').textContent='';pl.querySelector('.res').className='res';});
  $('#plotCheck').addEventListener('click',()=>{
    let n=0;D.plots.forEach(p=>{const want=p.k==='田'?'rice':'cane',r=box.querySelector(`[data-id="${p.id}"] .res`);
      if(!pick[p.id]){r.textContent='還沒選';r.className='res';return;}
      const ok=pick[p.id]===want;if(ok)n++;r.textContent=ok?'和以前的人一樣':'以前的人會種'+(want==='rice'?'稻米':'甘蔗');r.className='res '+(ok?'ok':'no');});
    const o=$('#plotOut');o.hidden=false;
    o.innerHTML=`<p><b>${D.plots.length} 塊地，有 ${n} 塊和以前的人選的一樣。</b>《臺灣通史》寫：「臺灣之地，以田育稻，以園植蔗。」有水的「田」種稻，沒水的「園」種甘蔗。</p>
      <p>可是有一件奇怪的事：清朝初年的諸羅知縣季麒光說，鄭氏時期的官田「多係水田」，文武官田「皆屬旱地」，而鄭氏時期要交的糖，卻「皆辦於水田之佃丁」，都是向種水田的官佃收的。種稻的人也要交糖，你覺得他們要怎麼辦？</p>
      <p class="src">出處：${srcLink('s-tw27')}（引季麒光上書）</p>`;
  });
  const ICON='<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="M7 2v10M2 7h10"/></svg>';
  const C=D.sugarCars;
  $('#carRows').innerHTML=C.rows.map(r=>`<div class="car-row" role="img" aria-label="${esc(r[0])} ${r[1]} 張"><span>${esc(r[0])}</span><span class="carset">${ICON.repeat(r[1])}</span><b>${r[1]}</b></div>`).join('')+
    `<p class="note">一共 ${C.rows.reduce((a,r)=>a+r[1],0)} 張。府城附近和府城以北的蔗車最多。</p><span class="src">出處：${srcLink(C.src)}</span>`;
  $('#steps').innerHTML=D.sugarSteps.map(s=>`<li><b>${esc(s.t)}</b>${esc(s.p)}</li>`).join('');
}
})();
