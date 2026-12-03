/* 第四單元：左右兩欄（地圖＋說明）不留大片空白（2026-12-03，最終版外殼）
   每一章打開時，找出並排的兩欄：
   1. 一欄是地圖（.mapbox）：地圖欄的高度跟著說明欄走（最少 420px、最多一個畫面高），
      說明比一個畫面還長時，地圖固定在畫面上跟著捲動。地圖會填滿這個高度（多出來的是海）。
   2. 沒有地圖、其中一欄是面板（.panel）而且比較矮：面板拉長到和另一欄一樣高。
   3. 其他情形：比較矮的那一欄固定在畫面上跟著捲動。
   手機（兩欄疊成一欄）和全螢幕投影時不做。只在打開章、改變視窗大小、欄裡的內容改變時重算，平常沒有程式在跑。 */
(function(){
const MIN=420;
const isMapCol=c=>!!(c&&[...c.children].some(k=>k.classList.contains('mapbox')));
const isPanel=c=>c.classList.contains('panel')||(c.children.length===1&&c.firstElementChild.classList.contains('panel'));
let pairs=[],ro=null,raf=0;

function find(){
  pairs=[];
  document.querySelectorAll('main > .chap:not([hidden]) section.unit').forEach(sec=>{
    sec.querySelectorAll('.duo, .grid2, .u4-pair').forEach(g=>{
      const kids=[...g.children].filter(k=>getComputedStyle(k).position!=='absolute');
      if(kids.length===2)pairs.push({g,a:kids[0],b:kids[1]});
    });
  });
  if(ro)ro.disconnect();
  ro=new ResizeObserver(schedule);
  pairs.forEach(p=>[p.a,p.b].forEach(col=>{
    const inner=isPanel(col)&&!col.classList.contains('panel')?col.firstElementChild:col;
    [...inner.children].forEach(k=>{if(!k.classList.contains('mapbox'))ro.observe(k);});
  }));
}
function clear(p){
  [p.a,p.b].forEach(c=>{c.classList.remove('u4-mapcol','u4-fill','u4-pin');c.style.removeProperty('--u4-h');});
}
function layout(){
  raf=0;
  const rail=document.querySelector('nav.rail');
  const top=(rail?rail.getBoundingClientRect().height:0)+16;
  document.documentElement.style.setProperty('--u4-top',top+'px');
  const avail=Math.max(MIN,innerHeight-top-16);
  /* 先全部還原再量，量完再一次寫回，避免一邊改一邊量 */
  const prev=pairs.map(p=>({a:p.a.className,b:p.b.className,ha:p.a.style.getPropertyValue('--u4-h'),hb:p.b.style.getPropertyValue('--u4-h')}));
  pairs.forEach(clear);
  const plan=pairs.map(p=>{
    if(p.g.closest('.pz-on')||document.fullscreenElement)return null;
    const ra=p.a.getBoundingClientRect(),rb=p.b.getBoundingClientRect();
    if(!ra.width||!rb.width||Math.abs(ra.top-rb.top)>4)return null; /* 疊成一欄 */
    const ma=isMapCol(p.a),mb=isMapCol(p.b);
    if(ma!==mb){
      const map=ma?p.a:p.b,txt=ma?p.b:p.a,tr=ma?rb:ra;
      const others=[...map.children].filter(k=>!k.classList.contains('mapbox')).reduce((s,k)=>s+k.offsetHeight,0);
      const h=Math.round(Math.min(avail,Math.max(MIN+others,tr.height)));
      const fill=isPanel(txt)&&tr.height<h-40?txt:null;
      return {map,h,fill};
    }
    const d=ra.height-rb.height;if(Math.abs(d)<40)return null;
    const s=d<0?p.a:p.b;
    if(isPanel(s))return {fill:s};
    return s.getBoundingClientRect().height<avail?{pin:s}:null;
  });
  plan.forEach(q=>{if(!q)return;
    if(q.map){q.map.classList.add('u4-mapcol');q.map.style.setProperty('--u4-h',q.h+'px');}
    if(q.fill)q.fill.classList.add('u4-fill');
    if(q.pin)q.pin.classList.add('u4-pin');
  });
  /* 有改到地圖大小，就讓地圖重新量一次 */
  const changed=pairs.some((p,i)=>p.a.className!==prev[i].a||p.b.className!==prev[i].b||p.a.style.getPropertyValue('--u4-h')!==prev[i].ha||p.b.style.getPropertyValue('--u4-h')!==prev[i].hb);
  if(changed)document.dispatchEvent(new CustomEvent('u4:layout'));
}
function schedule(){if(!raf)raf=requestAnimationFrame(layout);}
let lastChap=null;
function onResize(){
  const c=document.querySelector('main > .chap:not([hidden])');
  if(c!==lastChap||!pairs.length){lastChap=c;find();}
  schedule();
}
addEventListener('resize',onResize);
document.addEventListener('fullscreenchange',schedule);
document.addEventListener('click',e=>{if(e.target.closest('.pz-btn'))setTimeout(schedule,50);});
onResize();
})();
