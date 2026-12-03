/* 第四單元小測驗：一次一題（2026-12-03 互動重做）。
   原本十張一樣的卡片排滿整頁；改成一次一題、選了馬上看解析、按「下一題」往下走，最後看自己哪幾題要再想想。
   用法和 u4-common.js 的 quiz() 一樣：kQuiz(box, scoreEl, QZ) 回傳「重新作答」的函式。 */
function kQuiz(box,scoreEl,QZ){
  const ICO={ok:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5 8.5 14.5 15.5 6"/></svg>',no:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>'};
  const L='ABCD';const st={};let cur=0,done=false;
  box.classList.add('kq');
  const score=()=>{const n=Object.keys(st).length,c=Object.values(st).filter(x=>x.ok).length;scoreEl.textContent=n?`答對 ${c} / ${QZ.length}`:'';return c};
  function dots(){return `<ol class="kq-dots" aria-label="題目">${QZ.map((z,i)=>{const s=st[i];const cls=(i===cur&&!done?'cur ':'')+(s?(s.ok?'ok':'no'):'');
    return `<li><button type="button" data-go="${i}" class="${cls}" aria-label="第 ${i+1} 題${s?(s.ok?'，答對':'，答錯'):''}"${i===cur&&!done?' aria-current="step"':''}>${s?ICO[s.ok?'ok':'no']:i+1}</button></li>`}).join('')}</ol>`}
  function draw(focus){
    if(done){const c=score(),miss=QZ.map((z,i)=>i).filter(i=>!st[i].ok);
      box.innerHTML=dots()+`<div class="kq-card kq-end"><h3 tabindex="-1">${QZ.length} 題答對 ${c} 題</h3>
        <p>${miss.length?'下面這幾題可以再看一次解析：':'全部答對！每一題的解析都可以點上面的題號再看一次。'}</p>
        ${miss.length?`<ul class="kq-miss">${miss.map(i=>`<li><button type="button" data-go="${i}"><span>第 ${i+1} 題</span>${QZ[i].q}</button></li>`).join('')}</ul>`:''}
        <div class="kq-ctl"><button type="button" class="k-go" data-again>重新作答</button></div></div>`;
    }else{
      const z=QZ[cur],s=st[cur];
      box.innerHTML=dots()+`<div class="kq-card"><p class="kq-n">第 ${cur+1} 題，共 ${QZ.length} 題</p><h3 id="kqQ" tabindex="-1">${z.q}</h3>
        <div class="kq-opts" role="group" aria-labelledby="kqQ">${z.o.map((o,j)=>{const cls=s?(j===z.a?'right':j===s.j?'wrong':'dim'):'';
          return `<button type="button" data-j="${j}" class="${cls}" ${s?'disabled':''}><span class="kq-l">${s&&j===z.a?ICO.ok:s&&j===s.j?ICO.no:L[j]}</span><span>${o}</span></button>`}).join('')}</div>
        <div class="kq-fb" aria-live="polite">${s?`<p class="${s.ok?'ok':'no'}"><b>${s.ok?'答對了！':'再想想。'}</b>${z.e}</p>`:''}</div>
        <div class="kq-ctl">${s?`<button type="button" class="k-go" data-next>${Object.keys(st).length===QZ.length?'看看我答對幾題':cur<QZ.length-1?'下一題':'回到還沒做的題目'}</button>`:'<p class="kq-hint">選一個答案。</p>'}</div></div>`;
    }
    score();
    if(focus){const f=box.querySelector(focus);if(f)f.focus({preventScroll:true})}
  }
  box.addEventListener('click',e=>{
    const g=e.target.closest('[data-go]');if(g){cur=+g.dataset.go;done=false;draw('.kq-card h3');return}
    if(e.target.closest('[data-again]')){for(const k in st)delete st[k];cur=0;done=false;draw('.kq-opts button');return}
    if(e.target.closest('[data-next]')){if(Object.keys(st).length===QZ.length){done=true;draw('.kq-end h3');return}
      let n=cur+1;for(let k=0;k<QZ.length;k++){const i=(cur+1+k)%QZ.length;if(!st[i]){n=i;break}}cur=n;draw('.kq-opts button');return}
    const b=e.target.closest('.kq-opts [data-j]');if(!b||st[cur])return;const j=+b.dataset.j;st[cur]={j,ok:j===QZ[cur].a};draw('[data-next]');
  });
  draw();
  return ()=>{for(const k in st)delete st[k];cur=0;done=false;draw();};
}
