/* 第四單元：史料偵探。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){
/* =========================================================
   史料偵探
   ========================================================= */
(()=>{
const T={1:'當時的人留下的紀錄',2:'後來的人研究整理',3:'沒寫出處的說法'};
const CASES={
 formosa:{claim:'「16 世紀，葡萄牙水手經過臺灣，看到高山綠樹，大喊 Ilha Formosa（美麗之島），臺灣就被叫做福爾摩沙。」',
  cards:[
   {t:3,who:'網路文章、旅遊介紹',when:'年代不明',txt:'葡萄牙水手驚呼「Ilha Formosa！」，從此臺灣有了福爾摩沙這個名字。',why:'沒有寫出這件事是誰記錄的、記在哪裡。很多文章互相抄，說的人多，不代表有證據。'},
   {t:1,who:'葡萄牙製圖師 Lopo Homem 畫的地圖',when:'1554 年',txt:'在北回歸線以北畫了一座小島，旁邊寫著「I. Fremosa」。',why:'這是當時留下的資料，可是只有一個名字，沒有說是誰取的。學者也懷疑地圖上那座島是不是臺灣。'},
   {t:1,who:'西班牙人 Francisco Gali 的航海紀錄',when:'1580 年代',txt:'用「As Ilhas Fermosas」來指臺灣本島。',why:'這是當時的人寫的，而且清楚指的是臺灣。研究者認為，到了 1580 年代，西班牙人才比較明確地用福爾摩沙稱呼臺灣。'},
   {t:2,who:'中研院臺灣史研究所 翁佳音研究員',when:'2006 年',txt:'找遍各種語言出版的文獻，到現在還找不到葡萄牙船長或水手航經臺灣時，驚呼本島為 Ilha Formosa 的直接紀錄。葡萄牙人的可靠文件，大多把臺灣叫做 Lequeo pequeno（小琉球）。',why:'這是後來的研究，但研究者讀過很多當時的史料，還說清楚他查了哪些、沒查到什麼。'}],
  q:'那麼，「葡萄牙水手驚呼取名」這句話是……',opts:['已經被證實了','證據不夠，只是流傳很廣的說法','已經被證明是假的'],a:1,
  fb:'沒有任何一份當時的紀錄寫到水手驚呼這件事，所以不能說「已經證實」；可是也沒有證據證明它一定沒發生，所以也不能說「是假的」。最準確的說法是：<b>這是流傳很廣、但找不到證據的說法</b>。福爾摩沙這個名字確實出現在 16 世紀的葡萄牙和西班牙地圖、紀錄上。',
  src:'<a href="https://archives.ith.sinica.edu.tw/collections_con.php?no=25" target="_blank" rel="noopener">中研院臺史所檔案館〈福爾摩沙〉（翁佳音，2006）</a>'},
 kuo:{claim:'1652 年，住在大員附近油村（今臺南永康）的郭懷一，帶領數千名漢人農民起來反抗荷蘭人。他們為什麼要這樣做？',
  cards:[
   {t:1,who:'荷蘭東印度公司的稅務紀錄',when:'1640 年起',txt:'公司開始向漢人收「人頭稅」，派士兵檢查。漢人抱怨士兵故意沒收稅單、拿走家當，還在半夜闖進家裡檢查。',why:'這是荷蘭人自己留下的紀錄，連他們都記下了漢人的抱怨，可信度高。'},
   {t:1,who:'一位來臺灣巡查的荷蘭公司官員',when:'1651 年',txt:'「臺灣可以看到漢人很貧窮……向地主借錢，每個月要付 10–12% 的利息。」',why:'這是當時親眼看到的人寫的報告。寫的人是荷蘭官員，卻承認漢人過得很苦。'},
   {t:1,who:'荷蘭東印度公司的紀錄',when:'1650 年代',txt:'記下郭懷一曾經多次在承包和部落交易的權利（叫做「贌社」）時，出價有不當的地方。',why:'這也是當時的紀錄，但寫的人是郭懷一的敵人。敵人寫的事不一定是假的，但讀的時候要想一想：他為什麼要這樣寫？'},
   {t:2,who:'後來的歷史課本與研究',when:'現代',txt:'郭懷一事件是漢人農民反抗荷蘭人重稅和士兵欺壓的行動，最後被荷蘭軍隊和協助他們的原住民部落打敗。事件後，荷蘭人在赤崁蓋了普羅民遮城（今赤崁樓）。',why:'這是後人整理很多資料寫成的，比較完整。但要記得，它用的資料幾乎都是荷蘭人寫的。'}],
  q:'下面哪一個原因，連荷蘭人自己的紀錄都承認？',opts:['漢人農民生活很苦，稅又重','郭懷一只是想搶荷蘭人的錢','原住民逼漢人起來反抗'],a:0,
  fb:'人頭稅、士兵欺壓、借錢利息很高，都寫在荷蘭人自己的紀錄裡，所以可信度很高。還要想一想：<b>這個事件的資料幾乎都是荷蘭人寫的</b>，起事的漢人農民沒有留下自己的紀錄。少了他們的聲音，我們看到的故事就可能不完整。',
  src:'<a href="https://zh.wikipedia.org/zh-tw/%E9%83%AD%E6%87%B7%E4%B8%80%E4%BA%8B%E4%BB%B6" target="_blank" rel="noopener">維基百科〈郭懷一事件〉（整理自荷蘭東印度公司檔案與學者研究）</a>'}};
let cur='formosa';const st={};
const draw=()=>{const C=CASES[cur];st[cur]=st[cur]||{};const s=st[cur];
 $('#sdClaim').innerHTML=`<span class="sd-tag">要查證的說法</span><p>${C.claim}</p>`;
 $('#sdCards').innerHTML=C.cards.map((c,i)=>{const pick=s[i];const done=pick!=null;return `<article class="sd-card ${done?(pick==c.t?'ok':'bad'):''}" data-i="${i}">
  <header><b>${c.who}</b><span>${c.when}</span></header><p class="sd-txt">${c.txt}</p>
  <div class="sd-pick" role="group" aria-label="這張資料是哪一種？">${[1,2,3].map(t=>`<button type="button" data-t="${t}" class="sd-b${t}${pick==t?' sel':''}" ${done?'disabled':''}>${T[t]}</button>`).join('')}</div>
  ${done?`<p class="sd-why"><b>${pick==c.t?'分對了。':`這張是「${T[c.t]}」。`}</b>${c.why}</p>`:''}</article>`;}).join('');
 const all=C.cards.every((c,i)=>s[i]!=null);
 $('#sdVerdict').innerHTML=all?`<div class="qbox sd-q"><b>判斷</b>${C.q}<div class="tr-q">${C.opts.map((o,j)=>`<button type="button" data-v="${j}" class="${s.v===j?'sel':''}" ${s.v!=null?'disabled':''}>${o}</button>`).join('')}</div>
  ${s.v!=null?`<p>${s.v===C.a?'<b class="ok">答對了！</b>':'<b class="no">再想想。</b>'} ${C.fb}</p><p class="note">資料來源：${C.src}</p><p class="sd-three">查證三問：<b>誰寫的？</b><b>什麼時候寫的？</b><b>他怎麼知道的？</b> 在<a href="explore.html#check">主題探究的「景點現況查證站」</a>也用得到。</p>`:''}</div>`:`<p class="note sd-left">還有 ${C.cards.filter((c,i)=>s[i]==null).length} 張卡沒分類。全部分完，就可以下判斷。</p>`;};
$('#sdCards').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const i=+b.closest('.sd-card').dataset.i;st[cur][i]=+b.dataset.t;draw();});
$('#sdVerdict').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;st[cur].v=+b.dataset.v;draw();});
$('#sdTabs').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;cur=b.dataset.c;$$('#sdTabs [data-c]').forEach(x=>x.setAttribute('aria-selected',x===b));draw();});
draw();
})();

})();
