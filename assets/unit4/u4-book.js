/* 第四單元：一次讀一章（方案甲，2026-12-03）
   - 封面放目錄（從頁面上的章、小單元自動產生，各章改了標題這裡會跟著變）
   - 一次只顯示一章；網址 #ch3、#rulers 這類連結都可以直接開到對的章和小單元
   - 每章最後有「下一章」主要按鈕；章節列顯示這一章讀到哪裡
   沒有 JavaScript 時，七章照舊從上排到下。 */
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const chaps=$$('main > .chap');if(!chaps.length)return;
const NUM=['一','二','三','四','五','六','七','八','九'];
const clean=t=>t.replace(/\s+/g,' ').trim();
const info=chaps.map((c,i)=>{
  const h=$('.chap-t',c),full=h?clean(h.textContent):'';
  const m=full.match(/^第(.)章\s*(.*)$/);
  const secs=$$(':scope > section.unit',c).map(s=>{const h2=$('.unit-head h2, h2',s);if(!h2)return null;
    const t=clean([...h2.childNodes].filter(n=>!(n.nodeType===1&&n.classList.contains('page-ref'))).map(n=>n.textContent).join(''));return {id:s.id,t};}).filter(Boolean);
  return {el:c,id:c.id,i,isQuiz:!m,n:m?m[1]:'',title:m?m[2]:full,lede:clean(($('.chap-lede',c)||{}).textContent||''),secs};
});
const byId=id=>info.find(x=>x.id===id);
document.body.classList.add('u4-book');

/* 小單元編號：章號-第幾個（例：3-2），讓老師口頭說「打開 3-2」 */
info.forEach(c=>{c.secs.forEach((s,k)=>{const sec=document.getElementById(s.id),head=sec&&$('.unit-head',sec);
  const h2=head&&$('h2',head);
  if(h2&&!c.isQuiz){const n=document.createElement('span');n.className='un-no';n.textContent=(c.i+1)+'-'+(k+1);h2.prepend(n,' ');}});});

/* 封面目錄 */
const toc=$('#u4Toc');
if(toc){toc.innerHTML=info.map(c=>`<li><a class="cv-ch" href="#${c.id}">
  <span class="cv-n" aria-hidden="true">${c.isQuiz?'':c.i+1}</span>
  <span class="cv-b"><span class="cv-t">${c.isQuiz?'複習：單元小測驗':c.title}</span>
  <span class="cv-s">${c.isQuiz?'讀完七章，用十題確認自己懂了沒有':c.secs.map(s=>s.t.replace(/：.*/,'')).join('・')}</span></span>
  <span class="cv-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></a></li>`).join('');
  $$('a',toc).forEach((a,k)=>{const c=info[k];a.setAttribute('aria-label',(c.isQuiz?'':'第'+c.n+'章　')+(c.isQuiz?'複習：單元小測驗':c.title));});}

/* 封面：從第一章開始 */
const lede=$('.u4-cover .lede');
if(lede){const d=document.createElement('div');d.className='cv-use';
  d.innerHTML=`<a class="cv-start" href="#${info[0].id}">從第一章開始讀<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
  <p class="cv-tip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>上課投影：每個活動右上角都有「全螢幕」，整個活動會放大到剛好一個畫面。</span></p>
  <p class="cv-tip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/></svg><span>每個活動都有編號，例如 <b class="num">3-2</b> 是第三章的第二個活動。</span></p>`;
  lede.after(d);}

/* 章節列：章號＋短名，目前這一章下面有閱讀進度 */
const rail=$('#rail');
if(rail){rail.innerHTML=`<a class="rl-home" href="#top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>目錄</a>`+
  $$('a',rail).map(a=>a.outerHTML).join('');
  $$('a:not(.rl-home)',rail).forEach(a=>{const c=byId(a.getAttribute('href').slice(1));if(!c)return;
    const short=clean(a.textContent).replace(/^第.章\s*/,'');
    a.innerHTML=c.isQuiz?`<span class="rl-n">測</span><span class="rl-t">小測驗</span>`:`<span class="rl-n">${c.i+1}</span><span class="rl-t">${short}</span>`;
    a.setAttribute('aria-label',c.isQuiz?'單元小測驗':`第${c.n}章 ${c.title}`);});}

/* 章首：這一章有哪些活動；章尾：下一章 */
info.forEach((c,k)=>{
  const head=$('.chap-head .wrap',c.el);
  if(head&&c.secs.length>1&&!c.isQuiz){const ol=document.createElement('ol');ol.className='chap-map';ol.setAttribute('aria-label','這一章的內容');
    ol.innerHTML=c.secs.map((s,j)=>`<li><a href="#${s.id}"><span class="cm-n">${c.i+1}-${j+1}</span>${s.t}</a></li>`).join('');head.appendChild(ol);}
  const nx=info[k+1],nav=document.createElement('nav');nav.className='chap-next';nav.setAttribute('aria-label','換一章');
  nav.innerHTML=`<div class="wrap">${nx?`<a class="cn-main" href="#${nx.id}"><span class="cn-k">${nx.isQuiz?'讀完了，':'下一章　'}</span><span class="cn-t">${nx.isQuiz?'做小測驗':nx.title}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`
    :`<p class="cn-done">第四單元讀完了。</p>`}<a class="cn-toc" href="#top">回到目錄</a></div>`;
  c.el.appendChild(nav);
  const h=$('.chap-t',c.el);if(h){h.tabIndex=-1;
    if(!c.isQuiz){h.innerHTML=`<span class="ct-k">第${c.n}章</span><span class="ct-t">${c.title}</span>`;$('.chap-head .wrap',c.el).dataset.n=c.i+1;}}
});

/* 顯示一章 */
let cur=null;
const railLinks=()=>rail?$$('a:not(.rl-home)',rail):[];
function show(id,{focus=false,target=null}={}){
  const c=byId(id);
  document.body.classList.toggle('u4-at-cover',!c);
  info.forEach(x=>{x.el.hidden=!!c&&x!==c;if(!c)x.el.hidden=true;});
  cur=c||null;
  const ci=c?info.indexOf(c):-1;
  railLinks().forEach(a=>{const on=!!c&&a.getAttribute('href')==='#'+c.id;const k=info.findIndex(x=>'#'+x.id===a.getAttribute('href'));a.classList.toggle('rl-past',k>-1&&k<ci);a.classList.toggle('on',on);on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');
    if(on&&rail.scrollWidth>rail.clientWidth)rail.scrollTo({left:a.offsetLeft-rail.clientWidth/2+a.offsetWidth/2,behavior:'auto'});});
  /* 原本藏起來的地圖、畫布重新量一次大小 */
  dispatchEvent(new Event('resize'));
  const el=target||(c?c.el:null);
  if(el&&el!==c?.el){el.scrollIntoView({block:'start'});}
  else scrollTo(0,0);
  if(focus){const f=target?($('h2',target)||target):(c?$('.chap-t',c.el):$('h1'));if(f){if(!f.hasAttribute('tabindex'))f.tabIndex=-1;f.focus({preventScroll:true});}}
  progress();
}
function route(hash,opt){
  const id=decodeURIComponent((hash||'').replace(/^#/,''));
  if(!id||id==='top'){show(null,opt);return;}
  const el=document.getElementById(id);
  const ch=el&&(el.classList.contains('chap')?el:el.closest('main > .chap'));
  if(!ch){show(null,opt);return;}
  show(ch.id,{...opt,target:el===ch?null:el});
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  const h=a.getAttribute('href');if(h.length<2)return;
  const id=h.slice(1),el=document.getElementById(id);
  if(id!=='top'&&!(el&&(el.classList.contains('chap')||el.closest('main > .chap'))))return;
  e.preventDefault();
  if(location.hash!==h)history.pushState(null,'',h);
  route(h,{focus:true});
});
addEventListener('popstate',()=>route(location.hash));
addEventListener('hashchange',()=>route(location.hash));

/* 閱讀進度：只在捲動時算 */
let raf=0;
function progress(){raf=0;const a=rail&&$('a.on',rail);if(!a||!cur)return;
  const r=cur.el.getBoundingClientRect(),tot=Math.max(1,r.height-innerHeight);
  const p=Math.min(1,Math.max(0,-r.top/tot));a.style.setProperty('--rp',p.toFixed(3));}
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(progress);},{passive:true});

route(location.hash);
})();
