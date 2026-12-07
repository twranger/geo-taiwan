/* 十萬張鹿皮去哪裡了？（第四單元 #deerskin）
   兩種模式分開：
   - 史料紀錄（不能改）：RECORD 裡的數字。每一筆都要對過原文才放進來；沒對過的就不放，畫面顯示「還在核對」。
   - 試試看（模型、示意）：一張鹿皮的錢怎麼分。所有數字都是示意，不是史料。
   貿易鏈四種人的說明依吳聰敏〈贌社〉講義（臺大經濟系，2023）：https://homepage.ntu.edu.tw/~ntut019/te400/bm-T4A-Pacht.pdf
   放著不動時沒有程式在跑：只有按鈕和滑桿事件。 */
(function(){
'use strict';
const root=document.getElementById('dsApp');
if(!root)return;

/* ---------- 史料紀錄 ----------
   荷蘭人從臺灣運到日本的鹿皮（張）。
   出處：吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉，《經濟論文叢刊》44(3)，頁 379–412，附錄表（頁 407）「鹿皮出口 張」欄；
   該欄原始資料為永積洋子（1999）表 4 頁 51，1651 年取自中村孝志（1997a）頁 109。
   2026-12-03 用兩個版本（2016 期刊版、2012.10 工作論文版）核對，24 年數字完全一致。
   只放核對過的數字；缺的年份不要補。 */
const RECORD=[[1636,71700],[1637,151980],[1638,143765],[1639,15180],[1640,88901],[1641,20760],[1642,62972],[1643,38384],[1644,51221],[1645,35420],[1646,55409],[1647,54745],[1648,64867],[1649,83474],[1650,84923],[1651,99291],[1652,56700],[1653,32120],[1654,113384],[1655,73022],[1656,59762],[1657,105791],[1658,134280],[1659,69890]].map(([y,n])=>({y,n}));
const RECORD_SRC={
  text:'吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉，《經濟論文叢刊》44 卷 3 期，第 407 頁附錄表；數字原本由永積洋子（1999）和中村孝志（1997）整理。',
  url:'https://homepage.ntu.edu.tw/~ntut019/ltes/Dutch-trade-TER.pdf',
  link:'論文 PDF'
};
const PACHT='https://homepage.ntu.edu.tw/~ntut019/te400/bm-T4A-Pacht.pdf';

/* ---------- 貿易鏈上的四種人 ---------- */
const ROLES=[
  {id:'hunter',name:'原住民獵人',
   give:['到平原上打鹿、剝皮、曬乾','鹿皮、鹿肉、鹿角'],
   get:['社商帶進村社的布、鐵鍋、鹽'],
   note:'鹿是村社自己的食物和生活。打得越多，以後的鹿就越少。'},
  {id:'pacht',name:'漢人社商（贌社）',
   give:['參加荷蘭人辦的標售，出價買下一個村社一年的交易權，這筆錢叫「贌金」，交給荷蘭東印度公司','把布、鐵鍋、鹽運進村社'],
   get:['這一年只有他能在這個村社收購鹿皮、鹿肉、鹿角','鹿肉和鹿角可以運到福建賣'],
   note:'鹿皮一定要照公司事先公布的價錢，賣給大員的公司。1648 年，村社抱怨社商的東西太貴，公司開始規定交換的價錢。'},
  {id:'voc',name:'荷蘭商務員',
   give:['照公布的價錢向社商收購鹿皮','用船把鹿皮運到日本'],
   get:['社商交來的贌金（公司的收入）','鹿皮在日本賣掉的錢'],
   note:'荷蘭東印度公司是一家公司，來臺灣是為了做生意、賺錢。'},
  {id:'japan',name:'日本買家',
   give:['付錢買鹿皮'],
   get:['從臺灣運來的鹿皮'],
   note:'日本人買這麼多鹿皮做什麼用？目前還沒找到可以引用的出處，所以這裡先不寫。'}
];

const css=`
.ds-modes{margin-bottom:16px}
.ds-modes button{min-height:44px}
.ds-badge{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:700;border-radius:6px;padding:2px 10px;border:1.5px solid currentColor}
.ds-badge svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ds-rec{color:#1f5e8c}
.ds-mod{color:#8a4b00}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .ds-rec{color:#8cc8f0}:root:not([data-theme="light"]) .ds-mod{color:#f2b96a}}
:root[data-theme="dark"] .ds-rec{color:#8cc8f0}
:root[data-theme="dark"] .ds-mod{color:#f2b96a}
.ds-pane{padding:20px 22px}
.ds-pane h3{font-size:22px;margin-top:10px}
.ds-pane p{margin-top:8px;max-width:40em}
.ds-bars{list-style:none;margin:14px 0 0;padding:0}
@media (min-width:600px){.ds-bars{columns:2;column-gap:24px}}
.ds-bars li{display:grid;grid-template-columns:2.6em minmax(0,1fr) 4.6em;gap:6px;align-items:center;font-size:14px;line-height:1.5;break-inside:avoid}
.ds-yr{color:var(--muted)}
.ds-tr{height:12px}
.ds-b{display:block;height:100%;background:#0072B2;border-radius:0 3px 3px 0}
.ds-v{text-align:right}
.ds-bars li.hi .ds-yr,.ds-bars li.hi .ds-v{color:var(--ink);font-weight:600}
.ds-bars li.hi .ds-b{background:#D55E00}
.ds-wait{margin-top:14px;border-radius:10px;background:var(--surface-2);padding:14px 16px}
.ds-wait b{display:block;font-size:17px}
.ds-src{font-size:14px;color:var(--muted);margin-top:12px;line-height:1.7;max-width:46em}
.ds-src a{color:inherit;text-underline-offset:3px}
.ds-chain{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@media (max-width:700px){.ds-chain{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ds-chain button{width:100%;min-height:56px;border-radius:10px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;font-size:16px;padding:8px 10px;line-height:1.35;transition:border-color .15s,background-color .15s}
.ds-chain button:hover{border-color:var(--ink)}
.ds-chain button:active{background:var(--surface-2)}
.ds-chain button[aria-pressed="true"]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.ds-chain .step{display:block;font-family:var(--f-num);font-weight:500;font-size:13px;opacity:.85}
.ds-flow{font-size:15px;color:var(--muted);margin-top:8px}
.ds-role{margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:600px){.ds-role{grid-template-columns:1fr}}
.ds-role div{background:var(--surface-2);border-radius:10px;padding:12px 14px}
.ds-role h4{margin:0;font-size:17px}
.ds-role ul{margin:6px 0 0;padding-left:1.2em;font-size:16px;line-height:1.65}
.ds-role .rn{grid-column:1/-1;background:none;padding:0 2px;font-size:16px}
.ds-sl{display:grid;grid-template-columns:minmax(0,1fr) 3.5em;gap:4px 12px;align-items:center;margin-top:14px}
.ds-sl label{grid-column:1/-1;font-weight:700;font-size:16px}
.ds-sl input{width:100%;height:32px;accent-color:#8a4b00}
.ds-sl output{font-family:var(--f-num);font-weight:600;font-size:16px;text-align:right}
.ds-split{margin-top:16px;display:flex;height:56px;border-radius:10px;overflow:hidden;border:1px solid var(--line)}
.ds-split span{display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;min-width:0;white-space:nowrap;overflow:hidden;transition:flex-grow .2s ease-out}
.ds-split .s1{background:#E69F00;color:#1a1408}
.ds-split .s2{background:#56B4E9;color:#0b2230;background-image:repeating-linear-gradient(135deg,transparent 0 6px,rgba(255,255,255,.35) 6px 9px)}
.ds-split .s3{background:#0072B2;color:#fff}
@media (prefers-reduced-motion:reduce){.ds-split span{transition:none}}
.ds-key{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:4px;font-size:16px}
.ds-key i{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:8px;vertical-align:-2px}
.ds-key .num{font-weight:600}
.ds-warn{margin-top:12px;font-size:15px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const IC={
  rec:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  mod:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
};
const fmt=n=>n.toLocaleString('zh-Hant');

let mode='rec',role='hunter',buy=5,goods=2;
const SELL=10,SHIP=1;   /* 示意：日本售價 10 份、運費 1 份 */

function recHTML(){
  let body;
  if(!RECORD.length){
    body=`<div class="ds-wait" role="status"><b>數字還在核對</b>荷蘭商船每年載走多少張鹿皮，要打開研究論文的原文一筆一筆對過才會放上來。對不上的數字不放，缺的年份也不會補。</div>`;
  }else{
    const max=Math.max(...RECORD.map(r=>r.n)),min=Math.min(...RECORD.map(r=>r.n));
    body=`<ul class="ds-bars" aria-label="每年運到日本的鹿皮張數">${RECORD.map(r=>`<li${r.n===max||r.n===min?' class="hi"':''}><span class="ds-yr num">${r.y}</span><span class="ds-tr"><span class="ds-b" style="width:${(r.n/max*100).toFixed(1)}%"></span></span><span class="ds-v num">${fmt(r.n)}</span></li>`).join('')}</ul>
      <p>最多的一年是 <b class="num">${RECORD.find(r=>r.n===max).y}</b> 年，<span class="num">${fmt(max)}</span> 張；最少的是 <b class="num">${RECORD.find(r=>r.n===min).y}</b> 年，只有 <span class="num">${fmt(min)}</span> 張。差這麼多，為什麼？這份紀錄沒有寫原因。你猜猜看，可能發生了什麼事？</p>`;
  }
  return `<div class="panel ds-pane">
    <span class="ds-badge ds-rec">${IC.rec}史料紀錄・不能改</span>
    <h3>荷蘭人每年把多少張鹿皮運到日本？</h3>
    <p>這些數字來自當時做生意留下的紀錄，後來的研究者整理成表。紀錄記下的是做生意的人在意的事：運走多少、賣了多少。獵人家裡還剩多少鹿，紀錄上沒有。</p>
    ${body}
  </div>`;
}

function chainHTML(){
  const r=ROLES.find(x=>x.id===role);
  return `<div class="panel ds-pane">
    <h3>一張鹿皮經過四種人的手</h3>
    <p>點一種人，看看他付出什麼、得到什麼。</p>
    <ol class="ds-chain" aria-label="鹿皮從村社到日本的順序">${ROLES.map((x,i)=>`<li><button type="button" data-role="${x.id}" aria-pressed="${x.id===role}"><span class="step">${i+1}</span>${x.name}</button></li>`).join('')}</ol>
    <p class="ds-flow">鹿皮的路線：村社 → 社商 → 大員的公司 → 船 → 日本</p>
    <div class="ds-role" aria-live="polite">
      <div><h4>付出</h4><ul>${r.give.map(t=>`<li>${t}</li>`).join('')}</ul></div>
      <div><h4>得到</h4><ul>${r.get.map(t=>`<li>${t}</li>`).join('')}</ul></div>
      <p class="rn">${r.note}</p>
    </div>
  </div>`;
}

function modHTML(){
  return `<div class="panel ds-pane">
    <span class="ds-badge ds-mod">${IC.mod}試試看・模型示意</span>
    <h3>一張鹿皮賣到日本，錢怎麼分？</h3>
    <p>假設一張鹿皮在日本可以賣 <span class="num">${SELL}</span> 份錢，運費 <span class="num">${SHIP}</span> 份。拉拉看兩個價錢，看看誰分得多。這些數字都是編出來的示意，不是史料。</p>
    <div class="ds-sl"><label for="dsBuy">公司向社商收購一張鹿皮，付幾份？</label><input type="range" id="dsBuy" min="2" max="8" step="1" value="${buy}"><output for="dsBuy" id="dsBuyV">${buy}</output></div>
    <div class="ds-sl"><label for="dsGoods">社商拿多少份的布和鹽，跟獵人換一張鹿皮？</label><input type="range" id="dsGoods" min="1" max="8" step="1" value="${goods}"><output for="dsGoods" id="dsGoodsV">${goods}</output></div>
    <div id="dsSplit"></div>
  </div>`;
}

function splitHTML(){
  const g=Math.min(goods,buy),p=buy-g,c=SELL-SHIP-buy;
  const seg=[{k:'s1',name:'原住民獵人換到的東西',v:g,c:'#E69F00'},{k:'s2',name:'漢人社商賺的',v:p,c:'#56B4E9'},{k:'s3',name:'荷蘭東印度公司賺的',v:c,c:'#0072B2'}];
  return `<div class="ds-split" aria-hidden="true">${seg.map(s=>`<span class="${s.k}" style="flex-grow:${Math.max(s.v,0)}">${s.v>=1?s.v:''}</span>`).join('')}</div>
    <ul class="ds-key" aria-live="polite">${seg.map(s=>`<li><i style="background:${s.c}"></i>${s.name}：<span class="num">${s.v}</span> 份</li>`).join('')}<li><i style="background:var(--line)"></i>運費：<span class="num">${SHIP}</span> 份</li></ul>
    ${goods>buy?`<p class="ds-warn">社商換給獵人的東西，比公司付給他的還多，他會虧錢，所以模型把它算成和收購價一樣。</p>`:''}
    <p class="ds-warn">想一想：價錢由誰決定？獵人能不能自己把鹿皮賣給別人？（提示：回去看「漢人社商」那一格。）</p>`;
}

function render(){
  root.innerHTML=`<div class="tabs ds-modes" role="tablist" aria-label="看史料，還是玩模型">
      <button role="tab" id="dsTabRec" aria-controls="dsPane" aria-selected="${mode==='rec'}" data-mode="rec">史料紀錄</button>
      <button role="tab" id="dsTabMod" aria-controls="dsPane" aria-selected="${mode==='mod'}" data-mode="mod">試試看</button>
    </div>
    <div id="dsPane" role="tabpanel" aria-labelledby="${mode==='rec'?'dsTabRec':'dsTabMod'}">
      <div class="duo">${mode==='rec'?recHTML()+chainHTML():modHTML()+chainHTML()}</div>
    </div>`;
  if(mode==='mod')root.querySelector('#dsSplit').innerHTML=splitHTML();
}

root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode&&b.dataset.mode!==mode){mode=b.dataset.mode;render();root.querySelector('[data-mode="'+mode+'"]').focus();return;}
  if(b.dataset.role){role=b.dataset.role;render();root.querySelector('[data-role="'+role+'"]').focus();}
});
root.addEventListener('keydown',e=>{
  const t=e.target;if(!t.matches('[role="tab"]'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();mode=mode==='rec'?'mod':'rec';render();root.querySelector('[data-mode="'+mode+'"]').focus();}
});
root.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='dsBuy'){buy=+t.value;root.querySelector('#dsBuyV').value=buy;}
  else if(t.id==='dsGoods'){goods=+t.value;root.querySelector('#dsGoodsV').value=goods;}
  else return;
  root.querySelector('#dsSplit').innerHTML=splitHTML();
});

window.cite&&window.cite('#deerskin',`${RECORD_SRC.text}<a href="${RECORD_SRC.url}" target="_blank" rel="noopener">${RECORD_SRC.link}</a>`);
window.cite&&window.cite('#deerskin',`吳聰敏〈贌社〉（臺灣大學經濟學系講義，2023）<a href="${PACHT}" target="_blank" rel="noopener">PDF</a>。贌社從 1644 年開始。`);
render();
})();
