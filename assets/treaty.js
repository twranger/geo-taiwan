/* 1662 打開真正的條約（第四單元 #treaty）
   學生把條約裡提到的東西，分成「交給鄭成功」和「荷蘭人可以帶走」兩邊。
   內容依 1662 年 2 月 1 日條約的英譯（USC US-China Institute，https://china.usc.edu/node/20504）；
   2 月 9 日離開依 Wikipedia〈Siege of Fort Zeelandia〉所引 Andrade, Lost Colony (2011) p.294。
   條約原件照片的授權還沒確認，所以只放連結、不放圖。
   放著不動時沒有程式在跑：只有按鈕事件。 */
(function(){
'use strict';
const root=document.getElementById('trtApp');
if(!root)return;

const SRC_TREATY='https://china.usc.edu/node/20504';
const SRC_DATE='https://en.wikipedia.org/wiki/Siege_of_Fort_Zeelandia';

/* side: z = 交給鄭成功, d = 荷蘭人可以帶走 */
const ITEMS=[
  {id:'fort',side:'z',name:'熱蘭遮城和外面的小堡壘',art:2,why:'第 2 條：城堡、外圍的堡壘，全部交給鄭成功。'},
  {id:'gun',side:'z',name:'城裡的大砲和剩下的武器彈藥',art:2,why:'第 2 條：大砲和剩下的作戰物資，都留給鄭成功。'},
  {id:'goods',side:'z',name:'荷蘭東印度公司的貨物和錢',art:2,why:'第 2 條：公司的貨物、錢和其他財產，都交出來。這是公司的，不是個人的。'},
  {id:'debt',side:'z',name:'欠公司錢的漢人名單',art:7,why:'第 7 條：哪些漢人欠公司錢、欠多少，要把名單交給鄭成功。以後由鄭成功這邊去收。'},
  {id:'food',side:'d',name:'回巴達維亞路上要吃的米、麵包、肉和酒',art:3,why:'第 3 條：搭船回巴達維亞（今天印尼的雅加達）路上需要的糧食和船上用品，可以帶上船。'},
  {id:'own',side:'d',name:'官員自己的私人財物',art:4,why:'第 4 條：私人的東西可以帶走，但要先讓鄭成功派的人檢查過，才能搬上船。'},
  {id:'silver',side:'d',name:'每位議員 200 枚銀幣',art:5,why:'第 5 條：28 位議員每人可以帶 200 枚銀幣（荷蘭的大銀幣），另外 20 位平民一共可以帶 1,000 枚。'},
  {id:'flag',side:'d',name:'士兵的旗子、鼓和裝好子彈的槍',art:6,why:'第 6 條：士兵可以舉著旗、打著鼓、扛著裝好子彈的槍，排隊走出城上船。這是有面子地離開，不是被抓走。'},
  {id:'paper',side:'d',name:'公司的檔案文件',art:8,why:'第 8 條：公司的紀錄和文件，可以全部帶回巴達維亞。'}
];
const SIDES={z:'交給鄭成功',d:'荷蘭人可以帶走'};

const css=`
.trt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:20px;align-items:start}
@media (max-width:900px){.trt{grid-template-columns:minmax(0,1fr)}}
.trt-now{padding:20px 22px}
.trt-prog{font-size:15px;color:var(--muted)}
.trt-prog .num{font-weight:600;color:var(--ink)}
.trt-item{font-family:var(--f-display);font-size:26px;line-height:1.35;margin:10px 0 16px}
.trt-q{font-size:17px;margin:0 0 10px}
.trt-ch{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media (max-width:420px){.trt-ch{grid-template-columns:1fr}}
.trt-ch button{min-height:56px;border-radius:12px;border:2px solid var(--ink);background:var(--surface);color:var(--ink);font-weight:700;font-size:17px;padding:8px 12px;display:flex;align-items:center;justify-content:center;gap:8px;transition:background-color .15s,color .15s}
.trt-ch button:hover:not(:disabled){background:var(--surface-2)}
.trt-ch button:active:not(:disabled){background:var(--ink);color:var(--paper)}
.trt-ch button:disabled{cursor:default;border-color:var(--line);color:var(--muted)}
.trt-ch button.pick{border-color:var(--ink);border-style:dashed;color:var(--ink)}
.trt-ch .you{font-size:13px;font-weight:500}
.trt-ch svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.trt-fb{margin-top:14px;border-radius:10px;background:var(--surface-2);padding:12px 14px;font-size:16px;line-height:1.7;color:var(--ink)}
.trt-fb b{display:block;font-size:17px}
.trt-fb.trt-ok b{color:#1c6b3a}
.trt-fb.trt-no b{color:#a3361b}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .trt-fb.trt-ok b{color:#7cc98f}:root:not([data-theme="light"]) .trt-fb.trt-no b{color:#ff9a80}}
:root[data-theme="dark"] .trt-fb.trt-ok b{color:#7cc98f}
:root[data-theme="dark"] .trt-fb.trt-no b{color:#ff9a80}
.trt-next{margin-top:14px}
.trt-main{min-height:56px;padding:12px 24px;font-size:17px}
.trt-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:520px){.trt-cols{grid-template-columns:1fr}}
.trt-col{padding:14px 16px;min-height:180px}
.trt-col h3{font-size:20px;display:flex;align-items:center;gap:8px}
.trt-col h3 svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.trt-col ul{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.trt-col li{font-size:16px;line-height:1.5;padding:6px 10px;border-radius:6px;background:var(--surface-2)}
.trt-col li .art{font-family:var(--f-num);font-size:13px;color:var(--muted);margin-left:6px;white-space:nowrap}
.trt-col li.fix{outline:2px dashed var(--muted);outline-offset:-2px}
.trt-col .empty{font-size:15px;color:var(--muted);margin-top:10px}
.trt-end{margin-top:20px;padding:20px 22px}
.trt-end h3{font-size:22px}
.trt-end p{margin-top:8px;max-width:40em}
.trt-tl{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@media (max-width:700px){.trt-tl{grid-template-columns:minmax(0,1fr)}}
.trt-tl li{background:var(--surface-2);border-radius:10px;padding:10px 12px;font-size:16px;line-height:1.55}
.trt-tl li .num{display:block;font-weight:600;font-size:15px}
.trt-src{font-size:14px;color:var(--muted);margin-top:14px;line-height:1.7;max-width:46em}
.trt-src a{color:inherit;text-underline-offset:3px}
.trt-end .bigbtn{margin-top:14px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* SVG icons (1.8px line, round caps, like the site nav) */
const IC={
  z:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10l4-3 4 3 4-3 4 3v10z"/><path d="M10 20v-5h4v5"/></svg>',     /* a fort */
  d:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15h18l-3 5H6z"/><path d="M12 15V4l6 7h-6"/></svg>'                    /* a ship */
};

let order=[],idx=0,placed={},score=0,answered=false;

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

function start(){order=shuffle(ITEMS.slice());idx=0;placed={};score=0;answered=false;render();}

function colHTML(side){
  const list=order.filter(it=>placed[it.id]&&it.side===side);
  return `<div class="panel trt-col"><h3>${IC[side]}${SIDES[side]}</h3>`+
    (list.length?`<ul>${list.map(it=>`<li${placed[it.id].ok?'':' class="fix"'}>${it.name}<span class="art">第 ${it.art} 條</span></li>`).join('')}</ul>`:'<p class="empty">還沒有東西放進來。</p>')+
    `</div>`;
}

function render(){
  const done=idx>=order.length;
  const it=order[idx];
  let now;
  if(done){
    now=`<div class="panel trt-now"><p class="trt-prog">全部分好了：<span class="num">${score}</span> 題第一次就放對，共 <span class="num">${order.length}</span> 題。</p>
      <p class="trt-item">荷蘭人交出的，是城堡和公司的東西；帶走的，是自己的東西和回家的糧食。</p>
      <p>虛線框起來的，是你第一次放錯、這裡已經放回正確那一邊的。</p></div>`;
  }else{
    const p=placed[it.id];
    now=`<div class="panel trt-now">
      <p class="trt-prog">第 <span class="num">${idx+1}</span> 張，共 <span class="num">${order.length}</span> 張</p>
      <p class="trt-item" id="trtItem">${it.name}</p>
      <p class="trt-q" id="trtQ">照條約，這個應該放哪一邊？</p>
      <div class="trt-ch" role="group" aria-labelledby="trtQ">
        ${['z','d'].map(k=>`<button type="button" data-s="${k}"${answered?' disabled':''}${answered&&p.pick===k?' class="pick"':''}>${IC[k]}${SIDES[k]}${answered&&p.pick===k?'<span class="you">（你選的）</span>':''}</button>`).join('')}
      </div>
      <div id="trtFb" aria-live="polite">${answered?fbHTML(it,p):''}</div>
      ${answered?`<div class="trt-next"><button type="button" class="bigbtn trt-main" data-act="next">${idx+1<order.length?'看下一張':'看分好的結果'}</button></div>`:''}
    </div>`;
  }
  root.innerHTML=`<div class="trt">${now}<div class="trt-cols">${colHTML('z')}${colHTML('d')}</div></div>`+(done?endHTML():'');
}

function fbHTML(it,p){
  return `<div class="trt-fb ${p.ok?'trt-ok':'trt-no'}"><b>${p.ok?'放對了':'不對，應該是「'+SIDES[it.side]+'」'}</b>${it.why}</div>`;
}

function endHTML(){
  return `<div class="panel trt-end">
    <h3>這是一份談出來的條約</h3>
    <p>熱蘭遮城被鄭成功的軍隊圍了大約九個月。最後城裡的荷蘭長官揮起白旗，雙方坐下來談條件。條約一共 18 條，寫清楚哪些交出去、哪些可以帶走，連士兵怎麼走出城都寫了。</p>
    <ol class="trt-tl" aria-label="事情發生的順序">
      <li><span class="num">1661 年春天</span>鄭成功的船隊開進台江內海，登陸後包圍熱蘭遮城。</li>
      <li><span class="num">1662 年 2 月 1 日</span>雙方簽下條約，荷蘭人交出城堡。</li>
      <li><span class="num">1662 年 2 月 9 日</span>剩下的荷蘭東印度公司人員搭船離開臺灣。</li>
    </ol>
    <p>想一想：這份條約是鄭成功和荷蘭人兩邊談的，住在這裡的原住民族村社沒有參加。換了新的統治者，村社的生活可能會有什麼改變？</p>
    <p class="trt-src">出處：條約內容依英譯〈Treaty between Koxinga and the Dutch Government 1662〉（<a href="${SRC_TREATY}" target="_blank" rel="noopener">USC US-China Institute</a>），這裡用白話改寫，不是逐字翻譯。圍城的經過和 2 月 9 日離開，依 <a href="${SRC_DATE}" target="_blank" rel="noopener">Wikipedia〈Siege of Fort Zeelandia〉</a>所引 Tonio Andrade《Lost Colony》（2011）第 294 頁。條約的荷蘭文原件收藏在荷蘭海牙的國家檔案館，國立臺灣博物館有翻攝照片；照片的使用授權還沒確認，所以這裡沒有放圖。</p>
    <button type="button" class="bigbtn alt" data-act="again">重新分一次</button>
  </div>`;
}

root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.act==='again'){start();focusItem();return;}
  if(b.dataset.act==='next'){idx++;answered=false;render();focusItem();return;}
  const s=b.dataset.s;if(!s||answered)return;
  const it=order[idx],ok=s===it.side;
  if(ok)score++;
  placed[it.id]={ok,pick:s};answered=true;render();
  const nx=root.querySelector('[data-act="next"]');if(nx)nx.focus();
});
function focusItem(){const h=root.querySelector('.trt-ch button')||root.querySelector('.trt-end .bigbtn');if(h)h.focus({preventScroll:true});}

start();
})();
