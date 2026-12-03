const Atlas=(()=>{
  const iconPaths={
    map:'M3 5l5-2 7 3 6-2v15l-6 2-7-3-5 2zM8 3v15m7-12v15',
    play:'M7 4l12 8-12 8z',pause:'M8 5v14m8-14v14',
    prev:'m14 6-6 6 6 6',next:'m10 6 6 6-6 6',book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zm9 1v15',
    unfold:'m5 9 7 7 7-7',inspect:'M15 15l6 6M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0'
  };
  function icon(key){return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+iconPaths[key]+'"/></svg>';}
  function make(id,{area,key,controls='',extra='',reading=''}) {
    const host=document.querySelector('#'+id+' .plate');
    host.innerHTML=`<div class="mapbox"><div class="map-strip"><b>${icon('map')}${area}</b><span>${key}</span></div><div class="field"><svg class="map-svg" id="map-${id}" role="img" aria-label="${area}"></svg></div></div>
      <div class="instrument">${controls}</div><div class="readout" aria-live="polite" aria-atomic="true"></div>${extra}
      ${reading?'<details class="reading"><summary>'+icon('book')+'延伸閱讀'+icon('unfold')+'</summary><div>'+reading+'</div></details>':''}`;
    const svg=host.querySelector('.map-svg'), field=svg.parentElement;
    let render=()=>{}, last='';
    const paint=()=>{if(svg.clientWidth>0) render();};
    window.addEventListener('atlasrelief',paint);
    new ResizeObserver(()=>{const size=svg.clientWidth+'x'+svg.clientHeight;if(size!==last){last=size;paint();}}).observe(svg);
    function caption(tag,title,body,source){
      host.querySelector('.readout').innerHTML=`<div><p class="datum">${tag}</p><h3>${title}</h3></div><div><p>${body}</p><p class="src">出處：${source}</p></div>`;
    }
    return {host,svg,field,caption,paint,onDraw(fn){render=fn;paint();},find:s=>host.querySelector(s)};
  }
  function choices(root,names,select,initial=0) {
    const buttons=names.map((name,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=name;
      b.addEventListener('click',()=>select(i));root.append(b);return b;
    });
    function set(i){buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}
    set(initial);return set;
  }
  function trackMarkup(label){return `<div class="transport"><button class="play" type="button"></button><label class="track"><span>${label}</span><input type="range" aria-label="${label}"></label><output></output></div>`;}
  // Playback stops when a chapter leaves the screen or a user starts exploring.
  function transport(plate,{min,max,start=min,format=String,change,label='播放',interval=1500,advance=v=>v+1}){
    const input=plate.find('.track input'),out=plate.find('.transport output'),b=plate.find('.play');
    let timer=null,value=start;
    function stop(){clearInterval(timer);timer=null;b.innerHTML=icon('play')+label;b.setAttribute('aria-pressed','false');}
    function set(v){value=Math.min(max,Math.max(min,v));input.value=value;input.setAttribute('aria-valuetext',format(value));out.textContent=format(value);change(value);}
    input.min=min;input.max=max;input.step=1;input.addEventListener('input',()=>{stop();set(+input.value);});
    b.onclick=()=>{if(timer){stop();return;}if(value===max)set(min);
      b.innerHTML=icon('pause')+'暫停';b.setAttribute('aria-pressed','true');
      timer=setInterval(()=>{set(advance(value));if(value===max)stop();},interval);};
    new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop();}).observe(plate.host);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    stop();set(start);
    return v=>{stop();set(v);};
  }
  const shelf=(title,body,source)=>`<h3>${title}</h3><p>${body}</p><p class="src">出處：${source}</p>`;
  const book='周婉窈《少年臺灣史》第二篇 ';
  const links=[...document.querySelectorAll('#rail a')],sections=links.map(a=>document.querySelector(a.hash));
  let pending=false;
  function locate(){
    pending=false;
    let current=0;
    sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.38)current=i;});
    links.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    const nav=links[current].parentElement,a=links[current],ar=a.getBoundingClientRect(),nr=nav.getBoundingClientRect();
    if((ar.right>nr.right||ar.left<nr.left)&&!nav.matches(':focus-within'))nav.scrollLeft+=ar.left-nr.left-(nr.width-ar.width)/2;
  }
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(locate);}}, {passive:true});
  locate();
  return {icon,make,choices,transport,trackMarkup,shelf,book};
})();
