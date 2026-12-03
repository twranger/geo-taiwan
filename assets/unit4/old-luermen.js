/* 第四單元：領航員挑戰。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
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
  <p>1661 年 4 月，鄭成功帶著兩萬多名士兵、幾百艘船從金門出發，先在澎湖停留等待風向，現在來到台江內海外面。荷蘭人的熱蘭遮城就守在內海的入口。</p>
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
      bad('城牆太堅固了！','<p>士兵衝了好幾次都攻不上去，死傷很多，只好退回來。</p><p class="note">歷史上，鄭成功真的試過強攻熱蘭遮城，結果失敗，損失了好幾百名精兵。</p>','attack');});}
  if(c==='P'){boom(612,258,4);fP.select('path:last-of-type').transition().duration(600).attr('fill','#2a6fb0');setDate('1661 年 5 月 4 日');
    card.innerHTML=`<span class="pill" style="background:var(--leaf)">成功！</span><h3 style="margin-top:8px">普羅民遮城投降了</h3><p>普羅民遮城被團團圍住，只過了四天（5 月 4 日），城裡的荷蘭守軍就投降了。鄭成功拿到了糧食，也有了在臺灣的據點。</p><button class="bigbtn" data-act="siege">下一關</button>`;}
  if(c==='hit'){sail('Z',1800,()=>{boom(328,258,10);setTimeout(()=>sail('Zback',1600),900);bad('還是攻不下來！','<p>熱蘭遮城的城牆和大砲太厲害了，硬打只會損失更多士兵。</p>','siege');});}
  if(c==='wait')siege();});
function siege(){busy=true;const ring=fx.append('circle').attr('cx',322).attr('cy',262).attr('r',40).attr('class','lm-ring');
  const M=['1661 年 5 月','1661 年 6 月','1661 年 7 月','1661 年 8 月','1661 年 9 月','1661 年 10 月','1661 年 11 月','1661 年 12 月','1662 年 1 月','1662 年 2 月 1 日'];let i=0;
  card.innerHTML=`<span class="pill" style="background:#2a6fb0">包圍中……</span><h3 style="margin-top:8px" id="lmSiegeT">${M[0]}</h3><p>城裡的糧食一天天變少，荷蘭人派來的援兵也打不進來。</p>`;
  const t=setInterval(()=>{i++;setDate(M[i]);$('#lmSiegeT')&&($('#lmSiegeT').textContent=M[i]);if(i%3===0)boom(322,262,2);
    if(i>=M.length-1){clearInterval(t);busy=false;fZ.select('path:last-of-type').transition().duration(600).attr('fill','#2a6fb0');ring.transition().duration(800).attr('opacity',0).remove();
      card.innerHTML=`<span class="pill" style="background:var(--leaf)">完成！</span><h3 style="margin-top:8px">1662 年 2 月 1 日，雙方簽下條約</h3>
       <p>熱蘭遮城被圍了大約九個月，城裡的糧食和人手越來越少。荷蘭長官揆一和鄭成功談判，雙方在條約上簽字：荷蘭人把城堡、大砲和公司的貨物、錢交出來；士兵可以<b>舉著旗子、打著鼓、帶著上了子彈的槍</b>走出城，帶著私人財物，2 月 9 日搭船離開。荷蘭人在臺灣 38 年的經營就此結束。</p>
       <p>鄭成功把熱蘭遮城改名為「<b>安平鎮</b>」（用他福建家鄉安平的名字），在赤崁設立<b>承天府</b>。</p>
       <div class="lm-score"><b>${title()}</b><span>${miss?`一路上選錯 ${miss} 次。`:'一次都沒有選錯！'}</span></div>
       <div class="qbox"><b>想一想</b>這場仗的結果，和台江內海的沙洲、潮汐有什麼關係？如果你是荷蘭人，會怎麼守？</div>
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
