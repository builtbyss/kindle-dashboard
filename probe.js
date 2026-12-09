/* Kindle test page. Plain ES5 so it runs on older browsers. Sends nothing about the user. */
(function () {
  'use strict';
  var KEY = 'kp-';
  var sum = {};

  function el(id) { return document.getElementById(id); }
  function txt(s) { return document.createTextNode(String(s)); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function stamp(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + hm(d); }
  function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }

  function row(tableId, label, value, status) {
    var tr = document.createElement('tr');
    var th = document.createElement('th'); th.appendChild(txt(label));
    var td = document.createElement('td'); td.appendChild(txt(value));
    tr.appendChild(th); tr.appendChild(td);
    if (status !== undefined) {
      var s = document.createElement('td'); s.className = 's'; s.appendChild(txt(status)); tr.appendChild(s);
    }
    el(tableId).appendChild(tr);
    return td;
  }
  function yes(b) { return b ? 'Yes' : 'No'; }
  function mark(b) { return b ? 'OK' : 'Check'; }

  function store() {
    try { var t = '__kp'; window.localStorage.setItem(t, '1'); window.localStorage.removeItem(t); return window.localStorage; }
    catch (e) { return null; }
  }
  var ls = store();
  function lget(k, d) { if (!ls) { return d; } try { var v = ls.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lset(k, v) { if (!ls) { return false; } try { ls.setItem(KEY + k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  /* ---------- Summary ---------- */
  function renderSummary() {
    clear(el('t-sum'));
    var order = ['screen', 'landscape', 'js', 'css', 'saved', 'tz', 'net', 'sleep'];
    var labels = { screen: 'Usable page size', landscape: 'Landscape', js: 'Modern JavaScript', css: 'Grid and CSS variables', saved: 'Saved data', tz: 'Time zone', net: 'Weather request', sleep: 'Longest pause so far' };
    for (var i = 0; i < order.length; i++) {
      var k = order[i];
      if (sum[k]) { row('t-sum', labels[k], sum[k].v, sum[k].s); }
    }
  }
  function setSum(k, v, s) { sum[k] = { v: v, s: s }; renderSummary(); }

  /* ---------- Screen ---------- */
  function measure() {
    clear(el('t-screen'));
    var w = window.innerWidth, h = window.innerHeight;
    var de = document.documentElement;
    row('t-screen', 'Usable page size (CSS px)', w + ' × ' + h);
    row('t-screen', 'Page size without scrollbars', de.clientWidth + ' × ' + de.clientHeight);
    row('t-screen', 'Reported screen size', screen.width + ' × ' + screen.height);
    row('t-screen', 'Device pixel ratio', window.devicePixelRatio || 'not reported');
    row('t-screen', 'Orientation', w > h ? 'Landscape' : 'Portrait');
    row('t-screen', 'Browser toolbar takes about', Math.max(0, screen.height - h) + ' px of height (estimate)');
    var ua = navigator.userAgent;
    var m = ua.match(/Chrom(e|ium)\/(\d+)/);
    row('t-screen', 'Chromium version', m ? m[2] : 'not found in user agent');
    var td = row('t-screen', 'User agent', ua); td.className = 'mono';
    setSum('screen', w + ' × ' + h + ' px', w >= 780 && h >= 540 ? 'OK' : 'Check');
    setSum('landscape', w > h ? 'Yes' : 'No, currently portrait', w > h ? 'OK' : 'Check');
  }
  el('btnMeasure').onclick = measure;
  window.addEventListener('resize', measure);

  /* ---------- JavaScript and CSS features ---------- */
  function cssOk(p, v) { try { return !!(window.CSS && CSS.supports && CSS.supports(p, v)); } catch (e) { return false; } }
  function runJs() {
    var es15 = window.__es2015 === true, es17 = window.__es2017 === true, es20 = window.__es2020 === true;
    row('t-js', 'ES2015 (let, const, arrow functions, classes)', yes(es15), mark(es15));
    row('t-js', 'ES2017 (async and await)', yes(es17), mark(es17));
    row('t-js', 'ES2020 (optional chaining, ??)', yes(es20), mark(es20));
    row('t-js', 'Promise', yes(typeof Promise !== 'undefined'));
    row('t-js', 'fetch', yes(typeof window.fetch === 'function'));
    row('t-js', 'XMLHttpRequest', yes(typeof XMLHttpRequest !== 'undefined'));
    row('t-js', 'Intl date formatting', yes(typeof Intl !== 'undefined' && !!Intl.DateTimeFormat));
    row('t-js', 'requestAnimationFrame', yes(typeof window.requestAnimationFrame === 'function'));
    row('t-js', 'Service workers', yes('serviceWorker' in navigator));
    var grid = cssOk('display', 'grid'), vars = cssOk('--a', '0'), flex = cssOk('display', 'flex');
    row('t-js', 'CSS grid', yes(grid), mark(grid));
    row('t-js', 'CSS variables', yes(vars), mark(vars));
    row('t-js', 'CSS flexbox', yes(flex), mark(flex));
    row('t-js', 'CSS calc()', yes(cssOk('width', 'calc(1px + 1px)')));
    row('t-js', 'CSS sticky position', yes(cssOk('position', 'sticky')));
    var lvl = es20 ? 'Up to ES2020' : es17 ? 'Up to ES2017' : es15 ? 'ES2015 only' : 'ES5 only';
    setSum('js', lvl, es15 ? 'OK' : 'Check');
    setSum('css', (grid ? 'Grid yes' : 'Grid no') + ', ' + (vars ? 'variables yes' : 'variables no'), grid && vars ? 'OK' : 'Check');
  }

  /* ---------- Saved data ---------- */
  function runStore() {
    row('t-store', 'localStorage works now', yes(!!ls), mark(!!ls));
    var ss = false;
    try { sessionStorage.setItem('__kp', '1'); ss = sessionStorage.getItem('__kp') === '1'; sessionStorage.removeItem('__kp'); } catch (e) { ss = false; }
    row('t-store', 'sessionStorage works now', yes(ss));
    var ck = false;
    try { document.cookie = 'kp=1; SameSite=Strict; path=/'; ck = document.cookie.indexOf('kp=1') !== -1; } catch (e) { ck = false; }
    row('t-store', 'Cookies work', yes(ck));
    var idbCell = row('t-store', 'IndexedDB works', 'Testing…');
    testIdb(function (ok) { idbCell.firstChild.nodeValue = yes(ok); });

    var now = new Date();
    var visits = lget('visits', []);
    var first = lget('first', null);
    if (!first) { first = now.getTime(); lset('first', first); }
    visits.unshift(now.getTime());
    if (visits.length > 12) { visits.length = 12; }
    var saved = lset('visits', visits);
    row('t-store', 'First visit remembered from', stamp(new Date(first)));
    row('t-store', 'Visits remembered', visits.length);
    var list = el('visits'); clear(list);
    for (var i = 0; i < visits.length; i++) {
      var li = document.createElement('li'); li.appendChild(txt(stamp(new Date(visits[i])))); list.appendChild(li);
    }
    var note;
    if (!ls || !saved) { note = 'This browser can’t save data right now.'; setSum('saved', 'Not available', 'Check'); }
    else if (visits.length === 1) { note = 'First visit recorded. Close and reopen the browser, then restart the Kindle, and come back each time.'; setSum('saved', 'Works; restart test pending', 'Check'); }
    else { note = 'Saved data survived from ' + stamp(new Date(first)) + ' across ' + visits.length + ' visits. If one of those visits was after a restart, saved data persists.'; setSum('saved', visits.length + ' visits remembered', 'OK'); }
    el('visitNote').appendChild(txt(note));
  }
  function testIdb(cb) {
    var done = false;
    function finish(ok) { if (!done) { done = true; cb(ok); } }
    setTimeout(function () { finish(false); }, 4000);
    try {
      if (!window.indexedDB) { finish(false); return; }
      var req = indexedDB.open('kp-test', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('s'); };
      req.onerror = function () { finish(false); };
      req.onsuccess = function () {
        try {
          var db = req.result, tx = db.transaction('s', 'readwrite');
          tx.objectStore('s').put(1, 'k');
          tx.oncomplete = function () { db.close(); finish(true); };
          tx.onerror = function () { finish(false); };
        } catch (e) { finish(false); }
      };
    } catch (e) { finish(false); }
  }

  /* ---------- Time ---------- */
  function runTime() {
    var d = new Date();
    var off = -d.getTimezoneOffset();
    var sign = off >= 0 ? '+' : '−';
    var a = Math.abs(off);
    var utc = 'UTC' + sign + Math.floor(a / 60) + (a % 60 ? ':' + pad(a % 60) : '');
    row('t-time', 'Time the browser reports', hm(d) + ' on ' + d.toDateString());
    row('t-time', 'Offset the browser reports', utc);
    var zone = 'not reported';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || zone; } catch (e) { zone = 'not supported'; }
    row('t-time', 'Time zone name', zone);
    var loc = 'not supported';
    try { loc = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } catch (e) { loc = 'not supported'; }
    row('t-time', 'Locale time formatting', loc);
    row('t-time', 'Does the time above match your clock?', 'Check by eye');
    setSum('tz', utc + (zone !== 'not reported' && zone !== 'not supported' ? ' (' + zone + ')' : ''), 'Check');
  }

  /* ---------- Network ---------- */
  var URL_W = 'https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=temperature_2m';
  function runNet() {
    clear(el('t-net'));
    var xCell = row('t-net', 'XMLHttpRequest to Open-Meteo', 'Testing…');
    var t0 = new Date().getTime();
    try {
      var x = new XMLHttpRequest();
      x.open('GET', URL_W, true);
      x.timeout = 15000;
      x.onload = function () {
        var ms = new Date().getTime() - t0, ok = x.status === 200, temp = '';
        try { temp = JSON.parse(x.responseText).current.temperature_2m + '°C at 0°, 0°'; } catch (e) { ok = false; }
        xCell.firstChild.nodeValue = ok ? 'Worked in ' + ms + ' ms (' + temp + ')' : 'Answered with status ' + x.status;
        setSum('net', ok ? 'Worked in ' + ms + ' ms' : 'Failed', ok ? 'OK' : 'Check');
      };
      x.onerror = function () { xCell.firstChild.nodeValue = 'Failed (network or blocked)'; setSum('net', 'Failed', 'Check'); };
      x.ontimeout = function () { xCell.firstChild.nodeValue = 'Timed out after 15 s'; setSum('net', 'Timed out', 'Check'); };
      x.send();
    } catch (e) { xCell.firstChild.nodeValue = 'Could not start: ' + e.message; setSum('net', 'Failed', 'Check'); }
    var fCell = row('t-net', 'fetch to Open-Meteo', typeof window.fetch === 'function' ? 'Testing…' : 'fetch not available');
    if (typeof window.fetch === 'function') {
      var t1 = new Date().getTime();
      window.fetch(URL_W, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
        fCell.firstChild.nodeValue = r.ok ? 'Worked in ' + (new Date().getTime() - t1) + ' ms' : 'Answered with status ' + r.status;
      }, function () { fCell.firstChild.nodeValue = 'Failed'; });
    }
    row('t-net', 'Online according to the browser', yes(navigator.onLine !== false));
  }
  el('btnNet').onclick = runNet;

  /* ---------- Sleep and timers ---------- */
  var last = new Date().getTime();
  var started = last;
  var gaps = lget('gaps', []);
  var lastCell, longCell, eventsCell;
  function renderGaps() {
    var list = el('gaps'); clear(list);
    var longest = 0;
    for (var i = 0; i < gaps.length; i++) {
      var g = gaps[i];
      if (g.m > longest) { longest = g.m; }
      var li = document.createElement('li');
      li.appendChild(txt(stamp(new Date(g.a)) + ' to ' + hm(new Date(g.b)) + ', paused for ' + g.m + ' min'));
      list.appendChild(li);
    }
    if (!gaps.length) { var li2 = document.createElement('li'); li2.appendChild(txt('None yet')); list.appendChild(li2); }
    longCell.firstChild.nodeValue = longest ? longest + ' min' : 'none yet';
    setSum('sleep', longest ? longest + ' min (page resumed afterwards)' : 'None yet; let the Kindle sleep', longest ? 'OK' : 'Check');
  }
  function tick(source) {
    var now = new Date().getTime();
    var gap = now - last;
    if (gap > 60000) {
      gaps.unshift({ a: last, b: now, m: Math.round(gap / 60000) });
      if (gaps.length > 10) { gaps.length = 10; }
      lset('gaps', gaps);
      renderGaps();
    }
    last = now;
    lastCell.firstChild.nodeValue = hm(new Date(now)) + ' (' + source + ')';
  }
  function runSleep() {
    row('t-sleep', 'Page opened at', hm(new Date(started)));
    lastCell = row('t-sleep', 'Last tick', hm(new Date(last)) + ' (start)');
    longCell = row('t-sleep', 'Longest pause', 'none yet');
    eventsCell = row('t-sleep', 'Wake events seen', 'none yet');
    renderGaps();
    setInterval(function () { tick('timer'); }, 20000);
    var seen = [];
    function ev(name) {
      return function () {
        if (seen.indexOf(name) === -1) { seen.push(name); eventsCell.firstChild.nodeValue = seen.join(', '); }
        tick(name);
      };
    }
    document.addEventListener('visibilitychange', ev('visibilitychange'));
    window.addEventListener('pageshow', ev('pageshow'));
    window.addEventListener('focus', ev('focus'));
  }

  /* ---------- Text sizes ---------- */
  function runSpec() {
    var t = el('t-spec');
    var sizes = [
      [12, 'Small labels at their smallest'], [13, 'Labels, times and dates'], [14, 'Large labels'],
      [15, 'Lists and body text'], [16, 'Larger body text'], [18, 'Section titles'],
      [22, 'Large section titles'], [28, 'Main heading'], [48, 'Clock']
    ];
    for (var i = 0; i < sizes.length; i++) {
      var px = sizes[i][0];
      var tr = document.createElement('tr');
      var a = document.createElement('td'); a.appendChild(txt(px + ' px (' + (px * 25.4 / 167).toFixed(1) + ' mm)'));
      var b = document.createElement('td'); b.className = 'serif'; b.style.fontSize = px + 'px'; b.appendChild(txt(px >= 40 ? '12:40' : sizes[i][1]));
      var c = document.createElement('td'); c.className = 'sans'; c.style.fontSize = px + 'px'; c.appendChild(txt(px >= 40 ? '24°' : 'Pay the bill 13:00'));
      tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); t.appendChild(tr);
    }
  }

  /* ---------- Greys and lines ---------- */
  function runGreys() {
    var g = el('greys');
    for (var i = 0; i < 16; i++) {
      var v = i * 17, s = document.createElement('span');
      s.style.background = 'rgb(' + v + ',' + v + ',' + v + ')';
      s.style.color = v < 128 ? '#fff' : '#000';
      s.appendChild(txt(i + 1)); g.appendChild(s);
    }
    var lines = el('lines');
    var specs = [['1 px solid', '1px solid #000'], ['1.5 px solid', '1.5px solid #000'], ['2 px solid', '2px solid #000'], ['1 px mid-grey', '1px solid #888'], ['1 px dotted', '1px dotted #000'], ['1.5 px dashed', '1.5px dashed #000']];
    for (var j = 0; j < specs.length; j++) {
      var p = document.createElement('p'); p.className = 'line'; p.appendChild(txt(specs[j][0]));
      var d = document.createElement('div'); d.style.borderTop = specs[j][1];
      lines.appendChild(p); lines.appendChild(d);
    }
  }

  /* ---------- Taps and scrolling ---------- */
  function runTaps() {
    var box = el('taps'), counts = {}, sizes = [24, 28, 32, 40];
    function note() {
      var parts = [];
      for (var k = 0; k < sizes.length; k++) { parts.push(sizes[k] + ' px: ' + (counts[sizes[k]] || 0) + ' taps'); }
      clear(el('tapNote')); el('tapNote').appendChild(txt(parts.join('; ')));
    }
    for (var i = 0; i < sizes.length; i++) {
      (function (sz) {
        var b = document.createElement('button');
        b.type = 'button'; b.style.width = sz + 'px'; b.style.height = sz + 'px';
        b.setAttribute('aria-label', sz + ' pixel target');
        b.onclick = function () { counts[sz] = (counts[sz] || 0) + 1; note(); };
        box.appendChild(b);
      })(sizes[i]);
    }
    note();
    var sb = el('scrollbox');
    for (var n = 1; n <= 20; n++) { var p = document.createElement('p'); p.appendChild(txt('Line ' + n + ' of the scroll test')); sb.appendChild(p); }
    var reported = false;
    sb.addEventListener('scroll', function () {
      if (!reported && sb.scrollTop > 20) {
        reported = true; clear(el('scrollNote'));
        el('scrollNote').appendChild(txt('Scrolling inside a box works.'));
      }
    });
  }

  /* ---------- Reset ---------- */
  el('btnReset').onclick = function () {
    var ks = ['visits', 'first', 'gaps'];
    for (var i = 0; i < ks.length; i++) { try { ls && ls.removeItem(KEY + ks[i]); } catch (e) {} }
    try { if (window.indexedDB) { indexedDB.deleteDatabase('kp-test'); } } catch (e) {}
    try { document.cookie = 'kp=; Max-Age=0; path=/'; } catch (e) {}
    gaps = [];
    clear(el('resetNote')); el('resetNote').appendChild(txt('Cleared. Reload the page to start fresh.'));
  };

  measure();
  runJs();
  runStore();
  runTime();
  runNet();
  runSleep();
  runSpec();
  runGreys();
  runTaps();
})();
