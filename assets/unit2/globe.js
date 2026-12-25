/* 地球儀：板塊、大地震、板塊造成的地形
   第二單元主頁（index.html）的程式。原本整段寫在 index.html 裡，2026-12-26 拆開。
   各檔依 index.html 裡的順序執行，共用最上層的變數（$、WORLD、gproj…），所以順序不能換；改了檔案要把 index.html 的 ?v= 加一。 */
"use strict";
var SIMT=0;   // 板塊時光機：模擬到幾百萬年後（landform.js 會改）
/* =========================================================
   1. GLOBE
   ========================================================= */
const HAND_B=[];

const PZ=Object.fromEntries(PLATE_POLY.map(p=>[p.c,p.z]));
PLATE_POLY.forEach(p=>{p.geom={type:'MultiPolygon',coordinates:p.g};fixWinding({geometry:p.geom});});
const TYPE_DESC={conv:'板塊相互推擠或隱沒',div:'板塊分開，岩漿上升形成新的海底或裂谷',trans:'板塊側向錯動，常引發地震'};
const BOUNDS=[...OFF_B.map(o=>({t:o.t,n:(PZ[o.a]||o.a)+' 與 '+(PZ[o.b]||o.b)+' 的邊界',p:TYPE_DESC[o.t],c:o.c})),...HAND_B.map(h=>({t:h.t,n:h.n,p:h.p+'（北緯 39° 以北為手繪補充，官方檔案未涵蓋）',c:h.c,h:1}))];
const PLATES=[
 {n:'歐亞板塊',at:[90,52],d:'面積很大，包含歐洲和亞洲大陸的大部分。臺灣島的西邊就位在歐亞板塊的邊緣。',k:'臺灣、喜馬拉雅山脈、阿爾卑斯山脈都在它的邊界上。'},
 {n:'菲律賓海板塊',at:[134,19],d:'位在臺灣的東南方，每年大約往西北移動 7–8 公分。在臺灣東北方，它往北隱沒到歐亞板塊下方；在臺灣南方，則是歐亞板塊往東隱沒到它的下方。',k:'在臺灣本島，它上面的呂宋島弧撞上歐亞大陸邊緣，把臺灣擠高；花東的海岸山脈原本就是菲律賓海板塊上的島弧。'},
 {n:'太平洋板塊',at:[-165,8],d:'地球上最大的板塊，幾乎都在海底。它的周圍大多是隱沒帶，地震和火山特別多。',k:'太平洋四周的地震帶，被稱為「環太平洋地震帶」。'},
 {n:'北美板塊',at:[-100,50],d:'包含北美洲、格陵蘭和大西洋西半邊的海底。',k:'在美國西岸和太平洋板塊互相錯動，形成聖安德列斯斷層。'},
 {n:'南美板塊',at:[-55,-15],d:'包含南美洲和大西洋西南部。',k:'西邊被納茲卡板塊推擠，隆起成安地斯山脈。'},
 {n:'非洲板塊',at:[18,4],d:'包含非洲大陸和周圍的海底。',k:'東非大裂谷正在慢慢裂開，未來可能分成兩塊。'},
 {n:'印澳板塊',at:[128,-24],d:'包含澳洲、印度和印度洋海底。（也有人把它分成印度板塊和澳洲板塊。）',k:'往北推擠歐亞板塊，形成世界最高的喜馬拉雅山脈。'},
 {n:'南極板塊',at:[60,-75],d:'包含南極洲和周圍的海底，四周大多是張裂邊界。',k:'周圍的洋脊不斷生成新的海底。'},
 {n:'納茲卡板塊',at:[-92,-18],d:'位在南美洲西邊的太平洋海底。',k:'往東隱沒到南美板塊下方，造成智利、秘魯的大地震。'},
 {n:'阿拉伯板塊',at:[47,23],d:'包含阿拉伯半島。',k:'往北推擠歐亞板塊，與土耳其、伊朗的地震有關。'}
];
const QUAKES=[
 {n:'九二一集集大地震',y:'1999-09-21',m:7.3,ll:[120.82,23.85],pl:'菲律賓海板塊推擠歐亞板塊',t:'conv',tw:1,d:'車籠埔斷層錯動，造成約 2,400 多人死亡、上萬棟房屋倒塌。臺中霧峰光復國中的跑道隆起，現在改建為九二一地震教育園區。',ref:'課本 p.42'},
 {n:'花蓮 0403 地震',y:'2024-04-03',m:7.2,ll:[121.56,23.82],pl:'菲律賓海板塊推擠歐亞板塊',t:'conv',tw:1,d:'是九二一之後臺灣最大的地震，花蓮市區建築傾斜、太魯閣一帶山壁崩落。'},
 {n:'池上地震',y:'2022-09-18',m:6.8,ll:[121.2,23.1],pl:'菲律賓海板塊推擠歐亞板塊',t:'conv',tw:1,d:'震央在臺東池上，花蓮玉里的高寮大橋斷裂，花東縱谷沿線受災。'},
 {n:'新竹—臺中地震',y:'1935-04-21',m:7.1,ll:[120.82,24.35],pl:'菲律賓海板塊推擠歐亞板塊',t:'conv',tw:1,d:'造成約 3,200 多人死亡，是臺灣有紀錄以來死亡人數最多的地震。'},
 {n:'東日本大地震',y:'2011-03-11',m:9.1,ll:[142.4,38.3],pl:'太平洋板塊隱沒到日本下方',t:'conv',d:'引發巨大海嘯，約 2 萬人死亡或失蹤，也造成福島核電廠事故。'},
 {n:'阪神大地震',y:'1995-01-17',m:6.9,ll:[135.0,34.6],pl:'菲律賓海板塊相關的內陸斷層',t:'conv',d:'神戶市區房屋與高架道路倒塌，約 6,400 人死亡。'},
 {n:'能登半島地震',y:'2024-01-01',m:7.5,ll:[137.25,37.5],pl:'歐亞板塊東緣的斷層',t:'conv',d:'石川縣輪島市發生大火與海岸隆起，部分海岸線往外推了約 200 公尺。'},
 {n:'堪察加地震',y:'2025-07-30',m:8.8,ll:[160.3,52.5],pl:'太平洋板塊隱沒',t:'conv',d:'環太平洋多國發布海嘯警報，日本、夏威夷都進行疏散。'},
 {n:'智利大地震',y:'1960-05-22',m:9.5,ll:[-73.0,-38.2],pl:'納茲卡板塊隱沒到南美板塊下',t:'conv',d:'人類有儀器紀錄以來最大的地震，海嘯橫越太平洋，一天後抵達日本。'},
 {n:'智利馬烏萊地震',y:'2010-02-27',m:8.8,ll:[-72.9,-36.1],pl:'納茲卡板塊隱沒',t:'conv',d:'引發海嘯，震後智利部分城市的位置往西移動了約 3 公尺。'},
 {n:'南亞大海嘯（蘇門答臘地震）',y:'2004-12-26',m:9.1,ll:[95.9,3.3],pl:'印澳板塊隱沒到巽他海溝',t:'conv',d:'海嘯襲擊印尼、泰國、斯里蘭卡、印度等國，約 23 萬人罹難。'},
 {n:'阿拉斯加地震',y:'1964-03-27',m:9.2,ll:[-147.7,61.0],pl:'太平洋板塊隱沒到北美板塊下',t:'conv',d:'北美洲有紀錄以來最大的地震，地面隆起或下陷數公尺。'},
 {n:'尼泊爾地震',y:'2015-04-25',m:7.8,ll:[84.7,28.2],pl:'印澳（印度）板塊推擠歐亞板塊',t:'conv',d:'加德滿都古蹟倒塌，聖母峰發生雪崩，約 9,000 人死亡。'},
 {n:'四川汶川地震',y:'2008-05-12',m:7.9,ll:[103.4,31.0],pl:'印澳板塊推擠造成的青藏高原邊緣',t:'conv',d:'山區大量崩塌、形成堰塞湖，約 7 萬人死亡。'},
 {n:'墨西哥城地震',y:'1985-09-19',m:8.0,ll:[-102.5,18.2],pl:'科克斯板塊隱沒',t:'conv',d:'墨西哥城蓋在古湖泊的軟土上，地震波被放大，許多大樓倒塌。'},
 {n:'土耳其—敘利亞地震',y:'2023-02-06',m:7.8,ll:[37.0,37.2],pl:'阿拉伯板塊與安那托利亞地塊錯動',t:'trans',d:'東安那托利亞斷層錯動，超過 5 萬人死亡。'},
 {n:'舊金山大地震',y:'1906-04-18',m:7.9,ll:[-122.55,37.75],pl:'太平洋板塊與北美板塊錯動',t:'trans',d:'聖安德列斯斷層錯動，地震後的大火燒毀了大半個舊金山。'},
 {n:'緬甸實皆地震',y:'2025-03-28',m:7.7,ll:[95.9,22.0],pl:'印澳板塊與歐亞板塊錯動',t:'trans',d:'實皆斷層錯動，曼德勒受災嚴重，遠在泰國曼谷也有興建中的大樓倒塌。'},
 {n:'海地地震',y:'2010-01-12',m:7.0,ll:[-72.5,18.45],pl:'加勒比板塊與北美板塊錯動',t:'trans',d:'首都太子港房屋大量倒塌，死傷非常慘重。'},
 {n:'紐西蘭基督城地震',y:'2011-02-22',m:6.2,ll:[172.7,-43.6],pl:'太平洋板塊與印澳板塊',t:'trans',d:'規模不算特別大，但震央很靠近市區，大教堂嚴重損毀。'}
];
const LANDS=[
 {n:'臺灣島',ll:[121.0,23.6],t:'conv',pl:'菲律賓海板塊 → 歐亞板塊',d:'菲律賓海板塊往西北推擠，讓臺灣島從海底隆起，形成南北長、東西窄的形狀，山脈也大多是南北走向。',f:'玉山主峰 3,952 公尺，是東亞最高峰之一',ref:'課本 p.42–43'},
 {n:'喜馬拉雅山脈',ll:[86.9,28.0],t:'conv',pl:'印澳板塊 → 歐亞板塊',d:'印度和亞洲大陸相撞，地層被擠壓抬升，形成世界最高的山脈。山上甚至找得到海洋生物的化石。',f:'聖母峰（珠穆朗瑪峰）8,849 公尺'},
 {n:'阿爾卑斯山脈',ll:[10.0,46.5],t:'conv',pl:'非洲板塊 → 歐亞板塊',d:'非洲板塊往北擠壓歐洲，擠出橫跨法國、瑞士、義大利、奧地利的山脈。',f:'白朗峰 4,806 公尺'},
 {n:'安地斯山脈',ll:[-68.0,-22.0],t:'conv',pl:'納茲卡板塊隱沒到南美板塊下',d:'海洋板塊鑽到大陸板塊下面，把大陸邊緣抬高，還形成許多火山。是世界最長的陸上山脈。',f:'長約 7,000 公里'},
 {n:'日本列島',ll:[138.7,35.4],t:'conv',pl:'太平洋、菲律賓海板塊隱沒',d:'海洋板塊隱沒時產生岩漿，形成一連串弧形的火山島嶼，稱為「島弧」。',f:'富士山 3,776 公尺（火山）'},
 {n:'馬里亞納海溝',ll:[142.2,11.35],t:'conv',pl:'太平洋板塊隱沒到菲律賓海板塊下',d:'板塊推擠不只會造山，也會在海底拉出很深的溝。這裡是地球最深的地方。',f:'最深處約 10,900 公尺'},
 {n:'冰島',ll:[-18.5,64.9],t:'div',pl:'北美板塊 ↔ 歐亞板塊',d:'冰島剛好坐在大西洋中洋脊上，兩個板塊往兩邊分開，岩漿從裂縫湧出，所以火山和溫泉很多。',f:'板塊每年分開約 2 公分'},
 {n:'東非大裂谷',ll:[36.5,-1.0],t:'div',pl:'非洲板塊正在裂開',d:'大地被拉開，形成長長的谷地和湖泊。幾百萬年後，非洲東部可能和大陸分開。',f:'長約 6,000 公里'},
 {n:'聖安德列斯斷層',ll:[-120.0,35.5],t:'trans',pl:'太平洋板塊 ↔ 北美板塊',d:'兩個板塊左右錯開滑動，不會造山或裂開，但常常引發地震。',f:'長約 1,200 公里'}
];
const TYPE_NAME={conv:'聚合（推擠）邊界',div:'張裂邊界',trans:'錯動邊界'};
const TYPE_COLOR={conv:'var(--conv)',div:'var(--div)',trans:'var(--trans)'};

const gInfo=$('#gInfo');
function infoDefault(){
  gInfo.innerHTML=`<div class="label">現在看的是</div><h3 style="margin-top:2px">臺灣為什麼常常地震？</h3>
  <p style="margin-top:10px">臺灣島位在<b>歐亞板塊</b>和<b>菲律賓海板塊</b>的交界處。菲律賓海板塊一直往西北推擠，讓臺灣島隆起，也讓地層不斷累積壓力，壓力釋放時就發生地震。</p>
  <div class="stats">
    <div class="stat"><div class="k">推擠速度</div><div class="v num">每年約 7–8 公分</div></div>
    <div class="stat"><div class="k">臺灣每年有感地震</div><div class="v">約 1,000 多次</div></div>
  </div>
  <p style="margin-top:14px" class="label">臺灣附近，誰隱沒、誰被抬升？</p>
  <div style="display:grid;gap:6px;margin-top:6px;font-size:17.5px">
    <div class="stat"><div class="k">臺灣東北方・琉球海溝</div><div class="v" style="font-weight:500"><b>菲律賓海板塊</b>往北隱沒到<b>歐亞板塊</b>下方</div></div>
    <div class="stat"><div class="k">臺灣本島・碰撞帶</div><div class="v" style="font-weight:500">菲律賓海板塊上的呂宋島弧撞上歐亞大陸邊緣：<b>歐亞板塊邊緣被擠壓抬升</b>成中央山脈，<b>海岸山脈</b>來自菲律賓海板塊</div></div>
    <div class="stat"><div class="k">臺灣南方・馬尼拉海溝</div><div class="v" style="font-weight:500"><b>歐亞板塊</b>（南海海底）往東隱沒到<b>菲律賓海板塊</b>下方</div></div>
  </div>
  <p style="margin-top:14px" class="label">三種板塊邊界</p>
  <div style="display:grid;gap:8px;margin-top:6px;font-size:18px">
    <div><span class="tag" style="background:var(--conv)">聚合</span> 板塊互相推擠，形成山脈、海溝、島弧。</div>
    <div><span class="tag" style="background:var(--div)">張裂</span> 板塊往兩邊分開，形成洋脊、裂谷。</div>
    <div><span class="tag" style="background:var(--trans)">錯動</span> 板塊左右滑動，形成大斷層。</div>
  </div>
  <div class="think" style="margin-top:14px"><b>試試看</b><br>把地球轉一圈，大地震的紅點大多落在哪裡？是在板塊中間，還是板塊邊界上？</div>`;
}
function infoQuake(q){
  gInfo.innerHTML=`<div class="label">大地震紀錄 · <span class="num">${q.y}</span></div><h3 style="margin-top:2px">${q.n}</h3>
  <div class="stats">
    <div class="stat"><div class="k">規模</div><div class="v num" style="font-size:22px">${q.m.toFixed(1)}</div></div>
    <div class="stat"><div class="k">邊界類型</div><div class="v"><span class="tag" style="background:${TYPE_COLOR[q.t]}">${TYPE_NAME[q.t]}</span></div></div>
  </div>
  <p style="margin-top:12px"><b>成因：</b>${q.pl}</p>
  <p>${q.d}</p>
  ${q.ref?`<p class="note">${q.ref}</p>`:''}
  <p class="note" style="margin-top:10px">${q.tw?'臺灣的地震規模採中央氣象署公布數值。':'規模採美國地質調查所（USGS）矩規模。'}</p>
  <div style="margin-top:12px"><button class="btn ghost" data-act="reset">← 回到說明</button></div>`;
}
function infoLand(l){
  gInfo.innerHTML=`<div class="label">板塊造成的地形</div><h3 style="margin-top:2px">${l.n}</h3>
  <div class="stats">
    <div class="stat"><div class="k">邊界類型</div><div class="v"><span class="tag" style="background:${TYPE_COLOR[l.t]}">${TYPE_NAME[l.t]}</span></div></div>
    <div class="stat"><div class="k">哪些板塊</div><div class="v">${l.pl}</div></div>
  </div>
  <p style="margin-top:12px">${l.d}</p>
  <p class="note" style="margin-top:6px">${l.f}</p>
  ${l.ref?`<p class="note">${l.ref}</p>`:''}
  <div style="margin-top:12px"><button class="btn ghost" data-act="reset">← 回到說明</button></div>`;
}
function infoPlate(p){
  gInfo.innerHTML=`<div class="label">板塊</div><h3 style="margin-top:2px">${p.n}</h3><p style="margin-top:10px">${p.d}</p><div class="think" style="margin-top:12px"><b>和地形的關係</b><br>${p.k}</div><div style="margin-top:12px"><button class="btn ghost" data-act="reset">← 回到說明</button></div>`;
}
gInfo.addEventListener('click',e=>{if(e.target.closest('[data-act=reset]')){selectG(null);}});

const gsvg=d3.select('#globe');
const R0=272;
const gproj=d3.geoOrthographic().scale(R0).translate([300,300]).rotate([-121,-20]).clipAngle(90).precision(.4);
const gpath=d3.geoPath(gproj);
const gSea=gsvg.append('path').datum({type:'Sphere'}).attr('class','g-sea');
const gGrat=gsvg.append('path').datum(d3.geoGraticule10()).attr('class','g-grat');
const gLand=gsvg.append('g').selectAll('path').data(WORLD).join('path').attr('class','g-land');
const gLake=gsvg.append('g').selectAll('path').data(LAKE).join('path').attr('class','g-lake');
const gTw=gsvg.append('path').datum(TAIWAN).attr('class','g-tw');
const POLY_COL=['#c9a66b','#7fb3a5','#a3b18a','#d4a5a5','#8fa9c9','#c8b6e2','#e0c48a','#9ec9d6'];
const gPoly=gsvg.append('g').selectAll('path').data(PLATE_POLY).join('path').attr('class','g-poly').attr('fill',(d,i)=>POLY_COL[i%POLY_COL.length]);
const gB=gsvg.append('g').selectAll('path').data(BOUNDS).join('path').attr('class',d=>'g-b '+d.t+(d.h?' hand':''));
gB.append('title').text(d=>d.n+'：'+d.p);
gB.on('click',(e,d)=>{selectG(null,true);gInfo.innerHTML=`<div class="label">板塊邊界</div><h3 style="margin-top:2px">${d.n}</h3><div class="stats" style="grid-template-columns:1fr"><div class="stat"><div class="k">類型</div><div class="v"><span class="tag" style="background:${TYPE_COLOR[d.t]}">${TYPE_NAME[d.t]}</span></div></div></div><p style="margin-top:12px">${d.p}。</p><div style="margin-top:12px"><button class="btn ghost" data-act="reset">← 回到說明</button></div>`;});
gsvg.append('circle').attr('cx',300).attr('cy',300).attr('r',R0).attr('class','g-halo').attr('id','gHalo');
const gPl=gsvg.append('g').selectAll('text').data(PLATES).join('text').attr('class','g-plate').text(d=>d.n).on('click',(e,d)=>{selectG(null,true);infoPlate(d);});
const gCty=gsvg.append('g').selectAll('text').data(COUNTRIES).join('text').attr('class',d=>d[3]===0?'g-ocn':'g-cty').text(d=>d[0]);
const gMt=gsvg.append('g').selectAll('path').data(LANDS).join('path').attr('class','g-mt').attr('d','M0,-10L9,6H-9Z').on('click',(e,d)=>selectG(d));
gMt.append('title').text(d=>d.n);
const gPulse=gsvg.append('circle').attr('class','g-eq-pulse').attr('r',0).style('opacity',0);
const rScale=d3.scaleLinear().domain([6,9.5]).range([4,13]);
const gEq=gsvg.append('g').selectAll('circle').data(QUAKES).join('circle').attr('class','g-eq').attr('r',d=>rScale(d.m)).on('click',(e,d)=>selectG(d));
gEq.append('title').text(d=>`${d.n}（${d.y.slice(0,4)}，規模 ${d.m}）`);
let gSel=null; const gLayer={conv:1,div:1,trans:1,eq:1,mt:1,poly:1};
const ctyFits=(d,p)=>{const hw=d[0].length*(d[3]===0?8:7.2);return p[0]-hw>2&&p[0]+hw<598&&p[1]>14&&p[1]<596;};
function vis(ll,m){const r=gproj.rotate();return d3.geoDistance(ll,[-r[0],-r[1]])<Math.PI/2-(m||0.1);}
function renderGlobe(){
  if(SIMT>0&&simGeo){renderGlobeSim();return;}
  const s=gproj.scale();
  gPoly.attr('d',d=>gpath(d.geom)).style('display',gLayer.poly?null:'none');
  gSea.attr('d',gpath);gGrat.attr('d',gpath);gLand.attr('d',gpath);gLake.attr('d',gpath);gTw.attr('d',gpath);
  gB.attr('d',d=>gpath({type:'LineString',coordinates:d.c})).style('display',d=>gLayer[d.t]?null:'none')
    .classed('hl',d=>gSel&&gSel.t&&d.c&&false);
  d3.select('#gHalo').attr('r',s);
  gPl.each(function(d){const v=vis(d.at,0.4);const p=gproj(d.at);d3.select(this).attr('x',p[0]).attr('y',p[1]).style('display',v?null:'none');});
  gCty.each(function(d){const p=gproj([d[1],d[2]]);const show=vis([d[1],d[2]],0.2)&&(d[3]<=1||s>R0*1.25)&&ctyFits(d,p);d3.select(this).attr('x',p[0]).attr('y',p[1]).style('display',show?null:'none');});
  gMt.each(function(d){const v=vis(d.ll)&&gLayer.mt;const p=gproj(d.ll);d3.select(this).attr('transform',`translate(${p[0]},${p[1]})`).style('display',v?null:'none').classed('sel',gSel===d);});
  gEq.each(function(d){const v=vis(d.ll)&&gLayer.eq&&gLayer[d.t];const p=gproj(d.ll);d3.select(this).attr('cx',p[0]).attr('cy',p[1]).style('display',v?null:'none').classed('sel',gSel===d);});
  if(gSel&&vis(gSel.ll)){const p=gproj(gSel.ll);gPulse.attr('cx',p[0]).attr('cy',p[1]);}else gPulse.style('opacity',0);
}
let spinning=true,lastT=0;
const spinBtn=$('#gSpin');
function setSpin(v){spinning=v;spinBtn.setAttribute('aria-pressed',v);}
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) setSpin(false);
d3.timer(t=>{const dt=t-lastT;lastT=t;if(!spinning)return;const r=gproj.rotate();gproj.rotate([r[0]+dt*0.006,r[1],r[2]]);renderGlobe();});
spinBtn.onclick=()=>setSpin(!spinning);
function rotateTo(ll,dur=1000){
  const r0=gproj.rotate(),r1=[-ll[0],-ll[1]];
  let dl=r1[0]-r0[0];dl=((dl+540)%360)-180;
  const ip=d3.interpolate([r0[0],r0[1]],[r0[0]+dl,r1[1]]);
  d3.transition().duration(dur).ease(d3.easeCubicInOut).tween('rot',()=>t=>{gproj.rotate(ip(t));renderGlobe();});
}
function selectG(d,keepInfo){
  gSel=d;
  if(!d){if(!keepInfo)infoDefault();gPulse.interrupt().style('opacity',0);renderGlobe();return;}
  setSpin(false);
  if(d.m) infoQuake(d); else infoLand(d);
  rotateTo(d.ll,800);
  (function pulse(){gPulse.interrupt().attr('r',6).style('opacity',1).transition().duration(1400).attr('r',30).style('opacity',0).on('end',()=>{if(gSel===d)pulse();});})();
  renderGlobe();
}
gsvg.call(d3.drag().clickDistance(4).on('start',()=>setSpin(false)).on('drag',e=>{
  const r=gproj.rotate(),k=70/gproj.scale();
  gproj.rotate([r[0]+e.dx*k,Math.max(-85,Math.min(85,r[1]-e.dy*k)),r[2]]);renderGlobe();}));
function zoom(f){const s=Math.max(R0*.8,Math.min(R0*3,gproj.scale()*f));d3.transition().duration(300).tween('z',()=>{const i=d3.interpolate(gproj.scale(),s);return t=>{gproj.scale(i(t));renderGlobe();};});}
$('#gZoomIn').onclick=()=>zoom(1.35);$('#gZoomOut').onclick=()=>zoom(1/1.35);
$('#gHome').onclick=()=>{setSpin(false);rotateTo([121,23.5]);};
document.querySelectorAll('#gLayers .chip').forEach(b=>b.onclick=()=>{const l=b.dataset.l;gLayer[l]=!gLayer[l];b.setAttribute('aria-pressed',!!gLayer[l]);renderGlobe();});
infoDefault();renderGlobe();
