/* Compare ports across time, then compare the entries in two different ledgers. */
(()=>{
  const {make,trackMarkup,transport,shelf,book}=Atlas;
  const EV=[[1624,'荷蘭人在明國軍隊的壓力下離開澎湖，轉到大員（今臺南安平）登陸，建立奧倫尼亞城，作為和中國、日本做生意的據點。','an'],
 [1626,'西班牙人登陸臺灣北部雞籠的社寮島（今基隆和平島），建立聖薩爾瓦多城。','kee'],
 [1627,'荷蘭人把奧倫尼亞城改名為「熱蘭遮城」。','an'],
 [1628,'西班牙人在淡水建立聖多明哥城，作為經營北部的據點。','tam'],
 [1635,'南臺灣流行傳染病以後，荷蘭人出兵攻打麻豆社，之後西南部的大社一個一個被迫服從公司。','an'],
 [1636,'荷蘭人出兵小琉球（今屏東琉球鄉），四百多個島上的原住民死去，活下來的人大多被帶走當奴隸；到 1645 年，島上的原住民全部被遷走。','an'],
 [1642,'荷蘭人派兵北上趕走西班牙人，勢力擴張到臺灣北部。','kee'],
 [1644,'滿人入關，明國的首都北京被攻下，清國開始統治中國。南方還有明國皇族繼續抵抗，後來叫做「南明」。',null],
 [1652,'漢人郭懷一帶著五千多人反抗荷蘭人，只有鐮刀和竹矛，敵不過火槍而失敗，叫做「郭懷一事件」。','an'],
 [1653,'郭懷一事件以後，荷蘭人在赤崁蓋了普羅文西城（今天赤崁樓的位置），用來防衛和管理漢人。','chk'],
 [1661,'鄭成功（國姓爺）帶著大軍從金門出發，經過澎湖，4 月 30 日開進台江內海，五天內赤崁的普羅文西城投降，接著包圍熱蘭遮城。','chk'],
 [1662,'熱蘭遮城被圍了大約九個月，荷蘭人簽約投降，2 月 9 日離開大員。鄭氏政權開始統治臺灣西南部。同年 6 月鄭成功病逝，後來由兒子鄭經繼續統治。','an'],
 [1664,'荷蘭人想和清國合作對付鄭氏政權，又回到北部的雞籠，重建城堡。','kee'],
 [1668,'荷蘭人在雞籠的生意一直做不起來，放棄城堡，再度離開臺灣。','kee'],
 [1683,'清國派施琅攻打臺灣，鄭軍在澎湖戰敗，鄭克塽投降。','an'],
 [1684,'清國把臺灣西部的一部分畫進自己的領土。','an']];
const who=(y,part)=>part==='s'?(y<1624?null:y<1662?'nl':y<1684?'zh':'qg'):(y<1626?null:y<1642?'es':y<1662?'nl':y<1664?'zh':y<1668?'nl':y<1684?'zh':'qg');

  const sites=[['新港社',120.296,23.07],['目加溜灣社',120.30,23.13],['蕭壠社',120.17,23.17],['麻豆社',120.245,23.19],['大目降社',120.32,23.02]];
  const owners={nl:['荷蘭人','#f1b34e'],es:['西班牙人','#f19772'],zh:['鄭氏政權','#78c9f1'],qg:['清國','#e4a7cd']};
  const p=make('rulers',{area:'臺灣的村社與港口',key:'三角形是村社，城形是港口據點',
    controls:trackMarkup('拖動年份')+'<div class="stations" aria-label="直達事件年份" role="group"></div>',
    reading:shelf('一座島上，誰住在哪裡？','荷蘭人在港口蓋城，山區、東部和許多村社仍由原住民族自己管理。1650 年代，公司管得到的村社大約有 6 到 7 萬人。全島可能有十多萬原住民，很難算清楚。',book+'1、2')+
      shelf('甘蔗田和郭懷一事件','1651 年甘蔗田突然減少，很多人失去工作，又不滿公司的收稅方式。1652 年約有 5,000 人跟著郭懷一起來反抗。1653 年，公司在赤崁街北邊蓋了普羅民遮城。',book+'2〈郭懷一事件〉')+
      '<p class="related"><a href="villages-1650.html">看看 1650 年的村社紀錄</a>　<a href="sinkan.html">翻開新港社的土地契約</a>　<a href="pingpu.html">追蹤平埔族群的故事</a></p>'});
  p.field.classList.add('paired','island-pair');
  p.field.insertAdjacentHTML('beforeend','<div class="inset"><b>臺南附近的村社放大圖</b><svg class="map-svg" id="map-villages" role="img" aria-label="西南部五個村社的位置"></svg></div>');
  const inset=p.find('#map-villages');
  let year=1624,lastState='',seek;
  const years=[1624,1626,1642,1662,1664,1668,1684];
  const light=Atlas.choices(p.find('.stations'),years.map(String),i=>seek(years[i]));
  function drawPorts(){
    const m=Cartography.chart(p.svg,[119.55,122.2,21.85,25.45],{relief:true,padY:24});
    const south=owners[who(year,'s')], north=owners[who(year,'n')];
    const drawPort=(pos,title,party)=>{
      if(party){
        const [cx,cy]=m.P(pos);
        Cartography.node('ellipse',{cx,cy,rx:24,ry:12,transform:`rotate(-33 ${cx} ${cy})`,fill:party[1],'fill-opacity':.38,stroke:party[1],class:'port-zone'},m.overlay);
        m.mark(pos,title+'・'+party[0],{color:party[1],shape:'fort',priority:3});
      } else m.mark(pos,title+'・原住民族',{shape:'village',priority:2});
    };
    drawPort([120.1603,23.0016],'大員',south);
    drawPort([121.765,25.16],'雞籠',north);
    m.mark([121.73,25.12],'大雞籠社',{shape:'village'});
    sites.forEach(([n,x,y])=>m.mark([x,y],null,{shape:'village'}));
    m.mark([120.37,22.34],year>=1645?'小琉球（村民已被遷走）':'小琉球',{shape:year>=1645?'port':'village',small:true});
    m.water([119.65,23.9],'臺灣海峽');m.settleLabels();
    const z=Cartography.chart(inset,[120.13,120.36,22.98,23.23],{relief:'villages',padX:22,padY:32});
    sites.forEach(([name,x,y])=>z.mark([x,y],name,{shape:'village',priority:1}));
    if(south)z.mark([120.1603,23.0016],'大員',{shape:'fort',color:south[1]});
    z.settleLabels();
  }
  p.onDraw(drawPorts);
  seek=transport(p,{min:1620,max:1690,start:1624,label:'播放年代',format:y=>y+' 年',interval:1150,
    advance:y=>EV.find(e=>e[0]>y)?.[0]??1690,change(y){
      year=y;light(years.indexOf(y));
      const key=[who(y,'s'),who(y,'n'),y>=1645].join('/');
      if(lastState!==key){p.paint();lastState=key;}
      const e=EV.filter(e=>e[0]<=y).at(-1),north=owners[who(y,'n')],south=owners[who(y,'s')];
      p.caption(y+' 年',`雞籠：${north?.[0]||'原住民族'}<br>大員：${south?.[0]||'原住民族'}`,e?(y!==e[0]?'<b>最近的紀錄（'+e[0]+' 年）</b>　':'')+e[1]:'中國和日本的海商會來臺灣西南海邊做生意。這時候，歐洲人還沒有在臺灣建立據點。',book+'1–4');
    }});
})();
(()=>{
  const {make,transport,trackMarkup,shelf,book}=Atlas;
  const sugar={1636:3000,1640:5000,1642:2500,1643:3014,1644:15000,1646:8000,1647:9000,1648:5300,1649:12000,1650:35000,1651:8000,1652:9500,1653:18000,1654:4500,1655:26000,1656:22000,1657:1900,1658:17500,1659:15000};
  const hides=[71700,151980,143765,15180,88901,20760,62972,38384,51221,35420,55409,54745,64867,83474,84923,99291,56700,32120,113384,73022,59762,105791,134280,69890];
  const sugarSrc='吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉附錄，<a href="https://doi.org/10.6277/TER.2016.443.1">《經濟論文叢刊》44 卷 3 期</a>（整理自中村孝志的研究）';
  const deerSrc='吳聰敏（2016）同篇論文第 407 頁附錄表，整理自永積洋子和中村孝志的研究。<a href="https://homepage.ntu.edu.tw/~ntut019/ltes/Dutch-trade-TER.pdf">閱讀原表</a>';
  const p=make('trade',{area:'大員的貿易與帳本',key:'航線示意 · 公司會計年度',
    controls:'<div class="switcher" aria-label="選擇帳本" role="group"></div>'+trackMarkup('查閱帳本年份'),
    reading:shelf('鹿皮從誰手上經過？','獵人用鹿皮換布、鹽和鐵鍋。商人向公司買下在村社做生意的權利，再把鹿皮賣給大員的公司，由公司運到日本。','吳聰敏〈贌社〉（2023），<a href="https://homepage.ntu.edu.tw/~ntut019/te400/bm-T4A-Pacht.pdf">臺大經濟系講義</a>')+
    shelf('鹿場後來變成了什麼？','平原上捕鹿的人越來越多。隨著農田擴大，鹿可以生活的地方也少了。鄭氏政權的軍隊還得自己種田，解決糧食不足的問題。',book+'2、4；李文成《上癮臺灣史》16')+'<p class="related"><a href="tuntian.html">從地名找回鄭氏的兵營</a></p>'});
  p.field.classList.add('paired','ledger-pair');
  p.field.insertAdjacentHTML('beforeend','<div class="ledger"><b></b><strong></strong><div class="bars" role="img"></div><div class="axis"><span>1636</span><span>1659</span></div><small>拖動年份，對照每一筆紀錄。</small></div>');
  let kind=0,year=1650,seek;
  const set=Atlas.choices(p.find('.switcher'),['鹿皮出口','蔗糖產量'],i=>{kind=i;set(i);seek(year);p.paint();});
  p.onDraw(()=>{
    const m=Cartography.chart(p.svg,[118,132,22,34],{relief:true});
    m.route([[120.16,23],[119.93,23.35],[120.1,24.5],[121.2,25.5],[124.2,27.6],[127.8,30.9],[129.87,32.75]]);
    m.mark([120.16,23],'大員',{active:true});m.mark([129.87,32.75],'長崎');
    m.water([126.2,26],'東海');m.settleLabels();
  });
  const bars=p.find('.bars');
  for(let i=0;i<hides.length;i++)bars.append(document.createElement('i'));
  function update(){
    const get=y=>kind?sugar[y]:hides[y-1636], unit=kind?'擔':'張',value=get(year);
    const desc=value==null?'沒有留下紀錄':value.toLocaleString('en-US')+' '+unit;
    p.find('.ledger b').textContent=(kind?'臺灣做的蔗糖':'臺灣運到日本的鹿皮')+' · '+year+' 年';
    p.find('.ledger strong').textContent=desc;
    [...bars.children].forEach((b,i)=>{const v=get(i+1636);
      b.style.height=v==null?'4px':(v/(kind?35000:151980)*97)+'%';
      b.className=(year===1636+i?'selected ':'')+(v==null?'missing':'');
    });
    bars.setAttribute('aria-label',(kind?'蔗糖產量':'鹿皮出口')+'，'+year+' 年，'+desc);
    p.caption(year+' 年的帳本',kind?'田裡生產了多少糖？':'有多少鹿皮運到日本？',kind?
      (value==null?'這一年的欄位是空白。沒有留下數字，不能說這一年完全沒有做糖。':'這欄記的是臺灣做出的糖，單位叫「擔」，一擔約 60 公斤。糖會賣到日本，也會賣到波斯。'):
      '這欄記的是公司從臺灣運到日本的鹿皮張數。數一數船上有多少張皮，和數島上還有多少隻鹿，是兩件不同的事。',kind?sugarSrc:deerSrc);
  }
  seek=transport(p,{min:1636,max:1659,start:1650,format:y=>y+' 年',label:'翻閱帳本',interval:850,change(y){year=y;update();}});
  function readColumn(e){
    const r=bars.getBoundingClientRect();
    seek(1636+Math.min(23,Math.max(0,Math.floor((e.clientX-r.left)*24/r.width))));
  }
  bars.onpointerdown=e=>{if(e.isPrimary&&e.button===0){bars.setPointerCapture(e.pointerId);readColumn(e);}};
  bars.onpointermove=e=>{if(bars.hasPointerCapture(e.pointerId))readColumn(e);};
})();
