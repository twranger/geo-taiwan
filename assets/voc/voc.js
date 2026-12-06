/* voc.html — 一家會打仗的公司。出處寫在 voc.html 每一段下面。 */
(function(){
  'use strict';
  var $=function(s,r){return (r||document).querySelector(s)};
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  /* ---------- 1. 今天的公司可以做這些事嗎？ ---------- */
  // today：今天一般的公司可不可以；voc：荷蘭東印度公司在臺灣怎麼做（html）
  var DO=[
    {t:'賣東西賺錢',today:true,
     voc:'可以。公司在大員買進中國的生絲、瓷器，再運到日本、巴達維亞去賣。'},
    {t:'找很多人出錢，賺了錢再分給他們',today:true,
     voc:'可以。很多荷蘭人買了公司的股份。它常被說是世界上最早讓一般人都能買股份的公司。'},
    {t:'有自己的軍隊，可以打仗',today:false,
     voc:'可以。1635 年，公司的士兵帶著其他社的壯丁攻打麻豆社；1642 年，又把西班牙人趕出雞籠。'},
    {t:'和別人簽條約',today:false,
     voc:'可以。1662 年和國姓爺簽條約的，是公司派在臺灣的長官揆一，不是荷蘭國王。去<a href="unit4.html#treaty">第五章看這份條約</a>。'},
    {t:'蓋有大砲、有士兵守的城堡',today:false,
     voc:'可以。大員的熱蘭遮城、赤崁的普羅民遮城，都是公司蓋的。熱蘭遮城是長官辦公、做生意，也是指揮軍隊的地方。'},
    {t:'向住在這裡的人收稅',today:false,
     voc:'可以。公司向在臺灣的漢人收「人頭稅」。1652 年郭懷一帶頭反抗，原因之一就是不滿人頭稅。'},
    {t:'把犯人關起來、處死',today:false,
     voc:'可以。荷蘭國會給公司的特許狀裡，就有這個權力。'},
    {t:'自己做錢幣',today:false,
     voc:'荷蘭國會也給了公司這個權力。不過在臺灣，公司的帳本大多用西班牙的銀圓「里耳」來記。'}
  ];
  var sortList=$('#sortList'),sortTally=$('#sortTally');
  if(sortList){
    sortList.innerHTML=DO.map(function(d,i){
      return '<li data-i="'+i+'"><div class="q"><b id="dq'+i+'">'+esc(d.t)+'</b>'+
        '<div class="yn" role="group" aria-labelledby="dq'+i+'">'+
        '<button type="button" data-a="1" aria-pressed="false">可以</button>'+
        '<button type="button" data-a="0" aria-pressed="false">不可以</button></div></div>'+
        '<div class="ans" hidden></div></li>';
    }).join('');
    var done=0,match=0;
    sortList.addEventListener('click',function(e){
      var b=e.target.closest('.yn button');if(!b||b.disabled)return;
      var li=b.closest('li'),d=DO[+li.dataset.i],pick=b.dataset.a==='1';
      li.querySelectorAll('.yn button').forEach(function(x){x.disabled=true;x.setAttribute('aria-pressed',String(x===b))});
      var right=pick===d.today;done++;if(right)match++;
      var ans=li.querySelector('.ans');
      ans.innerHTML='<p><span class="mark '+(right?'ok':'no')+'">'+(right?'你答對了。':'再想想。')+'</span>'+
        '今天一般的公司<b>'+(d.today?'可以':'不可以')+'</b>這樣做'+(d.today?'。':'，這是國家（政府）才有的權力。')+'</p>'+
        '<p class="vocline"><b>荷蘭東印度公司：</b>'+d.voc+'</p>';
      ans.hidden=false;
      if(done===DO.length){
        var n=DO.filter(function(x){return !x.today}).length;
        sortTally.innerHTML='全部選完了。這 '+DO.length+' 件事裡，有 <b>'+n+' 件</b>是今天只有國家才能做的，荷蘭東印度公司全部都可以做。所以說，它是一家「像國家一樣」的公司。';
      }
    });
  }

  /* ---------- 2. 1649 年賺錢排行 ---------- */
  var P=[{n:'日本',v:38.8},{n:'臺灣',v:25.6,tw:true},{n:'其他 8 個賺錢的據點（合計）',v:35.6}];
  var pGuess=$('#pGuess'),pOut=$('#pOut'),pChart=$('#pChart'),pSvg=$('#pSvg');
  function drawChart(){
    pSvg.innerHTML=P.map(function(p){
      return '<div class="bar-row"><span class="bar-lab">'+esc(p.n)+'</span><span class="bar-track"><i class="bar'+(p.tw?' tw':'')+'" style="width:'+(p.v/40*100).toFixed(1)+'%"></i><b class="num">'+p.v.toFixed(1)+'%</b></span></div>';
    }).join('');
  }
  if(pGuess){
    pGuess.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      pGuess.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});
      var v=+b.dataset.v,msg;
      if(v===2)msg='<span class="mark ok">猜對了！</span>臺灣是<b>第二名</b>，只輸給日本。';
      else if(v===1)msg='<span class="mark no">差一點。</span>第一名是日本的商館，臺灣是<b>第二名</b>。';
      else msg='<span class="mark no">沒想到吧？</span>臺灣是<b>第二名</b>，只輸給日本。';
      pOut.innerHTML='<p>'+msg+'</p><p>1649 年，所有賺錢的據點加起來的利潤裡，日本占 38.8%，臺灣占 25.6%。公司在亞洲的總部巴達維亞（今天印尼的雅加達）不在前兩名。</p>';
      pOut.hidden=false;
      if(pChart.hidden){drawChart();pChart.hidden=false}
    });
  }

  /* ---------- 3. 證據有多強？ ---------- */
  var BINS=[{k:'rec',t:'有當時的紀錄'},{k:'name',t:'只是名字這樣叫'},{k:'mix',t:'不同資料說法不一樣'}];
  var EV=[
    {h:'土芒果（土檨仔）',say:'夏天的芒果青、土芒果，是荷蘭人帶來的？',a:'rec',
     pts:['1625 年，公司在臺灣的第一任長官宋克寫信回巴達維亞，請總部送芒果等果樹的苗來。',
          '1685 年的《臺灣府志》寫：「檨」是紅毛（荷蘭人）從他們的國家移來的。還寫到三、四月的芒果很酸，可以<b>用鹽醃起來當菜</b>，很像今天的芒果青。',
          '不過，荷蘭太冷，種不出芒果。苗應該是從南洋一帶送來的，《臺灣府志》說「從其國移來」並不精確。'],
     src:'<a href="https://kmweb.moa.gov.tw/subject/subject.php?id=5948" target="_blank" rel="noopener">《臺灣府志》卷四〈果之屬〉（農業知識入口網）</a>；<a href="https://www.gvm.com.tw/article/113523" target="_blank" rel="noopener">遠見雜誌，2024，摘自李廼澔《餐桌上的臺灣史》</a>；黃震南《臺灣史上最有梗的臺灣史》第 2 章'},
    {h:'荷蘭豆',say:'名字裡就有「荷蘭」，一定是荷蘭人帶來的？',a:'name',
     pts:['荷蘭豆就是豌豆，最早長在地中海一帶。',
          '常見的說法是：荷蘭人把它帶到東亞，所以叫「荷蘭豆」。',
          '我們沒有找到荷蘭時代在臺灣種豌豆的紀錄。目前的根據主要是<b>名字</b>。'],
     src:'<a href="https://udn.com/news/story/7266/9643439" target="_blank" rel="noopener">聯合新聞網，2026-07-22（引用農糧署）</a>；吳宜蓉《開箱臺灣史》第二篇〈荷蘭豆、土檨仔、黃牛〉'},
    {h:'黃牛',say:'田裡拉車的黃牛，是荷蘭人帶來的？',a:'mix',
     pts:['有的書說：黃牛是荷蘭人帶來的，水牛是漢人從中國帶來的。',
          '農業部的資料卻說：1624 年荷蘭人來的時候，臺灣<b>已經有</b>黃牛，主要用來馱東西、拉車。',
          '比較確定的是：公司曾借錢給一位傳教士，買了 121 頭牛給蕭壠社的人養。'],
     src:'黃震南《臺灣史上最有梗的臺灣史》第 2 章；<a href="https://www.moa.gov.tw/ws.php?id=20482" target="_blank" rel="noopener">農業部〈臺灣黃牛〉</a>；<a href="https://agrkb.angrin.tlri.gov.tw/modules/smartsection/makepdf.php?itemid=399" target="_blank" rel="noopener">畜產試驗所農業知識庫</a>'},
    {h:'羅馬字（新港文）',say:'西拉雅族用羅馬字寫自己的話，是荷蘭時代開始的？',a:'rec',
     pts:['傳教士學了新港社的話，用羅馬字母把它寫下來，編成教會的書。',
          '荷蘭人走了以後，新港社的人還繼續用羅馬字寫土地契約，留下來的這種契約叫「新港文書」。',
          '契約實物今天還看得到。去<a href="sinkan.html">「用羅馬字寫自己的話」</a>打開一份。'],
     src:'吳宜蓉《開箱臺灣史》第二篇〈荷蘭豆、土檨仔、黃牛〉；黃震南《臺灣史上最有梗的臺灣史》第 2 章；周婉窈《少年臺灣史》第二篇 2'}
  ];
  var evBox=$('#evBox'),evTally=$('#evTally');
  if(evBox){
    var picked=EV.map(function(){return null}),cur=0;
    evBox.innerHTML='<div class="ev-tabs" role="group" aria-label="選一張卡片">'+EV.map(function(d,i){
      return '<button type="button" data-i="'+i+'" aria-pressed="'+(i===0)+'"><span>'+esc(d.h)+'</span><small>還沒選</small></button>';
    }).join('')+'</div><article class="ev-card" aria-live="polite"></article>';
    var card=evBox.querySelector('.ev-card'),tabs=evBox.querySelectorAll('.ev-tabs button');
    function render(){
      var d=EV[cur],pk=picked[cur];
      tabs.forEach(function(t,i){t.setAttribute('aria-pressed',String(i===cur))});
      var h='<h3>'+esc(d.h)+'</h3><p class="say">'+esc(d.say)+'</p><div class="ev-body"><div class="bins" role="group" aria-label="'+esc(d.h)+'的證據">'+BINS.map(function(b){
        return '<button type="button" data-k="'+b.k+'" aria-pressed="'+(pk===b.k)+'"'+(pk?' disabled':'')+'><i class="shape s-'+b.k+'" aria-hidden="true"></i>'+b.t+'</button>';
      }).join('')+'</div>';
      if(pk){
        var ok=pk===d.a,right=BINS.filter(function(x){return x.k===d.a})[0].t;
        h+='<div class="res"><p><span class="mark '+(ok?'ok':'no')+'">'+(ok?'和我們找到的證據一樣。':'我們找到的證據比較像：')+'</span>'+(ok?'':'<b>'+right+'</b>')+'</p>'+
          '<ul>'+d.pts.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>'+
          '<p class="src">出處：'+d.src+'</p>'+
          (cur<EV.length-1?'<button type="button" class="ghost ev-next">下一張：'+esc(EV[cur+1].h)+'</button>':'')+'</div>';
      }else h+='<div class="res res-wait"><p>先選一種，再看我們找到的證據。</p></div>';
      card.innerHTML=h+'</div>';
    }
    evBox.addEventListener('click',function(e){
      var t=e.target.closest('.ev-tabs button');
      if(t){cur=+t.dataset.i;render();return}
      if(e.target.closest('.ev-next')){cur++;render();tabs[cur].focus();return}
      var b=e.target.closest('.bins button');if(!b||b.disabled)return;
      picked[cur]=b.dataset.k;
      var lab=tabs[cur].querySelector('small'),ok=b.dataset.k===EV[cur].a;
      lab.innerHTML='<i class="shape s-'+EV[cur].a+'" aria-hidden="true"></i>'+BINS.filter(function(x){return x.k===EV[cur].a})[0].t;
      tabs[cur].classList.add('done');
      render();
      if(picked.every(Boolean)){
        evTally.innerHTML='四張都看完了。同樣是「荷蘭人帶來的」，有的有當時的紀錄，有的只是名字，有的不同資料說法還互相打架。下次聽到「這是荷蘭人帶來的」，可以先問：<b>證據是什麼？</b>';
      }
    });
    render();
  }
})();
