/* 整頁：段落列、深淺色切換、交給 ty-home.js 的 GeoHub
   第二單元主頁（index.html）的程式。原本整段寫在 index.html 裡，2026-12-26 拆開。
   各檔依 index.html 裡的順序執行，共用最上層的變數（$、WORLD、gproj…），所以順序不能換；改了檔案要把 index.html 的 ?v= 加一。 */
"use strict";
/* ---------- rail highlight ---------- */
const links=[...document.querySelectorAll('#rail a')];
const secs=[...document.querySelectorAll('section.unit')];
function setActive(){const mid=window.innerHeight*0.4;let cur=null;secs.forEach(x=>{const r=x.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)cur=x;});
  links.forEach(a=>a.classList.toggle('on',!!cur&&a.getAttribute('href')==='#'+cur.id));}
window.addEventListener('scroll',()=>requestAnimationFrame(setActive),{passive:true});
window.addEventListener('resize',setActive);setActive();

/* theme change → recolor JS-set colors */
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{tsvg.selectAll('.trk').attr('stroke',function(){return catColor(+this.getAttribute('data-c'));});if(tySel)tyCard.innerHTML=tyCardHtml(tySel);else tyCard.innerHTML=tyDefaultHtml();});
window.GeoHub={STORMS,TWD_F,ISL_F,segsOf,catColor,CAT,RES_POS,selectTy:d=>selectTy(d),resSel:()=>window.GeoRes?GeoRes.sel():null};
