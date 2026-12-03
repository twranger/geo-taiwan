/* 第四單元第五章：1661–1662 鄭荷之戰。
   5-1 領航員挑戰（原 old-luermen.js，2026-12-03 改兵力說法和結局）、5-2 圍城九個月、5-3 投降條約。
   出處寫在畫面上；書的原文不放進專案。 */
(function(){
/* =========================================================
   5. 1661: be Koxinga's navigator
   ========================================================= */
(function(){
const svg=d3.select('#lmSvg');const defs=svg.append('defs');
const sg=defs.append('linearGradient').attr('id','lmSea').attr('x1',0).attr('x2',1);
sg.append('stop').attr('offset',0).attr('stop-color','#4f9ec2');sg.append('stop').attr('offset',1).attr('stop-color','#79bad6');
const wp=defs.append('pattern').attr('id','lmWave').attr('width',44).attr('height',24).attr('patternUnits','userSpaceOnUse');
wp.append('path').attr('d','M2 13q9-7 18 0t18 0').attr('fill','none').attr('stroke','#ffffff50').attr('stroke-width',1.6);
svg.append('rect').attr('width',720).attr('height',480).attr('fill','url(#lmSea)');
svg.append('rect').attr('width',720).attr('height',480).attr('fill','url(#lmWave)');
// inner sea
svg.append('path').attr('fill','#a8d8e8').attr('d','M150 0 L566 0 Q600 80 586 150 Q608 210 590 262 Q602 330 556 382 Q520 440 476 480 L392 480 Q350 410 334 330 Q326 290 304 262 L296 230 Q250 180 205 140 Z');
// shallow shoals near Luermen (underwater)
[[205,132,26,12],[232,150,22,9],[180,118,16,8],[262,168,20,8],[218,112,14,7]].forEach(([x,y,rx,ry])=>svg.append('ellipse').attr('cx',x).attr('cy',y).attr('rx',rx).attr('ry',ry).attr('fill','#d9e8c9').attr('opacity',.75));
// east land
svg.append('path').attr('fill','#cfe3b0').attr('stroke','#9fbf82').attr('d','M566 0 L720 0 L720 480 L476 480 Q520 440 556 382 Q602 330 590 262 Q608 210 586 150 Q600 80 566 0 Z');
// fields and villages on land
[[640,90],[660,170],[628,330],[668,400],[690,250]].forEach(([x,y])=>{const g=svg.append('g').attr('transform',`translate(${x},${y})`);for(let i=0;i<3;i++)for(let j=0;j<2;j++)g.append('rect').attr('x',i*13).attr('y',j*10).attr('width',12).attr('height',9).attr('fill',(i+j)%2?'#b8d88a':'#c6e09b');});
// sand barrier islands
const SAND='#ecdca8',SANDL='#cdb877';
svg.append('path').attr('fill',SAND).attr('stroke',SANDL).attr('d','M112 0 L146 0 Q174 58 192 108 Q188 118 180 114 Q156 58 112 0 Z');
svg.append('path').attr('fill',SAND).attr('stroke',SANDL).attr('d','M214 142 Q248 168 282 204 Q279 213 270 211 Q236 182 207 150 Q205 142 214 142 Z');
svg.append('path').attr('fill',SAND).attr('stroke',SANDL).attr('d','M300 246 Q326 242 336 262 Q346 300 354 340 Q368 400 394 480 L374 480 Q350 410 337 352 Q328 302 307 270 Q296 256 300 246 Z');
// labels
const lab=(x,y,t,c,o={})=>svg.append('text').attr('x',x).attr('y',y).attr('class','lm-lab'+(c?' '+c:'')).attr('text-anchor',o.a||'middle').attr('transform',o.r?`rotate(${o.r} ${x} ${y})`:null).text(t);
lab(90,330,'臺灣海峽','sea');lab(450,150,'台江內海','sea2');lab(646,40,'臺灣本島','land');
lab(238,172,'北線尾','sand',{r:42});lab(356,410,'七鯤身','sand',{r:70});lab(166,58,'加老灣','sand',{r:58});
lab(150,150,'鹿耳門水道','ch',{a:'end'});lab(262,270,'大員港道','ch',{a:'end'});
// forts
function fort(x,y,name,side){const g=svg.append('g').attr('class','lm-fort').attr('transform',`translate(${x},${y})`);
  g.append('path').attr('d','M-12 8V-6h4v-4h4v4h8v-4h4v4h4V8z').attr('fill','#8a5a33').attr('stroke','#fff').attr('stroke-width',1.5);
  g.append('path').attr('d','M0 -10V-22l10 4-10 4').attr('fill','#e07a2f').attr('stroke','#5a3d22').attr('stroke-width',1);
  g.append('text').attr('class','lm-lab fort').attr('x',side==='b'?0:side==='l'?-16:16).attr('y',side==='b'?30:6).attr('text-anchor',side==='b'?'middle':side==='l'?'end':'start').text(name);return g;}
const fZ=fort(320,262,'熱蘭遮城','r'),fP=fort(612,262,'普羅民遮城','b');
svg.append('text').attr('class','lm-lab small').attr('x',612).attr('y',316).attr('text-anchor','middle').text('（赤崁）');
svg.append('g').attr('transform','translate(572,230)').call(g=>{g.append('circle').attr('r',4).attr('fill','#2a6fb0');g.append('text').attr('class','lm-lab small').attr('x',6).attr('y',-14).attr('text-anchor','start').text('禾寮港');});
// Dutch ships guarding the main channel
function junk(g,col,sail){g.append('path').attr('d','M-14 2h28l-6 8h-16z').attr('fill',col);g.append('path').attr('d','M-3 2V-16M6 2V-10').attr('stroke','#5a3d22').attr('stroke-width',1.5);
  g.append('path').attr('d','M-3 -15q-9 7 0 15M6 -9q-6 5 0 10').attr('fill',sail).attr('stroke','#5a3d22').attr('stroke-width',.8);}
function dship(x,y){const g=svg.append('g').attr('transform',`translate(${x},${y})`);g.append('path').attr('d','M-16 2h32l-6 9h-20z').attr('fill','#3a2c22');
  g.append('path').attr('d','M0 2V-20').attr('stroke','#3a2c22').attr('stroke-width',1.6);g.append('rect').attr('x',-9).attr('y',-18).attr('width',18).attr('height',14).attr('fill','#fff').attr('stroke','#3a2c22').attr('stroke-width',.8);
  [['#e07a2f',-20],['#fff',-17],['#2a6fb0',-14]].forEach(([c,yy])=>g.append('rect').attr('x',1).attr('y',yy-4).attr('width',10).attr('height',3).attr('fill',c));return g;}
dship(288,232);dship(354,232);
const fx=svg.append('g');// effects
const routes=svg.append('g');
// fleet
const fleet=[0,1,2,3,4].map(i=>{const g=svg.append('g').attr('class','lm-ship');junk(g,'#7a4a22',i%2?'#d9462b':'#f0b23c');return g;});
const RT={start:'M40 196 L60 200',A:'M60 200 C150 220 220 232 268 234',Aback:'M268 234 C220 232 140 220 60 200',
  B1:'M60 200 C110 170 160 126 196 124',B2:'M196 124 C232 140 300 180 420 220 S530 248 556 246',
  Bstuck:'M196 124 C206 128 212 132 218 136',Bback:'M196 124 C150 130 110 170 60 200',
  Z:'M556 246 C500 250 420 254 360 256',Zback:'M360 256 C430 254 500 250 556 246'};
const pathNode=d=>{const p=routes.append('path').attr('d',d).attr('fill','none').attr('stroke','none');return p.node();};
let busy=false;
function sail(key,ms,done,opt={}){const pn=pathNode(RT[key]),L=pn.getTotalLength(),gap=opt.gap??16;busy=true;
  if(opt.trail)routes.append('path').attr('d',RT[key]).attr('class','lm-trail').attr('stroke',opt.trail);
  const t=d3.timer(el=>{const f=Math.min(1,el/ms);fleet.forEach((g,i)=>{const d=Math.max(0,f*L-i*gap*(1-f*0.3)),p=pn.getPointAtLength(Math.min(L,d)),q=pn.getPointAtLength(Math.min(L,d+2));
      const back=q.x<p.x-0.01;const off=[[0,0],[-4,-14],[-4,14],[-8,-26],[-8,26]][i];
      g.attr('transform',`translate(${p.x+off[0]*0.6},${p.y+off[1]*0.55}) scale(${back?-1:1},1)${opt.tilt&&f>0.7?` rotate(${opt.tilt*(f-0.7)/0.3})`:''}`);});
    if(f>=1){t.stop();busy=false;done&&done();}});}
function placeAt(key){const pn=pathNode(RT[key]),L=pn.getTotalLength();fleet.forEach((g,i)=>{const p=pn.getPointAtLength(Math.max(0,L-i*16)),off=[[0,0],[-4,-14],[-4,14],[-8,-26],[-8,26]][i];g.attr('transform',`translate(${p.x+off[0]*0.6},${p.y+off[1]*0.55})`);});}
function boom(x,y,n=6){for(let i=0;i<n;i++){const c=fx.append('circle').attr('cx',x+rnd(-18,18)).attr('cy',y+rnd(-12,12)).attr('r',2).attr('fill','#fff').attr('opacity',.95);
  c.transition().delay(i*160).duration(700).attr('r',rnd(10,18)).attr('opacity',0).remove();
  const s=fx.append('circle').attr('cx',x+rnd(-10,10)).attr('cy',y+rnd(-8,8)).attr('r',3).attr('fill','#ff9a3c');s.transition().delay(i*160).duration(300).attr('r',8).attr('opacity',0).remove();}}
const rnd=(a,b)=>a+Math.random()*(b-a);
// state
let step='route',miss=0,moon=1,month='1661 年 4 月';
const card=$('#lmCard'),tideBox=$('#lmTide');
const setDate=t=>{$('#lmDate').textContent=t;};
const setTry=()=>{$('#lmTry').textContent=miss?`選錯 ${miss} 次`:'';};
function cardRoute(){step='route';card.innerHTML=`<span class="pill" style="background:#2a6fb0">第 1 關　選航道</span>
  <h3 style="margin-top:8px">要從哪裡開進台江內海？</h3>
  <p>1661 年 4 月，鄭成功帶著<b>一萬多到兩萬多名</b>士兵（不同資料寫的人數不一樣）、幾百艘船從金門出發，先在澎湖停留等待風向，現在來到台江內海外面。荷蘭人的熱蘭遮城就守在內海的入口。</p>
  <div class="choice"><button data-c="A"><b>走大員港道</b><span>水比較深，大船好走。可是熱蘭遮城就在旁邊，城上有大砲，荷蘭戰船也守在這裡。</span></button>
  <button data-c="B"><b>走鹿耳門水道</b><span>離熱蘭遮城比較遠，荷蘭人幾乎沒有防守。可是水很淺、沙洲很多，大船很容易卡住。</span></button></div>
  <details class="hintd"><summary>問問何斌</summary><p>何斌以前替荷蘭人工作，後來跑到廈門投靠鄭成功，還帶去一張臺灣的地圖。他說：「鹿耳門雖然淺，可是漲潮的時候，船開得過去。」</p></details>`;}
function cardTide(){step='tide';tideBox.hidden=false;card.innerHTML=`<span class="pill" style="background:#2a6fb0">第 2 關　等水漲</span>
  <h3 style="margin-top:8px">水好淺！什麼時候才過得去？</h3>
  <p>鹿耳門的沙洲很多，船底下要有大約 <b>1.8 公尺</b>深的水才不會卡住（示意）。海水每天漲潮、退潮兩次，而且每個月不同的日子，漲潮的高度也不一樣。</p>
  <p>在地圖下方<b>選一個日子、拉動時間</b>，看看水有多深。覺得可以了，就按「出發！」</p>
  <details class="hintd"><summary>小提示</summary><p>農曆初一（看不到月亮）和十五（滿月）前後，月亮和太陽一起拉動海水，漲潮特別高，叫做「大潮」。</p><p>還要選<b>白天</b>：晚上看不見水道和沙洲，船隊很容易撞上去。</p></details>
  <p class="lm-msg" id="lmMsg"></p>`;drawTide();}
function cardAttack(){step='attack';card.innerHTML=`<span class="pill" style="background:#2a6fb0">第 3 關　先攻哪裡？</span>
  <h3 style="margin-top:8px">船隊在禾寮港登陸了</h3><p>內海裡有兩座荷蘭人的城堡，要先攻哪一座？</p>
  <div class="choice"><button data-c="Z"><b>攻打熱蘭遮城</b><span>荷蘭人在臺灣最堅固的城，城牆又高又厚，有很多大砲。打下來，荷蘭人就輸了。</span></button>
  <button data-c="P"><b>攻打普羅民遮城</b><span>就在赤崁，城比較小、守軍比較少，周圍是漢人的農田，有糧食。</span></button></div>`;}
function cardSiege(){step='siege';card.innerHTML=`<span class="pill" style="background:#2a6fb0">第 4 關　最後一戰</span>
  <h3 style="margin-top:8px">熱蘭遮城要怎麼拿下？</h3><p>荷蘭長官揆一帶著士兵守在熱蘭遮城裡，不肯交出城堡。</p>
  <div class="choice"><button data-c="hit"><b>再強攻一次</b><span>集合所有士兵和大砲，一口氣衝進去。</span></button>
  <button data-c="wait"><b>包圍起來，等他們出來談判</b><span>守住四周，不讓糧食和援兵進城，慢慢等。</span></button></div>`;}
function bad(title,txt,again){miss++;setTry();card.innerHTML=`<span class="pill" style="background:var(--typhoon)">糟糕！</span><h3 style="margin-top:8px">${title}</h3>${txt}<button class="bigbtn" data-act="${again}">再選一次</button>`;}
function title(){return miss===0?'神機妙算的領航員':miss<=2?'經驗豐富的領航員':'越挫越勇的領航員';}
card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;const c=b.dataset.c,a=b.dataset.act;
  if(a==='route'){placeAt('start');cardRoute();return;}
  if(a==='attack'){placeAt('B2');cardAttack();return;}
  if(a==='siege'){cardSiege();return;}
  if(a==='next'){tideBox.hidden=true;cardAttack();return;}
  if(a==='replay'){reset();return;}
  if(c==='A'){sail('A',2200,()=>{boom(284,236,9);setTimeout(()=>sail('Aback',1800,()=>{}),900);
      bad('砲火太猛了！','<p>船隊一靠近，熱蘭遮城的大砲和荷蘭戰船就一起開火，好幾艘船被打中，只好退回外海。</p><p class="note">荷蘭人最重視這條航道，把大砲和戰船都放在這裡。</p>','route');});}
  if(c==='B'){sail('B1',2200,()=>cardTide());}
  if(c==='Z'){sail('Z',1800,()=>{boom(328,258,10);setTimeout(()=>sail('Zback',1600),900);
      bad('城牆太堅固了！','<p>士兵衝了好幾次都攻不上去，死傷很多，只好退回來。</p><p class="note">歷史上，鄭軍在 1661 年 5 月底真的強攻過熱蘭遮城，結果失敗，死傷很多。</p>','attack');});}
  if(c==='P'){boom(612,258,4);fP.select('path:last-of-type').transition().duration(600).attr('fill','#2a6fb0');setDate('1661 年 5 月 4 日');
    card.innerHTML=`<span class="pill" style="background:var(--leaf)">成功！</span><h3 style="margin-top:8px">普羅民遮城投降了</h3><p>普羅民遮城的守軍只有一百多人，被團團圍住。5 月 4 日，雙方<b>談好條件</b>，城裡的荷蘭人投降。鄭軍拿到了糧食，也有了在臺灣的據點。</p><button class="bigbtn" data-act="siege">下一關</button>`;}
  if(c==='hit'){sail('Z',1800,()=>{boom(328,258,10);setTimeout(()=>sail('Zback',1600),900);bad('還是攻不下來！','<p>熱蘭遮城的城牆和大砲太厲害了，硬打只會損失更多士兵。</p>','siege');});}
  if(c==='wait')siege();});
function siege(){busy=true;const ring=fx.append('circle').attr('cx',322).attr('cy',262).attr('r',40).attr('class','lm-ring');
  const M=['1661 年 5 月','1661 年 6 月','1661 年 7 月','1661 年 8 月','1661 年 9 月','1661 年 10 月','1661 年 11 月','1661 年 12 月','1662 年 1 月','1662 年 2 月 1 日'];let i=0;
  card.innerHTML=`<span class="pill" style="background:#2a6fb0">包圍中……</span><h3 style="margin-top:8px" id="lmSiegeT">${M[0]}</h3><p>城裡的糧食一天天變少，荷蘭人派來的援兵也打不進來。</p>`;
  const t=setInterval(()=>{i++;setDate(M[i]);$('#lmSiegeT')&&($('#lmSiegeT').textContent=M[i]);if(i%3===0)boom(322,262,2);
    if(i>=M.length-1){clearInterval(t);busy=false;fZ.select('path:last-of-type').transition().duration(600).attr('fill','#2a6fb0');ring.transition().duration(800).attr('opacity',0).remove();
      card.innerHTML=`<span class="pill" style="background:var(--leaf)">完成！</span><h3 style="margin-top:8px">1662 年 2 月 1 日，荷蘭人簽約投降</h3>
       <p>熱蘭遮城被圍了大約九個月。荷蘭長官揆一和國姓爺談判，雙方簽下條約；2 月 9 日，荷蘭人搭船離開。荷蘭東印度公司在臺灣 38 年的統治就此結束。</p>
       <div class="lm-score"><b>${title()}</b><span>${miss?`一路上選錯 ${miss} 次。`:'一次都沒有選錯！'}</span></div>
       <div class="qbox"><b>想一想</b>鄭軍能開進台江內海，和沙洲、潮汐有什麼關係？如果你是荷蘭人，會怎麼守？</div>
       <button class="bigbtn alt" data-act="replay" style="margin-top:12px">再玩一次</button>`;}},420);}
function reset(){fx.selectAll('*').remove();routes.selectAll('*').remove();miss=0;setTry();setDate('1661 年 4 月');tideBox.hidden=true;
  [fZ,fP].forEach(f=>f.select('path:last-of-type').attr('fill','#e07a2f'));placeAt('start');cardRoute();}
/* ---- tide panel ---- */
const MOONS=[[1,'初一','大潮',1.0,12.6],[8,'初八','小潮',0.42,18.8],[15,'十五','大潮',0.95,12.2],[23,'廿三','小潮',0.45,6.4]];
const depth=(t,m)=>{const M=MOONS.find(x=>x[0]===m);return 1.1+M[3]*Math.cos(2*Math.PI*(t-M[4])/12.42);};
const NEED=1.8,isNight=t=>t<6||t>18.5;
moon=8;
$('#lmMoons').innerHTML=MOONS.map(([d,n])=>{const f={1:'M0 0',8:'',15:'',23:''};return `<button role="radio" data-m="${d}" aria-checked="${d===moon}"><svg viewBox="-12 -12 24 24" width="26" height="26" aria-hidden="true"><circle r="10" fill="${d===1?'#34495e':'#f7f1c8'}" stroke="#34495e" stroke-width="1.5"/>${d===8?'<path d="M0 -10A10 10 0 0 0 0 10Z" fill="#34495e"/>':d===23?'<path d="M0 -10A10 10 0 0 1 0 10Z" fill="#34495e"/>':''}</svg>${n}</button>`;}).join('');
$('#lmMoons').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;moon=+b.dataset.m;$$('#lmMoons [data-m]').forEach(x=>x.setAttribute('aria-checked',+x.dataset.m===moon));drawTide();});
$('#lmTime').addEventListener('input',drawTide);
const sec=d3.select('#lmSec'),cur=d3.select('#lmCurve');
const hh=t=>`${String(Math.floor(t)).padStart(2,'0')}:${String(Math.round((t%1)*60)).padStart(2,'0')}`;
function drawTide(){const t=+$('#lmTime').value,d=depth(t,moon),night=isNight(t);$('#lmTimeV').textContent=hh(t)+(night?' 晚上':' 白天');
  // cross-section
  sec.selectAll('*').remove();const S=46,bed=172,surf=bed-d*S;
  sec.append('rect').attr('width',720).attr('height',190).attr('fill',night?'#22314a':'#dff1f8');
  if(night)[[80,30],[200,18],[520,26],[640,40],[380,14]].forEach(([x,y])=>sec.append('circle').attr('cx',x).attr('cy',y).attr('r',1.6).attr('fill','#fff'));
  sec.append('rect').attr('x',0).attr('y',surf).attr('width',720).attr('height',190-surf).attr('fill',night?'#2f5f86':'#6fb5d3');
  sec.append('path').attr('d',`M0 190 L0 ${bed-4} Q90 ${bed-12} 180 ${bed-2} T360 ${bed} T540 ${bed-6} T720 ${bed-2} L720 190Z`).attr('fill','#e6d39a').attr('stroke','#c4ad6c');
  const keel=Math.min(surf+NEED*S,bed),stuck=surf+NEED*S>bed,shipY=keel-NEED*S;
  const sh=sec.append('g').attr('transform',`translate(360,${shipY}) ${stuck?'rotate(-6)':''}`);
  sh.append('path').attr('d',`M-110 0 L110 0 L84 ${NEED*S} L-84 ${NEED*S} Z`).attr('fill','#7a4a22').attr('stroke','#4a2c14').attr('stroke-width',2);
  sh.append('path').attr('d','M-20 0V-70M40 0V-52').attr('stroke','#4a2c14').attr('stroke-width',4);
  sh.append('path').attr('d','M-20 -68q-34 30 0 64M40 -50q-24 22 0 46').attr('fill','#f0b23c').attr('stroke','#4a2c14').attr('stroke-width',1.5);
  sec.append('line').attr('x1',204).attr('x2',204).attr('y1',surf).attr('y2',bed).attr('class','lm-dim');
  sec.append('text').attr('x',194).attr('y',(surf+bed)/2+8).attr('text-anchor','end').attr('class','lm-dimt').attr('fill',night?'#fff':'#10313b').text(`水深 ${d.toFixed(1)} 公尺`);
  sec.append('line').attr('x1',470).attr('x2',690).attr('y1',surf+NEED*S).attr('y2',surf+NEED*S).attr('class','lm-need');
  sec.append('text').attr('x',690).attr('y',surf+NEED*S-6).attr('text-anchor','end').attr('class','lm-dimt small').attr('fill',night?'#ffd7c2':'#b3361d').text('船底（吃水 1.8 公尺）');
  sec.append('text').attr('x',708).attr('y',30).attr('text-anchor','end').attr('class','lm-big').attr('fill',stuck?'#d9462b':night?'#ffd23f':'#1f7a3a').text(stuck?'會卡在沙洲上！':night?'水夠深，可是天太黑了……':'水夠深，過得去！');
  // curve
  cur.selectAll('*').remove();const X=v=>40+v/24*660,Y=v=>132-v/2.4*118;
  cur.append('rect').attr('x',X(0)).attr('width',X(6)-X(0)).attr('y',8).attr('height',124).attr('class','lm-night');cur.append('rect').attr('x',X(18.5)).attr('width',X(24)-X(18.5)).attr('y',8).attr('height',124).attr('class','lm-night');
  cur.append('path').attr('d',d3.line()(d3.range(0,24.01,0.2).map(v=>[X(v),Y(depth(v,moon))]))).attr('fill','none').attr('stroke','#2a6fb0').attr('stroke-width',3);
  cur.append('line').attr('x1',X(0)).attr('x2',X(24)).attr('y1',Y(NEED)).attr('y2',Y(NEED)).attr('class','lm-need');
  const lt=cur.append('text').attr('x',708).attr('y',22).attr('text-anchor','end').attr('class','lm-dimt small').attr('fill','#b3361d').text('船需要的水深');const lw=lt.node().getComputedTextLength();cur.append('line').attr('x1',700-lw-36).attr('x2',700-lw-8).attr('y1',17).attr('y2',17).attr('class','lm-need');
  [0,6,12,18,24].forEach(v=>cur.append('text').attr('x',X(v)).attr('y',154).attr('text-anchor',v===0?'start':v===24?'end':'middle').attr('class','lm-ax').text(v+' 時'));
  cur.append('text').attr('x',X(0)+4).attr('y',22).attr('class','lm-ax').text('水深（公尺）');
  cur.append('circle').attr('cx',X(t)).attr('cy',Y(d)).attr('r',7).attr('fill',d>=NEED&&!night?'#1f7a3a':'#d9462b').attr('stroke','#fff').attr('stroke-width',2);
  cur.on('click',e=>{const [mx]=d3.pointer(e);$('#lmTime').value=clamp(Math.round((mx-40)/660*24*4)/4,0,24);drawTide();});}
$('#lmGo').onclick=()=>{if(busy||step!=='tide')return;const t=+$('#lmTime').value,d=depth(t,moon),night=isNight(t),m=$('#lmMsg');
  if(d<NEED){sail('Bstuck',900,()=>{miss++;setTry();m.innerHTML=`<b style="color:var(--typhoon)">擱淺了！</b>水深只有 ${d.toFixed(1)} 公尺，船底卡在沙洲上，好不容易才退出來。換個日子或時間再試試。`;setTimeout(()=>placeAt('B1'),300);},{tilt:14});return;}
  if(night){sail('Bstuck',900,()=>{miss++;setTry();m.innerHTML='<b style="color:var(--typhoon)">撞上沙洲了！</b>水是夠深，可是天太黑，看不清楚水道，有幾艘船撞上了沙洲。白天再試試。';setTimeout(()=>placeAt('B1'),300);},{tilt:10});return;}
  tideBox.hidden=true;setDate('1661 年 4 月 30 日');sail('B2',3200,()=>{
    card.innerHTML=`<span class="pill" style="background:var(--leaf)">成功！</span><h3 style="margin-top:8px">船隊開進台江內海了！</h3>
     <p>歷史上，鄭成功的船隊是在<b>白天</b>通過鹿耳門的。那天是 1661 年 4 月 30 日，正好是<b>農曆四月初一</b>，是大潮的日子：</p><ul class="lm-tl"><li><b>天剛亮</b>船隊來到鹿耳門外。</li><li><b>上午約 10 點</b>荷蘭人看到小船開始駛進鹿耳門。</li><li><b>中午過後</b>漲潮了，大船一艘接一艘開進台江內海。</li></ul><p class="note">根據鄭軍的《從征實錄》和荷蘭人的《熱蘭遮城日誌》。荷蘭人以為大船過不了鹿耳門，完全沒想到！</p>
     <div class="qbox"><b>傳說和事實</b>傳說鄭成功向媽祖祈禱，海水就漲高了。從你剛剛的實驗來看，那天的海水為什麼特別高？</div>
     <button class="bigbtn" data-act="next" style="margin-top:12px">下一關</button>`;},{trail:'#2a6fb0'});};
reset();
})();

})();

/* =========================================================
   5-2 圍城九個月：時間軸＋示意地圖＋兵力說法
   ========================================================= */
(function(){
const SB='周婉窈《少年臺灣史》第二篇 3';
const A='<a href="https://atlasofmutualheritage.nl/en/id/2242" target="_blank" rel="noopener">Atlas of Mutual Heritage〈Utrecht redoubt〉</a>';
const V='<a href="https://vocwarfare.net/thesis/4/fort-zeelandia" target="_blank" rel="noopener">VOC Warfare〈The shameful fall of fort Zeelandia〉</a>';
const W='<a href="https://en.wikipedia.org/wiki/Siege_of_Fort_Zeelandia" target="_blank" rel="noopener">英文維基百科〈Siege of Fort Zeelandia〉</a>';
const U='<a href="https://china.usc.edu/node/20504" target="_blank" rel="noopener">條約英譯（美國南加州大學 US-China Institute）</a>';
// d: 放在時間軸上的日期；when: 畫面上寫的日期（不確定的日子只寫月份或季節）
const EV=[
 {d:'1661-04-30',when:'1661 年 4 月 30 日',chip:'開進台江',t:'鄭軍開進台江內海',hl:['L','H'],path:'enter',
  x:'這天是農曆四月初一，正好是大潮。鄭軍的船趁著漲潮，從水淺的鹿耳門開進台江內海，在禾寮港一帶上岸。荷蘭人以為大船過不了鹿耳門，沒有在那裡防守。',src:SB},
 {d:'1661-05-04',when:'1661 年 5 月 4 日',chip:'普羅民遮城投降',t:'普羅民遮城談好條件，投降',hl:['P'],
  x:'普羅民遮城（今天赤崁樓的位置）被團團圍住，城裡的守軍只有一百多人。不到五天，雙方談好條件，荷蘭人投降出城。',src:SB+'；守軍人數：'+W},
 {d:'1661-05-12',when:'1661 年 5 月',chip:'亨布魯克牧師',t:'被派去勸降的牧師',hl:['Z','P'],
  x:'國姓爺派被抓的荷蘭牧師亨布魯克去熱蘭遮城，勸荷蘭人投降。他沒有勸降，反而鼓勵大家守下去。他有兩個女兒在城裡，哭著求他留下；可是他的妻子和其他孩子還在鄭軍那邊，他只好回去。後來，他被處死了。',src:SB},
 {d:'1661-05-26',when:'1661 年 5 月底',chip:'強攻失敗',t:'強攻熱蘭遮城，失敗',hl:['Z'],
  x:'鄭軍用大砲轟城，再派士兵往前衝，被城上的大砲打退，死傷很多。國姓爺改變作法：不再硬攻，把城圍起來，不讓糧食和援兵進去。',src:V},
 {d:'1661-08-12',when:'1661 年 8 月',chip:'援軍來了',t:'荷蘭援軍來了',hl:['S'],path:'relief',
  x:'荷蘭東印度公司在巴達維亞（今天印尼的雅加達）的總部收到消息，派了大約十艘船、七百名士兵來救。可是夏天到秋天是颱風季節，船隊常被風浪逼回外海。',src:V},
 {d:'1661-09-25',when:'1661 年秋天',chip:'反攻失敗',t:'荷蘭人反攻，也失敗了',hl:['Z','S'],
  x:'援軍和城裡的士兵一起反攻，想打敗台江內海裡的鄭軍船隊，結果損失了好幾艘船和一百多名士兵。從這時候起，城裡的人只能等。',src:V+'；'+W},
 {d:'1661-12-03',when:'1661 年 12 月',chip:'有人投奔鄭軍',t:'援軍走了，有士兵跑去投靠鄭軍',hl:['U'],
  x:'援軍的指揮官帶著幾艘船離開了。不久，一名德國籍的士兵從城裡逃出去投靠鄭軍，告訴他們：先打城南小山丘上的<b>烏特勒支碉堡</b>，就能從高處打進熱蘭遮城。<span class="sg-aside">這件事記在荷蘭人的紀錄裡，鄭軍那邊的紀錄沒有寫。</span>',src:V+'；'+W},
 {d:'1662-01-25',when:'1662 年 1 月 25 日',chip:'攻下碉堡',t:'攻下烏特勒支碉堡',hl:['U'],path:'qikun',
  x:'鄭軍從南邊的七鯤鯓沙洲繞過來，把土裝進竹簍，堆成一道一道的牆（叫做「籧篨」，讀作ㄑㄩˊ ㄔㄨˊ），躲在後面一步一步往前推，再用大砲猛轟。1 月 25 日晚上，荷蘭人放棄了碉堡。',src:SB+'（小事典〈籧篨〉）；日期：'+A},
 {d:'1662-01-27',when:'1662 年 1 月 27 日',chip:'決定談判',t:'荷蘭人決定談判',hl:['Z','U'],
  x:'碉堡就在熱蘭遮城旁邊的高處，鄭軍在那裡可以直接把砲彈打進城裡。兩天後，荷蘭人開會，決定和國姓爺談判。',src:A},
 {d:'1662-02-01',when:'1662 年 2 月 1 日',chip:'簽約',t:'簽下條約',hl:['Z'],
  x:'荷蘭長官揆一和國姓爺簽下條約，一共 18 條。條約上，國姓爺的頭銜是「大明招討大將軍國姓」，荷蘭人照閩南語的發音拼出來。',src:U+'；'+SB+'（小事典〈朱成功的頭銜〉）'},
 {d:'1662-02-09',when:'1662 年 2 月 9 日',chip:'荷蘭人離開',t:'荷蘭人搭船離開',hl:['Z','S'],path:'leave',
  x:'荷蘭人搭船離開臺灣，前往巴達維亞。荷蘭東印度公司在臺灣 38 年的統治結束了。國姓爺把熱蘭遮城改叫「安平鎮」。不過，還有一些荷蘭人沒能一起走。',src:SB}];
const day=s=>Date.UTC(...s.split('-').map((v,i)=>i===1?v-1:+v))/864e5;
const D0=day(EV[0].d),DN=day(EV[EV.length-1].d);
// 示意地圖
const svg=d3.select('#sgMap');
svg.append('rect').attr('width',640).attr('height',400).attr('fill','#5aa7c9');
svg.append('path').attr('fill','#a8d8e8').attr('d','M170 0 L500 0 Q530 120 515 200 Q530 300 470 400 L330 400 Q300 330 290 280 L270 250 Q230 170 190 110 Z');
svg.append('path').attr('fill','#cfe3b0').attr('stroke','#9fbf82').attr('d','M500 0 L640 0 L640 400 L470 400 Q530 300 515 200 Q530 120 500 0 Z');
const SAND='#ecdca8',SANDL='#cdb877';
[['M120 0 L160 0 Q180 50 196 92 Q188 100 180 96 Q160 50 120 0Z'],['M204 124 Q236 154 264 198 Q260 206 252 204 Q224 168 197 132Z'],
 ['M262 222 Q290 216 302 240 Q314 290 324 330 Q338 370 352 400 L332 400 Q314 360 302 322 Q292 282 272 252 Q258 236 262 222Z']].forEach(([d])=>svg.append('path').attr('d',d).attr('fill',SAND).attr('stroke',SANDL));
const lab=(x,y,t,c,a='middle')=>svg.append('text').attr('x',x).attr('y',y).attr('class','sg-lab'+(c?' '+c:'')).attr('text-anchor',a).text(t);
lab(70,60,'臺灣海峽','sea','start');lab(400,120,'台江內海','sea2');lab(590,40,'臺灣本島','land');lab(352,380,'七鯤鯓','sand','end');lab(232,150,'北線尾','sand','end');
const PT={L:[194,108,'鹿耳門','end'],H:[512,178,'禾寮港','end'],P:[556,222,'普羅民遮城（赤崁）','end'],Z:[282,230,'熱蘭遮城','end'],U:[304,276,'烏特勒支碉堡','start'],S:[110,262,'荷蘭船隊','middle']};
const routes=svg.append('g');
const RT={enter:'M30 150 C100 128 160 104 194 108 C260 140 380 170 506 180',relief:'M10 320 C90 300 160 280 214 252',qikun:'M346 396 C334 360 322 320 308 288',leave:'M262 238 C200 260 120 290 20 330'};
const ring=svg.append('g');
const pts={};Object.entries(PT).forEach(([k,[x,y,n,a]])=>{const g=svg.append('g').attr('class','sg-pt').attr('transform',`translate(${x},${y})`);
  if(k==='S'){g.append('path').attr('d','M-14 2h28l-6 8h-16z').attr('fill','#3a2c22');g.append('path').attr('d','M0 2V-18').attr('stroke','#3a2c22').attr('stroke-width',1.6);g.append('rect').attr('x',-8).attr('y',-16).attr('width',16).attr('height',12).attr('fill','#fff').attr('stroke','#3a2c22').attr('stroke-width',.8);}
  else if(k==='L'||k==='H'){g.append('circle').attr('r',5).attr('fill','#10313b');}
  else{g.append('path').attr('d','M-11 8V-5h4v-4h4v4h6v-4h4v4h4V8z').attr('fill','#8a5a33').attr('stroke','#fff').attr('stroke-width',1.5);}
  const dx=k==='P'?72:a==='end'?-14:a==='start'?14:0,dy=k==='P'?28:k==='S'?28:5;
  g.append('text').attr('class','sg-lab pt').attr('x',dx).attr('y',dy).attr('text-anchor',a).text(n);pts[k]=g;});
// 時間軸
const tl=$('#sgTl');
tl.innerHTML=`<div class="sg-bar" aria-hidden="true"><div class="sg-fill" id="sgFill"></div>${EV.map(e=>`<i style="left:${((day(e.d)-D0)/(DN-D0)*100).toFixed(2)}%"></i>`).join('')}</div>
 <div class="sg-ends" aria-hidden="true"><span>1661 年 4 月</span><span>1662 年 2 月</span></div>
 <div class="sg-chips">${EV.map((e,i)=>`<button type="button" data-i="${i}" aria-pressed="false">${e.chip}</button>`).join('')}</div>`;
let cur=0;
function show(i){cur=i;const e=EV[i],n=day(e.d)-D0+1;
  $$('#sgTl [data-i]').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  $('#sgFill').style.width=((day(e.d)-D0)/(DN-D0)*100)+'%';
  ring.selectAll('*').remove();routes.selectAll('*').remove();
  e.hl.forEach(k=>{const [x,y]=PT[k];ring.append('circle').attr('cx',x).attr('cy',y-2).attr('r',20).attr('class','sg-ring');});
  if(e.path)routes.append('path').attr('d',RT[e.path]).attr('class','sg-route');
  $('#sgCard').innerHTML=`<p class="sg-when"><b>${e.when}</b><span>第 ${n} 天</span></p><h3>${e.t}</h3><p>${e.x}</p><p class="note sg-src">出處：${e.src}</p>`;
  $('#sgPrev').disabled=i===0;$('#sgNext').disabled=i===EV.length-1;}
tl.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)show(+b.dataset.i);});
$('#sgPrev').onclick=()=>cur>0&&show(cur-1);$('#sgNext').onclick=()=>cur<EV.length-1&&show(cur+1);
show(0);
// 兵力說法
const AR=[['《少年臺灣史》','周婉窈，2019','一萬大軍',10000],['英文維基百科','引用 Clodfelter，2017','約兩萬五千名士兵和水手',25000]];
$('#sgArmy').innerHTML=AR.map(([n,c,t,v],i)=>`<div class="sg-row"><p class="sg-who"><b>${n}</b><span>${c}</span></p><div class="sg-track"><div class="sg-b sg-b${i}" style="width:${v/25000*100}%"><span>${t}</span></div></div></div>`).join('');
})();

/* =========================================================
   5-3 投降條約：說好的事，做到了嗎？
   ========================================================= */
(function(){
const SB='周婉窈《少年臺灣史》第二篇 3';
const TY={
 z:{intro:'1662 年 2 月 1 日，揆一和國姓爺簽下的條約一共有 18 條。這裡挑出 3 條，用白話寫出來。',
  src:'條約內容：<a href="https://china.usc.edu/node/20504" target="_blank" rel="noopener">條約英譯〈Treaty between Koxinga and the Dutch Government 1662〉（美國南加州大學 US-China Institute）</a>。後來的事：'+SB+'。',
  cards:[
   {n:'第 2 條',t:'熱蘭遮城、大砲、公司的貨物和錢，全部交給國姓爺。',o:'y',r:'做到了。荷蘭人把城堡和公司的財產交了出來。國姓爺把熱蘭遮城改叫「安平鎮」。'},
   {n:'第 6 條',t:'荷蘭士兵可以舉著旗子、打著鼓、扛著槍，由長官帶隊走出城，上船離開。',o:'y',r:'做到了。2 月 9 日，荷蘭人搭船前往巴達維亞。讓投降的軍隊有尊嚴地走出城，是當時打仗常見的約定。'},
   {n:'第 9 條',t:'被關在臺灣的公司人員，要在約定的時間內放出來，讓他們上船回去。',o:'n',r:'沒有做到。兩位牧師和他們的家人，還有好幾戶失去丈夫、爸爸的婦女和孩子，一直被關在赤崁。二十多年後，1683 年清國的施琅攻下臺灣，還活著的人才被放出來。'}]},
 p:{intro:'1661 年 5 月 4 日，普羅民遮城的荷蘭人和鄭軍談好條件，投降出城。',
  src:'出處：'+SB+'（含小事典〈《梅氏日記》〉）。',
  cards:[
   {n:'投降以後',t:'荷蘭人交出城堡投降。照約定，投降的人應該得到保護。',o:'n',r:'沒有做到。城裡和附近有兩百七十多人成為俘虜，遭遇非常悲慘，最後只有三個人活下來。'},
   {n:'活下來的人',t:'活下來的三個人裡，有一位土地測量師。他後來做了一件很重要的事，你猜是什麼？',o:'s',r:'他叫梅氏，在鄭軍那邊待了九個月，見過國姓爺好幾次。1662 年 2 月 9 日他跟著離開臺灣，把親眼看到的事寫成報告交給公司，就是今天的《梅氏日記》。這場戰爭的很多細節，就是靠他的紀錄才知道的。'}]}};
const ICON={y:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>',n:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',s:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h9l3 3v11H4z M7 9h6M7 12h6"/></svg>'};
const TAG={y:'做到了',n:'沒有做到',s:'留下了史料'};
let tab='z';const st={};
function draw(){const T=TY[tab];$('#tyIntro').textContent=T.intro;$('#tySrc').innerHTML=T.src;
  $('#tyGrid').innerHTML=T.cards.map((c,i)=>{const k=tab+i,s=st[k]||{};const open=s.open;
   const guess=c.o==='s'?'':`<div class="ty-guess" role="group" aria-label="你猜呢？"><span>你猜：</span>${['y','n'].map(g=>`<button type="button" data-g="${g}" aria-pressed="${s.g===g}" ${open?'disabled':''}>${g==='y'?'有做到':'沒做到'}</button>`).join('')}</div>`;
   return `<article class="panel pad ty-card${open?' open o-'+c.o:''}" data-k="${i}"><h3>${c.n}</h3><p class="ty-t">${c.t}</p>${guess}
    ${open?`<p class="ty-tag t-${c.o}">${ICON[c.o]}${TAG[c.o]}${s.g&&c.o!=='s'?`<span>${s.g===c.o?'你猜對了':'和你猜的不一樣'}</span>`:''}</p><p class="ty-r">${c.r}</p>`:`<button type="button" class="bigbtn alt ty-open" data-open>後來呢？</button>`}</article>`;}).join('');}
$('#tyGrid').addEventListener('click',e=>{const card=e.target.closest('.ty-card');if(!card)return;const k=tab+card.dataset.k;st[k]=st[k]||{};
  const g=e.target.closest('[data-g]');if(g){st[k].g=g.dataset.g;draw();return;}
  if(e.target.closest('[data-open]')){st[k].open=true;draw();const n=$(`#tyGrid [data-k="${card.dataset.k}"] .ty-tag`);n&&n.focus&&n.setAttribute('tabindex','-1');n&&n.focus();}});
$('#tyTabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tab=b.dataset.t;$$('#tyTabs [data-t]').forEach(x=>x.setAttribute('aria-selected',x===b));draw();});
draw();
})();

