/* Two local charts share precisely the same projection and relief extents. */
(()=>{
  const {make,transport,trackMarkup,shelf,book}=Atlas;
  const oldHarbor=[120.092,120.234,22.982,23.072];
  const points=[[120.117,23.0555],[120.19,23.03],[120.2025,22.9975],[120.1603,23.0016]];
  const names=['鹿耳門','禾寮港一帶','普羅民遮城','熱蘭遮城'];
  const treaty='；<a href="https://china.usc.edu/node/20504">條約英譯（美國南加州大學 US-China Institute）</a>';
  const events=[
    ['1661 年 4 月 30 日','船隊開進台江內海',0,'這一天是農曆四月初一。鄭成功的船隊趁大潮漲潮通過鹿耳門，在禾寮港一帶上岸。',book+'3'],
    ['1661 年 5 月 4 日','赤崁的城堡投降',2,'普羅民遮城就在今天赤崁樓的位置。船隊抵達後不到五天，城裡的守軍投降了。內海另一邊的熱蘭遮城還在等援兵。',book+'3'],
    ['1661 年 5 月','一位牧師的兩難',3,'亨布魯克牧師被派進熱蘭遮城勸降。他的兩個女兒在城裡，妻子和其他孩子卻在鄭軍那邊。他最後回到鄭軍營地，後來被處死。',book+'3'],
    ['1661 年 8 月','等船的人，遇上颱風季',3,'巴達維亞的公司總部派船來援助熱蘭遮城。從夏天到秋天，風浪常把船隊逼回外海，城裡的人還得繼續等。','<a href="https://vocwarfare.net/thesis/4/fort-zeelandia">VOC Warfare〈The shameful fall of fort Zeelandia〉</a>'],
    ['1662 年 2 月 1 日','雙方簽下條約',3,'熱蘭遮城被圍了大約九個月。長官揆一和國姓爺簽下了 18 條約定。條約寫著要釋放被關押的公司人員。',book+'3'+treaty],
    ['1662 年 2 月 9 日','有人離港，有人留下',3,'荷蘭人搭船前往巴達維亞。還有一些牧師、婦女和孩子被關在赤崁，無法和大家一起走。',book+'3（含小事典〈《梅氏日記》〉）'+treaty]
  ];
  let i=0,seek;
  const p=make('siege',{area:'十七世紀的台江內海',key:'古海岸與行船路線示意',
    controls:trackMarkup('圍城記事')+'<div class="stations" role="group" aria-label="選擇事件"></div>',
    reading:shelf('條約上寫的，後來都做到了嗎？','熱蘭遮城條約第 9 條約定放人，但有些人被留下。二十多年後，1683 年清軍攻下臺灣，還活著的人才被放出來。',book+'3'+treaty)+
      shelf('誰留下了見聞？','土地測量師梅氏曾在鄭軍那裡待了九個月。他離開以後，向公司報告親眼見到的事，留下《梅氏日記》。',book+'3（小事典〈《梅氏日記》〉）')});
  const light=Atlas.choices(p.find('.stations'),['船隊抵達','赤崁投降','牧師進城','等待援船','簽下條約','離開大員'],j=>seek(j));
  p.onDraw(()=>{
    const m=Cartography.chart(p.svg,oldHarbor,{local:true});m.imageMap('tjOld');
    if(i===0)m.route([[120.085,23.064],points[0],[120.147,23.048],points[1]]);
    if(i===events.length-1)m.route([points[3],[120.15,22.998],[120.135,22.997],[120.12,22.99],[120.10,22.984]]);
    const [wx,wy]=m.P([120.17,23.025]);Cartography.word(m.geo,wx,wy,'台江內海',{class:'old-water','text-anchor':'middle'});
    points.forEach((pos,j)=>m.mark(pos,names[j],{shape:j>1?'fort':'port',active:j===events[i][2],priority:j===events[i][2]?2:0}));
    m.settleLabels();
  });
  seek=transport(p,{min:0,max:events.length-1,label:'播放記事',format:j=>(j+1)+' / '+events.length,interval:2600,change(j){
    i=j;light(i);p.paint();const [when,title,,body,source]=events[i];p.caption(when,title,body,source);
  }});
})();
(()=>{
  const {make,choices,book,shelf,icon}=Atlas;
  const LG=[
   {n:'臺南（鹿耳門、赤崁）',lo:120.19,la:23.02,s:'r',ans:'f',story:'1661 年，鄭成功的船隊從鹿耳門開進台江內海，在赤崁設立承天府。1662 年雙方簽約，荷蘭人交出熱蘭遮城、離開臺灣。',why:'這是歷史事實。荷蘭人和鄭氏雙方都留下了紀錄。'},
   {n:'澎湖',lo:119.6,la:23.57,s:'t',ans:'f',story:'鄭成功從金門出發，先到澎湖，再渡海進攻臺灣。',why:'這是歷史事實，課本 p.93 的地圖畫的就是這條路線。'},
   {n:'龜山島（宜蘭）',lo:121.95,la:24.84,s:'l',ans:'l',story:'鄭成功的軍隊走到宜蘭海邊，一隻烏龜精對著岸邊吐霧氣，好像要吞掉士兵。鄭成功命人開大砲，烏龜精沉進海裡，再浮出來就變成了龜山島。',why:'這是傳說。根據記載，鄭成功從來沒有去過宜蘭。龜山島其實是一座火山島。'},
   {n:'鶯歌石、鳶山（新北）',lo:121.36,la:24.95,s:'l',ans:'l',story:'大漢溪兩岸住著鶯哥鳥精和老鷹精，會吐出毒霧擋住軍隊。鄭成功開砲打斷了牠們的頭，就變成了今天的鶯歌石和鳶山。',why:'這是傳說。鄭成功沒有到過臺灣北部。鶯歌石和鳶山的樣子像鳥，人們就用故事來解釋它們的形狀。'},
   {n:'劍潭（臺北）',lo:121.523,la:25.083,s:'t',ans:'l',story:'潭裡有妖怪興風作浪，鄭成功把寶劍投進潭裡鎮住牠，所以這裡叫做「劍潭」。',why:'這是傳說。另外還有一個說法，說是荷蘭人把劍插在潭邊的樹上。兩個故事都找不到可靠的紀錄。'},
   {n:'鐵砧山（臺中大甲）',lo:120.637,la:24.358,s:'r',ans:'l',story:'軍隊走到山上找不到水，鄭成功把劍插進地裡，泉水就冒了出來。這口井叫做「國姓井」，也叫「劍井」。',why:'這是傳說。根據記載，鄭成功本人沒有到過大甲。把井叫做國姓井，是人們紀念他的方式。'}];

  const brief=['臺南','澎湖','龜山島','鶯歌石與鳶山','劍潭','鐵砧山'];
  const source=book+'3；康軒版五上社會第四單元 p.93、95';
  const terms=[
    ['開臺','民間信仰','「開」讓人想到第一個開拓的人。從原住民族的角度看，這裡早就是家了。',book+'4'],
    ['攻臺','歷史研究','「攻」讓人注意到戰爭。國姓爺的軍隊來到大員，原本住在島上的人也受到影響。',book+'4'],
    ['失去福爾摩沙','荷蘭東印度公司','從荷蘭人的角度看，公司失去了在大員的據點。1675 年出版的《被遺忘的福爾摩沙》替長官揆一說話。',book+'3'],
    ['來臺','近年的祭典','2023、2024 年的祭典用「來臺」。「來」把注意力放在他來到這裡。', '<a href="koxinga-faces.html#words">「好多個鄭成功」祭典稱呼整理</a>']
  ];
  let cur=0,mode=0,term=0;const opened=new Set();
  const p=make('legend',{area:'鄭成功與臺灣各地的故事',key:'點選地點，查對故事和紀錄',
    controls:'<div class="switcher" role="group" aria-label="選擇讀法"></div><div class="stations" role="group" aria-label="選擇地方故事"></div><button type="button" class="reveal"></button><div class="terms stations" role="group" aria-label="選擇一種說法" hidden></div>',
    reading:shelf('當時的人，也只能估計嗎？','揆一估計鄭軍營地有一萬二千名士兵，他只能從城裡遠望。《少年臺灣史》寫一萬大軍，另一份整理連水手也算，約兩萬五千人。讀數字時，也要問它算了哪些人。',book+'3；<a href="https://vocwarfare.net/thesis/4/fort-zeelandia">VOC Warfare</a>；<a href="https://en.wikipedia.org/wiki/Siege_of_Fort_Zeelandia">英文維基百科〈Siege of Fort Zeelandia〉</a>')+
    shelf('同一個人，怎麼有這麼多稱呼？','他小時候叫福松，讀書時叫鄭森。明國皇帝賜他姓朱、名成功，身邊的人尊稱他「國姓爺」。荷蘭人照閩南語的聲音拼成 Koxinga。',book+'3')+
    shelf('同一件事，為什麼有人說「開臺」？','這是從漢人的角度說。原住民族早就在這裡生活；從荷蘭東印度公司的角度，這件事是失去在大員的據點。',book+'3、4')+'<p class="related"><a href="koxinga-faces.html#words">比較「開臺」「復臺」「來臺」的說法</a></p>'});
  const light=choices(p.find('.stations'),brief,i=>choose(i));
  const chooseTerm=choices(p.find('.terms'),terms.map(t=>t[0]),i=>{term=i;chooseTerm(i);update();p.paint();});
  const chooseMode=choices(p.find('.switcher'),['查地方故事','比事件用詞'],i=>{
    mode=i;chooseMode(i);p.find('.stations').hidden=!!i;p.find('.reveal').hidden=!!i;p.find('.terms').hidden=!i;
    p.find('.map-strip>span').textContent=i?'同一件事 · 從不同人的位置看':'點選地點，查對故事和紀錄';
    update();p.paint();
  });
  function choose(i){cur=i;light(i);update();p.paint();}
  function update(){
    if(mode){const [word,speaker,text,src]=terms[term];p.caption(speaker,'「'+word+'」',text,src);return;}
    const e=LG[cur],open=opened.has(cur);
    p.find('.reveal').innerHTML=icon(open?'book':'inspect')+(open?'再讀一次故事':'翻開史料線索');
    p.find('.reveal').setAttribute('aria-expanded',String(open));
    p.caption(open?'查對結果':'地方故事',open?(e.ans==='f'?'有紀錄可查':'民間傳說'):brief[cur],
      open?e.why:e.story,source);
  }
  p.find('.reveal').onclick=()=>{if(opened.has(cur))opened.delete(cur);else opened.add(cur);update();p.paint();};
  p.onDraw(()=>{
    if(mode){
      const m=Cartography.chart(p.svg,[120.091,120.231,22.982,23.072],{local:true,padX:20,padY:25});m.imageMap('tjOld');
      m.mark([120.1603,23.0016],'大員・「'+terms[term][0]+'」',{active:true,shape:'fort',priority:2});
      m.mark([120.2025,22.9975],'赤崁',{shape:'fort'});m.settleLabels();return;
    }
    const m=Cartography.chart(p.svg,[119.25,122.2,22.4,25.47],{relief:true,padY:25});
    if(opened.has(cur)&&LG[cur].ans==='f')m.route([[119.6,23.57],[119.81,23.43],[120.02,23.18],[120.117,23.0555]]);
    LG.forEach((e,j)=>m.mark([e.lo,e.la],brief[j],{active:j===cur,priority:j===cur?2:0,action:()=>choose(j),
      color:opened.has(j)?(e.ans==='f'?'#a4dfc8':'#e7adce'):Cartography.gold}));
    m.water([119.5,24.6],'臺灣海峽');m.settleLabels();
  });
  update();
})();
(()=>{
  const {make,shelf,book}=Atlas;
  const sites=[
    ['海佃國小',[120.2004,23.0277],'今天的學校，當年的內海','今天的海佃國小位在安南區。四百年前，學校所在的地方還是內海。河流帶來的泥沙慢慢堆積，1823 年的大風雨後，大片水域變成了陸地。','康軒版五上社會第四單元 p.90；原頁台江內海古今地形示意'],
    ['安平古堡',[120.1603,23.0016],'大員怎麼變成安平？','西拉雅人住在這一帶。荷蘭人在大員沙洲上建了熱蘭遮城。1662 年，國姓爺把城改叫「安平鎮」，安平這個名字就留了下來。',book+'2、4'],
    ['赤崁樓',[120.2025,22.9975],'赤崁以前在水邊','普羅民遮城在古內海的東岸，就是今天赤崁樓的位置。清國後來在這一帶設臺灣府，臺南也有了「府城」這個稱呼。',book+'2、4、第三篇 1'],
    ['鹿耳門',[120.117,23.0555],'沙洲間留了一條水道','站在古海岸看，西邊是一串沙洲，沙洲間有水道。1661 年，鄭成功的船隊從鹿耳門進入台江內海。',book+'3；康軒版五上社會第四單元 p.90、93']
  ];
  const p=make('taijiang',{area:'與今天的海岸對照',key:'左側約四百年前 · 右側今天',
    controls:'<div class="stations" role="group" aria-label="觀察地點"></div>',
    reading:shelf('打狗為什麼成了高雄？','打狗來自馬卡道族的地名。1920 年，日本總督府把打狗改名高雄。「高雄」的日語讀音 Takao，和打狗的聲音很像。','<a href="https://www.nippon.com/hk/japan-topics/g01040/">nippon.com〈從打狗到高雄〉</a>')+
      shelf('雞籠和基隆是同一個地方嗎？','1626 年西班牙人在雞籠建立據點。荷蘭人 1664 年回到雞籠，1668 年離開。1875 年，清國把雞籠改寫成發音相近的「基隆」。','<a href="https://en.wikipedia.org/wiki/Keelung">英文維基百科〈Keelung〉</a>')});
  let index=0,f=.54,clip,map;
  p.field.classList.add('compare');
  p.field.insertAdjacentHTML('beforeend','<span class="epoch ancient">約四百年前</span><span class="epoch today">今天</span><button class="curtain" type="button" role="slider" aria-label="古海岸覆蓋比例" aria-valuemin="0" aria-valuemax="100"><span>'+Atlas.icon('prev')+Atlas.icon('next')+'</span></button>');
  const handle=p.find('.curtain');
  function divide(v){
    f=Math.max(0,Math.min(1,v));if(clip)clip.setAttribute('width',map.w*f);
    handle.style.left=(f*100)+'%';
    handle.setAttribute('aria-valuenow',Math.round(f*100));
    handle.setAttribute('aria-valuetext','古圖佔 '+Math.round(f*100)+'%');
    p.find('.ancient').hidden=map&&map.w*f<96;p.find('.today').hidden=map&&map.w*(1-f)<72;
  }
  function caption(){const [name,,title,body,source]=sites[index];p.caption('觀察地點・'+name,title,body,source);}
  const light=Atlas.choices(p.find('.stations'),sites.map(v=>v[0]),i=>{
    index=i;light(i);p.paint();caption();
  });
  p.onDraw(()=>{
    map=Cartography.chart(p.svg,[120.091,120.231,22.982,23.072],{local:true,padX:20,padY:25});
    map.imageMap('tjNow');
    const cp=Cartography.node('clipPath',{id:'old-water'},map.defs);
    clip=Cartography.node('rect',{height:map.h},cp);
    const old=Cartography.node('g',{'clip-path':'url(#old-water)'},map.geo);
    map.imageMap('tjOld',old);
    const [x,y]=map.P([120.18,23.012]);
    Cartography.word(old,x,y,'台江內海',{class:'old-water','text-anchor':'middle'});
    sites.forEach(([n,xy],i)=>map.mark(xy,n,{active:i===index,priority:i===index?2:0,shape:i===1||i===2?'fort':'port'}));
    map.reservation(0,0,100,35);map.reservation(map.w-75,0,75,35);
    map.settleLabels();divide(f);
  });
  let pointer=null;
  function move(e){const r=p.field.getBoundingClientRect();divide((e.clientX-r.left)/r.width);}
  p.field.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;pointer=e.pointerId;p.field.setPointerCapture(pointer);move(e);};
  p.field.onpointermove=e=>{if(e.pointerId===pointer)move(e);};
  p.field.onlostpointercapture=()=>{pointer=null;};
  handle.onkeydown=e=>{const v={ArrowLeft:f-.025,ArrowRight:f+.025,Home:0,End:1,PageDown:f-.1,PageUp:f+.1}[e.key];
    if(v!==undefined){e.preventDefault();e.stopPropagation();divide(v);}};
  caption();
})();
