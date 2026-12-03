/* 第四單元：東亞十字路口。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){
/* =========================================================
   2. East Asia hub
   ========================================================= */
const hproj=d3.geoMercator().fitExtent([[10,10],[630,590]],{type:'MultiPoint',coordinates:[[101,-8],[137,36]]});
const hm=flatMap('#hubSvg',LANDS.ea,hproj);zoomButtons($('#hubBox'),hm);
[['中國',112,30],['日本',134,34.5],['菲律賓',122.5,12],['東南亞',106,6],['朝鮮',127,38.5]].forEach(([t,lo,la])=>{if(la>36.2)return;const p=hm.pin(lo,la);p.append('text').attr('class','mlabel soft').attr('text-anchor','middle').text(t);});
const seaL=[['太平洋',130,20]].map(([t,lo,la])=>{const p=hm.pin(lo,la);p.append('text').attr('class','mlabel sea').attr('text-anchor','middle').text(t);return p;});
const hl=hm.g.append('g');
const arrowDef=hm.svg.append('defs');[['a-nl',NL],['a-es',ES],['a-zh',ZH],['a-in','#2a86b8'],['a-out','#d9462b'],['a-k','#10313b']].forEach(([id,c])=>arrowDef.append('marker').attr('id',id).attr('viewBox','0 0 10 10').attr('refX',8).attr('refY',5).attr('markerWidth',5).attr('markerHeight',5).attr('orient','auto').append('path').attr('d','M0 0L10 5L0 10z').attr('fill',c));
function curve(a,b,bend=0.18){const p=hproj(a),q=hproj(b),mx=(p[0]+q[0])/2+(q[1]-p[1])*bend,my=(p[1]+q[1])/2-(q[0]-p[0])*bend;return `M${p[0]},${p[1]} Q${mx},${my} ${q[0]},${q[1]}`;}
function seg(pts,c,id,lab){for(let i=0;i<pts.length-1;i++){const d=curve(pts[i],pts[i+1],0.12);const p=hl.append('path').attr('class','route').attr('stroke',c).attr('d',d).attr('marker-end',i===pts.length-2?`url(#${id})`:null);const L=p.node().getTotalLength();
  p.attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L).transition().delay(i*500).duration(600).attr('stroke-dashoffset',0);}}
const PT={bat:[106.8,-6.2],mac:[113.55,22.2],peng:[119.58,23.57],an:[120.16,23.0],kee:[121.77,25.15],tam:[121.43,25.17],mni:[120.98,14.6],fuj:[118.1,24.47],nag:[129.87,32.75],kh:[120.28,22.6]};
const HUB={
 nl:{base(){[['巴達維亞',PT.bat,'r',NL],['澳門（葡萄牙人）',PT.mac,'l','#5E5E5E'],['澎湖',PT.peng,'l',NL],['大員（安平）',PT.an,'b',NL],['馬尼拉（西班牙人）',PT.mni,'l',ES],['雞籠（基隆）',PT.kee,'r',ES]].forEach(([n,p,s,c])=>marker(hm,p[0],p[1],{label:n,color:c,r:7,side:s}).classed('hubmk',true));},
  steps:[
   {y:'1600 年代初',t:'荷蘭人想和中國做生意',segs:[],
    p:'1602 年，荷蘭人成立了<b>東印度公司</b>，後來把亞洲總部設在巴達維亞（今印尼雅加達）。他們最想買的是中國的<b>生絲和瓷器</b>。',
    why:'可是明帝國只准少數地方和外國人做生意。葡萄牙人早就住在<b>澳門</b>，西班牙人在<b>馬尼拉</b>，荷蘭人卻還沒有靠近中國的據點。'},
   {y:'1604 年',t:'第一次到澎湖，被勸走',segs:[[[PT.bat,PT.peng],NL,'a-nl']],
    p:'荷蘭人的船隊開到<b>澎湖</b>，想請明帝國准許他們通商。明帝國的將領<b>沈有容</b>帶著船隊到澎湖，把荷蘭人勸走。澎湖天后宮裡到今天還留著記錄這件事的石碑。',
    why:'澎湖離福建很近，是中國商船往來的地方，荷蘭人覺得在這裡最容易和中國做生意。'},
   {y:'1622 年',t:'攻打澳門，失敗',segs:[[[PT.bat,PT.mac],NL,'a-nl']],
    p:'荷蘭人想搶下葡萄牙人在<b>澳門</b>的據點，派船隊攻打，結果打輸了。',
    why:'澳門是葡萄牙人和中國做生意的大港口。搶下澳門，就能直接和中國貿易，還能打擊對手葡萄牙人。'},
   {y:'1622 年',t:'改去澎湖築城',segs:[[[PT.bat,PT.mac,PT.peng],NL,'a-nl']],
    p:'打不下澳門，船隊轉往<b>澎湖</b>，在那裡蓋了一座城堡，要求明帝國開放福建的港口和他們做生意，還攔截開往馬尼拉的中國商船。',
    why:'有了澎湖的城堡，荷蘭人就能守在中國商船必經的海上，逼明帝國答應通商。'},
   {y:'1624 年',t:'被趕出澎湖，轉到大員',segs:[[[PT.bat,PT.mac,PT.peng,PT.an],NL,'a-nl']],
    p:'明帝國派出大軍和幾十艘戰船包圍澎湖。8 月，荷蘭人求和，答應<b>離開澎湖、搬到臺灣</b>；明帝國則允許中國商人到臺灣和他們交易。荷蘭人來到<b>大員</b>（今臺南安平），開始蓋熱蘭遮城。',
    why:'明帝國不准荷蘭人留在澎湖，但臺灣當時不在明帝國的管轄之下。大員外面有沙洲擋浪，裡面是平靜的台江內海，離福建也近，中國商人可以划船過來做生意。'},
   {y:'1626 年',t:'西班牙人到北部的雞籠',segs:[[[PT.bat,PT.mac,PT.peng,PT.an],NL,'a-nl'],[[PT.mni,[121.6,20],PT.kee],ES,'a-es']],
    p:'西班牙人從<b>馬尼拉</b>北上，在臺灣北部的<b>雞籠</b>（今基隆和平島）蓋城，後來也到了淡水。',
    why:'荷蘭人在大員，就在馬尼拉往中國、日本的航線旁邊。西班牙人為了保護自己的生意、和荷蘭人競爭，也在臺灣搶一個據點。'},
   {y:'1642 年',t:'荷蘭人趕走西班牙人',segs:[[[PT.bat,PT.mac,PT.peng,PT.an,PT.kee],NL,'a-nl'],[[PT.mni,[121.6,20],PT.kee],ES,'a-es']],
    p:'荷蘭人派兵北上，打敗雞籠的西班牙人。從此臺灣南部和北部的據點，都由荷蘭人掌握。',
    why:'把西班牙人趕走，荷蘭人就能獨占臺灣的貿易。往下看「誰在經營臺灣」的時間軸，可以看到每一年誰管哪裡。'}],
  q:'看完了，換你說說看：荷蘭人為什麼最後選了大員，而不是澳門或澎湖？'},
 zheng:{base(){[['金門、廈門',PT.fuj,'l',ZH],['澎湖',PT.peng,'t',ZH],['鹿耳門、大員',PT.an,'b',ZH]].forEach(([n,p,s,c])=>marker(hm,p[0],p[1],{label:n,color:c,r:7,side:s}).classed('hubmk',true));},
  steps:[
   {y:'1640–1650 年代',t:'在金門、廈門抗清',segs:[],
    p:'明帝國滅亡、清帝國進入中國以後，<b>鄭成功</b>以福建的<b>金門、廈門</b>為基地繼續抵抗清帝國。他的家族有很大的船隊，靠海上貿易賺錢來養軍隊。',
    why:'鄭家本來就是做海上貿易起家的，船隊和航海的本領是他最大的力量。'},
   {y:'1659 年',t:'進攻南京失敗',segs:[],
    p:'鄭成功帶兵北上攻打南京，結果大敗，只好退回金門、廈門。',
    why:'打了敗仗以後，金門、廈門太小，很難長期養活大軍，鄭成功需要一個新的、更大的基地。'},
   {y:'1661 年 4 月 21 日',t:'從金門出發，先到澎湖',segs:[[[PT.fuj,PT.peng],ZH,'a-zh']],
    p:'鄭成功的船隊從金門出發，先在<b>澎湖</b>停留，等待風浪和適合的時間。',
    why:'臺灣離福建近，土地又比金門、廈門大得多，可以種田養兵，也能繼續做海上貿易。'},
   {y:'1661 年 4 月 30 日',t:'趁漲潮通過鹿耳門',segs:[[[PT.fuj,PT.peng,PT.an],ZH,'a-zh']],
    p:'船隊趁著漲潮，從水很淺的<b>鹿耳門</b>水道開進台江內海，沒幾天就讓赤崁的<b>普羅民遮城</b>投降。',
    why:'荷蘭人以為大船過不了鹿耳門，所以那裡防守比較少。往下玩「1661 年，你是鄭成功的領航員」，試試看選哪一天、幾點出發。'},
   {y:'1661–1662 年',t:'圍攻熱蘭遮城',segs:[[[PT.fuj,PT.peng,PT.an],ZH,'a-zh']],
    p:'熱蘭遮城很堅固，鄭成功的軍隊圍了大約 9 個月。1662 年 2 月 1 日，雙方談好條件、簽下條約：荷蘭人交出城堡，2 月 9 日搭船離開臺灣。',
    why:'城裡的荷蘭人等不到足夠的援軍，糧食和士兵越來越少，只好和鄭成功談判。'},
   {y:'1662 年以後',t:'鄭氏政權經營臺灣',segs:[[[PT.fuj,PT.peng,PT.an],ZH,'a-zh']],
    p:'鄭成功在 1662 年過世，兒子<b>鄭經</b>繼續經營臺灣：開墾土地、設立學校和孔廟，也繼續和日本、東南亞做生意。',
    why:'點上面的「鄭氏政權的貿易」，看看他們把什麼賣到哪裡。'}],
  q:'荷蘭人、西班牙人和鄭成功，選擇來臺灣的原因有什麼一樣、什麼不一樣？'},
 trade:{draw(){const TW=[120.4,23.2];
   const F=[[TW,[130.5,33.2],'a-out','#d9462b','鹿皮、蔗糖',0.2],[[130,32.2],[121.2,24],'a-in','#2a86b8','銀、軍需品',0.2],
            [TW,[113.5,27.5],'a-out','#d9462b','香料、銀',-0.18],[[114,26.6],[119.8,23.8],'a-in','#2a86b8','絲綢、瓷器、藥材',-0.18],
            [TW,[108,9],'a-out','#d9462b','蔗糖、瓷器、絲綢',0.15],[[109.5,8.2],[119.8,22.4],'a-in','#2a86b8','香料、布匹、軍需品',0.15]];
   const LP=[[127.5,31.6],[125.3,25.2],[114.8,26.7],[116.3,22.9],[110.2,16.8],[114.6,12.6]];
   F.forEach(([a,b,id,c,t,bend],i)=>{const d=curve(a,b,bend);const p=hl.append('path').attr('class','route').attr('stroke',c).attr('d',d).attr('marker-end',`url(#${id})`);const L=p.node().getTotalLength();
     p.attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L).transition().delay(i*250).duration(700).attr('stroke-dashoffset',0);
     const m=hproj(LP[i]);hl.append('text').attr('class','mlabel trade').attr('x',m[0]).attr('y',m[1]).attr('text-anchor','middle').attr('fill',c).text(t);});
   marker(hm,TW[0],TW[1],{label:'臺灣',color:ZH,r:8,side:'r'}).classed('hubmk',true);},
  card:`<span class="pill" style="background:${ZH}">鄭氏政權</span><h3 style="margin-top:8px">臺灣是海上貿易的轉運站</h3><p>鄭經利用臺灣的位置，和日本、中國、東南亞做生意：把臺灣的<b>蔗糖、鹿皮</b>賣到日本，換回<b>銀和軍需品</b>；也把中國的<b>瓷器、絲綢</b>轉運到東南亞。</p><p class="leg2"><span style="color:#d9462b">紅色箭頭＝從臺灣輸出</span>　<span style="color:#2a86b8">藍色箭頭＝輸入臺灣</span></p><div class="qbox"><b>想一想</b>這樣的貿易方式，對鄭氏政權和人民有什麼好處和壞處？</div>`},
 today:{draw(){const K=PT.kh;const D=[['東北亞航線',[126.5,34.6]],['美洲航線',[137,24]],['兩岸航線',[116,30]],['東南亞航線',[104,4]],['紐澳航線',[133,-6]],['中東、歐洲、非洲航線',[101.5,10]]];
   D.forEach(([t,b],i)=>{const d=curve(K,b,0.08);const p=hl.append('path').attr('class','route').attr('stroke','#10313b').attr('d',d).attr('marker-end','url(#a-k)');const L=p.node().getTotalLength();
     p.attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L).transition().delay(i*200).duration(700).attr('stroke-dashoffset',0);
     const q=hproj(b);hl.append('text').attr('class','mlabel trade').attr('x',q[0]).attr('y',q[1]+(q[1]<300?-10:20)).attr('text-anchor',q[0]>560?'end':q[0]<80?'start':'middle').text(t);});
   marker(hm,K[0],K[1],{label:'高雄港',color:'#10313b',r:8,side:'b'}).classed('hubmk',true);},
  card:`<span class="pill" style="background:#10313b">今天</span><h3 style="margin-top:8px">高雄港通往全世界</h3><p>今天臺灣西邊的臺灣海峽有大量貨櫃船通過，是全球繁忙的航道之一。高雄港有通往世界各國的航線，是全球重要的貨櫃港之一。</p><p>四百年前，臺灣因為位置重要登上世界舞臺；四百年後，這個位置一樣重要。</p><div class="qbox"><b>比一比</b>大航海時代和今天，經過臺灣的船載的貨物有什麼不同？</div>`}};
let hub='nl';
let hubStep=0;
function hubStepView(){const H=HUB[hub],st=H.steps[hubStep],n=H.steps.length;hl.selectAll('*').remove();st.segs.forEach(([pts,c,id])=>seg(pts,c,id));
  $('#hubCard').innerHTML=`<div class="hs-top"><span class="hs-year">${st.y}</span><span class="hs-n">${hubStep+1} / ${n}</span></div><h3>${st.t}</h3><p>${st.p}</p><div class="hs-why"><b>為什麼？</b>${st.why}</div>
   <div class="hs-dots" aria-hidden="true">${H.steps.map((x,i)=>`<i class="${i===hubStep?'on':i<hubStep?'done':''}"></i>`).join('')}</div>
   <div class="hs-nav"><button type="button" class="hs-prev" ${hubStep?'':'disabled'}>← 上一步</button><button type="button" class="hs-next">${hubStep<n-1?'下一步 →':'從頭再看'}</button></div>
   ${hubStep===n-1?`<div class="qbox"><b>想一想</b>${H.q}</div>`:''}`;
  $('#hubCard .hs-prev').onclick=()=>{if(hubStep>0){hubStep--;hubStepView();}};$('#hubCard .hs-next').onclick=()=>{hubStep=hubStep<n-1?hubStep+1:0;hubStepView();};}
function drawHub(){seaL.forEach(p=>p.style('display',hub==='trade'||hub==='today'?'none':null));hl.selectAll('*').remove();hm.svg.selectAll('.hubmk').remove();
  const H=HUB[hub];if(H.steps){H.base();hubStep=0;hubStepView();}else{H.draw();$('#hubCard').innerHTML=H.card;}
  $$('#hubTabs [data-h]').forEach(b=>b.setAttribute('aria-selected',b.dataset.h===hub));}
$('#hubTabs').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b){hub=b.dataset.h;drawHub();}});drawHub();

})();
