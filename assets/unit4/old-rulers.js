/* 第四單元：誰在經營臺灣。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){
/* =========================================================
   3. who ran Taiwan: timeline
   ========================================================= */
const EV=[[1624,'荷蘭人從今天的臺南安平一帶登陸，建立奧倫尼亞城，作為和中國、日本貿易的據點。','an'],
 [1626,'西班牙人登陸臺灣北部雞籠的社寮島（今基隆和平島），建立聖薩爾瓦多城。','kee'],
 [1627,'荷蘭人把奧倫尼亞城改名為「熱蘭遮城」。','an'],
 [1628,'西班牙人在淡水建立聖多明哥城，作為經營北部的據點。','tam'],
 [1642,'荷蘭人為了獨占臺灣的經濟利益，派兵北上趕走西班牙人，勢力擴張到臺灣北部。','kee'],
 [1644,'中國的明帝國滅亡，進入清帝國時期。',null],
 [1652,'漢人郭懷一帶領數千農民反抗荷蘭人，因為只有竹杖和農具，敵不過火槍而失敗，稱為「郭懷一事件」。','an'],
 [1653,'郭懷一事件後，荷蘭人在赤崁興建普羅民遮城（今赤崁樓），擴大防衛的範圍。','chk'],
 [1661,'鄭成功從福建渡海，先在澎湖停留，再進攻普羅民遮城、圍攻熱蘭遮城。','chk'],
 [1662,'鄭荷雙方簽約，荷蘭人交出熱蘭遮城、離開臺灣，鄭氏政權開始經營臺灣。同年 6 月鄭成功病逝，由兒子鄭經繼續經營。','an'],
 [1664,'荷蘭人和清帝國合作對付鄭氏政權，又回到北部的雞籠，重建城堡。','kee'],
 [1668,'荷蘭人在雞籠的生意一直做不起來，放棄城堡，再度離開臺灣。','kee'],
 [1683,'清帝國派兵攻打臺灣，鄭氏政權投降。','an'],
 [1684,'臺灣成為清帝國統治的領土，進入清帝國時期。','an']];
const who=(y,part)=>part==='s'?(y<1624?null:y<1662?'nl':y<1684?'zh':'qg'):(y<1626?null:y<1642?'es':y<1662?'nl':y<1664?'zh':y<1668?'nl':y<1684?'zh':'qg');
const WHO={nl:['荷蘭人',NL],es:['西班牙人',ES],zh:['鄭氏政權',ZH],qg:['清帝國',QG]};
const TXT={nl:'#8A5A00',es:'#A33F00',zh:'#0072B2',qg:'#8F3F73',na:'#00684B'},ONC={nl:'#1b1b1b',es:'#fff',zh:'#fff',qg:'#1b1b1b',na:'#1b1b1b'};
const rm=reliefMap('#rulSvg',{crop:[119.3,122.2,21.85,25.4],maxZoom:5});zoomButtons($('#rulBox'),rm);
const zone=(lon,lat,r)=>{const p=rm.P(lon,lat);return rm.g.insert('circle','.zs').attr('cx',p[0]).attr('cy',p[1]).attr('r',r).attr('class','zone');};
const zS=zone(120.25,23.05,150),zN=zone(121.6,25.08,95);
const tagS=rm.pin(119.95,22.35),tagN=rm.pin(120.2,25.2);
[tagS,tagN].forEach(t=>{t.append('rect').attr('class','ztag-bg').attr('rx',10).attr('height',32).attr('y',-22);t.append('text').attr('class','ztag').attr('y',0);});
const FORTS=[['熱蘭遮城',120.1603,23.0016,1624,'l'],['普羅民遮城',120.2025,22.9975,1653,'r'],['聖薩爾瓦多城',121.765,25.16,1626,'t'],['聖多明哥城',121.433,25.175,1628,'l'],['承天府',120.205,22.99,1662,'b']];
const VIL=[['新港社',120.296,23.07,'r'],['目加溜灣社',120.30,23.13,''],['蕭壟社',120.17,23.17,'l'],['麻豆社',120.245,23.19,'t'],['大目降社',120.32,23.02,''],['大雞籠社',121.73,25.12,'b']];
VIL.forEach(v=>{const p=rm.P(v[1],v[2]);const g=rm.g.insert('g','.zs').attr('class','vil').attr('transform',`translate(${p[0]},${p[1]})`);g.append('path').attr('d','M0,-11L11,8H-11Z').attr('fill','#00684B').attr('stroke','#fff').attr('stroke-width',2);if(v[3])g.append('text').attr('x',v[3]==='l'?-15:v[3]==='r'?15:0).attr('y',v[3]==='t'?-16:v[3]==='b'?32:8).attr('text-anchor',v[3]==='l'?'end':v[3]==='r'?'start':'middle').attr('class','vil-t').text(v[0]);});
const fMk=FORTS.map(f=>marker(rm,f[1],f[2],{label:f[0],color:'#10313b',r:6,side:f[4]}));
$('#rulEras').innerHTML=['s','n'].map(part=>{let out='',y0=1620,cur=who(1620,part);for(let y=1621;y<=1691;y++){const w=y<=1690?who(y,part):'__';if(w!==cur){if(cur)out+=`<i style="left:${(y0-1620)/70*100}%;width:${(y-y0)/70*100}%;background:${WHO[cur][1]};color:${cur==='zh'?'#fff':'#1b1b1b'}" title="${WHO[cur][0]}">${(y-y0)>=8?WHO[cur][0].replace('政權','').replace('人',''):''}</i>`;y0=y;cur=w;}}return `<div class="yb-row"><span>${part==='s'?'南部':'北部'}</span><div>${out}</div></div>`;}).join('');
$('#rulTicks').innerHTML=[1620,1630,1640,1650,1660,1670,1680,1690].map(y=>`<span style="left:${(y-1620)/70*100}%">${y}</span>`).join('')+EV.map(e=>`<b style="left:${(e[0]-1620)/70*100}%" title="${e[0]}"></b>`).join('');
function drawYear(y){const s=who(y,'s'),n=who(y,'n');
  zS.attr('fill',s?WHO[s][1]:NA).attr('opacity',s?.32:.18);zN.attr('fill',n?WHO[n][1]:NA).attr('opacity',n?.32:.18);
  [[tagS,s,'南部'],[tagN,n,'北部']].forEach(([t,w,p])=>{const txt=w?`${p}港口：${WHO[w][0]}`:`${p}：原住民族`;t.select('text').text(txt).attr('fill',TXT[w||'na']);const bb=t.select('text').node().getBBox();t.select('rect').attr('x',bb.x-10).attr('width',bb.width+20);});
  fMk.forEach((m,i)=>m.style('display',y>=FORTS[i][3]&&!(FORTS[i][0]==='承天府'&&y>=1684)&&!((FORTS[i][0]==='聖薩爾瓦多城'||FORTS[i][0]==='聖多明哥城')&&y>=1642&&y<1644&&false)?null:'none'));
  const past=EV.filter(e=>e[0]<=y),e=past[past.length-1],exact=EV.find(x=>x[0]===y);
  const china=y<1644?'明帝國時期':'清帝國時期';
  $('#rulCard').innerHTML=`<div class="yr">${y}<small>年</small></div><div class="meta">這時候的中國：${china}</div>
   <div class="who2"><span style="background:${s?WHO[s][1]:NA};color:${ONC[s||'na']}">南部：${s?WHO[s][0]:'原住民族'}</span><span style="background:${n?WHO[n][1]:NA};color:${ONC[n||'na']}">北部：${n?WHO[n][0]:'原住民族'}</span><span style="background:${NA};color:${ONC.na}"><svg viewBox="-7 -7 14 14" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M0,-6L6,4H-6Z" fill="#fff"/></svg>原住民族村社：一直都在</span></div>
   ${s||n?'<p class="note" style="margin-top:6px">荷蘭人、西班牙人、鄭氏政權主要控制港口和附近的平原。很多村社和山區、東部，仍然是原住民族自己生活、自己管理的地方。地圖上的綠色三角形是麻豆社、蕭壟社、新港社、目加溜灣社、大目降社和北部的大雞籠社等村社的大約位置，實際的村社還有很多。</p>':''}
   ${exact?`<span class="k">這一年發生了</span><p style="margin-top:2px">${exact[1]}</p>`:e?`<span class="k">最近一件大事（${e[0]} 年）</span><p style="margin-top:2px">${e[1]}</p>`:'<p>這時候還沒有歐洲人在臺灣建立據點。中國和日本的海商會到臺灣做生意，鄭芝龍的船隊也在這一帶海上貿易。</p>'}
   ${y>=1624&&y<1662?'<p class="note" style="margin-top:8px">荷蘭人從中國招募漢人來臺開墾，種稻米和甘蔗，輸出蔗糖賺錢。</p>':''}`;
  $('#rulYear').setAttribute('aria-valuetext',y+' 年');}
$('#rulYear').addEventListener('input',e=>{stopRul();drawYear(+e.target.value);});
let rulT=null;function stopRul(){if(rulT){clearInterval(rulT);rulT=null;$('#rulPlay').innerHTML='<i class="ic ic-play" aria-hidden="true"></i>';}}
$('#rulPlay').onclick=()=>{if(rulT){stopRul();return;}const r=$('#rulYear');if(+r.value>=1690)r.value=1620;$('#rulPlay').innerHTML='<i class="ic ic-pause" aria-hidden="true"></i>';
  rulT=setInterval(()=>{let v=+r.value+1;if(v>1690){stopRul();return;}r.value=v;drawYear(v);},260);};
drawYear(1624);

})();
