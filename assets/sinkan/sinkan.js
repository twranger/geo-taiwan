/* sinkan.html — 用羅馬字寫自己的話：新港文書。
   契約框框的位置是照 contract-1756.webp（1000×1057）量的，單位是像素。
   每段說明的 src：'th' = 國史館臺灣文獻館的說明；'me' = 本站從圖上讀出；'as' = 中研院民族所。 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const W=1000,H=1057;
const SRC={th:'國史館臺灣文獻館的說明',me:'本站從圖上讀出',as:'中研院民族所〈新港文書〉',zl:'《諸羅縣志》卷八'};
const SPOTS=[
 {id:'body',n:'漢字的本文',r:[762,52,236,918],
  p:['這一半用漢字直著寫，從右邊讀起。',
     '它說的是：灣裡社的大馬役，因為缺錢，把祖先留下來的田，賣給漢人胡六，價錢是 70 元。'],
  s:'th',
  x:['倒數第三行裡有「日後子孫不敢言找言贖」幾個字，意思是：以後子孫不能再來多要錢，也不能把田買回去。'],xs:'me'},
 {id:'date',n:'日期',r:[568,38,54,494],
  p:['「乾隆貳拾壹年拾壹月」，就是乾隆 21 年 11 月（農曆）。乾隆 21 年大約是西元 1756 年。'],s:'th',
  q:'數字為什麼寫成「貳拾壹」，不寫「二十一」？'},
 {id:'paid',n:'收到錢了',r:[686,66,44,630],
  p:['「即日收過契內銀柒拾員完足」：當天已經收到契約上寫的 70 元，全部收齊了。'],s:'me'},
 {id:'seller',n:'賣地的人',r:[570,758,46,236],
  p:['「賣盡根番大馬役」。大馬役是灣裡社的人，就是賣田的人。'],s:'th',
  x:['「賣盡根」是連根整個賣掉，不是租出去、也不是拿去借錢。'],xs:'me',
  q:'名字下面有一個記號。你覺得那是什麼？他自己會寫字嗎？'},
 {id:'mid',n:'中人',t:'中人和紅色印章',r:[616,798,76,226],
  p:['「為中人」：中人是介紹買賣、在旁邊作證的人。','這份契約的羅馬字裡，「中人」是照閩南語的發音拼成 tiong lang。'],s:'th',
  x:['旁邊的紅色印章上，看得到「灣裡社土目」幾個字。土目是村社的頭目。'],xs:'me',
  q:'賣自己家的田，為什麼要村社頭目蓋章？'},
 {id:'wit',n:'知見人',r:[698,748,50,268],
  p:['「知見」是知道這件事、在場看見的人。這裡寫的是「親母」，也就是大馬役的母親。'],s:'me',
  q:'田是祖先留下來的。賣的時候，為什麼要家人在場？'},
 {id:'scribe',n:'代書人',r:[490,812,74,166],
  p:['「代書人」是幫忙寫契約的人，他也蓋了印章。'],s:'me',
  q:'寫字的人會不會影響契約怎麼寫？如果賣地的人看不懂，他要怎麼知道寫得對不對？'},
 {id:'roman',n:'羅馬字的部分',r:[40,42,448,930],
  p:['左邊這一半是羅馬字。漢字在右、羅馬字在左，是雙語新港文書常見的樣子。'],s:'th',
  x:['《諸羅縣志》說紅毛字「橫書為行，自左而右」，是一行一行從左往右寫的。把頭往右歪，就看得出這些字是一行一行橫著寫的。'],xs:'zl',
  q:'中研院的研究說，雙語文書的兩邊不一定逐字翻譯。這兩半寫的會一樣嗎？'}
];
const pct=(v,t)=>(v/t*100).toFixed(2)+'%';
function card(sp){
  const tag=k=>`<span class="tag-src${k==='me'?' me':''}">${SRC[k]}</span>`;
  let h=`<h3>${sp.t||sp.n}</h3><div class="txt">${sp.p.map(t=>`<p>${t}</p>`).join('')}<p class="from">${tag(sp.s)}</p>`;
  if(sp.x)h+=sp.x.map(t=>`<p>${t}</p>`).join('')+`<p class="from">${tag(sp.xs)}</p>`;
  h+='</div>';
  if(sp.q)h+=`<p class="spot-q"><b>想一想：</b>${sp.q}</p>`;
  return h;
}
function initDoc(){
  const box=$('spots'),list=$('spotList'),out=$('spotCard');
  if(!box||!list||!out)return;
  box.innerHTML=SPOTS.map(sp=>{const[x,y,w,h]=sp.r;
    return `<button type="button" class="spot" data-s="${sp.id}" aria-pressed="false" style="left:${pct(x,W)};top:${pct(y,H)};width:${pct(w,W)};height:${pct(h,H)}"><span>${sp.n}</span></button>`;}).join('');
  list.innerHTML=SPOTS.map(sp=>`<button type="button" data-s="${sp.id}" aria-pressed="false">${sp.n}</button>`).join('');
  const body=document.createElement('div');body.className='spot-body';out.insertBefore(body,list);
  const intro=out.querySelector('.state');
  function show(id){
    const sp=SPOTS.find(s=>s.id===id);if(!sp)return;
    if(intro)intro.hidden=true;
    body.innerHTML=card(sp);
    document.querySelectorAll('#spots .spot,#spotList button').forEach(b=>{
      const on=b.dataset.s===id;if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on));});
  }
  box.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b)show(b.dataset.s);});
  list.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b)show(b.dataset.s);});
}

/* 解碼題 */
function initQuiz(){
  document.querySelectorAll('#quiz .q').forEach(q=>{
    const fb=q.querySelector('.fb');
    q.querySelector('.opts').addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      q.querySelectorAll('.opts button').forEach(x=>{x.classList.remove('right','wrong');x.removeAttribute('aria-pressed');});
      const ok=b.dataset.ok==='1';
      b.classList.add(ok?'right':'wrong');b.setAttribute('aria-pressed','true');
      fb.className='fb '+(ok?'ok':'no');
      fb.innerHTML=ok
        ?(q.dataset.q==='1'?'<b>對了。</b>英文每出現一次 begat，右欄就出現一次 ni-pou-alak。':'<b>對了。</b>alak 對到 son。第一題的 ni-pou-<b>alak</b> 裡面也有 alak，「生了孩子」，是不是說得通？')
        :'<b>再找找看。</b>數一數：這個詞出現的次數，和英文裡那個詞一樣多嗎？';
    });
  });
}

/* 誰看得懂 */
const WHO=[['dm','大馬役','賣田的灣裡社人'],['hl','胡六','買田的漢人'],['gf','清朝的官員','發生糾紛時判案的人'],['ds','代書人','幫忙寫契約的人']];
const ANS=[['y','看得懂'],['n','看不懂'],['u','不確定']];
function initWho(){
  const g=$('whoGrid'),go=$('whoGo'),out=$('whoOut');if(!g||!go||!out)return;
  g.insertAdjacentHTML('beforeend',WHO.map(([id,n,d])=>`<div class="who-r"><p class="who-n"><b>${n}</b><span>${d}</span></p>`+
    ['漢字','羅馬字'].map((half,i)=>`<fieldset class="seg"><legend><span class="vh">${n}看得懂</span>${half}那一半<span class="vh">嗎？</span></legend>`+
      ANS.map(([v,t])=>`<label><input type="radio" name="${id}${i}" value="${v}"><span>${t}</span></label>`).join('')+'</fieldset>').join('')+'</div>').join(''));
  go.addEventListener('click',()=>{out.hidden=false;go.disabled=true;go.textContent='史料說的在下面';out.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});});
}

initDoc();initQuiz();initWho();
/* 發音：用裝置內建的語音，依語言挑聲音；沒有那種語言的聲音就說清楚，不用別的語言硬唸 */
function initSay(){
  const ss=window.speechSynthesis;
  document.querySelectorAll('.say').forEach(b=>{
    b.addEventListener('click',()=>{
      const box=b.parentNode;let msg=box.querySelector('.say-msg');
      const tell=t=>{if(!msg){msg=document.createElement('p');msg.className='say-msg';msg.setAttribute('aria-live','polite');box.after(msg);}msg.textContent=t;};
      if(!ss){tell('這個瀏覽器不能發音，換 Chrome、Edge 或 Safari 試試看。');return;}
      const lang=b.dataset.lang,pre=lang.slice(0,2);
      const v=ss.getVoices().find(x=>x.lang.replace('_','-')===lang)||ss.getVoices().find(x=>x.lang.toLowerCase().startsWith(pre));
      if(!v){tell(pre==='nl'?'這台裝置沒有荷蘭文的語音，所以不能唸。可以換一台平板或手機試試看。':'這台裝置沒有英文語音，所以不能唸。');return;}
      ss.cancel();
      const u=new SpeechSynthesisUtterance(b.dataset.say);u.lang=lang;u.voice=v;u.rate=.8;
      document.querySelectorAll('.say').forEach(x=>x.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed','true');u.onend=u.onerror=()=>b.setAttribute('aria-pressed','false');
      if(msg)msg.textContent='';
      ss.speak(u);
    });
  });
  if(ss&&ss.getVoices().length===0&&'onvoiceschanged' in ss)ss.onvoiceschanged=()=>{};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initSay);else initSay();
})();
