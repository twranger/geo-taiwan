/* 第四單元地圖：把手繪示意圖（鹿耳門、圍城、台江今昔）換成和其他地圖同一套海圖色票。
   各章程式原本把顏色寫死在 fill/stroke 裡，這裡在畫好之後換色，不動各章的程式。
   要加新顏色：在 MAP 裡加一行「舊色: 新的 CSS 變數」。 */
(function(){
const MAP={
  '#4f9ec2':'var(--m-sea)','#79bad6':'var(--m-sea)','#5aa7c9':'var(--m-sea)',      /* 外海 */
  '#a8d8e8':'var(--m-lagoon)','#bcdbe6':'var(--m-lagoon)','#9ccbdd':'var(--m-sea)', /* 內海 */
  '#cfe3b0':'var(--m-land)','#d9e8c9':'var(--m-shoal)','#9fbf82':'var(--m-coast)', /* 陸地、淺灘 */
  '#b8d88a':'var(--m-field)','#c6e09b':'var(--m-field-2)',
  '#ecdca8':'var(--m-sand)','#cdb877':'var(--m-sand-ink)','#e6d39a':'var(--m-sand)','#c4ad6c':'var(--m-sand-ink)' /* 沙洲 */
};
function recolor(root){
  if(!root)return;
  root.querySelectorAll('[fill],[stroke],stop').forEach(el=>{
    ['fill','stroke','stop-color'].forEach(a=>{const v=(el.getAttribute(a)||'').toLowerCase();if(MAP[v])el.style.setProperty(a,MAP[v]);});
  });
  /* 海面的波浪花紋拿掉：海圖只用平塗 */
  root.querySelectorAll('rect[fill="url(#lmWave)"],rect[fill="url(#sgWave)"]').forEach(r=>r.style.display='none');
}
['#lmSvg','#sgMap','#tjSvg'].forEach(s=>recolor(document.querySelector(s)));
/* 有些圖切換步驟時會重畫，重畫後再換一次色（值沒變就不寫入） */
['#lmSvg','#sgMap'].forEach(s=>{const el=document.querySelector(s);if(!el)return;
  let t=0;new MutationObserver(()=>{cancelAnimationFrame(t);t=requestAnimationFrame(()=>recolor(el));}).observe(el,{childList:true,subtree:true});});
})();
