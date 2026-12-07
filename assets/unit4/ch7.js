/* 第四單元第七章：地名裡的四百年。
   7-1 台江內海（assets/unit4/old-taijiang.js，沒有改）、7-2 一個地方換了幾個名字（新）、
   7-3 地名裡的大航海時代（原 old-names.js，拿掉和「從地名找回鄭氏的兵營」重複的屯墾分頁）。
   出處寫在畫面上；書的原文不放進專案。 */

/* =========================================================
   7-2 一個地方，四百年換了幾個名字
   ========================================================= */
(function(){
const S2='周婉窈《少年臺灣史》第二篇 2',S4='周婉窈《少年臺灣史》第二篇 4',
  NP='<a href="https://www.nippon.com/hk/japan-topics/g01040/" target="_blank" rel="noopener">nippon.com〈從打狗到高雄〉</a>',
  KL='<a href="https://en.wikipedia.org/wiki/Keelung" target="_blank" rel="noopener">英文維基百科〈Keelung〉</a>';
// 取名的人：顏色＋文字一起標
const WHO={na:['原住民族',NA],nl:['荷蘭人',NL],es:['西班牙人',ES],zh:['鄭氏',ZH],qg:['清國',QG],jp:['日本',"#5E5E5E"],un:['說法不一',"#9aa8ab"]};
const Y0=1600,Y1=2026;
const PL={
 anping:{n:'大員 → 安平',seg:[[1600,1624,'大員','na'],[1624,1662,'大員・熱蘭遮城','nl'],[1662,2026,'安平','zh']],
  steps:[
   {y:'1624 年以前',w:'大員',who:'na',x:'西拉雅人住在這一帶，這裡的名字唸起來像 Tayouan，漢人寫成「大員」。',src:S4},
   {y:'1624 年',w:'大員、熱蘭遮城',who:'nl',x:'荷蘭人在這裡蓋了熱蘭遮城，城外規劃了「大員市鎮」。他們照當地的發音，把這裡寫成 Taiouan。',src:S2},
   {y:'1662 年',w:'安平鎮',who:'zh',x:'荷蘭人投降以後，國姓爺把熱蘭遮城改叫「安平鎮」。鄭家在福建住的地方叫安平，這個地名就搬到了臺灣。「鎮」是軍隊駐守的單位，不是市鎮。',src:S4},
   {y:'今天',w:'臺南市安平區',who:'zh',x:'「大員」不再用了，「安平」一直用到今天。',src:S4}]},
 tainan:{n:'赤崁 → 臺南',seg:[[1600,1653,'赤崁','na'],[1653,1661,'普羅民遮城','nl'],[1661,1684,'東都・東寧','zh'],[1684,1887,'臺灣府','qg'],[1887,2026,'臺南','qg']],
  steps:[
   {y:'1653 年以前',w:'赤崁',who:'na',x:'大員對岸的赤崁，原本是西拉雅人的地方。荷蘭人招漢人來種田以後，這裡變成熱鬧的街市。',src:S2},
   {y:'1653 年',w:'普羅民遮城',who:'nl',x:'郭懷一事件後，荷蘭人在赤崁街北邊蓋了普羅民遮城，用來看管漢人，也是地方官辦公的地方。今天赤崁樓的位置就在這裡。',src:'周婉窈《少年臺灣史》第二篇 2、4'},
   {y:'1661 年',w:'東都、承天府',who:'zh',x:'國姓爺拿下普羅民遮城，把這裡叫「東都明京」，設了承天府。從此以後，臺灣的中心從大員搬到赤崁。',src:S4},
   {y:'後來',w:'東寧',who:'zh',x:'鄭氏政權後來把「東都」改叫「東寧」，所以後人也把鄭氏政權叫做「東寧王國」。',src:'李文成《上癮臺灣史》第 1 章'},
   {y:'1684 年',w:'臺灣府（府城）',who:'qg',x:'清國打敗鄭氏，把臺灣放進版圖，在這裡設臺灣府。有兩百多年，這裡都是臺灣最重要的城市，所以很多臺南人到今天還驕傲地說自己來自「府城」。',src:'周婉窈《少年臺灣史》第二篇 4、第三篇 1'},
   {y:'1887 年',w:'臺南府',who:'qg',x:'臺灣獨立成為一個省，「臺灣府」搬到中部，原來的臺灣府改叫「臺南府」。在那之前的兩百年，「臺灣人」指的就是住在今天臺南一帶的人。',src:'周婉窈《少年臺灣史》第三篇 8（小事典〈清領時期，誰是「臺灣人」？〉）'}]},
 takau:{n:'打狗 → 高雄',seg:[[1600,1920,'打狗','na'],[1920,2026,'高雄','jp']],
  steps:[
   {y:'很早以前',w:'打狗',who:'na',x:'「打狗」和狗沒有關係。這是當地馬卡道族的地名，漢人照閩南語的聲音寫成「打狗」。',src:NP},
   {y:'1920 年',w:'高雄',who:'jp',x:'日本統治時，臺灣總督府重新劃分行政區，把打狗改成「高雄」。「高雄」用日語唸是 Takao，和打狗的聲音很像；日本京都也有一座有名的高雄山。總督府沒有公開說為什麼選這兩個字。',src:NP}]},
 kelang:{n:'雞籠 → 基隆',seg:[[1600,1875,'雞籠','un'],[1875,2026,'基隆','qg']],
  steps:[
   {y:'很早以前',w:'雞籠',who:'un',x:'「雞籠」怎麼來的，有好幾種說法：有人說附近的山長得像雞籠，也有人說是漢人照著原住民族「凱達格蘭」的聲音寫的。',src:KL},
   {y:'1626 年',w:'至聖三位一體',who:'es',x:'西班牙人來到這裡，把港口取名「至聖三位一體」（Santísima Trinidad），在和平島蓋了聖薩爾瓦多城。這個名字沒有留下來。',src:KL},
   {y:'1642、1664 年',w:'雞籠',who:'nl',x:'1642 年荷蘭人趕走西班牙人；1662 年熱蘭遮城投降以後，荷蘭人在 1664 年又回到雞籠，一直待到 1668 年才離開。',src:KL},
   {y:'1875 年',w:'基隆',who:'qg',x:'清國把「雞籠」改成發音相近的「基隆」，取「基地昌隆」的好意思。',src:KL}]}};
let cur='anping';
function draw(){const P=PL[cur];
  $$('#rnTabs [data-p]').forEach(b=>b.setAttribute('aria-selected',b.dataset.p===cur));
  const X=y=>((y-Y0)/(Y1-Y0)*100).toFixed(2);
  $('#rnStrip').innerHTML=`<div class="rn-bar">${P.seg.map(([a,b,n,w])=>`<div class="rn-seg" style="left:${X(a)}%;width:${(X(b)-X(a)).toFixed(2)}%;--c:${WHO[w][1]}">${X(b)-X(a)>=9?`<b>${n}</b>`:''}</div>`).join('')}</div>
   <div class="rn-axis" aria-hidden="true">${[1600,1700,1800,1900,2000].map(y=>`<span style="left:${X(y)}%">${y}</span>`).join('')}</div>`;
  const used=[...new Set(P.steps.map(s=>s.who))];
  $('#rnKey').innerHTML=used.map(w=>`<span><i style="background:${WHO[w][1]}"></i>${WHO[w][0]}取的名字</span>`).join('');
  $('#rnSteps').innerHTML=P.steps.map(s=>`<li><span class="rn-y">${s.y}</span><div><h3>${s.w}<span class="rn-who" style="--c:${WHO[s.who][1]}">${WHO[s.who][0]}</span></h3><p>${s.x}</p><p class="note rn-src">出處：${s.src}</p></div></li>`).join('');}
Object.values(PL).forEach(p=>p.steps.forEach(x=>window.cite&&window.cite('#renames',x.src)));
$('#rnTabs').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;cur=b.dataset.p;draw();});
draw();
})();

/* =========================================================
   7-3 地名裡的大航海時代（原 old-names.js）
   ========================================================= */
(function(){
/* =========================================================
   8. place names
   ========================================================= */
(function(){let declT=null;const nm=reliefMap('#nameSvg',{crop:[119.3,122.1,21.85,25.4],maxZoom:12,onZoom:()=>{cancelAnimationFrame(declT);declT=requestAnimationFrame(declutter);}});zoomButtons($('#nameBox'),nm);
  const NM={
   red:{col:'#c2185b',fly:null,quiz:true,intro:`<h3>「紅毛」真的是荷蘭人嗎？</h3><p>歐洲人的頭髮大多是紅褐色或金色，以前的漢人就叫他們「紅毛」。可是，名字裡有「紅毛」，就一定和荷蘭人有關嗎？每個地方先猜猜看：</p><p class="nm-key"><span class="v doc">有紀錄證明</span><span class="v leg">只是相傳</span><span class="v no">其實沒關係</span></p>`,
    pts:[['紅毛城',121.433,25.175,'l','新北市淡水區','西班牙人 1628 年在這裡蓋了聖多明哥城。荷蘭人趕走西班牙人以後，1644 年重建，取名聖安東尼奧城，漢人就叫它紅毛城。1867 年起英國人租用這裡，旁邊的紅磚建築是英國人蓋的。','doc'],
     ['赤崁樓（紅毛樓）',120.2025,22.9975,'r','臺南市中西區','赤崁樓的原址是荷蘭人 1653 年蓋的普羅民遮城，以前的人也叫它「紅毛樓」。現在還留著普羅民遮城的部分磚牆。','doc'],
     ['風櫃尾紅毛城',119.555,23.540,'b','澎湖縣馬公市','1622 年荷蘭人第一次來到澎湖，在風櫃尾的蛇頭山蓋了城堡，被叫做紅毛城。1624 年被明帝國的軍隊趕走，荷蘭人才轉往臺灣。據說他們還把石材拆下來，運到大員蓋城。','doc'],
     ['紅毛井（蘭井）',120.452,23.481,'t','嘉義市東區','相傳荷蘭人約 1637 年後來到諸羅山社，為了生活挖了這口井，漢人叫它紅毛井，後來改名「蘭井」。這是地方上流傳的說法，課本也用「相傳」來說明。','leg'],
     ['紅毛埤（今蘭潭）',120.480,23.468,'r','嘉義市東區','地方上的說法是：荷蘭人在這裡築堤存水來灌溉，所以叫紅毛埤。日本時代的地圖上，這裡已經乾掉變成農田。1944 年在原址蓋了蘭潭水庫。','leg'],
     ['紅毛路',120.240,23.570,'l','雲林縣水林鄉','傳說和荷蘭人在這裡進出有關。附近農田裡有一口七角井，推測是荷蘭時期挖的，到今天水還很清澈。','leg'],
     ['紅毛港（高雄）',120.300,22.548,'r','高雄市小港區','一位法國領事在 1880 年寫的書裡說，荷蘭人曾經到過旗津一帶的潟湖。也有人說，荷蘭人被鄭成功打敗後，曾經退到這裡。說法很多，還不能確定。','leg'],
     ['紅毛港（新竹）',120.975,24.905,'l','新竹縣新豐鄉','日本時代的《新竹廳志》說，荷蘭人和鄭氏的船曾經停在這裡補給。也有人說，最早是西班牙人在用這個港。這裡的「紅毛」到底是誰，說法不一樣。','leg'],
     ['紅毛塗（水泥）',null,null,null,'不是地名，是生活用語','閩南語把水泥叫「紅毛塗」，客家語叫「紅毛泥」。可是水泥是十九世紀英國人發明的，荷蘭人在臺灣的時候，世界上還沒有水泥。以前的人把歐洲來的外國人都叫「紅毛番」，所以歐洲人做的水泥就叫紅毛塗。','no']]},
   nl:{col:NL,fly:null,intro:`<h3>荷蘭人留下的</h3><p>荷蘭人在臺灣南部經營了 38 年，引進了動植物，也留下了城堡、文字和地名。</p><div class="bring"><div><b>黃牛</b><span>漢人用牛耕田、做粗重的工作。</span></div><div><b>豌豆（荷蘭豆）</b><span>荷蘭人引進，所以叫荷蘭豆。</span></div><div><b>蓮霧、芒果</b><span>也是荷蘭人引進的。</span></div><div><b>羅馬字</b><span>用羅馬字母拼寫原住民語言。</span></div></div>`,
    pts:[['熱蘭遮城（安平古堡）',120.1603,23.0016,'l','臺南市安平區','1624 年荷蘭人登陸後蓋的第一座城叫奧倫尼亞城，1627 年改名熱蘭遮城。1662 年鄭成功改稱安平鎮，現在叫安平古堡，城裡還留著荷蘭時代的磚牆。'],
     ['普羅民遮城（赤崁樓）',120.2025,22.9975,'r','臺南市中西區','郭懷一事件後，荷蘭人在 1653 年蓋了普羅民遮城。荷蘭人招募漢人在赤崁一帶種稻米和甘蔗，還引進黃牛來耕田。'],
     ['新港社',120.290,23.068,'r','今臺南市新市區','荷蘭傳教士在西拉雅族的新港社蓋教堂和學校，用羅馬字母拼寫西拉雅語。後來原住民用這種文字和漢人簽土地契約，叫做「新港文書」，一直用到清帝國時期。'],
     ['麻豆社',120.248,23.181,'l','今臺南市麻豆區','西拉雅族的大社之一。荷蘭人在這裡，以及附近的蕭壠社（今佳里）、目加溜灣社（今善化）設教堂和學校，傳播基督教。'],
     ['富貴角',121.537,25.297,'r','新北市石門區','臺灣最北端的岬角。荷蘭人把這裡叫做「Hoek」（岬角的意思），閩南語唸起來像「富貴」，就變成了富貴角。']]},
   es:{col:ES,fly:[121.62,25.1,4],intro:`<h3>西班牙人留下的</h3><p>西班牙人 1626 年到 1642 年在臺灣北部，蓋城堡、做生意，也蓋教堂傳播天主教。他們用西班牙語取的名字，有些一直留到今天。</p>`,
    pts:[['三貂角',121.95,25.01,'b','新北市貢寮區','1626 年 5 月，西班牙艦隊第一次登陸臺灣就在這附近，取名「Santiago」（聖地牙哥）。漢人照著發音寫，就變成「三貂角」。'],
     ['雞籠港（基隆）',121.742,25.13,'l','基隆市','西班牙人把雞籠港取名為「至聖三位一體」（Santísima Trinidad）。港灣又深又安全，他們就在這裡建立據點。'],
     ['聖薩爾瓦多城',121.762,25.162,'t','基隆市和平島（以前叫社寮島）','1626 年西班牙人蓋的城堡，守著雞籠港的入口。1642 年荷蘭人北上攻下這裡，趕走了西班牙人。'],
     ['諸聖教堂遺址',121.775,25.154,'r','基隆市和平島','西班牙人為了傳播天主教，在聖薩爾瓦多城附近蓋了諸聖教堂。考古學家在和平島找到了教堂的遺址。'],
     ['聖多明哥城（紅毛城）',121.433,25.175,'b','新北市淡水區','1628 年西班牙人在淡水河口北岸的山丘上蓋的城堡。後來荷蘭人重建，改名聖安東尼奧城，漢人叫它紅毛城；1867 年英國人租用。一座城換過好幾個名字。']]}};
  const VL={doc:'有紀錄證明',leg:'只是相傳',no:'其實沒關係'};
  let tab='red',ms=[],sel=null;const ans={};
  function declutter(){const boxes=[];const order=ms.map((m,i)=>i).filter(i=>ms[i]).sort((a,b)=>(b===sel)-(a===sel));
    order.forEach(i=>{const t=ms[i].select('text');if(t.empty())return;t.style('display',null);const r=t.node().getBoundingClientRect(),d=ms[i].select('circle.dot').node().getBoundingClientRect();
      const sb=nm.svg.node().getBoundingClientRect();if(!r.width)return;if(r.left<sb.left||r.right>sb.right||r.top<sb.top||r.bottom>sb.bottom){t.style('display','none');return;}const hit=boxes.some(b=>!(r.right<b.left||r.left>b.right||r.bottom<b.top||r.top>b.bottom));if(hit&&i!==sel)t.style('display','none');else boxes.push(r);boxes.push(d);});}
  function draw(){ms.forEach(m=>m&&m.remove());const T=NM[tab];sel=null;
    ms=T.pts.map((p,i)=>p[1]==null?null:marker(nm,p[1],p[2],{label:p[0],color:T.col,r:7,side:p[3],onClick:()=>pick(i,false)}));
    $('#nmIntro').innerHTML=T.intro;chips();$('#nmDetail').innerHTML='<p class="hint-line">點地圖上的地名，或上面的按鈕。</p>';
    $$('#nameTabs [data-n]').forEach(b=>b.setAttribute('aria-selected',b.dataset.n===tab));
    if(T.fly)nm.flyTo(...T.fly);else nm.home();setTimeout(declutter,760);}
  function chips(){const T=NM[tab];$('#nmChips').innerHTML=T.pts.map((p,i)=>{const a=ans[tab+i];return `<button data-i="${i}" class="${i===sel?'on ':''}${p[6]===true?'trap ':''}${a?(a.ok?'ok':'bad'):''}">${p[0]}</button>`;}).join('')+(T.quiz?`<span class="nm-score">${score()}</span>`:'');}
  function score(){const T=NM[tab];const k=T.pts.map((p,i)=>ans[tab+i]).filter(Boolean);return k.length?`猜對 ${k.filter(x=>x.ok).length} / ${T.pts.length}`:'';}
  function pick(i,fly){sel=i;const T=NM[tab],p=T.pts[i];ms.forEach((m,k)=>m&&m.classed('sel',k===i));chips();
    let h=`<div class="nm-d"><h3>${p[0]}</h3><div class="meta">${p[4]}</div>`;
    if(T.quiz&&!ans[tab+i])h+=`<p style="margin-top:10px;font-weight:700">你覺得這個「紅毛」和荷蘭人的關係是？</p><div class="nm-guess">${Object.entries(VL).map(([k,v])=>`<button class="v ${k}" data-v="${k}">${v}</button>`).join('')}</div>`;
    else{if(T.quiz){const a=ans[tab+i];h+=`<p class="nm-verdict"><span class="v ${p[6]}">${VL[p[6]]}</span>${a.ok?'<b style="color:var(--leaf)">你猜對了！</b>':'<b style="color:var(--typhoon)">你猜的是「'+VL[a.v]+'」。</b>'}</p>`;}
      h+=`<p>${p[5]}</p>`;if(p[6]===true)h+='<p class="note">地名裡有「營」「鎮」「將軍」這些字，不一定都是鄭氏軍隊留下的，要查資料才知道。</p>';}
    $('#nmDetail').innerHTML=h+'</div>';
    if(T.quiz&&T.pts.every((q,k)=>ans[tab+k]))$('#nmDetail').innerHTML+='<div class="qbox"><b>想一想</b>用「紅毛」命名的東西，一定和荷蘭人有關嗎？為什麼「相傳」的說法也要查證？</div>';
    if(fly&&p[1]!=null)nm.flyTo(p[1],p[2],Math.max(nm.k(),tab==='es'?6:4.5));setTimeout(declutter,fly?760:0);}
  $('#nmDetail').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b||sel==null)return;const p=NM[tab].pts[sel];ans[tab+sel]={v:b.dataset.v,ok:b.dataset.v===p[6]};
    if(ms[sel])ms[sel].select('circle.dot').attr('fill',{doc:'#0072B2',leg:'#E69F00',no:'#8a969c'}[p[6]]);pick(sel,false);});
  $('#nmChips').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)pick(+b.dataset.i,true);});
  $('#nameTabs').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b){tab=b.dataset.n;draw();}});
  draw();})();

})();
