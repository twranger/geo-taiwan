/* koxinga-faces.html — 好多個鄭成功。資料在 koxinga.json，每一段都附出處。 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CHECK='<svg class="kx-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let D=null;

function srcList(keys){
  return '<div class="srcs">出處：<ol>'+keys.map(k=>{const s=D.src[k];return s?`<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`:'';}).join('')+'</ol></div>';
}
function srcInline(keys){
  return keys.map(k=>{const s=D.src[k];return s?`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`:'';}).join('、');
}
function fail(ids){
  ids.forEach(id=>{const el=$(id);if(el)el.innerHTML='<p class="state err">資料沒有載入成功。請檢查網路，再重新整理這一頁。</p>';});
}

/* 1. 誰在說鄭成功 */
function initViews(){
  const row=$('factRow'),list=$('viewList'),card=$('viewCard');
  row.innerHTML=D.facts.map(f=>`<span class="fact" data-f="${f.id}">${CHECK}${esc(f.t)}<span class="tag" hidden>（有講）</span></span>`).join('');
  list.innerHTML=D.views.map(v=>`<button type="button" data-v="${v.id}" aria-pressed="false"><span class="y">${esc(v.when)}</span><b>${esc(v.who)}</b></button>`).join('');
  const chips=[...row.querySelectorAll('.fact')];
  function show(id){
    const v=D.views.find(x=>x.id===id);if(!v)return;
    list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===id)));
    row.classList.add('picked');
    chips.forEach(c=>{const on=v.facts.includes(c.dataset.f);c.classList.toggle('on',on);c.querySelector('.tag').hidden=!on;});
    card.innerHTML=`<h3>${esc(v.when)}・${esc(v.who)}</h3>
      <p class="call"><span>怎麼叫他：</span>${esc(v.call)}</p>
      <div class="txt">${v.text.map(t=>`<p>${esc(t)}</p>`).join('')}</div>
      <p class="kept"><b>他們拿出來講的：</b>${v.facts.map(f=>esc(D.facts.find(x=>x.id===f).t)).join('；')}</p>
      <p class="think"><b>想一想：</b>${esc(v.q)}上面八件事裡，他們沒有講哪幾件？</p>
      ${srcList(v.src)}`;
  }
  list.addEventListener('click',e=>{
    const b=e.target.closest('button[data-v]');if(!b)return;
    show(b.dataset.v);
    // 手機上卡片在按鈕下面，幫忙捲過去
    if(innerWidth<900)card.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
}

/* 2. 換你寫說明牌 */
function initCurator(){
  const box=$('pickBox'),go=$('pickGo'),out=$('pickOut'),pl=$('plaqueList'),n=$('pickN');
  box.querySelector('.state').remove();
  box.insertAdjacentHTML('beforeend',D.facts.map(f=>`<label><input type="checkbox" value="${f.id}"> ${esc(f.t)}</label>`).join('')+'<p class="pick-msg" id="pickMsg" aria-live="polite"></p>');
  const inputs=[...box.querySelectorAll('input')],msg=$('pickMsg');
  function picked(){return inputs.filter(i=>i.checked).map(i=>i.value);}
  function sync(){
    const p=picked();n.textContent=p.length;
    inputs.forEach(i=>{const dis=!i.checked&&p.length>=3;i.disabled=dis;i.parentElement.classList.toggle('dis',dis);});
    msg.textContent=p.length>=3?'已經選滿三件。想換的話，先取消一件。':'';
    const items=p.map(id=>`<li>${esc(D.facts.find(f=>f.id===id).t)}</li>`);
    while(items.length<3)items.push('<li class="empty">還沒選</li>');
    pl.innerHTML=items.join('');
    go.disabled=p.length!==3;
    out.hidden=true;
  }
  box.addEventListener('change',sync);
  go.addEventListener('click',()=>{
    const p=picked();if(p.length!==3)return;
    const scored=D.views.map(v=>{const hit=v.facts.filter(f=>p.includes(f)).length;return {v,hit,score:hit/(v.facts.length+3-hit)};});
    const best=Math.max(...scored.map(s=>s.score));
    const top=best>0?scored.filter(s=>s.score===best).map(s=>`「${s.v.who}（${s.v.when}）」`):[];
    const left=D.facts.filter(f=>!p.includes(f.id)).map(f=>{
      const who=D.views.filter(v=>v.facts.includes(f.id)).map(v=>v.who);
      return `<li>${esc(f.t)}${who.length?`<br><small>會在意這件事的：${esc([...new Set(who)].join('、'))}</small>`:''}</li>`;
    });
    out.innerHTML=(top.length?`<p class="match">你的說明牌，最像${esc(top.join('、'))}的說法。</p>`:'<p class="match">你的說明牌和上面九種說法都不太一樣。</p>')+
      `<p>你沒有寫進去的五件事：</p><ul>${left.join('')}</ul>`+
      '<p class="think"><b>想一想：</b>誰看了你的說明牌，會覺得自己的故事被漏掉了？你會怎麼回答他？</p>';
    out.hidden=false;
  });
  sync();
}

/* 3. 一個字的差別 */
function initWords(){
  const list=$('wordList'),card=$('wordCard');
  list.innerHTML=D.words.map((w,i)=>`<button type="button" data-i="${i}" aria-pressed="false"><b>${esc(w.w)}</b><span>${esc(w.say)}</span></button>`).join('');
  list.addEventListener('click',e=>{
    const b=e.target.closest('button[data-i]');if(!b)return;
    const w=D.words[+b.dataset.i];
    list.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    card.innerHTML=`<h3>${esc(w.w)}：${esc(w.say)}</h3><p class="txt">${esc(w.text)}</p><p class="think"><b>想一想：</b>${esc(w.q)}</p>${srcList(w.src)}`;
  });
}

/* 4. 一座廟的名字 */
function initShrine(){
  $('shrineList').innerHTML=D.shrine.map(s=>`<li><span class="y">${esc(s.y)}</span><div><span class="n">${esc(s.n)}</span><span class="t">${esc(s.t)}</span><span class="s">出處：${srcInline(s.src)}</span></div></li>`).join('');
}

/* 5. 名字 */
function initNames(){
  $('nameList').innerHTML='<ul class="names">'+D.names.map(x=>`<li><b>${esc(x.n)}</b><span>${esc(x.who)}</span></li>`).join('')+
    `</ul><p class="src-line">出處：${srcInline(['zcg','enkox','bunraku'])}</p>`;
}

fetch('assets/koxinga/koxinga.json?v=1').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{
  D=d;initViews();initCurator();initWords();initShrine();initNames();
}).catch(()=>fail(['factRow','viewCard','pickBox','wordList','shrineList','nameList']));
})();
