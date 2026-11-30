/* 投影模式：每一個小單元（section.unit）都能單獨變成全螢幕，放大給全班看 */
(()=>{
const css=`
.pz-btn{position:absolute;top:10px;right:12px;z-index:30;display:inline-flex;align-items:center;gap:6px;min-height:44px;border:1px solid var(--line,#ccd);background:var(--surface,#fff);color:var(--ink,#123);border-radius:999px;padding:0 16px;font:700 15px var(--f-body,system-ui);cursor:pointer}
.pz-btn:active{transform:translateY(1px)}
.pz-btn:hover{border-color:var(--ink,#123)}
.pz-btn:focus-visible{outline:3px solid var(--ink,#123);outline-offset:2px}
.pz-btn svg{width:18px;height:18px}
section.unit.pz-host{position:relative}
section.unit.pz-on{position:fixed!important;inset:0;z-index:9000;margin:0!important;overflow:auto;background:var(--paper,#eef2f1);padding:56px 0 40px!important;max-width:none!important}
section.unit:fullscreen{overflow:auto;background:var(--paper,#eef2f1);padding:56px 0 40px!important}
section.unit:fullscreen::backdrop{background:var(--paper,#eef2f1)}
section.unit.pz-on .pz-btn{position:fixed;top:10px;right:14px;background:var(--ink,#123);color:var(--paper,#fff);border-color:var(--ink,#123)}
body.pz-lock{overflow:hidden}
@media (max-width:760px){.pz-btn .pz-t{display:none}.pz-btn{padding:0 12px;min-width:44px;justify-content:center;top:6px;right:6px}}
@media print{.pz-btn{display:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const ICO={on:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>',
 off:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5"/></svg>'};
let cur=null;
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
function scale(sec,on){
  const w=sec.querySelector(':scope > .wrap')||sec.firstElementChild;
  if(!w)return;
  if(on){const z=Math.max(1,Math.min(1.7,window.innerWidth/1240));w.style.zoom=z>1.02?z.toFixed(3):'';sec.style.setProperty('--pz-z',z>1.02?z.toFixed(3):1)}
  else{w.style.zoom='';sec.style.removeProperty('--pz-z')}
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
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur&&!fsEl())leave()});
window.addEventListener('resize',()=>{if(cur)scale(cur,true)});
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
