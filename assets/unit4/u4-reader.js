/* 第四單元的閱讀外殼（方案丙）：一次只看一章。
   封面＝目錄；點一章就只顯示那一章，章末有「下一章」。網址 #ch3、#rulers 這類連結照常能用：
   連到哪一段，就打開那段所在的章、捲到那裡。各章的程式在這個檔之前就畫好了，這裡只負責顯示哪一章。 */
(()=>{
const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const chaps=$$('main > .chap');if(!chaps.length)return;
const cover=$('#top'),bar=$('#u4bar'),toc=$('#u4Toc'),steps=$('#rail'),now=$('#u4Now'),prog=$('#u4Prog'),prev=$('#u4Prev'),next=$('#u4Next');
/* 每章的短名和大約年代（封面的年代橫條用）。年代取自各章內容，只是讓學生看出先後和長短。 */
const META={
  ch1:{s:'世界來到東亞',y:[1405,1600],t:'1400–1600 年代'},
  ch2:{s:'臺灣被看見',y:[1550,1624],t:'1500 年代後期–1624'},
  ch3:{s:'誰住在臺灣',y:[1624,1683],t:'1624–1683'},
  ch4:{s:'貿易',y:[1624,1683],t:'1624–1683'},
  ch5:{s:'鄭荷之戰',y:[1661,1662],t:'1661–1662'},
  ch6:{s:'不同的說法',y:[1662,2026],t:'1662–今天'},
  ch7:{s:'地名',y:[1624,2026],t:'1624–今天'},
  end:{s:'小測驗'}
};
const Y0=1400,Y1=2026,pct=y=>((y-Y0)/(Y1-Y0)*100).toFixed(2)+'%';
const NUM='一二三四五六七八九';
const titleOf=c=>{const h=c.querySelector('.chap-t');return h?h.textContent.replace(/^第.章\s*/,'').trim():''};
const label=(c,i)=>c.id==='end'?'複習':'第'+NUM[i]+'章';
const unitTitle=sec=>{const h=sec.querySelector('.unit-head h2,h2');if(!h)return '';const k=h.cloneNode(true);k.querySelectorAll('.page-ref').forEach(e=>e.remove());return k.textContent.trim()};
const esc=s=>s.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const ARROW='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M10.5 5 15.5 10l-5 5"/></svg>';

/* 1. 封面目錄 */
let axis='<div class="u4-axis" aria-hidden="true"><span></span><span></span><span></span><span class="u4-axis-bar">';
[1400,1600,1800,2000].forEach(y=>axis+=`<b style="left:${pct(y)}">${y}</b>`);
axis+='</span></div>';
toc.insertAdjacentHTML('beforebegin',axis);
toc.innerHTML=chaps.map((c,i)=>{const m=META[c.id]||{},n=$$('section.unit',c).length,t=c.id==='end'?'單元小測驗':titleOf(c);
  const bar=m.y?`<span class="u4-span"><i style="left:${pct(m.y[0])};width:max(6px,calc(${pct(m.y[1])} - ${pct(m.y[0])}))"></i></span>`:'<span class="u4-span"></span>';
  return `<li><a href="#${c.id}"><span class="u4-n">${label(c,i)}</span><span class="u4-t">${esc(t)}</span><span class="u4-yr">${m.t?m.t+'<span class="u4-dot"> ・ </span>':''}${n} 段</span>${bar}</a></li>`}).join('');

/* 2. 章節列 */
steps.innerHTML=chaps.map((c,i)=>{const m=META[c.id]||{};return `<li><a href="#${c.id}" aria-label="${label(c,i)}：${esc(c.id==='end'?'單元小測驗':titleOf(c))}"><span class="u4-n">${c.id==='end'?'複習':i+1}</span><span class="u4-s">${esc(m.s||'')}</span></a></li>`}).join('');

/* 3. 每章開頭列出這一章有哪幾段；每段標題前換成段號；章末放「下一章」 */
chaps.forEach((c,i)=>{
  const secs=$$('section.unit',c),head=c.querySelector('.chap-head .wrap'),m=META[c.id]||{};
  const h=c.querySelector('.chap-t');
  if(h&&/^第.章/.test(h.textContent)){const t=h.textContent.match(/^(第.章)\s*(.*)$/);h.innerHTML=`<span class="u4-cn">${t[1]}</span>${esc(t[2])}`}
  secs.forEach((s,k)=>{const b=s.querySelector('.unit-head .badge');if(b){b.textContent=k+1;b.classList.add('u4-num');b.setAttribute('aria-hidden','true')}});
  if(head&&secs.length>1){
    const meta=document.createElement('p');meta.className='u4-meta';meta.textContent=(m.t?'大約 '+m.t+(/今天$/.test(m.t)?'':' 年')+' ・ ':'')+`這一章有 ${secs.length} 段`;
    const ol=document.createElement('ol');ol.className='u4-scenes';
    ol.innerHTML=secs.map(s=>`<li><a href="#${s.id}"><span>${esc(unitTitle(s))}</span></a></li>`).join('');
    head.append(meta,ol);head.classList.add('u4-head');
  }
  const nx=chaps[i+1],end=document.createElement('nav');end.className='u4-end';end.setAttribute('aria-label','換章');
  end.innerHTML=`<div class="wrap">${nx?`<a class="u4-go wide" href="#${nx.id}"><span>下一章：${esc(nx.id==='end'?'單元小測驗':titleOf(nx))}</span>${ARROW}</a>`:''}<a class="u4-back" href="#top">回到所有章節</a></div>`;
  c.appendChild(end);
});

/* 4. 依網址顯示封面或某一章 */
let cur=null;
function settle(){requestAnimationFrame(()=>dispatchEvent(new Event('resize')));setTimeout(()=>dispatchEvent(new Event('resize')),300)}
function show(chap,target){
  const changed=cur!==chap;cur=chap;
  cover.hidden=!!chap;bar.hidden=!chap;
  chaps.forEach(c=>{const on=c===chap;if(c.hidden===on)c.hidden=!on});
  document.body.classList.toggle('u4-reading',!!chap);
  if(chap){
    const i=chaps.indexOf(chap);
    $$('a',steps).forEach((a,k)=>{if(k===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
    const p=chaps[i-1],n=chaps[i+1];
    prev.href=p?'#'+p.id:'#top';prev.querySelector('.u4-sr').textContent=p?'上一章':'回到所有章節';prev.title=prev.querySelector('.u4-sr').textContent;
    next.href=n?'#'+n.id:'#top';next.querySelector('.u4-sr').textContent=n?'下一章':'回到所有章節';next.title=next.querySelector('.u4-sr').textContent;
    document.title=(chap.id==='end'?'小測驗':label(chap,i)+' '+titleOf(chap))+'｜大航海時代的臺灣｜海佃地圖';
  }else document.title='大航海時代的臺灣｜海佃地圖';
  if(changed)settle();
  const t=target||chap;
  if(t&&t!==chap)requestAnimationFrame(()=>t.scrollIntoView({block:'start'}));
  else if(changed||!chap)scrollTo(0,0);
  tick();
}
function route(){
  const id=decodeURIComponent(location.hash.slice(1));
  const el=id&&id!=='top'?document.getElementById(id):null;
  const chap=el?(el.matches('main > .chap')?el:el.closest('main > .chap')):null;
  show(chap,el);
}
addEventListener('hashchange',route);
/* 同一章裡再點一次同一個章連結（網址沒變），也回到這一章的開頭 */
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.getAttribute('href')!==location.hash)return;e.preventDefault();route()});

/* 5. 章節列：讀到第幾段、這一章讀了多少（只在捲動時算） */
let lastP=-1,lastS=-1,q=0;
function tick(){q=0;if(!cur)return;
  const secs=$$('section.unit',cur),mid=innerHeight*.35;let s=0;
  secs.forEach((x,k)=>{if(x.getBoundingClientRect().top<=mid)s=k});
  const r=cur.getBoundingClientRect(),p=Math.max(0,Math.min(1,(mid-r.top)/Math.max(1,r.height-innerHeight*.5)));
  const pr=Math.round(p*200)/200;if(pr!==lastP){lastP=pr;prog.style.transform=`scaleX(${pr})`}
  const key=secs.length*100+s+(cur.id.length<<10);
  if(key!==lastS){lastS=key;now.textContent=secs.length>1?`第 ${s+1} 段／共 ${secs.length} 段`:''}
}
addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(tick)},{passive:true});
route();
})();
