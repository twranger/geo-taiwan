/* Drawn in screen coordinates so lettering keeps its size at every breakpoint. */
const Cartography = (() => {
  const sea = '#123440', land = '#82968b', ink = '#15333c';
  const gold = '#f5c367', white = '#fbf6e5', mint = '#a4dfc8';
  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.append(n);
    return n;
  };
  function word(parent, x, y, value, attrs = {}) {
    const n = node('text', {x,y,...attrs},parent);
    n.textContent = value;
    return n;
  }
  // Index separate islands. Closed rings are retained for holes and coastlines.
  const collections = {};
  // Decode the site's own elevation grid. The light falls from the northwest.
  // Preserve the finer vector shoreline by clipping the shaded sheet to land.
  const terrainSheets={};
  function shadeGrid(key,file){
    const elevation=new Image();
    elevation.onload=()=>{
    const canvas=document.createElement('canvas');
    canvas.width=elevation.width;canvas.height=elevation.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(elevation,0,0);
    const {width:w,height:h}=canvas, pixels=ctx.getImageData(0,0,w,h);
    const z=new Float32Array(w*h);
    for(let i=0;i<z.length;i++){
      const c=pixels.data[i*4];
      z[i]=c<=201?Math.max(0,(c-1)/2):100+(c-201)*75;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x, height=z[i];
      const dx=z[y*w+Math.min(w-1,x+1)]-z[y*w+Math.max(0,x-1)];
      const dy=z[Math.min(h-1,y+1)*w+x]-z[Math.max(0,y-1)*w+x];
      const shade=Math.min(42,Math.max(-42,(dx+dy)*(key==='world'?.034:1.8)));
      const ridge=Math.min(1,Math.sqrt(height/3700));
      const base=[126+ridge*71,150+ridge*46,134+ridge*45];
      const ocean=key==='villages'&&pixels.data[i*4]===0;
      for(let k=0;k<3;k++)pixels.data[i*4+k]=ocean?[18,52,64][k]:base[k]+shade;
      pixels.data[i*4+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    canvas.toBlob(blob=>{
      if(!blob)return;
      terrainSheets[key]=URL.createObjectURL(blob);
      window.dispatchEvent(new Event('atlasrelief'));
    },'image/png');
    };
    elevation.src=file;
  }
  shadeGrid('world','data/sealevel/world.png');
  shadeGrid('villages','data/sealevel/tn.png');
  function shapes(key) {
    if (collections[key]) return collections[key];
    const polygons = LANDS[key].flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
    return collections[key] = polygons.map(poly => {
      let west=Infinity, east=-Infinity, north=-Infinity, south=Infinity;
      const d = poly.map(ring => ring.map(([x,y],i) => {
        west=Math.min(west,x); east=Math.max(east,x); north=Math.max(north,y); south=Math.min(south,y);
        return (i?'L':'M')+x+' '+(-y);
      }).join('')+'Z').join('');
      return {west,east,south,north,d};
    });
  }
  const tickStep = (span,n) => [0.01,0.02,0.05,0.1,0.25,0.5,1,2,5,10,20,30,45,60].find(v=>v>=span/n)||90;
  const degree = v => Number(Math.abs(v).toFixed(2))+'°';
  function chart(svg, region, options={}) {
    const w=svg.clientWidth||780, h=svg.clientHeight||360;
    const [west,east,south,north]=region;
    const middle=(north+south)/2, cos=Math.cos(middle*Math.PI/180);
    const padX=options.padX??(w<600?22:55), padY=options.padY??32;
    let sy=Math.min((w-2*padX)/((east-west)*cos),(h-2*padY)/(north-south));
    if(options.local){
      const r=RELIEF.tjOld, cx=(west+east)/2;
      sy=Math.max(sy,w/(2*cos*Math.min(cx-r.lon0,r.lon1-cx)),h/(2*Math.min(middle-r.lat0,r.lat1-middle)));
    }
    const sx=sy*cos;
    const ox=w/2-(west+east)/2*sx, oy=h/2+middle*sy;
    const P=([x,y])=>[ox+x*sx,oy-y*sy];
    const edges=[-ox/sx,(w-ox)/sx,(oy-h)/sy,oy/sy];
    svg.replaceChildren();
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    const defs=node('defs',{},svg), id=svg.id;
    const hatch=node('pattern',{id:id+'-hatch',patternUnits:'userSpaceOnUse',width:6,height:6},defs);
    node('path',{d:'M-2 2L2 -2M0 6L6 0M4 8L8 4',stroke:'#163b40','stroke-width':0.6,opacity:0.32},hatch);
    node('rect',{width:w,height:h,fill:options.local?'#abc9d4':sea},svg);
    const geo=node('g',{},svg);
    function imageMap(key,parent=geo) {
      const r=key==='villages'&&terrainSheets.villages?{lon0:120,lon1:120.8,lat0:22.8,lat1:23.45,src:terrainSheets.villages}:RELIEF[key]||RELIEF.tw;
      const [x,y]=P([r.lon0,r.lat1]);
      const attrs={x,y,width:(r.lon1-r.lon0)*sx,height:(r.lat1-r.lat0)*sy,preserveAspectRatio:'none'};
      const base=node('image',{...attrs,href:r.src},parent);
      if(key==='tjOld')node('image',{...attrs,href:'assets/unit4/harbor.svg'},parent);
      return base;
    }
    if (!options.local) {
      const step=tickStep(edges[1]-edges[0],w/140), dy=tickStep(edges[3]-edges[2],h/85);
      const grid=node('g',{class:'graticule'},geo);
      for(let x=Math.ceil(edges[0]/step)*step;x<=edges[1];x+=step) {
        const px=P([x,0])[0];node('path',{d:`M${px} 0V${h}`},grid);
        if(px>30&&px<w-72) word(svg,px+4,17,degree(x)+(x>=0?' E':' W'),{class:'coord'});
      }
      for(let y=Math.ceil(edges[2]/dy)*dy;y<=edges[3];y+=dy) {
        const py=P([0,y])[1];node('path',{d:`M0 ${py}H${w}`},grid);
      }
      const d=shapes(options.world?'world':'ea').filter(p=>p.east>=edges[0]&&p.west<=edges[1]&&p.north>=edges[2]&&p.south<=edges[3]).map(p=>p.d).join('');
      const contour=node('path',{id:id+'-coast',d,transform:`translate(${ox} ${oy}) scale(${sx} ${sy})`,'vector-effect':'non-scaling-stroke'},defs);
      const coast=(width,color,fill='none')=>node('use',{href:'#'+contour.id,fill,stroke:color,'stroke-width':width,'stroke-linejoin':'round'},geo);
      coast(12,'#244956');coast(7,'#365962');coast(3,'#658189');coast(0.9,'#cbd7c0',land);
      const clip=node('clipPath',{id:id+'-land'},defs);
      node('use',{href:'#'+contour.id},clip);
      if(terrainSheets.world){
        const [x,y]=P([-180,90]);
        node('image',{href:terrainSheets.world,x,y,width:360*sx,height:180*sy,preserveAspectRatio:'none','clip-path':'url(#'+id+'-land)'},geo);
      }
      node('rect',{width:w,height:h,fill:'url(#'+id+'-hatch)',opacity:.45,'clip-path':'url(#'+id+'-land)'},geo);
      if(options.relief) imageMap(options.relief===true?'tw':options.relief);
    }
    const overlay=node('g',{},svg), features=node('g',{},svg), labels=node('g',{},svg);
    const busy=[], requested=[];
    function reservation(x,y,width,height) {busy.push([x,y,x+width,y+height]);}
    function mark(coords,name,style={}) {
      const [x,y]=P(coords);
      if(x<0||x>w||y<0||y>h) return;
      const color=style.color||gold, r=style.small?3.5:5.5;
      const g=node('g',{transform:`translate(${x} ${y})`,class:style.active?'active-pin':''},features);
      if(style.active) node('circle',{r:13,fill:'none',stroke:color,'stroke-width':1.5},g);
      if(style.shape==='village') node('path',{d:'M0 -5.5L5 4H-5Z',fill:mint,stroke:ink,'stroke-width':1.4},g);
      else if(style.shape==='fort') node('path',{d:'M-6 -5H-3V-3H-1V-5H1V-3H3V-5H6V6H-6Z',fill:color,stroke:ink,'stroke-width':1.4},g);
      else node('circle',{r,fill:style.active?color:ink,stroke:style.active?ink:color,'stroke-width':2},g);
      if(style.action){
        const target=node('circle',{r:22,fill:'transparent',cursor:'pointer'},g);
        target.addEventListener('click',style.action);
      }
      if(name) requested.push({x,y,name,style});
    }
    function settleLabels() {
      requested.sort((a,b)=>(b.style.priority||0)-(a.style.priority||0));
      for(const {x,y,name,style} of requested) {
        const size=w<520?13:16, width=Array.from(name).reduce((s,c)=>s+(c.charCodeAt(0)>255?size:size*.63),0)+9;
        const hText=size+6;
        const base=[[12,-9],[-width-12,-9],[12,16],[-width-12,16],[-width/2,-18],[-width/2,30]];
        const candidates=style.offset?[style.offset,...base]:base;
        let chosen;
        for(const [dx,dy] of [...candidates,...[36,-36,58,-58,78,-78].flatMap(off=>[[14,off],[-width-14,off]])]) {
          const l=Math.min(Math.max(6,x+dx),w-width-6), bottom=Math.max(hText+5,Math.min(h-6,y+dy+4));
          const box=[l,bottom-hText,l+width,bottom];
          if(!busy.some(b=>box[0]<b[2]+3&&box[2]>b[0]-3&&box[1]<b[3]+2&&box[3]>b[1]-2)) {chosen=box;break;}
        }
        if(!chosen) continue;
        busy.push(chosen);
        const [l,t,r,b]=chosen, px=Math.max(l+3,Math.min(r-3,x)),py=Math.max(t,Math.min(b,y));
        if(Math.hypot(px-x,py-y)>13) node('path',{d:`M${x} ${y}L${px} ${py}`,fill:'none',stroke:options.local?ink:'#b9cac2','stroke-width':1},labels);
        word(labels,l+4,b-4,name,{class:'map-label'+(options.local?' on-paper':''),'font-size':size,fill:options.local?ink:white});
      }
    }
    function path(coords,attrs={},parent=overlay) {
      return node('path',{d:coords.map((c,i)=>(i?'L':'M')+P(c).map(v=>v.toFixed(2)).join(' ')).join(''),...attrs},parent);
    }
    function route(coords,active=true,fresh=active) {
      if(coords.length<2) return;
      const attrs={fill:'none','stroke-linecap':'round','stroke-linejoin':'round'};
      path(coords,{...attrs,stroke:ink,'stroke-width':active?5:2,opacity:.65});
      const n=path(coords,{...attrs,stroke:active?gold:'#d0d7c6','stroke-width':active?3:1.6,'stroke-dasharray':active?'none':'4 6'});
      if(active) {
        if(fresh){n.setAttribute('pathLength',1); n.setAttribute('class','draw-route');}
        const [x1,y1]=P(coords.at(-2)),[x2,y2]=P(coords.at(-1));
        const x=x1+(x2-x1)*.65,y=y1+(y2-y1)*.65;
        node('path',{d:'M-6 -4L4 0 -6 4',transform:`translate(${x} ${y}) rotate(${Math.atan2(y2-y1,x2-x1)*180/Math.PI})`,fill:'none',stroke:gold,'stroke-width':2.2},overlay);
      }
      return n;
    }
    function water(coords,name,onLand=false) {
      const [x,y]=P(coords); if(x<45||x>w-45||y<32||y>h-24) return;
      word(geo,x,y,name,{class:onLand?'land-name':'water-name','text-anchor':'middle'});
    }
    if(!options.local) {
      const cx=w-25,cy=43;reservation(cx-13,5,26,60);
      const compass=node('g',{transform:`translate(${cx} ${cy})`},svg);
      word(compass,0,-19,'N',{class:'coord','text-anchor':'middle'});
      node('path',{d:'M0 -13L5 9 0 5 -5 9Z',fill:'#d2ddcf',stroke:ink},compass);
      node('path',{d:'M0 -13V5L-5 9Z',fill:'#749395'},compass);
    }
    return {w,h,P,svg,geo,defs,overlay,features,labels,mark,path,water,route,settleLabels,imageMap,reservation};
  }
  return {chart,node,word,gold,ink,white,mint};
})();
