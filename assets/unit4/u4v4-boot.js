/* 第四單元 v4 啟動程式：寫入各幕出處、啟動段落導覽列與就緒旗標 */
(function () {
  'use strict';
  if (window.U4D) {
    ['s1', 's2', 's3', 's4', 's5', 's6', 's7'].forEach(k => {
      const node = document.getElementById(k + 'Src');
      if (node && window.U4D[k] && window.U4D[k].srcHtml) {
        node.innerHTML = window.U4D[k].srcHtml;
      }
    });
  }
  if (window.U4 && window.U4.initRailSpy) {
    window.U4.initRailSpy();
  }
  document.body.dataset.ready = '1';
})();
