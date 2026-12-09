/* Today, Unfolding: Stage 3 prototype with sample data.
   Written for the Kindle browser: ES2017 at most (no ?. or ??, no object spread, no optional catch). */
(function () {
  'use strict';

  var VERSION = '0.6 (weather, Google Calendar, Tasks, Focus list and habits sheet)';
  var KEY = 'tu.v1';
  var CONFIG = window.TU_CONFIG || {};
  var SYNC_EVERY = 5 * 60000;
  var W = 600, H = 680;
  var WX_EVERY = 30 * 60000;

  /* ---------- Small helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  var WEEK_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  /* The browser reports UTC, so local time = real UTC + stored offset, read with UTC getters. */
  function nowLocal() { return new Date(Date.now() + state.settings.offsetMin * 60000); }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function parseYmd(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function addDays(s, n) { var d = parseYmd(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }
  function dayDiff(a, b) { return Math.round((parseYmd(a) - parseYmd(b)) / 864e5); }
  function weekday(s) { return (parseYmd(s).getUTCDay() + 6) % 7; }
  function weekStart(s) { return addDays(s, -weekday(s)); }
  function minsOf(d) { return d.getUTCHours() * 60 + d.getUTCMinutes(); }
  function today() { return ymd(nowLocal()); }
  function fmtTime(m, withAp) {
    var h = Math.floor(m / 60) % 24, mm = m % 60, h12 = h % 12 || 12;
    return h12 + ':' + pad(mm) + (withAp ? (h < 12 ? ' am' : ' pm') : '');
  }
  function toHHMM(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function parseHHMM(s) {
    var m = /^\s*([01]?\d|2[0-3]):([0-5]\d)\s*$/.exec(s || '');
    return m ? (+m[1]) * 60 + (+m[2]) : -1;
  }
  function offsetLabel(min) {
    var a = Math.abs(min);
    return 'UTC' + (min >= 0 ? '+' : '−') + Math.floor(a / 60) + (a % 60 ? ':' + pad(a % 60) : '');
  }

  /* ---------- Icons (inline SVG, stroke only) ---------- */
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    focus: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    schedule: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13.5h3M7.5 17h3M13.5 13.5h3"/>',
    tasks: '<path d="M4 6.5l1.6 1.6L8.6 5M4 12.5l1.6 1.6 3-3.1M4 18.5l1.6 1.6 3-3.1M11.5 7H20M11.5 13H20M11.5 19H20"/>',
    habits: '<path d="M4 11.5V9a3 3 0 0 1 3-3h12.5M16.5 3l3 3-3 3M20 12.5V15a3 3 0 0 1-3 3H4.5M7.5 21l-3-3 3-3"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 11a3.75 3.75 0 0 0 0 7.5z"/><path d="M9.6 14.6l1.9 1.9 3.4-3.6"/>',
    cloudoff: '<path d="M8.8 6.6A5.5 5.5 0 0 1 17.5 10.5a4 4 0 0 1 2.6 6.9M17 18.5H7a3.75 3.75 0 0 1-1.2-7.3"/><path d="M3 3l18 18"/>',
    shuffle: '<path d="M3 7h3.5c2 0 3.2 1 4.3 2.7l2.4 3.6C14.3 15 15.5 16 17.5 16H21M18 13l3 3-3 3M3 16h3.5c1.4 0 2.4-.5 3.2-1.3M14.3 8.3c.9-.8 1.9-1.3 3.2-1.3H21M18 4l3 3-3 3"/>',
    overthinking: '<path d="M12.2 12.6c0-.9-.7-1.5-1.5-1.5-1.2 0-2 1-2 2.3 0 1.7 1.4 3 3.3 3 2.4 0 4.2-1.9 4.2-4.4 0-3.1-2.5-5.4-5.6-5.4-3.8 0-6.6 3-6.6 6.7 0 4.4 3.5 7.7 8 7.7"/>',
    comparison: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="8" r="3"/><path d="M2.5 20c0-3.2 2.4-5.5 5.5-5.5s5.5 2.3 5.5 5.5M13.2 14.8c1-.2 2.1-.3 3.3-.3 3 0 5 2.3 5 5.5"/>',
    balance: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
    resilience: '<path d="M3 7l5 9 4-5 3 3 5.5-7.5"/><path d="M16 6.5h4.5V11"/><path d="M3 20h18"/>',
    consistency: '<path d="M3 20h5v-4h4.5v-4H17V8h4"/><path d="M3 20h18"/>',
    selfrespect: '<path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9.5-4-1.7-7-4.9-7-9.5V6z"/>',
    career: '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/>',
    relationships: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    selfworth: '<path d="M6.5 4h11L21 9l-9 11L3 9z"/><path d="M3 9h18M10 4L8.5 9 12 20l3.5-11L14 4"/>',
    confidence: '<path d="M5 21V4M5 4h12l-2.5 4.5L17 13H5"/>',
    insecurity: '<circle cx="12" cy="5" r="2"/><path d="M12 7v13M8.5 10.5h7M4 13.5a8 8 0 0 0 16 0"/>',
    growth: '<path d="M12 21v-9.5"/><path d="M12 11.5C12 7.4 9.2 5 5 5c0 4.1 2.8 6.5 7 6.5zM12 14c0-3.3 2.6-5.6 6.5-5.6 0 3.3-2.6 5.6-6.5 5.6z"/>'
  };
  function icon(k) { return SVG + IC[k] + '</svg>'; }
  var THEME_NAMES = {
    overthinking: 'Overthinking', comparison: 'Comparison', balance: 'Emotional balance', resilience: 'Resilience',
    consistency: 'Consistency', selfrespect: 'Self-respect', career: 'Career uncertainty', relationships: 'Relationships',
    selfworth: 'Self-worth', confidence: 'Confidence', insecurity: 'Insecurity', growth: 'Personal growth'
  };

  /* ---------- Thoughts. Attributed lines are verified public-domain translations; the rest are originals. ---------- */
  var QUOTES = [
    { q: 'There are more things, Lucilius, likely to frighten us than there are to crush us; we suffer more often in imagination than in reality.', a: 'Seneca', src: 'Letters to Lucilius XIII, tr. R. M. Gummere', c: 'overthinking' },
    { q: 'Someone else’s progress is not evidence against yours. You are not walking their road.', c: 'comparison' },
    { q: 'Men are disturbed not by the things which happen, but by the opinions about the things.', a: 'Epictetus', src: 'Enchiridion 5, tr. George Long', c: 'balance' },
    { q: 'Feeling unsure is not proof that you are not enough.', c: 'insecurity' },
    { q: 'Small and steady counts. Most of a good life is built on days that felt ordinary.', c: 'consistency' },
    { q: 'Of things some are in our power, and others are not.', a: 'Epictetus', src: 'Enchiridion 1, tr. George Long', c: 'resilience' },
    { q: 'Not knowing the next step is not the same as being lost.', c: 'career' },
    { q: 'Respect yourself enough to rest before you are empty.', c: 'selfrespect' },
    { q: 'Your worth was never the prize for a productive day.', c: 'selfworth' },
    { q: 'Confidence usually arrives after the first step, not before it.', c: 'confidence' },
    { q: 'Tell someone you value them today, plainly, while it is easy to say.', c: 'relationships' },
    { q: 'You are allowed to outgrow the version of you that was only getting by.', c: 'growth' },
    { q: 'A worried thought is not a fact. Let it pass through without signing for it.', c: 'overthinking' }
  ];

  /* ---------- State and storage ---------- */
  var state = null;
  var storageOk = true;

  function sampleEvents() {
    return [
      { id: uid(), title: 'Team stand-up', start: 540, end: 570, loc: 'Video call', src: 'google' },
      { id: uid(), title: 'Design review', start: 630, end: 690, loc: 'Room 4B', src: 'google' },
      { id: uid(), title: 'Lunch with Meera', start: 780, end: 840, loc: 'Café on the corner', src: 'apple' },
      { id: uid(), title: 'Dentist follow-up', start: 930, end: 960, loc: 'Dental clinic', src: 'apple' },
      { id: uid(), title: 'Evening run', start: 1110, end: 1170, loc: 'Park loop', src: 'google' },
      { id: uid(), title: 'Call home', start: 1230, end: 1260, loc: '', src: 'google' }
    ];
  }
  function sampleWeek(habits, t) {
    var pat = [[1, 1, 0, 1, 1, 0, 1], [1, 0, 1, 1, 0, 1, 0], [0, 1, 1, 0, 1, 0, 0], [1, 1, 1, 0, 1, 1, 1], [0, 1, 0, 1, 1, 0, 1]];
    var wd = weekday(t), out = {};
    habits.forEach(function (h, i) {
      out[h.id] = pat[i % pat.length].map(function (v, j) { return j < wd ? v : 0; });
    });
    return out;
  }
  function seed(offsetMin) {
    state = { v: 1, sample: true, settings: { offsetMin: offsetMin, offsetSource: 'default' } };
    var t = today();
    var habits = ['Morning walk', 'Stretch', 'Journal', 'No phone, first hour', 'Lights out by 11'].map(function (n) { return { id: uid(), name: n }; });
    state.focus = [
      { id: uid(), text: 'Finish the quarterly planning draft', done: false },
      { id: uid(), text: 'Thirty minutes of deep reading', done: true },
      { id: uid(), text: 'Call Dad this evening', done: false }
    ];
    state.events = { date: t, list: sampleEvents() };
    state.tasks = [
      { id: uid(), text: 'Renew car insurance', due: addDays(t, -1), done: false, src: 'google' },
      { id: uid(), text: 'Reply to Priya about Saturday', due: t, done: false, src: 'apple', pending: true },
      { id: uid(), text: 'Pay the electricity bill', due: t, done: false, src: 'google' },
      { id: uid(), text: 'Book a haircut', due: addDays(t, 2), done: false, src: 'apple' },
      { id: uid(), text: 'Pick up dry cleaning', due: null, done: false, src: 'google' },
      { id: uid(), text: 'Order printer ink', due: null, done: true, src: 'google' }
    ];
    state.habits = { list: habits, weeks: {} };
    state.habits.weeks[weekStart(t)] = sampleWeek(habits, t);
    state.quote = { date: t, shift: 0 };
    state.api = null; state.raw = null; state.outbox = [];
  }
  function load() {
    try { var raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch (e) { storageOk = false; }
  }
  /* New day or new week: reset what belongs to the day, keep everything else. */
  function ensureToday() {
    var t = today();
    if (state.events.date !== t) {
      state.events = { date: t, list: state.sample ? sampleEvents() : [] };
      if (connected()) { rederive(); }
    }
    if (state.quote.date !== t) { state.quote = { date: t, shift: 0 }; }
    var ws = weekStart(t);
    if (!state.habits.weeks[ws]) { state.habits.weeks[ws] = {}; }
    var wk = state.habits.weeks[ws];
    state.habits.list.forEach(function (h) { if (!wk[h.id]) { wk[h.id] = [0, 0, 0, 0, 0, 0, 0]; } });
    Object.keys(state.habits.weeks).forEach(function (k) { if (dayDiff(ws, k) > 56) { delete state.habits.weeks[k]; } });
    save();
  }

  /* ---------- Rendering ---------- */
  var renderedDay = '';
  var schedKey = '';

  function head(id, label, meta, ic) {
    return '<div class="sec-h"><h2 class="lbl" id="h-' + id + '"><span class="sic">' + icon(ic) + '</span>' + label + '</h2>' +
      (meta ? '<span class="meta">' + meta + '</span>' : '') + '</div>';
  }
  function more(type, id, label) {
    return '<button type="button" class="more" data-menu="' + type + ':' + id + '" aria-label="More actions for ' + esc(label) + '" aria-haspopup="menu">•••</button>';
  }
  function chk(act, id, on, label) {
    return '<button type="button" class="chk' + (on ? ' on' : '') + '" data-act="' + act + '" data-id="' + id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Mark not done: ' : 'Mark done: ') + esc(label) + '"></button>';
  }

  var WMO = { 0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Freezing fog',
    51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle',
    61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Light showers', 81: 'Showers', 82: 'Heavy showers',
    85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm, hail', 99: 'Thunderstorm, hail' };
  function weatherHtml() {
    var p = state.settings.place, w = state.weather;
    if (!p) { return '<button type="button" class="wx wx-set" data-act="settings">Set weather location</button>'; }
    if (!w) { return '<div class="wx"><div class="wx-t">–°</div><div class="wx-d"><b>Loading</b><span>' + esc(p.name) + '</span></div></div>'; }
    return '<div class="wx" aria-label="Weather in ' + esc(p.name) + '"><div class="wx-t">' + deg(w.temp) + '</div><div class="wx-d"><b>' + (WMO[w.code] || 'Unknown') + '</b>' +
      '<span>↑' + deg(w.hi) + ' ↓' + deg(w.lo) + '</span></div></div>';
  }
  function deg(v) { var r = Math.round(v); return (r < 0 ? '−' + (-r) : String(r)) + '°'; }
  function localClockOf(ms) { return fmtTime(minsOf(new Date(ms + state.settings.offsetMin * 60000)), true); }
  var STALE = 45 * 60000;
  function syncHtml() {
    var n = state.net, off = n && n.ok === false, last = n && n.lastOk;
    var stale = last && Date.now() - last > STALE;
    var t = (off || stale) && last ? localClockOf(last) : '';
    var pend = state.outbox && state.outbox.length ? ', ' + state.outbox.length + ' change' + (state.outbox.length > 1 ? 's' : '') + ' waiting to sync' : '';
    var label = (off ? 'Offline' + (last ? ', last updated ' + localClockOf(last) : '') :
      (last ? (stale ? 'Last updated ' + localClockOf(last) : 'Up to date') : 'Not updated yet')) + pend;
    return '<button type="button" class="sync" data-act="settings" aria-label="' + label + '. Open status and settings.">' +
      icon(off ? 'cloudoff' : 'cloud') + (t ? '<span>' + t + '</span>' : '') + (state.outbox && state.outbox.length ? '<span class="pc">' + state.outbox.length + '</span>' : '') + '</button>';
  }
  function sampleMark() { return state.sample ? '<span class="smp">sample</span> ' : ''; }
  function renderHeader() {
    var d = nowLocal();
    var dateTxt = DAY_SHORT[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTH_SHORT[d.getUTCMonth()];
    $('#hd').innerHTML =
      '<div><div class="clock" id="clock">' + clockHtml(d) + '</div>' +
      '<div class="date"><span id="dateTxt">' + dateTxt + '</span>' + syncHtml() + '</div></div>' +
      '<h1 class="title">Today, Unfolding</h1>' + weatherHtml();
  }
  function clockHtml(d) {
    var h = d.getUTCHours();
    return fmtTime(minsOf(d), false) + '<span class="ap">' + (h < 12 ? 'am' : 'pm') + '</span>';
  }
  function updateClock() {
    var el = $('#clock');
    if (el) { el.innerHTML = clockHtml(nowLocal()); }
  }

  function renderFocus() {
    var f = state.focus, done = f.filter(function (x) { return x.done; }).length;
    var h = head('focus', 'Today’s focus', f.length ? done + ' of ' + f.length + ' done' : '', 'focus') + '<div class="sec-b"><ol class="list">';
    f.forEach(function (x, i) {
      h += '<li class="row' + (x.done ? ' done' : '') + '">' + chk('focus-toggle', x.id, x.done, x.text) +
        '<span class="num">' + (i + 1) + '</span><span class="rtxt">' + esc(x.text) + (x.pending ? '<span class="pend">pending</span>' : '') + '</span>' + more('focus', x.id, x.text) + '</li>';
    });
    h += '</ol>';
    if (f.length < 3) { h += '<button type="button" class="addrow" data-act="add-focus"><span class="plus" aria-hidden="true">+</span>Add a priority</button>'; }
    $('#s-focus').innerHTML = h + '</div>';
  }

  function nowNext() {
    var m = minsOf(nowLocal()), list = sortedEvents(), nowId = '', nextId = '';
    list.forEach(function (e) {
      if (e.allDay) { return; }
      if (e.start <= m && m < e.end && !nowId) { nowId = e.id; }
      if (!nextId && e.start > m) { nextId = e.id; }
    });
    return { m: m, nowId: nowId, nextId: nextId, key: nowId + '|' + nextId };
  }
  function sortedEvents() {
    return state.events.list.slice().sort(function (a, b) {
      if (!!a.allDay !== !!b.allDay) { return a.allDay ? -1 : 1; }
      return a.start - b.start || a.end - b.end;
    });
  }
  function renderSchedule() {
    var nn = nowNext(), list = sortedEvents();
    schedKey = nn.key + '|' + list.map(function (e) { return !e.allDay && e.end <= nn.m ? 'p' : ''; }).join('');
    var h = head('schedule', 'Schedule', sampleMark() + list.length + ' today', 'schedule') + '<div class="sec-b" id="schedBody"><ol class="list">';
    if (!list.length) { h += '<li class="empty">Nothing scheduled. The day is yours.</li>'; }
    list.forEach(function (e) {
      var cls = e.allDay ? ' allday' : e.id === nn.nowId ? ' now' : (e.end <= nn.m ? ' past' : '');
      var tag = e.id === nn.nowId ? '<span class="tag">Now</span>' : (e.id === nn.nextId ? '<span class="tag soft">Next</span>' : '');
      h += '<li class="ev' + cls + '" data-ev="' + e.id + '"><div class="when">' + (e.allDay ? '<b>All day</b>' : '<b>' + fmtTime(e.start, false) + '</b><span>' + fmtTime(e.end, true) + '</span>') + '</div>' +
        '<div class="what"><div class="et">' + esc(e.title) + tag + (e.pending ? '<span class="pend">pending</span>' : '') + '</div>' + (e.loc ? '<div class="el">' + esc(e.loc) + '</div>' : '') + '</div>' +
        more('event', e.id, e.title) + '</li>';
    });
    h += '</ol><button type="button" class="addrow" data-act="add-event"><span class="plus" aria-hidden="true">+</span>Add an appointment</button></div>';
    $('#s-schedule').innerHTML = h;
    keepEventInView(nn);
  }
  function keepEventInView(nn) {
    var box = $('#schedBody');
    if (!box) { return; }
    var target = nn.nowId || nn.nextId;
    if (!target) { box.scrollTop = 0; return; }
    var el = $('[data-ev="' + target + '"]', box);
    var prev = el && el.previousElementSibling;
    var anchor = prev && prev.classList.contains('past') ? prev : el;
    if (anchor) { box.scrollTop = anchor.offsetTop - box.offsetTop - 2; }
  }

  function dueLabel(due, t) {
    if (!due) { return ''; }
    var diff = dayDiff(due, t);
    if (diff < 0) { return '<span class="due over">Overdue</span>'; }
    if (diff === 0) { return '<span class="due">Today</span>'; }
    if (diff === 1) { return '<span class="due">Tomorrow</span>'; }
    if (diff < 7) { return '<span class="due">' + DAY_SHORT[parseYmd(due).getUTCDay()] + '</span>'; }
    var d = parseYmd(due);
    return '<span class="due">' + d.getUTCDate() + ' ' + MONTH_SHORT[d.getUTCMonth()] + '</span>';
  }
  function taskRank(x, t) {
    if (x.done) { return 9; }
    if (!x.due) { return 5; }
    var diff = dayDiff(x.due, t);
    return diff < 0 ? 0 : diff === 0 ? 1 : 2 + Math.min(diff, 300) / 1000;
  }
  function renderTasks() {
    var t = today();
    var list = state.tasks.slice().sort(function (a, b) { return taskRank(a, t) - taskRank(b, t); });
    var open = state.tasks.filter(function (x) { return !x.done; }).length;
    var h = head('tasks', 'Tasks and reminders', sampleMark() + open + ' open', 'tasks') + '<div class="sec-b"><ul class="list">';
    if (!list.length) { h += '<li class="empty">All clear. Add a task when something comes up.</li>'; }
    list.forEach(function (x) {
      h += '<li class="row' + (x.done ? ' done' : '') + '">' + chk('task-toggle', x.id, x.done, x.text) +
        '<span class="rtxt">' + esc(x.text) + (x.pending ? '<span class="pend">pending</span>' : '') + '</span>' +
        (x.done ? '' : dueLabel(x.due, t)) + more('task', x.id, x.text) + '</li>';
    });
    $('#s-tasks').innerHTML = h + '</ul><button type="button" class="addrow" data-act="add-task"><span class="plus" aria-hidden="true">+</span>Add a task</button></div>';
  }

  function renderHabits() {
    var t = today(), wd = weekday(t), wk = state.habits.weeks[weekStart(t)] || {};
    var list = state.habits.list, done = 0, possible = list.length * (wd + 1);
    list.forEach(function (hb) { (wk[hb.id] || []).forEach(function (v, j) { if (j <= wd && v) { done++; } }); });
    var h = head('habits', 'Habits this week', list.length ? done + ' of ' + possible + ' so far' : '', 'habits') +
      '<div class="sec-b"><table class="hab"><thead><tr><th><span class="vh">Habit</span></th>';
    WEEK_LETTERS.forEach(function (l, j) { h += '<th class="' + (j === wd ? 'today' : '') + '" abbr="' + WEEK_NAMES[j] + '">' + l + '</th>'; });
    h += '</tr></thead><tbody>';
    list.forEach(function (hb) {
      var days = wk[hb.id] || [0, 0, 0, 0, 0, 0, 0];
      h += '<tr><th><button type="button" class="hname" data-menu="habit:' + hb.id + '" aria-haspopup="menu" aria-label="Actions for ' + esc(hb.name) + '">' + esc(hb.name) + '</button></th>';
      days.forEach(function (v, j) {
        var fut = j > wd;
        h += '<td><button type="button" class="hc' + (v ? ' on' : '') + (fut ? ' fut' : '') + '" data-act="habit" data-id="' + hb.id + '" data-j="' + j + '"' +
          (fut ? ' disabled' : '') + ' aria-pressed="' + !!v + '" aria-label="' + esc(hb.name) + ', ' + WEEK_NAMES[j] + '"></button></td>';
      });
      h += '</tr>';
    });
    h += '</tbody></table>';
    if (!list.length) { h += '<p class="empty">No habits yet.</p>'; }
    h += '<button type="button" class="addrow" data-act="add-habit"><span class="plus" aria-hidden="true">+</span>Add a habit</button></div>';
    var n = list.length, blocks = n > 0 && n <= 8;
    h += '<div class="chart" aria-label="Habits done each day this week"><div class="ch-h"><b>Done each day</b><span>' + (blocks ? 'one block per habit' : 'share of habits done') + '</span></div><div class="ch-row">';
    var fills = [];
    WEEK_LETTERS.forEach(function (l, j) {
      var fut = j > wd, cnt = 0;
      list.forEach(function (hb) { if ((wk[hb.id] || [])[j]) { cnt++; } });
      var pct = n ? Math.round(cnt / n * 100) : 0, bar = '';
      if (blocks) {
        bar = '<div class="seg">';
        for (var k = 0; k < n; k++) { bar += '<i class="' + (!fut && k < cnt ? 'f' : '') + '"></i>'; }
        bar += '</div>';
      } else {
        bar = '<div class="seg fill"><span data-pct="' + (fut ? 0 : pct) + '"></span></div>';
        fills.push(true);
      }
      h += '<div class="dc' + (fut ? ' fut' : '') + (j === wd ? ' today' : '') + '"><div class="dv">' + (fut ? '–' : (blocks ? cnt + '/' + n : pct + '%')) + '</div>' + bar + '<div class="dl">' + l + '</div></div>';
    });
    $('#s-habits').innerHTML = h + '</div></div>';
    if (fills.length) {
      Array.prototype.forEach.call(document.querySelectorAll('.seg.fill span'), function (s) { s.style.height = s.getAttribute('data-pct') + '%'; });
    }
  }

  function dayOfYear(t) { var d = parseYmd(t); return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5); }
  function renderThought() {
    var i = (dayOfYear(today()) + state.quote.shift) % QUOTES.length, q = QUOTES[i];
    $('#s-thought').innerHTML =
      '<span class="qic" role="img" aria-label="Theme: ' + THEME_NAMES[q.c] + '">' + icon(q.c) + '<span class="qtn" aria-hidden="true">' + THEME_NAMES[q.c] + '</span></span>' +
      '<p class="qt">“' + esc(q.q) + '”' + (q.a ? '<span class="qsrc" title="' + esc(q.src) + '">' + esc(q.a) + '</span>' : '') + '</p>' +
      '<button type="button" class="qref" data-act="shuffle" aria-label="Another thought">' + icon('shuffle') + '</button>';
  }

  function renderAll() {
    renderedDay = today();
    renderHeader(); renderFocus(); renderSchedule(); renderTasks(); renderHabits(); renderThought();
  }

  /* ---------- Toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var old = $('.toast');
    if (old) { old.parentNode.removeChild(old); }
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    $('#app').appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (t.parentNode) { t.parentNode.removeChild(t); } }, 3000);
  }

  /* ---------- Menus ---------- */
  var MENUS = {
    focus: [['edit', 'Edit'], ['up', 'Move up'], ['down', 'Move down'], ['remove', 'Remove']],
    event: [['edit', 'Edit'], ['remove', 'Remove']],
    task: [['edit', 'Edit'], ['due', 'Set due date'], ['remove', 'Remove']],
    habit: [['rename', 'Rename'], ['remove', 'Remove']]
  };
  var menu = null;
  function closeMenu() {
    var m = $('.menu');
    if (m) { m.parentNode.removeChild(m); }
    var opener = menu && $('[data-menu="' + menu.key + '"]');
    menu = null;
    return opener;
  }
  function openMenu(btn) {
    var key = btn.getAttribute('data-menu');
    if (menu && menu.key === key) { closeMenu(); return; }
    closeMenu();
    var parts = key.split(':');
    menu = { key: key, type: parts[0], id: parts[1] };
    var items = MENUS[menu.type];
    var el = document.createElement('div');
    el.className = 'menu'; el.setAttribute('role', 'menu');
    el.innerHTML = items.map(function (it) {
      return '<button type="button" role="menuitem" data-act="mi" data-k="' + it[0] + '"' + (it[0] === 'remove' ? ' class="danger"' : '') + '>' + it[1] + '</button>';
    }).join('');
    var app = $('#app'), ar = app.getBoundingClientRect(), br = btn.getBoundingClientRect();
    var mh = items.length * 39 + 8;
    var left = Math.max(8, Math.min(br.right - ar.left - 168, W - 176));
    var top = br.bottom - ar.top + 4;
    if (top + mh > H - 8) { top = Math.max(8, br.top - ar.top - mh - 4); }
    el.style.left = left + 'px'; el.style.top = top + 'px';
    app.appendChild(el);
    el.querySelector('button').focus();
  }
  function find(list, id) { for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return i; } } return -1; }

  function menuAction(k) {
    var m = menu;
    closeMenu();
    if (!m) { return; }
    if (m.type === 'focus') {
      var fi = find(state.focus, m.id);
      if (fi < 0) { return; }
      var fItem = state.focus[fi];
      if (k === 'edit') { focusForm(fItem); }
      else if (k === 'up' || k === 'down') {
        var to = k === 'up' ? fi - 1 : fi + 1;
        if (to < 0 || to >= state.focus.length) { toast(k === 'up' ? 'Already at the top' : 'Already at the bottom'); return; }
        if (focusSynced()) {
          var prevId = k === 'up' ? (fi >= 2 ? state.focus[fi - 2].id : null) : state.focus[fi + 1].id;
          enqueue({ kind: 'task', type: 'move', id: fItem.id, list: focusList(), data: { previous: prevId } });
        } else {
          var tmp = state.focus[fi]; state.focus[fi] = state.focus[to]; state.focus[to] = tmp;
          save();
        }
        renderFocus();
      } else if (k === 'remove') {
        confirmRemove('Remove this priority?', fItem.text, function () {
          if (focusSynced()) { enqueue({ kind: 'task', type: 'delete', id: fItem.id, list: focusList(), data: {} }); }
          else { state.focus.splice(find(state.focus, m.id), 1); save(); }
          renderFocus(); toast('Priority removed');
        });
      }
    } else if (m.type === 'event') {
      var ei = find(state.events.list, m.id);
      if (ei < 0) { return; }
      var ev = state.events.list[ei];
      if (connected() && (ev.ro || ev.allDay)) { toast(ev.allDay ? 'Change all-day events in Google Calendar' : 'Change repeating or shared events in Google Calendar'); return; }
      if (k === 'edit') { eventForm(ev); }
      else if (k === 'remove') {
        confirmRemove('Remove this appointment?', ev.title, function () {
          if (connected()) { enqueue({ kind: 'event', type: 'delete', id: ev.id, cal: ev.cal, data: {} }); }
          else { state.events.list.splice(find(state.events.list, m.id), 1); save(); }
          renderSchedule(); toast('Appointment removed');
        });
      }
    } else if (m.type === 'task') {
      var ti = find(state.tasks, m.id);
      if (ti < 0) { return; }
      if (k === 'edit') { taskForm(state.tasks[ti], false); }
      else if (k === 'due') { taskForm(state.tasks[ti], true); }
      else if (k === 'remove') {
        var tk = state.tasks[ti];
        confirmRemove('Remove this task?', tk.text, function () {
          if (connected()) { enqueue({ kind: 'task', type: 'delete', id: tk.id, list: tk.list, data: {} }); }
          else { state.tasks.splice(find(state.tasks, m.id), 1); save(); }
          renderTasks(); toast('Task removed');
        });
      }
    } else if (m.type === 'habit') {
      var hi = find(state.habits.list, m.id);
      if (hi < 0) { return; }
      if (k === 'rename') { habitForm(state.habits.list[hi]); }
      else if (k === 'remove') {
        confirmRemove('Remove this habit?', state.habits.list[hi].name + (habitsSynced() ? '. Its row and all its ticks are removed from the habits sheet too.' : '. Its ticks go too.'), function () {
          if (habitsSynced()) { enqueue({ kind: 'habit', type: 'delete', id: m.id, data: {} }); }
          else {
            state.habits.list.splice(find(state.habits.list, m.id), 1);
            Object.keys(state.habits.weeks).forEach(function (wk) { delete state.habits.weeks[wk][m.id]; });
            save();
          }
          renderHabits(); toast('Habit removed');
        });
      }
    }
  }

  /* ---------- Sheets (in-page forms; no browser dialogs) ---------- */
  var sheet = null;
  function openSheet(opts) {
    closeMenu();
    sheet = opts;
    $('#layer').innerHTML =
      '<button type="button" class="scrim"' + (opts.noScrimClose ? '' : ' data-act="sheet-cancel"') + ' aria-label="Close" tabindex="-1"></button>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetT"><h2 id="sheetT">' + opts.title + '</h2>' + opts.body +
      '<p class="err" id="sheetErr" role="alert"></p><div class="btns">' +
      (opts.noCancel ? '' : '<button type="button" class="btn" data-act="sheet-cancel">' + (opts.cancelLabel || 'Cancel') + '</button>') +
      (opts.saveLabel === null ? '' : '<button type="button" class="btn primary" data-act="sheet-save">' + (opts.saveLabel || 'Save') + '</button>') +
      '</div></div>';
    if (opts.onOpen) { opts.onOpen(); }
    var first = $('.sheet input');
    if (first) { first.focus(); } else { var b = $('.sheet .btn'); if (b) { b.focus(); } }
  }
  function closeSheet() { $('#layer').innerHTML = ''; sheet = null; }
  function sheetError(msg) { var e = $('#sheetErr'); if (e) { e.textContent = msg; } }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function field(id, label, value, type, extra) {
    return '<label class="field"><span>' + label + '</span><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '"' + (extra || '') + ' autocomplete="off"></label>';
  }

  function focusSynced() { return connected() && !!focusList(); }
  function habitsSynced() { return connected() && !!(state.raw && state.raw.habits); }
  function focusForm(item) {
    openSheet({
      title: item ? 'Edit priority' : 'Add a priority',
      body: field('fText', 'Priority', item ? item.text : '', 'text', ' maxlength="90"'),
      onSave: function () {
        var t = val('fText');
        if (!t) { sheetError('Write the priority first.'); return false; }
        if (focusSynced()) {
          if (item) { enqueue({ kind: 'task', type: 'update', id: item.id, list: focusList(), data: { title: t } }); }
          else { enqueue({ kind: 'task', type: 'add', id: 'tmp-' + uid(), list: focusList(), data: { title: t, done: false, atEnd: true } }); }
        } else if (item) { item.text = t; save(); }
        else { state.focus.push({ id: uid(), text: t, done: false }); save(); }
        renderFocus(); toast(item ? 'Priority updated' : 'Priority added');
        return true;
      }
    });
  }

  var dueChoice = null;
  function dueChips(current) {
    var t = today();
    var opts = [['none', 'No date', null], ['today', 'Today', t], ['tomorrow', 'Tomorrow', addDays(t, 1)], ['week', 'Next week', addDays(weekStart(t), 7)]];
    dueChoice = current || null;
    var h = '<div class="field"><span>Due</span><div class="chips">';
    opts.forEach(function (o) { h += '<button type="button" class="chip" data-act="due-chip" data-due="' + (o[2] || '') + '" aria-pressed="' + ((o[2] || null) === dueChoice) + '">' + o[1] + '</button>'; });
    h += '</div></div>' + field('fDue', 'Or pick a date', current || '', 'date', ' placeholder="YYYY-MM-DD"');
    return h;
  }
  function readDue() {
    var typed = val('fDue');
    if (typed) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(typed) || isNaN(parseYmd(typed).getTime())) { return { error: 'Use the date format YYYY-MM-DD, for example ' + addDays(today(), 3) + '.' }; }
      return { due: typed };
    }
    return { due: dueChoice };
  }
  function taskForm(item, dueOnly) {
    openSheet({
      title: dueOnly ? 'Set due date' : (item ? 'Edit task' : 'Add a task'),
      body: (dueOnly ? '<p>' + esc(item.text) + '</p>' : field('fText', 'Task', item ? item.text : '', 'text', ' maxlength="120"')) + dueChips(item ? item.due : null) +
        (!item ? '<p class="small">New tasks are saved to Google Tasks.</p>' : ''),
      onSave: function () {
        var t = dueOnly ? item.text : val('fText');
        if (!t) { sheetError('Write the task first.'); return false; }
        var d = readDue();
        if (d.error) { sheetError(d.error); return false; }
        if (connected()) {
          if (item) { enqueue({ kind: 'task', type: 'update', id: item.id, list: item.list, data: { title: t, due: d.due || null } }); }
          else { enqueue({ kind: 'task', type: 'add', id: 'tmp-' + uid(), list: null, data: { title: t, due: d.due || null, done: false } }); }
        } else if (item) {
          item.text = t; item.due = d.due || null;
          if (item.src === 'apple') { item.pending = true; }
          save();
        } else {
          state.tasks.push({ id: uid(), text: t, due: d.due || null, done: false, src: 'google' });
          save();
        }
        renderTasks(); toast(item ? (dueOnly ? 'Due date set' : 'Task updated') : 'Task added');
        return true;
      }
    });
  }
  function eventForm(item) {
    var d = item || { title: '', start: -1, end: -1, loc: '' };
    openSheet({
      title: item ? 'Edit appointment' : 'Add an appointment',
      body: field('fTitle', 'What', d.title, 'text', ' maxlength="90"') +
        '<div class="field two">' + field('fStart', 'Starts (HH:MM)', d.start >= 0 ? toHHMM(d.start) : '', 'time') + field('fEnd', 'Ends (HH:MM)', d.end >= 0 ? toHHMM(d.end) : '', 'time') + '</div>' +
        field('fLoc', 'Where (optional)', d.loc, 'text', ' maxlength="60"') +
        (!item ? '<p class="small">New appointments are saved to Google Calendar, for today.</p>' : ''),
      onSave: function () {
        var title = val('fTitle'), s = parseHHMM(val('fStart')), e = parseHHMM(val('fEnd'));
        if (!title) { sheetError('Write what the appointment is.'); return false; }
        if (s < 0 || e < 0) { sheetError('Enter start and end times as HH:MM, for example 14:30.'); return false; }
        if (e <= s) { sheetError('The end time must be after the start time.'); return false; }
        if (connected()) {
          var evData = { title: title, startMin: s, endMin: e, loc: val('fLoc'), startMs: localMsToday(s), endMs: localMsToday(e) };
          if (item) { enqueue({ kind: 'event', type: 'update', id: item.id, cal: item.cal, data: evData }); }
          else { enqueue({ kind: 'event', type: 'add', id: 'tmp-' + uid(), cal: null, data: evData }); }
        } else if (item) {
          item.title = title; item.start = s; item.end = e; item.loc = val('fLoc'); if (item.src === 'apple') { item.pending = true; }
          save();
        } else {
          state.events.list.push({ id: uid(), title: title, start: s, end: e, loc: val('fLoc'), src: 'google' });
          save();
        }
        renderSchedule(); toast(item ? 'Appointment updated' : 'Appointment added');
        return true;
      }
    });
  }
  function habitForm(item) {
    openSheet({
      title: item ? 'Rename habit' : 'Add a habit',
      body: field('fText', 'Habit', item ? item.name : '', 'text', ' maxlength="40"') + '<p class="small">Short names fit best, for example “Walk” or “Read”.</p>',
      onSave: function () {
        var n = val('fText');
        if (!n) { sheetError('Write the habit name first.'); return false; }
        if (habitsSynced()) {
          if (item) { enqueue({ kind: 'habit', type: 'update', id: item.id, data: { name: n } }); }
          else { enqueue({ kind: 'habit', type: 'add', id: 'tmp-' + uid(), data: { name: n, weekStart: weekStart(today()), days: [0, 0, 0, 0, 0, 0, 0] } }); }
        } else if (item) { item.name = n; save(); }
        else {
          var h = { id: uid(), name: n };
          state.habits.list.push(h);
          state.habits.weeks[weekStart(today())][h.id] = [0, 0, 0, 0, 0, 0, 0];
          save();
        }
        renderHabits(); toast(item ? 'Habit renamed' : 'Habit added');
        return true;
      }
    });
  }
  function confirmRemove(title, label, fn) {
    openSheet({ title: title, body: '<p>' + esc(label) + '</p>', cancelLabel: 'Keep', saveLabel: 'Remove', onSave: function () { fn(); return true; } });
  }

  var resetArmed = false, placeResults = [];
  function settingsSheet() {
    resetArmed = false; placeResults = [];
    var st = state.settings, p = st.place, w = state.weather;
    openSheet({
      title: 'Status and settings',
      saveLabel: null, cancelLabel: 'Close',
      body:
        '<div class="setrow"><span>Weather location</span><span class="val">' + (p ? esc(placeLabel(p)) : 'Not set') + '</span></div>' +
        '<div class="field two"><label class="field"><span class="vh">Search for a city</span><input id="fPlace" type="text" placeholder="Search for a city" autocomplete="off" maxlength="60"></label>' +
        '<div><button type="button" class="btn" data-act="place-find">Find</button></div></div>' +
        '<div id="placeList"></div>' +
        '<div class="setrow"><span>Weather</span><span class="val">' + (w ? 'Updated ' + localClockOf(w.at) : (p ? 'Not loaded yet' : 'Set a location first')) +
          (p ? '<button type="button" class="btn" data-act="wx-now">Update now</button>' : '') + '</span></div>' +
        '<div class="setrow"><span>Time zone</span><span class="val"><button type="button" class="btn" data-act="tz" data-d="-30" aria-label="Earlier by 30 minutes">−</button><b id="tzVal">' + offsetLabel(st.offsetMin) + '</b><button type="button" class="btn" data-act="tz" data-d="30" aria-label="Later by 30 minutes">+</button></span></div>' +
        '<p class="small">' + (st.offsetSource === 'weather' ? 'Set automatically from your weather location.' : 'Set by hand. It updates automatically once weather loads.') + '</p>' +
        googleSettings() +
        '<div class="setrow"><span>Saved on this Kindle</span><span class="val">' + (storageOk ? 'Yes' : 'No, saving failed') + '</span></div>' +
        '<div class="setrow"><span>Start over with fresh sample data</span><button type="button" class="btn" data-act="reset" id="resetBtn">Reset</button></div>' +
        '<div class="setrow"><span>Version</span><span class="val">' + VERSION + '</span></div>' +
        '<p class="small">Weather data by Open-Meteo.com (CC BY 4.0). City search by Open-Meteo geocoding (GeoNames). Fonts: Newsreader and Source Sans 3 (SIL Open Font License).</p>'
    });
  }
  function placeLabel(p) { return [p.name, p.region, p.country].filter(function (x) { return x; }).join(', '); }
  function findPlaces() {
    var q = val('fPlace'), box = document.getElementById('placeList');
    if (!box) { return; }
    if (q.length < 2) { sheetError('Type at least two letters of a city name.'); return; }
    box.innerHTML = '<p class="small">Searching…</p>';
    getJSON('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=' + encodeURIComponent(q), 20000).then(function (d) {
      placeResults = (d && d.results) || [];
      if (!placeResults.length) { box.innerHTML = '<p class="small">No places found. Check the spelling or try a nearby larger city.</p>'; return; }
      box.innerHTML = '<div class="chips">' + placeResults.map(function (r, i) {
        return '<button type="button" class="chip" data-act="place-pick" data-i="' + i + '">' + esc([r.name, r.admin1, r.country].filter(function (x) { return x; }).join(', ')) + '</button>';
      }).join('') + '</div>';
    }).catch(function () { box.innerHTML = '<p class="small">Couldn’t search right now. Check the Wi-Fi and try again.</p>'; });
  }
  function pickPlace(i) {
    var r = placeResults[i];
    if (!r) { return; }
    state.settings.place = { name: r.name, region: r.admin1 || '', country: r.country || '', lat: +r.latitude, lon: +r.longitude };
    state.weather = null; save(); closeSheet(); renderHeader();
    toast('Loading weather for ' + r.name);
    refreshWeather(true);
  }

  /* ---------- Page height (fits the browser window; 680 px on the Kindle) ---------- */
  function fitHeight() {
    var h = Math.max(680, Math.min(window.innerHeight || 680, 900));
    if (h !== H) { H = h; $('#app').style.height = h + 'px'; keepEventInView(nowNext()); }
  }

  /* ---------- Network and live weather ---------- */
  function getJSON(url, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('GET', url, true);
      x.timeout = timeoutMs || 20000;
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(new Error('Unreadable response')); }
        } else { reject(new Error('Status ' + x.status)); }
      };
      x.onerror = function () { reject(new Error('Network error')); };
      x.ontimeout = function () { reject(new Error('Timed out')); };
      x.send();
    });
  }
  var wxTimer = null, wxBusy = false, wxFails = 0;
  function scheduleWeather(ms) {
    clearTimeout(wxTimer);
    wxTimer = setTimeout(function () { refreshWeather(true); }, Math.max(15000, ms));
  }
  function refreshWeather(force) {
    var p = state.settings.place, w = state.weather;
    if (!p || wxBusy) { return; }
    if (!force && w && Date.now() - w.at < WX_EVERY - 60000) { scheduleWeather(w.at + WX_EVERY - Date.now()); return; }
    wxBusy = true;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + p.lat.toFixed(3) + '&longitude=' + p.lon.toFixed(3) +
      '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1';
    getJSON(url, 25000).then(function (d) {
      if (!d || !d.current || !d.daily || typeof d.utc_offset_seconds !== 'number') { throw new Error('Unexpected weather data'); }
      wxBusy = false; wxFails = 0;
      var off = Math.round(d.utc_offset_seconds / 60), offChanged = off !== state.settings.offsetMin;
      state.weather = { temp: d.current.temperature_2m, code: d.current.weather_code, hi: d.daily.temperature_2m_max[0], lo: d.daily.temperature_2m_min[0], at: Date.now() };
      state.settings.offsetMin = off; state.settings.offsetSource = 'weather';
      if (!connected()) { state.net = { ok: true, lastOk: Date.now() }; }
      save();
      if (offChanged) { ensureToday(); renderAll(); scheduleMinute(); } else { renderHeader(); }
      scheduleWeather(WX_EVERY);
    }).catch(function () {
      wxBusy = false; wxFails++;
      if (!connected()) { state.net = { ok: false, lastOk: state.net ? state.net.lastOk : 0 }; }
      save(); renderHeader();
      scheduleWeather(Math.min(WX_EVERY, 5 * 60000 * Math.pow(2, wxFails - 1)));
    });
  }

  /* ---------- Google connection ---------- */
  function connected() { return !!(CONFIG.scriptUrl && state.api && state.api.key); }
  function normKey(k) { return String(k || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function localMsToday(min) {
    var p = today().split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) - state.settings.offsetMin * 60000 + min * 60000;
  }
  function postJSON(url, body, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', url, true);
      x.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
      x.timeout = timeoutMs || 30000;
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(new Error('Unreadable response')); }
        } else { reject(new Error('Status ' + x.status)); }
      };
      x.onerror = function () { reject(new Error('Network error')); };
      x.ontimeout = function () { reject(new Error('Timed out')); };
      x.send(JSON.stringify(body));
    });
  }
  function api(body, key) {
    var req = Object.assign({ key: key || (state.api && state.api.key) }, body);
    return postJSON(CONFIG.scriptUrl, req, 30000).then(function (res) {
      if (res && res.error === 'unauthorized') { var e = new Error('unauthorized'); e.auth = true; throw e; }
      return res;
    });
  }

  /* Server data plus unsent local changes = what the screen shows. */
  function deriveTasks() {
    var fl = focusList();
    var list = ((state.raw && state.raw.tasks) || []).filter(function (t) { return !fl || t.list !== fl; }).map(function (t) {
      return { id: t.id, list: t.list, text: t.title, due: t.due || null, done: !!t.done, src: 'google' };
    });
    state.outbox.forEach(function (op) {
      if (op.kind !== 'task' || (fl && op.list === fl)) { return; }
      if (op.type === 'add') {
        list.push({ id: op.id, list: op.list, text: op.data.title, due: op.data.due || null, done: !!op.data.done, src: 'google', pending: true });
        return;
      }
      var i = find(list, op.id);
      if (i < 0) { return; }
      if (op.type === 'delete') { list.splice(i, 1); return; }
      var t = list[i];
      if ('title' in op.data) { t.text = op.data.title; }
      if ('due' in op.data) { t.due = op.data.due; }
      if ('done' in op.data) { t.done = op.data.done; }
      t.pending = true;
    });
    return list;
  }
  function deriveEvents() {
    var t = today(), p = t.split('-');
    var dayStart = Date.UTC(+p[0], +p[1] - 1, +p[2]) - state.settings.offsetMin * 60000, dayEnd = dayStart + 864e5;
    var list = [];
    ((state.raw && state.raw.events) || []).forEach(function (e) {
      if (e.allDay) {
        if (e.startDay <= t && t < e.endDay) { list.push({ id: e.id, cal: e.cal, title: e.title, loc: e.loc, allDay: true, start: -1, end: -1, ro: true, src: 'google' }); }
        return;
      }
      if (e.end <= dayStart || e.start >= dayEnd) { return; }
      list.push({ id: e.id, cal: e.cal, title: e.title, loc: e.loc, ro: !!e.ro, src: 'google',
        start: Math.max(0, Math.round((e.start - dayStart) / 60000)), end: Math.min(1440, Math.round((e.end - dayStart) / 60000)) });
    });
    state.outbox.forEach(function (op) {
      if (op.kind !== 'event') { return; }
      if (op.type === 'add') {
        list.push({ id: op.id, cal: null, title: op.data.title, loc: op.data.loc, start: op.data.startMin, end: op.data.endMin, src: 'google', pending: true });
        return;
      }
      var i = find(list, op.id);
      if (i < 0) { return; }
      if (op.type === 'delete') { list.splice(i, 1); return; }
      var e = list[i];
      e.title = op.data.title; e.loc = op.data.loc; e.start = op.data.startMin; e.end = op.data.endMin; e.pending = true;
    });
    return list;
  }
  function focusList() { return state.raw && state.raw.focusList; }
  function deriveFocus() {
    var fl = focusList();
    if (!fl) { return state.focus; }
    var list = state.raw.tasks.filter(function (t) { return t.list === fl; })
      .sort(function (a, b) { return a.pos < b.pos ? -1 : a.pos > b.pos ? 1 : 0; })
      .map(function (t) { return { id: t.id, list: fl, text: t.title, done: !!t.done }; });
    state.outbox.forEach(function (op) {
      if (op.kind !== 'task' || op.list !== fl) { return; }
      if (op.type === 'add') { list.push({ id: op.id, list: fl, text: op.data.title, done: !!op.data.done, pending: true }); return; }
      var i = find(list, op.id);
      if (i < 0) { return; }
      if (op.type === 'delete') { list.splice(i, 1); return; }
      var t = list[i];
      if (op.type === 'move') {
        list.splice(i, 1);
        var at = op.data.previous ? find(list, op.data.previous) + 1 : 0;
        list.splice(at, 0, t); t.pending = true; return;
      }
      if ('title' in op.data) { t.text = op.data.title; }
      if ('done' in op.data) { t.done = op.data.done; }
      t.pending = true;
    });
    return list.slice(0, 3);
  }
  function deriveHabits() {
    var rh = state.raw && state.raw.habits;
    if (!rh) { return state.habits; }
    var list = rh.list.map(function (h) { return { id: h.id, name: h.name }; });
    var days = {};
    Object.keys(rh.days || {}).forEach(function (k) { days[k] = rh.days[k].slice(); });
    state.outbox.forEach(function (op) {
      if (op.kind !== 'habit') { return; }
      if (op.type === 'add') {
        list.push({ id: op.id, name: op.data.name, pending: true });
        days[op.id] = op.data.weekStart === rh.weekStart && op.data.days ? op.data.days.slice() : [0, 0, 0, 0, 0, 0, 0];
        return;
      }
      var i = find(list, op.id);
      if (i < 0) { return; }
      if (op.type === 'delete') { list.splice(i, 1); delete days[op.id]; return; }
      if (op.type === 'update') { list[i].name = op.data.name; list[i].pending = true; return; }
      if (op.type === 'set' && op.data.weekStart === rh.weekStart) {
        if (!days[op.id]) { days[op.id] = [0, 0, 0, 0, 0, 0, 0]; }
        days[op.id][op.data.j] = op.data.done ? 1 : 0;
      }
    });
    var weeks = {}; weeks[rh.weekStart] = days;
    return { list: list, weeks: weeks };
  }
  function rederive() {
    if (!connected()) { return; }
    state.tasks = deriveTasks();
    state.events = { date: today(), list: deriveEvents() };
    state.focus = deriveFocus();
    state.habits = deriveHabits();
    var ws = weekStart(today());
    if (!state.habits.weeks[ws]) { state.habits.weeks[ws] = {}; }
  }

  /* Queue a change, show it at once, and send it soon. Unsent changes survive restarts. */
  function enqueue(op) {
    if (op.id && op.id.indexOf('tmp-') === 0 && op.type !== 'add') {
      var adds = state.outbox.filter(function (o) { return o.type === 'add' && o.id === op.id; });
      if (adds.length) {
        if (op.type === 'delete') { state.outbox = state.outbox.filter(function (o) { return o !== adds[0]; }); }
        else if (op.type === 'move') { toast('Wait a moment until it has synced, then move it'); return; }
        else if (op.type === 'set') {
          adds[0].data.weekStart = op.data.weekStart;
          if (!adds[0].data.days) { adds[0].data.days = [0, 0, 0, 0, 0, 0, 0]; }
          adds[0].data.days[op.data.j] = op.data.done ? 1 : 0;
        }
        else { Object.assign(adds[0].data, op.data); }
        save(); rederive(); updateSync(); scheduleFlush(); return;
      }
    }
    var same = (op.type === 'update' || op.type === 'set') && state.outbox.filter(function (o) {
      return o.kind === op.kind && o.type === op.type && o.id === op.id && (op.type !== 'set' || o.data.date === op.data.date);
    })[0];
    if (same) { Object.assign(same.data, op.data); }
    else { op.at = Date.now(); state.outbox.push(op); }
    save(); rederive(); updateSync(); scheduleFlush();
  }
  function opRequest(op) {
    var d = op.data;
    if (op.kind === 'habit') {
      if (op.type === 'add') { return { action: 'habit.add', name: d.name, weekStart: d.weekStart, days: d.days || null }; }
      if (op.type === 'update') { return { action: 'habit.rename', id: op.id, name: d.name }; }
      if (op.type === 'delete') { return { action: 'habit.delete', id: op.id }; }
      return { action: 'habit.set', id: op.id, date: d.date, done: !!d.done };
    }
    if (op.kind === 'task') {
      if (op.type === 'add') { return { action: 'task.add', list: op.list, title: d.title, due: d.due || null, done: !!d.done, atEnd: !!d.atEnd }; }
      if (op.type === 'move') { return { action: 'task.move', list: op.list, id: op.id, previous: d.previous || null }; }
      if (op.type === 'delete') { return { action: 'task.delete', list: op.list, id: op.id }; }
      var r = { action: 'task.update', list: op.list, id: op.id };
      if ('title' in d) { r.title = d.title; }
      if ('due' in d) { r.due = d.due; }
      if ('done' in d) { r.done = d.done; }
      return r;
    }
    if (op.type === 'add') { return { action: 'event.add', title: d.title, start: d.startMs, end: d.endMs, loc: d.loc }; }
    if (op.type === 'delete') { return { action: 'event.delete', cal: op.cal, id: op.id }; }
    return { action: 'event.update', cal: op.cal, id: op.id, title: d.title, start: d.startMs, end: d.endMs, loc: d.loc };
  }
  function flushOutbox() {
    var op = state.outbox[0];
    if (!op) { return Promise.resolve(); }
    return api(opRequest(op)).then(function (res) {
      if (res && (res.ok || res.error === 'not_found' || res.error === 'read_only' || res.error === 'bad_request')) {
        state.outbox.shift(); save();
        if (!res.ok) { toast(res.error === 'read_only' ? 'That event can only be changed in Google Calendar' : 'A change couldn’t be applied, so it was skipped'); }
        return flushOutbox();
      }
      throw new Error((res && res.error) || 'Sync failed');
    });
  }
  var gBusy = false, gTimer = null, gFails = 0, flushTimer = null;
  function scheduleGoogle(ms) { clearTimeout(gTimer); gTimer = setTimeout(function () { syncGoogle(false); }, Math.max(15000, ms)); }
  function scheduleFlush() { clearTimeout(flushTimer); flushTimer = setTimeout(function () { syncGoogle(false); }, 2500); }
  function updateSync() { var sb = $('.sync'); if (sb && !sheet) { sb.outerHTML = syncHtml(); } }
  function syncGoogle(force) {
    if (!connected() || gBusy) { return; }
    gBusy = true;
    flushOutbox().then(function () { return api({ action: 'data', force: !!force, today: today() }); }).then(function (res) {
      if (!res || !res.ok) { throw new Error((res && res.error) || 'Sync failed'); }
      gBusy = false; gFails = 0;
      var before = JSON.stringify([state.tasks, state.events.list]);
      var beforeAll = JSON.stringify([state.tasks, state.events.list, state.focus, state.habits]);
      state.raw = { tasks: res.tasks || [], events: res.events || [], defaultList: res.defaultList || null, focusList: res.focusList || null, habits: res.habits || null };
      state.net = { ok: true, lastOk: Date.now() }; state.authError = false;
      rederive(); save();
      var before2 = JSON.stringify([state.tasks, state.events.list, state.focus, state.habits]);
      if (JSON.stringify([state.tasks, state.events.list]) !== before || before2 !== beforeAll) { renderTasks(); renderSchedule(); renderFocus(); renderHabits(); }
      updateSync();
      offerCopy();
      scheduleGoogle(state.outbox.length ? 30000 : SYNC_EVERY);
    }).catch(function (err) {
      gBusy = false; gFails++;
      if (err && err.auth) { state.authError = true; }
      state.net = { ok: false, lastOk: state.net ? state.net.lastOk : 0 };
      save(); updateSync();
      scheduleGoogle(Math.min(30 * 60000, 60000 * Math.pow(2, gFails)));
    });
  }
  function googleSettings() {
    if (!CONFIG.scriptUrl) {
      return '<div class="setrow"><span>Google</span><span class="val">Not set up yet</span></div><p class="small">Add your script address to config.js on GitHub first.</p>';
    }
    if (!connected()) {
      return '<div class="setrow"><span>Google</span><span class="val">Not connected. Schedule and tasks show sample data.</span></div>' +
        field('fKey', 'Secret key from your Google script', '', 'text', ' autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx-xxxx"') +
        '<div class="btns"><button type="button" class="btn primary" data-act="g-connect">Connect</button></div>';
    }
    var n = state.net, st = state.authError ? 'The key was rejected. Disconnect and enter the current key.' :
      (n && n.lastOk ? 'Connected. Last synced ' + localClockOf(n.lastOk) + (n.ok === false ? ', offline now' : '') : 'Connected. Waiting for the first sync');
    var pend = state.outbox.length ? '<p class="small">' + state.outbox.length + ' change' + (state.outbox.length > 1 ? 's' : '') + ' waiting to be sent.</p>' : '';
    return '<div class="setrow"><span>Google</span><span class="val">' + st + '</span></div>' + pend +
      '<p class="small">Today’s focus shows the first three items of your “Focus” list in Google Tasks. Habits are saved in the Google Sheet “Today, Unfolding: Habits”.</p>' +
      '<div class="btns"><button type="button" class="btn" data-act="g-disconnect">Disconnect</button><button type="button" class="btn primary" data-act="g-sync">Sync now</button></div>';
  }
  function connectGoogle() {
    var key = normKey(val('fKey'));
    if (key.length < 16) { sheetError('Type the whole key, including every group of letters and numbers.'); return; }
    sheetError('Checking the key…');
    api({ action: 'ping' }, key).then(function (res) {
      if (!res || !res.ok) { throw new Error('Unexpected answer'); }
      stashLocal();
      state.api = { key: key }; state.sample = false; state.raw = null; state.outbox = [];
      state.tasks = []; state.events = { date: today(), list: [] }; state.authError = false;
      save(); closeSheet(); renderAll();
      toast('Connected. Loading your calendar and tasks');
      syncGoogle(true);
    }).catch(function (err) {
      sheetError(err && err.auth ? 'That key doesn’t match. Run setup in the script again and copy the key from the log.' :
        'Couldn’t reach your Google script. Check the Wi-Fi and the address in config.js.');
    });
  }
  /* One time after connecting: offer to copy the priorities and habits already on this Kindle. */
  function stashLocal() {
    var ws = weekStart(today());
    state.localCopy = {
      focus: (state.focus || []).map(function (f) { return { text: f.text, done: !!f.done }; }),
      habits: ((state.habits && state.habits.list) || []).map(function (h) {
        var wk = (state.habits.weeks && state.habits.weeks[ws]) || {};
        return { name: h.name, days: (wk[h.id] || [0, 0, 0, 0, 0, 0, 0]).slice() };
      }),
      weekStart: ws
    };
    state.copyAsked = false;
  }
  function offerCopy() {
    var lc = state.localCopy;
    if (!lc || state.copyAsked || sheet || !state.raw) { return; }
    var fl = focusList();
    var remoteFocus = state.raw.tasks.filter(function (t) { return t.list === fl; }).length;
    var remoteHabits = state.raw.habits ? state.raw.habits.list.length : 0;
    var nf = !remoteFocus && fl ? lc.focus.length : 0, nh = !remoteHabits && state.raw.habits ? lc.habits.length : 0;
    if (!nf && !nh) { state.copyAsked = true; state.localCopy = null; save(); return; }
    openSheet({
      title: 'Copy what’s on this Kindle?',
      body: '<p>Your Google account has no priorities or habits yet. This Kindle has ' +
        (nf ? nf + ' priorit' + (nf > 1 ? 'ies' : 'y') : '') + (nf && nh ? ' and ' : '') + (nh ? nh + ' habit' + (nh > 1 ? 's' : '') : '') + '.</p>' +
        '<p class="small">Copying sends them to the “Focus” list in Google Tasks and the habits sheet, with this week’s ticks. Some may be the examples the dashboard started with; you can delete those afterwards. Starting fresh leaves Google empty.</p>',
      cancelLabel: 'Start fresh', saveLabel: 'Copy them', noScrimClose: true,
      onCancel: function () { state.copyAsked = true; state.localCopy = null; save(); },
      onSave: function () {
        if (nf) { lc.focus.forEach(function (f) { enqueue({ kind: 'task', type: 'add', id: 'tmp-' + uid(), list: fl, data: { title: f.text, done: f.done, atEnd: true } }); }); }
        if (nh) { lc.habits.forEach(function (h) { enqueue({ kind: 'habit', type: 'add', id: 'tmp-' + uid(), data: { name: h.name, weekStart: lc.weekStart, days: h.days } }); }); }
        state.copyAsked = true; state.localCopy = null; save();
        renderFocus(); renderHabits(); toast('Copying to Google');
        return true;
      }
    });
  }
  function disconnectGoogle() {
    var waiting = state.outbox.length;
    openSheet({
      title: 'Disconnect Google?',
      body: '<p>The dashboard forgets your key and goes back to sample data. Nothing in your Google account changes.' +
        (waiting ? ' ' + waiting + ' unsent change' + (waiting > 1 ? 's' : '') + ' will be lost.' : '') + '</p>',
      cancelLabel: 'Keep connected', saveLabel: 'Disconnect',
      onSave: function () {
        var off = state.settings.offsetMin, place = state.settings.place, src = state.settings.offsetSource, focus = state.focus, habits = state.habits, wx = state.weather;
        seed(off);
        state.settings.place = place; state.settings.offsetSource = src; state.focus = focus; state.habits = habits; state.weather = wx;
        save(); renderAll(); toast('Disconnected from Google');
        return true;
      }
    });
  }

  /* ---------- Events ---------- */
  function onClick(e) {
    var t = e.target;
    var mb = t.closest('[data-menu]');
    if (mb) { openMenu(mb); return; }
    var a = t.closest('[data-act]');
    if (!a) { if (menu) { closeMenu(); } return; }
    var act = a.getAttribute('data-act'), id = a.getAttribute('data-id');
    if (act !== 'mi' && menu) { closeMenu(); }
    switch (act) {
      case 'mi': menuAction(a.getAttribute('data-k')); break;
      case 'focus-toggle': {
        var f = state.focus[find(state.focus, id)];
        if (f) {
          if (focusSynced()) { enqueue({ kind: 'task', type: 'update', id: f.id, list: focusList(), data: { done: !f.done } }); }
          else { f.done = !f.done; save(); }
          renderFocus(); refocus('[data-act="focus-toggle"][data-id="' + id + '"]');
        }
        break;
      }
      case 'task-toggle': {
        var k = state.tasks[find(state.tasks, id)];
        if (k) {
          if (connected()) { enqueue({ kind: 'task', type: 'update', id: k.id, list: k.list, data: { done: !k.done } }); }
          else { k.done = !k.done; if (k.src === 'apple') { k.pending = true; } save(); }
          renderTasks(); refocus('[data-act="task-toggle"][data-id="' + id + '"]');
        }
        break;
      }
      case 'habit': {
        var j = +a.getAttribute('data-j'), wk = state.habits.weeks[weekStart(today())];
        if (j > weekday(today())) { break; }
        if (!wk[id]) { wk[id] = [0, 0, 0, 0, 0, 0, 0]; }
        if (habitsSynced()) {
          var wsH = weekStart(today());
          enqueue({ kind: 'habit', type: 'set', id: id, data: { date: addDays(wsH, j), j: j, weekStart: wsH, done: !wk[id][j] } });
        } else { wk[id][j] = wk[id][j] ? 0 : 1; save(); }
        renderHabits(); refocus('[data-act="habit"][data-id="' + id + '"][data-j="' + j + '"]');
        break;
      }
      case 'shuffle': state.quote.shift = (state.quote.shift + 1) % QUOTES.length; save(); renderThought(); refocus('[data-act="shuffle"]'); break;
      case 'add-focus': focusForm(null); break;
      case 'add-task': taskForm(null, false); break;
      case 'add-event': eventForm(null); break;
      case 'add-habit': habitForm(null); break;
      case 'settings': settingsSheet(); break;
      case 'place-find': findPlaces(); break;
      case 'place-pick': pickPlace(+a.getAttribute('data-i')); break;
      case 'wx-now': closeSheet(); toast('Updating weather'); refreshWeather(true); break;
      case 'g-connect': connectGoogle(); break;
      case 'g-sync': closeSheet(); toast('Syncing with Google'); syncGoogle(true); break;
      case 'g-disconnect': disconnectGoogle(); break;
      case 'due-chip': {
        dueChoice = a.getAttribute('data-due') || null;
        Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) { c.setAttribute('aria-pressed', String(c === a)); });
        var inp = document.getElementById('fDue'); if (inp) { inp.value = ''; }
        break;
      }
      case 'tz': {
        state.settings.offsetMin = Math.max(-720, Math.min(840, state.settings.offsetMin + (+a.getAttribute('data-d'))));
        state.settings.offsetSource = 'manual'; save();
        $('#tzVal').textContent = offsetLabel(state.settings.offsetMin);
        ensureToday(); renderAll();
        break;
      }
      case 'reset': {
        if (!resetArmed) { resetArmed = true; a.textContent = 'Confirm reset'; break; }
        var off = state.settings.offsetMin; seed(off); save(); closeSheet(); renderAll(); toast('Sample data restored');
        break;
      }
      case 'sheet-cancel': {
        var opener = sheet && sheet.opener, onCancel = sheet && sheet.onCancel; closeSheet(); if (onCancel) { onCancel(); } if (opener) { refocus(opener); }
        break;
      }
      case 'sheet-save': if (sheet && sheet.onSave && sheet.onSave()) { closeSheet(); } break;
    }
  }
  function refocus(sel) { var el = $(sel); if (el) { el.focus(); } }
  function onKey(e) {
    if (e.key === 'Escape') {
      if (sheet) { if (sheet.noScrimClose) { return; } closeSheet(); return; }
      if (menu) { var op = closeMenu(); if (op) { op.focus(); } }
    }
    if (e.key === 'Enter' && sheet && e.target.id === 'fPlace') { e.preventDefault(); findPlaces(); return; }
    if (e.key === 'Enter' && sheet && e.target.id === 'fKey') { e.preventDefault(); connectGoogle(); return; }
    if (e.key === 'Enter' && sheet && e.target.tagName === 'INPUT') {
      e.preventDefault();
      if (sheet.onSave && sheet.onSave()) { closeSheet(); }
    }
  }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'fDue' && e.target.value) {
      dueChoice = null;
      Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) { c.setAttribute('aria-pressed', 'false'); });
    }
    if (sheet && e.target.tagName === 'INPUT') { sheetError(''); }
  });

  /* ---------- Clock, minute updates and wake detection ---------- */
  var minuteTimer = null, lastTick = Date.now();
  function scheduleMinute() {
    clearTimeout(minuteTimer);
    minuteTimer = setTimeout(onMinute, 60000 - (Date.now() % 60000) + 80);
  }
  function onMinute() {
    if (today() !== renderedDay) { ensureToday(); renderAll(); }
    else {
      updateClock();
      var sb = $('.sync'); if (sb && !sheet) { sb.outerHTML = syncHtml(); }
      var nn = nowNext(), list = sortedEvents();
      var key = nn.key + '|' + list.map(function (e) { return !e.allDay && e.end <= nn.m ? 'p' : ''; }).join('');
      if (key !== schedKey) { renderSchedule(); }
    }
    scheduleMinute();
  }
  function wake() {
    ensureToday(); renderAll(); scheduleMinute(); fitHeight(); refreshWeather(false);
    if (connected() && (!state.net || !state.net.lastOk || Date.now() - state.net.lastOk > 60000)) { syncGoogle(false); }
  }
  setInterval(function () {
    var n = Date.now();
    if (n - lastTick > 90000) { wake(); }
    lastTick = n;
  }, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { wake(); } });

  /* ---------- Start ---------- */
  (function detectFlexGap() {
    var d = document.createElement('div');
    d.style.display = 'flex'; d.style.flexDirection = 'column'; d.style.rowGap = '1px';
    d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div'));
    document.body.appendChild(d);
    var ok = d.scrollHeight === 1;
    d.parentNode.removeChild(d);
    if (!ok) { document.documentElement.className += ' no-fgap'; }
  })();
  var loaded = load();
  if (loaded && loaded.v === 1 && loaded.settings && loaded.habits && loaded.tasks) {
    state = loaded;
    if (!state.outbox) { state.outbox = []; }
    if (state.raw === undefined) { state.raw = null; }
    if (state.api === undefined) { state.api = null; }
  }
  else { seed(330); save(); }
  ensureToday();
  renderAll();
  fitHeight();
  scheduleMinute();
  refreshWeather(false);
  if (connected() && state.copyAsked === undefined) { stashLocal(); save(); }
  if (connected()) { rederive(); renderTasks(); renderSchedule(); renderFocus(); renderHabits(); syncGoogle(false); }
  window.addEventListener('resize', fitHeight);

  document.getElementById('app').addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
})();
