/* 第四單元：部落獵人。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){
/* =========================================================
   7. deer: you are the village hunter (turn-based)
   ========================================================= */
(function(){const cv=$('#deerCv'),c=cv.getContext('2d'),W=720,H=420,PL=[50,520];
  const RD=[{y:1624,t:'荷蘭商人來了！',d:'荷蘭商人說：「一張鹿皮可以換鹽、布或鐵器。」日本人很需要鹿皮，用來做盔甲的內襯和衣服。族人都很想要那些新東西。'},
   {y:1632,t:'鄰近的部落也開始多打鹿',d:'鹿皮越來越值錢，附近的部落為了換更多日常用品，不再只在冬天打獵了。'},
   {y:1640,t:'漢人帶著陷阱來了',d:'荷蘭人招募漢人來捕鹿。漢人用陷阱，一次可以抓好多隻。這不是你能決定的。'},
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
    anim=setInterval(()=>{simStep(st,ch,prev,y0+k/4,0.25);k++;year=y0+k/4;sync();
      if(k>=32){clearInterval(anim);anim=null;hist.push([y0+8,st.N]);ri++;
        const got=Math.round((st.g-g0)/5),res=`<div class="dg-res"><b>${y0}–${y0+8} 年的結果</b><span>鹿群：${Math.round(N0)} → <b style="color:${st.N<N0*0.6?'var(--typhoon)':'var(--leaf)'}">${Math.round(st.N)}</b> 隻</span><span>換到日常用品 <b>${got}</b> 件</span></div>`;
        if(ri>=RD.length)end(res);else cardRound(res);}},90);});
  function end(res){dots();const all=simAll(Array(7).fill('trad')),grd=simAll(Array(7).fill('max')),G=Math.round(st.g/5),N=st.N;
    const v=N>=18?'1680 年，平原上還有一些梅花鹿，你的子孫還能打獵。不過你也發現了：就算你守規矩，陷阱和開墾還是讓鹿越來越少。':N>=5?'1680 年，平原上的梅花鹿已經很少了。族人很難再靠打鹿換東西，生活開始改變。':'1680 年，平原上幾乎看不到梅花鹿了。沒有鹿，就換不到東西，族人原本的生活方式也很難維持下去。';
    $('#dgCard').innerHTML=res+`<span class="pill" style="background:var(--leaf)">遊戲結束</span><h3 style="margin-top:8px">60 年後的獵場</h3><p>${v}</p>
      <p>你一共換到 <b>${G}</b> 件日常用品，平原上還有 <b>${Math.round(N)}</b> 隻鹿。如果一開始就拚命打，只能換到約 ${grd.g} 件，因為鹿很快就被打光了。</p>
      <div class="qbox"><b>真實的歷史</b>荷蘭人經營臺灣時，每年都從臺灣運出大量鹿皮。加上陷阱捕鹿和開墾，西部平原的梅花鹿幾乎消失。後來臺灣野外的梅花鹿一度絕跡，墾丁國家公園從 1980 年代開始復育，再把梅花鹿放回野外。</div>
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
  let last=0;function frame(t){const dt=Math.min(0.05,(t-(last||t))/1000);last=t;const fx=farmX();
    deer.forEach(d=>{d.vx+=rnd(-.08,.08);d.vy+=rnd(-.08,.08);d.vx=clamp(d.vx,-.8,.8);d.vy=clamp(d.vy,-.6,.6);if(d.x<fx+12)d.vx+=0.25;if(d.x>W-15)d.vx-=0.2;if(d.y<60)d.vy+=0.1;if(d.y>H-20)d.vy-=0.1;d.x+=d.vx*dt*60;d.y+=d.vy*dt*60;});
    hunters.forEach(h=>{h.t+=dt;h.x=clamp(h.x+Math.cos(h.t*0.7)*0.6,fx+10,PL[1]+60);h.y+=Math.sin(h.t*0.5)*0.4;});draw();requestAnimationFrame(frame);}
  reset();requestAnimationFrame(frame);})();

})();
