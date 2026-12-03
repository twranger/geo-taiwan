/* 第四單元第二章：臺灣為什麼被看見？
   新的小單元「臺灣是怎麼被看見的」（seen）和「商人、海盜，還是官員？」（merchants）。
   東亞十字路口（hub）沿用 old-hub.js。地圖用 u4-common.js 的 flatMap、marker、zoomButtons。
   出處：周婉窈《少年臺灣史》第二篇 1、2、3；顏思齊、李旦外號的故事取自李文成《上癮臺灣史》Chapter 1-01。 */
(function(){
'use strict';
if(typeof d3==='undefined'||!$('#seenSvg'))return;

/* ---------- 臺灣是怎麼被看見的 ---------- */
const C={pt:'#5E5E5E',jp:'#CC79A7',mg:'#9c6b00',nl:NL};
const WHO={pt:'葡萄牙船上的人',jp:'日本',mg:'明國',nl:'荷蘭人'};
/* p: 地圖上的點 [經度, 緯度]；from: 從哪裡來（畫一條線）；approx: 位置只是大概 */
const EV=[
 {y:'1582',w:'pt',t:'一艘船在臺灣西岸外撞礁',p:[120.1,23.5],approx:1,from:[113.55,22.2],
  x:'一艘從澳門開往日本長崎的帆船，遇到颱風，在臺灣西岸外撞礁解體。三百多人逃上岸，在島上住了兩個半月，自己造了小船回到澳門。船上的傳教士寫了信，這是目前知道最早、確實登上臺灣的歐洲人留下的紀錄。'},
 {y:'1593',w:'jp',t:'豐臣秀吉想寫信給「高山國」',p:[121.55,25.0],approx:1,from:[130.4,33.6],
  x:'日本人把臺灣叫做「高山國」，可能只是指北部一帶。豐臣秀吉要部下帶著信來，要高山國來進貢。可是臺灣沒有一個統一的王，信要交給誰呢？這封信好像沒有送出去。'},
 {y:'1603',w:'mg',t:'陳第到大員，寫下〈東番記〉',p:[120.16,23.0],from:[119.5,26.2],
  x:'明國人陳第跟著好朋友沈有容將軍追海盜，來到大員（今天的臺南安平）一帶，停了 21 天。回去以後寫了〈東番記〉，記下這裡的人怎麼生活、怎麼結婚、吃什麼。這是最早確實登上臺灣的中文紀錄。'},
 {y:'1609',w:'jp',t:'德川幕府派人來看臺灣',p:[120.6,24.2],approx:1,from:[130.4,33.6],
  x:'日本的德川幕府派兵來臺灣看看，抓了幾個住在臺灣的人回去。將軍德川家康接見他們、送他們禮物，再把他們送回臺灣。'},
 {y:'1616',w:'jp',t:'13 艘船要遠征雞籠，被颱風吹散',p:[121.74,25.13],from:[129.87,32.75],
  x:'日本長崎的官員派了 13 艘帆船，要遠征雞籠（今天的基隆），結果遇到颱風，船都被吹散了。'},
 {y:'1617–1625',w:'jp',t:'李旦的船，停靠臺灣七次',p:[120.3,23.2],approx:1,from:[129.55,33.37],
  x:'日本的大海商李旦（他是明國人）的貿易船，八、九年間停靠「高砂」（臺灣）七次。也就是說，荷蘭人來以前，臺灣已經是日本人做生意的一站。'},
 {y:'1622–1624',w:'nl',t:'荷蘭人占領澎湖，被明國打敗',p:[119.58,23.57],from:[113.55,22.2],
  x:'荷蘭人最想搶葡萄牙人的澳門，打輸了，就去占領澎湖。可是澎湖屬於明國，雙方談談打打兩年，最後荷蘭人被明國的軍隊打敗，撤出澎湖。'},
 {y:'1624',w:'nl',t:'荷蘭人改到大員',p:[120.16,23.0],from:[119.58,23.57],
  x:'荷蘭人接受明國官員先前的建議，改去占領臺灣的大員。澳門不成、澎湖不成，大員是第三個選擇。那時候他們還以為臺灣是三個島。'}
];
const proj=d3.geoMercator().fitExtent([[12,12],[628,548]],{type:'MultiPoint',coordinates:[[112.6,20.6],[131.2,34.2]]});
const m=flatMap('#seenSvg',LANDS.ea,proj,{maxZoom:6});zoomButtons($('#seenBox'),m);
[['明國',115.2,26.4],['日本',131.2,32.0],['臺灣',121.2,23.2],['菲律賓',121.2,17.6]].forEach(([t,lo,la])=>{if(lo<0)return;const p=m.pin(lo,la);p.append('text').attr('class','mlabel soft').attr('text-anchor','middle').text(t);});
const lines=m.g.append('g');
const pins=EV.map((e,i)=>marker(m,e.p[0],e.p[1],{label:e.y,color:C[e.w],r:7,side:i%2?'l':'r',onClick:()=>show(i)}).classed('seen-mk',true));
const card=$('#seenCard'),prev=$('#seenPrev'),next=$('#seenNext');
let cur=0;
function show(i){
  cur=Math.max(0,Math.min(EV.length-1,i));const e=EV[cur];
  pins.forEach((p,k)=>{p.classed('past',k<cur).classed('cur',k===cur).classed('later',k>cur);});
  lines.selectAll('*').remove();
  if(e.from){const a=proj(e.from),b=proj(e.p);
    lines.append('path').attr('class','seen-line').attr('stroke',C[e.w]).attr('d',`M${a[0]},${a[1]} Q${(a[0]+b[0])/2+(b[1]-a[1])*.15},${(a[1]+b[1])/2-(b[0]-a[0])*.15} ${b[0]},${b[1]}`);}
  card.innerHTML=`<p class="seen-y">${e.y}</p><h3>${e.t}</h3><p class="seen-who"><i style="background:${C[e.w]}"></i>${WHO[e.w]}</p><p>${e.x}</p>${e.approx?'<p class="note">地圖上的點只是大概的位置。</p>':''}`;
  prev.disabled=cur===0;next.disabled=cur===EV.length-1;
  $('#seenStep').textContent=`第 ${cur+1} 件，共 ${EV.length} 件`;
}
prev.addEventListener('click',()=>show(cur-1));
next.addEventListener('click',()=>show(cur+1));
show(0);

/* ---------- 商人、海盜，還是官員？ ---------- */
const P={
 lidan:{n:'李旦',
  p:['明國人，在日本的平戶一帶做大生意，是當時有名的大海商。','1617 到 1625 年，他的貿易船停靠臺灣七次。1625 年他過世以後，他的海上勢力被鄭芝龍接收。'],
  s:'周婉窈《少年臺灣史》第二篇 2、3',
  story:'有一本書說，和他做生意的外國商人叫他「Captain China」（中國甲必丹），意思是中國人的頭頭。',ss:'李文成《上癮臺灣史》Chapter 1-01'},
 zzl:{n:'鄭芝龍',
  p:['福建泉州南安人，年輕時出海，加入海盜、海商集團。大明不准百姓出海，出海的人本來就是犯法的人。','他在日本平戶娶了田川氏，1624 年生下兒子福松，就是後來的鄭成功。','1625 年李旦死後，他接收李旦的海上勢力，成為大海盜集團的頭目。1628 年，他接受明國的招撫，當了明國的「游擊將軍」，可是還是繼續控制海上的貿易：又是官員、又是商人，也像海盜。'],
  s:'周婉窈《少年臺灣史》第二篇 3',
  story:'有一本書說，他會說好幾種語言，荷蘭人和明國談判澎湖的事情時，李旦派他去兩邊傳話。這是作者的說法，可以當故事聽。',ss:'李文成《上癮臺灣史》Chapter 1-01'},
 yan:{n:'顏思齊',
  p:['很多地方的故事說，他是最早帶人到臺灣開墾的人之一。','可是關於他的史料很少，又有點奇怪：有學者認為他可能就是李旦的手下，甚至可能就是李旦的另一個名字，因為兩個人死亡的時間一樣。','1950 年代，在今天的嘉義縣水上鄉發現了一座顏思齊的墓。'],
  s:'李文成《上癮臺灣史》Chapter 1-01（引翁佳音的研究）',
  note:'關於顏思齊，學者還在爭論，這裡寫的是「有一種說法」。'}
};
const pc=$('#mcCard');
function person(k){
  const x=P[k];
  $$('#mcList button').forEach(b=>{const on=b.dataset.k===k;if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',String(on));});
  pc.innerHTML=`<h3>${x.n}</h3>${x.p.map(t=>`<p>${t}</p>`).join('')}<p class="src-line">出處：${x.s}</p>`+
   (x.story?`<div class="mc-story"><p>${x.story}</p><p class="src-line">出處：${x.ss}</p></div>`:'')+
   (x.note?`<p class="note">${x.note}</p>`:'');
}
$('#mcList').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)person(b.dataset.k);});
person('zzl');

/* 你會怎麼叫鄭芝龍？ */
const FB={
 shang:'也對。日本人、荷蘭人都和他做生意，在他們眼中，他是做大生意的商人。',
 dao:'也對。大明不准百姓出海，在 1628 年以前，明國官府把他當成海盜。',
 guan:'也對。1628 年以後，明國給他「游擊將軍」的官位。'};
$('#mcName').addEventListener('click',e=>{
  const b=e.target.closest('button[data-v]');if(!b)return;
  $$('#mcName button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  $('#mcNameFb').innerHTML=`<p>${FB[b.dataset.v]}</p><p>三個答案都對，看是<b>誰在說、在什麼時候說</b>。同一個人，站在不同的位置，叫法就不一樣。第六章還會再看到這種事。</p>`;
});
})();
