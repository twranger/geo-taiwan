/* 第四單元「航海圖誌」外殼（方案乙，2026-12-03）
   1. 頁首畫一張十七世紀東亞港口圖（用 u4-data.js 的 LANDS.ea）
   2. 一次只顯示一章：段落列、目錄、頁內連結都會切到目標所在的章
   3. 每章開頭列出這一章的段落；每章最後有「下一章」
   各章的內容和程式都沒有動，只是決定哪一章要顯示。 */
(function(){
const chaps=[...document.querySelectorAll('main > .chap')];
if(!chaps.length)return;
const NUM=['一','二','三','四','五','六','七'];
const ARROW='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5"/></svg>';
const BACK='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5.5 4.5 10 9 14.5"/></svg>';
const titleOf=c=>{const t=c.querySelector('.chap-t');return t?t.textContent.replace(/^第.章\s*/,'').trim():''};
const numOf=c=>{const m=c.id.match(/^ch(\d)$/);return m?'第'+NUM[m[1]-1]+'章':''};

/* --- 章標題：章號和題目分開上色（同一個 h2，同一行，不是上方小標籤） --- */
chaps.forEach(c=>{
  const t=c.querySelector('.chap-t');if(!t)return;
  const n=numOf(c);
  if(n){t.innerHTML=`<span class="vx-cn">${n}</span><span class="vx-ct">${titleOf(c)}</span>`;}
  /* 這一章的段落 */
  const secs=[...c.querySelectorAll('section.unit')].filter(s=>s.id&&s.querySelector('h2'));
  if(secs.length>1){
    const head=c.querySelector('.chap-head .wrap');
    const ol=document.createElement('ol');ol.className='vx-in';
    ol.setAttribute('aria-label','這一章的段落');
    ol.innerHTML=secs.map(s=>{const h=s.querySelector('h2').cloneNode(true);h.querySelectorAll('.page-ref').forEach(x=>x.remove());
      return `<li><a href="#${s.id}">${h.textContent.trim()}</a></li>`}).join('');
    head.appendChild(ol);
  }
});

/* --- 每章最後：上一章／下一章 --- */
chaps.forEach((c,i)=>{
  const prev=chaps[i-1],next=chaps[i+1];
  const nav=document.createElement('nav');nav.className='vx-next';nav.setAttribute('aria-label','換一章');
  let h='<div class="wrap">';
  if(next)h+=`<a class="vx-go" href="#${next.id}"><span class="vx-go-t"><span class="vx-go-k">讀下一章</span><span class="vx-go-n">${next.id==='end'?'複習一下：單元小測驗':numOf(next)+'　'+titleOf(next)}</span></span>${ARROW}</a>`;
  else h+=`<a class="vx-go" href="#top">回到七章目錄${ARROW}</a>`;
  if(prev)h+=`<a class="vx-back" href="#${prev.id}">${BACK}回到${prev.id==='end'?'小測驗':numOf(prev)}</a>`;
  h+='</div>';nav.innerHTML=h;c.appendChild(nav);
});

/* --- 一次一章 --- */
const links=()=>[...document.querySelectorAll('#rail a, .vx-toc a')];
const chapOf=el=>el&&(el.classList&&el.classList.contains('chap')?el:el.closest&&el.closest('main > .chap'));
let cur=null;
function show(c){
  if(cur===c)return;cur=c;
  const idx=chaps.indexOf(c);
  chaps.forEach(x=>x.classList.toggle('vx-cur',x===c));
  links().forEach(a=>{const on=a.getAttribute('href')==='#'+c.id;
    if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
    const k=chaps.findIndex(x=>'#'+x.id===a.getAttribute('href'));a.classList.toggle('vx-past',k>-1&&k<idx);});
  const on=document.querySelector('#rail a[aria-current]');
  if(on){const r=on.parentElement;const x=on.offsetLeft-(r.clientWidth-on.offsetWidth)/2;r.scrollTo({left:Math.max(0,x)});}
  dispatchEvent(new Event('resize'));
}
function go(id,push,smooth){
  if(id==='top'){show(chaps[0]);if(push)history.pushState(null,'',location.pathname+location.search);scrollTo({top:0,behavior:smooth?'smooth':'auto'});return true;}
  const el=document.getElementById(id);const c=chapOf(el);if(!c)return false;
  const changed=cur!==c;show(c);
  if(push)history.pushState(null,'','#'+id);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  (el===c?c:el).scrollIntoView({behavior:(smooth&&!changed&&!reduce)?'smooth':'auto',block:'start'});
  if(changed){const h=c.querySelector('.chap-t');if(h&&el===c){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}
  return true;
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  const id=decodeURIComponent(a.getAttribute('href').slice(1));if(!id)return;
  if(go(id,true,true))e.preventDefault();
});
addEventListener('popstate',()=>{const id=decodeURIComponent(location.hash.slice(1));if(!go(id||'top',false,false))show(chaps[0]);});
document.body.classList.add('vx-paged');
const start=decodeURIComponent(location.hash.slice(1));
const sEl=start&&document.getElementById(start);
if(sEl&&chapOf(sEl)){show(chapOf(sEl));requestAnimationFrame(()=>sEl.scrollIntoView({block:'start'}));}
else show(chaps[0]);

/* --- 頁首的港口圖 --- */
function drawChart(){
  const svg=document.getElementById('vxMap');
  if(!svg||typeof d3==='undefined'||typeof LANDS==='undefined'||!LANDS.ea)return;
  const W=480,H=540,s=d3.select(svg);
  const proj=d3.geoMercator().fitExtent([[0,0],[W,H]],{type:'MultiPoint',coordinates:[[101,-7.5],[134,36.5]]});
  const path=d3.geoPath(proj);
  const grat=d3.geoGraticule().extent([[90,-20],[145,45]]).step([10,10]);
  s.append('path').attr('class','vx-grat').attr('d',path(grat()));
  const isTW=f=>{const b=d3.geoBounds(f);return b[0][0]>118&&b[1][0]<123&&b[0][1]>21&&b[1][1]<26;};
  s.append('g').selectAll('path').data(LANDS.ea).join('path').attr('class',f=>isTW(f)?'vx-land vx-tw':'vx-land').attr('d',path);
  const P={tw:[120.17,23.0],kl:[121.74,25.15],am:[118.08,24.48],mc:[113.54,22.19],mn:[120.98,14.6],ng:[129.87,32.75],bt:[106.8,-6.2],ml:[102.25,2.19]};
  const routes=[['bt','tw'],['tw','ng'],['am','tw'],['mn','kl'],['mc','ng'],['ml','mc']];
  const pt=k=>proj(P[k]);
  s.append('g').selectAll('path').data(routes).join('path').attr('class','vx-route').attr('d',([a,b])=>{
    const p=pt(a),q=pt(b),mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1];
    return `M${p}Q${mx+dy*.18},${my-dx*.18} ${q}`;});
  const LB=[['tw','大員','r'],['kl','雞籠','r'],['am','廈門','l'],['mc','澳門','l'],['mn','馬尼拉','r'],['ng','長崎','l'],['bt','巴達維亞','r'],['ml','麻六甲','r']];
  const g=s.append('g').selectAll('g').data(LB).join('g').attr('transform',d=>`translate(${pt(d[0])})`);
  g.append('circle').attr('r',d=>d[0]==='tw'?5:3.5).attr('class',d=>d[0]==='tw'?'vx-port here':'vx-port');
  g.append('text').attr('class',d=>d[0]==='tw'?'vx-pl here':'vx-pl').attr('x',d=>d[0]==='tw'?20:d[2]==='r'?9:-9).attr('y',d=>d[0]==='tw'?6:0).attr('dy','.35em')
    .attr('text-anchor',d=>d[2]==='r'?'start':'end').text(d=>d[1]);
  s.append('text').attr('class','vx-sea').attr('x',pt('mn')[0]-120).attr('y',pt('mn')[1]-40).text('南海');
  s.append('text').attr('class','vx-sea').attr('x',W-70).attr('y',H*0.42).text('太平洋');
}
drawChart();
})();
