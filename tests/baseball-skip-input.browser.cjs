#!/usr/bin/env node
'use strict';
// 轉場時按空白鍵／點畫面只會略過，不會投出一球（2026-12-14）
// 用法：在專案根目錄先跑 `python3 -m http.server 8000`，再跑 `node tests/baseball-skip-input.browser.cjs`
// 需要 Playwright（npm i -g playwright 並安裝 chromium）。
const { chromium } = require('playwright');
const URL = process.env.BB_URL || 'http://localhost:8000/baseball.html';

function pitchCount(page) {
  return page.evaluate(() => {
    const { game } = window.__bbDebug.getState();
    return [game.teams.home, game.teams.away].reduce((n, t) => n + t.pitcherStats.reduce((m, p) => m + (p.pitches || 0), 0), 0);
  });
}
function introState(page) {
  return page.evaluate(() => { const { st } = window.__bbDebug.getState(); return { phase: st.phase, intro: st.batterIntroT, meter: st.pitchMeterActive, swingT: st.swingAnimT }; });
}
async function waitIntro(page) {
  await page.waitForFunction(() => { const s = window.__bbDebug && window.__bbDebug.getState(); return s && s.game && s.st.batterIntroT > 0.6 && s.st.phase !== 'intro'; }, null, { timeout: 60000 });
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let failed = 0;
  const check = (ok, msg) => { console.log(`${ok ? '[PASS]' : '[FAIL]'} ${msg}`); if (!ok) failed++; };

  await page.goto(URL, { waitUntil: 'load' });
  // 預設就是「一個人」模式：我們先守（投球）
  await page.waitForFunction(() => window.__bbDebug && window.__bbDebug.getDb && window.__bbDebug.getDb());
  await page.click('#bbStartBtn');
  await page.waitForFunction(() => { const s = window.__bbDebug.getState(); return s.game && s.st.phase === 'intro'; }, null, { timeout: 60000 });
  await page.evaluate(() => window.__bbDebug.skipIntro());

  // 1. 我們投球：名牌顯示時按空白鍵
  await waitIntro(page);
  let before = await pitchCount(page);
  await page.keyboard.down('Space'); await page.waitForTimeout(400); await page.keyboard.up('Space');
  await page.waitForTimeout(1500);
  let s = await introState(page);
  check(s.intro === 0, '空白鍵：打者名牌已略過');
  check((await pitchCount(page)) === before && !s.meter && s.phase === 'ready', '空白鍵：沒有投出球，也沒有開始集氣');

  // 2. 略過後再按一次才投球
  await page.keyboard.down('Space'); await page.waitForTimeout(350); await page.keyboard.up('Space');
  await page.waitForFunction((b) => { const { st } = window.__bbDebug.getState(); return st.phase !== 'ready'; }, before, { timeout: 10000 }).then(() => check(true, '略過後再按一次：照常投球'), () => check(false, '略過後再按一次：照常投球'));

  // 3. 名牌顯示時點畫面（等下一位打者要投好幾球，這裡直接把名牌計時打開）
  await page.waitForFunction(() => window.__bbDebug.getState().st.phase === 'ready', null, { timeout: 90000 }).catch(async (err) => {
    console.log('等不到 ready，目前狀態：', await page.evaluate(() => { const { st, game } = window.__bbDebug.getState(); return { phase: st.phase, paused: st.paused, finished: game.finished, outs: game.outs, inning: game.inning, half: game.half, replay: !!(window.BBReplay && window.BBReplay.isPlaying && window.BBReplay.isPlaying()) }; }));
    throw err;
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.__bbDebug.getState().st.batterIntroT = 2.0; });
  before = await pitchCount(page);
  const box = await page.locator('#bbStage').boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45);
  await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up();
  await page.waitForTimeout(1500);
  s = await introState(page);
  check(s.intro === 0 && (await pitchCount(page)) === before && !s.meter && s.phase === 'ready', '點畫面：只略過名牌，沒有投球');

  check(errors.length === 0, `主控台沒有錯誤${errors.length ? '：' + errors[0] : ''}`);
  await browser.close();
  console.log(failed ? `${failed} 項失敗` : '全部通過');
  process.exit(failed ? 1 : 0);
})();
