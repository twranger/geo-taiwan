/* 第四單元：台江內海。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){
/* =========================================================
   4. Taijiang then and now
   ========================================================= */
(function(){const Rn=RELIEF.tjNow,Ro=RELIEF.tjOld,kx=Math.cos(23*Math.PI/180),cell=(Rn.lon1-Rn.lon0)/Rn.w,W=Rn.w*kx,H=Rn.h;
  const P=(lon,lat)=>[(lon-Rn.lon0)/cell*kx,(Rn.lat1-lat)/cell];
  const svg=d3.select('#tjSvg').attr('viewBox',`0 0 ${W} ${H}`);
  svg.append('rect').attr('width',W).attr('height',H).attr('fill','#bcdbe6');
  svg.append('image').attr('href',Rn.src).attr('width',W).attr('height',H).attr('preserveAspectRatio','none');
  // optional: today's street map from NLSC on the "now" side (website only)
  const em=svg.append('g').style('display','none');
  if(/^https?:/.test(location.protocol)){const z=12,Z=2**z,tx=lon=>Math.floor((lon+180)/360*Z),ty=lat=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Z);};
    const lonOf=x=>x/Z*360-180,latOf=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/Z)))*180/Math.PI;
    for(let y=ty(Rn.lat1);y<=ty(Rn.lat0);y++)for(let x=tx(Rn.lon0);x<=tx(Rn.lon1);x++){const p=P(lonOf(x),latOf(y)),q=P(lonOf(x+1),latOf(y+1));
      em.append('image').attr('href',`https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/${z}/${y}/${x}`).attr('x',p[0]).attr('y',p[1]).attr('width',q[0]-p[0]).attr('height',q[1]-p[1]).attr('preserveAspectRatio','none');}
    $('#tjEmapLab').hidden=false;$('#tjEmap').addEventListener('change',e=>{em.style('display',e.target.checked?null:'none');$('#tjCredit').hidden=!e.target.checked;});}
  const cp=svg.append('defs').append('clipPath').attr('id','tjc').append('rect').attr('height',H).attr('width',W/2);
  const og=svg.append('g').attr('clip-path','url(#tjc)');og.append('rect').attr('width',W).attr('height',H).attr('fill','#9ccbdd');og.append('image').attr('href',Ro.src).attr('width',W).attr('height',H).attr('preserveAspectRatio','none');
  // labels of the 17th-century sand islands (only on the "400 years ago" side)
  [['加老灣',120.092,23.112],['北線尾',120.134,23.031],['一鯤身（大員）',120.153,22.996],['二鯤身',120.158,22.988],['三鯤身',120.1615,22.976],['四鯤身',120.165,22.9645],['五鯤身',120.168,22.953],['六鯤身',120.171,22.942],['七鯤身',120.1745,22.928]].forEach(([t,lo,la])=>{const q=P(lo,la),mid=/^[二三四五六]/.test(t),east=t==='加老灣';
    og.append('g').attr('class','tjl'+(mid?' k2':'')).attr('transform',`translate(${q[0]},${q[1]})`).append('text').attr('class','tjsand').attr('x',east?12:-10).attr('dy',5).attr('text-anchor',east?'start':'end').text(t);});
  og.append('g').attr('class','tjl k7').attr('transform',`translate(${P(120.162,22.96)})`).append('text').attr('class','tjsand').attr('x',-12).attr('text-anchor','end').text('七鯤身');
  og.append('g').attr('class','tjl').attr('transform',`translate(${P(120.193,22.958)})`).append('text').attr('class','tjsand sea').attr('text-anchor','middle').text('台江內海');
  og.append('g').attr('class','tjl').attr('transform',`translate(${P(120.085,22.945)})`).append('text').attr('class','tjsand sea out').attr('text-anchor','middle').text('臺灣海峽');
  const PL=[['熱蘭遮城',120.1603,23.0016,'t','#e07a2f','今天的安平古堡。1624 年荷蘭人在這裡登陸，蓋了城堡。當時這裡是七鯤身最北邊的沙洲「一鯤身」，又叫「大員」，熱蘭遮城就面對著台江內海。'],
    ['普羅民遮城',120.2025,22.9975,'r','#e07a2f','今天的赤崁樓。1653 年荷蘭人在台江內海的東岸興建。當時城堡就在海邊！'],
    ['鹿耳門水道',120.117,23.0555,'r','#2a6fb0','進出台江內海的水道，水很淺、沙洲很多，荷蘭人以為大船開不進來。1661 年鄭成功的船隊是怎麼開進來的？到下一段當一次領航員就知道！'],
    ['海佃國小',120.2004,23.0277,'t','#d9462b','我們學校所在的安南區，400 年前還是一片內海。後來河流帶來的泥沙慢慢堆積，1823 年一場大風雨後，大片內海浮出成為陸地，才有今天的安南區。'],
    ['臺南孔廟',120.2045,22.9905,'b','#6b5ca5','鄭經和陳永華興建，是臺灣最早的孔子廟。']];
  const card=i=>{const p=PL[i];$('#tjCard').innerHTML=`<h3>${p[0]}</h3><p>${p[5]}</p><div class="qbox"><b>想一想</b>如果現在的安南區在 400 年前是海，那時候的人要怎麼從安平到赤崁？</div>`;svg.selectAll('.tjm').classed('sel',(d,k)=>k===i);};
  PL.forEach((p,i)=>{const q=P(p[1],p[2]);const g=svg.append('g').attr('class','mk tjm').attr('transform',`translate(${q[0]},${q[1]})`).attr('tabindex',0).attr('role','button').attr('aria-label',p[0]).on('click',()=>card(i)).on('keydown',e=>{if(e.key==='Enter'){card(i);}});
    g.append('circle').attr('class','ring').attr('r',11);g.append('circle').attr('class','dot').attr('r',6).attr('fill',p[4]);
    const t=g.append('text').attr('class','tjt').text(p[0]);if(p[3]==='l')t.attr('x',-10).attr('dy',5).attr('text-anchor','end');else if(p[3]==='t')t.attr('y',-12).attr('text-anchor','middle');else if(p[3]==='b')t.attr('y',22).attr('text-anchor','middle');else t.attr('x',10).attr('dy',5);});
  card(3);
  // keep labels and dots the same size on screen
  const fit=()=>{const s=$('#tjSvg').getBoundingClientRect().width/W||1;const small=$('#tjSvg').getBoundingClientRect().width<560;svg.selectAll('.k2').style('display',small?'none':null);svg.selectAll('.k7').style('display',small?null:'none');svg.selectAll('.tjm,.tjl').each(function(){const g=d3.select(this),t=g.attr('transform').replace(/ scale\(.*\)/,'');g.attr('transform',`${t} scale(${1/s})`);});};
  new ResizeObserver(fit).observe($('#tjSvg'));fit();
  const box=$('#tjBox'),hd=$('#tjHandle');let f=0.5;
  const set=v=>{f=clamp(v,0.02,0.98);cp.attr('width',W*f);hd.style.left=(f*100)+'%';hd.setAttribute('aria-valuenow',Math.round(f*100));};
  let on=false;box.addEventListener('pointerdown',e=>{if(e.target.closest('.tjm'))return;on=true;box.setPointerCapture(e.pointerId);const r=box.getBoundingClientRect();set((e.clientX-r.left)/r.width);});
  box.addEventListener('pointermove',e=>{if(!on)return;const r=box.getBoundingClientRect();set((e.clientX-r.left)/r.width);});
  box.addEventListener('pointerup',()=>on=false);box.addEventListener('pointercancel',()=>on=false);
  hd.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){set(f-0.05);e.preventDefault();}if(e.key==='ArrowRight'){set(f+0.05);e.preventDefault();}});
  set(0.64);})();

})();
