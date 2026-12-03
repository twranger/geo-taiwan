/* 第四單元互動元件的共用行為（2026-12-03）。
   地圖和說明卡並排（.duo）時，兩邊常常一長一短，短的那一邊下面就空一大片。
   這裡找出短的那一邊加上 .k-stick（CSS 讓它跟著捲），長短改變時（換分頁、換國家）再判斷一次。
   只在尺寸真的改變時才寫入 class，不會一直重算。 */
(()=>{
const duos=[...document.querySelectorAll('.chap .duo')];if(!duos.length||!('ResizeObserver' in window))return;
const mq=matchMedia('(min-width:901px)');
function judge(d){
  const [a,b]=d.children;if(!a||!b)return;
  let s=null;
  if(mq.matches){
    const ha=a.offsetHeight,hb=b.offsetHeight,room=innerHeight-110;
    if(ha+48<hb&&ha<room)s=a;else if(hb+48<ha&&hb<room)s=b;
  }
  [a,b].forEach(x=>{const on=x===s;if(x.classList.contains('k-stick')!==on)x.classList.toggle('k-stick',on)});
}
let q=new Set(),raf=0;
const ro=new ResizeObserver(es=>{es.forEach(e=>{const d=e.target.parentElement;if(d)q.add(d)});if(!raf)raf=requestAnimationFrame(()=>{raf=0;q.forEach(judge);q.clear()})});
duos.forEach(d=>[...d.children].slice(0,2).forEach(c=>ro.observe(c)));
mq.addEventListener('change',()=>duos.forEach(judge));
addEventListener('resize',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;duos.forEach(judge)})});
})();
