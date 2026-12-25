/* 季風、雨量、高度與氣溫、災害月曆、小測驗
   第二單元主頁（index.html）的程式。原本整段寫在 index.html 裡，2026-12-26 拆開。
   各檔依 index.html 裡的順序執行，共用最上層的變數（$、WORLD、gproj…），所以順序不能換；改了檔案要把 index.html 的 ?v= 加一。 */
"use strict";
/* =========================================================
   4. MONSOON
   ========================================================= */
const msvg=d3.select('#monsoon');
const mproj=d3.geoMercator().fitExtent([[60,40],[500,520]],{type:'MultiPoint',coordinates:[[118.6,21.3],[123.4,26.3]]});
const mpath=d3.geoPath(mproj);
msvg.append('rect').attr('class','ms-sea').attr('width',560).attr('height',560).attr('rx',14);
if(WORLD.length){msvg.append('g').selectAll('path').data(WORLD).join('path').attr('class','ms-tw').attr('opacity',.6).attr('d',mpath);}
msvg.append('path').datum(TAIWAN).attr('class','ms-tw').attr('d',mpath);
const cr=[[120.85,22.2],[120.95,22.6],[121.0,23.0],[121.05,23.4],[121.1,23.8],[121.2,24.2],[121.35,24.5],[121.5,24.8]];
cr.forEach(([x,y],i)=>{const p=mproj([x,y]);const s=i%2?11:14;msvg.append('path').attr('class','ms-mt').attr('d',`M${p[0]},${p[1]-s} l${s*.8},${s*1.3} h${-s*1.6}z`);
  const p2=mproj([x+0.25,y+0.05]);msvg.append('path').attr('class','ms-mt').attr('d',`M${p2[0]},${p2[1]-s*.8} l${s*.65},${s*1.05} h${-s*1.3}z`);});
const tropY=mproj([0,23.44])[1];
msvg.append('line').attr('x1',0).attr('x2',560).attr('y1',tropY).attr('y2',tropY).attr('class','m-trop');
msvg.append('text').attr('class','m-trop-t').attr('x',552).attr('y',tropY-5).attr('text-anchor','end').text('北回歸線');
[['臺灣海峽',119.4,24.1],['太平洋',122.9,22.6],['巴士海峽',120.6,21.5],['中國',119.1,26.0]].forEach(([n,x,y])=>{const p=mproj([x,y]);msvg.append('text').attr('class','ms-sm').attr('x',p[0]).attr('y',p[1]).attr('text-anchor','middle').text(n);});
const tbP=mproj([120.25,24.15]);
const tb=msvg.append('g').attr('transform',`translate(${tbP[0]},${tbP[1]})`);
tb.append('circle').attr('r',13).attr('fill','var(--surface)').attr('stroke','var(--ink)');
const tbRot=tb.append('g');
tbRot.append('rect').attr('x',-3).attr('y',-6).attr('width',6).attr('height',12).attr('rx',2).attr('fill','var(--ink)');
tbRot.append('rect').attr('x',-11).attr('y',-8).attr('width',22).attr('height',2.5).attr('fill','var(--ink)');
msvg.append('text').attr('class','ms-sm').attr('x',tbP[0]-18).attr('y',tbP[1]+4).attr('text-anchor','end').text('風機');
const windG=msvg.append('g'),cloudG=msvg.append('g'),labG=msvg.append('g');
const SEASONS={
 winter:{name:'冬季',months:'10月～隔年3月',wind:'東北季風',from:45,
  paths:[[[123.4,26.2],[122.2,25.3],[121.0,24.2],[119.8,23.0]],[[123.6,25.2],[122.6,24.3],[121.6,23.3],[120.4,22.1]],[[122.6,26.4],[121.4,25.6],[120.2,24.6],[119.0,23.6]]],
  clouds:[[121.6,25.15],[121.85,24.6],[121.3,25.25]],
  info:'<b>東北季風</b>從臺灣的東北方吹進來，途中經過海洋吸收水氣。<ul style="margin:8px 0 0;padding-left:1.2em"><li><b>北部、東北部</b>：迎風面，溼冷多雨。基隆市常下雨，很多地方都設有遮雨棚。</li><li><b>南部</b>：被中央山脈擋住，乾燥少雨，適合晒鹽。</li></ul>',
  tb:'冬季吹東北季風，風力發電機的機頭會自動轉向<b>東北方</b>，迎著風來的方向，才能獲得最大風力。'},
 summer:{name:'夏季',months:'5月～9月',wind:'西南季風',from:225,
  paths:[[[118.8,21.6],[119.8,22.6],[120.7,23.4],[121.3,24.2]],[[118.6,22.6],[119.5,23.5],[120.3,24.3],[121.0,25.0]],[[119.4,21.2],[120.3,22.0],[120.9,22.7],[121.4,23.4]]],
  clouds:[[120.75,23.1],[120.9,23.7],[120.6,22.6]],
  info:'<b>西南季風</b>從臺灣的西南方吹進來，帶來溫暖、潮溼的水氣。<ul style="margin:8px 0 0;padding-left:1.2em"><li><b>中南部</b>：迎風面，溼熱多雨，容易有午後雷陣雨和豪雨。</li><li>五月到九月再加上梅雨和颱風，是一年中雨量最多的時候。</li></ul>',
  tb:'夏季吹西南季風，風力發電機的機頭會自動轉向<b>西南方</b>，迎著風吹來的方向。'}
};
let season='winter';
function drawSeason(){
  const S=SEASONS[season];
  $('#sNote').textContent=S.months;
  $('#sWinter').setAttribute('aria-pressed',season==='winter');$('#sSummer').setAttribute('aria-pressed',season==='summer');
  windG.selectAll('*').remove();cloudG.selectAll('*').remove();labG.selectAll('*').remove();
  const line=d3.line().curve(d3.curveBasis);
  S.paths.forEach(p=>{const pts=p.map(c=>mproj(c));
    windG.append('path').attr('class','ms-wind'+(season==='summer'?' summer':'')).attr('d',line(pts));
    const a=pts[pts.length-2],b=pts[pts.length-1];const ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
    windG.append('path').attr('class','ms-head'+(season==='summer'?' summer':'')).attr('d','M0,0 L-14,-8 L-14,8Z').attr('transform',`translate(${b}) rotate(${ang})`);});
  S.clouds.forEach(c=>{const p=mproj(c);const g=cloudG.append('g').attr('transform',`translate(${p})`);
    g.append('path').attr('class','ms-cloud').attr('d','M-16,4 a8,8 0 0 1 4,-14 a10,10 0 0 1 18,-2 a8,8 0 0 1 10,12 z');
    [-9,0,9].forEach(x=>g.append('line').attr('class','ms-drop').attr('x1',x).attr('y1',9).attr('x2',x-3).attr('y2',17));});
  const lp=season==='winter'?mproj([122.9,26.05]):mproj([118.9,21.75]);
  labG.append('text').attr('class','ms-txt').attr('x',lp[0]).attr('y',lp[1]).attr('text-anchor','middle').attr('fill',season==='winter'?'var(--wind)':'var(--typhoon)').text(S.wind+'（'+S.name+'）');
  tbRot.transition().duration(900).attr('transform',`rotate(${S.from})`);
  $('#msInfo').innerHTML=`<div class="label">${S.name} · ${S.months}</div><h3 style="margin-top:2px">${S.wind}</h3><div style="margin-top:8px">${S.info}</div>`;
  $('#tbText').innerHTML=S.tb;
  drawCompass(S.from);
}
const csvg=d3.select('#compass');
csvg.append('circle').attr('class','cmp-ring').attr('cx',60).attr('cy',60).attr('r',54);
[['北',60,16],['東',106,64],['南',60,112],['西',14,64],['東北',94,30],['西南',27,98]].forEach(([t,x,y])=>csvg.append('text').attr('class','cmp-t').attr('x',x).attr('y',y).text(t));
const needle=csvg.append('g').attr('transform','translate(60,60)');
const nd=needle.append('g');
nd.append('rect').attr('x',-5).attr('y',-14).attr('width',10).attr('height',20).attr('rx',3).attr('fill','var(--ink)');
nd.append('path').attr('d','M0,-36 L7,-16 H-7Z').attr('fill','var(--typhoon)');
nd.append('rect').attr('x',-24).attr('y',-19).attr('width',48).attr('height',4).attr('rx',2).attr('fill','var(--muted)');
function drawCompass(deg){nd.transition().duration(900).attr('transform',`rotate(${deg})`);}
$('#sWinter').onclick=()=>{season='winter';drawSeason();};
$('#sSummer').onclick=()=>{season='summer';drawSeason();};
drawSeason();
document.querySelectorAll('#tbQuiz .qopt').forEach(b=>b.onclick=()=>{
  const ok=b.dataset.a==='東北方';
  document.querySelectorAll('#tbQuiz .qopt').forEach(x=>x.classList.remove('right','wrong'));
  b.classList.add(ok?'right':'wrong');
  $('#tbFb').innerHTML=ok?'答對了！冬季吹東北季風，風機要<b>迎著風</b>，所以面向東北方。有同學看到面向「北方」，是因為風向偶爾會偏北一些。':(b.dataset.a==='西南方'?'這是<b>夏季</b>的答案喔！夏季吹西南季風。再想想冬季的風從哪裡來？':'再想想：風力發電機要對著<b>風吹來的方向</b>。冬季的季風從哪個方向吹來？');
});

/* =========================================================
   5. RAIN CHART
   ========================================================= */
const RAIN_TW=[105,112,108,128,235,298,265,358,304,215,159,130];
const RAIN_TN=[20,23,31,69,160,369,353,478,167,24,26,15];
const TEMP_TN=[17.8,18.9,21.6,24.9,27.5,28.9,29.4,28.9,28.6,26.3,23.4,19.6];
const rs=d3.select('#rainChart');const RW=640,RH=340,rm={l:44,r:44,t:28,b:30};
const rx=d3.scaleBand().domain(d3.range(12)).range([rm.l,RW-rm.r]).padding(.18);
const ry=d3.scaleLinear().domain([0,500]).range([RH-rm.b,rm.t]);
const ty=d3.scaleLinear().domain([0,35]).range([RH-rm.b,rm.t]);
const bandG=rs.append('g');
rs.append('g').selectAll('line').data([100,200,300,400,500]).join('line').attr('class','gridl').attr('x1',rm.l).attr('x2',RW-rm.r).attr('y1',ry).attr('y2',ry);
rs.append('g').attr('class','ax').attr('transform',`translate(0,${RH-rm.b})`).call(d3.axisBottom(rx).tickFormat(i=>i+1+'月').tickSize(0)).call(g=>g.select('.domain').remove()).selectAll('text').attr('dy','1.2em');
rs.append('g').attr('class','ax').attr('transform',`translate(${rm.l},0)`).call(d3.axisLeft(ry).ticks(5).tickSize(0)).call(g=>g.select('.domain').remove());
const tAx=rs.append('g').attr('class','ax').attr('transform',`translate(${RW-rm.r},0)`).call(d3.axisRight(ty).ticks(7).tickSize(0)).call(g=>g.select('.domain').remove()).style('display','none');
const bw=rx.bandwidth()/2;
const rTip=$('#rTip');
const mg=rs.append('g').selectAll('g').data(d3.range(12)).join('g');
mg.append('rect').attr('class','bar-tw').attr('x',i=>rx(i)).attr('width',bw).attr('y',i=>ry(RAIN_TW[i])).attr('height',i=>ry(0)-ry(RAIN_TW[i])).attr('rx',2);
mg.append('rect').attr('class','bar-tn').attr('x',i=>rx(i)+bw).attr('width',bw).attr('y',i=>ry(RAIN_TN[i])).attr('height',i=>ry(0)-ry(RAIN_TN[i])).attr('rx',2);
mg.append('text').attr('class','val').attr('x',i=>rx(i)+bw*1.5).attr('y',i=>ry(RAIN_TN[i])-4).text(i=>RAIN_TN[i]);
mg.append('rect').attr('x',i=>rx(i)).attr('width',rx.bandwidth()).attr('y',rm.t).attr('height',RH-rm.t-rm.b).attr('fill','transparent')
  .on('mousemove',(e,i)=>{const b=$('#rainChart').getBoundingClientRect();const s=b.width/RW;rTip.style.opacity=1;rTip.innerHTML=`${i+1}月 · 臺灣 ${RAIN_TW[i]} mm · 臺南 ${RAIN_TN[i]} mm · 臺南 ${TEMP_TN[i]}°C`;
    const host=rTip.parentElement.getBoundingClientRect();let x=b.left-host.left+(rx(i)+bw)*s;x=Math.max(8,Math.min(host.width-rTip.offsetWidth-8,x-rTip.offsetWidth/2));rTip.style.left=x+'px';rTip.style.top=(b.top-host.top+ry(Math.max(RAIN_TW[i],RAIN_TN[i]))*s-34)+'px';})
  .on('mouseleave',()=>rTip.style.opacity=0);
function drawBand(on){bandG.selectAll('*').remove();if(!on)return;
  [[0,3],[9,11]].forEach(([a,b])=>bandG.append('rect').attr('class','band').attr('x',rx(a)-4).attr('y',rm.t-18).attr('width',rx(b)+rx.bandwidth()-rx(a)+8).attr('height',RH-rm.t-rm.b+18).attr('rx',6));
  bandG.append('text').attr('class','band-t').attr('x',rx(1)+rx.bandwidth()/2).attr('y',rm.t-4).attr('text-anchor','middle').text('少雨・晒鹽季');
  bandG.append('text').attr('class','band-t').attr('x',rx(10)+rx.bandwidth()/2).attr('y',rm.t-4).attr('text-anchor','middle').text('少雨・晒鹽季');}
const tLine=rs.append('g').style('display','none');
tLine.append('path').attr('class','ln').attr('stroke','var(--plate)').attr('d',d3.line().x((v,i)=>rx(i)+rx.bandwidth()/2).y(v=>ty(v)).curve(d3.curveMonotoneX)(TEMP_TN));
tLine.selectAll('circle').data(TEMP_TN).join('circle').attr('class','ln-dot').attr('fill','var(--plate)').attr('r',3.5).attr('cx',(v,i)=>rx(i)+rx.bandwidth()/2).attr('cy',v=>ty(v)).style('pointer-events','none');
tLine.style('pointer-events','none');
rs.append('text').attr('class','ax').attr('x',rm.l).attr('y',12).attr('font-size',13).attr('fill','var(--muted)').attr('font-family','var(--f-num)').text('mm');
drawBand(true);
$('#rBand').onclick=function(){const on=this.getAttribute('aria-pressed')!=='true';this.setAttribute('aria-pressed',on);drawBand(on);};
$('#rTemp').onclick=function(){const on=this.getAttribute('aria-pressed')!=='true';this.setAttribute('aria-pressed',on);tLine.style('display',on?null:'none');tAx.style('display',on?null:'none');$('#tLeg').hidden=!on;};

/* =========================================================
   6. HEIGHT
   ========================================================= */
const PULI=[16.6,17.7,20.7,22.4,25,25.8,26.8,26.3,26.3,24.9,22,18.1];
const RENAI=[7.4,8.5,10.7,12.3,14.7,15.8,16.9,16.5,16,15,12.8,9.1];
function tempAt(h){const pts=[[0,24.7],[550,22.7],[2100,13.0],[3952,3.7]];for(let i=0;i<pts.length-1;i++){const[a,ta]=pts[i],[b,tb2]=pts[i+1];if(h<=b)return ta+(tb2-ta)*(h-a)/(b-a);}return 3.7;}
const CROPS=[
 {max:450,n:'平地：稻米、香蕉、鳳梨',c:'var(--plate)',i:'暖',d:'溫暖的平原和低地，適合種稻和熱帶水果。'},
 {max:1000,n:'百香果、茶',c:'var(--leaf)',i:'溫',d:'像埔里鎮（盆地，約 550 公尺）氣候溫暖，百香果產量是全國之冠。'},
 {max:1600,n:'高山茶、梅子',c:'#5a8f7b',i:'涼',d:'氣溫涼爽、常有雲霧，適合種茶。'},
 {max:2600,n:'蘋果、水梨、高麗菜',c:'var(--typhoon)',i:'冷',d:'像仁愛鄉（約 1800–2400 公尺）氣候寒冷，能種植適合低溫生長的水果，蘋果果粒大、甜度高。'},
 {max:9999,n:'森林、高山草原、冬季積雪',c:'var(--wind)',i:'雪',d:'3,000 公尺以上冬季常降雪，合歡山、玉山會吸引遊客上山賞雪。'}
];
const mt=d3.select('#mtn');const MW=600,MH=300;
const hy=d3.scaleLinear().domain([0,4000]).range([MH-20,20]);
mt.append('rect').attr('class','mt-sky').attr('width',MW).attr('height',MH).attr('rx',12);
const mtnPts=[[0,0],[60,20],[120,120],[150,560],[200,560],[240,520],[280,900],[330,1500],[370,1900],[400,2200],[440,2700],[480,3300],[520,3952],[550,3500],[600,2600]];
const mline=d3.area().x(d=>d[0]).y0(MH).y1(d=>hy(d[1])).curve(d3.curveCatmullRom);
mt.append('path').attr('class','mt-body').attr('d',mline(mtnPts));
mt.append('path').attr('class','mt-snow').attr('d','M488,'+hy(3400)+' L520,'+hy(3952)+' L548,'+hy(3520)+' L530,'+hy(3300)+' L515,'+hy(3450)+' L500,'+hy(3300)+'Z');
mt.append('g').attr('class','ax').attr('transform','translate(48,0)').call(d3.axisLeft(hy).tickValues([0,1000,2000,3000,4000]).tickFormat(d=>d+'m').tickSize(0)).call(g=>g.select('.domain').remove());
[['埔里鎮 550m',175,550],['仁愛鄉 約2100m',392,2100],['玉山 3952m',520,3952]].forEach(([t,x,h])=>{mt.append('circle').attr('class','mt-refdot').attr('cx',x).attr('cy',hy(h)).attr('r',3.5);mt.append('text').attr('class','mt-ref').attr('x',x+(x>480?-8:8)).attr('y',hy(h)-8).attr('text-anchor',x>480?'end':'start').text(t);});
const hLine=mt.append('line').attr('class','mt-line').attr('x1',40).attr('x2',MW);
const hPin=mt.append('circle').attr('class','mt-pin').attr('r',8);
function xOnMtn(h){for(let i=1;i<mtnPts.length;i++){if(mtnPts[i][1]>=h&&i<=12){const[a,ha]=mtnPts[i-1],[b,hb]=mtnPts[i];if(hb===ha)continue;return a+(b-a)*(h-ha)/(hb-ha);}}return 520;}
function updH(){const h=+$('#hSlider').value;const t=tempAt(h);
  $('#hVal').textContent=h.toLocaleString()+' m';$('#tVal').textContent=t.toFixed(1)+'°C';
  hLine.attr('y1',hy(h)).attr('y2',hy(h));hPin.attr('cx',Math.max(40,xOnMtn(Math.max(h,1)))).attr('cy',hy(h));
  const c=CROPS.find(c=>h<=c.max);
  $('#cropBox').innerHTML=`<div class="crop-ico" style="background:${c.c}">${c.i}</div><div style="min-width:0"><b>${c.n}</b><div style="font-size:17px;color:var(--muted)">${c.d}</div></div>`;}
$('#hSlider').addEventListener('input',updH);updH();
const hs=d3.select('#hChart');const HW=560,HH=320,hm={l:36,r:16,t:16,b:30};
const hx=d3.scalePoint().domain(d3.range(12)).range([hm.l+10,HW-hm.r-10]);
const hyy=d3.scaleLinear().domain([0,30]).range([HH-hm.b,hm.t]);
hs.append('g').selectAll('line').data([5,10,15,20,25,30]).join('line').attr('class','gridl').attr('x1',hm.l).attr('x2',HW-hm.r).attr('y1',hyy).attr('y2',hyy);
hs.append('g').attr('class','ax').attr('transform',`translate(0,${HH-hm.b})`).call(d3.axisBottom(hx).tickFormat(i=>i+1+'月').tickSize(0)).call(g=>g.select('.domain').remove()).selectAll('text').attr('dy','1.2em');
hs.append('g').attr('class','ax').attr('transform',`translate(${hm.l},0)`).call(d3.axisLeft(hyy).ticks(6).tickSize(0)).call(g=>g.select('.domain').remove());
const gap=hs.append('g');
gap.selectAll('line').data(d3.range(12)).join('line').attr('x1',hx).attr('x2',hx).attr('y1',i=>hyy(PULI[i])).attr('y2',i=>hyy(RENAI[i])).attr('stroke','var(--line)').attr('stroke-width',6).attr('stroke-linecap','round');
[[PULI,'var(--plate)'],[RENAI,'var(--wind)']].forEach(([arr,c])=>{
  hs.append('path').attr('class','ln').attr('stroke',c).attr('d',d3.line().x((v,i)=>hx(i)).y(v=>hyy(v)).curve(d3.curveMonotoneX)(arr));
  hs.append('g').selectAll('circle').data(arr).join('circle').attr('class','ln-dot').attr('fill',c).attr('r',4).attr('cx',(v,i)=>hx(i)).attr('cy',v=>hyy(v));
  hs.append('g').selectAll('text').data(arr).join('text').attr('class','val').attr('x',(v,i)=>hx(i)).attr('y',v=>hyy(v)+(arr===PULI?-9:16)).text(v=>v);
});
hs.append('text').attr('x',hx(6)+8).attr('y',(hyy(PULI[6])+hyy(RENAI[6]))/2+4).attr('font-size',14.5).attr('fill','var(--muted)').text('相差約 10°C');

/* =========================================================
   7. DISASTER CALENDAR
   ========================================================= */
const CAL=[
 {n:'東北季風',seg:[[10,12],[1,3]],c:'var(--wind)',kind:'天氣',d:'北部、東北部溼冷多雨，南部乾燥少雨。',how:'北部騎樓、遮雨棚很常見；澎湖先民用珊瑚礁石砌「菜宅」擋風種菜。',ref:'p.53、60'},
 {n:'寒害',seg:[[12,12],[1,2]],c:'#7a8fd6',kind:'災害',d:'寒流來襲時氣溫降到 10°C 以下，持續低溫造成農產品或養殖水產損失。',how:'虱目魚適合溫暖水域，寒流時容易凍死；漁民會加深魚塭水位、搭設防寒棚。',ref:'p.59'},
 {n:'乾旱',seg:[[11,12],[1,4]],c:'var(--plate)',kind:'災害',d:'臺灣的乾旱大多發生在 11 月到隔年 4 月。乾旱太久就變成旱災，影響民生用水和產業。',how:'限水時居民拿容器接政府提供的水；農田休耕，或改種需水較少的甘薯等雜糧。',ref:'p.59'},
 {n:'梅雨',seg:[[5,6]],c:'var(--leaf)',kind:'天氣',d:'春夏交替時連續下雨，常帶來豪雨。',how:'雨水宣洩不及時，平地和低窪地區容易淹水。',ref:'p.58'},
 {n:'西南季風',seg:[[5,9]],c:'var(--rain)',kind:'天氣',d:'帶來溫暖潮溼的水氣，中南部溼熱多雨。',how:'學校增設風雨球場，下雨能運動、炎熱時也能遮陽。',ref:'p.53–54'},
 {n:'颱風',seg:[[7,10]],c:'var(--typhoon)',kind:'災害',d:'夏、秋兩季最常侵襲，帶來強風和豪雨，造成水災、土石流、農損；也為水庫補充水量。',how:'颱風來前固定漁船、檢查溫室；把堤防外的車移到疏散門內；不要去海邊觀浪（可依災害防救法處罰）。',ref:'p.52、58、63–65'},
 {n:'水災・土石流',seg:[[5,9]],c:'#8a6a4a',kind:'災害',d:'梅雨、西南季風、颱風引發豪雨。平地低窪處淹水；山勢陡峭處泥沙土石隨洪水沖下，形成土石流。',how:'莫拉克颱風時高雄梓官區淹水、甲仙小林村被土石流掩埋。臺南先民用竹子茅草蓋「竹籠茨」，淹水時能扛著房子遷村。',ref:'p.58、61'}
];
const cg=$('#calGrid');
let html='<div></div>'+MONTHS.map(m=>`<div class="cal-h">${m}</div>`).join('');
const mx=Math.max(...RAIN_TW);
html+=`<div class="cal-name" style="border:0;font-weight:500;color:var(--muted);font-size:14.5px;align-items:flex-end">平均雨量</div><div class="cal-rain">${RAIN_TW.map(v=>`<i style="height:${v/mx*100}%" title="${v} 毫米"></i>`).join('')}</div>`;
CAL.forEach((c,ci)=>{
  html+=`<div class="cal-name">${c.n}</div><div class="cal-track">`+c.seg.map(([a,b],si)=>`<button class="cal-bar" data-i="${ci}" aria-pressed="false" style="left:calc(${(a-1)/12*100}% + 3px);width:calc(${(b-a+1)/12*100}% - 6px);background:${c.c}">${si===0?c.n:''}</button>`).join('')+'</div>';
});
cg.innerHTML=html;
function pickCal(i){const c=CAL[i];
  cg.querySelectorAll('.cal-bar').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===i));
  const mon=c.seg.map(([a,b])=>a===b?a+'月':a+'–'+b+'月').join('、');
  $('#calInfo').innerHTML=`<div class="label">${c.kind} · ${mon} · 課本 ${c.ref}</div><h3 style="margin-top:2px">${c.n}</h3>
  <div class="grid2" style="margin-top:10px;gap:14px"><div class="stat"><div class="k">發生什麼事</div><div class="v" style="font-weight:500">${c.d}</div></div><div class="stat"><div class="k">人們怎麼因應</div><div class="v" style="font-weight:500">${c.how}</div></div></div>`;}
cg.addEventListener('click',e=>{const b=e.target.closest('.cal-bar');if(b)pickCal(+b.dataset.i);});
pickCal(5);

/* =========================================================
   8. QUIZ
   ========================================================= */
const QZ=[
 {q:'臺灣常發生地震，主要是因為位在哪兩個板塊的交界？',o:['歐亞板塊、菲律賓海板塊','太平洋板塊、北美板塊','印澳板塊、非洲板塊'],a:0,e:'菲律賓海板塊往西北推擠歐亞板塊，讓臺灣島隆起，也常發生地震。'},
 {q:'喜馬拉雅山脈是怎麼形成的？',o:['板塊張裂','板塊互相推擠','板塊左右錯動'],a:1,e:'印澳板塊往北推擠歐亞板塊，把地層擠高，形成世界最高的山脈。'},
 {q:'冬季時，臺灣哪個地區比較溼冷多雨？',o:['南部','北部與東北部','中南部'],a:1,e:'東北季風從東北方吹來，北部和東北部是迎風面；南部被山擋住，比較乾燥。'},
 {q:'早期臺南沿海發展日晒鹽田，主要利用哪個月份的氣候？',o:['6–8月，雨多又熱','10月到隔年4月，少雨、日照足、風強','只有颱風來的時候'],a:1,e:'臺南 10 月到隔年 4 月降雨很少，海水容易被陽光和強風晒乾。'},
 {q:'仁愛鄉能種蘋果，埔里鎮適合種百香果，最主要的原因是？',o:['仁愛鄉雨比較多','仁愛鄉地勢高、氣溫低','埔里鎮靠海'],a:1,e:'仁愛鄉海拔約 1800–2400 公尺，平均氣溫 13°C；埔里約 550 公尺，平均 22.7°C。'},
 {q:'颱風對我們的生活只有壞處嗎？',o:['是，只有災害','不是，颱風也會為水庫帶來豐沛的蓄水','颱風和水庫沒有關係'],a:1,e:'凱米颱風過後，南化水庫蓄水達 100%、日月潭 99.3%。'},
 {q:'凱米颱風過後，曾文水庫的蓄水率大約有什麼變化？',o:['從一半左右漲到接近全滿','從全滿降到一半','幾乎沒有改變'],a:0,e:'2024 年 7 月 22 日曾文水庫大約 50%，8 月 1 日已經超過 100%。颱風和之後的西南氣流帶來大量雨水。'},
 {q:'桃園台地上有很多埤塘，最早是為了什麼？',o:['養魚觀光','儲存雨水灌溉農田','防止颱風'],a:1,e:'台地地勢較高、取水不易，居民挖埤塘儲存雨水灌溉。'},
 {q:'寒害是指氣溫降到幾度以下，持續低溫造成的損失？',o:['20°C','15°C','10°C'],a:2,e:'氣溫降到 10°C 以下，養殖的虱目魚就容易凍死。'}
];
const qb=$('#quizBox');const qState={};
function renderQuiz(){
  qb.innerHTML=QZ.map((z,i)=>`<div class="panel pad qcard" data-q="${i}"><div class="qn">第 ${i+1} 題</div><h3>${z.q}</h3><div class="quiz-opts" style="flex-direction:column;align-items:stretch">${z.o.map((o,j)=>`<button class="qopt" style="text-align:left" data-j="${j}">${o}</button>`).join('')}</div><div class="qfb"></div></div>`).join('');
  updScore();
}
function updScore(){const n=Object.keys(qState).length,c=Object.values(qState).filter(Boolean).length;$('#qScore').textContent=n?`答對 ${c} / ${QZ.length}`:'';}
qb.addEventListener('click',e=>{const b=e.target.closest('.qopt');if(!b)return;const card=b.closest('.qcard');const i=+card.dataset.q;if(i in qState)return;
  const j=+b.dataset.j,ok=j===QZ[i].a;qState[i]=ok;
  card.querySelectorAll('.qopt').forEach((x,k)=>{if(k===QZ[i].a)x.classList.add('right');else if(k===j)x.classList.add('wrong');x.disabled=true;});
  card.querySelector('.qfb').innerHTML=(ok?'<b style="color:var(--leaf)">答對了！</b> ':'<b style="color:var(--typhoon)">再想想。</b> ')+QZ[i].e;updScore();});
$('#qReset').onclick=()=>{for(const k in qState)delete qState[k];renderQuiz();};
renderQuiz();
