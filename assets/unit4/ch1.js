/* 第四單元第一章：世界為什麼來到東亞？
   前情提要（before）和海上強權（powers）從舊的 unit4.html 搬來；海上強權拿掉排順序遊戲（2026-12-03）。
   新的小單元「大明關上了海門」（seaban）在最下面。 */
/* ---- 前情提要 ---- */
(function(){

/* =========================================================
   0. 前情提要：大航海時代以前與以後
   ========================================================= */
(()=>{
const bproj=d3.geoNaturalEarth1().rotate([-30,0]).fitExtent([[14,14],[946,560]],{type:'MultiPoint',coordinates:[[-150,62],[205,62],[-150,-52],[205,-52]]});
const bm=flatMap('#bfSvg',LANDS.world,bproj);zoomButtons($('#bfBox'),bm);
const bl=bm.g.append('g'),legL=bm.g.append('g');
const COL={silk:'#E69F00',sea:'#0072B2',dias:'#CC79A7',col:'#D55E00',gama:'#009E73',mag:'#7a3f8f',am:'#D55E00',eu:'#0072B2',af:'#5E5E5E',ag:'#8a8a8a'};
/* 航線用共用的 api.route：一段一段畫出來，船（陸路用箭頭）跟著走 */
const line=(pts,k,dash,delay=0,head='ship')=>bm.route(pts,{layer:bl,color:COL[k],dash,delay,head,dur:1700});
const pin=(lon,lat,label,c,side)=>marker(bm,lon,lat,{label,color:c,r:5,side}).classed('bfmk',true);
const P={xian:[108.9,34.3],dun:[94.7,40.1],sam:[66.97,39.65],bag:[44.4,33.3],con:[28.98,41.0],ven:[12.3,45.4],mol:[127.5,-0.8],mal:[102.25,2.2],cal:[75.8,11.25],aden:[45.0,12.8],alex:[29.9,31.2],lis:[-9.14,38.7],cape:[18.5,-34.4],sev:[-6,37.4],bah:[-74.5,24.1],man:[120.98,14.6],aca:[-99.9,16.85],potosi:[-65.75,-19.6]};
const ROUTE={
 silk:[P.xian,P.dun,P.sam,P.bag,P.con,P.ven],
 sea:[P.mol,P.mal,[90,5],P.cal,[60,14],P.aden,[38.5,20],[33.5,28],P.alex,[20,35],P.ven],
 dias:[P.lis,[-18,28],[-22,10],[-5,-2],[6,-16],[14,-30],P.cape],
 gama:[P.lis,[-18,28],[-24,8],[-22,-18],[10,-38],[30,-36],[40.6,-15.1],[40.1,-3.2],[58,6],P.cal],
 col:[[-6.9,37.2],[-15.5,28.1],[-40,26],P.bah],
 mag:[P.sev,[-20,10],[-35,-10],[-43,-23],[-58,-40],[-68,-53],[-78,-45],[-100,-25],[-140,-10],[175,8],[144.8,13.4],[123.9,10.3],P.mol,[110,-10],[80,-25],[40,-36],P.cape,[-5,-10],[-20,10],P.sev]};
const clear=()=>{bl.selectAll('*').remove();legL.selectAll('*').remove();bm.svg.selectAll('.bfmk').remove();};

const CHAIN=[['摩鹿加群島的農民',P.mol,'採下丁香，曬乾。'],['麻六甲的商人',P.mal,'用船運到麻六甲海峽的大港口。'],['印度的商人',P.cal,'在印度西岸轉手。'],['阿拉伯商人',P.aden,'渡過阿拉伯海，進入紅海。'],['埃及的商人',P.alex,'用駱駝運到地中海邊的亞歷山卓。'],['威尼斯商人',P.ven,'運過地中海，賣給歐洲各地。']];
let ci=0;
const T={
 old:{draw(){line(ROUTE.silk,'silk',false,0,'arrow');line(ROUTE.sea,'sea',false,300);
   [['長安',P.xian,'r'],['撒馬爾罕',P.sam,'t'],['君士坦丁堡',P.con,'t'],['威尼斯',P.ven,'l']].forEach(([n,p,s])=>pin(p[0],p[1],n,COL.silk,s));
   [['摩鹿加群島',P.mol,'r'],['麻六甲',P.mal,'b'],['卡利卡特',P.cal,'b'],['亞丁',P.aden,'b'],['亞歷山卓',P.alex,'l']].forEach(([n,p,s])=>pin(p[0],p[1],n,COL.sea,s));
   $('#bfSub').innerHTML=`<span class="bf-k"><i style="background:${COL.silk}"></i>絲路（陸路）</span><span class="bf-k"><i style="background:${COL.sea}"></i>香料之路（海路）</span>`;},
  card(){const step=CHAIN[ci];return `<h3>一包丁香的長途旅行</h3>
   <p>500 多年前，歐洲人想要亞洲的<b>香料</b>（胡椒、丁香、肉豆蔻）、<b>絲綢</b>和<b>瓷器</b>。這些東西要靠陸上的<b>絲路</b>，或海上的<b>香料之路</b>，一站一站轉手運到歐洲。</p>
   <ol class="bf-chain">${CHAIN.map((c,i)=>`<li class="${i<ci?'done':i===ci?'on':''}"><b>${c[0]}</b>${i<=ci?`<span>${c[2]}</span>`:''}</li>`).join('')}</ol>
   <div class="bf-price"><span>同一包丁香，到這一站的價錢大約是一開始的</span><b>${[1,2,4,8,16,30][ci]} 倍</b><small>（每轉手一次，就要多付運費、稅金和商人的利潤）</small></div>
   <button class="tr-go" id="bfNext" type="button">${ci<CHAIN.length-1?'交給下一站':'再看一次'}</button>
   ${ci===CHAIN.length-1?`<div class="qbox"><b>想一想</b>如果你是歐洲的商人，不想讓這麼多人賺走價差，你會怎麼做？按上面的「② 為什麼要出海」看看答案。</div>`:''}`;},
  after(){bm.svg.selectAll('.bf-cur').remove();legL.selectAll('*').remove();const p=CHAIN[ci][1];
   /* 這一包丁香剛走完的那一段：橘色的船從上一站開到這一站 */
   if(ci>0){const a=ROUTE.sea.indexOf(CHAIN[ci-1][1]),b=ROUTE.sea.indexOf(p);bm.route(ROUTE.sea.slice(a,b+1),{layer:legL,color:'#D55E00',head:'ship',width:4.6,dur:1000});}
   const m=bm.pin(p[0],p[1]).attr('class','zs bf-cur bfmk');m.append('circle').attr('class','bf-halo').attr('r',15);m.append('text').attr('class','bf-x').attr('y',-24).attr('text-anchor','middle').text([1,2,4,8,16,30][ci]+' 倍');
   $('#bfNext').onclick=()=>{ci=ci<CHAIN.length-1?ci+1:0;$('#bfCard').innerHTML=T.old.card();T.old.after();};}},
 why:{draw(){pin(P.con[0],P.con[1],'君士坦丁堡（1453）','#5E5E5E','t');pin(P.lis[0],P.lis[1],'里斯本（葡萄牙）','#5E5E5E','l');pin(P.sev[0],P.sev[1],'塞維亞（西班牙）','#5E5E5E','b');$('#bfSub').innerHTML='';},
  card(){return `<h3>為什麼要冒險出海？</h3>
   <div class="bf-why"><p><b><span class="cb" style="--cb:#C79100">錢</span>香料太貴了</b>經過一層又一層的商人，香料到了歐洲貴得不得了。</p>
   <p><b><span class="cb" style="--cb:#B2182B">擋</span>東邊的路被擋住</b>1453 年，鄂圖曼帝國攻下君士坦丁堡，控制了東地中海的要道，歐洲人很難自己往東走。</p>
   <p><b><span class="cb" style="--cb:#0072B2">船</span>有了新的船和工具</b>更適合遠洋的帆船、指南針（羅盤）和測量星星位置的儀器，讓船可以離開海岸，開到大海中間。</p>
   <p><b><span class="cb" style="--cb:#7a3f8f">金</span>想找黃金、香料，也想傳教</b>國王和商人想賺錢，教會想把天主教傳到世界各地。</p></div>
   <p>最先出發的是<b>葡萄牙</b>和<b>西班牙</b>。按下面的航線看看他們怎麼走：</p>
   <div class="bf-voy" id="bfVoy">${[['dias','1488','迪亞士'],['col','1492','哥倫布'],['gama','1498','達伽馬'],['mag','1519–1522','麥哲倫船隊']].map(([k,y,n])=>`<button type="button" data-v="${k}"><i style="background:${COL[k]}"></i><b>${y}</b>${n}</button>`).join('')}</div>
   <div id="bfVoyTxt" class="bf-voytxt"></div>`;},
  after(){const TXT={dias:'葡萄牙的<b>迪亞士</b>沿著非洲西岸一路往南，繞過非洲最南端的<b>好望角</b>，證明可以從大西洋開進印度洋。',
    col:'替西班牙出航的<b>哥倫布</b>以為往西開就能到亞洲，結果抵達了<b>美洲</b>旁邊的島嶼。歐洲人從此知道有一塊「新大陸」。',
    gama:'葡萄牙的<b>達伽馬</b>繞過好望角，在非洲東岸找到領航員，橫越印度洋，抵達<b>印度的卡利卡特</b>。歐洲人終於可以自己開船到亞洲買香料。',
    mag:'<b>麥哲倫</b>帶著西班牙船隊往西出發，穿過南美洲南端的海峽，橫越太平洋到菲律賓。麥哲倫在菲律賓戰死，剩下的船員在 1522 年回到西班牙，完成第一次<b>環繞地球一圈</b>的航行。'};
   $('#bfVoy').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;$$('#bfVoy button').forEach(x=>x.classList.toggle('sel',x===b));bl.selectAll('*').remove();line(ROUTE[b.dataset.v],b.dataset.v,false);$('#bfVoyTxt').innerHTML=TXT[b.dataset.v]+(b.dataset.v==='gama'?' <span class="note">之後，荷蘭人和英國人也跟著這條路來到亞洲，1624 年荷蘭人來到臺灣。</span>':'');};
   $('#bfVoy [data-v="gama"]').click();}},
 change:{draw(){line([P.potosi,[-80,-8],P.aca,[-140,15],[165,13],P.man],'ag',false);line([P.man,[117,20],[118.1,24.5]],'ag',false,900);
   line([[-70,10],[-40,30],[-10,40]],'am',false,200);line([[-10,35],[-40,22],[-65,12]],'eu',false,500);line([[5,4],[-30,-5],[-38,-10]],'af',false,800);
   [['波托西銀礦',P.potosi,'l'],['阿卡普科',P.aca,'l'],['馬尼拉',P.man,'r']].forEach(([n,p,s])=>pin(p[0],p[1],n,'#8a6d00',s));
   $('#bfSub').innerHTML=`<span class="bf-k"><i style="background:${COL.ag}"></i>美洲白銀經馬尼拉到中國</span><span class="bf-k"><i style="background:${COL.am}"></i>美洲的作物到舊大陸</span><span class="bf-k"><i style="background:${COL.eu}"></i>歐洲的牲畜、作物和疾病到美洲</span><span class="bf-k"><i style="background:${COL.af}"></i>非洲人被賣到美洲當奴隸</span>`;},
  card(){return `<h3>世界連在一起了</h3>
   <p>大航海以後，各大洲的人、物產和疾病開始大量交流，這叫做<b>哥倫布大交換</b>：</p>
   <ul class="bf-list"><li><span class="cb" style="--cb:#4f8a4a">食</span>美洲的<b>番薯、玉米、辣椒、番茄、花生</b>傳到歐洲和亞洲。1593 年，福建商人陳振龍從菲律賓帶回番薯藤，後來番薯也成了臺灣人的重要糧食。</li>
   <li><span class="cb" style="--cb:#5E5E5E">銀</span>1565 年起，西班牙的<b>大帆船</b>把美洲挖到的<b>白銀</b>運到馬尼拉，換中國的絲綢和瓷器，白銀大量流進中國。</li>
   <li><span class="cb" style="--cb:#B2182B">病</span>歐洲人把馬、牛、小麥帶到美洲，也帶去了<b>天花</b>等傳染病，美洲原住民因此大量死亡。</li>
   <li><span class="cb" style="--cb:#8c2f39">奴</span>歐洲人在美洲開墾大農場，從非洲抓了很多人，<b>賣到美洲當奴隸</b>。</li></ul>
   <div class="qbox"><b>小活動：餐桌上的大航海</b>下面這些食物，哪些原本是<strong>美洲</strong>才有的？點一下分類。
    <div class="bf-food" id="bfFood"></div><div id="bfFoodFb"></div></div>`;},
  after(){const F=[['番薯',1],['稻米',0],['玉米',1],['茶',0],['辣椒',1],['甘蔗',0],['番茄',1],['香蕉',0],['花生',1],['胡椒',0]];const st={};
   const draw=()=>{$('#bfFood').innerHTML=F.map(([n,a],i)=>{const s=st[i];return `<div class="bf-f ${s==null?'':(s===a?'ok':'bad')}"><b>${n}</b><span><button type="button" data-i="${i}" data-a="1" ${s!=null?'disabled':''} class="${s===1?'sel':''}">美洲來的</button><button type="button" data-i="${i}" data-a="0" ${s!=null?'disabled':''} class="${s===0?'sel':''}">本來就在亞洲</button></span></div>`;}).join('');
    const n=Object.keys(st).length;if(n===F.length){const c=F.filter(([x,a],i)=>st[i]===a).length;$('#bfFoodFb').innerHTML=`<p style="margin-top:8px">答對 ${c} / ${F.length}。番薯、玉米、辣椒、番茄、花生原本都只長在美洲。臺灣話把番薯叫「番薯」、玉米叫「番麥」，名字裡的<strong>「番」</strong>，常常是「從外地來的」意思。</p>`;}};
   $('#bfFood').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;st[b.dataset.i]=+b.dataset.a;draw();};draw();}}};
let bt='old';
const show=()=>{clear();T[bt].draw();$('#bfCard').innerHTML=T[bt].card();T[bt].after&&T[bt].after();$$('#bfTabs [data-b]').forEach(b=>b.setAttribute('aria-selected',b.dataset.b===bt));};
$('#bfTabs').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b){bt=b.dataset.b;show();}});
show();
})();

})();

/* ---- 海上強權（精簡） ---- */
(function(){

/* =========================================================
   海上強權爭霸
   ========================================================= */
(()=>{
if(!$('#pwSvg'))return;
const Y0=1400,Y1=2000,X=y=>((y-Y0)/(Y1-Y0)*100).toFixed(2)+'%';
const PW=[
 {k:'mg',n:'大明',c:'#9c6b00',span:[1405,1433],peak:[1405,1433],era:'起跑之前：1405–1433 年',
  rise:'明成祖派鄭和帶著大船隊，前後七次出海「下西洋」。第一次出海就有兩百多艘船，最遠到過阿拉伯半島和非洲東岸。在 1400 年代初期，大明是世界上最強的海上力量。',
  gains:[['1405','第一次出海，船隊有兩百多艘船'],['1400 年代初','在<b>麻六甲</b>等地設立倉庫，當作船隊的補給站'],['1413–1415','第四次航行，到達波斯灣口的<b>荷姆茲</b>'],['1417–1433','第五到第七次航行，到達<b>阿拉伯半島</b>和<b>非洲東岸</b>']],
  got:'<b>沒有占領土地，也沒有建立殖民地。</b>目的是讓沿途各國承認大明、派人來「朝貢」，也帶回胡椒、香料、藥材等貨物。這一點和後來的歐洲強權很不一樣。',
  tw:'臺灣有一些和鄭和有關的傳說，但是沒有可靠的紀錄說他到過臺灣。',
  fall:['1433 年最後一次航行結束後，大明就不再派船隊出海。','為什麼停下來？到今天還有爭論：朝廷官員和帶船隊的宦官互相競爭、北方要防備蒙古、船隊花費很大。','明朝本來就有「海禁」，不准百姓私自出海做生意。'],
  next:'大明不是被別的國家打敗、趕走，而是<strong>自己決定不再出海</strong>。大明的船隊不再出現，但印度洋上的阿拉伯、印度、東南亞商人照樣在做生意；65 年後（1498 年），<strong>葡萄牙</strong>人帶著裝了大砲的船開進來，想用武力搶下這些航線。',
  col:'大明<b>沒有殖民地</b>，所以地圖上沒有塗色，只標出船隊到過的港口。',
  pins:[['南京',118.78,32.06,'鄭和船隊的大船在南京的造船廠建造。','r'],['麻六甲',102.25,2.2,'船隊在這裡設立倉庫，存放貨物、等待季風。','l'],['古里',75.8,11.25,'印度西南岸的大港，船隊多次到這裡。','l'],['荷姆茲',56.27,27.1,'波斯灣口的大港，第四次航行到達。','t'],['非洲東岸',40.1,-3.2,'第五到第七次航行，到達非洲東岸這一帶。','l']]},
 {k:'pt',n:'葡萄牙',c:'#009E73',span:[1415,1640],peak:[1498,1580],era:'1500 年代最早領先：大約 1500–1580 年最風光（1415 年就開始往非洲探險）',
  rise:'葡萄牙國家小、靠著大西洋，王室很支持航海，一步一步沿著非洲海岸往南探險。1488 年迪亞士繞過非洲南端，1498 年達伽馬終於開船到達印度。',
  gains:[['1500','到達<b>巴西</b>，後來在那裡種甘蔗、挖金礦'],['1510','占領印度的<b>果阿</b>，當作亞洲總部'],['1511','占領<b>麻六甲</b>，控制香料一定要經過的海峽'],['1543','成為第一批到日本的歐洲人，後來在<b>長崎</b>做生意'],['1557','開始在<b>澳門</b>居住、做生意']],
  got:'胡椒、丁香等香料運回歐洲；把中國的絲綢運到日本換白銀，賺了很多錢。',
  tw:'葡萄牙船常常經過臺灣海峽，往來澳門和日本。很多書說「福爾摩沙」是葡萄牙水手取的，但找不到可靠的紀錄（往下看「史料偵探」）。',
  fall:['人口少、據點分散在半個地球，很難守住。','1580–1640 年，葡萄牙和西班牙由同一個國王統治，西班牙的敵人荷蘭就趁機攻打葡萄牙的據點。','1639 年日本不准葡萄牙船再來；1641 年荷蘭搶走麻六甲，1656 年又搶走錫蘭（今天的斯里蘭卡）的可倫坡。'],
  next:'在亞洲，被<strong>荷蘭</strong>取代。',
  col:'塗色：葡萄牙統治過的地方，深色是葡萄牙本土。印度的果阿、馬來半島的麻六甲只占一小塊，用點標出來。',
  pins:[['里斯本',-9.14,38.7,'葡萄牙的首都，船隊從這裡出發。','l'],['巴西',-38.5,-12.97,'1500 年到達。後來種甘蔗、挖金礦，是葡萄牙最大的殖民地，1822 年獨立。','r'],['果阿',73.8,15.5,'1510 年占領，是葡萄牙在亞洲的總部。','l'],['麻六甲',102.25,2.2,'1511 年占領，1641 年被荷蘭搶走。','l'],['澳門',113.54,22.2,'1557 年開始在這裡居住、做生意，一直到 1999 年才交還中國。','l'],['長崎',129.87,32.75,'葡萄牙人在這裡和日本做生意，1639 年被日本趕走。','r']]},
 {k:'es',n:'西班牙',c:'#D55E00',span:[1492,1700],peak:[1520,1648],era:'和葡萄牙同時競爭：大約 1520–1648 年最風光',
  rise:'1492 年，西班牙支持哥倫布往西航行，到達了美洲。1494 年，西班牙和葡萄牙簽約「分地球」：大致上西邊歸西班牙、東邊歸葡萄牙。',
  gains:[['1521','打下墨西哥的<b>阿茲特克</b>帝國'],['1532','打下南美洲的<b>印加</b>帝國'],['1500 年代中','在美洲挖到大銀礦（像是今天玻利維亞的<b>波托西</b>）'],['1565','開始殖民<b>菲律賓</b>，1571 年建立<b>馬尼拉</b>城'],['1565 起','<b>大帆船</b>橫越太平洋，用美洲白銀到馬尼拉換中國的絲綢、瓷器']],
  got:'數不完的美洲白銀。很多白銀經過馬尼拉流進中國。西班牙的領土遍布全世界，被叫做「日不落帝國」。',
  tw:'1626 年占領臺灣北部的雞籠（基隆）、1628 年到淡水，想保護馬尼拉到日本、中國的航線。1642 年被荷蘭人趕走。',
  fall:['太依賴白銀：銀子一多，物價暴漲；國王又一直打仗，多次宣布國家破產。','1588 年「無敵艦隊」被英國打敗；1643 年在陸上被法國打敗；1648 年簽下《西發利亞和約》以後，不再是歐洲老大。','1808–1826 年，美洲殖民地紛紛獨立；1898 年打輸美國，把古巴、菲律賓等地交出去。'],
  next:'海上生意被<strong>荷蘭、英國</strong>追過去；在歐洲陸上，被<strong>法國</strong>取代。',
  col:'塗色：1500 年代到 1900 年代西班牙統治過的地方，深色是西班牙本土。臺灣只有北部雞籠、淡水一帶（1626–1642），今天美國西南部的一大片也曾經屬於西班牙，這裡沒有塗。',
  pins:[['塞維亞',-6,37.4,'西班牙和美洲做生意的大港，白銀先運到這裡。','r'],['墨西哥城',-99.13,19.43,'1521 年打下阿茲特克帝國後，在這裡統治墨西哥。','r'],['波托西銀礦',-65.75,-19.58,'今天玻利維亞的大銀礦，挖出大量白銀。','r'],['阿卡普爾科',-99.9,16.85,'墨西哥西岸的港口，大帆船從這裡開往馬尼拉。','b'],['馬尼拉',120.98,14.6,'1571 年建城。美洲白銀在這裡換成中國的絲綢、瓷器。','r'],['雞籠',121.77,25.15,'1626 年占領臺灣北部，1642 年被荷蘭人趕走。','r']]},
 {k:'nl',n:'荷蘭',c:'#0072B2',span:[1595,1799],peak:[1602,1674],era:'1600 年代追上來：大約 1602–1674 年最風光',
  rise:'荷蘭原本被西班牙統治，一邊打獨立戰爭、一邊做生意。荷蘭人造船又多又便宜，到處幫人運貨，被叫做「海上馬車夫」。1602 年成立<b>荷蘭東印度公司</b>，很多人一起出錢做生意、一起分紅。',
  gains:[['1619','把<b>巴達維亞</b>（今天的雅加達）當作亞洲總部'],['1624','來到臺灣的<b>大員</b>（今天的臺南安平）'],['1641','從葡萄牙手中搶下<b>麻六甲</b>'],['1641 起','在日本長崎的<b>出島</b>做生意，是唯一能和日本貿易的歐洲國家'],['1652','在非洲南端的<b>好望角</b>建立補給站']],
  got:'印尼香料群島的丁香、肉豆蔻幾乎被荷蘭獨占；在大員收購鹿皮、生絲、蔗糖，轉賣到日本和巴達維亞。',
  tw:'1624–1662 年經營臺灣南部，1642 年把西班牙人趕出北部。1662 年和鄭成功簽約，交出熱蘭遮城、離開臺灣。1664–1668 年荷蘭人和清帝國合作，又回到雞籠重建城堡，但生意做不起來，1668 年再度離開。',
  fall:['國家小、人口少，和英國搶生意，1652–1674 年打了三次英荷戰爭。','1664 年北美的新阿姆斯特丹被英國拿走，改名紐約；1662 年在臺灣的據點也沒了。','1780–1784 年第四次英荷戰爭大敗，失去很多貿易；東印度公司貪污又欠債，1799 年解散。'],
  next:'被<strong>英國</strong>取代。',
  col:'塗色：荷蘭統治過的地方，深色是荷蘭本土。臺灣只有西南部（1624–1662），斯里蘭卡只有沿海，北美的新阿姆斯特丹、非洲南端的好望角用點標出來。',
  pins:[['阿姆斯特丹',4.9,52.37,'荷蘭東印度公司的大本營。','r'],['新阿姆斯特丹',-74.0,40.7,'1620 年代建立，1664 年被英國拿走，改名紐約。','l'],['好望角',18.42,-33.92,'1652 年建立補給站，讓去亞洲的船補充食物和水。','r'],['麻六甲',102.25,2.2,'1641 年從葡萄牙手中搶下。','l'],['巴達維亞',106.8,-6.2,'1619 年起是荷蘭在亞洲的總部，就是今天的雅加達。','b'],['大員',120.16,23.0,'1624–1662 年在這裡蓋熱蘭遮城，經營臺灣。','r'],['長崎出島',129.87,32.75,'1641 年起，荷蘭是唯一能在這裡和日本做生意的歐洲國家。','r']]},
 {k:'gb',n:'英國',c:'#7a3f8f',span:[1588,1997],peak:[1763,1945],era:'1700–1800 年代成為最強：大約 1763–1945 年最風光',
  rise:'1588 年英國打敗西班牙無敵艦隊，1600 年成立英國東印度公司。英國一面和荷蘭打仗搶生意，一面在北美洲、印度建立據點。1763 年打贏「七年戰爭」以後，成為世界上最強的海上強國。',
  gains:[['1607','在北美洲建立第一個長久的殖民地'],['1664','從荷蘭手中拿到新阿姆斯特丹，改名<b>紐約</b>'],['1757','普拉西戰役後，東印度公司控制印度的<b>孟加拉</b>'],['1842','鴉片戰爭以後，從清帝國手中取得<b>香港島</b>'],['1920','領土最大，大約占全世界陸地的四分之一']],
  got:'印度的棉花、茶葉和稅收，全世界的殖民地和航線。英國也被叫做「日不落帝國」，1815–1914 年是世界最強的國家。',
  tw:'1860 年代臺灣開港以後，英國商人來臺灣買茶葉、樟腦，英國也在淡水、打狗（高雄）設立領事館。',
  fall:['1776 年北美殖民地宣布獨立，1783 年英國承認美國獨立。','兩次世界大戰花光了錢，第二次世界大戰後幾乎破產，要向美國借錢。','戰後殖民地一個一個獨立；1997 年把香港交還中國，很多人認為這代表大英帝國結束。'],
  next:'第二次世界大戰以後，被<strong>美國</strong>（和蘇聯）取代。',
  col:'塗色：1920 年前後大英帝國的範圍（含自治領、保護國和託管地），深色是英國本土。另外北美洲東岸的 13 個殖民地在 1783 年就獨立了，這裡沒有塗。',
  pins:[['倫敦',-0.13,51.5,'英國的首都，也是英國東印度公司的大本營。','l'],['詹姆斯敦',-76.8,37.2,'1607 年建立，是英國在北美洲第一個長久的殖民地。','l'],['紐約',-74.0,40.7,'1664 年從荷蘭手中拿到，改了這個名字。','r'],['孟加拉',88.36,22.57,'1757 年普拉西戰役後，被英國東印度公司控制。','l'],['香港',114.17,22.3,'鴉片戰爭後取得，1997 年交還中國。','r']]},
 {k:'us',n:'美國',c:'#5E5E5E',span:[1776,2000],peak:[1945,2000],now:1,era:'第二次世界大戰以後：1945 年到今天',
  rise:'美國原本是英國在北美洲的殖民地，1776 年宣布獨立。1800 年代一路往西擴張到太平洋岸，1898 年打贏美西戰爭。第二次世界大戰以後，美國成為世界最強的國家之一，海軍也最強。',
  gains:[['1867','向俄國買下<b>阿拉斯加</b>'],['1898','把<b>夏威夷</b>併入美國'],['1898','美西戰爭後，從西班牙手中取得<b>菲律賓、關島、波多黎各</b>'],['1946','讓<b>菲律賓</b>獨立']],
  got:'和前面幾個國家不一樣，二戰以後美國主要不是靠占殖民地，而是靠最強的海軍、和很多國家結盟，還有在世界各地的軍事基地。',
  tw:'1950 年韓戰爆發後，美國第七艦隊開始巡防臺灣海峽；1951–1965 年，美國提供臺灣「美援」，幫助建設和經濟發展。',
  fall:['美國到今天還是世界上最強的國家之一，後來會怎樣還不知道。','今天美國仍然有世界上最強的海軍，但其他國家的海軍也在快速成長。'],
  next:'以後會不會被別的國家追過去？<strong>還不知道</strong>。你可以和同學討論看看。',
  col:'塗色：深色是美國（包括阿拉斯加、夏威夷），淺色是 1898 年以後取得的屬地。菲律賓在 1946 年獨立。',
  pins:[['華盛頓',-77.04,38.9,'美國的首都。','r'],['夏威夷',-157.86,21.3,'1898 年併入美國，珍珠港是美國海軍的重要基地。','r'],['菲律賓',120.98,14.6,'1898 年從西班牙手中取得，1946 年獨立。','l'],['關島',144.79,13.44,'1898 年從西班牙手中取得，到今天還是美國的屬地。','r']]}
];
/* ---- timeline ---- */
const tl=$('#pwTl');const TICKS=[1500,1600,1700,1800,1900].map(y=>`<u style="left:${X(y)}"></u>`).join('')+`<u style="left:${X(1624)};width:calc(${X(1662)} - ${X(1624)});background:rgba(216,144,26,.22)"></u>`;
tl.innerHTML=PW.map((p,i)=>`<div class="pw-row" data-i="${i}"><button aria-label="看${p.n}"><i style="background:${p.c}"></i><span>${p.n}<small class="pw-yr">${p.peak[0]}–${p.now?'今天':p.peak[1]}</small></span></button>
 <div class="pw-track">${TICKS}<div class="pw-bar" style="left:${X(p.span[0]<Y0?Y0:p.span[0])};width:calc(${X(p.span[1])} - ${X(p.span[0]<Y0?Y0:p.span[0])});background:${p.c}"></div><div class="pw-bar peak" style="left:${X(p.peak[0])};width:calc(${X(p.peak[1])} - ${X(p.peak[0])});background:${p.c}"></div><span class="pw-y l" style="left:${X(p.peak[0])}">${p.peak[0]}</span>${p.now?'':`<span class="pw-y r" style="left:${X(p.peak[1])}">${p.peak[1]}</span>`}</div></div>`).join('')+
 `
 <div class="pw-axis"><b></b><div>${[1500,1600,1700,1800,1900].map(y=>`<span style="left:${X(y)}">${y}</span>`).join('')}<i class="pw-tw" style="left:${X(1624)};width:calc(${X(1662)} - ${X(1624)})"></i></div></div>
 <p class="pw-legend">深色＝最風光的時期，淺色＝從起家到退場（大約的年代）。這些國家其實常常<b>同時</b>在海上做生意、互相競爭、打仗。這裡說的「被追過去」，是指別的國家變得更強，不是前一個國家消失了才換下一個。<b>橘色框</b>是荷蘭在臺灣的 1624–1662 年。</p>`;
/* ---- map ---- */
const proj=d3.geoNaturalEarth1().rotate([-30,0]).fitExtent([[14,14],[946,560]],{type:'MultiPoint',coordinates:[[-150,62],[205,62],[-150,-52],[205,-52]]});
const pm=flatMap('#pwSvg',LANDS.world,proj);zoomButtons($('#pwBox'),pm);
const colG=pm.g.append('g').attr('class','pw-col');let COL=null;
fetch('assets/pw-colonies.json?v=1').then(r=>r.json()).then(d=>{COL=d;drawCol()}).catch(()=>{});
function drawCol(){
  colG.selectAll('*').remove();const p=PW[cur],L=COL&&COL.lists[p.k];
  $('#pwCol').innerHTML=p.col+(L?`<br><b>塗色的地方：大約 ${L.col.length} 個今天的國家和地區。</b>`:'');
  if(!L)return;
  const add=(names,op)=>names.forEach(n=>{const g=COL.shapes[n];if(!g)return;colG.append('path').attr('d',pm.path(g)).attr('fill',p.c).attr('fill-opacity',op).attr('stroke','#fff').attr('stroke-width',.5).attr('vector-effect','non-scaling-stroke');
    if(pm.path.area(g)<10){const c=pm.path.centroid(g);colG.append('circle').attr('cx',c[0]).attr('cy',c[1]).attr('r',2.6).attr('fill',p.c).attr('stroke','#fff').attr('stroke-width',.8).attr('vector-effect','non-scaling-stroke')}});
  add(L.col,.78);add(L.home,1);
  if(!U4RM.matches)colG.style('opacity',0).transition().duration(350).style('opacity',1);
}
let mk=[];
let cur=0;
function show(i){
  cur=i;const p=PW[i];
  $$('#pwTl .pw-row').forEach(r=>r.classList.toggle('on',+r.dataset.i===i));
  mk.forEach(m=>m.remove());mk=[];
  p.pins.forEach(([n,lo,la,t,side])=>{mk.push(marker(pm,lo,la,{label:n,color:p.c,r:6,side,onClick:()=>{$('#pwPin').innerHTML=`<b style="color:${p.c}">${p.n}・${n}</b>：${t}`}}))});
  $('#pwPin').textContent='點地圖上的點，看看那個地方發生什麼事。';drawCol();
  const c=$('#pwCard');c.style.setProperty('--pc',p.c);
  c.innerHTML=`<h3><i style="background:${p.c}"></i>${p.n}</h3><p class="pw-era">${p.era}</p>
   <h4>怎麼起家？</h4><p>${p.rise}</p>
   <h4>搶到了哪些地方？</h4><ul>${p.gains.map(([y,t])=>`<li><b>${y}</b>　${t}</li>`).join('')}</ul>
   <h4>賺到了什麼？</h4><p>${p.got}</p>
   <h4>跟臺灣有什麼關係？</h4><p>${p.tw}</p>
   <h4>為什麼被追過去？</h4><ul>${p.fall.map(t=>`<li>${t}</li>`).join('')}</ul>
   <div class="pw-next"><span class="pw-tag">後來</span><span>${p.next}</span></div>
   <div class="pw-nav"><button data-d="-1" ${i?'':'disabled'}>← 上一個國家</button><button class="go" data-d="1">${i<PW.length-1?'下一個國家 →':'看整段歷史的前因後果 ↓'}</button></div>`;
  c.querySelectorAll('.pw-nav button').forEach(b=>b.onclick=()=>{const d=+b.dataset.d;if(i+d>=PW.length){$('#pwEnd').scrollIntoView({behavior:'smooth',block:'start'});return}show(i+d)});
}
$$('#pwTl .pw-row[data-i]').forEach(r=>{const go=()=>show(+r.dataset.i);r.querySelector('button').onclick=go;r.querySelector('.pw-track').onclick=go});
show(0);
/* ---- ending：精簡版（2026-12-03）。拿掉排順序遊戲，改成接到第二章 ---- */
$('#pwEnd').innerHTML=`<h3>這些國家和臺灣有什麼關係？</h3>
 <p>這幾個國家不是一個換一個「輪流」，而是同一段時間裡互相競爭、搶生意。荷蘭追上來的時候，葡萄牙、西班牙都還在亞洲。</p>
 <p>荷蘭人很想在中國附近有一個做生意的地方：先去搶葡萄牙人的澳門，打輸了；再去占澎湖，又被明國的軍隊打敗。最後才在 1624 年來到臺灣的大員。下一章就從這裡說起。</p>
 <div class="qbox"><b>想一想</b>荷蘭比西班牙小很多，為什麼能在 1600 年代追上西班牙和葡萄牙？提示：看看荷蘭「怎麼起家」那一段。</div>
 <p class="src-line">出處：周婉窈《少年臺灣史》第二篇 1。</p>`;
})();
})();


/* ---- 大明關上了海門（seaban）：一步一步看因果 ---- */
(function(){
const box=$('#sbSteps'),go=$('#sbGo'),again=$('#sbAgain');if(!box||!go)return;
const S=[
 ['1433 年起，大明嚴格「海禁」','大明不准百姓自己出海。出海做生意，就是犯法。'],
 ['外國只能用「朝貢」的方式來做生意','外國要先承認大明是老大、派人來進貢，大明才用朝貢的名義，讓他們買賣東西。'],
 ['偷偷做生意的人、海盜，反而變多了','宋朝、元朝的時候，海上生意很熱鬧；突然不准了，想賺錢的人只好偷偷來（走私），海盜也跟著變多。很多人既是商人，也是海盜。'],
 ['海盜一路往南，靠近了臺灣','一百多年裡，海盜活動的海域從北邊慢慢往南移，成員也從江南人變成以福建人為主。臺灣就在福建對面，慢慢被捲了進來。'],
 ['歐洲人來的時候，這片海早就很熱鬧了','所以荷蘭人來到東亞時，遇到的不是一片空空的海，而是很多海商、海盜，還有不准百姓出海的大明。']
];
let n=0;
/* ---- 地圖場景（方案己）：每按一步，地圖上就多一樣東西。位置是示意，只表示「哪一帶」。 ---- */
const scene=(()=>{
  if(typeof d3==='undefined'||!$('#sbSvg'))return ()=>{};
  const proj=d3.geoMercator().fitExtent([[30,24],[870,616]],{type:'MultiPoint',coordinates:[[108.5,18.5],[133,35.5]]});
  const sm=flatMap('#sbSvg',LANDS.ea,proj,{maxZoom:4});zoomButtons($('#sbBox'),sm);
  [['大明',113.5,28.6,'soft','middle'],['日本',131.3,33.4,'soft','middle'],['臺灣',122.2,23.6,'','start'],['福建',117.6,26.2,'soft','middle']].forEach(([t,lo,la,c,a])=>sm.pin(lo,la).append('text').attr('class','mlabel '+c).attr('text-anchor',a).text(t));
  const L=sm.routes,X=sm.g.append('g');
  const ln=d3.line().curve(d3.curveCatmullRom.alpha(.5));
  const BAN=ln([[122.6,31.6],[122.9,30.2],[122.3,28.6],[121.2,27.2],[120.3,25.9],[119.3,24.6],[117.9,23.2],[115.6,22.2],[112.6,21.2],[110.9,20.4]].map(p=>proj(p)));
  const A=[[123.4,31.2],[124.3,30.5],[123.2,30.0],[124.6,29.4],[123.6,29.0],[125.2,30.2],[122.9,28.3],[124.2,28.2]],
        Bq=[[119.9,25.2],[120.6,24.4],[119.4,24.0],[120.0,23.3],[118.9,23.0],[120.9,25.4],[119.6,22.5],[118.6,23.9]];
  const tag=(lo,la,t,c)=>sm.pin(lo,la).classed('sbx',true).append('text').attr('class','mlabel sb-tag').attr('text-anchor','middle').style('fill',c||null).text(t);
  let boats=null;
  const mv=(sel,pts,anim)=>{const f=d=>{const p=proj(pts[d]);return `translate(${p[0]},${p[1]})`;};(anim&&!U4RM.matches?sel.transition().duration(1800).ease(d3.easeCubicInOut):sel).attr('transform',f);};
  return k=>{
    L.selectAll('*').remove();sm.svg.selectAll('.sbx').remove();X.selectAll('*').remove();boats=null;
    if(k>=1){sm.route(BAN,{color:'#D55E00',dash:true,head:false,width:4,instant:k>1,dur:900});tag(126.4,29.2,'海禁：百姓不准出海','#8a3c00');}
    if(k>=2){[[[127.6,25.6],[120.4,26.3]],[[112.2,17.6],[113.7,21.9]]].forEach(([a,b],i)=>sm.route(sm.arc(a,b,.12),{color:'#9c6b00',head:'arrow',instant:k>2,delay:i*300,dur:1000}));tag(126.6,24.3,'外國：用「朝貢」的名義才能來','#6b4a00');}
    if(k>=3){boats=X.selectAll('g').data(d3.range(A.length)).join('g').attr('class','sb-boat');
      boats.append('g').attr('class','rt-hs').append('path').attr('class','rt-hull').attr('d','M-9,-4.4C-2,-6.2 5,-4.2 10,0C5,4.2 -2,6.2 -9,4.4Z').attr('transform',d=>`rotate(${[-20,35,160,-70,100,15,-140,60][d]})`);
      mv(boats,k>=4?(k>4?Bq:A):A,false);
      if(k===3&&!U4RM.matches)boats.style('opacity',0).transition().delay(d=>d*90).duration(300).style('opacity',1);
      if(k>=4){if(k===4)mv(boats,Bq,true);const tw=sm.pin(121,23.7).classed('sbx',true);tw.append('circle').attr('class','sb-tw').attr('r',34);tag(121.6,21.6,'海盜和走私的船往南移，靠近臺灣');}
      else tag(126.2,31.6,'偷偷做生意的人、海盜變多了');}
    if(k>=5){[[[109.2,18.8],[113.4,21.6]],[[110.6,18.6],[118.4,22.6]]].forEach(([a,b],i)=>sm.route(sm.arc(a,b,-.14),{color:'#0072B2',head:'ship',delay:i*400,dur:1500}));tag(116.6,20.3,'歐洲人的船來了','#00507d');}
  };
})();
function draw(){
  scene(n);
  box.innerHTML=S.slice(0,n).map(([t,p],i)=>`<li class="sb-step${i===n-1?' new':''}"><b>${t}</b><span>${p}</span></li>`).join('');
  go.hidden=n>=S.length;again.hidden=n<S.length;
  go.textContent=n===0?'從 1433 年開始看':'然後呢？';
  $('#sbN').textContent=n?`看到第 ${n} 步，共 ${S.length} 步`:'';
  const pn=box.closest('.panel');if(pn)pn.scrollTop=pn.scrollHeight;
}
go.addEventListener('click',()=>{if(n<S.length){n++;draw();}});
again.addEventListener('click',()=>{n=0;draw();go.focus();});
draw();
})();
