/* spanish-north.html — 西班牙人在北臺灣。互動：猜原因、六個名字、古地圖分頁、投降投票。
   內容寫在 HTML 和下面的資料裡，每一段都附出處；這支程式不讀外部資料，所以沒有「載入失敗」的狀態，
   只有古地圖圖片（從維基共享資源載入）載不到時會顯示說明。 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const W='https://zh.wikipedia.org/zh-tw/';
const link=(href,t)=>`<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
const YES='<svg class="es-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const NO='<svg class="es-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function goTo(el){if(innerWidth<900&&!document.querySelector('.pz-on'))el.scrollIntoView({block:'start',behavior:reduce.matches?'auto':'smooth'});}

/* 1. 為什麼要來 */
const REASONS=[
  {id:'trade',ok:true,t:'想做生意：用美洲的白銀買中國的絲綢',
   p:'馬尼拉每年派補給船，把美洲來的白銀運到雞籠，買漢人商人的絲綢和布，再運回馬尼拉賣。西班牙人還讓商人免繳關稅，吸引他們來雞籠。',
   s:link(W+'臺灣西班牙統治時期','維基百科〈臺灣西班牙統治時期〉')+'（經濟）'},
  {id:'dutch',ok:true,t:'荷蘭人在大員，擋到他們的商船',
   q:'沒有比將馬尼拉的銀子送到中國的大門（也就是美麗島）之前更好的方法，可以弄走荷蘭人和其他種種的敵人了。',
   qw:'神父 Bartolomé Martínez（馬蒂涅），1619 年寫給上級的建議',
   p:'荷蘭人 1624 年在大員蓋城，會攔截開往馬尼拉的中國商船。西班牙人決定也在臺灣搶一個據點。',
   s:link(W+'臺灣西班牙統治時期','維基百科〈臺灣西班牙統治時期〉')+'（醞釀征服；引文是維基百科的中文翻譯）'},
  {id:'faith',ok:true,t:'想去中國、日本傳天主教',
   p:'艦隊出發時就帶了 5 位神父。不過很多傳教士把臺灣當成跳板，最想去的其實是中國和日本，所以在臺灣待的時間都不長。',
   s:link(W+'臺灣西班牙統治時期','維基百科〈臺灣西班牙統治時期〉')+'（宗教）'},
  {id:'farm',ok:false,t:'想找土地種田、養活自己',
   p:'史料裡找不到這個目的。西班牙人吃的、用的，大多靠馬尼拉的補給船運來；船沒來，就會餓肚子。神父艾斯奇維曾經建議找中國、日本的農民來種田，可是一直沒被同意。',
   s:link(W+'臺灣西班牙統治時期','維基百科〈臺灣西班牙統治時期〉')+'（人口、經濟）'}
];
window.cite&&REASONS.forEach(r=>window.cite('whyPick',r.s));
function initWhy(){
  const box=$('whyPick'),out=$('whyOut'),go=$('whyGo');
  go.addEventListener('click',()=>{
    const picked=[...box.querySelectorAll('input:checked')].map(i=>i.value);
    out.innerHTML='<ul class="reasons">'+REASONS.map(r=>{
      const you=picked.includes(r.id)?'你有選':'你沒選';
      return `<li class="${r.ok?'yes':'no'}">
        <span class="verdict">${r.ok?YES:NO}${r.ok?'史料有寫':'史料沒有寫'}：${r.t} <span class="you">（${you}）</span></span>
        ${r.q?`<blockquote>「${r.q}」<br><span class="you">—— ${r.qw}</span></blockquote>`:''}
        <p>${r.p}</p></li>`;
    }).join('')+'</ul><p class="think"><b>想一想：</b>三個原因裡，你覺得哪一個最重要？如果只能選一個寫進課本，你會選哪一個？</p>';
    go.textContent='改了選擇，再看一次';
    goTo(out);
  });
}

/* 2. 一座島，六個名字 */
const NAMES={
  tuman:{n:'Tuman',who:'巴賽人取的｜西班牙人來以前就有',
    t:['這是島上的巴賽人自己叫這座島的名字。','西班牙人來的時候，巴賽人就住在島上和附近海邊。他們沒有留下文字，這個名字是後來的人記錄下來的。'],
    q:'為什麼最早的名字，反而最少人知道？'},
  big:{n:'大雞籠嶼',who:'漢人航海的人取的｜16 世紀',
    t:['16 世紀，漢人船員開船經過，叫這座島「大雞籠嶼」。','「雞籠」這個名字怎麼來的有兩種說法：一說是照原住民族名稱的發音寫的，一說是島的樣子像雞籠。'],
    q:'這兩種說法，哪一種比較能找到證據？'},
  ss:{n:'聖薩爾瓦多島',who:'西班牙人取的｜1626 年',
    t:['西班牙人在島上蓋了聖薩爾瓦多城（San Salvador），意思是「救世主」，島也跟著叫這個名字。','他們把雞籠港叫做「至聖三位一體」（Santísima Trinidad）。這些都是天主教的名字。'],
    q:'用宗教的名字為新的地方命名，想表達什麼？'},
  kelang:{n:'Kelang 小島',who:'荷蘭人寫的｜1654 年的地圖',
    t:['荷蘭人的地圖圖名寫「het eilandje Kelang」，意思是「Kelang 小島」。','Kelang 就是閩南話「雞籠」的發音。荷蘭人沒有另外取名字，而是照漢人的叫法拼出來。'],
    q:'西班牙人自己取了新名字，荷蘭人卻照漢人的叫法拼。為什麼會不一樣？'},
  sheliao:{n:'社寮島',who:'1870 年代',
    t:['清朝時，漢人因為島上住著平埔族的村社，把這一帶叫做「社寮」。','1870 年代，為了和外海的「小雞籠嶼」（今天的基隆嶼）分清楚，改叫「社寮島」。日本時代也一直這樣叫。'],
    q:'「社寮」這個名字，是在說島上住著誰？'},
  heping:{n:'和平島',who:'二次大戰以後到今天',
    t:['戰後改名為和平島。改名的原因有好幾種說法：有人說是希望不再有戰爭；也有人說是照基隆市街「忠、孝、仁、愛、信、義、和、平」的命名順序，從市中心往港外排，排到這裡剛好是「和平」。','島上的城堡早就不見了，原址是今天的造船廠。'],
    q:'和平島這個名字，看得出這座島四百年前發生過的事嗎？'}
};
function initNames(){
  const list=$('nameList'),card=$('nameCard');
  list.addEventListener('click',e=>{
    const b=e.target.closest('button[data-n]');if(!b)return;
    const d=NAMES[b.dataset.n];
    list.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    card.innerHTML=`<h3>${d.n}</h3><p class="who">${d.who}</p><div class="txt">${d.t.map(t=>`<p>${t}</p>`).join('')}</div><p class="think"><b>想一想：</b>${d.q}</p>`;
    goTo(card);
  });
}

/* 3. 古地圖分頁（role=tablist，左右鍵切換） */
function initMaps(){
  const tabs=[...$('mapTabs').querySelectorAll('[role=tab]')];
  function sel(t,focus){
    tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;$(x.getAttribute('aria-controls')).hidden=!on;});
    if(focus)t.focus();
  }
  tabs.forEach((t,i)=>{
    t.addEventListener('click',()=>sel(t));
    t.addEventListener('keydown',e=>{
      const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;
      e.preventDefault();sel(tabs[(i+k+tabs.length)%tabs.length],true);
    });
  });
  // 圖片載不到時，留一段說明，不要留白
  document.querySelectorAll('.oldmap img').forEach(img=>{
    const bad=()=>{
      const a=img.closest('figure').querySelector('a.zoom');
      img.closest('.frame').innerHTML=`<p class="img-err">古地圖圖片沒有載入（圖片放在維基共享資源）。請檢查網路，或按下面的「看大圖」直接打開。</p>`;
      if(a)a.textContent='打開維基共享資源看這張地圖';
    };
    if(img.complete&&img.naturalWidth===0&&img.getAttribute('src'))bad();else img.addEventListener('error',bad,{once:true});
  });
}

/* 4. 投降投票 */
function initVote(){
  const box=$('vote'),out=$('voteOut');
  const after=`<p><b>真正發生的事：</b>8 月 25 日晚上，Portillo 找來城裡所有的軍官、士兵和神父一起討論。大部分的人都覺得打不下去了。8 月 26 日，他們開城投降。</p>
    <p>荷蘭人收走了西班牙人的武器和旗子，把他們送到巴達維亞，1643 年再放回馬尼拉。西班牙人在北臺灣 16 年的統治就這樣結束了。</p>
    <p class="think"><b>想一想：</b>研究這段歷史的鮑曉鷗教授猜，Portillo 可能是故意不想打一場死很多人的仗，不過這只是猜測。命令說「絕對不可以投降」，他違反命令，是對還是錯？</p>`;
  const why={give:'你選了投降。你的理由是什麼？救人、守命令、還是打不贏？',fight:'你選了繼續打。城裡沒有水、山上的砲臺也丟了，你打算怎麼撐下去？'};
  box.addEventListener('click',e=>{
    const b=e.target.closest('button[data-v]');if(!b)return;
    box.querySelectorAll('button[data-v]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    out.innerHTML=`<p>${why[b.dataset.v]}</p>`+after;
    out.hidden=false;
  });
}

initWhy();initNames();initMaps();initVote();
})();
