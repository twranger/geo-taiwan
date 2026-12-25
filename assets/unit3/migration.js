/* 遷徙路線圖（unit3.html #migration） */
(() => {
const { places, sources, groups, directions, routes, routeIds, routeReasons, events, scopes, belongsTo, seaLabels, routeBends } = MigrationData;

function endpoints(route) {
  return [route.stops[0], route.stops.at(-1)];
}

function reasonFor(id) {
  const route = routes[id];
  return route.reason ?? routeReasons[id] ?? routeReasons[route.direction];
}

function routeName(route) {
  return route.community ?? groups[route.group].name;
}

function sourcesHtml(keys) {
  const links = [...new Set(keys)].map(key => {
    const [title, url] = sources[key];
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>`;
  });
  return `<p class="migration-source">${links.join('　')}</p>`;
}

function swatch(direction) {
  return `<span class="migration-swatch${direction === 'oral' ? ' is-oral' : ''}" style="--route-color:${directions[direction].color}" aria-hidden="true"></span>`;
}

function eventLink(id, text) {
  return `<button type="button" class="migration-link" data-event-link="${id}">${text}</button>`;
}

function eventFlow(rows) {
  return `<ol class="migration-event-flow">${rows.map(([label, text]) =>
    `<li><strong>${label}</strong><span>${text}</span></li>`).join('')}</ol>`;
}

function routeCard(id, featured = false) {
  const route = routes[id];
  const [from, to] = endpoints(route);
  const attributes = featured ? 'class="migration-feature" data-feature-route' : 'aria-pressed="false" data-pick-route';
  return `<li><button type="button" ${attributes}="${id}" aria-controls="migrationSvg migrationDetail">
    <span class="migration-row-meta">${swatch(route.direction)}<strong>${routeName(route)}</strong><span class="migration-row-year">${route.period}${route.evidence === '口述傳統' ? ' · 口述' : ''}</span></span>
    <span class="migration-row-path">${places[from].label} → ${places[to].label}</span>
    <span class="migration-feature-reason">${reasonFor(id).title}</span>
    <svg class="migration-row-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
  </button></li>`;
}

function investigation(scope, ids) {
  const compass = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
  const counts = Array(compass.length).fill(0);
  for (const id of ids) {
    const [origin, arrival] = endpoints(routes[id]);
    const [lon1, lat1] = places[origin].point;
    const [lon2, lat2] = places[arrival].point;
    const east = (lon2 - lon1) * Math.cos((lat1 + lat2) * Math.PI / 360);
    const angle = Math.atan2(east, lat2 - lat1) * 180 / Math.PI;
    counts[(Math.round(angle / 45) + 8) % 8]++;
  }
  const largest = Math.max(...counts);
  const bars = compass.map((name, i) => counts[i] ? `<div>
    <dt>${name}</dt><dd><span class="migration-bar" aria-hidden="true"><i style="--share:${counts[i] / largest * 100}%"></i></span>${counts[i]} 條</dd>
  </div>` : '').join('');
  return `<h3>先比較這兩條路線</h3>
    <ul class="migration-feature-list">${scope.featured.map(id => routeCard(id, true)).join('')}</ul>
    <details class="migration-investigation">
      <summary>看完地圖，再核對方向</summary>
      <dl class="migration-comparison" aria-label="${ids.length} 條收錄路線的方向統計">${bars}</dl>
      <p>依本分頁畫出的 ${ids.length} 條路線，以起點和落腳地的位置分組。轉彎的路線也可以分段觀察。</p>
    </details>
    <p class="migration-coverage">${scope.coverage}</p>
    ${sourcesHtml(scope.sources)}`;
}

function initMigrationMap() {
  const section = document.querySelector('#migration');
  const get = id => section.querySelector('#' + id);
  const workbench = section.querySelector('.migration-workbench');
  const scopeTabs = [...section.querySelectorAll('[data-scope]')];
  const scopePanel = get('migrationScopePanel');
  const groupSelect = get('migrationGroup');
  const picker = section.querySelector('.migration-picker');
  const modeButtons = [...section.querySelectorAll('[data-view]')];
  const eventBar = get('migrationEventBar');
  const timeline = get('migrationTimeline');
  const eventPosition = get('migrationEventPosition');
  const prevEvent = get('migrationEventPrev');
  const nextEvent = get('migrationEventNext');
  const catalog = get('migrationCatalog');
  const catalogScope = get('migrationCatalogScope');
  const indexLink = get('migrationIndexLink');
  const list = get('migrationRouteList');
  const reading = get('migrationReading');
  const inspector = get('migrationRouteInspector');
  const detail = get('migrationDetail');
  const mapTitle = get('migrationMapTitle');
  const mapSummary = get('migrationMapSummary');
  const mapDetails = get('migrationMapDetails');
  const sharedPoint = get('migrationSharedPoint');
  const stopKey = get('migrationStopKey');
  const legend = section.querySelector('.migration-directions');
  const narrow = matchMedia('(max-width:850px)');
  const reduceMotion = matchMedia('(prefers-reduced-motion:reduce)');

  let labels = [];
  let labelFrame = 0;
  const positions = {
    left: [-12, 5, 'end'], right: [12, 5, 'start'],
    top: [0, -12, 'middle'], bottom: [0, 23, 'middle'], center: [0, 1, 'middle']
  };

  function layoutLabels() {
    labelFrame = 0;
    const frame = map.svg.node().getBoundingClientRect();
    const placed = [];
    for (const {node, preferred} of labels) {
      const matrix = node.parentNode.getScreenCTM();
      if (!matrix || matrix.e < frame.left || matrix.e > frame.right || matrix.f < frame.top || matrix.f > frame.bottom) {
        node.setAttribute('visibility', 'hidden');
        continue;
      }
      const size = node.getComputedTextLength() * matrix.a;
      let visible = false;
      const choices = preferred === 'center' ? ['center'] : new Set([preferred, 'right', 'left', 'top', 'bottom']);
      for (const choice of choices) {
        const [x, y, align] = positions[choice];
        const start = matrix.e + x * matrix.a - (align === 'end' ? size : align === 'middle' ? size / 2 : 0);
        const base = matrix.f + y * matrix.d;
        const box = { left:start - 3, right:start + size + 3, top:base - 18 * matrix.d, bottom:base + 5 * matrix.d };
        const fits = box.left > frame.left + 5 && box.right < frame.right - 5 &&
          box.top > frame.top + 4 && box.bottom < frame.bottom - 3;
        const overlaps = placed.some(other => box.left < other.right && box.right > other.left &&
          box.top < other.bottom && box.bottom > other.top);
        if (!fits || overlaps) continue;
        node.setAttribute('x', x);
        node.setAttribute('y', y);
        node.setAttribute('text-anchor', align);
        placed.push(box);
        visible = true;
        break;
      }
      node.setAttribute('visibility', visible ? 'visible' : 'hidden');
    }
  }

  function scheduleLabels() {
    if (!labelFrame) labelFrame = requestAnimationFrame(layoutLabels);
  }

  const map = reliefMap('#migrationSvg', {
    crop: [119.48, 122.09, 21.89, 25.36],
    maxZoom: 12, scrollZoom: false, respectReducedMotion: true, onZoom: scheduleLabels
  });
  map.svg.attr('aria-describedby', 'migrationCaption');
  map.img.attr('opacity', .79);
  const tracks = map.g.append('g').attr('aria-hidden', 'true');
  const line = d3.line();
  section.querySelector('[data-zoom="in"]').onclick = map.zoomIn;
  section.querySelector('[data-zoom="out"]').onclick = map.zoomOut;
  section.querySelector('[data-zoom="home"]').onclick = map.home;

  const catalogs = Object.fromEntries(Object.keys(scopes).map(id => [id,
    Object.keys(groups).filter(group => belongsTo(groups[group], id))
      .flatMap(group => routeIds.filter(route => routes[route].group === group))
  ]));
  for (const tab of scopeTabs) tab.querySelector('.migration-scope-count').textContent = `${catalogs[tab.dataset.scope].length} 條路線`;
  const eventYear = id => events[id].year ?? Number(events[id].date.match(/\d{4}/)?.[0]);

  let scope = 'plains';
  let eventIds = [];
  let mode = 'routes';
  let activeEvent = null;
  let activeRoute = null;
  let listedRoutes = '';

  function visibleRoutes() {
    if (mode === 'events') return events[activeEvent].routes;
    const group = groupSelect.value;
    const ids = catalogs[scope];
    return group === 'all' ? ids : ids.filter(id => routes[id].group === group || routes[id].alsoGroups?.includes(group));
  }

  function routePoints(route) {
    const stops = route.stops.map(id => places[id].point);
    return [...stops.slice(0, -1), ...(route.via ?? []), stops.at(-1)];
  }

  function drawRoute(id, spread) {
    const route = routes[id];
    const points = routePoints(route).map(point => map.P(...point));
    const bend = spread && points.length === 2 ? routeBends[id] : 0;
    let path = line(points);
    if (bend) {
      const [[x1, y1], [x2, y2]] = points;
      const length = Math.hypot(x2 - x1, y2 - y1);
      const x = (x1 + x2) / 2 - bend * (y2 - y1) / length;
      const y = (y1 + y2) / 2 + bend * (x2 - x1) / length;
      path = `M${x1},${y1} Q${x},${y} ${x2},${y2}`;
    }

    const color = directions[route.direction].color;
    const subdued = activeRoute && activeRoute !== id;
    const group = tracks.append('g').attr('class', 'migration-track')
      .classed('is-oral', route.evidence === '口述傳統')
      .attr('data-route', id).style('--route-color', color)
      .classed('is-muted', Boolean(subdued)).classed('is-active', activeRoute === id);
    group.append('path').attr('class', 'casing').attr('d', path);
    const ink = group.append('path').attr('class', 'ink').attr('d', path).node();
    const [origin, arrival] = endpoints(route);
    group.append('path').attr('class', 'hit').attr('d', path);
    group.append('title').text(`${routeName(route)}，${route.period}，${places[origin].label}往${places[arrival].label}`);
    const length = ink.getTotalLength();
    const arrowSpots = length > 260 ? [.35, .72] : [.62];
    for (const t of arrowSpots) {
      const point = ink.getPointAtLength(length * t);
      const next = ink.getPointAtLength(length * t + 1);
      const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
      map.pinAt(point.x, point.y).classed('migration-arrow', true)
        .classed('is-muted', Boolean(subdued)).style('--route-color', color)
        .append('polygon').attr('points', '-8,-5 5,0 -8,5')
        .attr('transform', `rotate(${angle})`);
    }
  }

  function drawPoint(site, kind, label = '', eventHere = false) {
    const node = map.pin(...site.point).classed('migration-pin', true);
    if (eventHere) {
      const endpoint = kind !== 'label';
      node.append('path').attr('d', 'M0,-9 9,0 0,9 -9,0Z')
        .attr('fill', endpoint ? '#fff' : '#18373f').attr('stroke', endpoint ? '#18373f' : '#fff').attr('stroke-width', 1.7);
    }
    if (kind !== 'label') {
      const isStart = kind === 'start' || kind === 'both';
      node.append('circle').attr('r', kind === 'stop' ? 3.5 : 4.5)
        .attr('fill', isStart ? '#fff' : '#18373f')
        .attr('stroke', isStart ? '#18373f' : '#fff').attr('stroke-width', 1.7);
      if (kind === 'both') node.append('circle').attr('r', 2).attr('fill', '#18373f');
    }
    if (label) {
      const text = node.append('text').attr('visibility', 'hidden')
        .classed('sea-label', site.side === 'center').text(label);
      labels.push({node:text.node(), preferred:site.side});
    }
  }

  function placeNames(ids, event) {
    const starts = new Set(ids.map(id => endpoints(routes[id])[0]));
    const finishes = new Set(ids.map(id => endpoints(routes[id])[1]));
    const kindOf = id => starts.has(id) ? finishes.has(id) ? 'both' : 'start' : finishes.has(id) ? 'finish' : 'label';
    const stops = ids.length === 1 ? routes[ids[0]].stops.slice(1, -1) : [];
    sharedPoint.hidden = ![...starts].some(id => finishes.has(id));
    stopKey.hidden = stops.length === 0;
    const named = new Set();
    const add = (id, name, kind) => {
      if (named.has(id)) return;
      named.add(id);
      drawPoint(places[id], kind, name, id === event?.place);
    };
    if (event) add(event.place, places[event.place].label, kindOf(event.place));
    if (ids.length > 3 && mode === 'routes' && groupSelect.value === 'all') {
      scopes[scope].labels.forEach(([id, name]) => add(id, name, kindOf(id)));
    } else {
      for (const id of finishes) add(id, places[id].label, kindOf(id));
      for (const id of starts) add(id, places[id].label, kindOf(id));
    }
    for (const id of starts) add(id, '', kindOf(id));
    for (const id of finishes) add(id, '', 'finish');
    for (const id of stops) add(id, places[id].label, 'stop');
    for (const site of seaLabels) drawPoint(site, 'label', site.label);
  }

  function renderMap(ids, event) {
    tracks.selectAll('*').remove();
    map.g.selectAll('.migration-pin,.migration-arrow').remove();
    labels = [];
    const drawn = activeRoute ? [...ids.filter(id => id !== activeRoute), activeRoute] : ids;
    drawn.forEach(id => drawRoute(id, ids.length > 1));
    placeNames(activeRoute ? [activeRoute] : ids, event);
    mapDetails.hidden = !activeRoute;

    if (activeRoute) {
      const route = routes[activeRoute];
      const [from, to] = endpoints(route);
      mapTitle.textContent = routeName(route);
      mapSummary.textContent = `${route.period}｜${places[from].label} → ${places[to].label}。${reasonFor(activeRoute).title}。`;
    } else if (event) {
      mapTitle.textContent = event.chip;
      mapSummary.textContent = event.summary;
    } else if (groupSelect.value !== 'all') {
      mapTitle.textContent = groups[groupSelect.value].name + '的遷徙路線';
      mapSummary.textContent = `圖上有 ${ids.length} 條路線`;
    } else {
      mapTitle.textContent = `${scopes[scope].name}遷徙總圖`;
      mapSummary.textContent = `地圖收錄 ${ids.length} 條路線`;
    }
    map.svg.attr('aria-label', mapTitle.textContent + '。' + mapSummary.textContent);
    const directionsInView = [...new Set(ids.map(id => routes[id].direction))];
    legend.innerHTML = directionsInView.map(id => `<li>${swatch(id)}${directions[id].title}</li>`).join('');

    if (!event && groupSelect.value === 'all' && !activeRoute) {
      map.home();
    } else {
      const focused = activeRoute ? [activeRoute] : ids;
      const points = focused.flatMap(id => routePoints(routes[id]));
      if (event) points.push(places[event.place].point);
      const maxScale = event?.zoom ?? (activeRoute ? 7 : 4.6);
      map.fitPoints(points, points.length === 1 ? 2.4 : maxScale);
    }
    scheduleLabels();
  }

  const overviews = Object.fromEntries(Object.entries(scopes).map(([id, data]) => [id, investigation(data, catalogs[id])]));

  function renderReading(event) {
    reading.hidden = !event && Boolean(activeRoute);
    if (event) {
      reading.innerHTML = `<span class="migration-period">${event.date} · ${event.relation}</span>
        <h3>${event.title}</h3>
        ${eventFlow(event.steps)}
        <p>${event.text}</p>
        ${event.link ? eventLink(...event.link) : ''}
        ${sourcesHtml(event.sources)}`;
    } else if (groupSelect.value === 'all') {
      if (reading.dataset.view !== scope) reading.innerHTML = overviews[scope];
    } else {
      reading.innerHTML = `<h3>${groups[groupSelect.value].name}</h3>
        <p>比較這個族群不同路線的出發年代和落腳地。</p>
        <div class="migration-card-actions"><button type="button" class="migration-link" data-show-all>回全部族群總圖</button></div>`;
    }
    reading.dataset.view = !event && groupSelect.value === 'all' ? scope : '';
    inspector.hidden = !activeRoute;
    if (!activeRoute) return;

    const route = routes[activeRoute];
    const reason = reasonFor(activeRoute);
    const [from, to] = endpoints(route);
    const stops = route.stops.slice(1, -1);
    const via = stops.map(id => places[id].name).join(' → ');
    inspector.innerHTML = `<span class="migration-period">${route.period}${route.evidence ? ' · ' + route.evidence : ''}</span>
      <h3>${routeName(route)}</h3>
      <dl class="migration-endpoints">
        <div><dt>出發地</dt><dd>${places[from].name}</dd></div>
        <div><dt>落腳地</dt><dd>${places[to].name}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
        </dd></div>
      </dl>
      ${via ? `<p class="migration-stops"><b>途中經過</b>　${via}</p>` : ''}
      <h4>遷徙背景 · ${reason.title}</h4>
      ${reason.text ? `<p>${reason.text}</p>` : ''}
      <p>${route.text}</p>
      <div class="migration-card-actions">
        <a class="migration-link" href="#migrationCatalog" data-migration-jump>回路線索引</a>
        <a class="migration-link" href="#migrationMapPanel" data-migration-jump data-map-link>在地圖上看</a>
        ${reason.event && reason.event !== (event && activeEvent) ? eventLink(reason.event, '看相關事件') : ''}
        ${event ? '' : '<button type="button" class="migration-link" data-show-all>回全部族群總圖</button>'}
      </div>
      ${sourcesHtml([...route.sources, ...(reason.sources ?? [])])}`;
  }

  function renderList(ids, event) {
    const key = ids.join(',');
    const all = !event && groupSelect.value === 'all';
    const label = event ? event.chip : all ? scopes[scope].name : groups[groupSelect.value].name;
    catalog.hidden = ids.length === 0;
    indexLink.hidden = catalog.hidden;
    indexLink.firstElementChild.textContent = `查看${all ? '全部 ' : ' '}${ids.length} 條路線`;
    catalogScope.textContent = `${label} · ${ids.length} 條路線`;
    if (key !== listedRoutes) {
      listedRoutes = key;
      list.innerHTML = ids.map(id => routeCard(id)).join('');
    }
    list.querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.pickRoute === activeRoute));
  }

  function render() {
    const event = mode === 'events' ? events[activeEvent] : null;
    const ids = visibleRoutes();
    picker.hidden = Boolean(event);
    eventBar.hidden = !event;
    modeButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.view === mode));
    if (event) {
      const index = eventIds.indexOf(activeEvent);
      timeline.value = activeEvent;
      eventPosition.textContent = `事件 ${index + 1} / ${eventIds.length}`;
      prevEvent.disabled = index === 0;
      nextEvent.disabled = index === eventIds.length - 1;
    }
    renderReading(event);
    renderList(ids, event);
    renderMap(ids, event);
  }

  function moveTo(element) {
    element.focus({preventScroll:true});
    element.scrollIntoView({block:'start', behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  }

  function showEvent(id, focusControl = false) {
    mode = 'events';
    activeEvent = id;
    activeRoute = null;
    render();
    if (focusControl) {
      moveTo(eventBar);
      timeline.focus({preventScroll:true});
    }
  }

  function pickRoute(id, fromList = false) {
    activeRoute = !fromList && activeRoute === id ? null : id;
    render();
    if (fromList) moveTo(mode === 'events' && narrow.matches ? inspector : detail);
  }

  function showAllRoutes() {
    mode = 'routes';
    groupSelect.value = 'all';
    activeRoute = null;
    render();
  }

  function openScope(id) {
    scope = id;
    activeEvent = scopes[id].firstEvent;
    activeRoute = null;
    groupSelect.replaceChildren(new Option('全部族群', 'all'), ...Object.entries(groups)
      .filter(([, group]) => belongsTo(group, scope)).map(([key, group]) => new Option(group.name, key)));
    eventIds = Object.keys(events).filter(key => belongsTo(events[key], scope)).sort((a, b) => eventYear(a) - eventYear(b));
    timeline.replaceChildren(...eventIds.map(key => new Option(`${events[key].date} · ${events[key].chip}`, key)));
    scopeTabs.forEach(tab => {
      const selected = tab.dataset.scope === scope;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      if (selected) scopePanel.setAttribute('aria-labelledby', tab.id);
    });
    render();
  }

  scopeTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.scope !== scope) openScope(tab.dataset.scope);
    });
    tab.addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const next = scopeTabs[e.key === 'Home' ? 0 : e.key === 'End' ? scopeTabs.length - 1 : 1 - i];
      openScope(next.dataset.scope);
      next.focus();
    });
  });
  modeButtons.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.view === 'events') {
      if (mode !== 'events') showEvent(activeEvent);
    } else showAllRoutes();
  }));
  timeline.addEventListener('change', () => showEvent(timeline.value));
  [prevEvent, nextEvent].forEach((button, i) => {
    button.addEventListener('click', () => {
      showEvent(eventIds[eventIds.indexOf(activeEvent) + (i === 0 ? -1 : 1)]);
      if (button.disabled) timeline.focus({preventScroll:true});
    });
  });
  groupSelect.addEventListener('change', () => {
    const ids = visibleRoutes();
    activeRoute = ids.length === 1 ? ids[0] : null;
    render();
  });
  list.addEventListener('click', e => {
    const button = e.target.closest('[data-pick-route]');
    if (button) pickRoute(button.dataset.pickRoute, true);
  });
  section.addEventListener('click', e => {
    const link = e.target.closest('[data-migration-jump]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    moveTo(get(link.hash.slice(1)));
  });
  detail.addEventListener('click', e => {
    const featured = e.target.closest('[data-feature-route]');
    if (featured) pickRoute(featured.dataset.featureRoute, true);
    const button = e.target.closest('[data-event-link]');
    if (button) showEvent(button.dataset.eventLink, true);
    if (e.target.closest('[data-show-all]')) {
      showAllRoutes();
      groupSelect.focus();
    }
  });
  map.svg.on('click.migration', e => {
    const track = e.target.closest('.migration-track');
    if (track && !e.defaultPrevented) pickRoute(track.dataset.route);
  });
  tracks.on('mouseover.migration', e => {
    if (e.target.classList.contains('hit')) d3.select(e.target.parentNode).classed('is-preview', true);
  }).on('mouseout.migration', e => {
    if (e.target.classList.contains('hit')) d3.select(e.target.parentNode).classed('is-preview', false);
  });

  workbench.hidden = false;
  const query = new URLSearchParams(location.search);
  const initialScope = query.get('migration');
  openScope(initialScope === 'mountain' ? initialScope : 'plains');
  const initialEvent = query.get('migrationEvent');
  if (eventIds.includes(initialEvent)) showEvent(initialEvent);
  section.querySelector('.migration-fallback').hidden = true;
}

if (window.d3) initMigrationMap();
})();
