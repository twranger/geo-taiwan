/* 第四單元：鄭成功傳說。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){
/* =========================================================
   6. Koxinga legends: fact or legend?
   ========================================================= */
(function(){const lm=reliefMap('#lgSvg',{crop:[119.3,122.1,21.85,25.4],maxZoom:6});zoomButtons($('#lgBox'),lm);
  const LG=[
   {n:'臺南（鹿耳門、赤崁）',lo:120.19,la:23.02,s:'r',ans:'f',story:'1661 年，鄭成功的船隊從鹿耳門開進台江內海，在赤崁設立承天府。1662 年雙方簽約，荷蘭人交出熱蘭遮城、離開臺灣。',why:'這是歷史事實。荷蘭人和鄭氏雙方都留下了紀錄。'},
   {n:'澎湖',lo:119.6,la:23.57,s:'t',ans:'f',story:'鄭成功從金門出發，先到澎湖，再渡海進攻臺灣。',why:'這是歷史事實，課本 p.93 的地圖畫的就是這條路線。'},
   {n:'龜山島（宜蘭）',lo:121.95,la:24.84,s:'l',ans:'l',story:'鄭成功的軍隊走到宜蘭海邊，一隻烏龜精對著岸邊吐霧氣，好像要吞掉士兵。鄭成功命人開大砲，烏龜精沉進海裡，再浮出來就變成了龜山島。',why:'這是傳說。根據記載，鄭成功從來沒有去過宜蘭。龜山島其實是一座火山島。'},
   {n:'鶯歌石、鳶山（新北）',lo:121.36,la:24.95,s:'l',ans:'l',story:'大漢溪兩岸住著鶯哥鳥精和老鷹精，會吐出毒霧擋住軍隊。鄭成功開砲打斷了牠們的頭，就變成了今天的鶯歌石和鳶山。',why:'這是傳說。鄭成功沒有到過臺灣北部。鶯歌石和鳶山的樣子像鳥，人們就用故事來解釋它們的形狀。'},
   {n:'劍潭（臺北）',lo:121.523,la:25.083,s:'t',ans:'l',story:'潭裡有妖怪興風作浪，鄭成功把寶劍投進潭裡鎮住牠，所以這裡叫做「劍潭」。',why:'這是傳說。另外還有一個說法，說是荷蘭人把劍插在潭邊的樹上。兩個故事都找不到可靠的紀錄。'},
   {n:'鐵砧山（臺中大甲）',lo:120.637,la:24.358,s:'r',ans:'l',story:'軍隊走到山上找不到水，鄭成功把劍插進地裡，泉水就冒了出來。這口井叫做「國姓井」，也叫「劍井」。',why:'這是傳說。根據記載，鄭成功本人沒有到過大甲。把井叫做國姓井，是人們紀念他的方式。'}];
  const got={};let cur=null;const C={f:'#2a6fb0',l:'#b5446e',q:'#8a969c'};
  const ms=LG.map((p,i)=>marker(lm,p.lo,p.la,{label:p.n,color:C.q,r:8,side:p.s,onClick:()=>show(i)}));
  const real=lm.g.insert('g','.zs').attr('class','lg-real').style('display','none');
  function prog(){const n=Object.keys(got).length,ok=Object.values(got).filter(Boolean).length;
    $('#lgProg').innerHTML=LG.map((p,i)=>`<button data-i="${i}" class="${i===cur?'on ':''}${i in got?(LG[i].ans==='f'?'f':'l'):''}">${p.n.replace(/（.*）/,'')}</button>`).join('')+`<span>${n<LG.length?`已判斷 ${n} / ${LG.length}`:`判斷對了 ${ok} / ${LG.length}`}</span>`;}
  function show(i){cur=i;const p=LG[i];ms.forEach((m,k)=>m.classed('sel',k===i));
    $('#lgCard').innerHTML=`<h3>${p.n}</h3><p class="lg-story">「${p.story}」</p>`+(i in got?verdict(i):`<p style="margin-top:10px;font-weight:700">你覺得這是？</p><div class="lg-btns"><button class="bigbtn" data-a="f" style="background:${C.f}">歷史事實</button><button class="bigbtn" data-a="l" style="background:${C.l}">傳說</button></div>`);prog();}
  function verdict(i){const p=LG[i],ok=got[i];return `<p class="lg-v" style="color:${ok?'var(--leaf)':'var(--typhoon)'}">${ok?'答對了！':'不對喔！'}</p><p>${p.why}</p>`+(Object.keys(got).length===LG.length?'':'<p class="hint-line">點地圖上灰色的地方，繼續判斷。</p>');}
  $('#lgCard').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||cur==null||cur in got)return;got[cur]=b.dataset.a===LG[cur].ans;
    ms[cur].select('circle.dot').attr('fill',C[LG[cur].ans]);show(cur);if(Object.keys(got).length===LG.length)setTimeout(finish,700);});
  $('#lgProg').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)show(+b.dataset.i);});
  function finish(){real.style('display',null);lm.home();
    $('#lgCard').innerHTML+=`<div class="lg-end"><h3>鄭成功真正走過的地方</h3><p>鄭成功 1661 年 4 月來到臺灣，隔年 6 月就病逝了，在臺灣只待了一年多，大部分時間都在<b>臺南一帶</b>（地圖上藍色的範圍）。那為什麼北部、中部也有他的傳說呢？可能是因為：</p>
      <ul><li>人們很敬佩他，後來還把他當作神明，稱他「開臺聖王」。</li><li>用英雄的故事，來解釋長得很特別的石頭、山和島嶼。</li><li>鄭氏的部隊和後來的移民到各地開墾，把他的故事也帶了過去。</li></ul>
      <div class="qbox"><b>想一想</b>傳說不是真的發生過，那它還有沒有價值？</div></div>`;}
  // the area Koxinga really went (drawn when finished)
  const a=lm.P(119.3,24.2),b=lm.P(119.6,23.57),c=lm.P(120.13,23.05);
  real.append('path').attr('d',`M${a[0]},${a[1]} Q${(a[0]+b[0])/2+30},${(a[1]+b[1])/2} ${b[0]},${b[1]} Q${(b[0]+c[0])/2},${(b[1]+c[1])/2-20} ${c[0]},${c[1]}`).attr('class','lg-route');
  const t=lm.P(120.25,23.05);real.append('ellipse').attr('cx',t[0]).attr('cy',t[1]).attr('rx',34).attr('ry',46).attr('class','lg-area');
  const tl=lm.P(119.35,24.12);real.append('text').attr('x',tl[0]).attr('y',tl[1]).attr('class','lg-rt').text('從金門出發');
  prog();$('#lgCard').innerHTML='<p class="hint-line" style="margin-top:0">先點地圖上任何一個灰色的地方開始。</p>';
})();

})();
