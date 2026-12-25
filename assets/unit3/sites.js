/* 遺址地圖、玉器之路、原住民族、與自然共處、傳說、小測驗
   第三單元主頁（unit3.html）的程式。原本整段寫在 unit3.html 裡，2026-12-26 拆開。
   各檔依 unit3.html 裡的順序執行，共用最上層的變數，所以順序不能換；改了檔案要把 unit3.html 的 ?v= 加一。 */
/* =========================================================
   3. archaeological sites
   ========================================================= */
const SITES=[
 {n:'八仙洞考古遺址',lon:121.488,lat:23.398,side:'l',era:'old',where:'臺東縣長濱鄉',
  env:'海邊山壁上大大小小的天然岩洞。當時洞穴應該就在海邊，後來因為板塊推擠，現在的洞穴位置比較高。',why:'岩洞可以遮風避雨，旁邊就是海和河，取水、捕魚都方便。',
  find:'打製石器、用火的痕跡。',q:'一百多年前就有人在洞裡蓋廟，後來為了保存遺址拆了廟。遺址保存和現代人使用空間衝突時，你會怎麼選擇？'},
 {n:'卑南考古遺址',lon:121.118,lat:22.791,side:'r',era:'neo',where:'臺東縣臺東市',
  env:'在山腳下的平地，旁邊有卑南溪流過。',why:'平地方便走動、採集果實和打獵，也可以種植農作物；靠近河流，取水和捕撈魚、貝類都很方便。',
  find:'石板棺、石頭堆成的建築遺跡、石刀、陶罐、人獸形玉耳飾。1980 年蓋新的鐵路和車站時發現。',q:'現在這裡有卑南遺址公園和國立臺灣史前文化博物館。開發和保存遺址可以兼顧嗎？'},
 {n:'十三行考古遺址',lon:121.398,lat:25.153,side:'l',era:'iron',where:'新北市八里區',
  env:'在觀音山和淡水河交界的平原上，靠近淡水河出海口。',why:'靠河又靠海，可以捕魚、種田，也方便和外地人坐船交易。',
  find:'鐵器、煉鐵的鐵渣、人面陶罐、人形和豬形陶偶、玻璃與瑪瑙飾品、豐田玉做的耳飾。',q:'住在河海交界處，對交易有什麼好處？'},
 {n:'豐田玉礦',lon:121.496,lat:23.846,side:'r',era:'neo',where:'花蓮縣壽豐鄉',color:'#009E73',
  env:'出產臺灣玉（閃玉）的地方。',why:'這裡的玉被做成飾品，在臺灣各地和東南亞的遺址都找得到。',
  find:'臺灣許多遺址的玉器，原料都來自這一帶。',q:'玉從花蓮傳到東南亞，史前人類是怎麼運過去的？'},
 {n:'南科遺址',lon:120.285,lat:23.105,side:'r',era:'neo',where:'臺南市善化區、新市區一帶',
  env:'臺南的平原上，蓋南部科學園區時發現許多遺址。',why:'平原適合種田、居住，附近有河流。',
  find:'出土大量陶器、石器和墓葬，從新石器時代一直到金屬器時代都有。現在可以到國立臺灣史前文化博物館南科考古館參觀。',q:'找一找，你住的地方附近有沒有考古遺址？'}];
const EC=k=>k==='hist'?'#6B6B6B':ERAS.find(x=>x.k===k).c;
const ENAME={old:'舊石器時代',neo:'新石器時代',iron:'金屬器時代',hist:'歷史時期'};
const smap=reliefMap('#siteSvg',{crop:[119.3,122.1,21.85,25.4],maxZoom:12});zoomButtons($('#siteBox'),smap);
[['太平洋',121.75,22.9],['臺灣海峽',119.55,24.3]].forEach(([t,lo,la])=>{const p=smap.pin(lo,la);p.append('text').attr('class','mlabel sea').attr('text-anchor','start').text(t);});
/* the 58 designated archaeological sites (small dots), drawn under the featured ones */
const onMap=ARCH.filter(s=>s.lon>119.3&&s.lon<122.1&&s.lat>21.85&&s.lat<25.4);
const aMk=onMap.map((s,i)=>{const m=smap.pin(s.lon,s.lat).attr('class','zs mk amk').attr('tabindex',0).attr('role','button').attr('aria-label',s.n);
  m.append('circle').attr('class','ring').attr('r',10);m.append('circle').attr('class','dot').attr('r',5.5).attr('fill',EC(s.m)).attr('stroke','#fff').attr('stroke-width',1.5);
  if(s.m==='hist')m.select('.dot').attr('stroke-dasharray','2 2');
  m.on('click',e=>{e.stopPropagation();showArch(i);}).on('keydown',e=>{if(e.key==='Enter'){showArch(i);}});m.append('title').text(s.n);return m;});
const sMk=SITES.map((s,i)=>marker(smap,s.lon,s.lat,{label:s.n,color:s.color||EC(s.era),side:s.side,r:10,onClick:()=>showSite(i)}));
/* site-choosing challenge: read the terrain grid */
const TG={};
(function(){const im=new Image();im.onload=()=>{const w=TWG.w,h=TWG.h,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  const d=x.getImageData(0,0,w,h).data,c=new Uint8Array(w*h);for(let i=0;i<w*h;i++)c[i]=d[i*4];
  const dist=new Int16Array(w*h).fill(-1),q=new Int32Array(w*h);let qh=0,qt=0;for(let i=0;i<w*h;i++)if(!c[i]){dist[i]=0;q[qt++]=i;}
  while(qh<qt){const i=q[qh++],xx=i%w;for(const j of [xx>0?i-1:-1,xx<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=w*h||dist[j]>=0)continue;dist[j]=dist[i]+1;q[qt++]=j;}}
  Object.assign(TG,{w,h,c,dist});};
  // 這張圖只用來算「離水多遠」，等整頁畫好再讀，不和第一個畫面搶網路
  if(document.readyState==='complete')im.src=TWG.src;else addEventListener('load',()=>{im.src=TWG.src;});})();
const elv=c=>c===0?-1:c<=201?(c-1)/2:100+(c-201)*75;
let revealed=false,youMk=null,tries=0,best=0,sera='old';
function reveal(){revealed=true;sMk.forEach(m=>m.style('display',null));aMk.forEach(m=>m.style('display',null));$('#siteReveal').hidden=true;}
sMk.forEach(m=>m.style('display','none'));aMk.forEach(m=>m.style('display','none'));
$('#siteReveal').onclick=()=>{reveal();showSite(0);};
$('#siteEra').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;sera=b.dataset.e;$$('#siteEra [data-e]').forEach(x=>x.setAttribute('aria-selected',x===b));intro();});
const ERA_NOTE={old:'舊石器時代（約 5 萬年前到 7000 年前）大部分是冰河時期，海平面比現在低很多，臺灣海峽有些地方還是陸地。那時的人住在山洞、海邊岩洞或河邊的台地上，靠採集、打獵、捕魚過生活。',
 neo:'新石器時代（約 7000 年前到 2000 年前）冰河融化，海平面上升，大約 6000 年前海水還比現在高，西部很多現在的平原那時候還在海裡。人們開始種田、定居下來。',
 iron:'金屬器時代（約 2000 年前到 400 年前）海岸線已經很接近現在，可是西部沿海還有很多地方是內海和沙洲，像臺南的台江內海。人們會煉鐵，也和外地交易。'};
function intro(){$('#siteCard').innerHTML=`<h3>你是${ENAME[sera]}的人</h3><p>${ERA_NOTE[sera]}</p><p>想一想，要住在哪裡才能找得到水和食物、又能遮風避雨？在地圖上點一個地方試試看！</p>`;}
smap.svg.on('click.pick',e=>{if(e.defaultPrevented||!TG.c)return;if(e.target.closest&&e.target.closest('.mk'))return;
  const [px,py]=d3.pointer(e,smap.g.node()),kx=Math.cos(23.6*Math.PI/180),gx=Math.floor(px/kx),gy=Math.floor(py);if(gx<0||gy<0||gx>=TG.w||gy>=TG.h)return;
  const i=gy*TG.w+gx,lon=RELIEF.tw.lon0+(gx+.5)*(RELIEF.tw.lon1-RELIEF.tw.lon0)/RELIEF.tw.w,lat=RELIEF.tw.lat1-(gy+.5)*(RELIEF.tw.lat1-RELIEF.tw.lat0)/RELIEF.tw.h;
  if(youMk)youMk.remove();youMk=marker(smap,lon,lat,{label:'你選的地方',color:'#10313b',side:'t',r:9}).style('pointer-events','none');
  const c=TG.c[i];tries++;
  if(!c){$('#siteCard').innerHTML=sera==='old'?'<h3>這裡現在是海</h3><p>冰河時期海平面比現在低，有些現在的海底那時候是陸地，澎湖附近的海底就撈到過古代人類和動物的化石。不過我們看不到海底的地形，請點陸地試試看。</p>':'<h3>這裡是海！</h3><p>史前人類要住在陸地上喔。再點一次陸地試試看。</p>';return;}
  const e0=Math.max(0,elv(c)),nb=[i-1,i+1,i-TG.w,i+TG.w].filter(j=>j>=0&&j<TG.c.length&&TG.c[j]).map(j=>Math.abs(elv(TG.c[j])-e0)),slope=nb.length?Math.max(...nb)/370:0;
  const dk=TG.dist[i]*0.37,west=lon<120.75&&lat>22.3&&lat<25.1&&lon>119.9;let score=0;const good=[],bad=[];let notLand=null;
  // was this ground there yet?  (west-coast lowlands were built by river mud after the sea came back up)
  if(west&&dk<40){
    if(sera==='old'&&e0<20)notLand='你點的地方，現在的地面是最近幾千年才被河流的泥沙堆出來的。舊石器時代的人走過的地面，現在被埋在很深的泥沙下面，或已經沉到海裡了。舊石器時代的遺址多在山洞和台地上，例如臺東八仙洞、屏東鵝鑾鼻。';
    else if(sera==='neo'&&e0<8)notLand='大約 6000 年前海水比現在高，你點的地方那時候多半還在海裡，或是後來才慢慢堆出來的陸地。新石器時代的人住在當時的海邊，像臺南的南科遺址，就是在那時的海岸附近。';
    else if(sera==='iron'&&e0<4)notLand='直到 400 年前，西部沿海這一帶有很多地方還是內海、沙洲和潟湖。例如我們學校海佃國小所在的安南區，那時候還是台江內海，1823 年以後才浮出成為陸地。';}
  if(notLand){score=0;$('#siteCard').innerHTML=`<div class="stars" aria-label="0 顆星">☆☆☆</div><h3>那時候這裡還不是陸地！</h3><div class="meta">現在海拔約 ${Math.round(e0)} 公尺・離現在的海岸約 ${dk<1?'不到 1':Math.round(dk)} 公里</div><p>${notLand}</p><div class="qbox"><b>想一想</b>海岸線會一直改變。往山的方向一點，找比較高的台地或山腳試試看。</div>`;$('#siteScore').textContent=`你試了 ${tries} 次，最高 ${'★'.repeat(best)||'還沒有星星'}`;if(tries>=2&&!revealed)reveal();return;}
  if(dk<=4){score++;good.push('離海很近，可以捕魚、撿貝殼，取水也方便。');}else if(dk<=15)good.push('離海不算太遠，走一段路就能到海邊。');else bad.push('離海很遠，要靠河流和山裡的動物、果實過生活。');
  if(sera==='old'){if(e0>=20&&e0<400&&slope<0.2){score++;good.push('在台地或山腳，地勢比較高，可以打獵、採集，也比較不怕淹水。');}else if(e0<20)good.push('地勢很低，靠近水邊。');}
  else if(e0<150&&slope<0.06){score++;good.push(sera==='neo'?'地勢低又平坦，好蓋房子，也可以種田。':'地勢平坦，可以種田，也方便和別人交易。');}
  else if(e0<800&&slope<0.2){good.push('在丘陵或山腳，可以打獵、採集果實，但種田比較辛苦。');score+=0.5;}
  if(e0>=1500){score-=1;bad.push(`這裡海拔約 ${Math.round(e0)} 公尺，又冷又陡，很難找到食物。`);}else if(slope>=0.25){bad.push('山坡太陡，不好蓋房子，也不好種田。');score-=0.5;}
  score=clamp(Math.round(score+1),1,3);best=Math.max(best,score);
  const pool=ARCH.filter(s=>s.e.includes(sera)),near=pool.map(s=>({s,d:Math.hypot((s.lon-lon)*102,(s.lat-lat)*111)})).sort((a,b)=>a.d-b.d)[0];
  $('#siteCard').innerHTML=`<div class="stars" aria-label="${score} 顆星">${'★'.repeat(score)}${'☆'.repeat(3-score)}</div><h3>${['','不太適合','還不錯','很適合住！'][score]}</h3><div class="meta">海拔約 ${Math.round(e0)} 公尺・離海約 ${dk<1?'不到 1':Math.round(dk)} 公里</div>
    ${good.length?`<span class="k">好的地方</span><ul class="pros">${good.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}${bad.length?`<span class="k">要擔心的地方</span><ul class="cons">${bad.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}
    <div class="qbox"><b>再想一想</b>附近有沒有河流？河流可以提供水和魚，也是史前人類選地方的重要條件。</div>
    ${near?`<p style="margin-top:10px">離你選的地方最近、有${ENAME[sera]}遺留的指定考古遺址是<b>${near.s.n}</b>，大約 ${Math.round(near.d)} 公里。<button class="linkbtn" id="seeSite">看看這個遺址 →</button></p>`:''}`;
  $('#siteScore').textContent=`你試了 ${tries} 次，最高 ${'★'.repeat(best)}`;
  if(near)$('#seeSite').onclick=()=>{reveal();const k=onMap.indexOf(near.s);if(k>=0)showArch(k);smap.flyTo(near.s.lon,near.s.lat,3);};
  if(tries>=2&&!revealed)reveal();});
function showSite(i){const s=SITES[i],e=ERAS.find(x=>x.k===s.era);sMk.forEach((m,k)=>m.classed('sel',k===i));aMk.forEach(m=>m.classed('sel',false));
  $('#siteCard').innerHTML=`<span class="pill" style="background:${s.color||e.c}">${s.color?'玉的產地':e.n}</span><h3 style="margin-top:8px">${s.n}</h3><div class="meta">${s.where}</div>
   <span class="k">自然環境</span><p style="margin-top:2px">${s.env}</p><span class="k">為什麼住在這裡？</span><p style="margin-top:2px">${s.why}</p><span class="k">挖到了什麼</span><p style="margin-top:2px">${s.find}</p><div class="qbox"><b>想一想</b>${s.q}</div>`;}
function showArch(i){const s=onMap[i];aMk.forEach((m,k)=>m.classed('sel',k===i));sMk.forEach(m=>m.classed('sel',false));
  $('#siteCard').innerHTML=`<span class="pill" style="background:${EC(s.m)}">${s.lv}考古遺址</span><h3 style="margin-top:8px">${s.n}</h3><div class="meta">${s.w}</div>
   <span class="k">留下了哪些時代的東西</span><div class="era-chips">${s.e.map(k=>`<span style="--c:${EC(k)}">${ENAME[k]}</span>`).join('')}</div>
   ${s.c.length?`<span class="k">考古學家找到的文化</span><p style="margin-top:2px">${s.c.join('、')}</p>`:''}
   ${s.u?`<p style="margin-top:10px"><a href="${s.u}" target="_blank" rel="noopener">到國家文化資產網看詳細資料 ↗</a></p>`:''}`;}
intro();
$('#siteSvg').insertAdjacentHTML('afterend','<div class="legend-in" aria-hidden="true">'+ERAS.map(e=>`<span><i style="background:${e.c}"></i>${e.n}</span>`).join('')+'<span><i style="background:#6B6B6B;outline:1px dashed #fff;outline-offset:-3px"></i>歷史時期</span><span class="lg-small">大圓點有說明卡，小圓點是其他指定遺址</span></div>');

/* =========================================================
   4. jade road
   ========================================================= */
const jproj=d3.geoMercator().fitExtent([[10,10],[630,550]],{type:'MultiPoint',coordinates:[[96,-6],[128,27]]});
const jm=flatMap('#jadeSvg',LANDS.ea,jproj);zoomButtons($('#jadeBox'),jm);
const HULL=[[121.9,24.6],[123,19],[122,12],[119,6],[117,3.5],[113,0.8],[104,0.5],[99.2,6.5],[99.6,12],[106.5,17.2],[109,21],[114,22.6],[119.5,24.6]];
jm.g.insert('path','.zs').attr('class','jade-hull').attr('d',jm.path({type:'Polygon',coordinates:[[...HULL,HULL[0]].reverse()]}));
[['中國',113,25],['臺灣',121,23.6,1],['菲律賓',122.5,12.5],['越南',106.5,14],['泰國',100.8,15.5],['馬來西亞',102,4],['汶萊',114.7,4.7],['印尼',113.5,-2.5]].forEach(([t,lo,la,b])=>{const p=jm.pin(lo,la);p.append('text').attr('class','mlabel'+(b?'':' soft')).attr('text-anchor','middle').text(t);});
const JD=[[121.1,16.6],[118.6,9.6],[108.3,15.6],[107,11.3],[99.4,9.2],[113.6,3.2]];
const src=jproj([121.496,23.846]);
const jg=jm.g.append('g');
marker(jm,121.496,23.846,{label:'豐田',color:'#3f9d5d',side:'r',r:8});
$('#jadeGo').onclick=()=>{jg.selectAll('*').remove();
  JD.forEach((d,i)=>{const t=jproj(d),mx=(src[0]+t[0])/2+(t[1]-src[1])*0.18,my=(src[1]+t[1])/2-(t[0]-src[0])*0.18;
    const p=jg.append('path').attr('class','jade-arc').attr('d',`M${src[0]},${src[1]} Q${mx},${my} ${t[0]},${t[1]}`);const L=p.node().getTotalLength();
    p.attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L).transition().delay(i*250).duration(1200).attr('stroke-dashoffset',0);
    jg.append('circle').attr('cx',t[0]).attr('cy',t[1]).attr('r',0).attr('class','jade-dot').transition().delay(i*250+1100).duration(300).attr('r',6);});};
setTimeout(()=>$('#jadeGo').click(),400);

/* =========================================================
   5. indigenous peoples
   ========================================================= */
const TR=[
 ['阿美族',121.36,23.35,'r',0,'人口最多的原住民族，多住在花東縱谷和東部海岸。部分部落用「巴拉告」捕魚，夏天的豐年祭是重要祭典。'],
 ['泰雅族',121.33,24.62,'r',0,'分布範圍很廣，住在北部和中部的山區。傳統上有紋面的文化，也很會織布。'],
 ['排灣族',120.72,22.47,'l',0,'住在屏東和臺東南部的山區。百步蛇、陶壺和琉璃珠是重要的文化象徵。'],
 ['布農族',121.02,23.45,'r',0,'住在中央山脈的高山上。「八部合音」很有名，是族人一起唱出和聲的祈禱歌。'],
 ['卑南族',121.08,22.77,'r',0,'住在臺東平原一帶，過去有訓練青少年的「會所」制度。'],
 ['魯凱族',120.75,22.78,'l',0,'住在屏東霧臺、高雄茂林和臺東一帶，常用石板蓋房子，流傳著鬼湖傳說。'],
 ['鄒族',120.73,23.47,'l',0,'住在嘉義阿里山一帶，戰祭是重要的祭典。'],
 ['賽夏族',121.0,24.62,'l',0,'住在新竹和苗栗的山區，每兩年舉行一次矮靈祭。'],
 ['雅美族（達悟族）',121.55,22.04,'l',0,'住在蘭嶼，會造拼板舟，依照飛魚來的季節安排一年的生活。'],
 ['邵族',120.92,23.86,'l',2001,'住在日月潭附近，人數很少，2001 年正名。'],
 ['噶瑪蘭族',121.53,23.72,'r',2002,'原本住在宜蘭的蘭陽平原，後來有些族人遷到花蓮、臺東海岸，2002 年正名。會用香蕉絲織布。'],
 ['太魯閣族',121.47,24.18,'r',2004,'住在花蓮的山區，太魯閣國家公園的名稱就是來自這個族名，2004 年正名。'],
 ['撒奇萊雅族',121.6,23.98,'r',2007,'住在花蓮市附近，火神祭是重要的祭典，2007 年正名。'],
 ['賽德克族',121.12,24.04,'l',2008,'住在南投仁愛一帶。傳統規定族人只能在自己的獵區打獵，春、夏季也不打獵，2008 年正名。'],
 ['卡那卡那富族',120.68,23.27,'l',2014,'住在高雄那瑪夏一帶，米貢祭是重要的祭典，2014 年正名。'],
 ['拉阿魯哇族',120.79,23.15,'l',2014,'住在高雄桃源一帶，聖貝祭是重要的祭典，2014 年正名。']];
const TC=['#e0663a','#2a86b8','#9a4fb0','#4f8a4a','#c9a21a','#b5446e','#2a9d8f','#7a6a3a','#3a6fd6','#d8901a','#5a7f9c','#b0533a','#d24a7a','#3f7d5d','#8a5cc0','#c46a2a'];
const tmap=reliefMap('#tribeSvg',{crop:[119.95,122.05,21.88,25.33]});zoomButtons($('#tribeBox'),tmap);
const plainImg=tmap.g.insert('image','.zs').attr('href',PLAIN_SRC).attr('x',0).attr('y',0).attr('width',RELIEF.tw.w*Math.cos(23.6*Math.PI/180)).attr('height',RELIEF.tw.h).attr('preserveAspectRatio','none').style('display','none');
const plainLab=tmap.pin(120.35,23.75);plainLab.append('text').attr('class','mlabel').attr('fill','#5a3a9c').attr('text-anchor','middle').text('平埔族群').style('display','none');
const tMk=TR.map((t,i)=>marker(tmap,t[1],t[2],{label:t[0],color:TC[i],side:t[3],r:8,onClick:()=>showTribe(i)}));
let tf='all';
function showTribe(i){const t=TR[i];tMk.forEach((m,k)=>m.classed('sel',k===i));
  $('#tribeCard').innerHTML=`<span class="pill" style="background:${TC[i]}">${t[4]?t[4]+' 年正名':'最早認定的九族之一'}</span><h3 style="margin-top:8px">${t[0]}</h3><p>${t[5]}</p>
   <div class="qbox"><b>想一想</b>圖上的部落分布在哪些山區、平原、海岸或島嶼？</div>
   <p class="note" style="margin-top:10px">民國八十六年（1997 年）起正式使用「原住民族」這個稱呼，政府也把 8 月 1 日訂為「原住民族日」。</p>`;}
$('#tribeF').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;tf=b.dataset.f;$$('#tribeF [data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  tMk.forEach((m,k)=>{const y=TR[k][4];m.style('display',tf==='plain'?'none':tf==='old'&&y?'none':tf==='new'&&!y?'none':null);});
  plainImg.style('display',tf==='plain'?null:'none');plainLab.select('text').style('display',tf==='plain'?null:'none');
  if(tf==='plain')$('#tribeCard').innerHTML=`<span class="pill" style="background:#6b4f91">平埔族群</span><h3 style="margin-top:8px">西部平原、丘陵和蘭陽平原的部落</h3><p>許多平埔族群的部落原本分布在西部平原、丘陵或蘭陽平原。各地部落發展出自己的語言和祭儀，也以耕作、捕鹿等方式生活。</p><p class="note">紫色標出這些區域的大約範圍。</p><p><a class="bigbtn" href="#migration">看各族怎麼遷徙</a></p>`;
  else showTribe(tf==='new'?9:0);});
showTribe(0);

/* =========================================================
   6. living with nature: simulation
   ========================================================= */
const SIMS={
 deer:{unit:'隻鹿',start:60,rules:[['season','春、夏季動物繁殖時不打獵','讓母鹿安心生下小鹿'],['area','只能在自己的獵區打獵','獵物逃出獵區也不追，大家不會擠在同一個地方抓']]},
 fish:{unit:'條魚',start:60,rules:[['grow','等魚蝦長大以後才捕捉','小魚放回去，讓牠們繼續長大'],['home','用巴拉告幫魚蝦蓋一個家','竹子和樹枝讓小魚有地方躲藏、長大']]}};
let sim='deer';const simOn={season:true,area:true,grow:true,home:true};
function run(rules,h){const S=SIMS[sim];let N=S.start,pts=[[0,N]],dead=null;
  for(let y=1;y<=30;y++){let r=0.42,K=100,hh=h;
    if(sim==='deer'){if(!rules.area)hh*=1.45;if(rules.season){N=N+r*N*(1-N/K)-hh;}else{N=Math.max(0,N-hh);N=N+r*0.6*N*(1-N/K);}}
    else{if(rules.home){K=125;r=0.5;}else{K=85;}if(rules.grow){N=N+r*N*(1-N/K)-Math.min(hh,N*0.45);}else{N=Math.max(0,N-hh);N=N+r*0.6*N*(1-N/K);}}
    if(N<1){N=0;if(dead==null)dead=y;}pts.push([y,N]);}
  return {pts,dead,end:N};}
function drawSim(){const S=SIMS[sim],h=+$('#simH').value;$('#simHv').textContent=`${h} ${S.unit.slice(1)}`;
  $('#simRules').innerHTML=S.rules.map(([k,t,s])=>`<label><input type="checkbox" data-r="${k}" ${simOn[k]?'checked':''}><span>${t}<small>${s}</small></span></label>`).join('');
  const rules={};S.rules.forEach(([k])=>rules[k]=simOn[k]);const none={};S.rules.forEach(([k])=>none[k]=false);
  const a=run(rules,h),b=run(none,h);const ymax=Math.max(130,d3.max(a.pts,p=>p[1]),d3.max(b.pts,p=>p[1]));
  lineChart('#simSvg',[{pts:b.pts,color:'#9aa9ae',dash:'6 5'},{pts:a.pts,color:'var(--div)'}],{x:[0,30],y:[0,ymax],xf:d=>d+' 年',ylab:S.unit.slice(1)+'的數量'});
  $('#simSay').innerHTML=a.dead!=null?`照這樣抓，第 <b>${a.dead}</b> 年${S.unit.slice(1)}就被抓光了，以後再也抓不到！`:`30 年後還有大約 <b>${Math.round(a.end)}</b> ${S.unit}，每年都還抓得到。`+(b.dead!=null?`<br><span class="note">如果都不遵守規矩，第 ${b.dead} 年就會抓光。</span>`:'');
  $('#baragao').hidden=sim!=='fish';}
$('#simH').addEventListener('input',drawSim);
$('#simRules').addEventListener('change',e=>{const c=e.target.closest('[data-r]');if(!c)return;simOn[c.dataset.r]=c.checked;drawSim();});
$('#simTabs').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;sim=b.dataset.s;$$('#simTabs [data-s]').forEach(x=>x.setAttribute('aria-selected',x===b));drawSim();});
drawSim();
// barago diagram
(function(){const s=d3.select('#baraSvg');s.append('rect').attr('width',400).attr('height',230).attr('fill','#bfe1ec').attr('rx',12);
  s.append('path').attr('d','M0 40 Q100 30 200 40 T400 40 V0 H0z').attr('fill','#e8f4f8');
  const L=[['上層：樹葉覆蓋','給魚蝦遮陽、躲藏',70,'#4f8a4a'],['中層：樹枝','小魚、小蝦在這裡活動',125,'#8b5a2b'],['底層：竹筒','鰻魚、泥鰍在這裡活動',180,'#c9a21a']];
  const info=s.append('text').attr('x',200).attr('y',222).attr('text-anchor','middle').attr('class','bara-info').text('點一層看看');
  L.forEach(([t,d,y,c])=>{const g=s.append('g').attr('class','bara-l').attr('tabindex',0).attr('role','button').attr('aria-label',t);
    g.append('rect').attr('x',60).attr('y',y-22).attr('width',280).attr('height',40).attr('rx',8).attr('fill',c).attr('opacity',.85);
    g.append('text').attr('x',200).attr('y',y+4).attr('text-anchor','middle').attr('class','bara-t').text(t);
    const act=()=>{s.selectAll('.bara-l rect').attr('stroke',null);g.select('rect').attr('stroke','#10313b').attr('stroke-width',3);info.text(d);};g.on('click',act).on('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act();}});});})();

/* =========================================================
   7. legend story
   ========================================================= */
const ST=['很久以前，魯凱族部落領導人的女兒<b>巴冷</b>，遇見了自稱是鬼湖主人的<b>阿達里歐</b>，兩個人互相喜歡。',
 '在巴冷眼裡，阿達里歐是一位英俊的男子；可是族人看到的阿達里歐，卻是一條<b>百步蛇</b>。',
 '後來，阿達里歐帶著聘禮來迎娶巴冷。迎親那天，巴冷看見熱鬧的迎親隊伍，族人看到的卻是百步蛇和一群動物。',
 '從此，魯凱族相信<b>鬼湖是百步蛇神賜給他們的聖地</b>。族人不能在湖邊捕殺獵物、大聲喧譁，否則會受到上天的懲罰。',
 '因為族人一直遵守這個規矩，鬼湖一帶到今天仍然保有<b>乾淨的水源和珍貴的山林</b>。這個傳說也讓我們看到原住民族尊重萬物、和自然共存的精神。'];
let si=0;$('#stDots').innerHTML=ST.map(()=>'<i></i>').join('');
function story(){$('#storyText').innerHTML=`<div class="st-n">第 ${si+1} 段</div><p class="st-p">${ST[si]}</p>`;$$('#stDots i').forEach((d,k)=>d.classList.toggle('on',k===si));$('#stPrev').disabled=si===0;$('#stNext').disabled=si===ST.length-1;}
$('#stPrev').onclick=()=>{if(si>0){si--;story();}};$('#stNext').onclick=()=>{if(si<ST.length-1){si++;story();}};story();

/* =========================================================
   8. quiz
   ========================================================= */
const QZ=[
 {q:'八仙洞的舊石器時代人類住在哪裡？',o:['山上的木屋','海邊的天然岩洞','平原上的聚落'],a:1,e:'八仙洞在濱海的天然岩洞裡，取水方便、能遮風避雨。'},
 {q:'新石器時代的人和舊石器時代比起來，多會了什麼？',o:['煉鐵、做鐵器','種田、養動物、做陶器','用火烤東西'],a:1,e:'新石器時代開始農耕、畜養動物，也會磨製石器和做陶器，人們開始定居。'},
 {q:'十三行遺址挖到鐵渣，代表什麼？',o:['十三行人會自己煉鐵','鐵是從天上掉下來的','十三行人只用石器'],a:0,e:'煉鐵留下的殘渣，證明十三行人有煉鐵、做鐵器的技術。'},
 {q:'東南亞的遺址裡發現花蓮豐田的玉，說明了什麼？',o:['史前時代就有島內外的交流','東南亞也產豐田玉','玉是近代才傳過去的'],a:0,e:'從新石器時代開始，臺灣的史前人類就已經和島外的人互動交流。'},
 {q:'考古挖掘時，越下面的土層通常怎麼樣？',o:['年代越晚','年代越早','都一樣'],a:1,e:'東西被沙土一層一層蓋住，越下面的土層越早被埋下，年代越古老。'},
 {q:'為什麼住在山地和東部的原住民族，保存比較多傳統文化？',o:['他們不喜歡和別人來往','交通阻隔，比較晚接觸島外來的人','政府規定不能改變'],a:1,e:'住在西部平原的平埔族群較早接觸漢人，語言和文化很早就受影響；山地和東部因交通阻隔，保存較多傳統。'},
 {q:'政府訂定的「原住民族日」是哪一天？',o:['1 月 1 日','8 月 1 日','10 月 10 日'],a:1,e:'政府把 8 月 1 日訂為原住民族日，目的在保障原住民族的權利與文化。'},
 {q:'巴拉告和賽德克族的狩獵規範，共同的目的是什麼？',o:['一次抓越多越好','讓魚和動物生生不息，資源永續','比賽誰抓得多'],a:1,e:'適度捕捉、讓動物有時間繁殖長大，自然資源才能一直使用下去。'}];
const qr=quiz($('#quizBox'),$('#qScore'),QZ);$('#qReset').onclick=qr;
railSpy();
document.body.dataset.ready='1';
