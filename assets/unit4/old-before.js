/* 第四單元：前情提要。從 unit4.html 原本的內嵌程式搬出來（2026-12-03），內容沒有改。 */
(function(){

/* =========================================================
   0. 前情提要：大航海時代以前與以後
   ========================================================= */
(()=>{
const bproj=d3.geoNaturalEarth1().rotate([-30,0]).fitExtent([[6,6],[754,414]],{type:'MultiPoint',coordinates:[[-150,62],[205,62],[-150,-52],[205,-52]]});
const bm=flatMap('#bfSvg',LANDS.world,bproj);zoomButtons($('#bfBox'),bm);
const bl=bm.g.append('g');const bd=bm.svg.append('defs');
const COL={silk:'#E69F00',sea:'#0072B2',dias:'#CC79A7',col:'#D55E00',gama:'#009E73',mag:'#7a3f8f',am:'#D55E00',eu:'#0072B2',af:'#5E5E5E',ag:'#8a8a8a'};
Object.entries(COL).forEach(([k,c])=>bd.append('marker').attr('id','bf-'+k).attr('viewBox','0 0 10 10').attr('refX',8).attr('refY',5).attr('markerWidth',4.5).attr('markerHeight',4.5).attr('orient','auto').append('path').attr('d','M0,0L10,5L0,10z').attr('fill',c));
const line=(pts,k,dash,delay=0)=>{const p=bl.append('path').attr('class','route'+(dash?' dash':'')).attr('stroke',COL[k]).attr('d',bm.path({type:'LineString',coordinates:pts})).attr('marker-end',`url(#bf-${k})`);const L=p.node().getTotalLength();if(!dash){p.attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L).transition().delay(delay).duration(1400).attr('stroke-dashoffset',0);}return p;};
const pin=(lon,lat,label,c,side)=>marker(bm,lon,lat,{label,color:c,r:5,side}).classed('bfmk',true);
const P={xian:[108.9,34.3],dun:[94.7,40.1],sam:[66.97,39.65],bag:[44.4,33.3],con:[28.98,41.0],ven:[12.3,45.4],mol:[127.5,-0.8],mal:[102.25,2.2],cal:[75.8,11.25],aden:[45.0,12.8],alex:[29.9,31.2],lis:[-9.14,38.7],cape:[18.5,-34.4],sev:[-6,37.4],bah:[-74.5,24.1],man:[120.98,14.6],aca:[-99.9,16.85],potosi:[-65.75,-19.6]};
const ROUTE={
 silk:[P.xian,P.dun,P.sam,P.bag,P.con,P.ven],
 sea:[P.mol,P.mal,[90,5],P.cal,[60,14],P.aden,[38.5,20],[33.5,28],P.alex,[20,35],P.ven],
 dias:[P.lis,[-18,28],[-22,10],[-5,-2],[6,-16],[14,-30],P.cape],
 gama:[P.lis,[-18,28],[-24,8],[-22,-18],[10,-38],[30,-36],[40.6,-15.1],[40.1,-3.2],[58,6],P.cal],
 col:[[-6.9,37.2],[-15.5,28.1],[-40,26],P.bah],
 mag:[P.sev,[-20,10],[-35,-10],[-43,-23],[-58,-40],[-68,-53],[-78,-45],[-100,-25],[-140,-10],[175,8],[144.8,13.4],[123.9,10.3],P.mol,[110,-10],[80,-25],[40,-36],P.cape,[-5,-10],[-20,10],P.sev]};
const clear=()=>{bl.selectAll('*').remove();bm.svg.selectAll('.bfmk').remove();};

const CHAIN=[['摩鹿加群島的農民',P.mol,'採下丁香，曬乾。'],['麻六甲的商人',P.mal,'用船運到麻六甲海峽的大港口。'],['印度的商人',P.cal,'在印度西岸轉手。'],['阿拉伯商人',P.aden,'渡過阿拉伯海，進入紅海。'],['埃及的商人',P.alex,'用駱駝運到地中海邊的亞歷山卓。'],['威尼斯商人',P.ven,'運過地中海，賣給歐洲各地。']];
let ci=0;
const T={
 old:{draw(){line(ROUTE.silk,'silk',false);line(ROUTE.sea,'sea',false,300);
   [['長安',P.xian,'r'],['撒馬爾罕',P.sam,'t'],['君士坦丁堡',P.con,'t'],['威尼斯',P.ven,'l']].forEach(([n,p,s])=>pin(p[0],p[1],n,COL.silk,s));
   [['摩鹿加群島',P.mol,'r'],['麻六甲',P.mal,'b'],['卡利卡特',P.cal,'b'],['亞丁',P.aden,'b'],['亞歷山卓',P.alex,'l']].forEach(([n,p,s])=>pin(p[0],p[1],n,COL.sea,s));
   $('#bfSub').innerHTML=`<span class="bf-k"><i style="background:${COL.silk}"></i>絲路（陸路）</span><span class="bf-k"><i style="background:${COL.sea}"></i>香料之路（海路）</span>`;},
  card(){const step=CHAIN[ci];return `<h3>一包丁香的長途旅行</h3>
   <p>500 多年前，歐洲人想要亞洲的<b>香料</b>（胡椒、丁香、肉豆蔻）、<b>絲綢</b>和<b>瓷器</b>。這些東西要靠陸上的<b>絲路</b>，或海上的<b>香料之路</b>，一站一站轉手運到歐洲。</p>
   <ol class="bf-chain">${CHAIN.map((c,i)=>`<li class="${i<ci?'done':i===ci?'on':''}"><b>${c[0]}</b>${i<=ci?`<span>${c[2]}</span>`:''}</li>`).join('')}</ol>
   <div class="bf-price"><span>同一包丁香，到這一站的價錢大約是一開始的</span><b>${[1,2,4,8,16,30][ci]} 倍</b><small>（示意：每轉手一次，就要多付運費、稅金和商人的利潤）</small></div>
   <button class="tr-go" id="bfNext" type="button">${ci<CHAIN.length-1?'交給下一站 →':'再看一次'}</button>
   ${ci===CHAIN.length-1?`<div class="qbox"><b>想一想</b>如果你是歐洲的商人，不想讓這麼多人賺走價差，你會怎麼做？按上面的「② 為什麼要出海」看看答案。</div>`:''}`;},
  after(){bm.svg.selectAll('.bf-cur').remove();const p=CHAIN[ci][1];const m=bm.pin(p[0],p[1]).attr('class','zs bf-cur bfmk');m.append('circle').attr('r',13).attr('fill','none').attr('stroke','#D55E00').attr('stroke-width',3);
   $('#bfNext').onclick=()=>{ci=ci<CHAIN.length-1?ci+1:0;$('#bfCard').innerHTML=T.old.card();T.old.after();};}},
 why:{draw(){pin(P.con[0],P.con[1],'君士坦丁堡（1453）','#5E5E5E','t');pin(P.lis[0],P.lis[1],'里斯本（葡萄牙）','#5E5E5E','l');pin(P.sev[0],P.sev[1],'塞維亞（西班牙）','#5E5E5E','b');$('#bfSub').innerHTML='';},
  card(){return `<h3>為什麼要冒險出海？</h3>
   <div class="bf-why"><p><b><span class="cb" style="--cb:#C79100">錢</span>香料太貴了</b>經過一層又一層的商人，香料到了歐洲貴得不得了。</p>
   <p><b><span class="cb" style="--cb:#B2182B">擋</span>東邊的路被擋住</b>1453 年，鄂圖曼帝國攻下君士坦丁堡，控制了東地中海的要道，歐洲人很難自己往東走。</p>
   <p><b><span class="cb" style="--cb:#0072B2">船</span>有了新的船和工具</b>更適合遠洋的帆船、指南針（羅盤）和測量星星位置的儀器，讓船可以離開海岸，開到大海中間。</p>
   <p><b><span class="cb" style="--cb:#7a3f8f">金</span>想找黃金、香料，也想傳教</b>國王和商人想賺錢，教會想把天主教傳到世界各地。</p></div>
   <p>最先出發的是<b>葡萄牙</b>和<b>西班牙</b>。按下面的航線看看他們怎麼走：</p>
   <div class="bf-voy" id="bfVoy">${[['dias','1488','迪亞士'],['col','1492','哥倫布'],['gama','1498','達伽馬'],['mag','1519–1522','麥哲倫船隊']].map(([k,y,n])=>`<button type="button" data-v="${k}"><i style="background:${COL[k]}"></i><b>${y}</b>${n}</button>`).join('')}</div>
   <div id="bfVoyTxt" class="bf-voytxt"></div>`;},
  after(){const TXT={dias:'葡萄牙的<b>迪亞士</b>沿著非洲西岸一路往南，繞過非洲最南端的<b>好望角</b>，證明可以從大西洋開進印度洋。',
    col:'替西班牙出航的<b>哥倫布</b>以為往西開就能到亞洲，結果抵達了<b>美洲</b>旁邊的島嶼。歐洲人從此知道有一塊「新大陸」。',
    gama:'葡萄牙的<b>達伽馬</b>繞過好望角，在非洲東岸找到領航員，橫越印度洋，抵達<b>印度的卡利卡特</b>。歐洲人終於可以自己開船到亞洲買香料。',
    mag:'<b>麥哲倫</b>帶著西班牙船隊往西出發，穿過南美洲南端的海峽，橫越太平洋到菲律賓。麥哲倫在菲律賓戰死，剩下的船員在 1522 年回到西班牙，完成第一次<b>環繞地球一圈</b>的航行。'};
   $('#bfVoy').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;$$('#bfVoy button').forEach(x=>x.classList.toggle('sel',x===b));bl.selectAll('*').remove();line(ROUTE[b.dataset.v],b.dataset.v,false);$('#bfVoyTxt').innerHTML=TXT[b.dataset.v]+(b.dataset.v==='gama'?' <span class="note">之後，荷蘭人和英國人也跟著這條路來到亞洲，1624 年荷蘭人來到臺灣。</span>':'');};
   $('#bfVoy [data-v="gama"]').click();}},
 change:{draw(){line([P.potosi,[-80,-8],P.aca,[-140,15],[165,13],P.man],'ag',false);line([P.man,[117,20],[118.1,24.5]],'ag',false,900);
   line([[-70,10],[-40,30],[-10,40]],'am',false,200);line([[-10,35],[-40,22],[-65,12]],'eu',false,500);line([[5,4],[-30,-5],[-38,-10]],'af',false,800);
   [['波托西銀礦',P.potosi,'l'],['阿卡普科',P.aca,'l'],['馬尼拉',P.man,'r']].forEach(([n,p,s])=>pin(p[0],p[1],n,'#8a6d00',s));
   $('#bfSub').innerHTML=`<span class="bf-k"><i style="background:${COL.ag}"></i>美洲白銀經馬尼拉到中國</span><span class="bf-k"><i style="background:${COL.am}"></i>美洲的作物到舊大陸</span><span class="bf-k"><i style="background:${COL.eu}"></i>歐洲的牲畜、作物和疾病到美洲</span><span class="bf-k"><i style="background:${COL.af}"></i>非洲人被賣到美洲當奴隸</span>`;},
  card(){return `<h3>世界連在一起了</h3>
   <p>大航海以後，各大洲的人、物產和疾病開始大量交流，這叫做<b>哥倫布大交換</b>：</p>
   <ul class="bf-list"><li><span class="cb" style="--cb:#4f8a4a">食</span>美洲的<b>番薯、玉米、辣椒、番茄、花生</b>傳到歐洲和亞洲。1593 年，福建商人陳振龍從菲律賓帶回番薯藤，後來番薯也成了臺灣人的重要糧食。</li>
   <li><span class="cb" style="--cb:#5E5E5E">銀</span>1565 年起，西班牙的<b>大帆船</b>把美洲挖到的<b>白銀</b>運到馬尼拉，換中國的絲綢和瓷器，白銀大量流進中國。</li>
   <li><span class="cb" style="--cb:#B2182B">病</span>歐洲人把馬、牛、小麥帶到美洲，也帶去了<b>天花</b>等傳染病，美洲原住民因此大量死亡。</li>
   <li><span class="cb" style="--cb:#8c2f39">奴</span>歐洲人在美洲開墾大農場，從非洲抓了很多人，<b>賣到美洲當奴隸</b>。</li></ul>
   <div class="qbox"><b>小活動：餐桌上的大航海</b>下面這些食物，哪些原本是<strong>美洲</strong>才有的？點一下分類。
    <div class="bf-food" id="bfFood"></div><div id="bfFoodFb"></div></div>`;},
  after(){const F=[['番薯',1],['稻米',0],['玉米',1],['茶',0],['辣椒',1],['甘蔗',0],['番茄',1],['香蕉',0],['花生',1],['胡椒',0]];const st={};
   const draw=()=>{$('#bfFood').innerHTML=F.map(([n,a],i)=>{const s=st[i];return `<div class="bf-f ${s==null?'':(s===a?'ok':'bad')}"><b>${n}</b><span><button type="button" data-i="${i}" data-a="1" ${s!=null?'disabled':''} class="${s===1?'sel':''}">美洲來的</button><button type="button" data-i="${i}" data-a="0" ${s!=null?'disabled':''} class="${s===0?'sel':''}">本來就在亞洲</button></span></div>`;}).join('');
    const n=Object.keys(st).length;if(n===F.length){const c=F.filter(([x,a],i)=>st[i]===a).length;$('#bfFoodFb').innerHTML=`<p style="margin-top:8px">答對 ${c} / ${F.length}。番薯、玉米、辣椒、番茄、花生原本都只長在美洲。臺灣話把番薯叫「番薯」、玉米叫「番麥」，名字裡的<strong>「番」</strong>，常常是「從外地來的」意思。</p>`;}};
   $('#bfFood').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;st[b.dataset.i]=+b.dataset.a;draw();};draw();}}};
let bt='old';
const show=()=>{clear();T[bt].draw();$('#bfCard').innerHTML=T[bt].card();T[bt].after&&T[bt].after();$$('#bfTabs [data-b]').forEach(b=>b.setAttribute('aria-selected',b.dataset.b===bt));};
$('#bfTabs').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b){bt=b.dataset.b;show();}});
show();
})();

})();
