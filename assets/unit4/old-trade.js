/* 第四單元：大員商館。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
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
  <p>同樣一箱貨，賣到不同地方，價錢不一樣。先想好再買！</p><p class="note">遊戲裡的價錢是簡化過的，用來比較哪種貨比較賺錢；貨物種類和航線是真的。</p>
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
  ${hides>=5?`<p class="tr-warn"><span class="cb" style="--cb:#4f8a4a">鹿</span>你這一年收購了約 ${hides*1000} 張鹿皮。1638 年，臺灣真的輸出了大約 14 萬張鹿皮。這麼多鹿皮從哪裡來？去<a href="#deer">「部落的獵人」</a>看看梅花鹿後來怎麼了。</p>`:''}
  <button class="tr-go alt" id="trAgain" type="button">再玩一次，換個買法</button>`;
  $('#trAgain').onclick=()=>{reset();S.step=1;card();};
  $('#trQ').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;$$('#trQ button').forEach(x=>x.classList.toggle('sel',x===b));
   $('#trQfb').innerHTML=(b.dataset.a==='1'?'<b class="ok">說得好！</b>':'<b class="no">再看看你的帳本。</b>')+` 生絲和瓷器都是向中國商人買的，日本人付的是白銀，胡椒來自南洋。大員自己生產的蔗糖和鹿皮也賣得出去，但最賺錢的是<b>把中國的生絲轉賣到日本</b>。像大員這樣，靠著位置把貨物買進、再轉運賣出的港口，就叫做<b>轉運站</b>。<p class="note" style="margin-top:6px">真實的大員：1640 年，荷蘭人從大員運到日本的生絲，價值大約 75 萬荷盾；臺灣的糖運到波斯，比運到日本更賺錢。（吳聰敏，2016，〈從貿易與產業發展看荷治時期台灣殖民地經營之績效〉）</p>`;};
 }}
reset();card();
})();

})();
