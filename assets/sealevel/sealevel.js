/* 「如果海平面上升了」的程式。原本整段寫在 sealevel.html 裡，2026-12-26 拆開；改了要把 sealevel.html 的 ?v= 加一。
   一開頁只讀臺南的高度圖；全臺灣、全世界和 3D 工具（three.js）按到了才讀。 */
// 高度與行政區圖：同一批檔案由 scripts/build_dem.py 產生，原本以 base64 寫在網頁裡
const SLG={"tn":{"lon0":120.0,"lon1":120.8,"lat0":22.8,"lat1":23.45,"cell_deg":0.0008333333333333334,"w":960,"h":780,"src":"data/sealevel/tn.png","dist":"data/sealevel/tn_dist.png"},"tw":{"lon0":119.3,"lon1":122.1,"lat0":21.85,"lat1":25.4,"cell_deg":0.0033333333333333335,"w":840,"h":1065,"src":"data/sealevel/tw.png","dist":"data/sealevel/tw_dist.png"},"world":{"lon0":-180,"lon1":180,"lat0":-90,"lat1":90,"cell_deg":0.3333333333333333,"w":1080,"h":540,"src":"data/sealevel/world.png"}};
const SLD=[["臺南市","安平區"],["屏東縣","長治鄉"],["高雄市","旗山區"],["雲林縣","褒忠鄉"],["嘉義市","東區"],["花蓮縣","吉安鄉"],["臺南市","六甲區"],["基隆市","中山區"],["屏東縣","滿州鄉"],["雲林縣","口湖鄉"],["澎湖縣","白沙鄉"],["苗栗縣","西湖鄉"],["桃園市","大溪區"],["臺北市","文山區"],["苗栗縣","竹南鎮"],["宜蘭縣","大同鄉"],["新北市","八里區"],["雲林縣","莿桐鄉"],["臺中市","沙鹿區"],["臺南市","關廟區"],["新竹市","香山區"],["高雄市","前鎮區"],["高雄市","鼓山區"],["南投縣","仁愛鄉"],["雲林縣","元長鄉"],["臺南市","大內區"],["高雄市","永安區"],["臺中市","大甲區"],["花蓮縣","豐濱鄉"],["雲林縣","四湖鄉"],["新竹縣","峨眉鄉"],["臺南市","麻豆區"],["嘉義縣","新港鄉"],["高雄市","鹽埕區"],["高雄市","燕巢區"],["新北市","深坑區"],["臺南市","將軍區"],["彰化縣","秀水鄉"],["嘉義縣","義竹鄉"],["臺南市","西港區"],["臺南市","七股區"],["彰化縣","員林鎮"],["高雄市","小港區"],["彰化縣","和美鎮"],["連江縣","南竿鄉"],["雲林縣","大埤鄉"],["臺中市","清水區"],["新北市","石門區"],["宜蘭縣","壯圍鄉"],["高雄市","大樹區"],["高雄市","岡山區"],["臺南市","龍崎區"],["高雄市","鳳山區"],["彰化縣","田尾鄉"],["新北市","永和區"],["雲林縣","二崙鄉"],["新北市","萬里區"],["屏東縣","恆春鎮"],["臺南市","鹽水區"],["宜蘭縣","員山鄉"],["苗栗縣","公館鄉"],["高雄市","大寮區"],["新北市","土城區"],["高雄市","大社區"],["新竹縣","新埔鎮"],["桃園市","復興區"],["臺中市","大雅區"],["臺南市","白河區"],["宜蘭縣","頭城鎮"],["臺中市","中區"],["基隆市","仁愛區"],["臺北市","南港區"],["嘉義縣","大林鎮"],["屏東縣","屏東市"],["高雄市","阿蓮區"],["臺中市","西區"],["臺東縣","海端鄉"],["桃園市","中壢區"],["新竹縣","北埔鄉"],["新北市","雙溪區"],["臺中市","新社區"],["高雄市","美濃區"],["高雄市","左營區"],["新北市","石碇區"],["臺東縣","池上鄉"],["屏東縣","九如鄉"],["臺中市","和平區"],["苗栗縣","南庄鄉"],["高雄市","內門區"],["屏東縣","南州鄉"],["雲林縣","西螺鎮"],["彰化縣","線西鄉"],["臺南市","東山區"],["彰化縣","溪州鄉"],["基隆市","七堵區"],["屏東縣","霧臺鄉"],["高雄市","仁武區"],["雲林縣","麥寮鄉"],["屏東縣","瑪家鄉"],["新竹市","東區"],["高雄市","梓官區"],["澎湖縣","望安鄉"],["臺北市","士林區"],["臺中市","梧棲區"],["南投縣","信義鄉"],["臺北市","內湖區"],["彰化縣","北斗鎮"],["嘉義縣","阿里山鄉"],["金門縣","烈嶼鄉"],["高雄市","苓雅區"],["彰化縣","福興鄉"],["臺中市","大里區"],["新北市","汐止區"],["苗栗縣","後龍鎮"],["臺中市","后里區"],["臺東縣","長濱鄉"],["彰化縣","二林鎮"],["新竹市","北區"],["花蓮縣","花蓮市"],["臺中市","南屯區"],["新竹縣","新豐鄉"],["臺中市","霧峰區"],["屏東縣","林邊鄉"],["臺南市","後壁區"],["南投縣","埔里鎮"],["宜蘭縣","五結鄉"],["臺北市","北投區"],["桃園市","觀音區"],["屏東縣","三地門鄉"],["臺北市","中山區"],["苗栗縣","銅鑼鄉"],["連江縣","北竿鄉"],["苗栗縣","苑裡鎮"],["新北市","新店區"],["高雄市","路竹區"],["臺南市","左鎮區"],["桃園市","平鎮區"],["新北市","淡水區"],["屏東縣","牡丹鄉"],["臺中市","東勢區"],["臺南市","佳里區"],["臺東縣","卑南鄉"],["臺北市","中正區"],["屏東縣","泰武鄉"],["彰化縣","溪湖鎮"],["臺南市","安南區"],["花蓮縣","壽豐鄉"],["臺東縣","東河鄉"],["宜蘭縣","三星鄉"],["屏東縣","枋山鄉"],["高雄市","旗津區"],["雲林縣","虎尾鎮"],["臺南市","山上區"],["嘉義縣","布袋鎮"],["屏東縣","萬丹鄉"],["苗栗縣","泰安鄉"],["宜蘭縣","礁溪鄉"],["宜蘭縣","南澳鄉"],["高雄市","甲仙區"],["屏東縣","鹽埔鄉"],["新北市","鶯歌區"],["桃園市","桃園區"],["新竹縣","芎林鄉"],["花蓮縣","萬榮鄉"],["嘉義縣","東石鄉"],["臺南市","下營區"],["屏東縣","高樹鄉"],["基隆市","安樂區"],["新竹縣","竹東鎮"],["新北市","中和區"],["桃園市","八德區"],["臺東縣","金峰鄉"],["臺南市","善化區"],["屏東縣","春日鄉"],["臺南市","新市區"],["金門縣","金寧鄉"],["臺東縣","鹿野鄉"],["花蓮縣","新城鄉"],["嘉義市","西區"],["雲林縣","林內鄉"],["苗栗縣","頭份鎮"],["澎湖縣","湖西鄉"],["嘉義縣","中埔鄉"],["苗栗縣","通霄鎮"],["臺東縣","關山鎮"],["花蓮縣","玉里鎮"],["屏東縣","潮州鎮"],["嘉義縣","番路鄉"],["臺中市","外埔區"],["彰化縣","社頭鄉"],["屏東縣","車城鄉"],["高雄市","三民區"],["臺南市","永康區"],["臺南市","新化區"],["屏東縣","萬巒鄉"],["南投縣","國姓鄉"],["屏東縣","新園鄉"],["彰化縣","田中鎮"],["新北市","三峽區"],["彰化縣","花壇鄉"],["苗栗縣","頭屋鄉"],["屏東縣","枋寮鄉"],["彰化縣","二水鄉"],["新北市","新莊區"],["新北市","烏來區"],["南投縣","南投市"],["臺南市","歸仁區"],["臺東縣","達仁鄉"],["臺北市","大同區"],["臺中市","北區"],["高雄市","楠梓區"],["臺南市","學甲區"],["雲林縣","東勢鄉"],["連江縣","莒光鄉"],["臺東縣","太麻里鄉"],["高雄市","茂林區"],["雲林縣","斗南鎮"],["屏東縣","里港鄉"],["新北市","蘆洲區"],["臺東縣","臺東市"],["臺南市","楠西區"],["嘉義縣","溪口鄉"],["臺中市","梧棲鎮(海區"],["新竹縣","五峰鄉"],["高雄市","鳥松區"],["臺中市","太平區"],["苗栗縣","獅潭鄉"],["彰化縣","埔鹽鄉"],["雲林縣","土庫鎮"],["臺中市","石岡區"],["臺南市","東區"],["彰化縣","伸港鄉"],["金門縣","金城鎮"],["南投縣","水里鄉"],["臺東縣","延平鄉"],["雲林縣","斗六市"],["新竹縣","橫山鄉"],["高雄市","六龜區"],["臺中市","南區"],["宜蘭縣","羅東鎮"],["臺中市","神岡區"],["南投縣","竹山鎮"],["臺南市","柳營區"],["花蓮縣","鳳林鎮"],["新北市","金山區"],["高雄市","彌陀區"],["嘉義縣","水上鄉"],["臺南市","南區"],["桃園市","新屋區"],["南投縣","鹿谷鄉"],["桃園市","龍潭區"],["臺南市","中西區"],["雲林縣","水林鄉"],["桃園市","楊梅區"],["臺南市","安定區"],["新北市","樹林區"],["高雄市","桃源區"],["連江縣","東引鄉"],["新北市","五股區"],["嘉義縣","梅山鄉"],["新竹縣","關西鎮"],["屏東縣","來義鄉"],["高雄市","新興區"],["彰化縣","竹塘鄉"],["花蓮縣","秀林鄉"],["新北市","瑞芳區"],["苗栗縣","造橋鄉"],["屏東縣","麟洛鄉"],["雲林縣","古坑鄉"],["彰化縣","永靖鄉"],["南投縣","草屯鎮"],["彰化縣","埔心鄉"],["花蓮縣","瑞穗鄉"],["基隆市","中正區"],["基隆市","信義區"],["高雄市","湖內區"],["臺東縣","成功鎮"],["屏東縣","崁頂鄉"],["南投縣","集集鎮"],["雲林縣","崙背鄉"],["臺北市","大安區"],["屏東縣","佳冬鄉"],["臺南市","玉井區"],["嘉義縣","太保市"],["新北市","板橋區"],["高雄市","橋頭區"],["臺南市","北門區"],["苗栗縣","大湖鄉"],["臺中市","大肚區"],["新北市","林口區"],["臺北市","松山區"],["新北市","泰山區"],["臺南市","新營區"],["臺北市","信義區"],["臺中市","東區"],["苗栗縣","卓蘭鎮"],["彰化縣","大城鄉"],["臺中市","潭子區"],["臺中市","龍井區"],["彰化縣","鹿港鎮"],["屏東縣","新埤鄉"],["臺東縣","大武鄉"],["花蓮縣","光復鄉"],["臺中市","烏日區"],["花蓮縣","富里鄉"],["臺南市","南化區"],["新北市","平溪區"],["嘉義縣","六腳鄉"],["臺中市","大安區"],["苗栗縣","三義鄉"],["臺北市","萬華區"],["宜蘭縣","蘇澳鎮"],["臺南市","仁德區"],["屏東縣","琉球鄉"],["嘉義縣","大埔鄉"],["桃園市","大園區"],["桃園市","龜山區"],["臺南市","北區"],["彰化縣","芬園鄉"],["臺南市","官田區"],["彰化縣","彰化市"],["屏東縣","獅子鄉"],["屏東縣","東港鎮"],["新竹縣","湖口鄉"],["苗栗縣","三灣鄉"],["高雄市","前金區"],["新北市","三芝區"],["臺東縣","綠島鄉"],["苗栗縣","苗栗市"],["宜蘭縣","冬山鄉"],["嘉義縣","朴子市"],["南投縣","名間鄉"],["新北市","三重區"],["嘉義縣","鹿草鄉"],["金門縣","金湖鎮"],["彰化縣","埤頭鄉"],["臺中市","豐原區"],["南投縣","中寮鄉"],["屏東縣","內埔鄉"],["桃園市","蘆竹區"],["南投縣","魚池鄉"],["基隆市","暖暖區"],["臺中市","西屯區"],["新竹縣","尖石鄉"],["彰化縣","芳苑鄉"],["澎湖縣","馬公市"],["嘉義縣","竹崎鄉"],["高雄市","田寮區"],["宜蘭縣","宜蘭市"],["新竹縣","竹北市"],["高雄市","杉林區"],["金門縣","金沙鎮"],["高雄市","林園區"],["臺中市","北屯區"],["花蓮縣","卓溪鄉"],["澎湖縣","西嶼鄉"],["屏東縣","竹田鄉"],["彰化縣","大村鄉"],["新北市","坪林區"],["高雄市","茄萣區"],["臺東縣","蘭嶼鄉"],["嘉義縣","民雄鄉"],["澎湖縣","七美鄉"],["臺中市","清水鎮(海區"],["新竹縣","寶山鄉"],["新北市","貢寮區"],["雲林縣","北港鎮"],["雲林縣","臺西鄉"]];
(function(){
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const fmtM=m=>m<=0?'0':m<1?(Math.round(m*100)/100).toString():m<10?(Math.round(m*10)/10).toString():String(Math.round(m));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* =========================================================
   grids
   ========================================================= */
const elevOf=c=>c===0?-1:c<=201?(c-1)/2:100+(c-201)*75;
const ELEV=new Float32Array(256);for(let c=0;c<256;c++)ELEV[c]=elevOf(c);
// highest code flooded when the sea is r metres higher (elevation strictly below r)
const codeT=r=>r<=0?0:r<=100?Math.ceil(1+2*r)-1:Math.min(255,Math.ceil(201+(r-100)/75)-1);
function readPNG(src,w,h){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);res(x.getImageData(0,0,w,h).data);};im.onerror=rej;im.src=src;});}
async function decode(g){const d=await readPNG(g.src,g.w,g.h),N=g.w*g.h;g.c=new Uint8Array(N);for(let i=0;i<N;i++)g.c[i]=d[i*4];
  if(g.dist){const e=await readPNG(g.dist,g.w,g.h);g.d=new Uint16Array(N);for(let i=0;i<N;i++)g.d[i]=e[i*4]*256+e[i*4+1];}
  g.kx=Math.cos((g.lat0+g.lat1)/2*Math.PI/180);return g;}
function floodLevels(g,wrap){ // lev[i] = lowest sea code at which cell i joins the ocean (priority flood)
  const {w,h,c}=g,N=w*h,lev=new Uint8Array(N).fill(255),done=new Uint8Array(N);const B=Array.from({length:256},()=>[]);
  for(let i=0;i<N;i++)if(c[i]===0){done[i]=1;B[0].push(i);}
  for(let L=0;L<256;L++){const b=B[L];for(let k=0;k<b.length;k++){const i=b[k];lev[i]=L;const x=i%w,y=(i-x)/w;
    const n0=x>0?i-1:(wrap?i+w-1:-1),n1=x<w-1?i+1:(wrap?i-w+1:-1),n2=y>0?i-w:-1,n3=y<h-1?i+w:-1;
    for(const j of [n0,n1,n2,n3]){if(j<0||done[j])continue;done[j]=1;B[c[j]>L?c[j]:L].push(j);}}B[L]=null;}
  g.lev=lev;return g;}
function shadeOf(g){const {w,h,c}=g,s=new Float32Array(w*h),dx=g.cell_deg*111320*g.kx,dy=g.cell_deg*111320;
  const e=k=>{const v=ELEV[c[k]];return v<0?0:v;};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!c[i]){s[i]=1;continue;}
    const zx=(e(y*w+Math.min(w-1,x+1))-e(y*w+Math.max(0,x-1)))/(2*dx),zy=(e(Math.min(h-1,y+1)*w+x)-e(Math.max(0,y-1)*w+x))/(2*dy);
    const nx=-zx*1.6,ny=zy*1.6,L=Math.hypot(nx,ny,1);s[i]=0.55+0.6*((nx*-0.5+ny*0.5+0.7071)/L);}
  g.shade=s;return g;}
const cellOf=(g,lon,lat)=>{const x=Math.floor((lon-g.lon0)/g.cell_deg),y=Math.floor((g.lat1-lat)/g.cell_deg);return x<0||y<0||x>=g.w||y>=g.h?-1:y*g.w+x;};
const STOPS=[[0,[215,232,185]],[10,[198,222,162]],[30,[176,208,139]],[80,[155,194,122]],[200,[185,192,138]],[500,[201,179,132]],[1000,[176,144,106]],[2000,[146,116,92]],[3000,[217,210,200]],[4000,[244,241,236]]];
function landRGB(e){if(e<=0)return STOPS[0][1];for(let k=1;k<STOPS.length;k++){if(e<=STOPS[k][0]){const [e0,a]=STOPS[k-1],[e1,b]=STOPS[k];const t=(e-e0)/(e1-e0);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}}return STOPS[STOPS.length-1][1];}
const SEA=[29,91,134],FLOOD=[15,181,214],SURGEC=[255,138,92],SEL=[255,210,63];
const distName=id=>id>0&&SLD[id-1]?SLD[id-1]:null;

/* =========================================================
   state
   ========================================================= */
let rise=0,surge=false,view='map',region='tn',wmode='3d',temp=1.5,horizon='2100',scenOn=true;
const SURGE=1;const eff=()=>rise+(surge?SURGE:0);
const G={};
// 高度圖按到才讀：need('tw')、need('world')；讀過的不再讀，失敗可以再按一次
const loading={};
function need(k){if(G[k])return Promise.resolve(G[k]);if(loading[k])return loading[k];
  return loading[k]=decode(SLG[k]).then(g=>floodLevels(g,k==='world')).then(g=>{
    if(k==='world'){g.landCol=new Uint32Array(g.w*g.h);for(let i=0;i<g.landCol.length;i++){if(!g.c[i])continue;const c=landRGB(ELEV[g.c[i]]);g.landCol[i]=(255<<24)|(c[2]<<16)|(c[1]<<8)|c[0];}}
    else shadeOf(g);
    return G[k]=g;}).catch(e=>{loading[k]=null;throw e;});}
let three=null;
function needThree(){if(window.THREE)return Promise.resolve();return three||(three=new Promise((res,rej)=>{const s=document.createElement('script');s.src='assets/vendor/three-r128/three.min.js';s.onload=res;s.onerror=()=>{three=null;rej(new Error('three.js'));};document.head.appendChild(s);}));}
// 地圖上的「讀取中／讀不到」：jobs 都完成而且這段時間沒有再按別的，才做 then
let waitN=0;
function waitFor(jobs,then,retry){const n=++waitN,box=$('#vLoad');box.hidden=false;box.innerHTML='<span>正在讀取地圖資料…</span>';
  Promise.all(jobs).then(()=>{if(n!==waitN)return;box.hidden=true;then();},err=>{console.error(err);if(n!==waitN)return;
    box.innerHTML='<span>地圖資料讀不到，請檢查網路。</span><button class="btn" type="button">再讀一次</button>';box.querySelector('button').onclick=retry;});}
let dirty={map:true,d3:true,world:true,side:true};
function markAll(){dirty={map:true,d3:true,world:true,side:true};schedule();}
let pend=false;function schedule(){if(pend)return;pend=true;requestAnimationFrame(()=>{pend=false;renderActive();});}

/* =========================================================
   water-level gauge (nonlinear: 0–1 m, 1–10 m, 10–80 m)
   ========================================================= */
const GBRK=[[0,0],[1,15],[5,45],[20,70],[80,100]];
const posToM=p=>{for(let k=1;k<GBRK.length;k++){const [m0,p0]=GBRK[k-1],[m1,p1]=GBRK[k];if(p<=p1)return m0+(m1-m0)*(p-p0)/(p1-p0);}return 80;};
const mToPos=m=>{for(let k=1;k<GBRK.length;k++){const [m0,p0]=GBRK[k-1],[m1,p1]=GBRK[k];if(m<=m1)return p0+(p1-p0)*(m-m0)/(m1-m0);}return 100;};
const ICO={child:'<svg viewBox="0 0 24 24"><circle cx="12" cy="4" r="2.6"/><path d="M8.5 8h7l-1 7h-1.5l-.5 7h-2l-.5-7H8.5z"/></svg>',
  house:'<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7v9H3z"/><rect x="10" y="14" width="4" height="6" fill="#fff"/></svg>',
  bldg:'<svg viewBox="0 0 24 24"><path d="M6 2h12v20H6z"/><g fill="#fff"><rect x="8" y="4" width="3" height="2"/><rect x="13" y="4" width="3" height="2"/><rect x="8" y="8" width="3" height="2"/><rect x="13" y="8" width="3" height="2"/><rect x="8" y="12" width="3" height="2"/><rect x="13" y="12" width="3" height="2"/><rect x="8" y="16" width="3" height="2"/><rect x="13" y="16" width="3" height="2"/></g></svg>',
  ice:'<svg viewBox="0 0 24 24"><path d="M11 2h2v20h-2z"/><path d="M2 11h20v2H2z"/><path d="m4.9 3.5 15.6 15.6-1.4 1.4L3.5 4.9z"/><path d="m19.1 3.5 1.4 1.4L4.9 20.5l-1.4-1.4z"/></svg>'};
$('#gNums').innerHTML=[0,0.5,1,2,3,5,10,20,40,80].map(m=>`<span class="${m===0.5||m===3?'minor':''}" style="bottom:${mToPos(m)}%">${m}</span>`).join('');
$('#gIcons').innerHTML=[[1.45,'child','小學生'],[3,'house','一層樓'],[21,'bldg','七層樓'],[70,'ice','冰全部融化']].map(([m,k,t])=>`<span class="${k==='bldg'?'b':''}" style="bottom:${mToPos(m)}%">${ICO[k]}<em>${t}</em></span>`).join('');
function paintGauge(){const p=mToPos(rise),pe=mToPos(Math.min(80,eff()));
  $('#gWater').style.height=p+'%';const s=$('#gSurge');s.style.bottom=p+'%';s.style.height=(pe-p)+'%';
  $('#gThumb').style.bottom=p+'%';$('#gVal').textContent=fmtM(rise)+' m';
  const g=$('#gauge');g.setAttribute('aria-valuenow',rise.toFixed(2));g.setAttribute('aria-valuetext',`海平面上升 ${fmtM(rise)} 公尺${surge?'，加上暴潮 1 公尺':''}`);}
function setRise(m,src){rise=clamp(m,0,80);paintGauge();if(src!=='scen'&&src!=='play')markScenario(false);markAll();}
(function(){const body=$('#gBody');let on=false;
  const fromY=e=>{const r=body.getBoundingClientRect();const p=clamp((r.bottom-e.clientY)/r.height*100,0,100);let m=posToM(p);m=m<1?Math.round(m*20)/20:m<10?Math.round(m*10)/10:Math.round(m);setRise(m);};
  body.addEventListener('pointerdown',e=>{on=true;body.setPointerCapture(e.pointerId);stopPlay();fromY(e);});
  body.addEventListener('pointermove',e=>{if(on)fromY(e);});
  const up=()=>{on=false;};body.addEventListener('pointerup',up);body.addEventListener('pointercancel',up);
  $('#gauge').addEventListener('keydown',e=>{const st=rise<1?0.05:rise<10?0.5:2;let m=null;
    if(e.key==='ArrowUp'||e.key==='ArrowRight')m=rise+st;else if(e.key==='ArrowDown'||e.key==='ArrowLeft')m=rise-st;else if(e.key==='PageUp')m=posToM(Math.min(100,mToPos(rise)+10));else if(e.key==='PageDown')m=posToM(Math.max(0,mToPos(rise)-10));else if(e.key==='Home')m=0;else if(e.key==='End')m=80;
    if(m!=null){e.preventDefault();stopPlay();setRise(Math.round(m*100)/100);}});})();
$('#bmChk').addEventListener('change',e=>{BM.on=e.target.checked;lastT=-1;dirty.map=true;schedule();});
$('#surgeChk').addEventListener('change',e=>{surge=e.target.checked;$('.dsurge').classList.toggle('on',surge);paintGauge();markAll();});
$('#whySurge').addEventListener('click',()=>{const c=$('#surgeChk');c.checked=true;c.dispatchEvent(new Event('change'));$('#stage').scrollIntoView({behavior:'smooth'});});
// play: water rises from 0 to the current height
let playRAF=0;
function stopPlay(){if(playRAF){cancelAnimationFrame(playRAF);playRAF=0;markAll();$('#playBtn').classList.remove('playing');$('#playBtn span').textContent='播放漲潮';}}
$('#playBtn').addEventListener('click',()=>{if(playRAF){stopPlay();return;}
  const target=rise>0.05?rise:20,t0=performance.now(),dur=Math.max(2500,Math.min(6000,mToPos(target)*60)),p1=mToPos(target);
  $('#playBtn').classList.add('playing');$('#playBtn span').textContent='停止';
  const step=t=>{const f=Math.min(1,(t-t0)/dur);setRise(posToM(p1*f),'play');if(f<1)playRAF=requestAnimationFrame(step);else stopPlay();};playRAF=requestAnimationFrame(step);});

/* =========================================================
   scenarios
   ========================================================= */
const P2100=[[1.4,.28,.55],[1.8,.32,.62],[2.7,.44,.76],[3.6,.55,.90],[4.4,.63,1.01]];
const P2000=[[1.5,2,3],[2,2,6],[5,19,22]];
function interp(tab,t){if(t<=tab[0][0])return [tab[0][1],tab[0][2],t!==tab[0][0]];
  for(let k=1;k<tab.length;k++)if(t<=tab[k][0]){const a=tab[k-1],b=tab[k],f=(t-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,t!==b[0]];}
  const a=tab[tab.length-2],b=tab[tab.length-1],f=(t-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,true];}
const TEMPS=[1.5,2,2.5,3,3.5,4,4.5,5];
const tcol=t=>d3.interpolateRgb('#ffe7a8','#f0603c')((t-1.5)/3.5);
$('#temps').innerHTML=TEMPS.map(t=>`<button data-t="${t}" aria-pressed="false" style="background:${tcol(t)};${t>=4?'color:#fff':''}">${t}°C<small>${t===1.5?'努力減碳':t===2?'有減碳':t===3?'減得不夠':t===5?'不減碳':'&nbsp;'}</small></button>`).join('');
function likeText(m){return m<0.15?'還不到腳踝':m<0.35?'大約到小學生的小腿':m<0.6?'大約到小學生的膝蓋':m<0.95?'大約到小學生的大腿':m<1.25?'大約到小學生的胸口':m<1.7?'差不多一個小學生那麼高':m<3.6?'大約一層樓高':`大約 ${Math.round(m/3)} 層樓高`;}
function scenario(){
  $$('#temps [data-t]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.t===temp&&scenOn));
  $$('#hSeg [data-h]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===horizon));
  const [lo,hi,est]=interp(horizon==='2100'?P2100:P2000,temp),mid=(lo+hi)/2;
  $('#tRes').innerHTML=`<div class="rng">升溫 ${temp}°C，${horizon==='2100'?'到西元 2100 年':'大約 2000 年以後'}</div><div class="big">海平面上升約 <b>${fmtM(mid)}</b> 公尺</div><div class="rng">可能的範圍 ${fmtM(lo)}–${fmtM(hi)} 公尺${est?'（推估）':''}</div><div class="like">差不多${likeText(mid).replace(/^大約/,"")}</div>`;
  return mid;}
function markScenario(on){scenOn=on;$('#tRes').classList.toggle('off',!on);$$('#temps [data-t]').forEach(b=>b.setAttribute('aria-pressed',on&&+b.dataset.t===temp));}
$('#temps').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;stopPlay();temp=+b.dataset.t;scenOn=true;setRise(scenario(),'scen');markScenario(true);});
$('#hSeg').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;stopPlay();horizon=b.dataset.h;scenOn=true;setRise(scenario(),'scen');markScenario(true);});
$('#pastCards').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;stopPlay();setRise(+b.dataset.m);$('#stage').scrollIntoView({behavior:'smooth'});});

/* =========================================================
   places
   ========================================================= */
const PLACES={
 tn:[['海佃國小',120.2004,23.0277,'t',1],['臺南車站',120.2133,22.9971,'b'],['安平古堡',120.1603,23.0016,'l'],['七股鹽山',120.0880,23.1530,'l'],['麻豆',120.248,23.181,'r'],
     ['善化',120.297,23.132,'r'],['新化',120.3082,23.0352,'r'],['關廟',120.328,22.962,'r'],['左鎮',120.407,23.058,'r'],['玉井',120.4601,23.1238,'r'],['楠西',120.485,23.173,'r'],['新營',120.317,23.31,'r']],
 tw:[['臺北車站',121.517,25.048,'r'],['宜蘭市',121.753,24.757,'r'],['新竹市',120.97,24.80,'l'],['臺中車站',120.686,24.137,'r'],['鹿港',120.435,24.057,'l'],['北港',120.30,23.57,'l'],
     ['嘉義市',120.449,23.48,'r'],['臺南中西區',120.20,22.99,'l'],['高雄鹽埕',120.285,22.625,'l'],['屏東林邊',120.515,22.432,'l'],['花蓮市',121.60,23.98,'r'],['臺東市',121.15,22.75,'r'],['澎湖馬公',119.566,23.566,'r']]
};
const MOB3=new Set(['海佃國小','新化','玉井','臺北車站','臺中車站','臺南中西區','高雄鹽埕','花蓮市']);
const FRONT_KM=1.5;
function placeInfo(g,p){let i=cellOf(g,p[1],p[2]);if(i<0)return null;
  const cx=i%g.w,cy=(i-cx)/g.w,ky=g.cell_deg*111.32,kx=ky*Math.cos(p[2]*Math.PI/180),rx=Math.ceil(FRONT_KM/kx),ry=Math.ceil(FRONT_KM/ky);
  let did=g.d?g.d[i]:0;const ls=[];
  for(let y=Math.max(0,cy-ry);y<=Math.min(g.h-1,cy+ry);y++)for(let x=Math.max(0,cx-rx);x<=Math.min(g.w-1,cx+rx);x++){
    const dx=(x-cx)*kx,dy=(y-cy)*ky;if(dx*dx+dy*dy>FRONT_KM*FRONT_KM)continue;const j=y*g.w+x;ls.push(g.lev[j]);if(!did&&g.d&&g.d[j])did=g.d[j];}
  // "by the sea" only when a real stretch of water is near (at least 12% of the circle), so a river alone does not count
  ls.sort((a,b)=>a-b);const front=Math.min(g.lev[i],ls[Math.floor(ls.length*0.12)]);
  return {i,e:Math.max(0,ELEV[g.c[i]]),wet:g.lev[i],front,did};}
function pstatus(inf,T){return inf.wet<=T?'wet':inf.front===0?'coast':inf.front<=T?'front':'dry';}
const TAG={wet:'<span class="tag wet">被淹沒</span>',front:'<span class="tag front">海景第一排</span>',coast:'<span class="tag coast">本來就靠海</span>',dry:'<span class="tag dry">還在陸地上</span>'};
const atM=code=>fmtM(Math.max(0,ELEV[code])+0.5);

/* =========================================================
   2D map
   ========================================================= */
const pm=$('#paneMap'),cv=$('#map2'),cx=cv.getContext('2d');
let M=null; // per-region map state
const MV={S:1,Ox:0,Oy:0,s0:1,o0x:0,o0y:0,cw:0,ch:0};
let selD=0,lastT=-1,lastTs=-1,lastSel=-1;
function prepMap(){const g=G[region];const N=g.w*g.h;
  const off=document.createElement('canvas');off.width=g.w;off.height=g.h;const img=off.getContext('2d').createImageData(g.w,g.h);
  const base=new Uint8ClampedArray(N*3);for(let i=0;i<N;i++){const c=g.c[i];if(!c)continue;const col=landRGB(ELEV[c]),s=g.shade[i];base[i*3]=col[0]*s;base[i*3+1]=col[1]*s;base[i*3+2]=col[2]*s;}
  // district extents and land counts
  const bb=new Map();for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){const id=g.d[y*g.w+x];if(!id)continue;let b=bb.get(id);if(!b){b=[x,y,x,y,0];bb.set(id,b);}if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;b[4]++;}
  const offO=document.createElement('canvas');offO.width=g.w;offO.height=g.h;const imgO=offO.getContext('2d').createImageData(g.w,g.h);
  const offS=document.createElement('canvas');offS.width=g.w;offS.height=g.h;const imgS=offS.getContext('2d').createImageData(g.w,g.h);
  M={g,off,img,offO,imgO,offS,imgS,base,bb,info:PLACES[region].map(p=>({p,inf:placeInfo(g,p)})).filter(o=>o.inf)};
  $('#mLabs').innerHTML=M.info.map((o,k)=>`<div class="mlab ${o.p[3]}${o.p[4]?' school':''}" data-k="${k}"><i></i><span class="t">${o.p[0]}</span></div>`).join('');
  // county select
  const counties=[...new Set([...bb.keys()].map(id=>distName(id)[0]))];
  const list=region==='tn'?['臺南市']:counties.sort((a,b)=>a.localeCompare(b,'zh-Hant'));
  const sel=$('#dCounty');const prev=sel.value;sel.innerHTML=list.map(c=>`<option>${c}</option>`).join('');sel.value=list.includes(prev)?prev:'臺南市';sel.disabled=list.length<2;
  selD=0;lastT=-1;homeMap();
}
function sizeCanvas(c,box){const r=box.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);const W=Math.max(1,Math.round(r.width)),H=Math.max(1,Math.round(r.height));
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);}return [W,H,dpr];}
function homeMap(){if(!M)return;const [W,H]=sizeCanvas(cv,pm);const g=M.g,Wg=g.w*g.kx,Hg=g.h;
  const s0=Math.min(W/Wg,H/Hg);Object.assign(MV,{cw:W,ch:H,s0,S:s0,Ox:(W-Wg*s0)/2,Oy:(H-Hg*s0)/2});dirty.map=true;schedule();}
function clampMap(){const g=M.g,Wg=g.w*g.kx*MV.S,Hg=g.h*MV.S;
  MV.Ox=Wg<=MV.cw?(MV.cw-Wg)/2:clamp(MV.Ox,MV.cw-Wg,0);MV.Oy=Hg<=MV.ch?(MV.ch-Hg)/2:clamp(MV.Oy,MV.ch-Hg,0);}
const maxS=()=>MV.s0*(HR.meta?(region==='tn'?40:120):14);
function zoomMap(sx,sy,f){const nS=clamp(MV.S*f,MV.s0,maxS());f=nS/MV.S;MV.Ox=sx-(sx-MV.Ox)*f;MV.Oy=sy-(sy-MV.Oy)*f;MV.S=nS;clampMap();dirty.map=true;schedule();}
function flyMap(x0,y0,x1,y1){ // fit grid rect (cells) with margin, animated
  const g=M.g,wx0=x0*g.kx,wx1=(x1+1)*g.kx,wy0=y0,wy1=y1+1;const nS=clamp(Math.min(MV.cw/((wx1-wx0)*1.5),MV.ch/((wy1-wy0)*1.5)),MV.s0,maxS());
  const tO=[MV.cw/2-(wx0+wx1)/2*nS,MV.ch/2-(wy0+wy1)/2*nS];const from=[MV.S,MV.Ox,MV.Oy],t0=performance.now();
  const st=t=>{const f=Math.min(1,(t-t0)/650),e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2;
    const S=from[0]*Math.pow(nS/from[0],e);MV.S=S;
    // interpolate the centre so the move looks straight
    const c0=[(MV.cw/2-from[1])/from[0],(MV.ch/2-from[2])/from[0]],c1=[(MV.cw/2-tO[0])/nS,(MV.ch/2-tO[1])/nS];const c=[c0[0]+(c1[0]-c0[0])*e,c0[1]+(c1[1]-c0[1])*e];
    MV.Ox=MV.cw/2-c[0]*S;MV.Oy=MV.ch/2-c[1]*S;clampMap();dirty.map=true;renderMap();if(f<1)requestAnimationFrame(st);};requestAnimationFrame(st);}
let lastMode=-1;
function paintPixels(bm){const g=M.g,T=codeT(rise),Ts=codeT(eff()),mode=bm?1:0;
  const N=g.w*g.h,c=g.c,lev=g.lev,b=M.base,dd=g.d,w=g.w;
  if(T!==lastT||Ts!==lastTs||mode!==lastMode){lastT=T;lastTs=Ts;lastMode=mode;
    const d=bm?M.imgO.data:M.img.data;
    for(let i=0;i<N;i++){const o=i*4;const ci=c[i];
      if(!ci){if(bm){d[o+3]=0;continue;}d[o]=SEA[0];d[o+1]=SEA[1];d[o+2]=SEA[2];d[o+3]=255;}
      else if(lev[i]<=T){if(bm){d[o]=FLOOD[0];d[o+1]=FLOOD[1];d[o+2]=FLOOD[2];d[o+3]=150;}else{const s=.85+.15*g.shade[i];d[o]=FLOOD[0]*s;d[o+1]=FLOOD[1]*s;d[o+2]=FLOOD[2]*s;d[o+3]=255;}}
      else if(lev[i]<=Ts){if(bm){d[o]=SURGEC[0];d[o+1]=SURGEC[1];d[o+2]=SURGEC[2];d[o+3]=150;}else{const s=.85+.15*g.shade[i];d[o]=SURGEC[0]*s;d[o+1]=SURGEC[1]*s;d[o+2]=SURGEC[2]*s;d[o+3]=255;}}
      else if(bm){d[o+3]=0;}
      else{d[o]=b[i*3];d[o+1]=b[i*3+1];d[o+2]=b[i*3+2];d[o+3]=255;}}
    (bm?M.offO:M.off).getContext('2d').putImageData(bm?M.imgO:M.img,0,0);}
  if(selD!==lastSel){lastSel=selD;const d=M.imgS.data;d.fill(0);
    if(selD)for(let i=0;i<N;i++){if(dd[i]!==selD)continue;const x=i%w;if((x>0&&dd[i-1]!==selD)||(x<w-1&&dd[i+1]!==selD)||(i>=w&&dd[i-w]!==selD)||(i+w<N&&dd[i+w]!==selD)){const o=i*4;d[o]=SEL[0];d[o+1]=SEL[1];d[o+2]=SEL[2];d[o+3]=255;}}
    M.offS.getContext('2d').putImageData(M.imgS,0,0);}}

/* ---------- high-detail tiles (website only) ---------- */
const HR={meta:null,tiles:new Map(),load:new Set()};
if(/^https?:/.test(location.protocol))fetch('data/sealevel/hr/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{if(m&&m.tiles){HR.meta=m;HR.set=new Set(m.tiles.map(t=>t.join('_')));dirty.map=true;schedule();}}).catch(()=>{});
function hrTile(tx,ty){const k=tx+'_'+ty;let t=HR.tiles.get(k);if(t)return t;if(HR.load.has(k)||!HR.set.has(k))return null;HR.load.add(k);
  const im=new Image();im.onload=()=>{const n=HR.meta.tile,cv2=document.createElement('canvas');cv2.width=n;cv2.height=n;const x=cv2.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,n,n).data;
    const R=new Uint8Array(n*n),Gl=new Uint8Array(n*n),base=new Uint8ClampedArray(n*n*3);
    for(let i=0;i<n*n;i++){R[i]=d[i*4];Gl[i]=d[i*4+1];if(R[i]){const s=d[i*4+2]/255*0.8+0.4,col=landRGB(ELEV[R[i]]);base[i*3]=col[0]*s;base[i*3+1]=col[1]*s;base[i*3+2]=col[2]*s;}}
    const out=document.createElement('canvas');out.width=n;out.height=n;
    HR.tiles.set(k,{R,G:Gl,base,out,img:out.getContext('2d').createImageData(n,n),key:''});HR.load.delete(k);dirty.map=true;schedule();};
  im.onerror=()=>{HR.load.delete(k);HR.set.delete(k);};im.src=`data/sealevel/hr/${k}.png`;return null;}
function colorTile(t,bm){const T=codeT(rise),Ts=codeT(eff()),key=T+'|'+Ts+'|'+(bm?1:0);if(t.key===key)return;t.key=key;const d=t.img.data,n=t.R.length;
  for(let i=0;i<n;i++){const o=i*4,c=t.R[i],l=t.G[i];
    if(!c){if(bm)d[o+3]=0;else{d[o]=SEA[0];d[o+1]=SEA[1];d[o+2]=SEA[2];d[o+3]=255;}}
    else if(l<=T){d[o]=FLOOD[0];d[o+1]=FLOOD[1];d[o+2]=FLOOD[2];d[o+3]=bm?150:255;}
    else if(l<=Ts){d[o]=SURGEC[0];d[o+1]=SURGEC[1];d[o+2]=SURGEC[2];d[o+3]=bm?150:255;}
    else if(bm)d[o+3]=0;else{d[o]=t.base[i*3];d[o+1]=t.base[i*3+1];d[o+2]=t.base[i*3+2];d[o+3]=255;}}
  t.out.getContext('2d').putImageData(t.img,0,0);}
// lon/lat <-> screen for the current region
const toScr=(lon,lat)=>{const g=M.g;return [(lon-g.lon0)/g.cell_deg*g.kx*MV.S+MV.Ox,(g.lat1-lat)/g.cell_deg*MV.S+MV.Oy];};
const fromScr=(sx,sy)=>{const g=M.g;return [g.lon0+(sx-MV.Ox)/MV.S/g.kx*g.cell_deg,g.lat1-(sy-MV.Oy)/MV.S*g.cell_deg];};
function hrActive(){if(!HR.meta)return false;return MV.S/(M.g.cell_deg*3600)>=0.35;}
function drawHR(bm){const m=HR.meta,n=m.tile,cd=m.cell_deg;const a=fromScr(0,0),b=fromScr(MV.cw,MV.ch);
  const tx0=Math.max(0,Math.floor((a[0]-m.lon0)/cd/n)),tx1=Math.floor((b[0]-m.lon0)/cd/n),ty0=Math.max(0,Math.floor((m.lat1-a[1])/cd/n)),ty1=Math.floor((m.lat1-b[1])/cd/n);
  let miss=0;cx.imageSmoothingEnabled=MV.S/(M.g.cell_deg*3600)<3;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(!HR.set.has(tx+'_'+ty))continue;const t=hrTile(tx,ty);if(!t){miss++;continue;}colorTile(t,bm);
    const p=toScr(m.lon0+tx*n*cd,m.lat1-ty*n*cd),q=toScr(m.lon0+(tx+1)*n*cd,m.lat1-(ty+1)*n*cd);cx.drawImage(t.out,p[0],p[1],q[0]-p[0],q[1]-p[1]);}
  cx.imageSmoothingEnabled=true;return miss;}
function hrAt(lon,lat){if(!HR.meta)return null;const m=HR.meta,n=m.tile,x=Math.floor((lon-m.lon0)/m.cell_deg),y=Math.floor((m.lat1-lat)/m.cell_deg);
  const t=HR.tiles.get(Math.floor(x/n)+'_'+Math.floor(y/n));if(!t)return null;const i=(y%n)*n+(x%n);return {c:t.R[i],lev:t.G[i]};}

/* ---------- street basemap from NLSC (website only) ---------- */
const BM={on:true,ok:null,tiles:new Map()};
const bmWanted=()=>BM.on&&BM.ok!==false&&/^https?:/.test(location.protocol)&&MV.S/MV.s0>=2.5;
function drawBasemap(dpr){const a=fromScr(0,0),b=fromScr(MV.cw,MV.ch),g=M.g;const ppd=MV.S*g.kx/g.cell_deg*dpr;
  const z=clamp(Math.round(Math.log2(ppd*360/256)),7,19),Z=2**z;
  const tx=lon=>Math.floor((lon+180)/360*Z),ty=lat=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Z);};
  const lonOf=x=>x/Z*360-180,latOf=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/Z)))*180/Math.PI;
  for(let y=ty(a[1]);y<=ty(b[1]);y++)for(let x=tx(a[0]);x<=tx(b[0]);x++){const k=z+'/'+y+'/'+x;let im=BM.tiles.get(k);
    if(!im){im=new Image();im.onload=()=>{BM.ok=true;dirty.map=true;schedule();};im.onerror=()=>{if(BM.ok===null){BM.ok=false;dirty.map=true;schedule();}};im.src=`https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/${k}`;BM.tiles.set(k,im);if(BM.tiles.size>600)BM.tiles.delete(BM.tiles.keys().next().value);}
    if(im.complete&&im.naturalWidth){const p=toScr(lonOf(x),latOf(y)),q=toScr(lonOf(x+1),latOf(y+1));cx.drawImage(im,p[0],p[1],q[0]-p[0]+0.5,q[1]-p[1]+0.5);}}}
function renderMap(){if(!M)return;const [W,H,dpr]=sizeCanvas(cv,pm);if(W!==MV.cw||H!==MV.ch){const k=MV.S/MV.s0;homeMap();if(k>1.01)zoomMap(W/2,H/2,k);}
  const bm=bmWanted();paintPixels(bm);const g=M.g;cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle=bm?'#aad3df':'#1d5b86';cx.fillRect(0,0,W,H);
  cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
  if(bm)drawBasemap(dpr);
  const gw=g.w*g.kx*MV.S,gh=g.h*MV.S;
  if(hrActive()){cx.drawImage(bm?M.offO:M.off,MV.Ox,MV.Oy,gw,gh);drawHR(bm);}else cx.drawImage(bm?M.offO:M.off,MV.Ox,MV.Oy,gw,gh);
  if(selD)cx.drawImage(M.offS,MV.Ox,MV.Oy,gw,gh);
  $('#bmCredit').hidden=!(bm&&BM.ok);$('#detailTag').hidden=!hrActive();
  const T=codeT(eff());
  M.info.forEach((o,k)=>{const el=$(`#mLabs [data-k="${k}"]`);const wx=(o.p[1]-g.lon0)/g.cell_deg*g.kx,wy=(g.lat1-o.p[2])/g.cell_deg;
    const sx=wx*MV.S+MV.Ox,sy=wy*MV.S+MV.Oy;el.style.left=sx+'px';el.style.top=sy+'px';el.style.display=sx<-20||sy<-20||sx>W+20||sy>H+20?'none':'';
    const st=pstatus(o.inf,T);['wet','front','coast'].forEach(c=>el.classList.toggle(c,st===c));});
  if(popAt)placePop();
  dirty.map=false;}
// interaction
(function(){const P=new Map();let moved=false,pinch=null,downAt=null;
  pm.addEventListener('pointerdown',e=>{pm.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);moved=false;downAt=[e.clientX,e.clientY];
    if(P.size===2){const [a,b]=[...P.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
  pm.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const pr=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===1){if(Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>5)moved=true;if(moved){pm.classList.add('drag');MV.Ox+=e.clientX-pr[0];MV.Oy+=e.clientY-pr[1];clampMap();dirty.map=true;schedule();}}
    else if(P.size===2){moved=true;const [a,b]=[...P.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);const r=pm.getBoundingClientRect();
      if(pinch)zoomMap((a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top,d/pinch);pinch=d;}});
  const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);pm.classList.remove('drag');if(P.size<2)pinch=null;
    if(!moved&&P.size===0&&e.type==='pointerup'){const r=pm.getBoundingClientRect();clickMap(e.clientX-r.left,e.clientY-r.top);}};
  pm.addEventListener('pointerup',up);pm.addEventListener('pointercancel',up);
  pm.addEventListener('wheel',e=>{e.preventDefault();const r=pm.getBoundingClientRect();zoomMap(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*0.0016));},{passive:false});})();
let popAt=null;
function clickMap(sx,sy){const g=M.g;const wx=(sx-MV.Ox)/MV.S,wy=(sy-MV.Oy)/MV.S;const x=Math.floor(wx/g.kx),y=Math.floor(wy);
  if(x<0||y<0||x>=g.w||y>=g.h){$('#mPop').hidden=true;popAt=null;return;}
  popAt={x,y,ll:fromScr(sx,sy)};const i=y*g.w+x;if(g.c[i]&&g.d[i]){selD=g.d[i];showSide();}placePop();renderMap();}
function placePop(){const g=M.g,{x,y}=popAt,i=y*g.w+x,pop=$('#mPop');const T=codeT(eff());
  const ll=popAt.ll||[g.lon0+(x+.5)*g.cell_deg,g.lat1-(y+.5)*g.cell_deg],h=hrAt(ll[0],ll[1]);const c=h?h.c:g.c[i],lv=h?h.lev:g.lev[i];
  if(!c){pop.innerHTML='<b>這裡是海</b>';}
  else{const nm=distName(g.d[i]);const e=Math.max(0,ELEV[c]);const wet=lv<=T;
    pop.innerHTML=`<b>${nm?nm[0]+nm[1]:'陸地'}</b>海拔約 ${e<10?e.toFixed(1).replace(/\.0$/,''):Math.round(e)} 公尺<br>${wet?'<span style="color:#0b8fb0;font-weight:700">現在被淹沒了</span>':'還在陸地上'}　海平面升 ${atM(lv)} 公尺會淹到`;}
  pop.hidden=false;const [sx,sy]=toScr(ll[0],ll[1]);const pw=pop.offsetWidth,ph=pop.offsetHeight;
  pop.style.left=clamp(sx-pw/2,6,MV.cw-pw-6)+'px';pop.style.top=(sy-ph-14<6?sy+14:sy-ph-14)+'px';}

/* ---------- side panel (stats, districts, places) ---------- */
function distStats(g){const T=codeT(rise),Ts=codeT(eff()),N=g.w*g.h,L=new Uint32Array(SLD.length+1),W=new Uint32Array(SLD.length+1),Ws=new Uint32Array(SLD.length+1);
  const c=g.c,d=g.d,lev=g.lev;for(let i=0;i<N;i++){if(!c[i])continue;const id=d[i];L[id]++;if(lev[i]<=T)W[id]++;else if(lev[i]<=Ts)Ws[id]++;}return {L,W,Ws};}
let sideTab='dist';
function showSide(){if(!M)return;const g=M.g;const {L,W,Ws}=distStats(g);
  let land=0,wet=0,ws=0;for(let id=0;id<L.length;id++){land+=L[id];wet+=W[id];ws+=Ws[id];}
  const ca=(g.cell_deg*111.32)**2*g.kx,km=wet*ca,kms=(wet+ws)*ca,pc=wet/land*100;
  const f=v=>v<1&&v>0?v.toFixed(1):Math.round(v);
  $('#mStat').innerHTML=`<div><b>${Math.round(km).toLocaleString()}</b><span>平方公里被淹沒</span></div><div><b>${f(pc)}%</b><span>${region==='tw'?'臺灣陸地的比例':'這張地圖的陸地'}</span></div>`+(surge?`<div><b style="color:var(--typhoon)">${Math.round(kms).toLocaleString()}</b><span>加上暴潮會淹到</span></div>`:'')
    +(eff()>0&&eff()<3?'<p class="note" style="flex-basis:100%;margin-top:2px">海邊很多魚塭和鹽田本來就和海面差不多高，現在靠堤防擋住海水。這裡算的是沒有堤防的情形。</p>':'');
  // districts of the chosen county
  const county=$('#dCounty').value;const rows=[];
  for(const [id,b] of M.bb){const nm=distName(id);if(nm[0]!==county||!L[id])continue;rows.push({id,nm:nm[1],p:W[id]/L[id]*100,ps:Ws[id]/L[id]*100});}
  rows.sort((a,b)=>b.p-a.p||b.ps-a.ps||a.nm.localeCompare(b.nm,'zh-Hant'));
  $('#dList').innerHTML=rows.map(r=>`<button class="drow${r.id===selD?' sel':''}" data-id="${r.id}"><span>${r.nm}</span><span class="bar"><i style="width:${r.p}%"></i>${surge?`<i class="s" style="width:${r.ps}%"></i>`:''}</span><span class="pc">${r.p>0&&r.p<1?'<1':Math.round(r.p)}%</span></button>`).join('')||'<p class="note">這個縣市不在地圖範圍內。</p>';
  // places
  const T=codeT(eff());
  $('#pList').innerHTML=M.info.map((o,k)=>{const st=pstatus(o.inf,T),nm=distName(o.inf.did);
    const hint=o.inf.front===0?`現在就靠海，海平面升 ${atM(o.inf.wet)} 公尺會淹到`:`升 ${atM(o.inf.front)} 公尺變成海邊、升 ${atM(o.inf.wet)} 公尺會淹到`;
    return `<button class="prow" data-k="${k}"><span><span class="nm">${o.p[0]}</span><span class="ds">${nm?nm[0]+nm[1]+'，':''}海拔約 ${Math.round(o.inf.e)} 公尺</span><span class="hint">${hint}</span></span>${TAG[st]}</button>`;}).join('');
  dirty.side=false;}
$('#dCounty').addEventListener('change',()=>{selD=0;showSide();renderMap();});
$('#dList').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;selD=+b.dataset.id;const bx=M.bb.get(selD);showSide();
  if(view!=='map')switchView('map');flyMap(bx[0],bx[1],bx[2],bx[3]);});
$('#pList').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const o=M.info[+b.dataset.k];const g=M.g;const x=o.inf.i%g.w,y=(o.inf.i-x)/g.w;
  if(view!=='map')switchView('map');$$('#mLabs .mlab').forEach(l=>l.classList.toggle('hi',l.dataset.k===b.dataset.k));$$('#pList .prow').forEach(r=>r.classList.toggle('hi',r===b));
  const r=Math.round(6/(g.cell_deg*111.32));flyMap(x-r,y-r,x+r,y+r);popAt={x,y};});
$$('.tabs2 [data-t]').forEach(b=>b.addEventListener('click',()=>{sideTab=b.dataset.t;$$('.tabs2 [data-t]').forEach(x=>x.setAttribute('aria-selected',x===b));$('#tabDist').hidden=sideTab!=='dist';$('#tabPlace').hidden=sideTab!=='place';}));

/* =========================================================
   3D terrain
   ========================================================= */
const T3={};
function init3D(){const box=$('#pane3d');
  if(!window.THREE){box.innerHTML='<div class="no3d">立體地形需要載入 3D 繪圖工具，目前無法顯示，請改用平面地圖。</div>';return false;}
  let ren;try{ren=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});ren.setClearColor(0x000000,0);}catch(e){box.innerHTML='<div class="no3d">這個瀏覽器不支援立體繪圖（WebGL），請改用平面地圖。</div>';return false;}
  ren.setPixelRatio(Math.min(2,window.devicePixelRatio||1));box.appendChild(ren.domElement);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,0.5,4000);
  scene.add(new THREE.AmbientLight(0xffffff,0.55));const sun=new THREE.DirectionalLight(0xffffff,0.75);sun.position.set(-1,1.4,-0.8);scene.add(sun);
  Object.assign(T3,{ren,scene,cam,box,orbit:{th:-0.75,ph:0.95,r:1},mesh:null,labs:[],key:null});
  const P=new Map();let pinch=0;
  box.addEventListener('pointerdown',e=>{box.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const [a,b]=[...P.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
  box.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const pr=P.get(e.pointerId);
    if(P.size===1){T3.orbit.th-=(e.clientX-pr[0])*0.006;T3.orbit.ph=clamp(T3.orbit.ph-(e.clientY-pr[1])*0.005,0.15,1.45);}
    P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===2){const [a,b]=[...P.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)T3.orbit.r=clamp(T3.orbit.r*pinch/d,0.2,2.2);pinch=d;}
    draw3D();});
  const up=e=>{P.delete(e.pointerId);pinch=0;};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
  box.addEventListener('wheel',e=>{e.preventDefault();T3.orbit.r=clamp(T3.orbit.r*Math.exp(e.deltaY*0.001),0.2,2.2);draw3D();},{passive:false});
  return true;}
function build3D(){if(!T3.ren)return;const g=G[region];if(T3.key===region&&T3.mesh)return;T3.key=region;
  if(T3.mesh){T3.scene.remove(T3.mesh);T3.mesh.geometry.dispose();}
  const s=Math.ceil(Math.max(g.w,g.h)/340),nx=Math.floor((g.w-1)/s)+1,ny=Math.floor((g.h-1)/s)+1;
  const latC=(g.lat0+g.lat1)/2,lonC=(g.lon0+g.lon1)/2,kx=111.32*Math.cos(latC*Math.PI/180),ky=111.32,EX=region==='tn'?4:3;
  const pos=new Float32Array(nx*ny*3),col=new Float32Array(nx*ny*3),idx=new Uint32Array(nx*ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=j*nx+i;idx[v]=(j*s)*g.w+(i*s);pos[v*3]=(g.lon0+(i*s+.5)*g.cell_deg-lonC)*kx;pos[v*3+2]=-(g.lat1-(j*s+.5)*g.cell_deg-latC)*ky;}
  const tri=[];for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;tri.push(a,c,b,b,c,d);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(tri),1));
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));T3.scene.add(mesh);
  Object.assign(T3,{mesh,g,idx,EX,ext:Math.max(nx*s*g.cell_deg*kx,ny*s*g.cell_deg*ky),last:-1});
  T3.box.querySelectorAll('.lab3').forEach(e=>e.remove());
  T3.labs=PLACES[region].map(p=>{const el=document.createElement('div');el.className='lab3'+(MOB3.has(p[0])?' m':'');el.innerHTML=`<span>${p[0]}</span>`;T3.box.appendChild(el);
    return {p,el,ci:cellOf(g,p[1],p[2]),inf:placeInfo(g,p),x:(p[1]-lonC)*kx,z:-(p[2]-latC)*ky};});}
function update3D(){if(!T3.mesh)return;const {g,idx,EX}=T3,T=codeT(rise),Ts=codeT(eff()),key=T*1000+Ts;if(key===T3.last){draw3D();return;}T3.last=key;
  const pos=T3.mesh.geometry.attributes.position.array,col=T3.mesh.geometry.attributes.color.array,wl=rise*EX/1000,wls=eff()*EX/1000;
  for(let v=0;v<idx.length;v++){const ci=idx[v],c=g.c[ci];let y,rgb;
    if(!c){y=wl;rgb=SEA;}else if(g.lev[ci]<=T){y=wl;rgb=FLOOD;}else if(g.lev[ci]<=Ts){y=wls;rgb=SURGEC;}else{const e=Math.max(0,ELEV[c]);y=e*EX/1000;rgb=landRGB(e);}
    pos[v*3+1]=y;col[v*3]=rgb[0]/255;col[v*3+1]=rgb[1]/255;col[v*3+2]=rgb[2]/255;}
  const geo=T3.mesh.geometry;geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();
  T3.labs.forEach(o=>{const c=g.c[o.ci];const st=o.inf?pstatus(o.inf,Ts):'dry';o.y=(!c||g.lev[o.ci]<=Ts)?wls:Math.max(0,ELEV[c])*EX/1000;
    o.el.classList.toggle('wet',st==='wet');o.el.classList.toggle('front',st==='front');});
  draw3D();}
function draw3D(){if(!T3.ren||!T3.mesh||view!=='3d')return;const {ren,cam,box,orbit}=T3;const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
  ren.setSize(W,H,false);cam.aspect=W/H;const R=T3.ext*1.05*orbit.r*(W<H?1.45:1);
  cam.position.set(R*Math.sin(orbit.ph)*Math.sin(orbit.th),R*Math.cos(orbit.ph),R*Math.sin(orbit.ph)*Math.cos(orbit.th));cam.lookAt(0,0,0);cam.updateProjectionMatrix();ren.render(T3.scene,cam);
  const v=new THREE.Vector3();T3.labs.forEach(o=>{v.set(o.x,o.y,o.z).project(cam);const vis=v.z<1&&Math.abs(v.x)<0.9&&Math.abs(v.y)<0.95;o.el.style.display=vis?'':'none';o.el.style.left=((v.x+1)/2*W)+'px';o.el.style.top=((1-v.y)/2*H)+'px';});}

/* =========================================================
   world (globe / flat map)
   ========================================================= */
const gpane=$('#paneWorld'),gc=$('#gCanvas'),gx=gc.getContext('2d');
let gRot=[-121,-23.7],gZoom=1,gPan=[0,0],gCol=null,gLastKey=-1;
const HOT=[['臺灣',121,23.7],['上海與長江口',121.5,31.2],['孟加拉',90.3,23.7],['越南湄公河',105.8,10],['荷蘭',5.3,52.2],['埃及尼羅河',31,30.8],['美國佛羅里達',-81.5,27.8],['亞馬遜河口',-50,-1]];
$('#gHot').innerHTML=HOT.map((h,k)=>`<button class="chip" data-k="${k}">${h[0]}</button>`).join('');
function gColors(){const g=G.world,T=codeT(rise),Ts=codeT(eff()),key=T*1000+Ts;if(key===gLastKey)return;gLastKey=key;const N=g.w*g.h;if(!gCol)gCol=new Uint32Array(N);
  const pk=a=>(255<<24)|(a[2]<<16)|(a[1]<<8)|a[0];const sea=pk([18,60,92]),fl=pk(FLOOD),sg=pk(SURGEC);
  for(let i=0;i<N;i++){const c=g.c[i];gCol[i]=!c?sea:g.lev[i]<=T?fl:g.lev[i]<=Ts?sg:g.landCol[i];}}
function gProj(W,H){if(wmode==='3d')return d3.geoOrthographic().rotate(gRot).translate([W/2,H/2]).scale((Math.min(W,H)/2-8)*gZoom).clipAngle(90);
  const p=d3.geoNaturalEarth1().rotate([-150,0]).fitExtent([[6,6],[W-6,H-6]],{type:'Sphere'});const s=p.scale(),t=p.translate();
  return p.scale(s*gZoom).translate([W/2+(t[0]-W/2)*gZoom+gPan[0],H/2+(t[1]-H/2)*gZoom+gPan[1]]);}
let gLow=false;
function drawWorld(low){if(!G.world)return;gColors();const r=gpane.getBoundingClientRect();const W=Math.max(1,Math.round(r.width)),H=Math.max(1,Math.round(r.height));
  const q=low?2:1,w=Math.ceil(W/q),h=Math.ceil(H/q);gc.width=w;gc.height=h;
  const pr=gProj(w,h),img=gx.createImageData(w,h),u=new Uint32Array(img.data.buffer),R=(Math.min(w,h)/2-8/q)*gZoom,R2=R*R;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(wmode==='3d'){const dx=x+.5-w/2,dy=y+.5-h/2;if(dx*dx+dy*dy>R2)continue;}
    const ll=pr.invert([x+.5,y+.5]);if(!ll||ll[0]!==ll[0])continue;
    if(wmode==='2d'){const p=pr(ll);if(!p||Math.abs(p[0]-x-.5)>1||Math.abs(p[1]-y-.5)>1)continue;}
    let ix=Math.floor((ll[0]+180)*3);ix=((ix%1080)+1080)%1080;const iy=clamp(Math.floor((90-ll[1])*3),0,539);u[y*w+x]=gCol[iy*1080+ix];}
  gx.putImageData(img,0,0);
  if(wmode==='3d'){gx.beginPath();gx.arc(w/2,h/2,R,0,2*Math.PI);gx.strokeStyle='rgba(160,210,235,.6)';gx.lineWidth=1.5/q;gx.stroke();}
  dirty.world=false;}
function worldSide(){const g=G.world,T=codeT(rise),Ts=codeT(eff());let a=0,as=0;const k=111.32/3;
  for(let y=0;y<g.h;y++){const cl=Math.cos((90-(y+.5)/3)*Math.PI/180);let n=0,ns=0;for(let x=0;x<g.w;x++){const i=y*g.w+x;if(!g.c[i])continue;if(g.lev[i]<=T)n++;else if(g.lev[i]<=Ts)ns++;}a+=n*k*k*cl;as+=ns*k*k*cl;}
  const big=v=>v<1e4?Math.round(v/100)*100:Math.round(v/1e4)+' 萬';
  $('#gStat').innerHTML=`<div><b>${big(a)}</b><span>平方公里的陸地被淹沒（估計）</span></div><div><b>${(a/36197).toFixed(a<36197*10?1:0)}</b><span>個臺灣那麼大</span></div>`;
  const e=eff();
  $('#gNote').innerHTML=e<5?'海平面上升不到 5 公尺時，大部分被淹沒的海邊地區都比世界地圖上的一格還小，看起來變化不大。可以放大到孟加拉或荷蘭，或把水位尺拉高到 20 公尺以上比較看看。'
    :e<30?'低平的大河口最先被淹沒，例如孟加拉、越南湄公河、上海和荷蘭。這些地方住了很多人，許多人得搬家。':'海平面升高幾十公尺，很多海邊的大城市都會消失，世界地圖的海岸線也會變得很不一樣。';}
(function(){const P=new Map();let pinch=0,dragging=false;
  gpane.addEventListener('pointerdown',e=>{gpane.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const [a,b]=[...P.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
  gpane.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const pr=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);dragging=true;
    if(P.size===1){const dx=e.clientX-pr[0],dy=e.clientY-pr[1];
      if(wmode==='3d'){const k=180/((Math.min(gpane.clientWidth,gpane.clientHeight)/2)*gZoom*Math.PI);gRot=[gRot[0]+dx*k,clamp(gRot[1]-dy*k,-85,85)];}else{gPan=[gPan[0]+dx,gPan[1]+dy];}}
    else if(P.size===2){const [a,b]=[...P.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)gZoom=clamp(gZoom*d/pinch,1,12);pinch=d;}
    drawWorld(true);});
  const up=e=>{P.delete(e.pointerId);pinch=0;if(dragging&&!P.size){dragging=false;drawWorld(false);}};gpane.addEventListener('pointerup',up);gpane.addEventListener('pointercancel',up);
  let wt=0;gpane.addEventListener('wheel',e=>{e.preventDefault();gZoom=clamp(gZoom*Math.exp(-e.deltaY*0.0016),1,12);if(gZoom===1)gPan=[0,0];drawWorld(true);clearTimeout(wt);wt=setTimeout(()=>drawWorld(false),180);},{passive:false});})();
function flyGlobe(lon,lat,z){if(wmode!=='3d'){wmode='3d';syncWChips();}const f=gRot.slice(),t=[-lon,-lat],z0=gZoom,ip=d3.interpolate(f,t),t0=performance.now();
  const st=n=>{const k=Math.min(1,(n-t0)/900),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;gRot=ip(e);gZoom=z0+(z-z0)*e;drawWorld(k<1);if(k<1)requestAnimationFrame(st);};requestAnimationFrame(st);}
$('#gHot').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const h=HOT[+b.dataset.k];flyGlobe(h[1],h[2],3.2);});
function syncWChips(){$$('#wChips [data-w]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.w===wmode));}
$('#wChips').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;wmode=b.dataset.w;gZoom=1;gPan=[0,0];syncWChips();drawWorld(false);});

/* =========================================================
   view switching, zoom buttons, render loop
   ========================================================= */
const LEG={map:'<span><i style="background:#1d5b86"></i>海</span><span><i style="background:#0fb5d6"></i>被淹沒</span><span class="lg-s"><i style="background:#ff8a5c"></i>暴潮時會淹到</span><span><i class="dot" style="background:#ffd23f"></i>變成海邊</span><span><i class="dot" style="background:#fff;border-color:#1d5b86"></i>本來就靠海</span>',
  '3d':'<span><i style="background:#1d5b86"></i>海</span><span><i style="background:#0fb5d6"></i>被淹沒</span><span class="lg-s"><i style="background:#ff8a5c"></i>暴潮時會淹到</span>',
  world:'<span><i style="background:#123c5c"></i>海</span><span><i style="background:#0fb5d6"></i>被淹沒</span><span class="lg-s"><i style="background:#ff8a5c"></i>暴潮時會淹到</span>'};
const HINT={map:'滾輪或兩指縮放 · 拖曳移動 · 點一下看高度',"3d":'拖曳轉動 · 滾輪或兩指縮放',world:'拖曳轉動 · 滾輪或兩指縮放'};
function switchView(v){view=v;$$('#vTabs [data-v]').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));
  $('#paneMap').hidden=v!=='map';$('#pane3d').hidden=v!=='3d';$('#paneWorld').hidden=v!=='world';
  $('#rChips').style.display=v==='world'?'none':'';$('#bmLab').style.display=v==='map'?'':'none';$('#wChips').style.display=v!=='world'?'none':'';$('#sideMap').hidden=v==='world';$('#sideWorld').hidden=v!=='world';
  $('#vHint').textContent=HINT[v];$('#vHint').style.opacity=1;clearTimeout(switchView.t);switchView.t=setTimeout(()=>$('#vHint').style.opacity=0,5000);
  if(v==='3d'&&!T3.ren&&ok3===null)ok3=init3D();
  markAll();}
let ok3=null;
$('#vTabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)pickView(b.dataset.v);});
function pickView(v){waitFor(v==='world'?[need('world')]:v==='3d'?[need(region),needThree()]:[need(region)],()=>switchView(v),()=>pickView(v));}
$('#rChips').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b||b.dataset.r===region)return;pickRegion(b.dataset.r);});
function pickRegion(r){waitFor([need(r)],()=>{region=r;$$('#rChips [data-r]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.r===r));popAt=null;$('#mPop').hidden=true;prepMap();markAll();},()=>pickRegion(r));}
$('#zIn').addEventListener('click',()=>zoomBy(1.6));$('#zOut').addEventListener('click',()=>zoomBy(1/1.6));
$('#zHome').addEventListener('click',()=>{if(view==='map'){selD=0;popAt=null;$('#mPop').hidden=true;homeMap();dirty.side=true;schedule();}else if(view==='3d'){Object.assign(T3.orbit,{th:-0.75,ph:0.95,r:1});draw3D();}else{gZoom=1;gPan=[0,0];if(wmode==='3d')flyGlobe(121,23.7,1);else drawWorld(false);}});
function zoomBy(f){if(view==='map')zoomMap(MV.cw/2,MV.ch/2,f);else if(view==='3d'){T3.orbit.r=clamp(T3.orbit.r/f,0.2,2.2);draw3D();}else{gZoom=clamp(gZoom*f,1,12);if(gZoom===1)gPan=[0,0];drawWorld(false);}}
let sideT=0;
function renderActive(){
  $('#vLegend').innerHTML=LEG[view];$('#vLegend .lg-s').style.display=surge?'':'none';
  if(view==='map'&&M){renderMap();}
  else if(view==='3d'&&T3.ren){build3D();update3D();}
  else if(view==='world'){drawWorld(!!playRAF);}
  const now=performance.now();
  if(!playRAF||now-sideT>150){sideT=now;if(view==='world')worldSide();else showSide();}
}
new ResizeObserver(()=>{if(view==='map'&&M)renderMap();else if(view==='3d')draw3D();else drawWorld(false);}).observe($('#viewer'));

/* ---------- start ---------- */
function start(){waitFor([need('tn')],()=>{
  prepMap();
  rise=scenario();paintGauge();markScenario(true);switchView('map');
  setTimeout(()=>{$('#vHint').style.opacity=0;},6000);
  document.body.dataset.ready='1';
},start);}
start();
})();

(function(){const H='https://geo.twranger.com/';const hd=document.querySelector('header.top');if(!hd)return;const k=hd.querySelector('.kicker'),h=hd.querySelector('h1');if(!k||!h||k.closest('a'))return;
  const a=document.createElement('a');a.href=H;a.className='home-link';a.setAttribute('aria-label','回到海佃地圖首頁：'+h.textContent);k.parentNode.insertBefore(a,k);a.appendChild(k);a.appendChild(h);})();
