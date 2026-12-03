/* 第四單元 第四章：貿易怎麼改變臺灣？（2026-12-03 重寫）
   三個小單元：荷蘭人的帳本（#c4-data，史料紀錄）、大員商館遊戲（#trade）、部落獵人遊戲（#deer）。
   兩個遊戲搬自原本的 old-trade.js、old-deer.js：標明是遊戲設定、真實數字改連到帳本；
   獵人遊戲的動畫改成只在看得到、而且最近有操作時才跑。
   用到 u4-common.js 的 $、$$、clamp、flatMap、LANDS、marker、zoomButtons、lineChart。 */
(function(){
/* =========================================================
   1. 荷蘭人的帳本：鹿皮、蔗糖（史料紀錄）
   資料：吳聰敏（2016）附錄表，整理自中村孝志的研究；年份是公司的會計年度。
   ========================================================= */
(function(){
  const box=$('#tdChart');if(!box)return;
  const WU='吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉附錄，<a href="https://doi.org/10.6277/TER.2016.443.1">《經濟論文叢刊》44 卷 3 期</a>（整理自中村孝志的研究）';
  const Y0=1636,Y1=1659;
  const D={
   deer:{n:'鹿皮',u:'張',c:'#8A5A00',max:200000,tick:50000,
     v:{1636:71700,1637:151980,1638:143765,1639:15180,1640:88901,1641:20760,1642:62972,1643:38384,1644:51221,1645:35420,1646:55409,1647:54745,1648:64867,1649:83474,1650:84923,1651:99291,1652:56700,1653:32120,1654:113384,1655:73022,1656:59762,1657:105791,1658:134280,1659:69890},
     note:{1637:['漢人獵人也來捕鹿',185000],1639:['一下子少了很多',128000]},
     card:`<h3>鹿皮：一年最多 15 萬張</h3><p>1637、1638 年，公司讓漢人獵人也來捕鹿，一年就運出 14 萬到 15 萬張鹿皮。可是第二年一下子掉到大約 1 萬 5 千張：鹿被捕得太兇了。公司後來不准漢人獵人來捕鹿，也限制可以打鹿的期間。</p>
      <p>鹿皮大多賣到日本，是公司很賺錢的貨。公司還把每個社的鹿產品交給一個漢人商人包辦，誰出的錢最多，誰就得標，這叫做「贌社」。</p>
      <p class="src">出處：吳聰敏《台灣經濟四百年》講義〈鹿〉，<a href="https://homepage.ntu.edu.tw/~ntut019/te400/bm-T4A-Deer.pdf">臺大經濟系</a>；吳聰敏（2016）</p>
      <div class="qbox"><b>想一想</b>一年 15 萬張鹿皮，就是 15 萬隻鹿。如果每年都捕這麼多，會發生什麼事？到下面的遊戲試試看。</div>`},
   sugar:{n:'蔗糖',u:'擔',c:'#0072B2',max:40000,tick:10000,
     v:{1636:3000,1640:5000,1642:2500,1643:3014,1644:15000,1646:8000,1647:9000,1648:5300,1649:12000,1650:35000,1651:8000,1652:9500,1653:18000,1654:4500,1655:26000,1656:22000,1657:1900,1658:17500,1659:15000},
     note:{1650:['最多',38500]},
     card:`<h3>蔗糖：1650 年做得最多</h3><p>公司從福建招來漢人種甘蔗、做糖。1650 年做出大約 <b>35,000 擔</b>糖。1 擔大約 60 公斤，加起來有兩千多公噸。</p>
      <p>可是隔年，種甘蔗的田一下子少了很多，糖只剩 8,000 擔。很多人沒有工作，這就是<a href="#c3-kuo">第三章「郭懷一事件」</a>的原因之一。</p>
      <p>臺灣的糖賣到日本，也賣到很遠的波斯（今天的伊朗），而且賣到波斯比賣到日本更賺錢。</p>
      <p class="src">出處：吳聰敏（2016）；周婉窈《少年臺灣史》第二篇 2〈郭懷一事件〉</p>`}};
  const fmt=v=>v>=10000?(v/10000)+' 萬':String(v);
  let K='deer',lastW=0;
  function draw(){const d=D[K],W=Math.max(300,Math.min(720,box.clientWidth)),H=Math.round(Math.max(240,Math.min(320,W*0.62))),M={l:52,r:8,t:30,b:34};lastW=box.clientWidth;
    const n=Y1-Y0+1,bw=(W-M.l-M.r)/n,y=v=>H-M.b-(v/d.max)*(H-M.t-M.b);
    let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${Y0} 到 ${Y1} 年每年的${d.n}數量長條圖，單位：${d.u}。詳細數字在下面的數字表。">`;
    for(let v=0;v<=d.max;v+=d.tick)s+=`<line x1="${M.l}" x2="${W-M.r}" y1="${y(v)}" y2="${y(v)}" class="td-grid"/><text x="${M.l-6}" y="${y(v)+5}" text-anchor="end" class="td-ax">${fmt(v)}</text>`;
    s+=`<text x="${M.l}" y="16" class="td-ax">單位：${d.u}</text>`;
    for(let i=0;i<n;i++){const yr=Y0+i,v=d.v[yr],x=M.l+i*bw+bw*0.15,w=bw*0.7;
      if(v==null)s+=`<rect x="${x}" y="${y(d.max*0.06)}" width="${w}" height="${H-M.b-y(d.max*0.06)}" class="td-none"><title>${yr} 年：沒有留下紀錄</title></rect>`;
      else s+=`<rect x="${x}" y="${y(v)}" width="${w}" height="${H-M.b-y(v)}" fill="${d.c}" rx="2"><title>${yr} 年：${v.toLocaleString()} ${d.u}</title></rect>`;
      if(d.note[yr]){const [t,lv]=d.note[yr],ty=y(lv),right=i>n/2,cx=x+w/2;s+=`<line x1="${cx}" x2="${cx}" y1="${ty+4}" y2="${y(v)-3}" class="td-lead"/><text x="${right?cx+4:cx-4}" y="${ty}" text-anchor="${right?'end':'start'}" class="td-note">${yr}：${t}</text>`;}
      if(yr%4===0)s+=`<text x="${x+w/2}" y="${H-M.b+22}" text-anchor="middle" class="td-ax">${yr}</text>`;}
    s+=`<line x1="${M.l}" x2="${W-M.r}" y1="${H-M.b}" y2="${H-M.b}" class="td-base"/></svg>`;
    box.innerHTML=s+`<p class="td-key"><span><i style="background:${d.c}"></i>有紀錄的年份</span><span><i class="none"></i>沒有留下紀錄</span></p><p class="src">資料：${WU}</p>`;
    $('#tdTable').innerHTML=`<table><thead><tr><th scope="col">年份</th><th scope="col">${d.n}（${d.u}）</th></tr></thead><tbody>${Array.from({length:n},(_,i)=>{const yr=Y0+i,v=d.v[yr];return `<tr><td>${yr}</td><td>${v==null?'沒有紀錄':v.toLocaleString()}</td></tr>`;}).join('')}</tbody></table>`;}
  const tabs=$$('#tdTabs [role=tab]');
  const show=i=>{K=tabs[i].dataset.k;tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;});$('#tdCard').setAttribute('aria-labelledby','tdT'+i);$('#tdCard').innerHTML=D[K].card;draw();};
  tabs.forEach((t,i)=>{t.onclick=()=>show(i);t.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();const j=(i+d+tabs.length)%tabs.length;show(j);tabs[j].focus();}};});
  new ResizeObserver(()=>{if(Math.abs(box.clientWidth-lastW)>4)draw();}).observe(box);
  show(0);
})();

/* =========================================================
   2. 遊戲：大員商館
   ========================================================= */
(function(){
/* =========================================================
   大員商館的一年 — trade game
   ========================================================= */
(()=>{
const tproj=d3.geoMercator().fitExtent([[14,14],[626,586]],{type:'MultiPoint',coordinates:[[103,-8],[133,35]]});
const tm=flatMap('#trSvg',LANDS.ea,tproj);zoomButtons($('#trBox'),tm);
[['中國',112,29],['日本',137.5,36],['菲律賓',122.6,12.5],['東南亞',104,9]].forEach(([t,lo,la])=>{const p=tm.pin(lo,la);p.append('text').attr('class','mlabel soft').attr('text-anchor','middle').text(t);});
const TP={an:[120.16,23.0],nag:[129.87,32.75],bat:[106.8,-6.2],fuj:[118.1,24.47]};
const tl=tm.g.append('g');const td=tm.svg.append('defs');
[['tr-a1','#0072B2'],['tr-a2','#D55E00'],['tr-a3','#009E73']].forEach(([id,c])=>td.append('marker').attr('id',id).attr('viewBox','0 0 10 10').attr('refX',8).attr('refY',5).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto').append('path').attr('d','M0,0L10,5L0,10z').attr('fill',c));
const crv=(a,b,bend=0.15)=>{const p=tproj(a),q=tproj(b),mx=(p[0]+q[0])/2+(q[1]-p[1])*bend,my=(p[1]+q[1])/2-(q[0]-p[0])*bend;return `M${p[0]},${p[1]}Q${mx},${my} ${q[0]},${q[1]}`;};
const route=(a,b,c,id,bend)=>{const p=tl.append('path').attr('class','route').attr('stroke',c).attr('d',crv(a,b,bend)).attr('marker-end',`url(#${id})`);const L=p.node().getTotalLength();p.attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L).transition().duration(900).attr('stroke-dashoffset',0);};
[['大員',TP.an,'b','#0072B2'],['長崎（日本）',TP.nag,'r','#D55E00'],['巴達維亞',TP.bat,'r','#009E73'],['中國商人（福建）',TP.fuj,'l','#5E5E5E']].forEach(([n,p,s,c])=>marker(tm,p[0],p[1],{label:n,color:c,r:7,side:s}));
route(TP.fuj,TP.an,'#5E5E5E','tr-a1',0.2);

const G=[
 {k:'silk',n:'生絲',ic:'絲',from:'中國商人',buy:10,jp:20,bt:12},
 {k:'china',n:'瓷器',ic:'瓷',from:'中國商人',buy:5,jp:6,bt:11},
 {k:'sugar',n:'蔗糖',ic:'糖',from:'赤崁附近的蔗農',buy:3,jp:6,bt:8},
 {k:'hide',n:'鹿皮',ic:'皮',from:'部落和收購商',buy:2,jp:6,bt:2}];
const PEP={buy:4,sell:8},CAP=10,START=100;
let S;const reset=()=>{S={step:0,silver:START,inv:{silk:0,china:0,sugar:0,hide:0},jp:{silk:0,china:0,sugar:0,hide:0},bt:{silk:0,china:0,sugar:0,hide:0},pep:0,bought:{silk:0,china:0,sugar:0,hide:0},earn:{},jpRev:0,btRev:0,pepRev:0};tl.selectAll('path').filter((d,i)=>i>0).remove();};
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
const bank=()=>{$('#trSilver').textContent=S.silver;$('#trStock').textContent=sum(S.inv);$$('#trSteps li').forEach((li,i)=>{li.classList.toggle('on',i===S.step-1);li.classList.toggle('done',i<S.step-1);});};
const season=t=>$('#trSeason').textContent=t;
const stepper=(key,val,max,label,sub)=>`<div class="tr-row"><div class="tr-g"><b>${label}</b><small>${sub}</small></div><div class="tr-step"><button type="button" data-d="-1" data-k="${key}" aria-label="${label}少一箱" ${val<=0?'disabled':''}>－</button><output>${val}</output><button type="button" data-d="1" data-k="${key}" aria-label="${label}多一箱" ${max?'':'disabled'}>＋</button></div></div>`;

function card(){bank();const c=$('#trCard');
 if(S.step===0){season('1640 年 春');c.innerHTML=`<h3>準備開張</h3><p>公司給你 <b>${START} 兩白銀</b>。一年裡會有兩艘船從大員出發，每艘最多裝 <b>${CAP} 箱</b>：</p>
  <ul class="tr-list"><li><b>夏天</b>吹西南季風，船往北開到<b>日本長崎</b>。</li><li><b>冬天</b>吹東北季風，船往南開到公司在亞洲的總部<b>巴達維亞</b>（今印尼雅加達）。</li></ul>
  <p>同樣一箱貨，賣到不同地方，價錢不一樣。先想好再買！</p>
  <button class="tr-go" id="trGo" type="button">開始採購 →</button>`;$('#trGo').onclick=()=>{S.step=1;card();};return;}
 if(S.step===1){season('1640 年 春：中國商船來到大員');
  c.innerHTML=`<h3>春天：在大員採購</h3><p>一箱的價錢寫在名字下面。最多買 ${CAP*2} 箱（兩艘船裝得下的量）。</p>
  ${G.map(g=>stepper(g.k,S.inv[g.k],S.silver>=g.buy&&sum(S.inv)<CAP*2,g.n,`${g.buy} 兩／箱・向${g.from}買`)).join('')}
  <div class="tr-price"><b>各地收購價（一箱）</b><table><tr><th></th>${G.map(g=>`<th>${g.n}</th>`).join('')}</tr><tr><td>日本</td>${G.map(g=>`<td>${g.jp}</td>`).join('')}</tr><tr><td>巴達維亞</td>${G.map(g=>`<td>${g.bt}</td>`).join('')}</tr></table></div>
  <button class="tr-go" id="trGo" type="button" ${sum(S.inv)?'':'disabled'}>採購完成，等夏天的季風 →</button>`;
  c.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const g=G.find(x=>x.k===b.dataset.k),d=+b.dataset.d;if(d>0&&S.silver>=g.buy&&sum(S.inv)<CAP*2){S.inv[g.k]++;S.bought[g.k]++;S.silver-=g.buy;}if(d<0&&S.inv[g.k]>0){S.inv[g.k]--;S.bought[g.k]--;S.silver+=g.buy;}card();});
  $('#trGo').onclick=()=>{S.step=2;card();};return;}
 if(S.step===2){season('1640 年 夏：西南季風吹起');
  c.innerHTML=`<h3>夏天：裝船去日本</h3><p>西南季風把帆船往北推。選出要送去<b>日本長崎</b>的貨，最多 ${CAP} 箱。日本人用<b>白銀</b>付錢。</p>
  ${G.filter(g=>S.inv[g.k]+S.jp[g.k]>0).map(g=>stepper(g.k,S.jp[g.k],S.inv[g.k]>0&&sum(S.jp)<CAP,g.n,`日本收購 ${g.jp} 兩／箱・倉庫還有 ${S.inv[g.k]} 箱`)).join('')}
  <p class="tr-sum">這艘船：${sum(S.jp)} / ${CAP} 箱，賣完可以拿到 <b>${G.reduce((a,g)=>a+S.jp[g.k]*g.jp,0)} 兩</b></p>
  <button class="tr-go" id="trGo" type="button">開船去日本 →</button>`;
  c.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,d=+b.dataset.d;if(d>0&&S.inv[k]>0&&sum(S.jp)<CAP){S.inv[k]--;S.jp[k]++;}if(d<0&&S.jp[k]>0){S.jp[k]--;S.inv[k]++;}card();});
  $('#trGo').onclick=()=>{S.jpRev=G.reduce((a,g)=>a+S.jp[g.k]*g.jp,0);S.silver+=S.jpRev;route(TP.an,TP.nag,'#D55E00','tr-a2',0.12);S.step=3;card();};return;}
 if(S.step===3){season('1640 年 冬：東北季風吹起');
  const pepMax=Math.min(CAP,Math.floor(S.silver/PEP.buy));if(S.pep>pepMax)S.pep=pepMax;
  c.innerHTML=`<p class="tr-news"><span class="cb" style="--cb:#0072B2">船</span>日本的船回來了，帶回 <b>${S.jpRev} 兩白銀</b>。</p><h3>冬天：裝船去巴達維亞</h3><p>東北季風把帆船往南推。選出要送去<b>巴達維亞</b>的貨，最多 ${CAP} 箱；沒賣掉的會一直放在倉庫。</p>
  ${G.filter(g=>S.inv[g.k]+S.bt[g.k]>0).map(g=>stepper(g.k,S.bt[g.k],S.inv[g.k]>0&&sum(S.bt)<CAP,g.n,`巴達維亞收購 ${g.bt} 兩／箱・倉庫還有 ${S.inv[g.k]} 箱`)).join('')||'<p class="note">倉庫已經空了。</p>'}
  <div class="tr-pep">${stepper('pep',S.pep,S.pep<pepMax,'回程買胡椒',`巴達維亞 ${PEP.buy} 兩／箱，明年春天賣給中國商人 ${PEP.sell} 兩／箱`)}</div>
  <button class="tr-go" id="trGo" type="button">開船去巴達維亞 →</button>`;
  c.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,d=+b.dataset.d;if(k==='pep'){S.pep=Math.max(0,Math.min(pepMax,S.pep+d));card();return;}if(d>0&&S.inv[k]>0&&sum(S.bt)<CAP){S.inv[k]--;S.bt[k]++;}if(d<0&&S.bt[k]>0){S.bt[k]--;S.inv[k]++;}card();});
  $('#trGo').onclick=()=>{S.btRev=G.reduce((a,g)=>a+S.bt[g.k]*g.bt,0);S.silver+=S.btRev-S.pep*PEP.buy;S.pepRev=S.pep*PEP.sell;S.silver+=S.pepRev;route(TP.an,TP.bat,'#009E73','tr-a3',0.1);setTimeout(()=>route(TP.bat,TP.an,'#009E73','tr-a3',0.1),700);S.step=4;card();};return;}
 if(S.step===4){season('1641 年 春：結算');const left=sum(S.inv),gain=S.silver-START;
  const per=G.map(g=>({g,n:S.jp[g.k]+S.bt[g.k],p:S.jp[g.k]*(g.jp-g.buy)+S.bt[g.k]*(g.bt-g.buy)})).filter(x=>x.n);
  const best=per.slice().sort((a,b)=>b.p-a.p)[0];const hides=S.bought.hide;
  c.innerHTML=`<h3>一年過去了</h3><p class="tr-big">${gain>=0?'公司賺了':'公司虧了'} <b>${Math.abs(gain)} 兩</b>白銀${left?`，倉庫還剩 ${left} 箱沒賣掉`:''}</p>
  <div class="tr-bars">${per.map(x=>`<div><span>${x.g.n}（${x.n} 箱）</span><i style="width:${Math.max(4,Math.min(100,Math.abs(x.p)*3))}%;background:${x.p>=0?'#0072B2':'#D55E00'}"></i><b>${x.p>=0?'+':''}${x.p}</b></div>`).join('')}${S.pep?`<div><span>胡椒（${S.pep} 箱）</span><i style="width:${Math.min(100,S.pep*(PEP.sell-PEP.buy)*3)}%;background:#009E73"></i><b>+${S.pep*(PEP.sell-PEP.buy)}</b></div>`:''}</div>
  ${best?`<p>最賺錢的是 <b>${best.g.n}</b>。</p>`:''}
  <div class="qbox"><b>想一想，選一個並說出理由</b>大員商館賺的錢，大部分來自哪裡？
   <div class="tr-q" id="trQ"><button type="button" data-a="0">臺灣自己生產的東西</button><button type="button" data-a="1">把別的地方的東西買進來、再轉賣出去</button></div><div id="trQfb"></div></div>
  ${hides>=5?`<p class="tr-warn"><span class="cb" style="--cb:#4f8a4a">鹿</span>你這一年收購了約 ${hides*1000} 張鹿皮。真實的帳本上，1637、1638 年臺灣一年就運出了 14 萬到 15 萬張鹿皮。這麼多鹿皮從哪裡來？去<a href="#deer">「部落的獵人」</a>看看梅花鹿後來怎麼了。</p>`:''}
  <button class="tr-go alt" id="trAgain" type="button">再玩一次，換個買法</button>`;
  $('#trAgain').onclick=()=>{reset();S.step=1;card();};
  $('#trQ').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;$$('#trQ button').forEach(x=>x.classList.toggle('sel',x===b));
   $('#trQfb').innerHTML=(b.dataset.a==='1'?'<b class="ok">說得好！</b>':'<b class="no">再看看你的帳本。</b>')+` 生絲和瓷器都是向中國商人買的，日本人付的是白銀，胡椒來自南洋。大員自己生產的蔗糖和鹿皮也賣得出去，但最賺錢的是<b>把中國的生絲轉賣到日本</b>。像大員這樣，靠著位置把貨物買進、再轉運賣出的港口，就叫做<b>轉運站</b>。<p class="note" style="margin-top:6px">真實的大員：1640 年，荷蘭人從大員運到日本的生絲，價值大約 75 萬荷盾；臺灣的糖運到波斯，比運到日本更賺錢。</p><p class="src">出處：吳聰敏（2016）〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉，<a href="https://doi.org/10.6277/TER.2016.443.1">《經濟論文叢刊》44 卷 3 期</a></p>`;};
 }}
reset();card();
})();

})();

/* =========================================================
   3. 遊戲：部落獵人
   ========================================================= */
(function(){
/* =========================================================
   7. deer: you are the village hunter (turn-based)
   ========================================================= */
(function(){const cv=$('#deerCv'),c=cv.getContext('2d'),W=720,H=420,PL=[50,520];
  const RD=[{y:1624,t:'荷蘭商人來了！',d:'荷蘭商人說：「一張鹿皮可以換鹽、布或鐵器。」日本人很需要鹿皮，用來做盔甲的內襯和衣服。族人都很想要那些新東西。'},
   {y:1632,t:'鄰近的部落也開始多打鹿',d:'鹿皮越來越值錢，附近的部落為了換更多日常用品，不再只在冬天打獵了。'},
   {y:1640,t:'漢人帶著陷阱來了',d:'荷蘭人讓漢人也來捕鹿。漢人用陷阱，一次可以抓好多隻。這不是你能決定的。'},
   {y:1648,t:'平原上的陷阱越來越多',d:'到處都是陷阱，連小鹿也逃不掉。'},
   {y:1656,t:'獵場越來越安靜了',d:null},
   {y:1664,t:'鄭氏政權來了',d:'鄭氏軍隊在平原上屯墾，草原開始變成農田，鹿可以住的地方變少了。'},
   {y:1672,t:'漢人移民越來越多',d:'越來越多漢人來臺灣開墾，農田一年比一年大。'}];
  const CH={trad:['守規矩：只在冬天打獵',0.06,'鹿群可以慢慢長回來，但換到的東西比較少。'],more:['多打一些，換點東西',0.16,'一年四季都去打獵，換到更多鹽、布和鐵器。'],max:['能打多少就打多少',0.30,'把鹿皮全部拿去換，族人馬上就能過好日子。']};
  const farmAt=y=>y<1662?0:Math.min(0.82,(y-1662)*0.045);
  function simStep(st,ch,prev,y,dt){const K=150*(1-farmAt(y))+4,nb=y<1632?0:0.05+((prev==='max'||ch==='max')?0.04:0),tr=y<1640?0:y<1648?0.07:0.11,h=CH[ch][1];
    st.g+=h*st.N*dt;st.N=Math.max(0,st.N+dt*(0.32*st.N*(1-st.N/K))-(h+nb+tr)*st.N*dt);}
  function simAll(chs){const st={N:150,g:0},pts=[[1624,150]];let prev=null;RD.forEach((r,i)=>{for(let k=0;k<32;k++)simStep(st,chs[i],prev,r.y+k/4,0.25);prev=chs[i];pts.push([r.y+8,st.N]);});return {pts,g:Math.round(st.g/5),N:st.N};}
  let st,ri,chs,hist,anim=null,year=1624,deer=[],traps=[],hunters=[],nh=1;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const farmX=()=>PL[0]+farmAt(year)*(PL[1]-PL[0]);
  function addDeer(n){for(let k=0;k<n;k++){const fx=farmX();deer.push({x:rnd(Math.max(fx+10,PL[0]+30),W-40),y:rnd(70,H-30),vx:rnd(-.3,.3),vy:rnd(-.3,.3)});}}
  function sync(){const want=Math.round(st.N);while(deer.length>want)deer.splice(Math.floor(Math.random()*deer.length),1);if(deer.length<want)addDeer(want-deer.length);
    while(hunters.length<nh)hunters.push({x:rnd(PL[0]+30,PL[1]),y:rnd(80,H-60),t:rnd(0,6)});while(hunters.length>nh)hunters.pop();
    const wantT=year<1640?0:year<1648?6:14;while(traps.length<wantT)traps.push({x:rnd(PL[0]+90,PL[1]+40),y:rnd(80,H-30)});
    traps=traps.filter(t=>t.x>farmX()+6);}
  function reset(){st={N:150,g:0};ri=0;chs=[];hist=[[1624,150]];year=1624;deer=[];traps=[];hunters=[];nh=1;addDeer(150);sync();
    $('#deerChart').setAttribute('hidden','');$('#deerLeg').hidden=true;cardRound(null);}
  function dots(){$('#dgDots').innerHTML=RD.map((r,i)=>`<i class="${i<ri?'done':i===ri?'on':''}">${r.y}</i>`).join('')+'<i class="'+(ri>=RD.length?'on':'')+'">1680</i>';}
  function cardRound(res){dots();const r=RD[ri];
    const dtxt=r.d||(st.N<40?'你出去打獵，走了好久都看不到鹿。族人開始擔心：以後要拿什麼去換東西？':'鹿還有一些，可是比以前難找了。');
    $('#dgCard').innerHTML=(res||'')+`<span class="pill" style="background:var(--leaf)">第 ${ri+1} 回合，共 ${RD.length} 回合　${r.y}–${r.y+8} 年</span><h3 style="margin-top:8px">${r.t}</h3><p>${dtxt}</p>
      <p style="font-weight:700;margin-top:10px">這 8 年，你要怎麼打獵？</p><div class="choice">${Object.entries(CH).map(([k,v])=>`<button data-c="${k}"><b>${v[0]}</b><span>${v[2]}</span></button>`).join('')}</div>`;}
  $('#dgCard').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||anim)return;if(b.dataset.act==='again'){reset();return;}const ch=b.dataset.c;if(!ch)return;
    chs.push(ch);nh=ch==='trad'?1:ch==='more'?3:5;const N0=st.N,g0=st.g,prev=chs[ri-1]||null,y0=RD[ri].y;let k=0;
    $$('#dgCard button').forEach(x=>x.disabled=true);
    anim=setInterval(()=>{simStep(st,ch,prev,y0+k/4,0.25);k++;year=y0+k/4;sync();if(RM.matches||!raf)draw();
      if(k>=32){clearInterval(anim);anim=null;hist.push([y0+8,st.N]);ri++;
        const got=Math.round((st.g-g0)/5),res=`<div class="dg-res"><b>${y0}–${y0+8} 年的結果</b><span>鹿群：${Math.round(N0)} → <b style="color:${st.N<N0*0.6?'var(--typhoon)':'var(--leaf)'}">${Math.round(st.N)}</b> 隻</span><span>換到日常用品 <b>${got}</b> 件</span></div>`;
        if(ri>=RD.length)end(res);else cardRound(res);}},90);});
  function end(res){dots();const all=simAll(Array(7).fill('trad')),grd=simAll(Array(7).fill('max')),G=Math.round(st.g/5),N=st.N;
    const v=N>=18?'1680 年，平原上還有一些梅花鹿，你的子孫還能打獵。不過你也發現了：就算你守規矩，陷阱和開墾還是讓鹿越來越少。':N>=5?'1680 年，平原上的梅花鹿已經很少了。族人很難再靠打鹿換東西，生活開始改變。':'1680 年，平原上幾乎看不到梅花鹿了。沒有鹿，就換不到東西，族人原本的生活方式也很難維持下去。';
    $('#dgCard').innerHTML=res+`<span class="pill" style="background:var(--leaf)">遊戲結束</span><h3 style="margin-top:8px">60 年後的獵場</h3><p>${v}</p>
      <p>你一共換到 <b>${G}</b> 件日常用品，平原上還有 <b>${Math.round(N)}</b> 隻鹿。如果一開始就拚命打，只能換到約 ${grd.g} 件，因為鹿很快就被打光了。</p>
      <div class="qbox"><b>真實的歷史</b>荷蘭人的帳本上，1637、1638 年一年就運出 14 萬到 15 萬張鹿皮（見<a href="#c4-data">「荷蘭人的帳本」</a>）。加上陷阱捕鹿和開墾，西部平原的梅花鹿幾乎消失。後來臺灣野外的梅花鹿一度絕跡，墾丁國家公園從 1980 年代開始復育，再把梅花鹿放回野外。</div>
      <div class="qbox"><b>想一想</b>梅花鹿變少，對靠打鹿生活的原住民有什麼影響？</div>
      <button class="bigbtn alt" data-act="again" style="margin-top:12px">再玩一次，換個做法</button>`;
    const sv=$('#deerChart');sv.removeAttribute('hidden');lineChart('#deerChart',[{pts:all.pts,color:'#8a969c',dash:'6 5'},{pts:grd.pts,color:'#d9462b',dash:'2 4'},{pts:hist,color:'#1f7a3a'}],{x:[1624,1680],y:[0,160],w:640,h:230,ylab:'梅花鹿（示意）',xt:7});
    $('#deerLeg').hidden=false;$('#deerLeg').innerHTML='<span><i style="background:#1f7a3a"></i>你的選擇</span><span><i style="background:#8a969c"></i>每回合都守規矩</span><span><i style="background:#d9462b"></i>每回合都拚命打</span>';}
  function draw(){c.clearRect(0,0,W,H);c.fillStyle='#bfe0ea';c.fillRect(0,0,PL[0],H);c.fillStyle='#d6e8b5';c.fillRect(PL[0],0,W-PL[0],H);
    c.fillStyle='#9fb57f';c.beginPath();c.moveTo(PL[1],H);for(let x=PL[1];x<=W;x+=30)c.lineTo(x,40+Math.abs(Math.sin(x*0.07))*60+(x-PL[1])*-0.15);c.lineTo(W,H);c.fill();
    c.fillStyle='#8aa36c';for(let x=PL[1]+20;x<W;x+=55){c.beginPath();c.moveTo(x,140);c.lineTo(x+30,60+(x%3)*10);c.lineTo(x+60,140);c.fill();}
    const fx=farmX();for(let x=PL[0];x<fx;x+=26)for(let y=0;y<H;y+=22){c.fillStyle=((x/26+y/22)|0)%2?'#a9cf6b':'#c2dc86';c.fillRect(x,y,25,21);c.strokeStyle='#8cb354';c.strokeRect(x+.5,y+.5,24,20);}
    if(fx>PL[0]+5){c.fillStyle='#5d7a2e';c.font='bold 15px sans-serif';c.fillText('農田',Math.max(PL[0]+6,fx-46),24);}
    c.fillStyle='#2a6f8f';c.font='14px sans-serif';c.save();c.translate(22,H/2);c.rotate(-Math.PI/2);c.fillText('臺灣海峽',-28,0);c.restore();
    c.fillStyle='#4d6b3a';c.font='bold 15px sans-serif';c.fillText('山區',W-60,24);
    // village
    const vx=fx+14,vy=H-58;c.fillStyle='#8a5a33';for(let i=0;i<3;i++){const x=vx+i*26;c.beginPath();c.moveTo(x,vy+18);c.lineTo(x+11,vy+4);c.lineTo(x+22,vy+18);c.fill();c.fillStyle='#c79a61';c.fillRect(x+3,vy+18,16,12);c.fillStyle='#8a5a33';}
    c.fillStyle='#10313b';c.font='bold 14px sans-serif';c.fillText('你的部落',vx,vy-2);
    const G=Math.min(40,Math.round(st.g/5));for(let i=0;i<G;i++){c.fillStyle=['#f4f4f4','#3a7bd5','#7f8c8d'][i%3];c.fillRect(vx+82+(i%10)*8,vy+24-Math.floor(i/10)*7,7,6);}
    traps.forEach(t=>{c.strokeStyle='#7a4a22';c.lineWidth=3;c.beginPath();c.moveTo(t.x-6,t.y-6);c.lineTo(t.x+6,t.y+6);c.moveTo(t.x+6,t.y-6);c.lineTo(t.x-6,t.y+6);c.stroke();});
    deer.forEach(d=>{c.fillStyle='#a8662f';c.beginPath();c.ellipse(d.x,d.y,8,4.5,0,0,7);c.fill();c.beginPath();c.arc(d.x+(d.vx>=0?8:-8),d.y-4,3,0,7);c.fill();
      c.strokeStyle='#7a4a22';c.lineWidth=1.4;c.beginPath();c.moveTo(d.x-5,d.y+3);c.lineTo(d.x-5,d.y+9);c.moveTo(d.x+5,d.y+3);c.lineTo(d.x+5,d.y+9);c.stroke();
      c.fillStyle='#fff';c.beginPath();c.arc(d.x-2,d.y-1,1,0,7);c.arc(d.x+2,d.y,1,0,7);c.fill();});
    hunters.forEach(h=>{c.fillStyle='#3a2c22';c.beginPath();c.arc(h.x,h.y-10,4,0,7);c.fill();c.fillRect(h.x-2.5,h.y-6,5,10);c.strokeStyle='#3a2c22';c.lineWidth=2;c.beginPath();c.moveTo(h.x+3,h.y-4);c.lineTo(h.x+12,h.y-12);c.stroke();});
    $('#deerYear').textContent=Math.floor(year)+' 年';$('#deerN').textContent=`梅花鹿（示意）：${Math.round(st.N)} 隻`;$('#deerG').textContent=`換到的東西：${Math.round(st.g/5)} 件`;}
  /* 動畫只在看得到、而且最近有操作時跑；放著不動 12 秒後停下來（WEB-STANDARDS 第 4 節） */
  let last=0,raf=0,seen=false,idleAt=0;const RM=matchMedia('(prefers-reduced-motion: reduce)');
  const wake=()=>{idleAt=performance.now()+12000;if(!raf&&seen&&!document.hidden&&!RM.matches){last=0;raf=requestAnimationFrame(frame);}if(RM.matches)draw();};
  new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(seen)wake();},{threshold:0.05}).observe(cv);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake();});
  $('#dgCard').addEventListener('click',wake);
  function frame(t){raf=0;const dt=Math.min(0.05,(t-(last||t))/1000);last=t;const fx=farmX();
    deer.forEach(d=>{d.vx+=rnd(-.08,.08);d.vy+=rnd(-.08,.08);d.vx=clamp(d.vx,-.8,.8);d.vy=clamp(d.vy,-.6,.6);if(d.x<fx+12)d.vx+=0.25;if(d.x>W-15)d.vx-=0.2;if(d.y<60)d.vy+=0.1;if(d.y>H-20)d.vy-=0.1;d.x+=d.vx*dt*60;d.y+=d.vy*dt*60;});
    hunters.forEach(h=>{h.t+=dt;h.x=clamp(h.x+Math.cos(h.t*0.7)*0.6,fx+10,PL[1]+60);h.y+=Math.sin(h.t*0.5)*0.4;});draw();if(seen&&!document.hidden&&(anim||t<idleAt))raf=requestAnimationFrame(frame);}
  reset();draw();})();

})();
})();
