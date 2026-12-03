(()=>{
  const questions=[
    ['歐洲商人為什麼想自己到亞洲買香料？',['香料轉手很多次，價格越來越高','歐洲人已經不需要香料','亞洲商人都不搭船'],0,'從摩鹿加群島到威尼斯，每一次轉手都要算進運費、稅金和商人的收入。','before'],
    ['1624 年，荷蘭人離開澎湖後，在哪裡建立據點？',['雞籠','大員','長崎'],1,'他們來到大員，就是今天臺南安平一帶。','seen'],
    ['1664 年，大員由鄭氏政權管理。同一年雞籠發生了什麼事？',['西班牙人第一次抵達','島上的村社都消失了','荷蘭人回來建立據點'],2,'荷蘭人 1664 年回到雞籠，到 1668 年離開。南北港口可以由不同的人管理。','rulers'],
    ['帳本上某年的蔗糖欄空白，可以怎麼解讀？',['那一年沒有留下數字','那一年一定沒有做糖','那一年的糖最多'],0,'缺少紀錄時，不能把空白當成零。','trade'],
    ['鄭成功的船隊怎麼通過很淺的鹿耳門？',['船全部換成小舟','趁大潮漲潮時通過','等河流帶來泥沙'],1,'1661 年 4 月 30 日是農曆四月初一，船隊趁著漲潮進入台江內海。','siege'],
    ['哪個地方留下的是傳說？',['鄭成功經過澎湖','鄭成功在赤崁設立承天府','烏龜精變成龜山島'],2,'龜山島是一座火山島。人們用故事解釋它的形狀，目前的紀錄顯示鄭成功沒有去過宜蘭。','legend'],
    ['海佃國小所在的位置，四百年前是什麼？',['熱蘭遮城裡的一條街','台江內海的一片水域','七鯤身上的一座山'],1,'今天的安南區當時還是一片內海，河流帶來的泥沙逐漸堆積成陸地。','taijiang']
  ];
  const host=document.querySelector('#questions');
  let current=0,answers=[];
  function draw(focus=false){
    const [q,options,right,why,link]=questions[current],chosen=answers[current],done=chosen!==undefined;
    const score=answers.filter((a,i)=>a===questions[i][2]).length;
    host.innerHTML=`<p class="datum">第 ${current+1} 題 / 共 ${questions.length} 題</p>
      <h3 tabindex="-1">${q}</h3><div class="answers">${options.map((o,j)=>`<button type="button" data-answer="${j}" ${done?'disabled':''} class="${done&&j===right?'correct':done&&j===chosen?'wrong':''}">${o}${done&&j===right?'（正解）':''}</button>`).join('')}</div>
      <div class="feedback" tabindex="-1" aria-live="polite">${done?`<b>${chosen===right?'答對了。':'再讀一下線索。'}</b>${why} <a href="#${link}">回地圖查證</a>`:''}</div>
      <div class="quiz-actions">${current?'<button type="button" data-prev>上一題</button>':''}
      ${done&&current<questions.length-1?'<button type="button" data-next class="primary">下一題</button>':''}
      ${current===questions.length-1&&done?`<b>答對 ${score} / ${questions.length} 題</b><button type="button" data-reset>重新作答</button>`:''}</div>`;
    if(focus)host.querySelector('h3').focus({preventScroll:true});
  }
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-answer')){answers[current]=+b.dataset.answer;draw();host.querySelector('.feedback').focus({preventScroll:true});return;}
    if(b.hasAttribute('data-prev'))current--;
    if(b.hasAttribute('data-next'))current++;
    if(b.hasAttribute('data-reset')){current=0;answers=[];}
    draw(true);
  });
  draw();document.body.dataset.ready='1';
})();

// Previous editions and companion pages link directly into the chapter activities.
(()=>{
  const former={
    powers:['before','.new-route'],seaban:['before','details'],
    merchants:['seen','details'],hub:['seen'],
    forts:['rulers','.stations button:nth-child(2)'],'c3-sha':['rulers'],'c3-pop':['rulers','details'],'c3-kuo':['rulers','details'],
    deer:['trade','details'],deerskin:['trade','.switcher button:first-child'],'c4-data':['trade','.switcher button:last-child'],'c4-after':['trade','details'],
    luermen:['siege','.stations button:first-child'],treaty:['siege','.stations button:nth-last-child(2)'],
    words:['legend','.switcher button:last-child'],sources:['legend','details'],timewalk:['siege'],
    renames:['taijiang','details'],names:['taijiang','details']
  };
  function follow(){
    const entry=former[location.hash.slice(1)];
    if(!Array.isArray(entry))return;
    const [id,selector]=entry,section=document.getElementById(id),target=selector&&section.querySelector(selector);
    if(target?.tagName==='DETAILS')target.open=true;
    else if(target&&target.getAttribute('aria-pressed')!=='true')target.click();
    requestAnimationFrame(()=>((target?.tagName==='DETAILS'?target:section)).scrollIntoView({block:'start'}));
  }
  addEventListener('hashchange',follow);follow();
})();
