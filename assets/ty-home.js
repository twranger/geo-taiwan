/* 點我家，看颱風中心經過幾次（index.html #tyHome）
   以及水庫蓄水率連到海佃「一滴雨的旅行」的連結（#resTrip）。
   資料都來自 index.html 主程式交出來的 window.GeoHub（颱風路徑 STORMS、臺灣外框 TWD_F）。
   全部在這台裝置上算；「用我的位置」的座標不送出、不寫進網址。 */
(function () {
  'use strict';
  const H = window.GeoHub;
  if (!H || !window.d3) return;
  const $ = s => document.querySelector(s);

  /* ---------- 水庫 → 一滴雨的旅行 ---------- */
  (function resTrip() {
    const a = $('#resTrip'), nm = $('#resTripName');
    if (!a) return;
    const code = {};
    Object.entries(H.RES_POS).forEach(([id, v]) => { code[v[3]] = id; });
    let last = null;
    function sync() {
      const n = H.resSel();
      if (n === last || !code[n]) return;
      last = n;
      a.href = 'https://sound.twranger.com/rain-trip.html?res=' + code[n];
      nm.textContent = n;
    }
    ['#resRows', '#resPick', '#resmap'].forEach(s => {
      const el = $(s);
      if (el) el.addEventListener('click', () => setTimeout(sync, 0));
    });
    sync();
  })();

  /* ---------- 點我家，看颱風中心經過幾次 ---------- */
  const svgEl = $('#tyhMap');
  if (!svgEl) return;
  const R = 50; // 公里
  const PLACES = [
    ['臺北', 121.517, 25.047], ['宜蘭', 121.753, 24.757], ['新竹', 120.968, 24.804],
    ['臺中', 120.684, 24.138], ['花蓮', 121.604, 23.976], ['嘉義', 120.449, 23.480],
    ['臺南', 120.205, 22.997], ['臺東', 121.146, 22.756], ['高雄', 120.302, 22.627],
    ['恆春', 120.745, 22.002]
  ];
  const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
  const W = 360, Hh = 460;
  const svg = d3.select(svgEl);
  const proj = d3.geoMercator().fitExtent([[18, 14], [W - 18, Hh - 14]],
    { type: 'MultiPoint', coordinates: [[119.9, 21.85], [122.05, 25.35]] });
  const path = d3.geoPath(proj);
  const line = d3.line();
  svg.append('rect').attr('width', W).attr('height', Hh).attr('fill', 'var(--sea)');
  svg.append('path').datum(H.TWD_F).attr('class', 'rs-land').attr('d', path);
  (H.ISL_F || []).forEach(o => svg.append('path').datum(o.f).attr('class', 'rs-land').attr('d', path));
  const gTrk = svg.append('g');
  const gHome = svg.append('g').style('display', 'none');
  const circle = gHome.append('circle').attr('class', 'tyh-ring');
  gHome.append('circle').attr('r', 5).attr('class', 'tyh-pin');

  // 把每條路徑的斷點分段先準備好
  const STORMS = H.STORMS.map(s => ({ s, segs: H.segsOf(s.tr).filter(g => g.length > 1) }));

  // 以 lon0, lat0 為中心的公里座標
  function toKm(lon0, lat0) {
    const kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.57;
    return p => [(p[0] - lon0) * kx, (p[1] - lat0) * ky];
  }
  // 一個颱風第一次進入半徑 R 的位置（公里座標）與當時強度；沒進入回傳 null
  function entry(segs, km) {
    for (const sg of segs) {
      for (let i = 0; i < sg.length; i++) {
        const b = km(sg[i]);
        if (Math.hypot(b[0], b[1]) <= R) {
          if (i === 0) return { p: b, c: sg[i][2] };
          const a = km(sg[i - 1]);
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const A = dx * dx + dy * dy, B = 2 * (a[0] * dx + a[1] * dy), C = a[0] * a[0] + a[1] * a[1] - R * R;
          const t = (-B - Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
          return { p: [a[0] + t * dx, a[1] + t * dy], c: sg[i - 1][2] };
        }
        if (i > 0) { // 兩點都在圈外，但中間那一段可能穿過圈
          const a = km(sg[i - 1]);
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const A = dx * dx + dy * dy;
          if (!A) continue;
          const t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / A));
          if (Math.hypot(a[0] + t * dx, a[1] + t * dy) <= R) {
            const B = 2 * (a[0] * dx + a[1] * dy), C = a[0] * a[0] + a[1] * a[1] - R * R;
            const t0 = (-B - Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
            return { p: [a[0] + t0 * dx, a[1] + t0 * dy], c: Math.max(sg[i - 1][2], sg[i][2]) };
          }
        }
      }
    }
    return null;
  }
  function hitsAt(lon, lat) {
    const km = toKm(lon, lat), out = [];
    STORMS.forEach(o => {
      const e = entry(o.segs, km);
      if (!e) return;
      const ang = (Math.atan2(e.p[0], e.p[1]) * 180 / Math.PI + 360) % 360; // 0 = 北，順時針
      out.push({ s: o.s, dir: Math.round(ang / 45) % 8, c: e.c || o.s.cat });
    });
    return out;
  }
  const countAt = (lon, lat) => hitsAt(lon, lat).length;
  const HUALIEN = countAt(121.604, 23.976), TAINAN = countAt(120.205, 22.997);

  // 城市按鈕
  const placesEl = $('#tyhPlaces');
  PLACES.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = p[0];
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => pick(p[1], p[2], p[0]));
    placesEl.appendChild(b);
  });

  svgEl.style.cursor = 'crosshair';
  svgEl.addEventListener('click', e => {
    const pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const m = svgEl.getScreenCTM(); if (!m) return;
    const q = pt.matrixTransform(m.inverse());
    const ll = proj.invert([q.x, q.y]);
    if (ll) pick(ll[0], ll[1], null);
  });

  const geoBtn = $('#tyhGeo'), geoMsg = $('#tyhGeoMsg');
  if (!('geolocation' in navigator)) geoBtn.hidden = true;
  geoBtn.addEventListener('click', () => {
    geoMsg.textContent = '正在找你的位置…';
    navigator.geolocation.getCurrentPosition(pos => {
      const { longitude: lon, latitude: lat } = pos.coords;
      if (lon < 119 || lon > 122.5 || lat < 21.5 || lat > 26) { geoMsg.textContent = '你現在好像不在臺灣，請改在地圖上點一個地方。'; return; }
      geoMsg.textContent = '位置只在這台裝置上計算，不會送出。';
      pick(lon, lat, '你現在的位置');
    }, () => { geoMsg.textContent = '拿不到位置（可能沒有允許），請改在地圖上點一個地方。'; },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  });

  const out = $('#tyhOut');
  function nearestPlace(lon, lat) {
    let best = null, bd = 1e9;
    PLACES.forEach(p => { const d = Math.hypot((p[1] - lon) * 102, (p[2] - lat) * 110.6); if (d < bd) { bd = d; best = p; } });
    return bd < 12 ? best[0] + '附近' : (bd < 60 ? best[0] + '一帶' : '你點的地方');
  }
  function pick(lon, lat, label) {
    placesEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === label)));
    const name = label || nearestPlace(lon, lat);
    const p = proj([lon, lat]);
    const p2 = proj([lon + R / (111.32 * Math.cos(lat * Math.PI / 180)), lat]);
    gHome.style('display', null).attr('transform', `translate(${p[0]},${p[1]})`);
    circle.attr('r', p2[0] - p[0]);
    const hits = hitsAt(lon, lat).sort((a, b) => b.s.y - a.s.y || (b.s.s > a.s.s ? 1 : -1));
    drawTracks(hits);
    render(name, hits);
  }
  function drawTracks(hits) {
    gTrk.selectAll('*').remove();
    hits.forEach(h => {
      H.segsOf(h.s.tr).forEach(sg => {
        if (sg.length < 2) return;
        gTrk.append('path').attr('class', 'tyh-trk').attr('stroke', H.catColor(h.s.cat))
          .attr('d', line(sg.map(q => proj([q[0], q[1]]))));
      });
    });
  }
  function rose(dirs) {
    const max = Math.max(1, ...dirs), cx = 70, cy = 70, r0 = 12, r1 = 56;
    let g = '';
    dirs.forEach((n, i) => {
      const a0 = (i * 45 - 20) * Math.PI / 180, a1 = (i * 45 + 20) * Math.PI / 180;
      const rr = r0 + (r1 - r0) * n / max;
      const pt = (a, r) => `${(cx + Math.sin(a) * r).toFixed(1)},${(cy - Math.cos(a) * r).toFixed(1)}`;
      if (n) g += `<path d="M${pt(a0, r0)} L${pt(a0, rr)} A${rr},${rr} 0 0 1 ${pt(a1, rr)} L${pt(a1, r0)} A${r0},${r0} 0 0 0 ${pt(a0, r0)}Z" class="tyh-wedge"/>`;
      const la = i * 45 * Math.PI / 180;
      g += `<text x="${(cx + Math.sin(la) * 66).toFixed(1)}" y="${(cy - Math.cos(la) * 66 + 5).toFixed(1)}" text-anchor="middle" class="tyh-rose-t">${DIRS[i].length > 1 ? '' : DIRS[i]}</text>`;
    });
    return `<svg viewBox="-6 -6 152 152" class="tyh-rose" role="img" aria-label="颱風中心從哪個方向靠近的次數圖"><circle cx="${cx}" cy="${cy}" r="${r1}" class="tyh-rose-bg"/>${g}</svg>`;
  }
  function render(name, hits) {
    const n = hits.length;
    const yrs = H.STORMS.map(s => s.y), y0 = Math.min(...yrs), y1 = Math.max(...yrs);
    if (!n) {
      out.innerHTML = `<h4 class="tyh-h">${name}</h4><p>${y0}–${y1} 年，地圖上的颱風沒有一個的中心走到這裡 ${R} 公里內。</p>
        <p class="note" style="margin-top:8px">這不代表這裡不受颱風影響：颱風的暴風圈常常有兩三百公里寬。</p>`;
      return;
    }
    const dirs = new Array(8).fill(0), cats = [0, 0, 0, 0];
    hits.forEach(h => { dirs[h.dir]++; cats[h.c]++; });
    const top = dirs.indexOf(Math.max(...dirs));
    const list = hits.slice(0, 40).map((h, i) =>
      `<li><button type="button" class="tyh-item" data-i="${i}"><span class="num">${h.s.y}</span> ${h.s.zh || h.s.en}<span class="tyh-c">從${DIRS[h.dir]}方來・${['', '輕度', '中度', '強烈'][h.c] || ''}</span></button></li>`).join('');
    out.innerHTML = `<h4 class="tyh-h">${name}：<span class="num">${n}</span> 次</h4>
      <p>${y0}–${y1} 年，有 ${n} 個颱風的中心走到這裡 ${R} 公里內，平均大約每 ${((y1 - y0 + 1) / n).toFixed(1)} 年一次。最常從<b>${DIRS[top]}方</b>靠近（${dirs[top]} 次）。</p>
      <div class="tyh-sum">${rose(dirs)}
        <ul class="tyh-cats">
          <li><span class="tyh-sw" style="background:${H.catColor(3)}"></span>靠近時是強烈颱風 <b class="num">${cats[3]}</b> 次</li>
          <li><span class="tyh-sw" style="background:${H.catColor(2)}"></span>中度颱風 <b class="num">${cats[2]}</b> 次</li>
          <li><span class="tyh-sw" style="background:${H.catColor(1)}"></span>輕度颱風 <b class="num">${cats[1]}</b> 次</li>
        </ul></div>
      <div class="think" style="margin-top:12px"><b>想一想</b><br>同樣的 ${y0}–${y1} 年，花蓮被颱風中心經過 ${HUALIEN} 次，臺南 ${TAINAN} 次。颱風大多從東南方的海上來，中間隔著什麼？</div>
      <p class="note" style="margin-top:10px">點下面的颱風，上面的大地圖會顯示它的整條路徑。${n > 40 ? '先列出最近 40 個。' : ''}</p>
      <ul class="tyh-list">${list}</ul>
      <p class="note" style="margin-top:8px">只算上面地圖裡的颱風（曾在臺灣 300 公里內達到颱風強度的）。颱風中心的位置大約每 3 到 6 小時一筆，中間用直線連起來；越過中央山脈時颱風中心常常變得模糊，路徑會有誤差。</p>`;
    out.querySelectorAll('.tyh-item').forEach(b => b.addEventListener('click', () => {
      H.selectTy(hits[+b.dataset.i].s);
      const m = document.getElementById('tymap');
      if (m) m.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    }));
  }
})();
