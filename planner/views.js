/* Leia's Planner 2027: screens. Layout ideas from a planner reel Leia liked (23/12); colours = her own palette. */
(function () {
'use strict';
var L = window.L, C = L.C, esc = L.esc, $ = L.$;
L.DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var YEAR = Math.max(2027, new Date().getFullYear());

var NAV = [
  ['Plan', [['today', 'Today', '☀'], ['week', 'Week', '▤'], ['month', 'Month', '▦'], ['year', 'Year', '◎']]],
  ['Grow', [['goals', 'Goals', '✦'], ['work', 'Study & Work', '✎'], ['vision', 'Vision board', '✧'], ['letters', 'Letters', '✉'], ['review', 'Review', '❍']]],
  ['Life', [['selfcare', 'Self-care', '♡'], ['reminders', 'Reminders', '⏰'], ['body', 'Body', '♢'], ['home', 'Home', '⌂'], ['books', 'Books', '❧'], ['travel', 'Travel', '✈'], ['wish', 'Wishlist', '☆']]]
];
var ALL = []; NAV.forEach(function (g) { g[1].forEach(function (x) { ALL.push(x); }); });
ALL.push(['habits', 'Habit tracker', '✿'], ['settings', 'Settings', '⚙']);
function navName(id) { var x = ALL.filter(function (a) { return a[0] === id; })[0]; return x ? x[1] : ''; }

/* ---------------- helpers ---------------- */
var TONE = { Sky: 'var(--sky)', Rose: 'var(--pink)', Pink: 'var(--pink)', Butter: 'var(--butter)', Green: 'var(--leaf)', Espresso: '#D9B3C3' };
var TINT = { Sky: 'var(--sky-tint)', Rose: 'var(--rose-tint)', Pink: 'var(--rose-tint)', Butter: 'var(--butter-tint)', Green: 'var(--leaf-tint)', Espresso: 'var(--espresso-tint)' };
function tone(c) { return TONE[c] || TONE.Sky; }
function tint(c) { return TINT[c] || TINT.Sky; }
var AREA_COL = { 'Career & Craft': 'Sky', 'Health & Energy': 'Rose', 'Learning & Growth': 'Butter', 'Joy & Adventure': 'Green' };
function hlog(d) { return L.get('habitlog', d) || { id: d, date: d, done: {} }; }
function habits() { return L.all('habits').sort(C.habits.sort); }
function hdone(d, id) { var l = L.get('habitlog', d); return !!(l && l.done && l.done[id]); }
function streak(id) {
  var d = L.today(), n = 0; if (!hdone(d, id)) d = L.addDays(d, -1);
  while (hdone(d, id) && n < 999) { n++; d = L.addDays(d, -1); }
  return n;
}
function dayStats(d) {
  var hs = habits(), hd = hs.filter(function (h) { return hdone(d, h.id); }).length;
  var ts = L.all('tasks').filter(function (t) { return t.due === d; }), td = ts.filter(function (t) { return t.status === 'Done'; }).length;
  return { done: hd + td, total: hs.length + ts.length, hd: hd, hn: hs.length, td: td, tn: ts.length };
}
function greet() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function name() { return L.settings().name || 'Leia'; }
function longDate(s) { var d = L.parse(s); return WD[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
function relChip(d) {
  var n = L.daysBetween(L.today(), d);
  if (n < 0) return '<span class="pchip late">Late</span>';
  if (n === 0) return '<span class="pchip now">Today</span>';
  if (n === 1) return '<span class="pchip">Tomorrow</span>';
  return '<span class="pchip">in ' + n + ' days</span>';
}
function ring(p, size, label) {
  size = size || 120; var r = size / 2 - 9, c = 2 * Math.PI * r; p = L.clamp(Math.round(p || 0), 0, 100);
  return '<div class="pring" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + p + '%"><svg viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ptrack)" stroke-width="10"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (p > 0 ? 'var(--pfill)' : 'none') + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg><b>' + p + '<i>%</i></b>' + (label ? '<small>' + label + '</small>' : '') + '</div>';
}
function bar(p) { p = L.clamp(Math.round(p || 0), 0, 100); return '<span class="pbar"><i style="width:' + p + '%"></i></span>'; }
/* a flower that grows with the streak: seed → sprout → bud → bloom */
var PET = { Sky: ['#EEE9FD', '#A894E6'], Rose: ['#FDE3EB', '#E07A9C'], Pink: ['#FDE3EB', '#E07A9C'], Butter: ['#FFF0D9', '#F0A866'], Green: ['#E3F6EA', '#6FBF8F'], Espresso: ['#F3E3EA', '#B07A92'] };
function flower(st, col) {
  // seed → sprout → bud → bloom, with soft gradients so it reads as a little 3D plant
  var stage = st >= 7 ? 3 : st >= 3 ? 2 : st >= 1 ? 1 : 0, pc = PET[col] || PET.Sky, g = 'fl' + (GID++);
  var s = '<svg class="flw s' + stage + '" viewBox="0 0 40 56" aria-hidden="true"><defs><radialGradient id="' + g + 'p" cx=".35" cy=".3"><stop offset="0" stop-color="' + pc[0] + '"/><stop offset="1" stop-color="' + pc[1] + '"/></radialGradient><linearGradient id="' + g + 'l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CBEBD8"/><stop offset="1" stop-color="#7FB596"/></linearGradient><radialGradient id="' + g + 'c" cx=".4" cy=".35"><stop offset="0" stop-color="#FFF1C9"/><stop offset="1" stop-color="#EDB65A"/></radialGradient></defs>' +
    '<ellipse cx="20" cy="53" rx="10" ry="2.6" fill="rgba(var(--wine-rgb),.12)"/>';
  if (!stage) return s + '<ellipse cx="20" cy="49" rx="5" ry="3.6" fill="#A8807A"/><ellipse cx="18.5" cy="48" rx="1.6" ry="1" fill="#fff" opacity=".5"/><path d="M20 45.5 q1 -3 3 -3.5" stroke="var(--stem)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
  var leafL = '<path d="M20 LY C13 LY 9.5 LZ 9.5 LW C15.5 LW 20 LV 20 LY Z" fill="url(#' + g + 'l)"/>', leafR = '<path d="M20 LY C27 LY 30.5 LZ 30.5 LW C24.5 LW 20 LV 20 LY Z" fill="url(#' + g + 'l)"/>';
  var leaf = function (t, y) { return t.replace(/LY/g, y).replace(/LZ/g, y - 4).replace(/LW/g, y - 9).replace(/LV/g, y - 5); };
  if (stage === 1) return s + '<path d="M20 53 V41" stroke="var(--stem)" stroke-width="2.6" stroke-linecap="round"/>' + leaf(leafL, 42) + leaf(leafR, 42) + '</svg>';
  var top = stage === 2 ? 24 : 21;
  s += '<path d="M20 53 Q19 38 20 ' + top + '" stroke="var(--stem)" stroke-width="2.6" fill="none" stroke-linecap="round"/>' + leaf(leafL, 47) + leaf(leafR, 41);
  if (stage === 2) return s + '<path d="M20 ' + (top + 1) + ' C13.5 ' + (top - 2) + ' 14.5 ' + (top - 12) + ' 20 ' + (top - 15) + ' C25.5 ' + (top - 12) + ' 26.5 ' + (top - 2) + ' 20 ' + (top + 1) + 'Z" fill="url(#' + g + 'p)"/><path d="M20 ' + (top + 1) + ' l-4.5 -4 M20 ' + (top + 1) + ' l4.5 -4" stroke="var(--stem)" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var cy = top - 7;
  for (var i = 0; i < 6; i++) { var a = (i * 60 - 90) * Math.PI / 180; s += '<ellipse cx="' + (20 + 7 * Math.cos(a)).toFixed(1) + '" cy="' + (cy + 7 * Math.sin(a)).toFixed(1) + '" rx="5" ry="5" fill="url(#' + g + 'p)"/>'; }
  s += '<circle cx="20" cy="' + cy + '" r="4.2" fill="url(#' + g + 'c)"/><circle cx="18.6" cy="' + (cy - 1.4) + '" r="1.1" fill="#fff" opacity=".7"/>';
  return s + '</svg>';
}
/* level from everything done in the app */
var LEVELS = [['Seed', 0], ['Sprout', 40], ['Bud', 120], ['Bloom', 300], ['Star', 600], ['Moon', 1000]];
function xp() {
  var x = 0;
  L.all('habitlog').forEach(function (l) { x += Object.keys(l.done || {}).filter(function (k) { return l.done[k]; }).length; });
  x += L.all('tasks').filter(function (t) { return t.status === 'Done'; }).length;
  L.all('goals').forEach(function (g) { x += 3 * (g.steps || []).filter(function (s) { return s.done; }).length + (g.status === 'Done' ? 20 : 0); });
  x += 10 * L.all('books').filter(function (b) { return b.status === 'Finished'; }).length;
  x += 5 * L.all('letters').length + 5 * L.all('reviews').length;
  L.all('selfcare').forEach(function (s) { x += (s.log || []).length; });
  return x;
}
function level() {
  var x = xp(), i = 0; while (i < LEVELS.length - 1 && x >= LEVELS[i + 1][1]) i++;
  var nx = LEVELS[i + 1];
  return { name: LEVELS[i][0], xp: x, next: nx ? nx[0] : '', p: nx ? 100 * (x - LEVELS[i][1]) / (nx[1] - LEVELS[i][1]) : 100, left: nx ? nx[1] - x : 0 };
}
function card(title, body, more, cls) { return '<section class="card ' + (cls || '') + '"><div class="ch"><h3>' + title + '</h3>' + (more || '') + '</div>' + body + '</section>'; }
function addBtn(c, label, preset, ghost) { return '<button class="btn' + (ghost ? ' ghost' : '') + ' sm" data-act="new" data-c="' + c + '" data-preset="' + esc(JSON.stringify(preset || {})) + '">+ ' + esc(label) + '</button>'; }
function slim(text) { return '<p class="empty">' + text + '</p>'; }

/* ---------------- routing + shell ---------------- */
function route() { var h = (location.hash || '#/today').slice(2).split('/'); var id = h[0] || 'today'; if (!SCREENS[id]) id = 'today'; return { id: id, arg: decodeURIComponent(h[1] || '') }; }
var readyOnce = false;
L.ready = function () {
  if (!readyOnce) { readyOnce = true; window.addEventListener('hashchange', function () { L.render(); window.scrollTo(0, 0); }); $('app').hidden = false; }
  L.render();
};
L.afterPull = function () { seed(); };
function seed() {
  if (L.settings().seeded) return;
  if (!L.all('habits').length) [['Morning skincare', '🧴', 'Rose'], ['Move 20 minutes', '🏃‍♀️', 'Sky'], ['Read 10 pages', '📖', 'Butter'], ['Drink 2L water', '💧', 'Green'], ['Journal', '✍️', 'Green']].forEach(function (x, i) { L.save('habits', { name: x[0], icon: x[1], color: x[2], days: '7', order: i + 1 }, true); });
  if (!L.all('selfcare').length) [['Long shower + face mask', 'Body'], ['Walk without my phone', 'Mind'], ['Nap 20 minutes', 'Rest'], ['Café + sketchbook', 'Joy'], ['Stretch before bed', 'Body'], ['Call a friend', 'Joy']].forEach(function (x) { L.save('selfcare', { name: x[0], kind: x[1] }, true); });
  L.saveSettings({ seeded: true });
}
L.render = function () {
  if (!readyOnce) return;
  var r = route(), lv = level();
  $('side').innerHTML = '<div class="brand"><span class="script">Leia\'s</span><b>Planner</b><small>' + YEAR + '</small></div><nav>' +
    NAV.map(function (g) { return '<p class="ng">' + g[0] + '</p>' + g[1].map(function (m) { return '<a href="#/' + m[0] + '" class="' + (m[0] === r.id ? 'on' : '') + '"><i>' + m[2] + '</i>' + esc(m[1]) + '</a>'; }).join(''); }).join('') +
    '</nav><a href="#/habits" class="htbtn' + (r.id === 'habits' ? ' on' : '') + '">✿ Habit tracker</a>' +
    '<div class="lvl"><small>Your level</small><b>' + lv.name + '</b>' + bar(lv.p) + '<span>' + (lv.next ? lv.left + ' points to ' + lv.next : 'Top level') + '</span></div>' +
    '<a href="#/settings" class="setl' + (r.id === 'settings' ? ' on' : '') + '">⚙ Settings</a>';
  var bn = [['today', 'Today', '☀'], ['week', 'Week', '▤'], ['__add'], ['habits', 'Habits', '✿'], ['__more', 'More', '☰']];
  $('bnav').innerHTML = bn.map(function (b) {
    if (b[0] === '__add') return '<button class="bcap" data-act="capture" aria-label="Add">+</button>';
    if (b[0] === '__more') return '<button data-act="more" class="' + (['today', 'week', 'habits'].indexOf(r.id) < 0 ? 'on' : '') + '"><i>☰</i>More</button>';
    return '<a href="#/' + b[0] + '" class="' + (r.id === b[0] ? 'on' : '') + '"><i>' + b[2] + '</i>' + b[1] + '</a>';
  }).join('');
  var h = r.id === 'today' ? '' : '<header class="phead"><h1>' + esc(navName(r.id)) + '</h1></header>';
  try { h += SCREENS[r.id](r.arg); } catch (e) { h += '<div class="card err">Something broke on this screen: ' + esc(e.message) + '</div>'; if (window.console) console.error(e); }
  var main = $('main'), key = r.id + '/' + r.arg, fresh = key !== LASTR; LASTR = key;
  main.innerHTML = h; L.loadImgs(main);
  motion(main, fresh);
};
// motion: entrance only when the page changes (not on every tick), a pop on the habit just done, count-up on rings
var LASTR = '', POP = '';
var TICK0 = L.acts.tick; L.acts.tick = function (el, e) { if (el.checked) POP = 'T|' + el.dataset.id; return TICK0.apply(this, arguments); };
function motion(main, fresh) {
  main.classList.remove('enter'); if (fresh) { void main.offsetWidth; main.classList.add('enter'); }
  if (POP && POP.indexOf('T|') === 0) { var tk = main.querySelector('input[data-act="tick"][data-id="' + POP.slice(2) + '"]'); if (tk) tk.classList.add('pop'); POP = ''; }
  if (POP) { var p = POP.split('|'), b = main.querySelector('.hcard[data-id="' + p[0] + '"][data-d="' + p[1] + '"],.hq[data-id="' + p[0] + '"][data-d="' + p[1] + '"]'); if (b) b.classList.add('pop'); POP = ''; }
  if (!fresh || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  [].forEach.call(main.querySelectorAll('.pring b'), function (b) {
    var n = parseInt(b.textContent, 10); if (!(n > 0)) return; var t0 = null, tn = b.firstChild;
    var step = function (ts) { if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / 1100), e = 1 - Math.pow(1 - k, 3); tn.nodeValue = String(Math.round(n * e)); if (k < 1) requestAnimationFrame(step); };
    tn.nodeValue = '0'; requestAnimationFrame(step);
  });
}
L.acts.more = function () {
  var m = L.modal('<h2>All pages</h2><div class="moregrid">' + ALL.map(function (x) { return '<a href="#/' + x[0] + '" data-close><i>' + x[2] + '</i>' + esc(x[1]) + '</a>'; }).join('') + '</div>');
  m.el.querySelectorAll('[data-close]').forEach(function (a) { a.addEventListener('click', function () { m.close(); }); });
};
L.acts.capture = function () {
  var t = [['tasks', 'To-do', { due: L.today() }], ['events', 'Reminder', {}], ['habits', 'Habit', {}], ['goals', 'Goal', {}], ['vision', 'Picture', {}], ['wish', 'Wish', {}], ['letters', 'Letter', {}], ['books', 'Book', {}]];
  var m = L.modal('<h2>Add</h2><div class="moregrid">' + t.map(function (x) { return '<button data-c="' + x[0] + '" data-p="' + esc(JSON.stringify(x[2])) + '">' + x[1] + '</button>'; }).join('') + '</div>');
  m.el.querySelectorAll('[data-c]').forEach(function (b) { b.addEventListener('click', function () { m.close(); L.form(b.dataset.c, null, JSON.parse(b.dataset.p)); }); });
};

/* ---------------- shared actions ---------------- */
L.acts.hday = function (el, e) {
  if (e) e.stopPropagation();
  var d = el.dataset.d; if (d > L.today()) return;
  var l = hlog(d); l.done = l.done || {};
  if (l.done[el.dataset.id]) delete l.done[el.dataset.id]; else { l.done[el.dataset.id] = true; POP = el.dataset.id + '|' + d; }
  L.save('habitlog', l);
};
L.acts.ttick = function (el, e) { e.stopPropagation(); var r = L.get('tasks', el.dataset.id); if (r) C.tasks.check.set(r, el.checked); };
document.addEventListener('submit', function (e) {
  var f = e.target; if (!f.classList) return;
  if (f.classList.contains('tadd')) {
    e.preventDefault(); var i = f.querySelector('input'), v = i.value.trim(); if (!v) return;
    L.save('tasks', { name: v, due: f.dataset.d || L.today(), status: 'To Do' });
    var sel = '.tadd[data-d="' + (f.dataset.d || '') + '"] input'; setTimeout(function () { var n = document.querySelector(sel); if (n) n.focus(); }, 60);
  }
  if (f.classList.contains('g27f')) {
    e.preventDefault(); var inp = f.querySelector('input'), t = inp.value.trim(), id = f.dataset.id, g = L.get('goals', id); if (!t || !g) return;
    g.steps = (g.steps || []).concat([{ t: t, done: false }]); L.save('goals', g);
    setTimeout(function () { var n = document.querySelector('.g27f[data-id="' + id + '"] input'); if (n) n.focus(); }, 60);
  }
  if (f.classList.contains('wsave')) {
    e.preventDefault(); var w = L.get('wish', f.dataset.id), a = L.num(f.querySelector('input').value); if (!w || !a) return;
    if (a < 1000) a = a * 1000; // "50" means 50k
    w.saved = L.num(w.saved) + a; L.save('wish', w); L.flash('Saved ' + L.money(a) + ' for ' + w.name);
  }
});
document.addEventListener('change', function (e) {
  var el = e.target;
  if (el.classList && el.classList.contains('intent')) { var d = L.get('days', el.dataset.d) || { id: el.dataset.d }; d.intention = el.value.trim(); L.save('days', d, true); L.flash('Saved'); }
});
function taskRow(t) {
  var done = t.status === 'Done';
  return '<div class="trow' + (done ? ' done' : '') + '"><input type="checkbox" data-act="ttick" data-id="' + esc(t.id) + '"' + (done ? ' checked' : '') + ' aria-label="Done"><a data-act="open" data-c="tasks" data-id="' + esc(t.id) + '">' + esc(t.name) + '</a>' + (t.time ? '<span class="tm">' + esc(t.time) + '</span>' : '') + (t.cat ? '<span class="tcat k-' + esc(String(t.cat).toLowerCase()) + '">' + esc(t.cat) + '</span>' : '') + '</div>';
}

var SCREENS = {};

/* ---------------- Today ---------------- */
var GID = 0;
function scene(p, flowers) {
  // illustrated garden with depth: dawn sky, glowing sun, layered hills, a little house; one flower per habit done today
  var g = 'sc' + (GID++);
  var s = '<svg class="scene" viewBox="0 0 360 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' +
    '<linearGradient id="' + g + 'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9D3F7"/><stop offset=".55" stop-color="#F6E3EC"/><stop offset="1" stop-color="#FDEFE2"/></linearGradient>' +
    '<radialGradient id="' + g + 's"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".55" stop-color="#F9D88E"/><stop offset="1" stop-color="#F9D88E" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="' + g + 'h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6EEDF"/><stop offset="1" stop-color="#B9DEC8"/></linearGradient>' +
    '<linearGradient id="' + g + 'h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7DDC6"/><stop offset="1" stop-color="#8FC5A6"/></linearGradient>' +
    '<radialGradient id="' + g + 'c" cx=".4" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#F3EEF8"/></radialGradient></defs>' +
    '<rect width="360" height="220" fill="url(#' + g + 'k)"/><circle class="sglow" cx="62" cy="62" r="46" fill="url(#' + g + 's)"/><circle cx="62" cy="62" r="20" fill="#FBE3A6"/>' +
    '<g fill="url(#' + g + 'c)"><path class="cl1" d="M98 58c0-9 8-15 17-13 3-8 14-11 21-5 9-3 18 4 17 13 6 1 9 6 7 11H95c-4-2-2-7 3-6z"/><path class="cl2" d="M200 34c0-7 6-11 13-10 3-6 11-8 16-4 7-2 13 3 13 10 4 1 6 5 5 8h-50c-3-2-1-5 3-4z" opacity=".9"/></g>' +
    '<path d="M0 150 Q80 108 170 136 T360 118 V220 H0Z" fill="url(#' + g + 'h1)"/>' +
    '<g transform="translate(262 104)"><path d="M0 22 L16 8 L32 22 V42 H0Z" fill="#FFF7F2" stroke="rgba(var(--wine-rgb),.18)"/><path d="M-3 23 L16 5 L35 23" fill="none" stroke="#C2557A" stroke-width="5" stroke-linejoin="round"/><rect x="12" y="28" width="8" height="14" rx="2" fill="#E89AB2"/><rect x="4" y="26" width="6" height="6" rx="1" fill="#D9D3F7"/></g>' +
    '<path d="M0 170 Q110 140 230 166 T360 158 V220 H0Z" fill="url(#' + g + 'h2)"/>';
  var cols = [['#FBD3DF', '#E889A8'], ['#E4DCFB', '#A894E6'], ['#FFE7C7', '#F2AE6B'], ['#FFFFFF', '#E6D4DC'], ['#FBD3DF', '#D9638A'], ['#DDEBFB', '#8FB0E8']];
  for (var i = 0; i < Math.min(flowers, 12); i++) {
    var x = 26 + i * 27 + (i % 2) * 6, y = 190 - (i % 3) * 7, c = cols[i % cols.length], id = g + 'f' + i;
    s += '<defs><radialGradient id="' + id + '" cx=".35" cy=".3"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></radialGradient></defs>';
    s += '<ellipse cx="' + x + '" cy="' + (y + 22) + '" rx="7" ry="2" fill="rgba(var(--wine-rgb),.12)"/><g class="gf" style="--i:' + i + ';transform-origin:' + x + 'px ' + (y + 22) + 'px"><path d="M' + x + ' ' + (y + 22) + ' Q' + (x - 2) + ' ' + (y + 10) + ' ' + x + ' ' + y + '" stroke="var(--stem)" stroke-width="2" fill="none"/><path d="M' + x + ' ' + (y + 14) + ' q-7 -2 -8 -8 q6 0 8 6z" fill="var(--leafy)"/>';
    for (var k = 0; k < 5; k++) { var a = (k * 72 - 90) * Math.PI / 180; s += '<ellipse cx="' + (x + 5 * Math.cos(a)).toFixed(1) + '" cy="' + (y + 5 * Math.sin(a)).toFixed(1) + '" rx="4.2" ry="4.2" fill="url(#' + id + ')"/>'; }
    s += '<circle cx="' + x + '" cy="' + y + '" r="2.8" fill="#F9D88E" stroke="#E5B65C" stroke-width=".6"/></g>';
  }
  return s + '</svg>';
}
SCREENS.today = function () {
  var t = L.today(), st = dayStats(t), p = st.total ? 100 * st.done / st.total : 0, day = L.get('days', t) || {};
  var evToday = L.all('events').filter(function (e) { return L.nextDate(e) === t; });
  var chips = evToday.map(function (e) { return '<span class="hchip">' + (e.kind === 'Birthday' ? '🎂 ' : '') + esc(e.name) + '</span>'; }).join('');
  if (YEAR > new Date().getFullYear()) chips += '<span class="hchip">' + L.daysBetween(t, YEAR + '-01-01') + ' days to ' + YEAR + '</span>';
  chips += '<span class="hchip">' + st.done + ' of ' + st.total + ' done</span>';
  var h = '<section class="hero"><div class="htext"><h1>' + greet() + ',<br>' + esc(name()) + '</h1><p class="hdate">' + longDate(t) + '</p><div class="hchips">' + chips + '</div>' +
    '<label class="intwrap"><small>Today’s intention</small><input class="intent" data-d="' + t + '" value="' + esc(day.intention || '') + '" placeholder="One thing that would make today good" maxlength="120"></label></div>' +
    '<div class="hart">' + scene(p, st.hd) + '<div class="hring">' + ring(p, 112, 'of today') + '</div></div></section>';
  // coming up
  var horizon = L.addDays(t, 30);
  var up = L.all('events').map(function (e) { return { d: L.nextDate(e), n: e.name, tm: e.time, c: 'events', id: e.id }; })
    .concat(L.all('projects').filter(function (x) { return x.due && x.status !== 'Done'; }).map(function (x) { return { d: x.due, n: x.name + ' deadline', c: 'projects', id: x.id }; }))
    .filter(function (x) { return x.d && x.d <= horizon && x.d >= L.addDays(t, -7); }).sort(function (a, b) { return a.d.localeCompare(b.d); }).slice(0, 6);
  var cu = up.length ? '<ul class="clist">' + up.map(function (x) { return '<li><i></i><a data-act="open" data-c="' + x.c + '" data-id="' + esc(x.id) + '">' + esc(x.n) + '</a>' + relChip(x.d) + '<span class="mut sm">' + (x.tm ? x.tm + ' · ' : '') + L.fdate(x.d) + '</span></li>'; }).join('') + '</ul>' : slim('Nothing in the next 30 days. <a href="#" data-act="new" data-c="events">+ Reminder</a>');
  h += '<div class="tgrid"><section class="card coming"><div class="ch"><h3>Coming up</h3><a href="#/reminders" class="more">See all →</a></div>' + cu + '</section>';
  // agenda & to-do
  var tasks = L.all('tasks').filter(function (x) { return x.due === t || (x.due && x.due < t && x.status !== 'Done'); }).sort(C.tasks.sort);
  var evs = evToday.slice().sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
  var ag = evs.map(function (e) { return '<div class="trow ev"><span class="dot"></span><a data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + esc(e.name) + '</a>' + (e.time ? '<span class="tm">' + esc(e.time) + '</span>' : '') + '</div>'; }).join('') + tasks.map(taskRow).join('');
  h += '<section class="card agenda"><div class="ch"><h3>Agenda & to-do</h3><span class="mut sm">' + st.td + ' of ' + st.tn + ' done</span><a href="#/week" class="more">Week →</a></div>' + (ag || '') + '<form class="tadd" data-d="' + t + '"><input placeholder="+ Add a to-do and press Enter" aria-label="Add a to-do for today"></form></section></div>';
  // habits
  var hs = habits();
  h += '<section class="card hcards"><div class="ch"><h3>Today’s habits</h3><span class="mut sm">' + st.hd + ' of ' + st.hn + ' done</span><a href="#/habits" class="more">Tracker →</a></div>';
  h += hs.length ? '<div class="hgrid">' + hs.map(function (x) {
    var on = hdone(t, x.id), s = streak(x.id);
    return '<button class="hcard' + (on ? ' on' : '') + '" style="--hc:' + tone(x.color) + ';--ht:' + tint(x.color) + '" data-act="hday" data-d="' + t + '" data-id="' + esc(x.id) + '" aria-pressed="' + on + '"><span class="hic">' + esc(x.icon || '✿') + '</span><span class="hck" aria-hidden="true">' + (on ? '✓' : '') + '</span><b>' + esc(x.name) + '</b><small>' + (s ? s + ' day streak' : 'Start today') + '</small>' + flower(s, x.color) + '</button>';
  }).join('') + '</div>' : slim('No habits yet. ' + '<a href="#" data-act="new" data-c="habits">+ Habit</a>');
  return h + '</section>';
};

/* ---------------- Week ---------------- */
SCREENS.week = function () {
  var off = L.vs.wk || 0, mon = L.addDays(L.monday(), 7 * off), t = L.today(), hs = habits();
  var h = '<div class="daynav"><button class="btn ghost sm" data-act="wk" data-n="-1" aria-label="Previous week">‹</button><b>' + L.fdate(mon) + ' – ' + L.fdate(L.addDays(mon, 6)) + '</b><button class="btn ghost sm" data-act="wk" data-n="1" aria-label="Next week">›</button>' + (off ? '<button class="btn ghost sm" data-act="wk" data-n="0">This week</button>' : '') + '</div><div class="wgrid">';
  for (var i = 0; i < 7; i++) {
    var d = L.addDays(mon, i), st = dayStats(d), ev = L.all('events').filter(function (e) { return L.nextDate(e) === d; });
    var ts = L.all('tasks').filter(function (x) { return x.due === d; }).sort(C.tasks.sort);
    h += '<section class="card wday' + (d === t ? ' today' : '') + '"><div class="wdh"><b>' + L.DOW[i] + '</b><span>' + L.parse(d).getDate() + '</span>' + (hs.length && d <= t ? '<small title="Habits done">' + st.hd + '/' + st.hn + ' ✿</small>' : '') + '</div>' +
      ev.map(function (e) { return '<a class="wev" data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + (e.time ? e.time + ' ' : '') + esc(e.name) + '</a>'; }).join('') +
      ts.map(taskRow).join('') + '<form class="tadd" data-d="' + d + '"><input placeholder="+ Add" aria-label="Add a to-do on ' + L.DOW[i] + '"></form></section>';
  }
  return h + '</div>';
};
L.acts.wk = function (el) { var n = +el.dataset.n; L.vs.wk = n === 0 ? 0 : (L.vs.wk || 0) + n; L.render(); };

/* ---------------- Month ---------------- */
SCREENS.month = function () {
  var st = L.vs.month = L.vs.month || { month: L.monthKey() }, mk = st.month, hs = habits().length;
  var grid = L.monthGrid(mk, function (d) {
    var ev = L.all('events').filter(function (e) { return L.nextDate(e) === d || (e.date === d); });
    var ts = L.all('tasks').filter(function (x) { return x.due === d; }), td = ts.filter(function (x) { return x.status === 'Done'; }).length;
    var s = dayStats(d);
    return ev.slice(0, 2).map(function (e) { return '<a class="ev" data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + esc(e.name) + '</a>'; }).join('') +
      (ts.length ? '<span class="mtask">' + td + '/' + ts.length + ' to-dos</span>' : '') +
      (hs && d <= L.today() && s.hd ? '<span class="mh" style="opacity:' + (0.35 + 0.65 * s.hd / hs).toFixed(2) + '" title="' + s.hd + ' habits done">✿</span>' : '');
  }, 'month');
  var mg = L.all('goals').filter(function (g) { return g.status === 'Active' && g.target && g.target.slice(0, 7) === mk; });
  return '<section class="card">' + grid + '</section>' + (mg.length ? card('Due this month', '<ul class="clist">' + mg.map(function (g) { return '<li><i></i><a data-act="open" data-c="goals" data-id="' + esc(g.id) + '">' + esc(g.name) + '</a><span class="mut sm">' + L.fdate(g.target) + '</span></li>'; }).join('') + '</ul>') : '');
};

/* ---------------- Year ---------------- */
SCREENS.year = function () {
  var t = L.today(), y = YEAR, start = y + '-01-01', hs = habits().length, started = t >= start;
  var dayN = started ? L.daysBetween(start, t) + 1 : 0, total = L.daysBetween(start, (y + 1) + '-01-01');
  var h = '<section class="card yhead"><div><h2>' + y + '</h2><p class="mut">' + (started ? 'Day ' + dayN + ' of ' + total + ' · ' + (total - dayN) + ' days left' : 'Starts in ' + L.daysBetween(t, start) + ' days') + '</p>' + bar(100 * dayN / total) + '</div></section><div class="ygrid">';
  for (var m = 0; m < 12; m++) {
    var mk = y + '-' + (m < 9 ? '0' : '') + (m + 1), days = new Date(y, m + 1, 0).getDate(), first = (new Date(y, m, 1).getDay() + 6) % 7;
    h += '<section class="card ymon"><b>' + MONTHS[m] + '</b><div class="ymg">';
    for (var b = 0; b < first; b++) h += '<i class="blank"></i>';
    for (var d = 1; d <= days; d++) {
      var ds = mk + '-' + (d < 10 ? '0' : '') + d, s = ds <= t && hs ? dayStats(ds).hd / hs : 0, ev = L.all('events').some(function (e) { return L.nextDate(e) === ds || e.date === ds; });
      h += '<i class="' + (ds === t ? 'today ' : '') + (ev ? 'ev' : '') + '" style="' + (s ? '--a:' + s.toFixed(2) : '') + '" title="' + L.fdate(ds) + '"></i>';
    }
    h += '</div></section>';
  }
  return h + '</div><p class="mut sm mt">Each square fills with green as you complete your habits. A dot means something is planned.</p>';
};

/* ---------------- Goals: one board, a column per life area, to-do style ---------------- */
SCREENS.goals = function () {
  var gs = L.all('goals').filter(function (g) { return g.status !== 'Dropped'; }), avg = gs.length ? Math.round(L.sum(gs, function (g) { return L.prog('goals', g); }) / gs.length) : 0, done = gs.filter(function (g) { return g.status === 'Done'; }).length;
  var h = '<section class="card ghead">' + ring(avg, 84) + '<div class="grow"><h2>' + YEAR + ' goals</h2><p class="mut sm">' + (gs.length ? gs.length + ' goals · ' + done + ' done' : 'Pick a few things that would make ' + YEAR + ' a good year. Three to five is plenty.') + '</p></div>' + addBtn('goals', 'Goal') + '</section><div class="g27b">';
  h += L.AREAS.map(function (a) {
    var list = gs.filter(function (g) { return g.area === a; }), ap = list.length > 1 ? Math.round(L.sum(list, function (g) { return L.prog('goals', g); }) / list.length) : null;
    return '<section class="card g27col" style="--ac:' + tone(AREA_COL[a]) + '"><div class="g27ch"><i></i><h3>' + esc(a) + '</h3>' + (ap != null ? '<b>' + ap + '%</b>' : '') + '</div>' + list.map(function (g) {
      var p = L.prog('goals', g), dn = g.status === 'Done', st = g.steps || [];
      return '<div class="g27t' + (dn ? ' done' : '') + '"><div class="g27r"><input type="checkbox" data-act="gdone" data-id="' + esc(g.id) + '"' + (dn ? ' checked' : '') + ' aria-label="Goal done"><a class="g27n" data-act="open" data-c="goals" data-id="' + esc(g.id) + '">' + esc(g.name) + '</a><span class="g27p">' + Math.round(p) + '%</span></div>' +
        (st.length ? '<ul class="g27s">' + st.map(function (x, i) { return '<li class="' + (x.done ? 'on' : '') + '"><label><input type="checkbox" data-act="gstep" data-id="' + esc(g.id) + '" data-i="' + i + '"' + (x.done ? ' checked' : '') + '><span>' + esc(x.t) + '</span></label></li>'; }).join('') + '</ul>' : '') +
        (dn ? '' : '<form class="g27f" data-id="' + esc(g.id) + '"><input placeholder="+ milestone" aria-label="Add a milestone"></form>') + '</div>';
    }).join('') + '<a href="#" class="g27add" data-act="new" data-c="goals" data-preset="' + esc(JSON.stringify({ area: a })) + '">+ goal</a></section>';
  }).join('');
  return h + '</div>';
};
L.acts.gdone = function (el, e) { e.stopPropagation(); var g = L.get('goals', el.dataset.id); if (!g) return; g.status = el.checked ? 'Done' : 'Active'; L.save('goals', g); if (el.checked) L.flash('Goal done 🎉'); };
L.acts.gstep = function (el, e) { e.stopPropagation(); var g = L.get('goals', el.dataset.id); if (!g || !g.steps || !g.steps[+el.dataset.i]) return; g.steps[+el.dataset.i].done = el.checked; L.save('goals', g); };

/* ---------------- Study & Work ---------------- */
SCREENS.work = function () { return L.collView('work', 'projects', { addLabel: 'Project or course' }); };

/* ---------------- Vision board: folders, ready-made tiles, bingo ---------------- */
var TILES = ['Stay in my own lane', 'Soft life, strong mind', 'I finish what I start', 'Healthy, rested, glowing', 'Say yes to adventures', 'Money flows to me', 'Learn something every week', 'Home feels calm', 'More time with my people', 'Be proud of my work'];
var FCOL = ['Sky', 'Butter', 'Green', 'Rose'];
var FOLD = ['#8E2C4E', '#5C1A33', '#A87882', '#C96F92', '#B59A86', '#7A4B63', '#D08AA5', '#9F6B7E'];
function vtile(v) {
  if (v.photo) return '<a class="vt" data-act="open" data-c="vision" data-id="' + esc(v.id) + '"><img data-img="' + esc(v.photo) + '" alt="">' + (v.caption ? '<span>' + esc(v.caption) + '</span>' : '') + '</a>';
  return '<a class="vt word" data-act="open" data-c="vision" data-id="' + esc(v.id) + '"><span>' + esc(v.caption || '') + '</span></a>';
}
SCREENS.vision = function (folder) {
  var fs = L.folders(), all = L.all('vision').sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
  var h = '<div class="ptool"><a href="#/vision" class="' + (folder ? '' : 'on') + '">All</a>' + fs.map(function (f) { return '<a href="#/vision/' + encodeURIComponent(f) + '" class="' + (folder === f ? 'on' : '') + '">' + esc(f) + '</a>'; }).join('') + '<span class="grow"></span>' + addBtn('vision', 'Picture', folder ? { folder: folder } : {}) + '</div>';
  if (folder) {
    var items = all.filter(function (v) { return v.folder === folder; });
    return h + (items.length ? '<div class="vgrid">' + items.map(vtile).join('') + '</div>' : slim('Nothing in ' + esc(folder) + ' yet. Add a picture or a ready-made tile.')) + tilesCard(folder);
  }
  if (all.length) h += '<div class="vgrid">' + all.slice(0, 8).map(vtile).join('') + '</div>';
  h += tilesCard('');
  h += '<section class="card"><div class="ch"><h3>My folders</h3><button class="btn ghost sm" data-act="fedit">Edit folders</button></div><div class="fgrid">' + fs.map(function (f, i) {
    var n = all.filter(function (v) { return v.folder === f; }).length, c = FCOL[i % FCOL.length];
    return '<a class="fold" href="#/vision/' + encodeURIComponent(f) + '" style="--fc:' + FOLD[i % FOLD.length] + '"><span class="ftab"></span><b>' + esc(f) + '</b><small>' + n + ' item' + (n === 1 ? '' : 's') + '</small></a>';
  }).join('') + '</div></section>';
  return h + bingo();
};
function tilesCard(folder) {
  return '<section class="card"><div class="ch"><h3>Ready-made tiles</h3><span class="mut sm">tap one to add it' + (folder ? ' to ' + esc(folder) : '') + '</span></div><div class="tchips">' + TILES.map(function (t) { return '<button class="chipb" data-act="vword" data-t="' + esc(t) + '" data-f="' + esc(folder) + '">' + esc(t) + '</button>'; }).join('') + '</div></section>';
}
L.acts.vword = function (el) { L.save('vision', { caption: el.dataset.t, folder: el.dataset.f || '' }); L.flash('Added to your board'); };
L.acts.fedit = function () {
  var m = L.modal('<h2>Folders</h2><p class="mut sm">One per line.</p><textarea id="fdt" rows="9">' + esc(L.folders().join('\n')) + '</textarea><div class="row end mt"><button class="btn" id="fdok">Save</button></div>');
  m.el.querySelector('#fdok').onclick = function () { var v = m.el.querySelector('#fdt').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (!v.length) return; L.saveSettings({ folders: v }); m.close(); L.render(); };
};
// starter squares she can edit (shown until she saves her own)
var BINGO = ['Watch a sunrise', 'Try a new café', 'Read a book in a day', 'Take a solo trip', 'Learn a recipe', 'Visit a museum', 'Picnic in the park', 'Digital detox day', 'Join a workshop', 'Write a letter by hand', 'Swim in the sea', 'Go to a concert', 'Free', 'Hike somewhere new', 'Make something with clay', 'Cook for friends', 'Night market walk', 'Film photo day', 'Volunteer once', 'Learn 50 new words', 'Sleep 8h for a week', 'Plant something', 'Dance class', 'Stargazing night', 'Say yes to a surprise'];
function bingo() {
  var b = (L.settings().bingo || BINGO.map(function (t) { return { t: t, done: false }; })).slice(); while (b.length < 25) b.push({ t: '', done: false });
  var edit = !!L.vs.bingoEdit, done = b.filter(function (x) { return x.t && x.done; }).length;
  return '<section class="card"><div class="ch"><h3>' + YEAR + ' Bingo</h3><span class="mut sm">' + done + ' of 25 done</span><button class="btn ghost sm" data-act="bedit">' + (edit ? 'Done editing' : 'Edit squares') + '</button></div><p class="mut sm">Little adventures for the year. Finish a row for a treat.</p><div class="bingo">' + b.map(function (x, i) {
    return edit ? '<textarea class="bin" data-i="' + i + '" rows="3" aria-label="Square ' + (i + 1) + '">' + esc(x.t) + '</textarea>' : '<button class="bsq' + (x.done ? ' on' : '') + (x.t ? '' : ' blank') + '" data-act="btog" data-i="' + i + '"' + (x.t ? '' : ' disabled') + '>' + esc(x.t || '') + '</button>';
  }).join('') + '</div></section>';
}
L.acts.bedit = function () {
  if (L.vs.bingoEdit) {
    var b = (L.settings().bingo || BINGO.map(function (t) { return { t: t, done: false }; })).slice(); while (b.length < 25) b.push({ t: '', done: false });
    document.querySelectorAll('.bin').forEach(function (ta) { var i = +ta.dataset.i; b[i] = { t: ta.value.trim(), done: ta.value.trim() ? !!b[i].done : false }; });
    L.saveSettings({ bingo: b });
  }
  L.vs.bingoEdit = !L.vs.bingoEdit; L.render();
};
L.acts.btog = function (el) { var b = (L.settings().bingo || BINGO.map(function (t) { return { t: t, done: false }; })).slice(), i = +el.dataset.i; if (!b[i] || !b[i].t) return; b[i] = { t: b[i].t, done: !b[i].done }; L.saveSettings({ bingo: b }); L.render(); };

/* ---------------- Letters ---------------- */
SCREENS.letters = function () {
  var t = L.today(), ls = L.all('letters').sort(C.letters.sort);
  var h = '<div class="ptool"><span class="mut sm">Write to your future self. A letter stays sealed until its day.</span><span class="grow"></span>' + addBtn('letters', 'Letter', { open: YEAR + '-12-31' }) + '</div>';
  if (!ls.length) return h + slim('No letters yet.');
  return h + '<div class="lgrid">' + ls.map(function (l) {
    var sealed = l.open && l.open > t;
    return '<a class="card letter' + (sealed ? ' sealed' : '') + '" data-act="' + (sealed ? 'lsealed' : 'open') + '" data-c="letters" data-id="' + esc(l.id) + '"><span class="env" aria-hidden="true">' + (sealed ? '✉' : '✉︎') + '</span><b>' + esc(l.title) + '</b><small>To ' + esc(l.to || 'Future me') + '</small><span class="mut sm">' + (sealed ? 'Sealed · opens ' + L.fdate(l.open) + ' (' + L.daysBetween(t, l.open) + ' days)' : 'Open' + (l.written ? ' · written ' + L.fdate(l.written) : '')) + '</span></a>';
  }).join('') + '</div>';
};
L.acts.lsealed = function (el) { L.confirm('This letter is sealed until its day. Open it early?', function () { L.form('letters', L.get('letters', el.dataset.id)); }); };

/* ---------------- Review ---------------- */
SCREENS.review = function () {
  var mon = L.monday(), wkTitle = 'Week of ' + L.fdate(mon), rv = L.all('reviews'), cur = rv.filter(function (r) { return r.kind === 'Week' && r.start === mon; })[0];
  var hs = habits().length, hd = 0, td = 0, sc = 0;
  for (var i = 0; i < 7; i++) { var d = L.addDays(mon, i); if (d > L.today()) break; var s = dayStats(d); hd += s.hd; td += s.td; }
  L.all('selfcare').forEach(function (x) { (x.log || []).forEach(function (d) { if (d >= mon) sc++; }); });
  var days = Math.min(7, L.daysBetween(mon, L.today()) + 1);
  var h = '<section class="card rnow"><div class="ch"><h3>This week so far</h3></div><div class="stats"><div><b>' + td + '</b><small>to-dos done</small></div><div><b>' + (hs ? Math.round(100 * hd / (hs * days)) : 0) + '%</b><small>habits kept</small></div><div><b>' + sc + '</b><small>self-care moments</small></div><div><b>' + L.all('goals').reduce(function (n, g) { return n + (g.steps || []).filter(function (x) { return x.done; }).length; }, 0) + '</b><small>milestones ticked (all time)</small></div></div>' +
    (cur ? '<button class="btn ghost" data-act="open" data-c="reviews" data-id="' + esc(cur.id) + '">Open this week’s review</button>' : '<button class="btn" data-act="new" data-c="reviews" data-preset="' + esc(JSON.stringify({ title: wkTitle, kind: 'Week', start: mon })) + '">Write this week’s review</button>') + '</section>';
  var mk = L.monthKey(), mt = L.fmonth(mk), mr = rv.filter(function (r) { return r.kind === 'Month' && r.start === mk + '-01'; })[0];
  if (+L.today().slice(8) >= 25 || mr) h += '<p class="mt">' + (mr ? '<a href="#" data-act="open" data-c="reviews" data-id="' + esc(mr.id) + '">Open ' + esc(mt) + ' review</a>' : '<a href="#" data-act="new" data-c="reviews" data-preset="' + esc(JSON.stringify({ title: mt, kind: 'Month', start: mk + '-01' })) + '">+ Review ' + esc(mt) + '</a>') + '</p>';
  return h + '<h3 class="sh mt2">Past reviews</h3>' + L.collView('reviews', 'reviews', { noAdd: true });
};

/* ---------------- Self-care ---------------- */
SCREENS.selfcare = function () {
  var t = L.today(), mon = L.monday(), all = L.all('selfcare'), kinds = ['Rest', 'Body', 'Mind', 'Joy'], kc = { Rest: 'Sky', Body: 'Rose', Mind: 'Butter', Joy: 'Green' };
  var wk = 0; all.forEach(function (x) { (x.log || []).forEach(function (d) { if (d >= mon) wk++; }); });
  var h = '<div class="ptool"><span class="mut sm">' + wk + ' self-care moment' + (wk === 1 ? '' : 's') + ' this week</span><span class="grow"></span>' + addBtn('selfcare', 'Idea') + '</div><div class="scgrid">';
  h += kinds.map(function (k) {
    var list = all.filter(function (x) { return (x.kind || 'Rest') === k; });
    return '<section class="card sck" style="--ac:' + tone(kc[k]) + ';--at:' + tint(kc[k]) + '"><div class="ch"><h3>' + k + '</h3></div>' + (list.length ? list.map(function (x) {
      var on = (x.log || []).indexOf(t) >= 0, n = (x.log || []).filter(function (d) { return d.slice(0, 7) === t.slice(0, 7); }).length;
      return '<div class="trow' + (on ? ' done' : '') + '"><input type="checkbox" data-act="sctick" data-id="' + esc(x.id) + '"' + (on ? ' checked' : '') + ' aria-label="Did it today"><a data-act="open" data-c="selfcare" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>' + (n ? '<span class="tm">' + n + '× this month</span>' : '') + '</div>';
    }).join('') : slim('<a href="#" data-act="new" data-c="selfcare" data-preset=\'{"kind":"' + k + '"}\'>+ idea</a>')) + '</section>';
  }).join('');
  return h + '</div>';
};
L.acts.sctick = function (el, e) { e.stopPropagation(); var x = L.get('selfcare', el.dataset.id); if (!x) return; var t = L.today(), lg = (x.log || []).filter(function (d) { return d !== t; }); if (el.checked) lg.push(t); x.log = lg; L.save('selfcare', x); };

/* ---------------- Reminders ---------------- */
SCREENS.reminders = function () { return L.collView('reminders', 'events', { addLabel: 'Reminder' }); };

/* ---------------- Body ---------------- */
SCREENS.body = function () {
  var bs = L.all('body').sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }), last = bs[bs.length - 1] || {}, h = '';
  if (bs.length) {
    var tiles = [['Weight', last.weight ? last.weight + ' kg' : '–'], ['Waist', last.waist ? last.waist + ' cm' : '–'], ['Sleep', last.sleep ? last.sleep + ' h' : '–'], ['Energy', last.energy ? last.energy + '/5' : '–']];
    h += '<section class="card"><div class="ch"><h3>Latest · ' + L.fdate(last.date) + '</h3></div><div class="stats">' + tiles.map(function (x) { return '<div><b>' + x[1] + '</b><small>' + x[0] + '</small></div>'; }).join('') + '</div></section>';
    var w = bs.filter(function (b) { return b.weight; }).map(function (b) { return { x: b.date, y: b.weight }; });
    if (w.length > 1) h += card('Weight', L.lineChart(w, {}));
  }
  return h + L.collView('body', 'body', { addLabel: 'Check-in' });
};

/* ---------------- Home ---------------- */
SCREENS.home = function () {
  var t = L.today(), cs = L.all('chores').sort(C.chores.sort), dueN = cs.filter(function (c) { return L.choreDue(c) <= t; });
  var row = function (c) { var d = L.choreDue(c), late = d < t; return '<div class="trow"><input type="checkbox" data-act="chdone" data-id="' + esc(c.id) + '" aria-label="Done today"><a data-act="open" data-c="chores" data-id="' + esc(c.id) + '">' + esc(c.name) + '</a><span class="tcat">' + esc(c.room || '') + '</span>' + (d <= t ? relChip(d) : '<span class="tm">' + L.fdate(d) + '</span>') + '</div>'; };
  var h = '<div class="ptool"><span class="mut sm">' + (cs.length ? dueN.length + ' chore' + (dueN.length === 1 ? '' : 's') + ' due' : 'Add the chores you repeat, and how often') + '</span><span class="grow"></span>' + addBtn('chores', 'Chore') + '</div>';
  if (!cs.length) return h;
  h += '<div class="tgrid">' + card('Due now', dueN.length ? dueN.map(row).join('') : slim('All done. The house says thank you.'));
  var later = cs.filter(function (c) { return L.choreDue(c) > t; });
  return h + card('Coming later', later.length ? later.map(row).join('') : slim('Nothing else scheduled.')) + '</div>';
};
L.acts.chdone = function (el, e) { e.stopPropagation(); var c = L.get('chores', el.dataset.id); if (!c) return; c.last = L.today(); L.save('chores', c); L.flash('Done · next ' + L.fdate(L.choreDue(c))); };

/* ---------------- Books ---------------- */
SCREENS.books = function () {
  var bs = L.all('books'), reading = bs.filter(function (b) { return b.status === 'Reading'; }), fin = bs.filter(function (b) { return b.status === 'Finished' && String(b.finished || '').slice(0, 4) === String(YEAR); }).length, goal = +(L.settings().bookGoal || 12);
  var h = '<section class="card bhead"><div class="stats"><div><b>' + fin + '<i>/' + goal + '</i></b><small>read in ' + YEAR + '</small></div><div><b>' + reading.length + '</b><small>reading now</small></div><div><b>' + bs.filter(function (b) { return b.status === 'Want to read'; }).length + '</b><small>want to read</small></div></div>' + bar(100 * fin / goal) + '</section>';
  if (reading.length) h += card('Reading now', reading.map(function (b) { var p = L.prog('books', b); return '<div class="trow"><a data-act="open" data-c="books" data-id="' + esc(b.id) + '">' + esc(b.title) + '</a><span class="tm">' + (p != null ? Math.round(p) + '%' : '') + '</span></div>' + (p != null ? bar(p) : ''); }).join(''));
  return h + L.collView('books', 'books', { addLabel: 'Book' });
};

/* ---------------- Travel ---------------- */
SCREENS.travel = function () {
  var t = L.today(), next = L.all('trips').filter(function (x) { return x.start && x.start >= t && x.status !== 'Done'; }).sort(C.trips.sort)[0], h = '';
  if (next) { var pk = next.pack || [], pd = pk.filter(function (x) { return x.done; }).length; h += '<section class="card nexttrip"><small>Next trip</small><h2>' + esc(next.name) + '</h2><p><b>' + L.daysBetween(t, next.start) + '</b> days to go · ' + L.fdate(next.start) + (next.end ? ' – ' + L.fdate(next.end) : '') + '</p>' + (pk.length ? '<span class="mut sm">Packed ' + pd + ' of ' + pk.length + '</span>' + bar(100 * pd / pk.length) : '<a href="#" data-act="open" data-c="trips" data-id="' + esc(next.id) + '">+ packing list</a>') + '</section>'; }
  return h + L.collView('travel', 'trips', { addLabel: 'Trip' });
};

/* ---------------- Wishlist ---------------- */
SCREENS.wish = function () {
  var ws = L.all('wish'), f = L.vs.wishF || 'All', open = ws.filter(function (w) { return !w.got; });
  var cost = L.sum(open, function (w) { return w.cost; }), saved = L.sum(open, function (w) { return w.saved; });
  var close = open.filter(function (w) { return L.num(w.cost) > 0; }).sort(function (a, b) { return L.prog('wish', b) - L.prog('wish', a); })[0];
  var h = '<section class="card"><div class="stats"><div><b>' + open.length + '</b><small>wishes</small></div><div><b>' + L.money(cost) + '</b><small>to save in total</small></div><div><b>' + L.money(saved) + '</b><small>saved so far</small></div><div><b>' + ws.filter(function (w) { return w.got; }).length + '</b><small>came true</small></div></div></section>';
  if (close) { var cp = Math.round(L.prog('wish', close)); h += '<section class="card closest"><small>Closest to coming true</small><h2>' + esc(close.name) + '</h2><p class="mut sm">' + L.money(close.saved || 0) + ' of ' + L.money(close.cost) + (cp >= 100 ? ' · ready to buy, treat yourself' : ' · ' + L.money(L.num(close.cost) - L.num(close.saved)) + ' to go') + '</p>' + bar(cp) + '</section>'; }
  h += '<div class="ptool">' + ['All', 'To have', 'To do', 'Came true'].map(function (x) { return '<button data-act="wf" data-f="' + x + '" class="' + (f === x ? 'on' : '') + '">' + x + '</button>'; }).join('') + '<span class="grow"></span>' + addBtn('wish', 'Wish') + '</div>';
  var list = ws.filter(function (w) { return f === 'All' ? !w.got : f === 'Came true' ? w.got : !w.got && w.kind === f; }).sort(function (a, b) { return (+b.love || 0) - (+a.love || 0); });
  if (!list.length) return h + slim(f === 'Came true' ? 'Nothing ticked off yet.' : 'No wishes here yet.');
  return h + '<div class="wgrid2">' + list.map(function (w) {
    var p = L.prog('wish', w), love = +w.love || 0;
    return '<section class="card wcard' + (w.got ? ' got' : '') + '">' + (w.photo ? '<img data-img="' + esc(w.photo) + '" class="wimg" alt="">' : '') + '<div class="wtop"><span class="tcat">' + esc(w.kind || 'To have') + '</span><span class="hearts" aria-label="' + love + ' of 3">' + '♥♥♥'.slice(0, love) + '<i>' + '♥♥♥'.slice(love) + '</i></span></div><a class="wname" data-act="open" data-c="wish" data-id="' + esc(w.id) + '">' + esc(w.name) + '</a>' + (w.when ? '<span class="mut sm">' + esc(w.when) + '</span>' : '') +
      (L.num(w.cost) ? '<div class="wmoney"><span>' + L.money(w.saved || 0) + ' of ' + L.money(w.cost) + '</span>' + bar(p) + '</div>' + (w.got ? '' : '<form class="wsave" data-id="' + esc(w.id) + '"><input inputmode="numeric" placeholder="+ add savings (50 = 50k)" aria-label="Add savings"></form>') : '') +
      '<label class="wgot"><input type="checkbox" data-act="wgot" data-id="' + esc(w.id) + '"' + (w.got ? ' checked' : '') + '> ' + (w.kind === 'To do' ? 'Did it' : 'Got it') + '</label></section>';
  }).join('') + '</div>';
};
L.acts.wf = function (el) { L.vs.wishF = el.dataset.f; L.render(); };
L.acts.wgot = function (el, e) { e.stopPropagation(); var w = L.get('wish', el.dataset.id); if (!w) return; w.got = el.checked; w.gotOn = el.checked ? L.today() : ''; L.save('wish', w); if (el.checked) L.flash('A wish came true ✨'); };

/* ---------------- Habit tracker ---------------- */
SCREENS.habits = function () {
  var t = L.today(), mk = L.vs.hmonth || t.slice(0, 7), y = +mk.slice(0, 4), mo = +mk.slice(5, 7), days = new Date(y, mo, 0).getDate(), hs = habits();
  var h = '<div class="daynav"><button class="btn ghost sm" data-act="hmon" data-n="-1" aria-label="Previous month">‹</button><b>' + MONTHS[mo - 1] + ' ' + y + '</b><button class="btn ghost sm" data-act="hmon" data-n="1" aria-label="Next month"' + (mk >= t.slice(0, 7) ? ' disabled' : '') + '>›</button><span class="grow"></span>' + addBtn('habits', 'Habit', { order: hs.length + 1, color: L.COLORS[hs.length % 4] }) + '</div>';
  if (!hs.length) return h + slim('No habits yet.');
  return h + '<div class="hmons">' + hs.map(function (x) {
    var n = 0, cells = '';
    for (var d = 1; d <= days; d++) { var ds = mk + '-' + (d < 10 ? '0' : '') + d, on = hdone(ds, x.id), fut = ds > t; if (on) n++; cells += '<button class="hq' + (on ? ' on' : '') + (fut ? ' fut' : '') + (ds === t ? ' now' : '') + '" data-act="hday" data-d="' + ds + '" data-id="' + esc(x.id) + '" aria-pressed="' + on + '" aria-label="' + esc(x.name) + ', ' + L.fdate(ds) + '"' + (fut ? ' disabled' : '') + '>' + d + '</button>'; }
    var s = streak(x.id);
    return '<section class="card hmon" style="--hc:' + tone(x.color) + ';--ht:' + tint(x.color) + '"><div class="ch"><h3><a data-act="open" data-c="habits" data-id="' + esc(x.id) + '">' + esc((x.icon ? x.icon + ' ' : '') + x.name) + '</a></h3><span class="mut sm"><b>' + n + '</b>/' + days + (s ? ' · ' + s + ' day streak' : '') + '</span>' + flower(s, x.color) + '</div><div class="hqgrid">' + cells + '</div></section>';
  }).join('') + '</div>';
};
L.acts.hmon = function (el) { var mk = L.vs.hmonth || L.monthKey(), p = mk.split('-'), d = new Date(+p[0], +p[1] - 1 + (+el.dataset.n), 1); L.vs.hmonth = d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1); L.render(); };

/* ---------------- Settings ---------------- */
SCREENS.settings = function () {
  var s = L.settings(), lv = level();
  return card('You', '<label class="fld"><span>Name in the greeting</span><input id="stName" value="' + esc(s.name || 'Leia') + '"></label><label class="fld"><span>Books to read in ' + YEAR + '</span><input id="stBook" type="number" min="1" value="' + esc(s.bookGoal || 12) + '"></label><button class="btn" data-act="stsave">Save</button>') +
    card('Your level: ' + lv.name, '<p class="mut sm">You earn points for every habit ticked (1), to-do done (1), milestone (3), goal done (20), book finished (10), letter or review written (5) and self-care moment (1). You have ' + lv.xp + ' points.</p><p class="sm">Seed → Sprout (40) → Bud (120) → Bloom (300) → Star (600) → Moon (1000)</p>') +
    card('Habits', habits().map(function (x) { return '<div class="trow"><span>' + esc(x.icon || '✿') + '</span><a data-act="open" data-c="habits" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a></div>'; }).join('') + '<p class="mt">' + addBtn('habits', 'Habit', { order: habits().length + 1 }, true) + '</p>') +
    card('Account', '<p class="mut sm">Signed in as ' + esc((L.user && L.user.email) || '') + '. Your planner data is separate from Leia’s Journey.</p><div class="row"><button class="btn ghost" data-act="backup">Download a backup</button><button class="btn ghost" data-act="signout">Sign out</button></div>');
};
L.acts.stsave = function () { L.saveSettings({ name: $('stName').value.trim() || 'Leia', bookGoal: Math.max(1, +$('stBook').value || 12) }); L.flash('Saved'); L.render(); };
L.acts.backup = function () { L.exportBackup(); };
L.acts.signout = function () { L.signOut(); };
})();
