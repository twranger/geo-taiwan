/* 馬太鞍（unit3.html #mataian）的地圖 */
(function(){
  const box=document.getElementById('mtMap');if(!box)return;
  const D={"heavy":[[23.6809,121.42802],[23.68084,121.42807],[23.68091,121.42809],[23.68081,121.42964],[23.68075,121.42999],[23.68052,121.43078],[23.68061,121.43091],[23.6805,121.43104],[23.68002,121.43238],[23.68014,121.43314],[23.6801,121.43404],[23.68,121.43455],[23.67958,121.43594],[23.67862,121.43867],[23.67702,121.44261],[23.67671,121.44262],[23.67666,121.44339],[23.67452,121.44861],[23.67402,121.45],[23.67347,121.45187],[23.67301,121.45377],[23.67263,121.45575],[23.67249,121.45684],[23.67131,121.45774],[23.67108,121.45743],[23.67065,121.45635],[23.66984,121.45381],[23.6693,121.45175],[23.6678,121.44483],[23.66756,121.44368],[23.66754,121.44326],[23.6676,121.44281],[23.66743,121.44266],[23.66761,121.44202],[23.66772,121.44136],[23.66752,121.44021],[23.66732,121.43969],[23.66714,121.43937],[23.66591,121.4379],[23.66344,121.43448],[23.66435,121.43255],[23.66504,121.43274],[23.66599,121.43319],[23.66693,121.43354],[23.66838,121.43397],[23.67013,121.43457],[23.67149,121.43488],[23.67216,121.43485],[23.67191,121.43532],[23.67211,121.43542],[23.67203,121.43566],[23.6717,121.43549],[23.67145,121.43599],[23.67114,121.4361],[23.67164,121.4364],[23.67208,121.43637],[23.67242,121.43572],[23.67256,121.43516],[23.67268,121.43473],[23.6733,121.43485],[23.67312,121.43541],[23.67349,121.43561],[23.67381,121.43534],[23.67397,121.43543],[23.67408,121.43512],[23.67447,121.43526],[23.67426,121.43562],[23.67447,121.43583],[23.67465,121.43533],[23.6753,121.43554],[23.67546,121.43517],[23.67483,121.4349],[23.67517,121.43458],[23.67552,121.43476],[23.67565,121.43446],[23.67553,121.43439],[23.67572,121.43397],[23.67598,121.4343],[23.67629,121.43434],[23.67637,121.43442],[23.67646,121.43426],[23.67691,121.43426],[23.677,121.43408],[23.67687,121.43396],[23.6775,121.43256],[23.6778,121.43165],[23.67841,121.43092],[23.67854,121.43055],[23.67853,121.43034],[23.67725,121.42783],[23.67685,121.42738],[23.67661,121.42669],[23.67628,121.42617],[23.67575,121.42564],[23.6753,121.42533],[23.6748,121.42523],[23.67424,121.4251],[23.67437,121.42443],[23.67505,121.42483],[23.67546,121.42496],[23.67613,121.42518],[23.67688,121.42519],[23.67787,121.4248],[23.67803,121.42478],[23.67842,121.42522],[23.67859,121.42539],[23.67916,121.42491],[23.67964,121.42516],[23.67953,121.42547],[23.68011,121.42576],[23.68066,121.42585],[23.68112,121.42585]],"old":[[23.67215,121.42734],[23.67337,121.4281],[23.6777,121.42887],[23.67792,121.42991],[23.67898,121.43165],[23.67956,121.43395],[23.67956,121.43593],[23.67866,121.43697],[23.6769,121.43708],[23.67529,121.43767],[23.67337,121.43732],[23.67081,121.43576],[23.67001,121.43489],[23.66824,121.43419],[23.66776,121.43315],[23.66808,121.43141],[23.67081,121.43071],[23.67161,121.42915],[23.67193,121.42741]],"mud":[[23.6825,121.4232],[23.6811,121.4258],[23.6809,121.428],[23.6808,121.4296],[23.6801,121.4324],[23.6801,121.434],[23.6796,121.4359],[23.6786,121.4387],[23.677,121.4426],[23.6745,121.4486],[23.6735,121.4519],[23.6726,121.4568],[23.6713,121.4577],[23.6693,121.4517],[23.6678,121.4448],[23.6666,121.4405],[23.6659,121.4379],[23.6634,121.4345],[23.6628,121.431],[23.663,121.428],[23.6635,121.425],[23.6645,121.4232],[23.666,121.422],[23.67,121.4213],[23.674,121.4216],[23.678,121.4228]],"island":[[23.6781,121.4282],[23.6782,121.433],[23.6775,121.435],[23.676,121.4358],[23.673,121.4355],[23.6712,121.4345],[23.6702,121.4325],[23.67,121.429],[23.6712,121.4265],[23.6725,121.4248],[23.6745,121.4245],[23.6762,121.4252],[23.6773,121.4265]]};
  const PTS=[[23.6866,121.4093,'1'],[23.6706,121.4247,'2'],[23.66717,121.42734,'3'],[23.6714,121.4348,'4']];
  const CH=[23.67542,121.42633];
  const Z=16,N=2**Z,T=256;
  const fx=lo=>(lo+180)/360*N, fy=la=>{const r=la*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*N;};
  const X0=fx(121.403),X1=fx(121.470),Y0=fy(23.696),Y1=fy(23.655);
  const W=(X1-X0)*T,H=(Y1-Y0)*T;
  const px=(la,lo)=>[(fx(lo)-X0)*T,(fy(la)-Y0)*T];
  const st=document.getElementById('mtStage');st.style.width=W+'px';st.style.height=H+'px';
  const nlsc=id=>(x,y)=>`https://wmts.nlsc.gov.tw/wmts/${id}/default/GoogleMapsCompatible/${Z}/${y}/${x}`;
  const SRC={
    map:[nlsc('EMAP5_OPENDATA')],
    y1904:[(x,y)=>`https://gis.sinica.edu.tw/tileserver/file-exists.php?img=JM20K_1904-jpg-${Z}-${x}-${y}`],
    pre:[nlsc('Asrs_2025_ortho')],
    post:[nlsc('Asrs_20250925_1'),nlsc('Asrs_20250925_2'),nlsc('Asrs_20250925_3')],
    hill:[nlsc('MOI_HILLSHADE')],
    contour:[nlsc('MOI_CONTOUR')]
  };
  const CAP={map:'今日地圖：國土測繪中心',y1904:'1904 年臺灣堡圖：中研院（古今套疊約有 100 公尺誤差）',pre:'災前空拍：國土測繪中心',post:'災後空拍：2025 年 9 月 25 日，國土測繪中心。灰色、有水流紋路的是泥流留下的砂石',swipe:'左邊災前、右邊災後（2025/9/25），拖曳中間的把手比較'};
  const L={};
  const ZI={map:0,hill:1,y1904:2,pre:3,post:4,contour:5};
  // 圖磚一層一百多張：地圖快捲到了、而且這一層正要顯示，才下載（以前一開頁就抓七百張）
  let near=false;
  const layer=(k,op)=>{if(L[k])return L[k];const g=document.createElement('div');g.className='mt-layer mt-l-'+k;g.style.opacity=op;g.style.zIndex=ZI[k];st.insertBefore(g,svg);L[k]=g;return g;};
  const fill=()=>{if(!near)return;for(const k in L){const g=L[k];if(g.dataset.on||g.style.display==='none')continue;g.dataset.on='1';
    for(const u of SRC[k])for(let ty=Math.floor(Y0);ty<Y1;ty++)for(let tx=Math.floor(X0);tx<X1;tx++){const im=new Image();im.alt='';im.decoding='async';im.src=u(tx,ty);im.style.left=((tx-X0)*T)+'px';im.style.top=((ty-Y0)*T)+'px';im.onerror=()=>im.remove();g.appendChild(im);}}};
  const pts=r=>r.map(([a,b])=>px(a,b).map(v=>v.toFixed(1)).join(',')).join(' ');
  const dd=r=>'M'+pts(r).replace(/ /g,' L')+' Z';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('class','mt-svg');
  const lab=(la,lo,t,c,sz,anchor='middle',dy=0)=>{const[a,b]=px(la,lo);return `<text class="mt-lab" data-x="${a}" data-y="${b}" data-dy="${dy}" data-sz="${sz}" x="${a}" y="${b}" fill="${c}" text-anchor="${anchor}">${t}</text>`;};
  let h='<defs><pattern id="mtHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(185,28,28,.28)"/><line x1="0" y1="0" x2="0" y2="10" stroke="#b91c1c" stroke-width="3"/></pattern></defs>';
  h+=`<g data-k="mud"><path class="mt-mud" d="${dd(D.mud)} ${dd(D.island)}" fill-rule="evenodd" vector-effect="non-scaling-stroke"/>${lab(23.6705,121.4440,'泥流淤積範圍','#78350f',16)}</g>`;
  h+=`<g data-k="heavy" style="display:none"><polygon class="mt-heavy" points="${pts(D.heavy)}" fill="url(#mtHatch)" vector-effect="non-scaling-stroke"/>${lab(23.6668,121.4470,'林保署重災區','#7f1d1d',15)}</g>`;
  h+=`<g data-k="island"><polygon class="mt-island" points="${pts(D.island)}" vector-effect="non-scaling-stroke"/>${lab(23.6788,121.4310,'沒被淹的高地（孤島）','#14532d',16,'middle',-6)}<g class="mt-pin mt-church" data-x="${px(...CH)[0]}" data-y="${px(...CH)[1]}"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="#15803d" stroke="#fff" stroke-width="3"/><path d="M0 -6V6M-5 -1H5" stroke="#fff" stroke-width="2.6"/></g>${lab(CH[0],CH[1]+0.0012,'教會（避難所）','#14532d',14,'start',5)}</g>`;
  h+=`<g data-k="old"><polygon class="mt-old" points="${pts(D.old)}" vector-effect="non-scaling-stroke"/>${lab(23.6672,121.4345,'1904 年的馬太鞍社','#1e3a8a',14,'middle',12)}</g>`;
  h+=`<g data-k="pts">${PTS.map(([la,lo,n])=>{const[a,b]=px(la,lo);return `<g class="mt-pin" data-x="${a}" data-y="${b}"><circle r="11" fill="#dc2626" stroke="#fff" stroke-width="3"/><text y="5" text-anchor="middle" fill="#fff">${n}</text></g>`}).join('')}</g>`;
  svg.innerHTML=h;st.appendChild(svg);
  layer('map',1);layer('hill',.3);const LC=layer('contour',1);
  // view
  const F=[px(23.6835,121.4170),px(23.6630,121.4505)];
  let k=1,vx=0,vy=0,kMin=.2;
  const clamp=()=>{const bw=box.clientWidth,bh=box.clientHeight;kMin=Math.max(bw/W,bh/H);k=Math.min(3,Math.max(kMin,k));vx=Math.min(0,Math.max(bw-W*k,vx));vy=Math.min(0,Math.max(bh-H*k,vy));};
  const apply=()=>{clamp();st.style.transform=`translate(${vx}px,${vy}px) scale(${k})`;
    const s=1/k;svg.querySelectorAll('.mt-lab').forEach(t=>{const sz=+t.dataset.sz;t.setAttribute('font-size',(sz*s).toFixed(2));t.setAttribute('stroke-width',(4.5*s).toFixed(2));t.setAttribute('y',(+t.dataset.y+ +t.dataset.dy*s).toFixed(1));});
    svg.querySelectorAll('.mt-pin').forEach(g=>g.setAttribute('transform',`translate(${g.dataset.x},${g.dataset.y}) scale(${s})`));svg.querySelector('#mtHatch').setAttribute('patternTransform',`rotate(45) scale(${s})`);
    if(!swipeEl.hidden)placeSwipe();};
  const reset=()=>{const bw=box.clientWidth,bh=box.clientHeight;const fw=F[1][0]-F[0][0],fh=F[1][1]-F[0][1];k=Math.min(bw/fw,bh/fh);vx=bw/2-(F[0][0]+F[1][0])/2*k;vy=bh/2-(F[0][1]+F[1][1])/2*k;apply();};
  const zoomAt=(f,cx,cy)=>{const nk=Math.min(3,Math.max(kMin,k*f));vx=cx-(cx-vx)*nk/k;vy=cy-(cy-vy)*nk/k;k=nk;apply();};
  box.querySelectorAll('[data-z]').forEach(b=>b.addEventListener('click',()=>{const z=b.dataset.z;if(z==='reset')return reset();zoomAt(z==='in'?1.5:1/1.5,box.clientWidth/2,box.clientHeight/2);}));
  box.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey&&!box.matches(':focus-within'))return;e.preventDefault();const r=box.getBoundingClientRect();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top);},{passive:false});
  const P=new Map();let last=null,pinch=null,swipeDrag=false;
  box.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(e.target.closest('.mt-swipe')){swipeDrag=true;box.setPointerCapture(e.pointerId);return;}box.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)last=[e.clientX,e.clientY];if(P.size===2){const [a,b]=[...P.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}box.focus({preventScroll:true});});
  box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect();if(swipeDrag){sw=Math.min(.98,Math.max(.02,(e.clientX-r.left)/r.width));placeSwipe();return;}if(!P.has(e.pointerId))return;P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const [a,b]=[...P.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch){zoomAt(d/pinch,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);}pinch=d;return;}if(last){vx+=e.clientX-last[0];vy+=e.clientY-last[1];last=[e.clientX,e.clientY];apply();}});
  const up=e=>{P.delete(e.pointerId);swipeDrag=false;if(P.size<2)pinch=null;last=P.size===1?[...P.values()][0]:null;};
  box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
  box.tabIndex=0;box.addEventListener('keydown',e=>{const m={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(m){e.preventDefault();vx+=m[0];vy+=m[1];apply();}else if(e.key==='+'||e.key==='='){zoomAt(1.3,box.clientWidth/2,box.clientHeight/2);}else if(e.key==='-'){zoomAt(1/1.3,box.clientWidth/2,box.clientHeight/2);}});
  // base layers + swipe
  const swipeEl=document.getElementById('mtSwipe');let sw=.5,base='map';
  const placeSwipe=()=>{swipeEl.style.left=(sw*100)+'%';if(L.post){const bw=box.clientWidth;const cut=(sw*bw-vx)/k;L.post.style.clipPath=`inset(0 0 0 ${Math.max(0,cut)}px)`;}};
  const setBase=b=>{base=b;box.classList.toggle('photo',b==='pre'||b==='post'||b==='swipe');document.querySelectorAll('[data-base]').forEach(x=>x.setAttribute('aria-checked',x.dataset.base===b));
    const want=b==='swipe'?['pre','post']:[b];box.dataset.base=b;
    for(const key of ['map','y1904','pre','post']){if(want.includes(key))layer(key,1).style.display='';else if(L[key])L[key].style.display='none';}
    if(L.post)L.post.style.clipPath='';if(L.hill)L.hill.style.display=b==='map'?'':'none';
    swipeEl.hidden=b!=='swipe';if(b==='swipe')placeSwipe();
    document.getElementById('mtCap').textContent=CAP[b];fill();};
  document.querySelectorAll('[data-base]').forEach(x=>x.addEventListener('click',()=>setBase(x.dataset.base)));
  setBase('post');
  document.querySelectorAll('[data-ov]').forEach(x=>x.addEventListener('click',()=>{const on=x.getAttribute('aria-pressed')!=='true';x.setAttribute('aria-pressed',on);const key=x.dataset.ov;if(key==='contour'){LC.style.display=on?'':'none';fill();return;}const g=svg.querySelector(`[data-k="${key}"]`);if(g)g.style.display=on?'':'none';}));
  reset();
  if(window.IntersectionObserver){const io=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;io.disconnect();near=true;fill();},{rootMargin:'800px 0px'});io.observe(box);}else{near=true;fill();}
  if(window.ResizeObserver)new ResizeObserver(()=>apply()).observe(box);
})();
