/* From the spice route to the first written accounts of Taiwan. */
(()=>{
  const {make,transport,trackMarkup,shelf,book}=Atlas;
  const ports=[
    ['摩鹿加群島',[127.5,-.8],'採下丁香','農民把丁香採下來、曬乾。一包香料要從這些島嶼一路運到歐洲。'],
    ['麻六甲',[102.25,2.2],'海峽裡的大港','商人把曬乾的丁香裝上船，運到麻六甲海峽的港口，再交給下一位商人。'],
    ['卡利卡特',[75.8,11.25],'到了印度西岸','船把丁香帶到印度西岸，貨物又換了主人。'],
    ['亞丁',[45,12.8],'渡過阿拉伯海','阿拉伯商人接手，把香料送往紅海。'],
    ['亞歷山卓',[29.9,31.2],'從船背換到駱駝背','香料在紅海上岸，改由駱駝馱到地中海邊的亞歷山卓。'],
    ['威尼斯',[12.3,45.4],'丁香到了歐洲','威尼斯商人把丁香運過地中海，再賣到歐洲各地。一路的運費、稅金和商人的收入，都加進了價錢。']
  ];
  const legs=[
    [[127.5,-.8],[126.3,2.4],[119.8,5.8],[111,4.1],[105,1.15],[104.25,1.15],[103.3,1.6],[102.25,2.2]],
    [[102.25,2.2],[98,6.2],[92,7],[81,5.6],[79.4,7.8],[75.8,11.25]],
    [[75.8,11.25],[64,13.7],[56,14.8],[49,13.4],[45,12.8]],
    [[45,12.8],[43.2,12.7],[40.8,16.8],[38.5,20],[33.5,28],[29.9,31.2]],
    [[29.9,31.2],[26.2,33.1],[21.7,34.5],[18.8,36.2],[19.3,40.4],[15.1,43],[12.3,45.4]]
  ];
  const p=make('before',{area:'香料之路',key:'亞洲至歐洲 · 航線示意',
    controls:trackMarkup('沿著香料之路')+'<div class="stations" role="group" aria-label="選擇港口"></div><button class="new-route" type="button" aria-pressed="false">比較繞過非洲的新航路</button>',
    reading:shelf('商人為什麼另找航路？','歐洲人想買香料、絲綢和瓷器。貨物經過很多人轉手，價格越來越高。1498 年，葡萄牙的達伽馬繞過非洲南端的好望角，航行到印度的卡利卡特。','康軒版五上社會第四單元')+
    shelf('海上也有不同的規矩','1405 到 1433 年，鄭和七次出海。大明不准百姓私自出海經商，沿海仍有人冒險做生意。歐洲船隊來到東亞時，海上早就有忙碌的航線。',book+'1、3')+
    shelf('誰在爭同一片海？','葡萄牙占了麻六甲，在澳門做生意。同一個時期，西班牙船把美洲白銀運到馬尼拉，換中國的絲綢和瓷器。後來，荷蘭人在大員設據點，又在 1641 年從葡萄牙手中奪下麻六甲。','康軒版五上社會第四單元；原頁「海上強權爭霸」')});
  let step=0,compare=false,seek;
  const compareButton=p.find('.new-route');
  compareButton.onclick=()=>{
    compare=!compare;compareButton.setAttribute('aria-pressed',String(compare));
    compareButton.textContent=compare?'收起新航路':'比較繞過非洲的新航路';
    p.find('.map-strip>span').textContent=compare?'虛線是達伽馬的新航路 · 1498 年':'亞洲至歐洲 · 航線示意';
    seek(step);
  };
  const light=Atlas.choices(p.find('.stations'),ports.map(v=>v[0]),i=>seek(i));
  p.onDraw(()=>{
    const m=Cartography.chart(p.svg,compare?[-26,131,-40,49]:[8,131,-4,50],{world:true,padX:p.svg.clientWidth<600?20:60});
    m.water([72,-3],'印度洋');m.water([15,11],'非洲',true);m.water([84,42],'亞洲',true);m.water([4,51],'歐洲',true);
    // Keep the complete journey visible, then ink in the travelled stretches.
    legs.forEach((leg,i)=>m.route(leg,i<step,i===step-1));
    if(compare){
      const oceanRoute=[[-9.14,38.7],[-18,28],[-24,8],[-22,-18],[10,-38],[30,-36],[40.6,-15.1],[40.1,-3.2],[58,6],[75.8,11.25]];
      m.path(oceanRoute,{fill:'none',stroke:'#152e38','stroke-width':4});
      m.path(oceanRoute,{fill:'none',stroke:'#8edaf1','stroke-width':2.5,'stroke-dasharray':'9 4'});
      m.mark(oceanRoute[0],'里斯本',{color:'#8edaf1',priority:1});
      m.mark([18.5,-34.4],'好望角',{color:'#8edaf1',priority:1});
    }
    ports.forEach(([name,xy],i)=>m.mark(xy,name,{active:i===step,priority:i===step?2:0,color:i<=step?Cartography.gold:Cartography.white,action:()=>seek(i)}));
    m.settleLabels();
  });
  seek=transport(p,{min:0,max:5,label:'播放航程',format:i=>(i+1)+' / 6',change(i){
    step=i;light(i);p.paint();
    p.caption('第 '+(i+1)+' 站・'+ports[i][0],ports[i][2],ports[i][3]+(compare?' 看藍色虛線：達伽馬從葡萄牙往南，繞過非洲到印度。兩條路在卡利卡特相遇。':''),'康軒版五上社會第四單元，原頁「一包丁香的長途旅行」與〈為什麼要冒險出海〉');
  }});
})();
(()=>{
  const {make,transport,trackMarkup,shelf,book}=Atlas;
  const EV=[
 {y:'1582',w:'pt',t:'一艘船在臺灣西岸外撞礁',p:[120.1,23.5],approx:1,from:[113.55,22.2],
  x:'一艘從澳門開往日本長崎的帆船，遇到颱風，在臺灣西岸外撞礁解體。三百多人逃上岸，在島上住了兩個半月，自己造了小船回到澳門。船上的傳教士寫了信，這是目前知道最早、確實登上臺灣的歐洲人留下的紀錄。'},
 {y:'1593',w:'jp',t:'豐臣秀吉想寫信給「高山國」',p:[121.55,25.0],approx:1,from:[130.4,33.6],
  x:'日本人把臺灣叫做「高山國」，可能只是指北部一帶。豐臣秀吉要部下帶著信來，要高山國來進貢。可是臺灣沒有一個統一的王，信要交給誰呢？這封信好像沒有送出去。'},
 {y:'1603',w:'mg',t:'陳第到大員，寫下〈東番記〉',p:[120.16,23.0],from:[119.5,26.2],
  x:'明國人陳第跟著好朋友沈有容將軍追海盜，來到大員（今天的臺南安平）一帶，停了 21 天。回去以後寫了〈東番記〉，記下這裡的人怎麼生活、怎麼結婚、吃什麼。這是最早確實登上臺灣的中文紀錄。'},
 {y:'1609',w:'jp',t:'德川幕府派人來看臺灣',p:[120.6,24.2],approx:1,from:[130.4,33.6],
  x:'日本的德川幕府派兵來臺灣看看，抓了幾個住在臺灣的人回去。將軍德川家康接見他們、送他們禮物，再把他們送回臺灣。'},
 {y:'1616',w:'jp',t:'13 艘船要遠征雞籠，被颱風吹散',p:[121.74,25.13],from:[129.87,32.75],
  x:'日本長崎的官員派了 13 艘帆船，要遠征雞籠（今天的基隆），結果遇到颱風，船都被吹散了。'},
 {y:'1617–1625',w:'jp',t:'李旦的船，停靠臺灣七次',p:[120.3,23.2],approx:1,from:[129.55,33.37],
  x:'日本的大海商李旦（他是明國人）的貿易船，八、九年間停靠「高砂」（臺灣）七次。也就是說，荷蘭人來以前，臺灣已經是日本人做生意的一站。'},
 {y:'1622–1624',w:'nl',t:'荷蘭人占領澎湖，被明國打敗',p:[119.58,23.57],from:[113.55,22.2],
  x:'荷蘭人最想搶葡萄牙人的澳門，打輸了，就去占領澎湖。可是澎湖屬於明國，雙方談談打打兩年，最後荷蘭人被明國的軍隊打敗，撤出澎湖。'},
 {y:'1624',w:'nl',t:'荷蘭人改到大員',p:[120.16,23.0],from:[119.58,23.57],
  x:'荷蘭人接受明國官員先前的建議，改去占領臺灣的大員。澳門不成、澎湖不成，大員是第三個選擇。那時候他們還以為臺灣是三個島。'}
];

  const names=['澳門','日本','福建','日本','長崎','平戶','澳門','澎湖'];
  const dest=['臺灣西岸外','臺灣北部','大員','臺灣','雞籠','臺灣西南岸','澎湖','大員'];
  const p=make('seen',{area:'臺灣附近的航海紀錄',key:'東亞海域 · 起點與事件地點示意',
    controls:trackMarkup('翻閱紀錄')+'<div class="stations" role="group" aria-label="選擇一筆紀錄"></div>',
    reading:shelf('商人、海盜，還是官員？','鄭芝龍年輕時加入海商、海盜集團。他接手李旦的海上生意，1628 年接受明國招撫，當了游擊將軍，仍繼續經商。站在不同位置的人，對他有不同的叫法。',book+'2、3')+
    shelf('商人之間怎麼稱呼？','有一本書說，和李旦做生意的外國商人叫他 Captain China，意思是中國人的頭頭。','李文成《上癮臺灣史》Chapter 1-01')});
  let n=0,seek;
  const light=Atlas.choices(p.find('.stations'),EV.map(e=>e.y),i=>seek(i));
  p.onDraw(()=>{
    const m=Cartography.chart(p.svg,[111.6,132.1,20,35],{relief:true});
    const e=EV[n],a=e.from,b=e.p;
    m.water([127,25],'東海');m.water([116.8,19.8],'南海');
    // An unsent letter or an expedition blown off course is not a completed voyage.
    if(n===1||n===4) m.route([a,b],false);
    else m.route([a,[(a[0]+b[0])/2+.45,(a[1]+b[1])/2-.24],b]);
    m.mark(a,names[n],{priority:1});
    m.mark(b,dest[n]+(e.approx?'一帶':''),{active:true,priority:2});
    if(n!==4&&n!==5)m.mark([129.87,32.75],'長崎',{small:true});
    if(n!==7&&n!==2&&n!==5)m.mark([120.16,23],'大員',{small:true});
    m.settleLabels();
  });
  seek=transport(p,{min:0,max:EV.length-1,label:'播放紀錄',format:i=>EV[i].y+' 年',interval:2900,change(i){
    n=i;light(i);p.paint();const e=EV[i];
    p.caption(e.y+' 年',e.t,e.x,book+'1、2、3');
  }});
})();
