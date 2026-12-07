/* 資料來源統一放在頁面最下面。在 present.js 後面、各頁程式前面引入（2026-12-07，見 CLAUDE.md「資料來源」）。
   1. 頁面上寫在段落旁邊的出處（SEL 列的元素）會被收走，搬到最下面的「資料來源」。
   2. 卡片、互動裡用程式產生的出處，請改成在初始化時呼叫 window.cite(元素或 section id, '出處 html')，
      不要再畫在卡片上。整頁共用的出處清單（例如 json 裡的 sources）用 window.cite('*', …)：
      已經列在某個段落下的不會重複，其他的放在最後「其他用到的資料」。
   依段落（第四單元依「章」）分組，同一組裡相同的出處只列一次。 */
(function(){
  'use strict';
  var SEL='.src-line,p.src,a.src,.tl span.s,.sides span.s';
  var PRE=/^\s*(?:(?:史料|考古)紀錄\s*[｜|。]\s*)?(?:(?:[^：<]{0,8}出處[^：<]{0,4}|資料來源|資料)：\s*)?/;
  var groups=[],byKey={},box=null,list=null;

  function groupOf(el){
    if(typeof el==='string')el=document.getElementById(el)||document.querySelector(el);
    if(!el)return {key:'_',title:'其他'};
    var chap=el.closest&&el.closest('.chap');
    if(chap){var t=chap.querySelector('.chap-t');return {key:'c:'+chap.id,title:t?t.textContent.trim():'',node:chap}}
    var sec=el.closest&&el.closest('section');
    if(sec){var h=sec.querySelector('h2');return {key:'s:'+(sec.id||groups.length),title:h?h.textContent.trim():'',node:sec}}
    return {key:'_',title:'其他'};
  }
  function norm(h){return h.replace(/<[^>]+>/g,'').replace(/\s+/g,'').replace(/[。；;]$/,'')}
  var pool={title:'其他用到的資料',items:[],seen:{}};
  function add(where,html){
    html=String(html||'').replace(PRE,'').trim();if(!html)return;
    var g=where==='*'?null:groupOf(where),G=g?byKey[g.key]:pool;
    if(!g){splitTop(html).forEach(function(part){var k=norm(part);if(k&&!pool.seen[k]){pool.seen[k]=1;pool.items.push(part)}});if(box)render();return}
    if(!G){G=byKey[g.key]={title:g.title,node:g.node,items:[],seen:{}};groups.push(G);
      groups.sort(function(a,b){if(!a.node||!b.node)return 0;return a.node.compareDocumentPosition(b.node)&4?-1:1})}
    // 一個出處字串裡用「；」分開的，拆成一項一項
    splitTop(html).forEach(function(part){
      part=part.replace(/^[^<>：]{1,10}：(?=<a)/,'');
      var k=norm(part);if(!k||G.seen[k])return;G.seen[k]=1;G.items.push(part);
    });
    if(box)render();
  }
  // 只在最外層（不在 <a> 或括號裡）的「；」切開
  function splitTop(h){
    var out=[],cur='',depth=0,inTag=false,inA=0;
    for(var i=0;i<h.length;i++){
      var c=h[i];
      if(c==='<'){inTag=true;if(/^<a[\s>]/i.test(h.slice(i,i+3)))inA++;else if(/^<\/a>/i.test(h.slice(i,i+4)))inA--;}
      if(!inTag){if(c==='（'||c==='(')depth++;else if(c==='）'||c===')')depth--;}
      if(c==='>')inTag=false;
      if(!inTag&&!inA&&depth<=0&&(c==='；'||c===';')){out.push(cur.trim());cur='';continue}
      cur+=c;
    }
    if(cur.trim())out.push(cur.trim().replace(/[。]$/,''));
    return out.map(function(s){return s.replace(/[。]$/,'')});
  }
  // 同一本書、沒有連結的出處併成一項：周婉窈《少年臺灣史》第二篇 1、2、4；第三篇 8
  function mergeBooks(items){
    var out=[],books={};
    items.forEach(function(x){
      var m=!/<a\s/i.test(x)&&x.match(/^([^《<]{0,8}《[^》]+》)(.*)$/);
      if(!m){out.push(x);return}
      var key=m[1],b=books[key];
      if(!b){b=books[key]={pian:{},order:[],misc:[]};out.push(b);b.key=key}
      var rest=m[2].replace(/（[^）]*）|\([^)]*\)|([0-9])〈[^〉]*〉/g,'$1').trim(),pre='';
      rest.split(/[、,，]/).forEach(function(t){
        t=t.trim();if(!t)return;
        var p=t.match(/^(第.+?篇)\s*(.*)$/);
        if(p){pre=p[1];t=p[2]}
        if(pre&&t){if(!b.pian[pre]){b.pian[pre]=[];b.order.push(pre)}if(b.pian[pre].indexOf(t)<0)b.pian[pre].push(t)}
        else if(pre&&!b.pian[pre]){b.pian[pre]=[];b.order.push(pre)}
        else if(t&&b.misc.indexOf(t)<0)b.misc.push(t);
      });
    });
    return out.map(function(x){
      if(typeof x==='string')return x;
      var parts=x.order.map(function(p){
        var ns=x.pian[p],rg=ns.filter(function(n){return /[–\-]/.test(n)}).map(function(n){return n.split(/[–\-]/).map(Number)});
        ns=ns.filter(function(n){var v=Number(n);return isNaN(v)||!rg.some(function(r){return v>=r[0]&&v<=r[1]})});
        ns.sort(function(a,c){var x=parseInt(a),y=parseInt(c);return isNaN(x)||isNaN(y)?0:x-y});
        return p+(ns.length?(/^〈/.test(ns[0])?'':' ')+ns.join('、'):'')});
      if(x.misc.length)parts.push(x.misc.join('、'));
      return x.key+parts.join('；');
    });
  }
  function render(){
    var all={};groups.forEach(function(G){for(var k in G.seen)all[k]=1});
    var rest=pool.items.filter(function(x){return !all[norm(x)]});
    var gs=rest.length?groups.concat([{title:groups.length?pool.title:'',items:rest}]):groups;
    if(!gs.length){box.hidden=true;return}
    box.hidden=false;
    list.innerHTML=gs.map(function(G){
      return '<div class="refs-g">'+(G.title?'<h3>'+G.title.replace(/</g,'&lt;')+'</h3>':'')+
        '<ul>'+mergeBooks(G.items).map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul></div>';
    }).join('');
  }
  function collect(root){
    (root||document).querySelectorAll(SEL).forEach(function(el){
      if(el.closest('#refs'))return;
      // 內容還沒由程式填好（例如 <span data-src> 還是空的），等那支程式填好再呼叫 cite.collect()
      if([].some.call(el.querySelectorAll('[data-src]'),function(x){return !x.innerHTML}))return;
      var h=el.innerHTML;
      if(el.tagName==='A'){var c=el.cloneNode(true);c.removeAttribute('class');c.textContent=c.textContent.replace(PRE,'');h=c.outerHTML}
      add(el,h);el.remove();
    });
  }
  window.cite=function(where,html){
    if(Array.isArray(html))html.forEach(function(h){add(where,h)});else add(where,html);
  };
  window.cite.collect=collect;

  function build(){
    collect();
    var main=document.querySelector('main')||document.body;
    box=document.createElement('section');box.className='refs';box.id='refs';
    box.innerHTML='<div class="wrap"><h2>資料來源</h2><p class="refs-note">這一頁用到的書、網站和史料，照段落排列。</p><div class="refs-list"></div></div>';
    if(main.tagName==='MAIN')main.after(box);else main.appendChild(box);
    list=box.querySelector('.refs-list');
    render();
    // 有些卡片是點了才由程式畫出來，裡面若還有出處，也收到最下面（只看新加入的節點，沒有就不做事）
    new MutationObserver(function(recs){
      recs.forEach(function(r){r.addedNodes.forEach(function(n){
        if(n.nodeType!==1)return;
        if(n.matches(SEL)){if(n.isConnected){add(n,n.innerHTML);n.remove()}}
        else if(n.querySelector(SEL))collect(n);
      })});
    }).observe(main,{childList:true,subtree:true});
    var rail=document.querySelector('nav.rail .wrap, #rail');
    if(rail&&!rail.querySelector('a[href="#refs"]')){
      var a=rail.querySelector('a');
      if(a){var n=a.cloneNode(false);n.removeAttribute('class');n.removeAttribute('aria-current');n.href='#refs';n.textContent='資料來源';rail.appendChild(n)}
    }
  }
  // 這支程式要放在各頁自己的程式「前面」載入（defer），window.cite 才會先準備好；
  // 收集和畫出清單等到 DOMContentLoaded，所有 defer 的程式都跑完以後。
  var built=false;function once(){if(!built){built=true;build()}}
  if(document.readyState==='complete')once();else{document.addEventListener('DOMContentLoaded',once);window.addEventListener('load',once)}
})();
