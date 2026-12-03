/* villages-1650.html：先猜、村社地圖、人口圖表。資料在 villages.json（每筆都有出處）。 */
(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>n.toLocaleString('en-US');
const NS='http://www.w3.org/2000/svg';
// map picture: assets/villages/tainan-relief.webp (scripts/villages_relief.py)
const CROP={lon0:120.05,lon1:120.55,lat0:22.95,lat1:23.40};
const KX=Math.cos(23.18*Math.PI/180),VH=1080,VW=Math.round(VH*(CROP.lon1-CROP.lon0)*KX/(CROP.lat1-CROP.lat0));
const P=(lon,lat)=>[(lon-CROP.lon0)/(CROP.lon1-CROP.lon0)*VW,(CROP.lat1-lat)/(CROP.lat1-CROP.lat0)*VH];
let D=null,mode='old',cur=null;

/* ---- 先猜（答案從資料來，資料還沒到也能先選） ---- */
const gBox=$('#guessBox'),gOut=$('#guessOut');let guess=null;
const showGuess=()=>{if(guess==null)return;gOut.hidden=false;
  if(!D){gOut.innerHTML='<p class="state">答案載入中…</p>';return;}
  const c=D.census1650,s=D.sources[c.src];
  const near=guess===300?'猜得很接近！':guess<300?'比你猜的多很多。':'比你猜的少。';
  gOut.innerHTML=`<p><b>${near}</b>這份清單記了：</p>
   <div class="big"><span><b>${fmt(c.villages)}</b>個村落</span><span><b>${fmt(c.households)}</b>戶</span><span><b>${fmt(c.people)}</b>人</span></div>
   <p>分成 ${c.regions.length} 個「集會區」：${c.regions.join('、')}。這些全都是原住民族的村社，荷蘭人來以前就在了。</p>
   <p class="src">史料紀錄。出處：<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a></p>`;};
gBox.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{
  gBox.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));guess=+b.dataset.v;showGuess();});});

/* ---- 地圖 ---- */
const el=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent&&parent.appendChild(e);return e;};
function drawMap(){
  const box=$('#vMapBox');box.innerHTML='';
  const svg=el('svg',{viewBox:`0 0 ${VW} ${VH}`,class:'vm',role:'group','aria-label':'臺南一帶村社大致位置地圖'},box);
  el('image',{href:'assets/villages/tainan-relief.webp',x:0,y:0,width:VW,height:VH,preserveAspectRatio:'none'},svg);
  const sea=el('text',{x:24,y:930,class:'vm-sea'},svg);sea.textContent='臺灣海峽';
  // the Dutch port, for orientation
  const pt=D.port,[px,py]=P(pt.lon,pt.lat),pg=el('g',{class:'vm-portg'},svg);
  pg.style.transform=`translate(${px}px,${py}px) scale(calc(1 / var(--k)))`;
  el('path',{d:'M0 -7l7 7-7 7-7-7z',class:'vm-port'},pg);
  const pl=el('text',{x:11,y:0,'dominant-baseline':'central',class:'vm-port-lab'},pg);pl.dataset.old=pt.n;pl.dataset.now=pt.now;
  const layer=el('g',{},svg);
  D.villages.forEach(v=>{const [x,y]=P(v.lon,v.lat),r=v.r/(CROP.lat1-CROP.lat0)*VH;
    const g=el('g',{role:'button',tabindex:0,'data-id':v.id,'aria-label':`${v.n}，${v.now}`},layer);
    el('circle',{cx:x,cy:y,r,class:'vm-area'},g);el('circle',{cx:x,cy:y,r:r+6,class:'vm-ring',fill:'none',stroke:'none'},g);
    // label side: t(op) b(ottom) l(eft) r(ight); offsets are in screen px via --k
    const side=v.side||'b',t=el('text',{x:side==='l'?x-r-6:side==='r'?x+r+6:x,y:side==='t'?y-r-8:side==='b'?y+r+6:y,
      'text-anchor':side==='l'?'end':side==='r'?'start':'middle','dominant-baseline':side==='t'?'auto':side==='b'?'hanging':'central',class:'vm-lab'},g);
    t.dataset.old=v.n;t.dataset.now=v.nowShort;
    g.addEventListener('click',()=>pick(v.id));
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(v.id);}});});
  setMode(mode);
  // keep labels about 16px on screen whatever the map width
  let k0=0;new ResizeObserver(()=>{const w=svg.getBoundingClientRect().width;if(!w)return;const k=+(w/VW).toFixed(3);if(k!==k0){k0=k;svg.style.setProperty('--k',k);}}).observe(svg);
}
function setMode(m){mode=m;
  document.querySelectorAll('.v-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));
  document.querySelectorAll('#vMapBox text[data-old]').forEach(t=>{const s=t.dataset[m];if(t.textContent!==s)t.textContent=s;});}
document.querySelectorAll('.v-tabs button').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));

function pick(id){const v=D.villages.find(x=>x.id===id);if(!v)return;cur=id;
  document.querySelectorAll('#vMapBox g[data-id]').forEach(g=>g.classList.toggle('on',g.dataset.id===id));
  document.querySelectorAll('#vList button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));
  const used=[];const ref=k=>{let i=used.indexOf(k);if(i<0){used.push(k);i=used.length-1;}return i+1;};
  const nowRef=ref(v.nowSrc);
  const facts=v.facts.map(([y,t,s])=>`<li><span class="y">${esc(y)}</span><span>${esc(t)}<small>出處 ${ref(s)}</small></span></li>`).join('');
  $('#vCard').innerHTML=`<h3>${esc(v.n)}<span class="nl" lang="nl">${esc(v.nl)}</span></h3>
   <p class="now">${esc(v.now)}<small class="src">（出處 ${nowRef}）</small></p>
   <ul>${facts}</ul>
   <div class="srcs">出處：<ol>${used.map(k=>`<li><a href="${esc(D.sources[k].u)}" target="_blank" rel="noopener">${esc(D.sources[k].t)}</a></li>`).join('')}</ol></div>`;}

/* ---- 圖表：單一數列，數字直接標在長條旁邊 ---- */
function hbars(fig,rows,src,note){
  const W=Math.round(Math.max(300,Math.min(560,fig.clientWidth-44))),row=40,lw=W<400?92:110,H=rows.length*row+8,max=Math.max(...rows.map(r=>r[1]||0));
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');
  svg.setAttribute('aria-label',rows.map(([n,v])=>`${n}：${v==null?'沒有紀錄':fmt(v)+' 人'}`).join('；'));
  el('line',{x1:lw,y1:0,x2:lw,y2:H,class:'ch-axis'},svg);
  rows.forEach(([n,v],i)=>{const y=i*row+6;const t=el('text',{x:lw-12,y:y+row/2+2,'text-anchor':'end',class:'ch-lab'},svg);t.textContent=n;
    if(v==null){el('rect',{x:lw+1,y:y+6,width:W-lw-80,height:row-16,rx:4,class:'ch-gap'},svg);
      const m=el('text',{x:lw+14,y:y+row/2+3,class:'ch-miss'},svg);m.textContent='沒有留下戶口表';return;}
    const w=Math.max(4,(W-lw-80)*v/max);el('rect',{x:lw+1,y:y+6,width:w,height:row-16,rx:4,class:'ch-bar'},svg);
    const vt=el('text',{x:lw+w+10,y:y+row/2+3,class:'ch-val'},svg);vt.textContent=fmt(v);});
  fig.querySelector('.state')?.remove();fig.appendChild(svg);
  const s=D.sources[src],p=document.createElement('p');p.className='src';
  p.innerHTML=`史料紀錄。${esc(note)} 出處：<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`;fig.appendChild(p);}

/* ---- 想一想 ---- */
$('#dropBtn').addEventListener('click',e=>{const a=$('#dropA'),o=a.hidden;a.hidden=!o;e.currentTarget.setAttribute('aria-expanded',String(o));});

/* ---- 載入資料 ---- */
fetch('assets/villages/villages.json?v=1').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{D=d;
  $('#vList').innerHTML=D.villages.map(v=>`<button type="button" data-id="${v.id}" aria-pressed="false">${esc(v.n)}</button>`).join('');
  $('#vList').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.id)));
  drawMap();
  hbars($('#armed'),D.armed1625.rows,D.armed1625.src,D.armed1625.note);
  hbars($('#totals'),D.totals.years.map(([y,v])=>[y+' 年',v]),D.totals.src,D.totals.note);
  showGuess();
}).catch(()=>{const msg='資料沒有載入成功。請檢查網路後重新整理頁面；如果是直接打開檔案，要先在專案資料夾執行 python3 -m http.server 8000。';
  ['#vMapBox','#armed','#totals'].forEach(s=>{const b=$(s),st=b.querySelector('.state')||b.appendChild(document.createElement('p'));st.className='state err';st.textContent=msg;});
  if(guess!=null)gOut.innerHTML=`<p class="state err">${msg}</p>`;});
})();
