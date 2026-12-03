/* 第四單元 第三章：誰住在臺灣、誰來了？（2026-12-03 重寫）
   四個小單元：村社是自己的家（#c3-sha）、誰占了港口（#rulers，原本的時間軸改寫）、
   人口大轉變（#c3-pop）、郭懷一事件（#c3-kuo）。
   用到 u4-common.js 的 $、$$、reliefMap、zoomButtons、marker 和顏色 NL、ES、ZH、QG、NA。 */
(function(){
const SRC=t=>`<p class="src">出處：${t}</p>`;
const ZB='周婉窈《少年臺灣史》',LW='李文成《上癮臺灣史》';
const RM=matchMedia('(prefers-reduced-motion: reduce)');

/* =========================================================
   1. 村社是自己的家：荷蘭人來以前／以後／村社的對策
   ========================================================= */
(function(){
  const svg=d3.select('#shaSvg');if(svg.empty())return;
  const V=[['新港社',70,300],['目加溜灣社',185,350],['蕭壠社',300,300],['麻豆社',415,350],['大目降社',530,300]];
  const HILL=[575,150];
  const tri=(g,x,y,cls)=>g.append('path').attr('class',cls||'sha-v').attr('d',`M${x},${y-20}L${x+20},${y+14}H${x-20}Z`);
  // 0 以前：鄰居之間的往來
  const g0=svg.append('g').attr('class','only0');
  const link=(a,b,t)=>{g0.append('line').attr('class','sha-link').attr('x1',a[1]).attr('y1',a[2]).attr('x2',b[1]).attr('y2',b[2]);
    if(t)g0.append('text').attr('class','sha-lt mid').attr('x',(a[1]+b[1])/2).attr('y',(a[2]+b[2])/2-14).attr('text-anchor','middle').text(t);};
  link(V[0],V[1],'交換東西');link(V[1],V[2]);link(V[2],V[3],'結盟');link(V[3],V[4]);link(V[4],['',HILL[0],HILL[1]]);g0.append('text').attr('class','sha-lt mid').attr('x',548).attr('y',236).attr('text-anchor','end').text('也會打仗');
  g0.append('text').attr('class','sha-head').attr('x',40).attr('y',70).text('每個社自己做主');
  g0.append('text').attr('class','sha-lt').attr('x',40).attr('y',104).text('沒有哪一個社管另一個社');
  // 1、2 以後：公司在上面多了一層
  const g1=svg.append('g').attr('class','only12');
  g1.append('rect').attr('class','sha-voc').attr('x',150).attr('y',36).attr('width',300).attr('height',78).attr('rx',10);
  g1.append('text').attr('class','sha-vt').attr('x',300).attr('y',70).attr('text-anchor','middle').text('荷蘭東印度公司');
  g1.append('text').attr('class','sha-vs').attr('x',300).attr('y',98).attr('text-anchor','middle').text('大員長官・赤崁地方會議');
  V.forEach(v=>g1.append('line').attr('class','sha-rule').attr('x1',300).attr('y1',114).attr('x2',v[1]).attr('y2',v[2]-24));
  // 藤杖：服從的社
  [0,1,2,4].forEach(i=>{const [,x,y]=V[i];const s=g1.append('g').attr('class','sha-staff').attr('transform',`translate(${x+28},${y-30})`);
    s.append('line').attr('x1',0).attr('y1',0).attr('x2',0).attr('y2',40);s.append('circle').attr('cx',0).attr('cy',-2).attr('r',5);});
  g1.append('text').attr('class','sha-lt only1').attr('x',300).attr('y',212).attr('text-anchor','middle').text('服從的社：頭目拿到藤杖');
  g1.append('text').attr('class','sha-warn only1').attr('x',415).attr('y',436).attr('text-anchor','middle').text('不服從：被出兵攻打');
  g1.append('text').attr('class','sha-lt').attr('x',HILL[0]).attr('y',HILL[1]+44).attr('text-anchor','middle').text('公司管不到');
  // 2 村社的對策
  const g2=svg.append('g').attr('class','only2');
  g2.append('rect').attr('class','sha-jp').attr('x',8).attr('y',150).attr('width',96).attr('height',50).attr('rx',10);
  g2.append('text').attr('class','sha-vt').attr('x',56).attr('y',184).attr('text-anchor','middle').text('日本');
  g2.append('path').attr('class','sha-arrow').attr('d','M70,272 C 40,250 40,230 52,206').attr('marker-end','url(#shaAr)');
  svg.append('defs').append('marker').attr('id','shaAr').attr('viewBox','0 0 10 10').attr('refX',7).attr('refY',5).attr('markerWidth',7).attr('markerHeight',7).attr('orient','auto')
    .append('path').attr('d','M0,0L10,5L0,10z').attr('class','sha-arhead');
  g2.append('circle').attr('class','sha-ring').attr('cx',415).attr('cy',344).attr('r',36);
  g2.append('text').attr('class','sha-warn').attr('x',415).attr('y',436).attr('text-anchor','middle').text('麻豆社：很會打仗');
  g2.append('text').attr('class','sha-lt').attr('x',120).attr('y',236).text('新港社：借日本的力量');
  // 村社（三種狀態都有）
  const gv=svg.append('g');
  V.forEach(([n,x,y])=>{tri(gv,x,y);gv.append('text').attr('class','sha-vn').attr('x',x).attr('y',y+42).attr('text-anchor','middle').text(n);});
  tri(gv,HILL[0],HILL[1],'sha-v hill');gv.append('text').attr('class','sha-vn').attr('x',HILL[0]).attr('y',HILL[1]-30).attr('text-anchor','middle').text('山裡的社');

  const CARD=[
   `<h3>每個社自己做主</h3><p>原住民族以「社」為單位生活。每個社有自己的頭目或領導的人，幾個社可能結成聯盟，也可能互相打仗，可是<b>沒有哪一個社管另一個社</b>。</p><p>臺南附近是西拉雅族的大社：新港社、目加溜灣社、蕭壠社、麻豆社、大目降社。</p>${SRC(ZB+'第二篇 2')}`,
   `<h3>社的上面，多了一層</h3><p>荷蘭東印度公司在每個社的上面，<b>多加了一層管理的人</b>。原本平等的社，變成一層一層往上管的金字塔。</p><p>服從的社，頭目每年到赤崁參加「地方會議」：長官請吃飯、送禮物，再發給一根鑲著公司銀色標誌的<b>藤杖</b>，代表公司承認他是頭目。</p><p>不服從的社會被出兵攻打。麻豆社的頭目就被殺了，換上願意服從的人，荷蘭人還叫其他社的壯丁一起去打。公司最多管到將近七萬人，但山區和東部很多社，公司一直管不到。</p>${SRC(ZB+'第二篇 2')}`,
   `<h3>村社也有自己的辦法</h3><p>村社不是只能聽話。<b>麻豆社</b>很會打仗，荷蘭人剛來的時候，曾經打死一整隊荷蘭士兵。</p><p><b>新港社</b>想借別人的力量：1627 年，十六個原住民跟著日本船長到日本，去見日本的將軍，想請日本幫忙。這件事讓荷蘭人很緊張。</p><p>後來南臺灣流行傳染病，很多年輕的勇士死了，荷蘭人趁這個機會出兵，大社一個一個被打敗，只好跟公司合作。</p>${SRC(ZB+'第二篇 2〈濱田彌兵衛事件〉；'+LW+' 02')}<div class="qbox"><b>想一想</b>如果你是麻豆社的頭目，你會跟荷蘭人打，還是跟他們合作？各有什麼好處和壞處？</div>`];
  const tabs=$$('#shaTabs [role=tab]');
  const show=i=>{svg.attr('data-s',i);tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;});
    $('#shaCard').setAttribute('aria-labelledby','shaT'+i);$('#shaCard').innerHTML=CARD[i];};
  tabs.forEach((t,i)=>{t.onclick=()=>show(i);t.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();const j=(i+d+tabs.length)%tabs.length;show(j);tabs[j].focus();}};});
  show(0);
})();

/* =========================================================
   2. 誰占了港口：時間軸地圖（原本的 rulers，文字改寫）
   ========================================================= */
(function(){
if(!$('#rulSvg'))return;
const EV=[[1624,'荷蘭人在明國軍隊的壓力下離開澎湖，轉到大員（今臺南安平）登陸，建立奧倫尼亞城，作為和中國、日本做生意的據點。','an'],
 [1626,'西班牙人登陸臺灣北部雞籠的社寮島（今基隆和平島），建立聖薩爾瓦多城。','kee'],
 [1627,'荷蘭人把奧倫尼亞城改名為「熱蘭遮城」。','an'],
 [1628,'西班牙人在淡水建立聖多明哥城，作為經營北部的據點。','tam'],
 [1635,'南臺灣流行傳染病以後，荷蘭人出兵攻打麻豆社，之後西南部的大社一個一個被迫服從公司。','an'],
 [1636,'荷蘭人出兵小琉球（今屏東琉球鄉），四百多個島上的原住民死去，活下來的人大多被帶走當奴隸；到 1645 年，島上的原住民全部被遷走。','an'],
 [1642,'荷蘭人派兵北上趕走西班牙人，勢力擴張到臺灣北部。','kee'],
 [1644,'滿人入關，明國的首都北京被攻下，清國開始統治中國。南方還有明國皇族繼續抵抗，後來叫做「南明」。',null],
 [1652,'漢人郭懷一帶著五千多人反抗荷蘭人，只有鐮刀和竹矛，敵不過火槍而失敗，叫做「郭懷一事件」（下面有詳細的說明）。','an'],
 [1653,'郭懷一事件以後，荷蘭人在赤崁蓋了普羅文西城（今天赤崁樓的位置），用來防衛和管理漢人。','chk'],
 [1661,'鄭成功（國姓爺）帶著大軍從金門出發，經過澎湖，4 月 30 日開進台江內海，五天內赤崁的普羅文西城投降，接著包圍熱蘭遮城。','chk'],
 [1662,'熱蘭遮城被圍了大約九個月，荷蘭人簽約投降，2 月 9 日離開大員。鄭氏政權開始統治臺灣西南部。同年 6 月鄭成功病逝，後來由兒子鄭經繼續統治。','an'],
 [1664,'荷蘭人想和清國合作對付鄭氏政權，又回到北部的雞籠，重建城堡。','kee'],
 [1668,'荷蘭人在雞籠的生意一直做不起來，放棄城堡，再度離開臺灣。','kee'],
 [1683,'清國派施琅攻打臺灣，鄭軍在澎湖戰敗，鄭克塽投降。','an'],
 [1684,'清國把臺灣西部的一部分畫進自己的領土。','an']];
const who=(y,part)=>part==='s'?(y<1624?null:y<1662?'nl':y<1684?'zh':'qg'):(y<1626?null:y<1642?'es':y<1662?'nl':y<1664?'zh':y<1668?'nl':y<1684?'zh':'qg');
const WHO={nl:['荷蘭人',NL],es:['西班牙人',ES],zh:['鄭氏政權',ZH],qg:['清國',QG]};
const TXT={nl:'#8A5A00',es:'#A33F00',zh:'#0072B2',qg:'#8F3F73',na:'#00684B'},ONC={nl:'#1b1b1b',es:'#fff',zh:'#fff',qg:'#1b1b1b',na:'#1b1b1b'};
const rm=reliefMap('#rulSvg',{crop:[119.3,122.2,21.85,25.4],maxZoom:5});zoomButtons($('#rulBox'),rm);
/* 勢力範圍：顏色只塗在陸地上（用地形圖當遮罩），中間濃、外面淡；海上再畫一圈虛線。換人管的時候顏色慢慢變。 */
const zl=rm.landLayer();let zi=0;
const zone=(lon,lat,r)=>{const p=rm.P(lon,lat),id='rulz'+(zi++);
  const gd=rm.svg.select('defs').append('radialGradient').attr('id',id).attr('class','zgrad');
  [[0,.78],[.55,.6],[.85,.25],[1,0]].forEach(([o,a])=>gd.append('stop').attr('offset',o).attr('stop-color','currentColor').attr('stop-opacity',a));
  const c=zl.append('circle').attr('cx',p[0]).attr('cy',p[1]).attr('r',r).attr('fill',`url(#${id})`).attr('class','zone');
  const ring=rm.g.insert('circle','.zs').attr('cx',p[0]).attr('cy',p[1]).attr('r',r*.8).attr('class','zring');
  return {set(col,on){gd.style('color',col);ring.style('stroke',col);c.style('opacity',on?1:.6);}};};
const zS=zone(120.25,23.05,185),zN=zone(121.6,25.08,120);
const tagS=rm.pin(119.95,22.35),tagN=rm.pin(120.2,25.2);
[tagS,tagN].forEach(t=>{t.append('rect').attr('class','ztag-bg').attr('rx',10).attr('height',32).attr('y',-22);t.append('text').attr('class','ztag').attr('y',0);});
const FORTS=[['熱蘭遮城',120.1603,23.0016,1624,'l'],['普羅文西城',120.2025,22.9975,1653,'r'],['聖薩爾瓦多城',121.765,25.16,1626,'t'],['聖多明哥城',121.433,25.175,1628,'l'],['承天府',120.205,22.99,1662,'b']];
const VIL=[['新港社',120.296,23.07,'r'],['目加溜灣社',120.30,23.13,''],['蕭壠社',120.17,23.17,'l'],['麻豆社',120.245,23.19,'t'],['大目降社',120.32,23.02,''],['大雞籠社',121.73,25.12,'b'],['小琉球',120.37,22.34,'r']];
VIL.forEach(v=>{const p=rm.P(v[1],v[2]);const g=rm.g.insert('g','.zs').attr('class','vil').attr('data-n',v[0]).attr('transform',`translate(${p[0]},${p[1]})`);g.append('path').attr('d','M0,-11L11,8H-11Z').attr('fill','#00684B').attr('stroke','#fff').attr('stroke-width',2);if(v[3])g.append('text').attr('x',v[3]==='l'?-15:v[3]==='r'?15:0).attr('y',v[3]==='t'?-16:v[3]==='b'?32:8).attr('text-anchor',v[3]==='l'?'end':v[3]==='r'?'start':'middle').attr('class','vil-t').text(v[0]);});
const lqk=rm.g.select('.vil[data-n="小琉球"]');
const fMk=FORTS.map(f=>marker(rm,f[1],f[2],{label:f[0],color:'#10313b',r:6,side:f[4]}));
$('#rulEras').innerHTML=['s','n'].map(part=>{let out='',y0=1620,cur=who(1620,part);for(let y=1621;y<=1691;y++){const w=y<=1690?who(y,part):'__';if(w!==cur){if(cur)out+=`<i style="left:${(y0-1620)/70*100}%;width:${(y-y0)/70*100}%;background:${WHO[cur][1]};color:${cur==='zh'?'#fff':'#1b1b1b'}">${(y-y0)>=8?WHO[cur][0].replace('政權','').replace('人',''):''}</i>`;y0=y;cur=w;}}return `<div class="yb-row"><span>${part==='s'?'南部':'北部'}</span><div>${out}</div></div>`;}).join('');
$('#rulTicks').innerHTML=[1620,1630,1640,1650,1660,1670,1680,1690].map(y=>`<span style="left:${(y-1620)/70*100}%">${y}</span>`).join('')+EV.map(e=>`<b style="left:${(e[0]-1620)/70*100}%"></b>`).join('');
let lastY=null;
function drawYear(y){if(y===lastY)return;lastY=y;const s=who(y,'s'),n=who(y,'n');
  zS.set(s?WHO[s][1]:NA,!!s);zN.set(n?WHO[n][1]:NA,!!n);
  [[tagS,s,'南部'],[tagN,n,'北部']].forEach(([t,w,p])=>{const txt=w?`${p}港口：${WHO[w][0]}`:`${p}：原住民族`;t.select('text').text(txt).attr('fill',TXT[w||'na']);const bb=t.select('text').node().getBBox();t.select('rect').attr('x',bb.x-10).attr('width',bb.width+20);});
  fMk.forEach((m,i)=>m.style('display',y>=FORTS[i][3]&&!(FORTS[i][0]==='承天府'&&y>=1684)?null:'none'));
  lqk.style('opacity',y>=1645?.35:1);
  const past=EV.filter(e=>e[0]<=y),e=past[past.length-1],exact=EV.find(x=>x[0]===y);
  const china=y<1644?'明國':y<1662?'清國（南方還有南明在抵抗）':'清國';
  $('#rulCard').innerHTML=`<div class="yr">${y}<small>年</small></div><div class="meta">這時候統治中國的：${china}</div>
   <div class="who2"><span style="background:${s?WHO[s][1]:NA};color:${ONC[s||'na']}">南部港口：${s?WHO[s][0]:'原住民族'}</span><span style="background:${n?WHO[n][1]:NA};color:${ONC[n||'na']}">北部港口：${n?WHO[n][0]:'原住民族'}</span><span style="background:${NA};color:${ONC.na}"><svg viewBox="-7 -7 14 14" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M0,-6L6,4H-6Z" fill="#1b1b1b"/></svg>原住民族村社：一直都在</span></div>
   ${s||n?'<p class="note" style="margin-top:6px">外來的人主要占港口和附近的平原。山區、東部和很多村社，仍然是原住民族自己生活、自己管理的地方。</p>':''}
   ${exact?`<span class="k">這一年發生了</span><p style="margin-top:2px">${exact[1]}</p>`:e?`<span class="k">最近一件大事（${e[0]} 年）</span><p style="margin-top:2px">${e[1]}</p>`:'<p>這時候還沒有歐洲人在臺灣建立據點。中國和日本的海商、海盜會到臺灣西南海邊做生意或躲藏。澎湖屬於明國，臺灣不是。</p>'}
   ${SRC(ZB+'第二篇 1–4')}`;
  $('#rulYear').setAttribute('aria-valuetext',y+' 年');}
$('#rulYear').addEventListener('input',e=>{stopRul();drawYear(+e.target.value);});
let rulT=null;function stopRul(){if(rulT){clearInterval(rulT);rulT=null;$('#rulPlay').innerHTML='<i class="ic ic-play" aria-hidden="true"></i>';$('#rulPlay').setAttribute('aria-label','播放');}}
$('#rulPlay').onclick=()=>{if(rulT){stopRul();return;}const r=$('#rulYear');if(+r.value>=1690)r.value=1620;$('#rulPlay').innerHTML='<i class="ic ic-pause" aria-hidden="true"></i>';$('#rulPlay').setAttribute('aria-label','暫停');
  rulT=setInterval(()=>{let v=+r.value+1;if(v>1690){stopRul();return;}r.value=v;drawYear(v);},RM.matches?600:260);};
drawYear(1624);
})();

/* =========================================================
   3. 人口大轉變（單位：萬人；數字是歷史學家的估計）
   ========================================================= */
(function(){
  const box=$('#popChart');if(!box)return;
  const MAX=13;const pc=v=>(v/MAX*100).toFixed(2)+'%';
  const NAS='<svg class="pop-ico" viewBox="-7 -7 14 14" aria-hidden="true"><path d="M0,-6L6,4H-6Z"/></svg>',HAN='<svg class="pop-ico" viewBox="-7 -7 14 14" aria-hidden="true"><rect x="-5" y="-5" width="10" height="10"/></svg>';
  // seg: [from,to,class]
  const G=[{t:'荷蘭時期（1650 年代）',rows:[
     {k:'na',ic:NAS,n:'原住民：公司管得到的村社',seg:[[0,6,'na'],[6,7,'na est']],v:'約 6–7 萬'},
     {k:'na',ic:NAS,n:'原住民：全島',seg:[[0,10,'na unk']],q:1,v:'可能十多萬，沒辦法算清楚'},
     {k:'han',ic:HAN,n:'漢人',seg:[[0,3,'han'],[3,5,'han est']],v:'約 3 萬（最高的估計 5 萬）'}]},
   {t:'鄭氏時期快結束時（1680 年左右）',rows:[
     {k:'na',ic:NAS,n:'原住民：全島',seg:[[0,10,'na unk']],q:1,v:'沒有新的估計數字'},
     {k:'han',ic:HAN,n:'漢人',seg:[[0,3.65,'han army'],[3.65,11,'han'],[11,12,'han est']],v:'可能高達 11–12 萬'}]}];
  const row=r=>`<div class="pop-row"><div class="pop-n">${r.ic}${r.n}</div><div class="pop-bar">${r.seg.map(s=>`<i class="${s[2]}" style="left:${pc(s[0])};width:${pc(s[1]-s[0])}"></i>`).join('')}${r.q?`<span class="pop-q" style="left:${pc(10)}">？</span>`:''}</div><div class="pop-v">${r.v}</div></div>`;
  const axis=`<div class="pop-ax" aria-hidden="true">${[0,2,4,6,8,10,12].map(v=>`<span style="left:${pc(v)}">${v}${v?' 萬':''}</span>`).join('')}</div>`;
  const grp=(g,i)=>`<div class="pop-g${i?' later':''}"><h3>${g.t}</h3>${g.rows.map(row).join('')}${i?'<p class="pop-army"><i class="han army"></i>深色那一段：跟著鄭軍來的士兵和家眷，約 3.6–3.7 萬人</p>':''}</div>`;
  const key=`<p class="pop-key"><span><i class="na"></i>書上的估計</span><span><i class="na est"></i>可能更多（估計的範圍）</span><span><i class="na unk"></i>沒辦法算清楚</span></p>`;
  let guessed=false;
  const draw=()=>{box.innerHTML=grp(G[0],0)+(guessed?grp(G[1],1):`<div class="pop-g later pop-hide"><h3>${G[1].t}</h3><p>先在右邊猜一猜，再看答案。</p></div>`)+axis+key;};
  draw();
  const card=$('#popCard');
  card.innerHTML=`<h3>先猜一猜</h3><p>鄭氏政權統治臺灣快結束的時候（1680 年左右），島上的<b>漢人</b>和<b>原住民</b>，哪一邊比較多？</p>
   <div class="pop-guess" role="group" aria-label="選一個答案"><button type="button" data-g="na">原住民比較多</button><button type="button" data-g="han">漢人可能已經比較多</button><button type="button" data-g="eq">差不多</button></div><div id="popFb"></div>`;
  card.querySelector('.pop-guess').onclick=e=>{const b=e.target.closest('button');if(!b)return;
    card.querySelectorAll('.pop-guess button').forEach(x=>{x.setAttribute('aria-pressed',x===b);});
    guessed=true;draw();
    $('#popFb').innerHTML=`<p style="margin-top:10px">${b.dataset.g==='han'?'<b class="ok">猜對了。</b>':'<b class="no">答案可能和你想的不一樣。</b>'}荷蘭時期，原住民比漢人多很多。鄭氏政權帶來三萬多名士兵和家眷，加上後來不斷搬來的移民，到這時候，<b>漢人可能已經開始比原住民多</b>。這是臺灣歷史上很大的轉變。</p>
     <p class="note" style="margin-top:8px">這些都是歷史學家的估計。那時候沒有全島的人口調查，所以只能寫「大約」「可能」。</p>
     <p style="margin-top:8px">為什麼荷蘭時期只有漢人搬來？公司本來也找日本人來種甘蔗，可是 1635 年日本禁止人民出海，後來就只剩下漢人來開墾。</p>
     ${SRC(ZB+'第二篇 2、4')}
     <div class="qbox"><b>想一想</b>如果鄭成功沒有來，荷蘭人繼續統治臺灣，今天臺灣的人口可能會是什麼樣子？</div>`;};
})();

/* =========================================================
   4. 郭懷一事件（1652）：一格代表 1,000 個漢人
   ========================================================= */
(function(){
  const grid=$('#kuoGrid');if(!grid)return;
  grid.innerHTML=Array.from({length:20},(_,i)=>`<i data-i="${i}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5L15 15M15 5L5 15"/></svg></i>`).join('');
  const cells=$$('#kuoGrid i');
  const ST=[
   {t:'1652 年以前：大約兩萬個漢人',g:0,d:'荷蘭東印度公司從福建招來很多漢人，在赤崁一帶和今天的高雄種甘蔗、種稻米。郭懷一事件的時候，臺灣大約有<b>兩萬個漢人</b>。',src:ZB+'第二篇 2'},
   {t:'原因一：甘蔗田突然少了很多',g:0,d:'1651 年，種甘蔗的田一下子少了很多。很多人沒有工作，農夫和工人的生活變得很苦。',src:ZB+'第二篇 2〈郭懷一事件〉'},
   {t:'原因二：人頭稅',g:0,d:'公司向每一個漢人收「人頭稅」。漢人不滿意稅收得太多，也不滿意收稅的方式。',src:ZB+'第二篇 2〈郭懷一事件〉'},
   {t:'1652 年 9 月 7 日：起事',g:1,d:'郭懷一等人帶頭在赤崁起來反抗。參加的人大約有 <b>5,000</b> 個，差不多<b>每四個漢人就有一個</b>。可是他們沒有槍，大多只拿著鐮刀和竹矛。',src:ZB+'第二篇 2〈郭懷一事件〉'},
   {t:'結果：很多人死了',g:2,d:'荷蘭人派出火槍隊，又找來將近一千個原住民幫忙，答應每殺一個起事的漢人，就給一塊粗棉布當獎賞。郭懷一被新港社的人殺死。前後大約 <b>4,000</b> 個漢人被殺或餓死，差不多<b>每五個漢人就有一個</b>。',src:ZB+'第二篇 2〈郭懷一事件〉；'+LW+' 02'},
   {t:'後來：公司改了什麼？',g:2,d:'1653 年，公司取消人頭稅，改成收固定金額的稅。同一年，公司在赤崁街的北邊蓋了普羅文西城（今天赤崁樓的位置），用來防衛，也用來管理漢人。',src:ZB+'第二篇 2'}];
  let i=0;
  const key=g=>`<span><i class="k0"></i>當時的漢人（一格約 1,000 人）</span>${g>=1?'<span><i class="k1"></i>參加起事（約 5,000 人）</span>':''}${g>=2?'<span><i class="k2"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5L15 15M15 5L5 15"/></svg></i>被殺或餓死（約 4,000 人）</span>':''}`;
  const draw=()=>{const s=ST[i];
    cells.forEach((c,k)=>{c.classList.toggle('j',s.g>=1&&k<5);c.classList.toggle('d',s.g>=2&&k<4);});
    grid.setAttribute('aria-label',s.g===0?'約兩萬名漢人，每一格代表一千人':s.g===1?'兩萬名漢人裡，約五千人參加起事':'兩萬名漢人裡，約五千人參加起事，約四千人被殺或餓死');
    $('#kuoKey').innerHTML=key(s.g);
    $('#kuoCard').innerHTML=`<p class="kuo-step">第 ${i+1} 步，共 ${ST.length} 步</p><h3>${s.t}</h3><p>${s.d}</p>${SRC(s.src)}
     ${i===ST.length-1?`<div class="qbox"><b>想一想</b>起事的漢人比荷蘭士兵多很多，為什麼還是失敗了？荷蘭人為什麼要找原住民幫忙？</div>
       <details class="kuo-more"><summary>看看歷史學家怎麼說</summary><p>人數多的一方，打不過武器強的統治者，這在臺灣歷史上一再發生。外來的統治者人很少，常常利用一群在地人去打另一群在地人。</p>${SRC(ZB+'第二篇 2〈郭懷一事件〉')}</details>`:''}
     <div class="kuo-nav"><button type="button" class="bigbtn alt" id="kuoPrev" ${i?'':'disabled'}>上一步</button><button type="button" class="bigbtn" id="kuoNext">${i<ST.length-1?'下一步':'從頭再看一次'}</button></div>`;
    $('#kuoPrev').onclick=()=>{i=Math.max(0,i-1);draw();$('#kuoPrev').focus();};
    $('#kuoNext').onclick=()=>{i=i<ST.length-1?i+1:0;draw();$('#kuoNext').focus();};};
  draw();
})();
})();
