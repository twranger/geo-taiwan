/* 投影模式：每一個小單元（section.unit）都能單獨變成全螢幕，放大給全班看 */
(()=>{
const css=`
.pz-btn{position:absolute;top:10px;right:12px;z-index:30;display:inline-flex;align-items:center;gap:6px;min-height:44px;border:1px solid var(--line,#ccd);background:var(--surface,#fff);color:var(--ink,#123);border-radius:999px;padding:0 16px;font:700 15px var(--f-body,system-ui);cursor:pointer}
.pz-btn:active{transform:translateY(1px)}
.pz-btn:hover{border-color:var(--ink,#123)}
.pz-btn:focus-visible{outline:3px solid var(--ink,#123);outline-offset:2px}
.pz-btn svg{width:18px;height:18px}
section.unit.pz-host{position:relative}
section.unit.pz-on{position:fixed!important;inset:0;z-index:9000;margin:0!important;overflow:auto;background:var(--paper,#eef2f1);padding:48px 0 8px!important;max-width:none!important;display:flex;flex-direction:column}
section.unit.pz-on>.wrap{margin-top:auto!important;margin-bottom:auto!important;width:100%}
section.unit:fullscreen{overflow:auto;background:var(--paper,#eef2f1);padding:48px 0 8px!important}
section.unit:fullscreen::backdrop{background:var(--paper,#eef2f1)}
section.unit.pz-on .pz-btn{position:fixed;top:10px;right:14px;background:var(--ink,#123);color:var(--paper,#fff);border-color:var(--ink,#123)}
body.pz-lock{overflow:hidden}
.pz-on .pz-split,:fullscreen .pz-split{grid-template-columns:minmax(0,1fr)!important}
.pz-nav{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:31;display:flex;align-items:center;gap:12px;background:var(--surface,#fff);border:1px solid var(--line,#ccd);border-radius:999px;padding:4px 6px}
.pz-nav[hidden]{display:none}
section.unit.pz-on.pz-paged,section.unit.pz-paged:fullscreen{padding-bottom:72px!important}
.pz-nav span{font:700 16px var(--f-body,system-ui);color:var(--ink,#123);min-width:7em;text-align:center}
.pz-nav button{display:inline-flex;align-items:center;gap:4px;min-height:44px;border:0;border-radius:999px;background:var(--ink,#123);color:var(--paper,#fff);font:700 16px var(--f-body,system-ui);padding:0 16px;cursor:pointer}
.pz-nav button svg{width:18px;height:18px}
.pz-nav button:disabled{background:var(--surface-2,#e5eaea);color:var(--muted,#667);cursor:default}
.pz-nav button:focus-visible{outline:3px solid var(--ink,#123);outline-offset:2px}
@media (max-width:760px){.pz-btn .pz-t{display:none}.pz-btn{padding:0 12px;min-width:44px;justify-content:center;top:6px;right:6px}}
@media print{.pz-btn{display:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const ARW={l:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>',r:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>'};
const ICO={on:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>',
 off:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5"/></svg>'};
let cur=null;
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
const wrapOf=sec=>sec.querySelector(':scope > .wrap')||sec.firstElementChild;
let fitting=false,ro=null,raf=0,pages=null,pg=0,nav=null,baseZ=1,ANC=[];
const ATOM='.duo,.mapbox,.tw-stage,svg,canvas,figure,tr,p,h1,h2,h3,h4,li,.tabs,.qbox,label,button,.tw-gal,.tw-guess,.tw-clues,.pw-law,.pw-tl,.unit-head,.tw-acts,.tw-task';
const hide=(el,on)=>{if(on){if(!el.dataset.pzHid){el.dataset.pzHid='1';el.dataset.pzDisp=el.style.display;el.style.display='none'}}else if(el.dataset.pzHid){el.style.display=el.dataset.pzDisp||'';delete el.dataset.pzHid;delete el.dataset.pzDisp}};
function unhideAll(w){w.querySelectorAll('[data-pz-hid]').forEach(e=>hide(e,false));w.querySelectorAll('.pz-split').forEach(e=>e.classList.remove('pz-split'))}
/* 把小單元切成幾個「頁面」：每頁剛好放進螢幕，不用捲動 */
function units(w,lim,hard){
  const out=[];
  const walk=el=>{for(const c of el.children){
    if(/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(c.tagName))continue;
    let r=c.getBoundingClientRect();if(!r.height)continue;
    if(r.height*.75>hard&&c.children.length>1&&getComputedStyle(c).display==='grid'){
      c.classList.add('pz-split');
      if([...c.children].every(k=>k.getBoundingClientRect().height<=r.height)){walk(c);continue}
      c.classList.remove('pz-split');r=c.getBoundingClientRect()}
    if(r.height>lim&&c.children.length>1&&!c.matches(ATOM))walk(c);else out.push(c)}};
  walk(w);return out;
}
function navBar(sec){
  if(!nav){nav=document.createElement('div');nav.className='pz-nav';nav.innerHTML='<button type="button" data-d="-1">'+ARW.l+'上一頁</button><span aria-live="polite"></span><button type="button" data-d="1">下一頁'+ARW.r+'</button>';
    nav.querySelectorAll('button').forEach(b=>b.onclick=()=>show(pg+ +b.dataset.d))}
  if(nav.parentNode!==sec)sec.appendChild(nav);
  return nav;
}
function show(i){
  if(!pages||!cur)return;i=Math.max(0,Math.min(pages.length-1,i));fitting=true;pg=i;
  pages.forEach((P,k)=>P.forEach(e=>hide(e,k!==i)));
  ANC.forEach(a=>hide(a,!pages[i].some(u=>a.contains(u))));
  pages[i].forEach(e=>{if(e.tagName==='TR'){const th=e.closest('table')&&e.closest('table').tHead;if(th)hide(th,false)}});
  {const w=wrapOf(cur);setZ(cur,w,baseZ);const av=window.innerHeight-48-72-6,h=w.getBoundingClientRect().height;if(h>av)setZ(cur,w,Math.max(Math.min(baseZ,window.innerHeight<800?.65:.75),baseZ*av/h))}
  const n=navBar(cur);n.hidden=pages.length<2;cur.classList.toggle('pz-paged',pages.length>1);n.querySelector('span').textContent=`第 ${i+1} / ${pages.length} 頁`;
  n.querySelector('[data-d="-1"]').disabled=i===0;n.querySelector('[data-d="1"]').disabled=i===pages.length-1;
  cur.scrollTop=0;window.dispatchEvent(new Event('resize'));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{fitting=false}));
}
function fit(sec){
  const w=wrapOf(sec);if(!w)return;fitting=true;
  const keep=pages&&pages[pg]&&pages[pg][0];
  unhideAll(w);pages=null;
  const maxZ=Math.min(1.8,Math.max(1,window.innerWidth/1200));
  let availH=window.innerHeight-56;
  // 1) 整個放得下就一頁
  let z=maxZ;
  for(let k=0;k<5;k++){w.style.zoom=z;const h=w.getBoundingClientRect().height;if(h<=availH+1)break;z=z*availH/h*.995}
  if(z>=.9){setZ(sec,w,Math.min(z,maxZ));pages=[[...w.children]];pg=0;const n=navBar(sec);n.hidden=true;sec.classList.remove('pz-paged');requestAnimationFrame(()=>requestAnimationFrame(()=>{fitting=false}));return}
  // 2) 放不下：分頁
  availH-=60;w.style.zoom=1;
  const U=units(w,availH/.95,availH);
  const R=U.map(e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom]});
  const top0=w.getBoundingClientRect().top;
  const tallest=Math.max(...R.map(([t,b])=>b-t));
  z=Math.max(.75,Math.min(maxZ,availH*.96/tallest));
  pages=[];let s=0;
  const H=availH*.96,isHead=e=>/^H[1-6]$/.test(e.tagName),glue=k=>k+1<U.length&&U[k].parentNode===U[k+1].parentNode&&(isHead(U[k])||(k>0&&isHead(U[k-1])&&U[k-1].parentNode===U[k].parentNode));
  for(let i=1;i<=U.length;i++){if(i===U.length){pages.push(U.slice(s,i));break}
    if((R[i][1]-R[s][0])*z>H){let e=i;while(e-1>s&&glue(e-1))e--;pages.push(U.slice(s,e));s=e;i=e}}
  ANC=[...new Set(U.flatMap(u=>{const a=[];let e=u.parentElement;while(e&&e!==w){a.push(e);e=e.parentElement}return a}))];
  baseZ=z;setZ(sec,w,z);
  let ni=0;if(keep)pages.forEach((P,k)=>{if(P.includes(keep))ni=k});
  show(ni);
}
function setZ(sec,w,z){const zs=z.toFixed(3);if(w.style.zoom!==zs)w.style.zoom=zs;if(sec.style.getPropertyValue('--pz-z')!==zs)sec.style.setProperty('--pz-z',zs)}
function scale(sec,on){
  const w=wrapOf(sec);if(!w)return;
  if(on){fit(sec);
    if(!ro&&'ResizeObserver' in window)ro=new ResizeObserver(()=>{if(fitting||!cur)return;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>cur&&!fitting&&fit(cur))});
    if(ro){ro.disconnect();ro.observe(w)}}
  else{if(ro)ro.disconnect();sec.classList.remove('pz-paged');unhideAll(w);pages=null;pg=0;if(nav)nav.remove();w.style.zoom='';sec.style.removeProperty('--pz-z')}
}
function label(b,on){b.innerHTML=(on?ICO.off:ICO.on)+`<span class="pz-t">${on?'離開全螢幕':'全螢幕'}</span>`;b.setAttribute('aria-label',on?'離開全螢幕':'把這個小單元放到全螢幕');b.setAttribute('aria-pressed',on)}
function settle(){setTimeout(()=>window.dispatchEvent(new Event('resize')),60);setTimeout(()=>window.dispatchEvent(new Event('resize')),400)}
function enter(sec){
  if(cur)leave();
  cur=sec;sec.classList.add('pz-on');document.body.classList.add('pz-lock');scale(sec,true);label(sec.querySelector('.pz-btn'),true);
  const rq=sec.requestFullscreen||sec.webkitRequestFullscreen;
  if(rq){try{const p=rq.call(sec);if(p&&p.catch)p.catch(()=>{})}catch(e){}}
  sec.scrollTop=0;settle();
}
function leave(){
  if(!cur)return;const sec=cur;cur=null;
  sec.classList.remove('pz-on');document.body.classList.remove('pz-lock');scale(sec,false);label(sec.querySelector('.pz-btn'),false);
  if(fsEl()===sec){const ex=document.exitFullscreen||document.webkitExitFullscreen;try{const p=ex.call(document);if(p&&p.catch)p.catch(()=>{})}catch(e){}}
  settle();requestAnimationFrame(()=>sec.scrollIntoView({block:'start'}));
}
const onFs=()=>{const f=fsEl();if(cur&&f!==cur&&!(f&&cur.contains(f)))leave();else if(cur)scale(cur,true)};
document.addEventListener('fullscreenchange',onFs);document.addEventListener('webkitfullscreenchange',onFs);
document.addEventListener('keydown',e=>{if(!cur)return;if(e.key==='Escape'&&!fsEl())leave();else if(pages&&pages.length>1&&(e.key==='PageDown'||e.key==='PageUp')){e.preventDefault();show(pg+(e.key==='PageDown'?1:-1))}});
window.addEventListener('resize',()=>{if(cur&&!fitting){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>cur&&!fitting&&fit(cur))}});
function init(){
  document.querySelectorAll('section.unit').forEach(sec=>{
    if(sec.querySelector(':scope .pz-btn'))return;
    sec.classList.add('pz-host');
    const b=document.createElement('button');b.type='button';b.className='pz-btn';label(b,false);
    b.onclick=()=>cur===sec?leave():enter(sec);
    sec.appendChild(b);
  });
}
new MutationObserver(()=>{if(cur&&cur.hidden)leave()}).observe(document.body,{attributes:true,attributeFilter:['hidden'],subtree:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
