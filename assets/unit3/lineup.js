/* 阿美族棒球先發名單的切換（unit3.html #amis-baseball） */
(() => {
  const controls = document.querySelector('#amisLineupControls');
  const table = document.querySelector('#amisLineups');
  const buttons = [...controls.querySelectorAll('button')];
  const columns = [...table.querySelectorAll('[data-team]')];

  function showLineup(view) {
    table.dataset.lineup = view;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.lineupView === view));
    }
    for (const cell of columns) cell.hidden = view !== 'both' && cell.dataset.team !== view;
  }

  controls.addEventListener('click', event => {
    const selected = event.target.closest('button[data-lineup-view]');
    if (selected) showLineup(selected.dataset.lineupView);
  });
  showLineup(matchMedia('(max-width: 700px)').matches ? 'first' : 'both');
  controls.hidden = false;
})();
