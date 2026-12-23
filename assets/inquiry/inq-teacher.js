/* inquiry.html 專題探究五步驟：「給老師」那一段（三種上課做法、給學生的連結、AI 教練通行碼、清除全部）。 */
(function () {
  'use strict';
  var Inq = window.Inq, C = Inq.C, D = Inq.D, h = Inq.h;
  function S() { return Inq.state; }
  var link = { withTopic: false, pack: '' }; /* 換做法會重畫這一段，選好的連結內容要留著 */

  function teacher() {
    var root = Inq.clear(document.getElementById('bT'));
    var out = Inq.field({ label: '給學生的連結', value: '', max: 4000, hint: '學生打開連結，會先看到你帶來的設定，按「套用」才會生效。連結裡只有做法、題目和子題，沒有學生的資料。' });
    out.input.readOnly = true;
    function drawLink() {
      var s = S(), o = { mode: s.mode };
      if (link.pack) o.pack = link.pack;
      else if (link.withTopic) { o.topic = s.topic.trim(); o.subs = s.subs.map(function (x) { return x.title.trim(); }).filter(Boolean); }
      var v = Inq.makeLink(o); if (out.input.value !== v) out.input.value = v;
    }
    Inq.onChangeStep('T', drawLink);
    var pinField = Inq.field({ label: '課堂通行碼', value: S().pin, max: 40, hint: '沒有填，就只用內建的提問。填了以後，按「教練提問」「反方提問」時，這一步寫的題目、子題和筆記會送到 AI 服務；班級、組別和座號不會送出去。',
      oninput: function (v) { S().pin = v.trim(); Inq.touch(); } });
    pinField.input.setAttribute('autocapitalize', 'off'); pinField.input.setAttribute('spellcheck', 'false');
    Inq.add(root, [
      h('h3.first', null, '這一次上課做到哪裡'),
      h('p.iq-p', null, '完整做一個專題要很多節課。課不夠的時候，可以只做前面，或從中間開始。'),
      Inq.radios({ label: '選一種做法', cls: 'stack', value: S().mode, options: D.MODES.map(function (m) { return { id: m.id, n: m.n + '：' + m.d }; }),
        onchange: function (v) { S().mode = v; Inq.saveNow(); Inq.renderAll(); Inq.toast('已換成「' + Inq.mode().n + '」'); var r = document.querySelector('#bT input[type=radio]:checked'); if (r) r.focus(); } }),
      h('h3', null, '讓全班用同一種做法'),
      h('p.iq-p', null, '這個網頁沒有伺服器，每台平板各存各的。要讓全班一樣，就把下面的連結貼給學生（或做成 QR 碼）。'),
      h('div.iq-form', null,
        Inq.select({ label: '要不要連題目一起給？', value: link.pack ? 'pack:' + link.pack : link.withTopic ? 'mine' : '', options: [{ id: '', n: '只給做法，題目讓學生自己想' }, { id: 'mine', n: '給這台裝置上現在的題目和子題' }].concat(D.PACKS.map(function (p) { return { id: 'pack:' + p.id, n: '給資料包「' + p.n + '」（題目、子題和 ' + p.srcs.length + ' 筆資料）' }; })),
          onchange: function (v) { link.withTopic = v === 'mine'; link.pack = v.indexOf('pack:') === 0 ? v.slice(5) : ''; drawLink(); } }),
        out,
        h('div.iq-row', null, Inq.btn('iq-btn', '複製連結', 'copy', function () {
          out.input.select();
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.input.value).then(function () { Inq.toast('已複製連結'); }, function () { Inq.toast('請手動複製上面的連結。'); });
          else { var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } Inq.toast(ok ? '已複製連結' : '請手動複製上面的連結。'); }
        }))),
      h('p.iq-hint', null, '資料包只給標題和網址。重點、星等、理由都要學生自己讀了再填。'),
      h('h3', null, 'AI 教練（預設沒有開）'),
      h('p.iq-p', null, '這一頁不靠 AI 就能完整使用：教練和反方的問題是依學生填的內容，用固定規則挑出來的。'),
      h('p.iq-p', null, '如果學校另外設定了 AI 教練（要自己申請金鑰、會產生費用，做法寫在專案的 docs/inquiry.md），老師上課時把通行碼告訴學生，填在這裡就會改用 AI 提問。AI 只會提問，不會代寫，也只看學生自己貼的資料。連不上或通行碼不對時，會自動用回內建的提問。'),
      h('div.iq-form', null, pinField),
      h('h3', null, '學生的資料存在哪裡'),
      h('p.iq-p', null, '只存在這台裝置的瀏覽器裡，沒有上傳，換一台裝置看不到。共用平板時，下課前請學生先列印或下載學習單，再按下面的按鈕清掉。'),
      h('div.iq-row', null, Inq.confirmBtn('iq-btn danger', '清除這台裝置上的全部內容', 'trash', '清掉就救不回來，再按一次才清除', function () { Inq.wipe(); Inq.toast('已經清除'); document.getElementById('s1').scrollIntoView(); }))
    ]);
    drawLink();
  }
  Inq.onRender(teacher);
})();
