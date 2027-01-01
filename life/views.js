/* Screens: navigation, dashboard, planner, review, and the 10 life modules. */
(function () {
'use strict';
var L = window.L, C = L.C, esc = L.esc, $ = L.$;

var MODS = [
  /* 23/12 demo (Leia): Dashboard merged into Planner as its Today tab; Review + Inbox reached from Week (still routable). */
  { id: 'plan', name: 'Planner', ic: '▦', tabs: [['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['goals', 'Goals 2027'], ['habits', 'Habits']], extra: ['tasks', 'review', 'inbox'] },
  { id: 'vision', name: 'Vision board', ic: '✧' },
  { id: 'career', name: 'Career', ic: '✎', tabs: [['portfolio', 'Portfolio'], ['projects', 'Projects'], ['freelance', 'Freelance'], ['clients', 'Clients'], ['docs', 'Documents'], ['dkb', 'Design knowledge']] },
  /* 21/12 Leia removed Finance from the app (data kept; SCREENS.finance code still here, unreachable). */
  { id: 'side', name: 'Side Hustle', ic: '◈', tabs: [['streams', 'Income streams'], ['perf', 'Performance'], ['ideas', 'Ideas & research']] },
  { id: 'health', name: 'Health', ic: '♡' },
  { id: 'beauty', name: 'Beauty', ic: '❀', tabs: [['today', 'Today'], ['routine', 'Routine'], ['products', 'Products'], ['progress', 'Progress']] },
  { id: 'kb', name: 'Knowledge Hub', ic: '❖' },
  { id: 'admin', name: 'Life Admin', ic: '⌘', tabs: [['upcoming', 'Upcoming'], ['subs', 'Bills & subscriptions'], ['adocs', 'Documents'], ['dates', 'Important dates'], ['pinfo', 'Personal info']] },
  { id: 'hobby', name: 'Hobbies & Lifestyle', ic: '✿', tabs: [['reading', 'Reading'], ['events', 'Workshops & events'], ['hobbies', 'Hobbies']] },
  { id: 'study', name: 'Focus', ic: '◎', tabs: [['tt', 'Focus'], ['subjects', 'Areas']] },
  { id: 'travel', name: 'Travel', ic: '✈', tabs: [['trips', 'Trips'], ['wish', 'Wishlist']] },
  { id: 'journal', name: 'Journal', ic: '❧', tabs: [['write', 'Today'], ['archive', 'Archive'], ['reflect', 'Reflections']] },
  { id: 'notes', name: 'Notes', ic: '▤' },
  { id: 'settings', name: 'Settings', ic: '⚙' }
];
L.MODS = MODS;

function route() { var h = (location.hash || '#/plan/today').slice(2).split('/'); if (h[0] === 'dash' || !h[0]) h = ['plan', 'today'];
  if (h[0] === 'doc' && L.C[h[1]] && L.C[h[1]].doc) { var dh = L.C[h[1]].doc.home; return { m: MODS.filter(function (x) { return x.id === dh.m; })[0] || MODS[0], tab: dh.h.split('/')[2] || '', doc: { c: h[1], id: h[2] } }; } var m = MODS.filter(function (x) { return x.id === h[0]; })[0] || MODS[0]; var tab = m.tabs ? (m.extra && m.extra.indexOf(h[1]) >= 0 ? h[1] : (m.tabs.filter(function (t) { return t[0] === h[1]; })[0] || m.tabs[0])[0]) : ''; return { m: m, tab: tab, arg: h[2] }; }

/* ---------------- shell ---------------- */
var readyOnce = false;
L.ready = function () {
  if (!readyOnce) {
    readyOnce = true;
    window.addEventListener('hashchange', function () { L.render(); window.scrollTo(0, 0); });
    $('app').hidden = false;
  }
  L.render();
};
function seed() {
  // Starter areas from Leia's list (names only; she fills in the rest). Runs only after the cloud copy has loaded.
  if (L.all('areas').length || L.settings().seeded) return;
  AREAS3.forEach(function (x, i) { L.save('areas', { name: x[0], color: x[1], order: i + 1 }, true); });
  L.saveSettings({ seeded: true, areas3: true, areas4: true });
}
/* 21/12 Leia: only 3 life areas. Old areas fold into them (links moved), the rest are removed and their links cleared. Runs once. */
var AREAS3 = [['Career & Craft', 'Sky'], ['Health & Energy', 'Pink'], ['Learning & Growth', 'Butter'], ['Joy & Adventure', 'Green']];
var AREA_FOLD = { 'career / work': 0, 'career': 0, 'side hustle': 0, 'career & craft': 0, 'health': 1, 'mind & journal': 1, 'health & energy': 1, 'study & learning': 2, 'knowledge': 2, 'learning': 2, 'learning & growth': 2, 'travel': 3, 'hobbies & lifestyle': 3, 'family & friends': 3, 'joy & adventure': 3 };
function areas3() {
  if (L.settings().areas3) { areas4(); return; }
  var all = L.all('areas'), tgt = [null, null, null, null];
  all.slice().sort(C.areas.sort).forEach(function (a) { var k = AREA_FOLD[String(a.name || '').trim().toLowerCase()]; if (k != null && !tgt[k]) tgt[k] = a; });
  AREAS3.forEach(function (x, i) { var a = tgt[i] || { }; a.name = x[0]; a.color = x[1]; a.order = i + 1; tgt[i] = L.save('areas', a, true) || a; });
  var map = {};
  all.forEach(function (a) { var k = AREA_FOLD[String(a.name || '').trim().toLowerCase()]; map[a.id] = k != null ? tgt[k].id : ''; });
  tgt.forEach(function (a) { map[a.id] = a.id; });
  Object.keys(L.C).forEach(function (c) {
    var fs = (L.C[c].fields || []).filter(function (f) { return f.r === 'areas'; }); if (!fs.length) return;
    L.all(c).forEach(function (r) {
      var ch = false;
      fs.forEach(function (f) {
        var v = r[f.k];
        if (Array.isArray(v)) { var nv = v.map(function (x) { return map[x] != null ? map[x] : x; }).filter(function (x, i, arr) { return x && arr.indexOf(x) === i; }); if (nv.join() !== v.join()) { r[f.k] = nv; ch = true; } }
        else if (v && map[v] != null && map[v] !== v) { r[f.k] = map[v]; ch = true; }
      });
      if (ch) L.save(c, r, true);
    });
  });
  all.forEach(function (a) { if (map[a.id] !== a.id) L.del('areas', a.id, true); });
  L.saveSettings({ areas3: true, areas4: true });
}
// 22/12 Leia: only the Journaling habit light green (once; she can still change it in the habit form)
// 23/12 Leia: two pink habits on the dashboard; Expense tracker becomes Butter (once)
function expButter() { if (L.settings().expButter) return; L.all('habits').forEach(function (h) { if (String(h.name || '').trim().toLowerCase() === 'expense tracker' && (h.color === 'Rose' || !h.color)) { h.color = 'Butter'; L.save('habits', h, true); } }); L.saveSettings({ expButter: true }); }
function habitsGreen() { if (L.settings().habitsGreen) return; L.all('habits').forEach(function (h) { if (String(h.name || '').trim().toLowerCase() === 'journaling' && h.color !== 'Green') { h.color = 'Green'; L.save('habits', h, true); } }); L.saveSettings({ habitsGreen: true }); }
// 21/12 4th area (Leia): travel, hobbies, people
function areas4() {
  if (L.settings().areas4) { if (!L.settings().joyGreen) { L.all('areas').forEach(function (a) { if (String(a.name).toLowerCase() === 'joy & adventure' && a.color === 'Espresso') { a.color = 'Green'; L.save('areas', a, true); } }); L.saveSettings({ joyGreen: true }); } return; }
  if (!L.all('areas').some(function (a) { return String(a.name).toLowerCase() === 'joy & adventure'; })) L.save('areas', { name: 'Joy & Adventure', color: 'Green', order: 4 }, true);
  L.saveSettings({ areas4: true });
}
// Merge areas that share a name (an early bug seeded them twice): keep one, move every link over, delete the copy.
function dedupeAreas() {
  var keep = {}, moved = {};
  L.all('areas').slice().sort(function (a, b) { return (a.order || 99) - (b.order || 99) || String(a.created || a.id).localeCompare(String(b.created || b.id)); }).forEach(function (a) {
    var k = String(a.name || '').trim().toLowerCase(); if (!k) return;
    var kp = keep[k]; if (!kp) { keep[k] = a; return; }
    var ch = false; Object.keys(a).forEach(function (f) { if (f !== 'id' && f !== 'created' && (kp[f] == null || kp[f] === '' || kp[f] === false) && a[f] != null && a[f] !== '' && a[f] !== false) { kp[f] = a[f]; ch = true; } });
    if (ch) L.save('areas', kp, true);
    moved[a.id] = kp.id;
  });
  var ids = Object.keys(moved); if (!ids.length) return 0;
  Object.keys(L.C).forEach(function (c) {
    var fs = (L.C[c].fields || []).filter(function (f) { return f.r === 'areas'; }); if (!fs.length) return;
    L.all(c).forEach(function (r) {
      var ch = false;
      fs.forEach(function (f) {
        var v = r[f.k];
        if (Array.isArray(v)) { var nv = v.map(function (x) { return moved[x] || x; }).filter(function (x, i, arr) { return arr.indexOf(x) === i; }); if (nv.join() !== v.join()) { r[f.k] = nv; ch = true; } }
        else if (v && moved[v]) { r[f.k] = moved[v]; ch = true; }
      });
      if (ch) L.save(c, r, true);
    });
  });
  ids.forEach(function (id) { L.del('areas', id, true); });
  return ids.length;
}
/* one-time add link: #/add/<urlencoded JSON {subs:[...]} or {beauty:{...}}> adds bills not already there (by name), after the cloud pull */
function importLink() {
  var h = location.hash || ''; if (h.indexOf('#/add/') !== 0) return;
  var data; try { data = JSON.parse(decodeURIComponent(h.slice(6))); } catch (e) { location.replace('#/admin/subs'); return; }
  if (data.beauty) { var bOk = L.beautyImport(data.beauty); location.replace('#/beauty'); L.flash(bOk ? 'Routine added' : 'You already have a routine'); return; }
  var have = L.all('subs').map(function (x) { return String(x.name).toLowerCase(); }), n = 0;
  (data.subs || []).forEach(function (s) { if (!s || !s.name || have.indexOf(String(s.name).toLowerCase()) >= 0) return; L.save('subs', { name: s.name, amount: L.num(s.amount), cur: 'VND', freq: s.freq || 'Monthly', renew: s.renew, cat: s.cat || 'Subscriptions', status: 'Active' }, true); n++; });
  location.replace('#/admin/subs'); L.flash(n ? 'Added ' + n + ' bill' + (n === 1 ? '' : 's') : 'Already added');
}
var pulledOnce = false;
L.afterPull = function () {
  pulledOnce = true; setTimeout(importLink, 0);
  seed(); dedupeAreas(); areas3(); habitsGreen(); expButter();
  if (!L.settings().ysOffV1) { var wo = widgetOrder(); wo.forEach(function (w) { if (w.k === 'yearstats') w.on = false; }); L.saveSettings({ widgets: wo, ysOffV1: true }); }
};

L.render = function () {
  if (!readyOnce) return;
  if (pulledOnce && (location.hash || '').indexOf('#/add/') === 0) { importLink(); return; }
  var r = route();
  // a doc page that is already open keeps its cursor: don't redraw it
  var openDoc = document.querySelector('.docpage');
  if (r.doc && openDoc && openDoc.dataset.c === r.doc.c && openDoc.dataset.id === r.doc.id && L.get(r.doc.c, r.doc.id)) return;
  L.docLeave();
  // sidebar
  $('side').innerHTML = '<div class="brand"><span class="script">Leia\'s</span><b>Journey</b><small>2027</small></div><nav>' + MODS.map(function (m) { return '<a href="#/' + m.id + '" class="' + (m === r.m ? 'on' : '') + '"><i>' + m.ic + '</i>' + esc(m.name) + '</a>'; }).join('') + '</nav><div class="sidefoot"><button class="btn cap" data-act="capture">+ Quick capture</button></div>';
  // bottom nav (phone)
  var bn = [['plan', 'Today', '⌂'], ['vision', 'Vision', '✧'], ['__cap', '', '+'], ['journal', 'Journal', '❧'], ['__more', 'More', '☰']];
  $('bnav').innerHTML = bn.map(function (b) {
    if (b[0] === '__cap') return '<button class="bcap" data-act="capture" aria-label="Quick capture">+</button>';
    if (b[0] === '__more') return '<button data-act="more" class="' + (['plan', 'vision', 'journal'].indexOf(r.m.id) < 0 ? 'on' : '') + '"><i>' + b[2] + '</i>' + b[1] + '</button>';
    return '<a href="#/' + b[0] + '" class="' + (r.m.id === b[0] ? 'on' : '') + '"><i>' + b[2] + '</i>' + b[1] + '</a>';
  }).join('');
  var h = '';
  if (r.m.id !== 'dash') {
    if (!(r.m.id === 'plan' && r.tab === 'today')) h += '<header class="phead"><h1>' + esc(r.m.name) + '</h1></header>';
    if (r.m.tabs) h += '<div class="tabs">' + r.m.tabs.map(function (t) { return '<a href="#/' + r.m.id + '/' + t[0] + '" class="' + (t[0] === r.tab ? 'on' : '') + '">' + esc(t[1]) + '</a>'; }).join('') + '</div>';
  }
  var fn = SCREENS[r.m.id];
  try { h += fn ? fn(r.tab, r.arg) : ''; } catch (e) { h += '<div class="card err">Something broke on this screen: ' + esc(e.message) + '</div>'; console.error(e); }
  var main = $('main'), mkey = r.m.id + '/' + (r.tab || '') + '/' + (r.arg || ''), fresh = mkey !== LASTR && !r.doc; LASTR = mkey; main.innerHTML = h; L.loadImgs(main); motion(main, fresh); fitAll(main); var tbo = main.querySelector('.tabs .on'); if (tbo && tbo.parentNode.scrollWidth > tbo.parentNode.clientWidth) tbo.parentNode.scrollLeft = Math.max(0, tbo.offsetLeft - tbo.parentNode.offsetLeft - 24); if (main.querySelector('.payday')) pdCalc(); var hw = main.querySelector('.htwrap'); if (hw) hw.scrollLeft = hw.scrollWidth;
  // a document opens in place of its list, under the same tabs, search and filters
  if (r.doc) { var slot = document.getElementById('cvb-' + L.C[r.doc.c].doc.key); var dhtml = L.docPage(r.doc.c, r.doc.id); if (slot) { slot.innerHTML = dhtml; var cvEl = slot.closest('.cv'), sg = cvEl && cvEl.querySelector('.tools'); if (sg) sg.parentNode.removeChild(sg); } else main.innerHTML += dhtml; L.loadImgs(main); }
  if (L.after) { var a = L.after; L.after = null; a(); }
};

L.acts.more = function () {
  var m = L.modal('<h2>All areas</h2><div class="moregrid">' + MODS.map(function (x) { return '<a href="#/' + x.id + '" data-close><i>' + x.ic + '</i>' + esc(x.name) + '</a>'; }).join('') + '</div>');
  m.el.querySelectorAll('[data-close]').forEach(function (a) { a.addEventListener('click', function () { m.close(); }); });
};

/* ---------------- quick capture ---------------- */
L.acts.capture = function () {
  var types = [['task', 'Task'], ['idea', 'Idea'], ['note', 'Note'], ['journal', 'Journal'], ['event', 'Event']];
  var m = L.modal('<h2>Quick capture</h2><div class="seg wrap" id="qcT">' + types.map(function (t, i) { return '<button data-t="' + t[0] + '" class="' + (i ? '' : 'on') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="qcB" class="mt"></div>');
  var body = m.el.querySelector('#qcB');
  var show = function (t) {
    m.el.querySelectorAll('#qcT button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
    var areas = L.all('areas').sort(C.areas.sort).map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>'; }).join('');
    var h = '';
    if (t === 'task') h = '<input id="q1" placeholder="What needs doing?"><div class="grid2"><input id="q2" type="date" value="' + L.today() + '"><select id="q3"><option>Medium</option><option>High</option><option>Urgent</option><option>Low</option></select></div><select id="q4"><option value="">Area —</option>' + areas + '</select>';
    if (t === 'expense' || t === 'income') h = '<input id="q1" inputmode="numeric" placeholder="Amount (₫)" data-money><input id="q2" placeholder="' + (t === 'expense' ? 'What for?' : 'From what?') + '"><select id="q3">' + (t === 'expense' ? L.EXP : L.INC).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select><input id="q4" type="date" value="' + L.today() + '">';
    if (t === 'idea') h = '<input id="q1" placeholder="Idea / thing worth keeping"><textarea id="q2" rows="3" placeholder="Notes (optional)"></textarea><input id="q3" type="url" placeholder="Link (optional)">';
    if (t === 'note') h = '<textarea id="q1" rows="4" placeholder="Anything on your mind…"></textarea>';
    if (t === 'event') h = '<input id="q1" placeholder="Event"><div class="grid2"><input id="q2" type="date" value="' + L.today() + '"><input id="q3" type="time"></div><input id="q4" placeholder="Location (optional)">';
    if (t === 'journal') { m.close(); L.openJournal(L.today()); return; }
    body.innerHTML = '<div class="qc">' + h + '</div><div class="row end mt"><button class="btn" id="qOk">Save</button></div>';
    L.bindInputs(body);
    var f = body.querySelector('input,textarea'); if (f && window.innerWidth > 700) f.focus();
    var v = function (id) { var el = body.querySelector('#' + id); return el ? el.value.trim() : ''; };
    var go = function () {
      if (t === 'task') { if (!v('q1')) return; L.save('tasks', { name: v('q1'), due: v('q2'), pri: v('q3'), area: v('q4'), status: 'To Do', repeat: 'None' }); }
      if (t === 'expense') { if (!L.num(v('q1'))) return L.flash('Enter an amount'); L.save('expense', { amount: L.num(v('q1')), name: v('q2') || v('q3'), cat: v('q3'), date: v('q4'), cur: 'VND', type: 'Variable' }); }
      if (t === 'income') { if (!L.num(v('q1'))) return L.flash('Enter an amount'); L.save('income', { amount: L.num(v('q1')), name: v('q2') || v('q3'), cat: v('q3'), date: v('q4'), cur: 'VND' }); }
      if (t === 'idea') { if (!v('q1')) return; L.save('kb', { title: v('q1'), notes: v('q2'), link: v('q3'), cat: 'Inbox', added: L.today() }); }
      if (t === 'note') { if (!v('q1')) return; var qt = String(v('q1')); L.save('jots', { title: qt.split('\n')[0].slice(0, 80), body: qt.indexOf('\n') > 0 ? qt.slice(qt.indexOf('\n') + 1) : '' }); }
      if (t === 'event') { if (!v('q1')) return; L.save('events', { name: v('q1'), date: v('q2'), time: v('q3'), place: v('q4') }); }
      m.close(); L.flash(t === 'idea' ? 'Saved to Ideas' : 'Saved');
    };
    body.querySelector('#qOk').onclick = go;
    body.querySelectorAll('input').forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); });
  };
  m.el.querySelector('#qcT').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(b.dataset.t); });
  show('task');
};

/* ---------------- shared data helpers ---------------- */
var openTasks = function () { return L.all('tasks').filter(function (t) { return t.status !== 'Done' && t.status !== 'Cancelled'; }); };
var habitsFor = function (d) { var w = L.DOW[(L.parse(d).getDay() + 6) % 7]; return L.all('habits').filter(function (h) { return h.active !== false && (h.days || []).indexOf(w) >= 0; }).sort(C.habits.sort); };
var hlog = function (d) { return L.get('habitlog', d) || { id: d, done: {} }; };
L.acts.habit = function (el, e) { e.stopPropagation(); var d = el.dataset.d, l = hlog(d); l.done = l.done || {}; if (el.checked) l.done[el.dataset.id] = true; else delete l.done[el.dataset.id]; L.beautyHabit(el.dataset.id, d, el.checked); L.save('habitlog', l); };
function habitPct(from, to) {
  var tot = 0, done = 0; for (var d = from; d <= to; d = L.addDays(d, 1)) { var hs = habitsFor(d), lg = hlog(d).done || {}; tot += hs.length; hs.forEach(function (h) { if (lg[h.id]) done++; }); }
  return tot ? Math.round(100 * done / tot) : null;
}
function monthTotals(mk) {
  var inc = L.all('income').filter(function (x) { return String(x.date).slice(0, 7) === mk; }), exp = L.all('expense').filter(function (x) { return String(x.date).slice(0, 7) === mk; });
  var i = L.sum(inc, function (x) { return L.toVnd(x.amount, x.cur); }), e = L.sum(exp, function (x) { return L.toVnd(x.amount, x.cur); });
  var sv = L.all('savetx').filter(function (x) { return String(x.date).slice(0, 7) === mk; }), sd = L.sum(sv, function (x) { return x.amount; });
  return { inc: i, exp: e, net: i - e, incRows: inc, expRows: exp, saved: sd, savRows: sv };
}
L.monthTotals = monthTotals;
/* Pay period: month can start on pay day (Settings payDay, 1-28). Key = YYYY-MM of the period's first day. */
L.payDay = function () { return L.clamp(Math.round(L.num(L.settings().payDay) || 1), 1, 28); };
function periodRange(mk) { var pd = L.payDay(), y = +mk.slice(0, 4), mo = +mk.slice(5) - 1; return { from: L.ymd(new Date(y, mo, pd)), to: L.ymd(new Date(y, mo + 1, pd - 1)), pd: pd }; }
function curPeriod() { var t = L.today(), mk = t.slice(0, 7); if (+t.slice(8, 10) < L.payDay()) mk = L.monthKey(L.ymd(new Date(+mk.slice(0, 4), +mk.slice(5) - 2, 1))); return mk; }
L.payDaySel = function () { var pd = L.settings().payDay; return '<label class="pdsel">Payday <select id="payDay" aria-label="Payday">' + (pd == null ? '<option value="" selected>Pick a day</option>' : '') + Array.apply(null, Array(28)).map(function (_, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === pd ? ' selected' : '') + '>' + (i + 1) + (i === 0 ? ' (calendar month)' : '') + '</option>'; }).join('') + '</select></label>'; };
function periodLabel(mk) { var r = periodRange(mk); return r.pd === 1 ? L.fmonth(mk) : L.fdate(r.from) + ' – ' + L.fdate(r.to); }
function periodTotals(mk) {
  var r = periodRange(mk), inR = function (x) { var d = String(x.date).slice(0, 10); return d >= r.from && d <= r.to; };
  var inc = L.all('income').filter(inR), exp = L.all('expense').filter(inR);
  var i = L.sum(inc, function (x) { return L.toVnd(x.amount, x.cur); }), e = L.sum(exp, function (x) { return L.toVnd(x.amount, x.cur); });
  var sv = L.all('savetx').filter(inR), sd = L.sum(sv, function (x) { return x.amount; });
  return { inc: i, exp: e, net: i - e, incRows: inc, expRows: exp, saved: sd, savRows: sv };
}
function weekTop(mon) { return L.get('weekly', mon) || { id: mon, items: [] }; }

function taskRow(t) { return L.miniRow('tasks', t); }
function habitsHtml(d) {
  var hs = habitsFor(d), lg = hlog(d).done || {};
  if (!hs.length) return '<p class="mut sm">No habits for this day. <a href="#/plan/habits">Set up your habits</a></p>';
  return '<div class="habits">' + hs.map(function (h) { return '<label class="hab' + (lg[h.id] ? ' on' : '') + '"><input type="checkbox" data-act="habit" data-d="' + d + '" data-id="' + esc(h.id) + '"' + (lg[h.id] ? ' checked' : '') + '><span>' + esc(h.name) + '</span></label>'; }).join('') + '</div>';
}
/* Week plant (Leia 20/12): the Top 3 grows from seed → sprout → bud → flower as the week's goals get done.
   It animates only when the stage changes, so it rewards a tick without moving all the time. */
var PLANT_PREV = {};
var PLANT_NAMES = ['Seed planted', 'Sprouting', 'Budding', 'In bloom'];
function plantStage(done, set) { return !set || !done ? 0 : done >= set ? 3 : done / set < 0.5 ? 1 : 2; }
function plantHtml(mon, done, set, cls) {
  var st = plantStage(done, set);
  var prev = PLANT_PREV[mon]; PLANT_PREV[mon] = st;
  var from = prev == null ? st : prev;
  // 23/12 redrawn in the same style as the habit flowers (veined leaves, tulip bud, outlined round petals with a vein + shine)
  var petals = ''; for (var i = 0; i < 6; i++) petals += '<g transform="rotate(' + (i * 60) + ' 60 36)"><ellipse class="pt" cx="60" cy="24.5" rx="8.6" ry="11" style="--d:' + (i * 70) + 'ms"/><path class="pt pv" d="M60 30 V20" style="--d:' + (i * 70) + 'ms"/></g>';
  return '<figure class="plant s' + from + (cls ? ' ' + cls : '') + '"' + (from !== st ? ' data-to="' + st + '"' : '') + ' role="img" aria-label="' + (cls ? 'Day' : 'Week') + ' plant: ' + PLANT_NAMES[st] + ', ' + done + ' of ' + (set || 3) + ' done">' +
    '<svg viewBox="0 0 120 120" aria-hidden="true">' +
    '<g class="spark"><circle cx="28" cy="34" r="2.2"/><circle cx="94" cy="28" r="1.8"/><circle cx="88" cy="62" r="2"/><circle cx="32" cy="66" r="1.6"/></g>' +
    '<rect class="stem" x="58" y="36" width="4" height="64" rx="2"/>' +
    '<g class="lv1">' + flLeaf(60, 86, -158, 1.7) + flLeaf(60, 84, -22, 1.7) + '</g>' +
    '<g class="lv2">' + flLeaf(60, 67, -160, 1.95) + flLeaf(60, 63, -20, 1.95) + '</g>' +
    '<g class="bud"><path d="M51 34 C49 46 54 52 60 52 C66 52 71 46 69 34 C66 37 63 36 60 31 C57 36 54 37 51 34Z" stroke="rgba(var(--esp-rgb),.3)" stroke-width="1"/><path d="M60 51 V42 M60 44 L56.5 39 M60 44 L63.5 39" fill="none" stroke="rgba(var(--esp-rgb),.25)" stroke-width="1.3" stroke-linecap="round"/></g>' +
    '<g class="flower">' + petals + '<circle class="fc" cx="60" cy="36" r="7.5"/><ellipse class="pt pshine" cx="51" cy="22" rx="1.8" ry="3.4" transform="rotate(35 51 22)" style="--d:420ms"/></g>' +
    '<path class="soil" d="M16 104 C30 96 90 96 104 104 L104 108 C90 112 30 112 16 108Z"/>' +
    '<ellipse class="seed" cx="60" cy="96.5" rx="5.5" ry="3.8"/>' +
    '</svg><figcaption>' + PLANT_NAMES[st] + '</figcaption></figure>';
}
setInterval(function () { var ps = document.querySelectorAll('.plant[data-to]'); for (var i = 0; i < ps.length; i++) { var p = ps[i], to = p.getAttribute('data-to'); p.removeAttribute('data-to'); p.className = p.className.replace(/\bs\d\b/, 's' + to) + ' grew'; } }, 60);
// One plant per day: the day's tasks (planned for it) decide how far it grows. No tasks = bare soil.
function dayPlant(d) {
  var ts = L.all('tasks').filter(function (x) { return x.due === d && x.status !== 'Cancelled'; }), dn = ts.filter(function (x) { return x.status === 'Done'; }).length;
  if (!ts.length) return '<figure class="plant dayp none" aria-label="No tasks this day"><svg viewBox="0 0 120 120" aria-hidden="true"><path class="soil" d="M16 104 C30 96 90 96 104 104 L104 108 C90 112 30 112 16 108Z"/></svg></figure>';
  return plantHtml('D-' + d, dn, ts.length, 'dayp fd' + ((L.parse(d).getDay() + 6) % 7));
}
// 23/12 Leia: "Week goals" = as many as she wants (was a fixed Top 3). Same data (coll weekly, items [{t, done}]).
function wgRow(mon, it, i) {
  return '<li class="' + (it.done ? 'done' : '') + '"><input type="checkbox" data-act="t3tick" data-w="' + mon + '" data-i="' + i + '"' + (it.done ? ' checked' : '') + (it.t ? '' : ' disabled') + ' aria-label="Done"><div class="t3" contenteditable="true" role="textbox" spellcheck="false" data-w="' + mon + '" data-i="' + i + '" aria-label="Week goal">' + esc(it.t) + '</div><button class="t3x" data-act="t3del" data-w="' + mon + '" data-i="' + i + '" title="Remove" aria-label="Remove goal">×</button></li>';
}
function top3Html(mon, editable, noPlant) {
  var w = weekTop(mon), items = (w.items || []).filter(function (x) { return x && x.t; });
  var setN = items.length, doneN = items.filter(function (x) { return x.done; }).length;
  var h = (noPlant ? '' : '<div class="t3wrap">') + '<div class="wgl"><ol class="top3 wg" data-w="' + mon + '">' + items.map(function (it, i) { return wgRow(mon, it, i); }).join('') + '</ol>' +
    '<button class="btn ghost sm wgadd" data-act="t3add" data-w="' + mon + '">+ Goal</button></div>';
  return h + (noPlant ? '' : plantHtml(mon, doneN, setN) + '</div>');
}
function wgClean(w) { w.items = (w.items || []).filter(function (x) { return x && x.t; }); return w; }
L.acts.t3add = function (el) {
  var ol = el.parentNode.querySelector('ol.wg'), i = ol.children.length, d = document.createElement('div');
  d.innerHTML = wgRow(el.dataset.w, { t: '' }, i); var li = d.firstChild; ol.appendChild(li); li.querySelector('.t3').focus();
};
L.acts.t3del = function (el, e) { e.stopPropagation(); var w = wgClean(weekTop(el.dataset.w)); w.items.splice(+el.dataset.i, 1); L.save('weekly', w, true); L.render(); };
L.acts.t3tick = function (el, e) { e.stopPropagation(); var w = wgClean(weekTop(el.dataset.w)); var it = w.items[+el.dataset.i]; if (!it) return; it.done = el.checked; L.save('weekly', w); if (el.closest('.wgc')) L.render(); };
document.addEventListener('paste', function (e) { var t = e.target; if (!t.classList || !t.classList.contains('t3') || !t.isContentEditable) return; e.preventDefault(); document.execCommand('insertText', false, ((e.clipboardData && e.clipboardData.getData('text/plain')) || '').replace(/\s+/g, ' ')); });
// 24/12 Leia: long goals were cut off in an input, so the goal text is an editable block that wraps
document.addEventListener('focusout', function (e) {
  if (!e.target.classList || !e.target.classList.contains('t3')) return;
  var w = wgClean(weekTop(e.target.dataset.w)), i = +e.target.dataset.i, v = (e.target.innerText || '').replace(/\s+/g, ' ').trim(), old = w.items[i] ? w.items[i].t : '';
  if (v === old) return;
  if (i < w.items.length) { if (v) w.items[i].t = v; else w.items.splice(i, 1); } else if (v) w.items.push({ t: v });
  L.save('weekly', w, true); L.flash('Saved'); if (!v) L.render(); else { var cb = e.target.parentNode.querySelector('input[type=checkbox]'); if (cb) cb.disabled = false; }
});
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' || !e.target.classList || !e.target.classList.contains('t3')) return;
  e.preventDefault(); var wrap = e.target.closest('.wgl'), hasT = (e.target.innerText || '').trim(); e.target.blur(); if (hasT && wrap) { var b = wrap.querySelector('.wgadd'); if (b) setTimeout(function () { L.acts.t3add(b); }, 30); }
});

function upcoming(days) {
  var t = L.today(), end = L.addDays(t, days), out = [];
  var add = function (d, label, kind, c, id) { if (d && d >= t && d <= end) out.push({ d: d, label: label, kind: kind, c: c, id: id }); };
  openTasks().forEach(function (x) { if (x.pri === 'High' || x.pri === 'Urgent') add(x.due, x.name, 'Task', 'tasks', x.id); });
  L.all('events').forEach(function (x) { add(x.date, x.name, 'Event', 'events', x.id); });
  L.all('projects').forEach(function (x) { if (x.status !== 'Done') add(x.deadline, x.name, 'Project deadline', 'projects', x.id); });
  L.all('goals').forEach(function (x) { if (x.status === 'Active') add(x.target, x.name, 'Goal target', 'goals', x.id); });
  L.all('fprojects').forEach(function (x) { if (['Completed', 'Final Payment', 'Archived'].indexOf(x.stage) < 0) { add(x.deadline, x.name, 'Client deadline', 'fprojects', x.id); add(x.follow, 'Follow up: ' + x.name, 'Follow-up', 'fprojects', x.id); } });
  L.all('pprojects').forEach(function (x) { if (x.status !== 'Completed') add(x.deadline, x.name, 'Portfolio', 'pprojects', x.id); });
  L.all('subs').forEach(function (x) { if (x.status !== 'Cancelled') add(x.renew, x.name + ' · ' + L.money(x.amount, x.cur), 'Renewal', 'subs', x.id); });
  L.all('adocs').forEach(function (x) { add(x.expiry, x.name + ' expires', 'Document', 'adocs', x.id); var w = x.expiry ? L.addDays(x.expiry, -60) : ''; if (w && w <= end && w >= t) add(w, x.name + ' expires in 60 days', 'Document', 'adocs', x.id); });
  L.all('dates').forEach(function (x) { add(L.nextDate(x), x.name, x.kind || 'Date', 'dates', x.id); });
  L.all('hevents').forEach(function (x) { if (x.status === 'Planned' || x.status === 'Wishlist') add(x.date, x.name, 'Workshop / event', 'hevents', x.id); });
  L.all('trips').forEach(function (x) { if (x.status !== 'Cancelled' && x.status !== 'Completed') add(x.start, x.name, 'Trip', 'trips', x.id); });
  L.all('courses').forEach(function (x) { if (x.status !== 'Completed') { add(x.start, x.name + ' starts', 'Course', 'courses', x.id); add(x.target, x.name + ' target', 'Course', 'courses', x.id); } });
  L.all('debts').forEach(function (x) { if (x.dueDay && L.num(x.original) > C.debts.paid(x)) { var d = t.slice(0, 8) + (x.dueDay < 10 ? '0' : '') + x.dueDay; if (d < t) { var n = L.parse(d); n.setMonth(n.getMonth() + 1); d = L.ymd(n); } add(d, x.name + ' payment', 'Debt', 'debts', x.id); } });
  return out.sort(function (a, b) { return a.d.localeCompare(b.d); });
}
L.upcoming = upcoming;
function upcomingHtml(list, max) {
  if (!list.length) return '<p class="mut sm">Nothing coming up.</p>';
  return '<div class="upc">' + list.slice(0, max || 50).map(function (x) { return '<a class="up" data-act="open" data-c="' + x.c + '" data-id="' + esc(x.id) + '"><span class="ud"><b>' + L.parse(x.d).getDate() + '</b>' + L.MON[L.parse(x.d).getMonth()] + '</span><span class="grow"><b>' + esc(x.label) + '</b><small>' + esc(x.kind) + ' · ' + L.rel(x.d) + '</small></span></a>'; }).join('') + '</div>';
}

/* ---------------- screens ---------------- */
var SCREENS = L.SCREENS = {}; // beauty.js adds its own screen

/* ===== Dashboard ===== */
/* 2026-12-20 slimmed (Leia): one path per day. Month priorities live in the hero. */
/* 2026-12-21 design council (Leia): Next move merged into Today, garden moved to the week card, order Today → Week → Progress → Money. */
/* 21/12 bento overview (Leia's Instagram reference: today list, ring, check-in, habit dots, life-balance wheel, feel words). Layout copied, not colours. */
var WIDGETS = [['checkin', 'Daily check-in'], ['wheel', 'Life balance'], ['top3', 'This week: goals + flowers'], ['feels', 'How 2027 feels'], ['review', 'Weekly review reminder'], ['board', 'My progress: this month vs last'], ['learning', 'Focus this week'], ['snapshot', 'Reading & coming up'], ['vision', 'Vision board'], ['goals', 'Active goals'], ['projects', 'Project overview']];
var WID_OFF = { goals: 1, projects: 1 };
L.WIDGETS = WIDGETS;
function widgetOrder() { var s = L.settings().widgets; var all = WIDGETS.map(function (w) { return w[0]; }); if (!s || !L.settings().dashV4) return all.map(function (k) { return { k: k, on: !WID_OFF[k] }; }); var seen = {}; var out = s.filter(function (x) { if (all.indexOf(x.k) < 0 || seen[x.k]) return false; seen[x.k] = 1; return true; }); all.forEach(function (k, i) { if (!seen[k]) out.splice(Math.min(i, out.length), 0, { k: k, on: !WID_OFF[k] }); }); return out; }
L.widgetOrder = widgetOrder;


/* ---------- 23/12 Today block from Leia's Planner ---------- */
var TD_TONE = { Sky: 'var(--sky)', Rose: 'var(--pink)', Pink: 'var(--pink)', Butter: 'var(--butter)', Green: 'var(--leaf)', Espresso: 'rgba(var(--esp-rgb),.55)' };
var TD_TINT = { Sky: 'var(--sky-tint)', Rose: 'var(--rose-tint)', Pink: 'var(--rose-tint)', Butter: 'var(--butter-tint)', Green: 'var(--leaf-tint)', Espresso: 'var(--espresso-tint)' };
var TD_COLS = ['Sky', 'Rose', 'Butter', 'Green'];
['Lavender', 'Peach', 'Mint', 'Sand'].forEach(function (n) { var k = n.toLowerCase(); TD_TONE[n] = 'var(--habit-' + k + ')'; TD_TINT[n] = 'var(--habit-' + k + '-off)'; });
// 23/12 Leia: habit palette = brand pastels + 4 soft extras + her own hex colour
L.HPAL = ['Sky', 'Rose', 'Butter', 'Green', 'Lavender', 'Peach', 'Mint', 'Sand', 'Espresso'];
function isHex(v) { return /^#[0-9a-f]{6}$/i.test(v || ''); }
function hexTint(h, w) { var n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(c) { return Math.round(c + (255 - c) * w); } return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')'; }
L.hc = function (v) { if (isHex(v)) { var t = hexTint(v, 0.8); return { sw: v, c: v, off: t, tint: t }; } return { sw: (HCOL[v] || HCOL.Sky)[0], c: TD_TONE[v] || TD_TONE.Sky, off: (HCOL[v] || HCOL.Sky)[1], tint: TD_TINT[v] || TD_TINT.Sky }; };
function tdCol(x, i) { return x.color && (TD_TONE[x.color] || isHex(x.color)) ? x.color : TD_COLS[i % TD_COLS.length]; }
function tdStats(t) {
  var hs = habitsFor(t), lg = hlog(t).done || {}, hd = hs.filter(function (x) { return lg[x.id]; }).length;
  var ts = L.all('tasks').filter(function (x) { return x.due === t && x.status !== 'Cancelled'; }), td = ts.filter(function (x) { return x.status === 'Done'; }).length;
  return { hd: hd, hn: hs.length, td: td, tn: ts.length, done: hd + td, total: hs.length + ts.length };
}
function tdRing(p, size, label) {
  var r = size / 2 - 9, c = 2 * Math.PI * r; p = L.clamp(Math.round(p || 0), 0, 100);
  return '<div class="tdring" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + p + '% of today done"><svg viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ptrack)" stroke-width="10"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (p > 0 ? 'var(--pfill)' : 'none') + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg><b>' + p + '<i>%</i></b><small>' + label + '</small></div>';
}
// 23/12 Leia: sky + hill after her two refs (soft sky, one round grassy hill with tufts and tiny flowers);
// the sky follows the time of day: morning, day, sunset, night. Content sits in the middle band so both the
// tall desktop box and the wide phone box show sun, hill and flowers (xMidYMid slice).
function tdPhase(h) { return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'sunset' : 'night'; }
var TD_SKY = {
  morning: [['0', '#BCD9F3'], ['.55', '#DCEBF7'], ['1', '#F6F1E2']],
  day: [['0', '#9CC8EC'], ['.6', '#CFE5F6'], ['1', '#EEF6FB']],
  sunset: [['0', '#B7B3E6'], ['.35', '#EEC2E2'], ['.7', '#FBE6BC'], ['1', '#F6C4A6']],
  night: [['0', '#6F7BAE'], ['.6', '#9C9CCB'], ['1', '#C9BEDF']]
};
var TD_HILL = { morning: ['#B6DCA0', '#8FC37F'], day: ['#B2DE95', '#86BF72'], sunset: ['#A9CF8C', '#7FB06E'], night: ['#8FAF92', '#6E907A'] };
L.tdScene = function (n, ph) { return tdScene(n, ph); };
function tdScene(n, ph) {
  ph = ph || tdPhase(new Date().getHours());
  var sky = TD_SKY[ph], hill = TD_HILL[ph], night = ph === 'night', sunset = ph === 'sunset';
  var s = '<svg class="tdscene ' + ph + '" viewBox="0 0 360 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
    '<linearGradient id="tdsky" x1="0" y1="0" x2="0" y2="1">' + sky.map(function (x) { return '<stop offset="' + x[0] + '" stop-color="' + x[1] + '"/>'; }).join('') + '</linearGradient>' +
    '<linearGradient id="tdhill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hill[0] + '"/><stop offset="1" stop-color="' + hill[1] + '"/></linearGradient>' +
    '<radialGradient id="tdhalo"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="' + (sunset ? '#FFF3C4' : '#FFF6CF') + '" stop-opacity=".7"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></radialGradient>' +
    '<filter id="tdsoft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3"/></filter></defs>' +
    '<rect width="360" height="320" fill="url(#tdsky)"/>';
  if (night) {
    var st = [[40, 96], [92, 70], [150, 104], [205, 78], [262, 98], [318, 72], [120, 140], [236, 136], [300, 150], [66, 150]];
    s += '<g fill="#FFFDF2">' + st.map(function (p, i) { return '<circle class="star" style="--i:' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 ? 1 : 1.6) + '"/>'; }).join('') + '</g>' +
      '<g class="sglow"><circle cx="112" cy="120" r="30" fill="url(#tdhalo)" opacity=".5"/><path d="M118 104 A17 17 0 1 0 128 132 A13 13 0 1 1 118 104Z" fill="#FFF8DC"/></g>';
  } else if (sunset) {
    s += '<g class="sglow"><circle cx="110" cy="182" r="46" fill="url(#tdhalo)"/><circle cx="110" cy="182" r="14" fill="#FFFDF4"/></g>' +
      '<g filter="url(#tdsoft)" fill="#F4B9A6" opacity=".75"><ellipse class="cl1" cx="60" cy="176" rx="46" ry="5"/><ellipse class="cl2" cx="250" cy="170" rx="58" ry="5"/><ellipse cx="320" cy="182" rx="40" ry="4"/></g>';
  } else {
    var sy = ph === 'morning' ? 128 : 104;
    s += '<g class="sglow"><circle cx="108" cy="' + sy + '" r="34" fill="url(#tdhalo)" opacity=".8"/><circle cx="108" cy="' + sy + '" r="17" fill="#F9DE7C" stroke="#F2C95C" stroke-width="1.2"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { var a = k * 45 * Math.PI / 180; return '<path d="M' + (108 + 22 * Math.cos(a)).toFixed(1) + ' ' + (sy + 22 * Math.sin(a)).toFixed(1) + ' L' + (108 + 28 * Math.cos(a)).toFixed(1) + ' ' + (sy + 28 * Math.sin(a)).toFixed(1) + '" stroke="#F2C95C" stroke-width="2" stroke-linecap="round"/>'; }).join('') + '</g>' +
      '<g fill="#fff"><g class="cl1"><ellipse cx="130" cy="' + (sy + 12) + '" rx="22" ry="9"/><ellipse cx="146" cy="' + (sy + 6) + '" rx="14" ry="10"/><ellipse cx="114" cy="' + (sy + 14) + '" rx="12" ry="6"/></g></g>' +
      '<g filter="url(#tdsoft)" fill="#fff" opacity=".6"><ellipse class="cl2" cx="250" cy="96" rx="70" ry="5"/><ellipse cx="200" cy="150" rx="80" ry="4"/></g>';
  }
  // the hill: soft round top with grass tufts along the ridge
  var ridge = 'M-10 214 C60 188 140 180 200 184 C270 188 330 198 370 210';
  s += '<path d="' + ridge + ' V330 H-10Z" fill="url(#tdhill)"/>';
  var tufts = ''; for (var t = 0; t < 26; t++) { var tx = 2 + t * 14 + (t % 3) * 3, ty = tx < 200 ? 214 - (tx + 10) * 0.13 + Math.pow((tx - 150) / 150, 2) * 4 : 184 + (tx - 200) * 0.15; tufts += '<path d="M' + tx + ' ' + (ty + 3).toFixed(1) + ' q1 -6 2.5 -6.5 q.8 3 1.2 4 q1.4 -4 2.6 -4.2 q.4 3.8 .6 6.7Z"/>'; }
  s += '<g fill="' + hill[0] + '" stroke="' + hill[1] + '" stroke-width=".5" opacity=".95">' + tufts + '</g>';
  // tiny meadow flowers (white by day, yellow at sunset, pale at night)
  var dot = sunset ? '#F7D774' : night ? '#E8E4F2' : '#FFFFFF', ctr = sunset ? '#F2B64A' : '#F7C9A8', md = '';
  var mp = [[30, 236], [76, 252], [128, 230], [170, 262], [214, 240], [262, 258], [306, 232], [340, 262], [52, 286], [110, 296], [196, 292], [246, 302], [298, 288], [150, 312]];
  mp.forEach(function (p, i) { var r = i % 3 ? 1.8 : 2.4; md += '<g transform="translate(' + p[0] + ' ' + p[1] + ')">' + [0, 72, 144, 216, 288].map(function (a) { return '<circle cx="0" cy="' + (-r) + '" r="' + (r * .72).toFixed(2) + '" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="' + (r * .5).toFixed(2) + '" fill="' + ctr + '"/></g>'; });
  s += '<g fill="' + dot + '" opacity=".95">' + md + '</g>';
  var grass = ''; for (var g = 0; g < 18; g++) { var gx = 12 + g * 20 + (g % 4) * 4, gy = 228 + (g * 37) % 80; grass += '<path d="M' + gx + ' ' + gy + ' l1 -5 M' + (gx + 3) + ' ' + gy + ' l0 -6 M' + (gx + 6) + ' ' + gy + ' l-1 -4"/>'; }
  s += '<g stroke="' + hill[1] + '" stroke-width="1" stroke-linecap="round" opacity=".6">' + grass + '</g>';
  // habit flowers done today grow on the hill
  var cols = ['var(--pink)', 'var(--sky)', 'var(--butter)', 'var(--habit-lavender)'];
  // 24/12 Leia: flowers stand on the ridge of the hill, bigger, so they read clearly against the sky
  function ridgeY(x) { return x < 200 ? 214 - (x + 10) * 0.13 + Math.pow((x - 150) / 150, 2) * 4 : 184 + (x - 200) * 0.15; }
  var nf = Math.min(n, 9), step = nf > 6 ? 20 : 24, x0 = 132 - (nf - 1) * step / 2; // left of centre: the % ring sits on the right
  for (var i = 0; i < nf; i++) {
    var x = Math.round(x0 + i * step), base = ridgeY(x) + 8, y = base - 30 - (i % 2) * 5, c = cols[i % cols.length];
    s += '<g class="gf" style="--i:' + i + ';transform-origin:' + x + 'px ' + base + 'px"><path d="M' + x + ' ' + base + ' C' + (x - 1) + ' ' + (base - 10) + ' ' + (x + 1) + ' ' + (y + 10) + ' ' + x + ' ' + y + '" stroke="#7FB06E" stroke-width="2.6" stroke-linecap="round" fill="none"/>' + flLeaf(x, base - 10, -155, .8) + flLeaf(x, base - 16, -25, .7);
    s += '<g transform="translate(' + x + ' ' + y + ')">' + flHead(FL_KINDS[(i * 3) % FL_KINDS.length], c) + '</g></g>';
  }
  return s + '</svg>';
}
/* 23/12 Leia: flowers redrawn in the style of her reference sheet (flat pastel, soft outline, vein lines, white shine,
   rounded leaves with veins). Own drawings; petal colour = the habit's colour. Head centred on 0,0, about 24 wide. */
var FL_KINDS = ['daisy', 'tulip', 'cup', 'forget', 'star', 'rose', 'sun', 'lilac'];
var FL_LN = 'rgba(var(--esp-rgb),.32)', FL_VEIN = 'rgba(var(--esp-rgb),.26)';
function flKind(id) { var h = 0, s = String(id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return FL_KINDS[h % FL_KINDS.length]; }
function flLeaf(x, y, rot, sc) {
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + (sc || 1) + ')"><path d="M0 0 C3 -5 11 -6 15 -2 C11 3 4 4 0 0Z" fill="var(--leafy)" stroke="var(--stem)" stroke-width=".7"/><path d="M1 -.3 L12.5 -2 M5 -.8 l2 -2.2 M8.5 -1.3 l1.8 -2 M5.5 -.7 l2 1.6 M9 -1.4 l1.7 1.4" stroke="var(--stem)" stroke-width=".6" stroke-linecap="round" fill="none"/></g>';
}
function flHead(kind, pc) {
  var s = '', i, a, sh = '<ellipse cx="-5" cy="-6" rx="1.3" ry="2.4" transform="rotate(30 -5 -6)" fill="#fff" opacity=".75"/>';
  if (kind === 'daisy') {
    for (i = 0; i < 5; i++) { a = (i * 72 - 90) * Math.PI / 180; s += '<circle cx="' + (6.6 * Math.cos(a)).toFixed(1) + '" cy="' + (6.6 * Math.sin(a)).toFixed(1) + '" r="5.8" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".7"/>'; }
    return s + '<circle r="4.4" fill="var(--butter)" stroke="' + FL_LN + '" stroke-width=".7"/><ellipse cx="-7.5" cy="-4" rx="1.1" ry="2" transform="rotate(40 -7.5 -4)" fill="#fff" opacity=".8"/>';
  }
  if (kind === 'tulip') return '<path d="M-9 -7 C-11 5 -6 10 0 10 C6 10 11 5 9 -7 C6 -4 3 -5 0 -10 C-3 -5 -6 -4 -9 -7Z" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".7"/><path d="M0 9 V0 M0 2 L-3.5 -3 M0 2 L3.5 -3" stroke="' + FL_VEIN + '" stroke-width="1" stroke-linecap="round" fill="none"/>' + sh;
  if (kind === 'cup') return '<path d="M-11 -5 C-12 5 -6 10 0 10 C6 10 12 5 11 -5 C8 -2 5 -3 4 -7 C2 -4 -2 -4 -4 -7 C-5 -3 -8 -2 -11 -5Z" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".7"/><path d="M-4 -6 C-5 0 -3 4 0 5 C3 4 5 0 4 -6" fill="none" stroke="' + FL_VEIN + '" stroke-width=".8"/><path d="M-7 -1 v4 M7 -1 v4 M0 -2 v3" stroke="' + FL_VEIN + '" stroke-width=".8" stroke-linecap="round"/>' + sh;
  if (kind === 'forget') {
    for (i = 0; i < 5; i++) { a = i * 72 - 90; s += '<g transform="rotate(' + a + ')"><path d="M0 0 C4 -2 9 -1 10.5 2 C10 6 6 7 0 1Z" transform="rotate(-20)" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".7"/><path d="M2.5 .5 L8 1.5" transform="rotate(-20)" stroke="' + FL_VEIN + '" stroke-width=".7" stroke-linecap="round"/></g>'; }
    return s + '<circle r="3.2" fill="var(--butter)" stroke="' + FL_LN + '" stroke-width=".6"/>';
  }
  if (kind === 'star') {
    for (i = 0; i < 5; i++) { a = i * 72; s += '<g transform="rotate(' + a + ')"><ellipse cx="0" cy="-6.5" rx="4.2" ry="7" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".7"/><path d="M0 -2.5 V-10 M-1.6 -4 l-.6 -4 M1.6 -4 l.6 -4" stroke="' + FL_VEIN + '" stroke-width=".6" stroke-linecap="round"/></g>'; }
    return s + '<circle r="2.6" fill="#fff" opacity=".85" stroke="' + FL_LN + '" stroke-width=".5"/>';
  }
  if (kind === 'rose') {
    for (i = 0; i < 6; i++) { a = (i * 60 - 90) * Math.PI / 180; s += '<circle cx="' + (6.8 * Math.cos(a)).toFixed(1) + '" cy="' + (6.8 * Math.sin(a)).toFixed(1) + '" r="5.4" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".7"/>'; }
    for (i = 0; i < 5; i++) { a = (i * 72 - 54) * Math.PI / 180; s += '<circle cx="' + (3.6 * Math.cos(a)).toFixed(1) + '" cy="' + (3.6 * Math.sin(a)).toFixed(1) + '" r="3.8" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".6"/><circle cx="' + (3.6 * Math.cos(a)).toFixed(1) + '" cy="' + (3.6 * Math.sin(a)).toFixed(1) + '" r="3.8" fill="#fff" opacity=".28"/>'; }
    return s + '<circle r="2.2" fill="#fff" opacity=".9"/>';
  }
  if (kind === 'sun') {
    for (i = 0; i < 10; i++) { s += '<ellipse transform="rotate(' + (i * 36) + ')" cx="0" cy="-8" rx="3.4" ry="4.6" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".6"/>'; }
    return s + '<circle r="5.6" fill="var(--habit-sand)" stroke="' + FL_LN + '" stroke-width=".7"/><path d="M-3.5 -2 L2 3.5 M-1.5 -4 L4 1.5 M-4 1.5 L1.5 -4 M-2 3.5 L3.5 -2" stroke="rgba(var(--esp-rgb),.35)" stroke-width=".7" stroke-linecap="round"/>';
  }
  // lilac: little four-petal flowers on short branches
  var pts = [[0, -9], [-7, -4], [7, -4], [-5, 4], [5, 4]];
  s += '<path d="M0 10 V-6 M0 2 L-6 -3 M0 2 L6 -3 M0 7 L-4 4 M0 7 L4 4" stroke="var(--leafy)" stroke-width="1.4" stroke-linecap="round" fill="none"/>';
  pts.forEach(function (p) { s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')">'; for (var k = 0; k < 4; k++) s += '<ellipse transform="rotate(' + (k * 90 + 45) + ')" cx="0" cy="-2.2" rx="1.9" ry="2.4" fill="' + pc + '" stroke="' + FL_LN + '" stroke-width=".5"/>'; s += '<circle r=".9" fill="#fff"/></g>'; });
  return s;
}
function tdFlower(st, col, id) {
  // seed → sprout (two leaves) → bud → bloom; the bloom's kind is fixed per habit
  var stage = st >= 7 ? 3 : st >= 3 ? 2 : st >= 1 ? 1 : 0, pc = L.hc(col).c;
  var s = '<svg class="tdflw s' + stage + '" viewBox="0 0 40 56" aria-hidden="true"><ellipse cx="20" cy="53" rx="9" ry="2.5" fill="rgba(var(--esp-rgb),.12)"/>';
  if (!stage) return s + '<ellipse cx="20" cy="49" rx="4.5" ry="3.2" fill="rgba(var(--esp-rgb),.4)"/><path d="M20 46 v-3" stroke="var(--leafy)" stroke-width="2" stroke-linecap="round"/></svg>';
  if (stage === 1) return s + '<path d="M20 53 V40" stroke="var(--leafy)" stroke-width="2.6" stroke-linecap="round"/>' + flLeaf(20, 41, -150, .75) + flLeaf(20, 41, -30, .75) + '</svg>';
  var top = stage === 2 ? 26 : 24;
  s += '<path d="M20 53 C20 46 19.5 36 20 ' + top + '" stroke="var(--leafy)" stroke-width="2.8" stroke-linecap="round" fill="none"/>' + flLeaf(20, 46, -160, .9) + flLeaf(20, 41, -20, .9);
  if (stage === 2) return s + '<g transform="translate(20 ' + (top - 5) + ') scale(.55)">' + flHead('tulip', pc) + '</g></svg>';
  return s + '<g transform="translate(20 ' + (top - 8) + ') scale(.95)">' + flHead(flKind(id), pc) + '</g></svg>';
}
// 23/12 Leia: live clock + lunar date (âm lịch) under the date
L.clockNow = function () { var d = new Date(); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); };
setInterval(function () { var t = L.clockNow(); [].forEach.call(document.querySelectorAll('[data-clock]'), function (x) { if (x.textContent !== t) x.textContent = t; }); }, 15000);
function lunarLine(t) {
  if (!L.lunar) return '';
  var u = L.lunar(t), tag = u.d === 1 ? ' · Mùng 1' : u.d === 15 ? ' · Rằm' : '';
  return '<p class="tdlunar"><span class="moon" aria-hidden="true">' + (u.d === 15 ? '●' : u.d === 1 ? '○' : '◐') + '</span>Lunar ' + u.d + '/' + u.m + (u.leap ? ' (leap)' : '') + ' · ' + u.can + tag + '</p>';
}
function tdHero(greet, dateTxt, pre, left, dayN, daysIn) {
  var t = L.today(), st = tdStats(t), p = st.total ? 100 * st.done / st.total : 0, day = L.get('days', t) || {};
  // 23/12 Leia removed the chips (days to 2027 / x of y done)
  var chips = (pre ? '<span class="tdchip">' + left + ' day' + (left === 1 ? '' : 's') + ' to 2027</span>' : '<span class="tdchip">Day ' + dayN + ' of ' + daysIn + '</span>') + '<span class="tdchip">' + st.done + ' of ' + st.total + ' done</span>';
  return '<div class="tdhero"><div class="tdtext"><h1>' + greet + ',<br>Leia</h1><p class="tddate">' + dateTxt + ' <span class="tdclock" data-clock>' + L.clockNow() + '</span></p>' + lunarLine(t) + '<label class="tdint"><small>Today’s intention</small><input class="tdintent" data-d="' + t + '" value="' + esc(day.intention || '') + '" placeholder="One thing that would make today good" maxlength="120"></label></div><div class="tdart">' + tdScene(st.hd) + '<div class="tdringw">' + tdRing(p, 112, 'of today') + '</div></div></div>';
}
function tdRel(d) { var n = L.daysBetween(L.today(), d); return n < 0 ? '<span class="tdp late">Late</span>' : n === 0 ? '<span class="tdp now">Today</span>' : n === 1 ? '<span class="tdp">Tomorrow</span>' : '<span class="tdp">in ' + n + ' days</span>'; }
// 30/12 Leia: ideas from Quick capture show on Today (they were hard to find). An idea leaves once it gets a category in Knowledge Hub.
var IDEAS_MAX = 6;
var IDEA_IC = '<svg class="idic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17.2c0-1.6-.7-2.5-1.6-3.5a6.2 6.2 0 1 1 9.2 0c-.9 1-1.6 1.9-1.6 3.5z" fill="var(--buttercream)"/><path d="M9.6 19.6h4.8M10.8 22h2.4M10.2 10.6l1.8 1.6 1.8-1.6M12 12.2v5"/><path d="M12 .9v.9M3.6 4.2l.7.6M20.4 4.2l-.7.6"/></svg>';
function ideasCard() {
  var k = L.all('kb').filter(function (x) { return x.cat === 'Inbox'; }).sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
  var h = '<section class="card tdideas"><div class="ch"><h3>' + IDEA_IC + 'Ideas</h3>' + (k.length > IDEAS_MAX ? '<a href="#/plan/inbox" class="more">All ' + k.length + ' →</a>' : '') + '</div>';
  if (k.length) h += '<div class="idg">' + k.slice(0, IDEAS_MAX).map(function (x) {
    var tx = (L.docText ? L.docText(x.summary || x.notes || '') : '').replace(/\s+/g, ' ').trim(), lk = (String(x.link || '').match(/^https?:\/\/(?:www\.)?([^\/?#]+)/i) || [])[1];
    return '<a class="idc" href="#/doc/kb/' + esc(x.id) + '"><b>' + esc(x.title || 'Untitled') + '</b>' + (tx ? '<span>' + esc(tx) + '</span>' : '') + (lk ? '<small>' + esc(lk) + '</small>' : '') + '</a>';
  }).join('') + '</div>';
  return h + '<form class="qidea"><input class="qin" placeholder="+ Add an idea" aria-label="Add an idea"></form></section>';
}
document.addEventListener('submit', function (e) {
  var f = e.target; if (!f.classList || !f.classList.contains('qidea')) return; e.preventDefault();
  var v = f.querySelector('input').value.trim(); if (!v) return;
  L.save('kb', { title: v, cat: 'Inbox', added: L.today() });
  setTimeout(function () { var n = document.querySelector('.qidea input'); if (n) n.focus(); }, 60);
});
function tdBlock() {
  var t = L.today(), st = tdStats(t);
  // 23/12 Leia removed Coming up from the dashboard (it only showed bills); Agenda takes the full width.
  var h = '<div class="tdgrid tdgw">'; // 24/12 Leia: Agenda left, Week goals note right
  var ev = L.all('events').filter(function (x) { return x.date === t; }).sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
  var ts = L.all('tasks').filter(function (x) { return x.status !== 'Cancelled' && (x.due === t || (x.due && x.due < t && x.status !== 'Done')); }).sort(C.tasks.sort);
  var rows = ev.map(function (e) { return '<div class="tdrow tdev"><span class="tdtime">' + (e.time ? esc(e.time) : 'All day') + '</span><a data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + esc(e.name) + '</a><span class="tdp">Event</span></div>'; }).join('') + ts.map(function (x) {
    var dn = x.status === 'Done';
    return '<div class="tdrow' + (dn ? ' done' : '') + '"><input type="checkbox" data-act="tick" data-c="tasks" data-id="' + esc(x.id) + '"' + (dn ? ' checked' : '') + ' aria-label="Done"><a data-act="open" data-c="tasks" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>' + (x.time && !dn ? '<span class="tdp tdbell">🔔 ' + esc(x.time) + '</span>' : '') + (x.due < t ? '<span class="tdp late">Late</span>' : '') + (x.cat ? '<span class="tdcat k-' + esc(String(x.cat).toLowerCase()) + '">' + esc(x.cat) + '</span>' : '') + '</div>';
  }).join('');
  h += '<section class="card tdag"><div class="ch"><h3>Agenda & to-do</h3><a href="#/plan/week" class="more">Week →</a></div>' + rows + L.qaddHtml({ due: t }) + '</section>' + wgNote(L.monday()) + '</div>';
  h += ideasCard();
  var hs = habitsFor(t), lg = hlog(t).done || {};
  h += '<section class="card tdhabs"><div class="ch"><h3>Today’s habits</h3><span class="mut sm">' + st.hd + ' of ' + st.hn + ' done</span><a href="#/plan/habits" class="more">Tracker →</a></div>';
  h += hs.length ? '<div class="tdhgrid">' + hs.map(function (x, i) {
    var on = !!lg[x.id], s = streakOf(x), col = tdCol(x, i);
    return '<button class="tdhc' + (on ? ' on' : '') + '" style="--hc:' + L.hc(col).c + ';--ht:' + L.hc(col).tint + '" data-act="hday" data-d="' + t + '" data-id="' + esc(x.id) + '" aria-pressed="' + on + '"><span class="hic">' + esc(x.icon || '✿') + '</span><span class="hck" aria-hidden="true">' + (on ? '✓' : '') + '</span><b>' + esc(x.name) + '</b><small>' + (s ? s + ' day streak' : 'Start today') + '</small>' + tdFlower(s, col, x.id) + '</button>';
  }).join('') + '</div>' : '<p class="empty">No habits for today. <a href="#/plan/habits">Set up your habits</a></p>';
  return h + '</section>';
}
document.addEventListener('change', function (e) { var el = e.target; if (el.classList && el.classList.contains('tdintent')) { var d = L.get('days', el.dataset.d) || { id: el.dataset.d }; d.intention = el.value.trim(); L.save('days', d, true); L.flash('Saved'); } });
SCREENS.vision = function () { return PLAN.vision(); };
SCREENS.dash = function () {
  var d = new Date(), y = d.getFullYear(), hr = d.getHours();
  var greet = hr < 11 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  var y0 = new Date(y, 0, 1), y1 = new Date(y + 1, 0, 1), daysIn = Math.round((y1 - y0) / 864e5);
  var dayN = Math.floor((new Date(y, d.getMonth(), d.getDate()) - y0) / 864e5) + 1, pct = Math.round(100 * dayN / daysIn);
  var weeksLeft = Math.ceil((daysIn - dayN) / 7);
  var focus = L.all('areas').filter(function (a) { return a.focus; });
  var dateTxt = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()] + ', ' + d.getDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()];
  var pre = y < 2027, left = Math.round((new Date(2027, 0, 1) - new Date(y, d.getMonth(), d.getDate())) / 864e5);
  var yearGoalsSet = L.all('goals').filter(function (g) { return g.horizon === 'Year'; }).length;
  // 23/12 Leia: hero + Today block taken from Leia's Planner (garden, intention, coming up, agenda, habit cards). Banner stays on top.
  var h = '<section class="yhero tdh">' + tdHero(greet, dateTxt, pre, left, dayN, daysIn) + '</section>' + tdBlock();
  h += '<div class="dash">';
  widgetOrder().forEach(function (w) { if (w.on && WID[w.k]) { var x = WID[w.k](); if (x) h += x; } });
  h += '</div><p class="center mt"><a href="#/settings" class="mut sm">Customize dashboard</a></p>';
  return h;
};
// The week's 7 day-flowers on the dashboard hero (Leia 20/12)
function weekGarden() {
  var mon = L.monday(), t = L.today(), n = 0, cells = '';
  for (var i = 0; i < 7; i++) {
    var d = L.addDays(mon, i), ts = L.all('tasks').filter(function (x) { return x.due === d && x.status !== 'Cancelled'; });
    if (ts.length && ts.every(function (x) { return x.status === 'Done'; })) n++;
    cells += '<a class="gday' + (d === t ? ' now' : '') + '" href="#/plan/week">' + dayPlant(d) + '<small>' + 'MTWTFSS'[i] + '</small></a>';
  }
  return '<div class="ygarden' + (n === 7 ? ' full' : '') + '"><div class="gcells">' + cells + '</div><p class="sm mut">' + (n === 7 ? '<b>Full garden!</b> All 7 days done' : n + ' of 7 flowers this week') + '</p></div>';
}
function yStamp(p, mon, left) {
  var r = 54, c = 2 * Math.PI * r;
  return '<div class="yring" role="img" aria-label="' + p + '% of ' + mon + ' done, ' + left + ' days left"><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="' + r + '" fill="none" stroke="var(--ptrack)" stroke-width="13"/><circle cx="66" cy="66" r="' + r + '" fill="none" stroke="var(--pfill)" stroke-width="13" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 66 66)"/></svg><div><b>' + left + '<i>d</i></b><span>left in ' + mon + '</span></div></div>';
}
var WID = {};
function yearGoals() { var y = String(new Date().getFullYear() < 2027 ? 2027 : new Date().getFullYear()); return L.all('goals').filter(function (g) { return g.status !== 'Dropped' && (!g.target || g.target.slice(0, 4) <= y) && (!g.target || g.target.slice(0, 4) >= String(new Date().getFullYear())); }); }
function habitStreak() {
  var n = 0, d = L.today(), hs = habitsFor(d), lg = hlog(d).done || {};
  if (!(hs.length && hs.every(function (x) { return lg[x.id]; }))) d = L.addDays(d, -1);
  for (var i = 0; i < 400; i++) { hs = habitsFor(d); lg = hlog(d).done || {}; if (!hs.length) { d = L.addDays(d, -1); continue; } if (hs.every(function (x) { return lg[x.id]; })) { n++; d = L.addDays(d, -1); } else break; }
  return n;
}
function statCard(label, big, p, sub, href, tone, aria) { return '<a class="scard ' + (tone || '') + '" href="' + href + '" aria-label="' + L.esc(aria || (label + ': ' + big)) + '"><small>' + label + '</small><b>' + big + '</b><span class="sbar" aria-hidden="true"><i style="width:' + L.clamp(p || 0, 0, 100) + '%"></i></span><span class="ssub">' + sub + '</span></a>'; }
function nextMilestone(n) { var m = [7, 14, 30, 60, 100, 180, 365]; for (var i = 0; i < m.length; i++) if (n < m[i]) return m[i]; return n + 100; }
WID.yearstats = function () {
  var gs = yearGoals(), done = gs.filter(function (g) { return g.status === 'Done'; }).length, open = gs.length - done;
  var avg = gs.length ? Math.round(L.sum(gs, function (g) { return L.prog('goals', g) || 0; }) / gs.length) : 0;
  var y = String(new Date().getFullYear()), tasks = L.all('tasks');
  var moves = tasks.filter(function (t) { return t.status === 'Done' && String(t.doneAt).slice(0, 4) === y; }).length;
  var mon = L.monday(), sun = L.addDays(mon, 6);
  var wkDone = tasks.filter(function (t) { return t.status === 'Done' && t.doneAt >= mon && t.doneAt <= sun; }).length;
  var wkOpen = tasks.filter(function (t) { return t.status !== 'Done' && t.due && t.due <= sun; }).length;
  var wkP = wkDone + wkOpen ? 100 * wkDone / (wkDone + wkOpen) : 0;
  var st = habitStreak(), nm = nextMilestone(st), hasHabits = L.all('habits').length > 0;
  return '<section class="srow w3">' +
    statCard('Your goals', gs.length ? avg + '%' : '–', avg, gs.length ? 'Average across ' + gs.length + ' goal' + (gs.length > 1 ? 's' : '') : 'Set your first goal →', '#/plan/goals', 'trose', gs.length ? 'Your goals: ' + avg + '% on average' : 'No goals yet. Set your first goal') +
    statCard('Habit streak', st + ' day' + (st === 1 ? '' : 's'), 100 * st / nm, hasHabits ? 'Every habit done · next: ' + nm + ' days' : 'Add a habit to start →', '#/plan/habits', 'tsky') +
    statCard('Moves done', moves, wkP, wkDone + ' this week' + (wkOpen ? ' · ' + wkOpen + ' to go' : ''), '#/plan/tasks', 'tbutter', 'Moves done in ' + y + ': ' + moves + '. ' + wkDone + ' this week') +
    statCard('Goals achieved', gs.length ? done + ' of ' + gs.length : '0', gs.length ? 100 * done / gs.length : 0, gs.length ? (open ? open + ' still in progress' : 'Every goal done. Wow.') : 'Your wins land here', '#/plan/goals', 'twine') +
    '</section>';
};
function fitText(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }
function fitAll(root) { var ts = root.querySelectorAll('textarea.mtx'); for (var i = 0; i < ts.length; i++) fitText(ts[i]); }
document.addEventListener('input', function (e) { if (e.target.classList && e.target.classList.contains('mtx')) fitText(e.target); });
window.addEventListener('resize', function () { var m = $('main'); if (m) fitAll(m); });
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function monthSlim() {
  var mk = L.monthKey(), id = 'M-' + mk, w = weekTop(id), items = (w.items || []).slice(0, 3), mn = MONTHS[+mk.slice(5, 7) - 1];
  var h = '<div class="mslim"><small>' + mn + ' priorities</small><ol>';
  for (var i = 0; i < 3; i++) {
    var it = items[i] || { t: '' };
    h += '<li class="' + (it.done ? 'done' : '') + '"><input type="checkbox" data-act="t3tick" data-w="' + id + '" data-i="' + i + '" aria-label="Done"' + (it.done ? ' checked' : '') + (it.t ? '' : ' disabled') + '><input class="t3" data-w="' + id + '" data-i="' + i + '" value="' + esc(it.t) + '" placeholder="Priority ' + (i + 1) + '" aria-label="' + mn + ' priority ' + (i + 1) + '"></li>';
  }
  return h + '</ol></div>';
}
WID.today = function () {
  var t = L.today(), ot = openTasks(), nm = nextMove(), skip = nm ? nm.id : '';
  var over = ot.filter(function (x) { return x.due && x.due < t; }), today = ot.filter(function (x) { return x.due === t; }), urgent = ot.filter(function (x) { return !x.due && (x.pri === 'Urgent' || x.pri === 'High'); });
  var ev = L.all('events').filter(function (x) { return x.date === t; }).sort(C.events.sort);
  var doneToday = L.all('tasks').filter(function (x) { return x.status === 'Done' && x.doneAt === t; }).length;
  var list = over.concat(today).concat(urgent).filter(function (x) { return x.id !== skip; }).sort(C.tasks.sort);
  var h = '<section class="card today tall"><div class="ch"><h3>Today</h3><span class="mut sm">' + doneToday + ' done</span><a href="#/plan/today" class="more">Open day →</a></div>';
  if (ev.length) h += '<div class="evs">' + ev.map(function (e) { return '<a class="evt" data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + (e.time ? '<b>' + e.time + '</b> ' : '') + esc(e.name) + '</a>'; }).join('') + '</div>';
  h += '<div class="tdhab"><small>Habits</small>' + habitsHtml(t) + '</div>';
  if (nm) h += '<div class="upnext"><small>Up next</small><div class="mini">' + taskRow(nm) + '</div></div>';
  h += list.length ? '<div class="mini">' + list.slice(0, 5).map(taskRow).join('') + '</div>' + (list.length > 5 ? '<p class="mut sm">+' + (list.length - 5) + ' more in <a href="#/plan/today">Today</a></p>' : '') : '<p class="mut sm">' + (nm ? 'Nothing else due today.' : 'Nothing due today.') + ' <a href="#" data-act="new" data-c="tasks" data-preset=\'{"due":"' + t + '"}\'>+ Task</a></p>';
  if (over.length) h += '<p class="warn sm">' + over.length + ' overdue. Move or drop ' + (over.length === 1 ? 'it' : 'them') + ' so ' + (over.length === 1 ? 'it doesn\'t' : 'they don\'t') + ' pile up.</p>';
  return h + '</section>';
};
function ltsInfo() { var x = moneyState(curPeriod()); return { inc: x.m.inc, left: x.left, safe: x.allowance, today: x.canToday, bill: x.bills[0], to: x.r.to, cur: x.cur }; }
WID.snapshot = function () {
  var f = ltsInfo(), b = L.latestBody();
  var prog = L.all('books').filter(function (x) { return x.status === 'Reading'; }).slice(0, 1).map(function (x) { return ['books', x]; }).concat(L.all('courses').filter(function (x) { return x.status === 'In Progress'; }).slice(0, 1).map(function (x) { return ['courses', x]; }));
  var jn = L.all('journal').filter(function (x) { return String(x.date).slice(0, 7) === L.monthKey(); }).length;
  var up = []; // 23/12 Coming up lives in the Today block now
  var notes = L.all('notes').length; // ideas have their own card on Today (30/12)
  var cols = (prog.length ? 1 : 0) + (up.length ? 1 : 0); if (!cols && !notes) return '';
  var h = '<section class="card w3 snap"><div class="snapg c' + cols + '">';
  // Weight and journal moved to My progress (no double info); only what you're reading/learning stays here.
  // 21/12: empty columns are hidden (no empty cards)
  if (prog.length) { h += '<div class="snapc"><small>Reading & learning</small>'; prog.forEach(function (x) { h += '<div class="sm snapbar">' + esc(x[1].name) + ' ' + L.barp(L.prog(x[0], x[1])) + '</div>'; }); h += '</div>'; }
  if (up.length) h += '<div class="snapc"><small>Coming up</small>' + upcomingHtml(up, 3) + '</div>';
  h += '</div>';
  if (notes) h += '<p class="snapin sm"><a href="#/plan/inbox">Inbox: ' + notes + ' note' + (notes === 1 ? '' : 's') + ' to sort →</a></p>';
  return h + '</section>';
};
/* My progress (Leia 20/12): each life aspect this month vs the same days last month, habits with streaks, tasks per week. */
function pWin(back) {
  var t = L.today(), dnum = +t.slice(8, 10), d0 = L.parse(t.slice(0, 7) + '-01'); d0.setMonth(d0.getMonth() - back);
  var mk = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2), dim = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  return { a: mk + '-01', b: mk + '-' + ('0' + Math.min(dnum, dim)).slice(-2) };
}
function inW(d, w) { d = String(d || '').slice(0, 10); return d >= w.a && d <= w.b; }
function habitPct(x, w) {
  var born = String(x.created || '').slice(0, 10), sch = 0, dn = 0;
  for (var d = w.a; d <= w.b; d = L.addDays(d, 1)) {
    var done = (hlog(d).done || {})[x.id], on = (x.days || []).indexOf(L.DOW[(L.parse(d).getDay() + 6) % 7]) >= 0;
    if (born && d < born && !done) continue; if (on || done) sch++; if (done) dn++;
  }
  return sch ? Math.round(100 * dn / sch) : null;
}
function trendChip(now, prev, upGood, fmt) {
  if (prev == null || now == null) return '<span class="tchip">new</span>';
  var d = now - prev; if (Math.abs(d) < 1e-9) return '<span class="tchip">same</span>';
  var good = upGood ? d > 0 : d < 0;
  return '<span class="tchip ' + (good ? 'good' : 'bad') + '">' + (d > 0 ? '↑ ' : '↓ ') + (fmt ? fmt(Math.abs(d)) : Math.abs(d)) + '</span>';
}
// 23/12 Leia: My progress as charts. Running total day by day: this month (solid sky) vs last month (dashed), x = day of month.
function pSeries(fn, back) {
  var t = L.today(), d0 = L.parse(t.slice(0, 7) + '-01'); d0.setMonth(d0.getMonth() - back);
  var mk = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2), dim = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), last = back ? dim : Math.min(+t.slice(8, 10), dim), out = [];
  for (var k = 1; k <= last; k++) out.push({ k: k, v: fn({ a: mk + '-01', b: mk + '-' + ('0' + k).slice(-2) }) });
  return out;
}
function pChart(x, f) {
  if (!x.fn) return '';
  var s1 = pSeries(x.fn, 0), s0 = pSeries(x.fn, 1), all = s1.concat(s0).map(function (p) { return p.v; }).filter(function (v) { return v != null; });
  if (!all.length) return '';
  var W = 300, H = 92, P = 6, lo = x.free ? Math.min.apply(null, all) : 0, hi = x.pct ? 100 : Math.max.apply(null, all.concat([lo + 1]));
  if (x.free) { var pad = Math.max(0.5, (hi - lo) * 0.2); lo -= pad; hi += pad; }
  function X(k) { return (P + (k - 1) / 30 * (W - 2 * P)).toFixed(1); } function Y(v) { return (H - P - (v - lo) / (hi - lo) * (H - 2 * P)).toFixed(1); }
  function line(sr) { var pts = sr.filter(function (p) { return p.v != null; }); return pts.length ? pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p.k) + ' ' + Y(p.v); }).join('') : ''; }
  var l1 = line(s1), last = s1.filter(function (p) { return p.v != null; }).pop();
  var area = !x.free && l1 && last ? l1 + 'L' + X(last.k) + ' ' + (H - P) + 'L' + X(s1.filter(function (p) { return p.v != null; })[0].k) + ' ' + (H - P) + 'Z' : '';
  return '<svg class="pch" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(x.n + ': ' + (last ? f(last.v) : '–') + ' so far this month') + '">' +
    '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + (H - P) + '" y2="' + (H - P) + '" class="pax"/>' +
    '<path d="' + line(s0) + '" class="pl0"/>' + (area ? '<path d="' + area + '" class="par"/>' : '') + '<path d="' + l1 + '" class="pl1"/>' +
    (last ? '<circle cx="' + X(last.k) + '" cy="' + Y(last.v) + '" r="3.5" class="pdot"/>' : '') + '</svg>';
}
WID.board = function () {
  var w1 = pWin(0), w0 = pWin(1), mk = w1.a.slice(0, 7);
  var hs = L.all('habits').filter(function (x) { return x.active !== false; }).sort(C.habits.sort);
  var tiles = [];
  if (hs.length) {
    var avg = function (w) { var v = hs.map(function (x) { return habitPct(x, w); }).filter(function (v) { return v != null; }); return v.length ? Math.round(L.sum(v, function (x) { return x; }) / v.length) : null; };
    tiles.push({ n: 'Habits', h: '#/plan/habits', v: avg(w1), p: avg(w0), fn: avg, pct: true, up: true, f: function (v) { return v + '%'; }, s: 'kept on scheduled days' });
  }
  var tcount = function (w) { return L.all('tasks').filter(function (x) { return x.status === 'Done' && inW(x.doneAt, w); }).length; };
  tiles.push({ n: 'Tasks', h: '#/plan/tasks', v: tcount(w1), p: tcount(w0), fn: tcount, up: true, s: 'tasks finished' });
  // 24/12 Leia: Journal tile replaced by Learning (study minutes logged)
  var lc = function (w) { return L.sum(L.all('studylog').filter(function (x) { return inW(x.date, w); }), function (x) { return +x.mins || 0; }); };
  if (L.all('subjects').length) tiles.push({ n: 'Focus', h: '#/study/tt', v: lc(w1), p: lc(w0), fn: lc, up: true, f: stDur, s: 'focus time' });
  var lastW = function (w) { var m = L.all('measure').filter(function (x) { return inW(x.date, w) && x.w; }).sort(function (a, b) { return String(b.date).localeCompare(a.date); })[0]; return m ? +m.w : null; };
  var wv = lastW(w1), wp = lastW(w0);
  if (wv != null || wp != null) { var bg = L.all('bodygoal')[0], tgt = bg && bg.w ? +bg.w : null; tiles.push({ n: 'Health', h: '#/health', v: wv, p: wp, fn: lastW, free: true, up: tgt == null || tgt >= (wv || wp), f: function (v) { return Math.round(v * 10) / 10 + ' kg'; }, s: 'weight' + (tgt ? ' · goal ' + tgt + ' kg' : '') }); }
  var money = function (c, w) { return L.sum(L.all(c).filter(function (x) { return inW(x.date, w); }), function (x) { return L.toVnd ? L.toVnd(x.amount, x.cur) : L.num(x.amount); }); };
  if (false) tiles.push({ n: 'Spending', h: '#/finance/expense', v: money('expense', w1), p: money('expense', w0), up: false, f: L.money, s: 'spent so far this month' });
  if (false) tiles.push({ n: 'Saving', h: '#/finance/savings', v: money('savetx', w1), p: money('savetx', w0), up: true, f: L.money, s: 'put into savings' });
  var lm = MONTHS[+w0.a.slice(5, 7) - 1].slice(0, 3), tm = MONTHS[+mk.slice(5, 7) - 1].slice(0, 3);
  var h = '<section class="card w3 pboard"><div class="ch"><h3>My progress</h3><span class="pleg"><i class="pl1"></i>' + tm + ' so far <i class="pl0"></i>' + lm + '</span></div>';
  h += '<div class="ptiles">' + tiles.map(function (x) {
    var f = x.f || function (v) { return v; };
    return '<a class="ptile" href="' + x.h + '"><div class="pth"><small>' + x.n + '</small>' + trendChip(x.v, x.p, x.up, x.f) + '</div><b>' + (x.v == null ? '–' : f(x.v)) + '</b><span class="sm mut">' + x.s + '</span>' + pChart(x, f) + '</a>';
  }).join('') + '</div><div class="pbg">';
  h += '<div class="pbc" hidden><h4 class="gh">Habits this month</h4>';
  if (!hs.length) h += '<p class="mut sm"><a href="#/plan/habits">Add a habit</a> to see it here.</p>';
  else h += hs.map(function (x) {
    var p1 = habitPct(x, w1), p0 = habitPct(x, w0), st = streakOf(x), d = p1 != null && p0 != null ? p1 - p0 : null;
    return '<a class="pbrow" href="#/plan/habits"><span class="pbn">' + esc(x.name) + '</span>' + L.barp(p1 || 0) + '<span class="pbs">' + (st > 1 ? '<span><b>' + st + '</b>-day streak</span>' : '') + (d ? '<i class="' + (d > 0 ? 'good' : 'bad') + '">' + (d > 0 ? '↑' : '↓') + Math.abs(d) + '%</i>' : '') + '</span></a>';
  }).join('');
  h += '</div>';
  // 23/12 Leia: 'Tasks done per week' removed (same story as the Tasks chart)
  return h.replace('<div class="pbg">', '<div class="pbg one">') + '</div></section>';
};
WID.monthtop = function () {
  var mk = L.monthKey(), id = 'M-' + mk, w = weekTop(id), items = (w.items || []).slice(0, 3), tones = ['trose', 'trose', 'trose'];
  var done = items.filter(function (x) { return x && x.t && x.done; }).length, set = items.filter(function (x) { return x && x.t; }).length;
  var h = '<section class="mtop w3"><div class="mtoph"><h3>' + MONTHS[+mk.slice(5, 7) - 1] + ' priorities</h3><span class="mut sm">' + (set ? done + ' of ' + set + ' done' : 'Pick up to 3 things that matter most this month') + '</span></div><ol class="mtgrid">';
  for (var i = 0; i < 3; i++) {
    var it = items[i] || { t: '' };
    h += '<li class="mpi ' + tones[i] + (it.done ? ' done' : '') + '"><span class="mtn" aria-hidden="true">' + (i + 1) + '</span>' +
      '<textarea class="t3 mtx" rows="1" data-w="' + id + '" data-i="' + i + '" placeholder="Priority ' + (i + 1) + '" aria-label="' + MONTHS[+mk.slice(5, 7) - 1] + ' priority ' + (i + 1) + '">' + esc(it.t) + '</textarea>' +
      '<label class="mtck"><input type="checkbox" data-act="t3tick" data-w="' + id + '" data-i="' + i + '"' + (it.done ? ' checked' : '') + (it.t ? '' : ' disabled') + '><span>' + (it.done ? 'Done' : 'Mark done') + '</span></label></li>';
  }
  return h + '</ol></section>';
};
function nextMove() {
  var t = L.today(), ot = openTasks().filter(function (x) { return !x.snooze || x.snooze <= t; });
  var P = ['Low', 'Medium', 'High', 'Urgent'];
  var cand = ot.filter(function (x) { return x.due && x.due <= t; }).concat(ot.filter(function (x) { return !x.due && (x.pri === 'High' || x.pri === 'Urgent'); }));
  cand.sort(function (a, b) { return P.indexOf(b.pri) - P.indexOf(a.pri) || String(a.due || '9').localeCompare(b.due || '9'); });
  return cand[0] || null;
}
WID.nextmove = function () {
  var x = nextMove(), mon = L.monday(), top = (weekTop(mon).items || []).filter(function (i) { return i.t && !i.done; })[0];
  var h = '<section class="card nextmv w2"><h3 class="nmh">Next move</h3>';
  if (x) {
    var g = x.goal ? L.get('goals', x.goal) : x.project ? L.get('goals', (L.get('projects', x.project) || {}).goal) : null;
    h += '<h2>' + esc(x.name) + '</h2><p class="sm">' + (x.area ? L.chip(L.refName('areas', x.area)) + ' ' : '') + (g ? 'For: ' + esc(g.name) : x.project ? 'Project: ' + esc(L.refName('projects', x.project)) : '') + (x.est ? ' · ' + x.est + ' min' : '') + ' · ' + L.dueHtml(x.due || L.today(), false) + '</p>';
    h += '<div class="row wrap"><button class="btn" data-act="mvdone" data-id="' + esc(x.id) + '">Mark done</button><button class="btn ghost" data-act="mvlater" data-id="' + esc(x.id) + '">Later</button><button class="btn ghost" data-act="open" data-c="tasks" data-id="' + esc(x.id) + '">Open</button></div><p class="sm mut mt">One move at a time. Tick it and every bar moves.</p>';
  } else if (top) {
    h += '<h2>' + esc(top.t) + '</h2><p class="sm">From this week\'s goals. Nothing urgent is due, so this is the best use of your time.</p><div class="row"><button class="btn" data-act="new" data-c="tasks" data-preset=\'' + esc(JSON.stringify({ name: top.t, due: L.today(), pri: 'High' })) + '\'>Plan it for today</button></div>';
  } else {
    h += '<h2>Nothing urgent.</h2><p class="sm">Set this week\'s goals or add a task for today.</p><div class="row"><button class="btn" data-act="new" data-c="tasks" data-preset=\'{"due":"' + L.today() + '"}\'>+ Task</button></div>';
  }
  return h + '</section>';
};
L.acts.mvdone = function (el) { var r = L.get('tasks', el.dataset.id); if (r) { L.setTaskDone(r, true); L.flash('Done. Next one up.'); } };
L.acts.mvlater = function (el) { var r = L.get('tasks', el.dataset.id); if (r) { r.snooze = L.addDays(L.today(), 1); L.save('tasks', r); L.flash('Hidden until tomorrow'); } };
WID.closest = function () {
  var gs = yearGoals().filter(function (g) { return g.status === 'Active'; }).map(function (g) { return { g: g, p: L.prog('goals', g) || 0 }; }).filter(function (x) { return x.p < 100; }).sort(function (a, b) { return b.p - a.p; });
  var c = gs[0], d = new Date(), mk = L.monthKey();
  var h = '<div class="stack">';
  h += '<a class="card pc" ' + (c ? 'data-act="open" data-c="goals" data-id="' + esc(c.g.id) + '"' : 'href="#/plan/goals"') + '><h3 class="nmh">Closest to the finish</h3>' + (c ? '<b class="ct">' + esc(c.g.name) + '</b><p class="sm">' + (c.g.next ? 'Next: ' + esc(c.g.next) + ' · ' : '') + c.p + '% done</p><span class="sbar"><i style="width:' + c.p + '%"></i></span>' : '<b class="ct">No active goals</b><p class="sm">Set your first goal →</p>') + '</a>';
  var mg = L.all('goals').filter(function (g) { return g.status !== 'Dropped' && (g.horizon === 'Month' && (!g.target || g.target.slice(0, 7) === mk)); });
  var seg = ''; for (var i = 0; i < 12; i++) { var k = d.getFullYear() + '-' + (i < 9 ? '0' : '') + (i + 1); seg += '<i class="' + (i < d.getMonth() ? (L.get('reviews', 'M-' + k) ? 'rv' : 'past') : i === d.getMonth() ? 'now' : '') + '" title="' + L.MON[i] + '"></i>'; }
  h += '<a class="card pc" href="#/plan/month"><h3 class="nmh">This month · ' + L.MON[d.getMonth()] + '</h3><b class="ct">' + (mg.length ? esc(mg[0].name) : 'No month goal yet') + '</b><p class="sm">' + (mg.length > 1 ? '+' + (mg.length - 1) + ' more · ' : '') + (mg.length ? mg.filter(function (g) { return g.status === 'Done'; }).length + '/' + mg.length + ' done' : 'Add one in Month view →') + '</p><span class="msegs">' + seg + '</span></a>';
  return h + '</div>';
};

WID.priorities = function () {
  var t = L.today(), ot = openTasks();
  var over = ot.filter(function (x) { return x.due && x.due < t; }), today = ot.filter(function (x) { return x.due === t; }), urgent = ot.filter(function (x) { return !x.due && (x.pri === 'Urgent' || x.pri === 'High'); });
  var ev = L.all('events').filter(function (x) { return x.date === t; }).sort(C.events.sort);
  var doneToday = L.all('tasks').filter(function (x) { return x.status === 'Done' && x.doneAt === t; }).length;
  var list = over.concat(today).concat(urgent).sort(C.tasks.sort);
  var h = '<section class="card w2"><div class="ch"><h3>Today\'s priorities</h3><span class="mut sm">' + doneToday + ' done today</span><a href="#/plan/today" class="more">Open day →</a></div>';
  if (ev.length) h += '<div class="evs">' + ev.map(function (e) { return '<a class="evt" data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + (e.time ? '<b>' + e.time + '</b> ' : '') + esc(e.name) + '</a>'; }).join('') + '</div>';
  h += list.length ? '<div class="mini">' + list.slice(0, 8).map(taskRow).join('') + '</div>' + (list.length > 8 ? '<p class="mut sm">+' + (list.length - 8) + ' more</p>' : '') : '<p class="mut sm">Nothing due today. Pull something from your Top 3 or <a href="#" data-act="new" data-c="tasks" data-preset=\'{"due":"' + t + '"}\'>add a task</a>.</p>';
  if (over.length) h += '<p class="warn sm">' + over.length + ' overdue. Reschedule or drop them, do not let them pile up.</p>';
  return h + '</section>';
};
WID.habits = function () { return '<section class="card"><div class="ch"><h3>Habits</h3><a href="#/plan/habits" class="more">Edit</a></div>' + habitsHtml(L.today()) + '</section>'; };
/* ---- bento widgets (21/12) ---- */
var AREA_TONE = { Pink: 'var(--pink)', Rose: 'var(--pink)', Sky: 'var(--sky)', Butter: 'var(--butter)', Espresso: 'rgba(var(--esp-rgb),.5)', Green: 'var(--leaf)' }, TONES = ['var(--sky)', 'var(--pink)', 'var(--butter)', 'rgba(var(--esp-rgb),.5)'];
function areaTone(a, i) { return AREA_TONE[a.color] || (a.color ? L.hc(a.color).c : TONES[i % 4]); };
WID.goals27 = function () {
  var gs = yearGoals().filter(function (g) { return g.horizon === 'Year' && g.status !== 'Dropped'; });
  var p = gs.length ? Math.round(L.sum(gs, function (g) { return L.prog('goals', g) || 0; }) / gs.length) : 0;
  var done = gs.filter(function (g) { return g.status === 'Done' || (L.prog('goals', g) || 0) >= 100; }).length;
  var r = 52, c = 2 * Math.PI * r, st = habitStreak();
  var h = '<section class="card g27w"><div class="ch"><h3>2027 goals</h3><a href="#/plan/goals" class="more">Goals →</a></div>';
  if (!gs.length) return h + '<p class="mut sm">No year goals yet. <a href="#" data-act="new" data-c="goals" data-preset=\'{"horizon":"Year"}\'>+ 2027 goal</a></p></section>';
  h += '<div class="g27ring" role="img" aria-label="' + p + '% of 2027 goals done"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="' + r + '" fill="none" stroke="var(--ptrack)" stroke-width="12"/><circle cx="64" cy="64" r="' + r + '" fill="none" stroke="var(--pfill)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 64 64)"/></svg><b>' + p + '<i>%</i></b></div>';
  h += '<div class="g27s"><div><b>' + done + '/' + gs.length + '</b><small>goals done</small></div><div><b>' + st + '</b><small>day streak</small></div><div><b>' + L.all('tasks').filter(function (x) { return x.status === 'Done' && String(x.doneAt || '').slice(0, 4) === String(new Date().getFullYear()); }).length + '</b><small>tasks done ' + new Date().getFullYear() + '</small></div></div>';
  return h + '</section>';
};
var MOODS = ['😞', '😕', '😐', '🙂', '😄'], MOOD_N = ['Low', 'Meh', 'Okay', 'Good', 'Great'];
WID.checkin = function () {
  var t = L.today(), j = L.all('journal').filter(function (x) { return x.date === t; })[0], mv = j ? +j.mood || 0 : 0;
  var wk = []; for (var i = 6; i >= 0; i--) { var d = L.addDays(t, -i), e = L.all('journal').filter(function (x) { return x.date === d; })[0]; wk.push({ d: d, m: e ? +e.mood || 0 : 0 }); }
  var h = '<section class="card ckin"><div class="ch"><h3>Daily check-in</h3><a class="more" href="#" data-act="ojournal">Journal →</a></div><p class="sm mut">How are you today?</p><div class="moods">' + MOODS.map(function (m, i) { return '<button class="' + (mv === i + 1 ? 'on' : '') + '" data-act="mood" data-v="' + (i + 1) + '" aria-label="' + MOOD_N[i] + '" title="' + MOOD_N[i] + '">' + m + '</button>'; }).join('') + '</div>';
  h += '<div class="mweek" aria-label="Mood, last 7 days">' + wk.map(function (x) { return '<span title="' + L.dm(x.d) + (x.m ? ' · ' + MOOD_N[x.m - 1] : '') + '"><i style="height:' + (x.m ? 20 + x.m * 14 : 6) + '%" class="' + (x.m ? 'm' + x.m : '') + '"></i><small>' + 'MTWTFSS'[(L.parse(x.d).getDay() + 6) % 7] + '</small></span>'; }).join('') + '</div>';
  return h + '</section>';
};
L.acts.mood = function (el) { var t = L.today(), j = L.all('journal').filter(function (x) { return x.date === t; })[0] || { date: t }; j.mood = +el.dataset.v; L.save('journal', j); L.flash('Mood saved: ' + MOOD_N[j.mood - 1]); };
L.acts.ojournal = function () { L.openJournal ? L.openJournal(L.today()) : (location.hash = '#/journal'); };
WID.wheel = function () {
  var as = L.all('areas').sort(C.areas.sort); if (!as.length) return '';
  var rows = as.map(function (a, i) {
    var gs = L.all('goals').filter(function (g) { return g.area === a.id && g.status !== 'Dropped'; });
    var p = gs.length ? Math.round(L.sum(gs, function (g) { return L.prog('goals', g) || 0; }) / gs.length) : null;
    return { a: a, p: p, n: gs.length, col: areaTone(a, i) };
  });
  // 21/12: show every area so the empty ones invite a goal (Leia: where do I track the other areas?)
  var n = rows.length, cx = 70, cy = 70, R = 64, r0 = 14, svg = '';
  rows.forEach(function (x, i) {
    var a0 = -Math.PI / 2 + i * 2 * Math.PI / n + 0.02, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n - 0.02;
    var arc = function (rad) { var lg = a1 - a0 > Math.PI ? 1 : 0; return 'M' + (cx + r0 * Math.cos(a0)).toFixed(1) + ' ' + (cy + r0 * Math.sin(a0)).toFixed(1) + 'L' + (cx + rad * Math.cos(a0)).toFixed(1) + ' ' + (cy + rad * Math.sin(a0)).toFixed(1) + 'A' + rad + ' ' + rad + ' 0 ' + lg + ' 1 ' + (cx + rad * Math.cos(a1)).toFixed(1) + ' ' + (cy + rad * Math.sin(a1)).toFixed(1) + 'L' + (cx + r0 * Math.cos(a1)).toFixed(1) + ' ' + (cy + r0 * Math.sin(a1)).toFixed(1) + 'A' + r0 + ' ' + r0 + ' 0 ' + lg + ' 0 ' + (cx + r0 * Math.cos(a0)).toFixed(1) + ' ' + (cy + r0 * Math.sin(a0)).toFixed(1) + 'Z'; };
    svg += '<path d="' + arc(R) + '" fill="var(--line)" opacity=".45"/>';
    if (x.p) svg += '<path d="' + arc(r0 + (R - r0) * Math.max(0.06, x.p / 100)) + '" fill="' + x.col + '"/>';
  });
  var h = '<section class="card wheel"><div class="ch"><h3>Life balance</h3><a class="more" href="#/plan/goals">Goals →</a></div><div class="wheelg"><svg viewBox="0 0 140 140" role="img" aria-label="Goal progress by life area">' + svg + '</svg><ul>';
  h += rows.map(function (x) { return '<li class="' + (x.n ? '' : 'nog') + '"><i style="background:' + x.col + '"></i><span>' + esc(x.a.name) + '</span>' + (x.n ? '<b>' + (x.p || 0) + '%</b>' : '<a href="#" data-act="new" data-c="goals" data-preset=\'' + esc(JSON.stringify({ area: x.a.id, horizon: 'Year' })) + '\' title="Add a 2027 goal for ' + esc(x.a.name) + '">+ goal</a>') + '</li>'; }).join('');
  return h + '</ul></div></section>';
};
WID.habitdots = function () {
  var hs = L.all('habits').filter(function (x) { return x.active !== false; }).sort(C.habits.sort); if (!hs.length) return '';
  var t = L.today(), mk = t.slice(0, 7), dim = new Date(+mk.slice(0, 4), +mk.slice(5), 0).getDate(), tone = { Sky: 'sky', Rose: 'rose', Butter: 'butter', Espresso: 'esp' };
  var h = '<section class="card w2 hdotw"><div class="ch"><h3>Habits · ' + MONTHS[+mk.slice(5) - 1] + '</h3><a class="more" href="#/plan/habits">Habits →</a></div><div class="hdg">';
  hs.forEach(function (x) {
    var dots = '', n = 0;
    for (var d = 1; d <= dim; d++) {
      var ds = mk + '-' + ('0' + d).slice(-2), done = (hlog(ds).done || {})[x.id], on = (x.days || []).indexOf(L.DOW[(L.parse(ds).getDay() + 6) % 7]) >= 0;
      if (done) n++;
      dots += '<i class="' + (done ? 'y ' : '') + (ds === t ? 'now ' : '') + (ds > t ? 'f ' : '') + (on ? '' : 'off') + '" title="' + L.dm(ds) + '"></i>';
    }
    h += '<div class="hdr ' + (tone[x.color] || 'rose') + '"><span>' + esc(x.name) + '</span><div class="hdd">' + dots + '</div><b>' + n + '</b></div>';
  });
  return h + '</div></section>';
};
WID.feels = function () {
  var w = L.settings().feels || [];
  var h = '<section class="card feels"><div class="ch"><h3>How 2027 feels</h3><button class="btn ghost sm" data-act="feeled">' + (w.length ? 'Edit' : '+ Words') + '</button></div>';
  if (!w.length) return h + '<p class="mut sm">Pick 5 to 8 words for how you want 2027 to feel.</p></section>';
  return h + '<p class="fwords">' + w.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</p></section>';
};
L.acts.feeled = function () {
  var m = L.modal('<h2>How 2027 feels</h2><label class="fld"><span>Words, separated by commas</span><input id="fw" type="text" value="' + esc((L.settings().feels || []).join(', ')) + '"></label><div class="row mt"><span class="grow"></span><button class="btn ghost" id="fwc">Cancel</button><button class="btn" id="fws">Save</button></div>');
  var i = m.el.querySelector('#fw'); i.focus(); m.el.querySelector('#fwc').onclick = m.close;
  var save = function () { L.saveSettings({ feels: i.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 10) }); m.close(); L.render(); };
  m.el.querySelector('#fws').onclick = save; i.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
};
WID.top3 = function () { var mon = L.monday(); return '<section class="card wk3"><div class="ch"><h3>This week</h3><span class="mut sm">' + L.dm(mon) + ' – ' + L.dm(L.addDays(mon, 6)) + '</span><a href="#/plan/week" class="more">Week →</a></div><div class="wk3g">' + (function () { var it = (weekTop(mon).items || []).filter(function (x) { return x && x.t; }); return plantHtml(mon, it.filter(function (x) { return x.done; }).length, it.length); })() + weekGarden() + '</div></section>'; }; // 24/12 goals list lives on Today's note now (no double info)
WID.review = function () {
  var d = new Date().getDay(), mon = L.monday(), lastMon = L.addDays(mon, -7);
  var wkId = d === 0 ? 'W-' + mon : 'W-' + lastMon, wkFor = d === 0 ? mon : lastMon;
  var needW = (d === 0 || d === 1 || d === 2) && !L.get('reviews', wkId);
  var t = new Date(), lastM = new Date(t.getFullYear(), t.getMonth() - 1, 1), mk = lastM.getFullYear() + '-' + (lastM.getMonth() < 9 ? '0' : '') + (lastM.getMonth() + 1);
  var needM = t.getDate() <= 5 && !L.get('reviews', 'M-' + mk);
  if (!needW && !needM) return '';
  return '<section class="card nudge w3"><div><h3>' + (needW ? 'Weekly review is ready' : 'Monthly review is ready') + '</h3><p>' + (needW ? L.dm(wkFor) + ' – ' + L.dm(L.addDays(wkFor, 6)) + ' · about 15 minutes. ' : '') + (needM ? 'Monthly review for ' + L.fmonth(mk) + ' is waiting. ' : '') + '</p><div class="row">' + (needW ? '<a class="btn" href="#/plan/review/' + wkId + '">Do weekly review</a>' : '') + (needM ? '<a class="btn ghost" href="#/plan/review/M-' + mk + '">Monthly review</a>' : '') + '</div></div></section>';
};
WID.goals = function () {
  var g = L.all('goals').filter(function (x) { return x.status === 'Active'; });
  var h = '<section class="card"><div class="ch"><h3>Active goals</h3><a href="#/plan/goals" class="more">All →</a></div>';
  if (!g.length) return h + '<p class="mut sm">No active goals. <a href="#" data-act="new" data-c="goals">Set one</a></p></section>';
  return h + '<div class="goals">' + g.slice(0, 6).map(function (x) { var p = L.prog('goals', x); return '<a class="gl" data-act="open" data-c="goals" data-id="' + esc(x.id) + '">' + L.ring(p || 0, 44) + '<span><b>' + esc(x.name) + '</b><small>' + esc(x.next ? 'Next: ' + x.next : L.refName('areas', x.area)) + '</small></span></a>'; }).join('') + '</div></section>';
};
WID.projects = function () {
  var act = function (c, st) { return L.all(c).filter(st); };
  var pp = act('projects', function (x) { return x.status === 'Active'; }), port = act('pprojects', function (x) { return x.status === 'In Progress' || x.status === 'Selected'; }), fl = act('fprojects', function (x) { return ['Completed', 'Final Payment', 'Archived'].indexOf(x.stage) < 0; }), sh = act('streams', function (x) { return ['Building', 'Launching', 'Active', 'Validating', 'Researching'].indexOf(x.status) >= 0; });
  var block = function (title, c, rows, href) { return '<div class="pblk"><h4><a href="' + href + '">' + title + '</a> <small>' + rows.length + '</small></h4>' + (rows.length ? '<div class="mini">' + rows.slice(0, 4).map(function (r) { return L.miniRow(c, r); }).join('') + '</div>' : '<p class="mut sm">None active</p>') + '</div>'; };
  return '<section class="card w2"><div class="ch"><h3>Projects</h3></div><div class="pgrid">' + block('Life projects', 'projects', pp, '#/plan/goals') + block('Portfolio', 'pprojects', port, '#/career/portfolio') + block('Freelance', 'fprojects', fl, '#/career/freelance') + block('Side hustle', 'streams', sh, '#/side') + '</div></section>';
};
WID.finance = function () {
  var mk = L.monthKey(), m = monthTotals(mk);
  var sav = L.all('savings').filter(function (x) { return x.status !== 'Done'; }), sTot = L.sum(L.all('savings'), function (x) { return C.savings.saved(x); });
  var debt = L.sum(L.all('debts'), function (x) { return Math.max(0, L.num(x.original) - C.debts.paid(x)); });
  return '<section class="card"><div class="ch"><h3>Finance · ' + L.MON[+mk.slice(5) - 1] + '</h3><a href="#/finance" class="more">Open →</a></div><div class="stats"><div><small>Income</small><b class="pos">' + L.money(m.inc) + '</b></div><div><small>Expenses</small><b class="neg">' + L.money(m.exp) + '</b></div><div><small>Net</small><b>' + L.money(m.net) + '</b></div><div><small>Saved</small><b>' + L.money(sTot) + '</b></div>' + (debt ? '<div><small>Debt left</small><b>' + L.money(debt) + '</b></div>' : '') + '</div>' + (sav[0] ? '<div class="mt sm">' + esc(sav[0].name) + ' ' + L.barp(L.prog('savings', sav[0])) + '</div>' : '') + '</section>';
};
WID.progress = function () {
  var b = L.latestBody(), g = L.get('bodygoal', 'main') || {};
  var reading = L.all('books').filter(function (x) { return x.status === 'Reading'; }), courses = L.all('courses').filter(function (x) { return x.status === 'In Progress'; });
  var h = '<section class="card"><div class="ch"><h3>Personal progress</h3></div>';
  h += '<div class="pp"><a href="#/health"><small>Weight</small><b>' + (b && b.w ? b.w + ' kg' : '—') + '</b>' + (g.w ? '<small>target ' + g.w + '</small>' : '') + '</a>';
  h += '<a href="#/journal/reflect"><small>Journal this month</small><b>' + L.all('journal').filter(function (x) { return String(x.date).slice(0, 7) === L.monthKey(); }).length + ' d</b></a></div>';
  reading.slice(0, 2).forEach(function (x) { h += '<div class="mt sm">📖 ' + esc(x.name) + ' ' + L.barp(L.prog('books', x)) + '</div>'; });
  return h + '</section>';
};
/* 24/12 Leia: learning progress on the dashboard: per subject, modules done + time this week; plus timer if running */
WID.learning = function () {
  var subs = L.all('subjects').sort(C.subjects.sort); if (!subs.length) return '';
  var mon = L.monday(), sun = L.addDays(mon, 6), t = stTimer();
  var h = '<section class="card lrn"><div class="ch"><h3>Focus this week</h3><a href="#/study/tt" class="more">Focus →</a></div>';
  if (t && !t.done) h += '<a class="lrnnow" href="#/study/tt">' + (t.brk ? 'On a break' : 'Focusing on ' + stName(stSubj(t.s))) + ' · <b class="stclock" data-t="' + esc(t.t) + '"' + stCdAttr(t) + '>' + stShow(t) + '</b></a>';
  h += subs.map(function (s) {
    var ms = L.all('smods').filter(function (x) { return x.subject === s.id; }), dn = ms.filter(function (x) { return x.done; }).length, p = ms.length ? Math.round(dn / ms.length * 100) : 0, wk = stMins(s.id, mon, sun);
    return '<a class="lrnrow" href="#/study/subjects" style="--stc:' + L.hc(s.color).sw + '"><span class="lrnn">' + stName(s) + '</span><span class="lrnbar"><i style="width:' + p + '%"></i></span><span class="lrnp">' + (ms.length ? dn + '/' + ms.length + ' ' + stUnit(s) + 's' : '') + '</span><span class="lrnt">' + (wk ? stDur(wk) + ' this week' : 'Not this week') + '</span></a>';
  }).join('');
  return h + '</section>';
};
WID.upcoming = function () { return '<section class="card"><div class="ch"><h3>Upcoming · 14 days</h3><a href="#/admin/upcoming" class="more">All →</a></div>' + upcomingHtml(upcoming(14), 7) + '</section>'; };
WID.inbox = function () {
  var n = L.all('notes').sort(C.notes.sort), k = L.all('kb').filter(function (x) { return x.cat === 'Inbox'; });
  if (!n.length && !k.length) return '';
  return '<section class="card"><div class="ch"><h3>Inbox</h3><a href="#/plan/inbox" class="more">Sort →</a></div><p class="sm">' + n.length + ' notes · ' + k.length + ' ideas waiting to be sorted.</p>' + (n[0] ? '<p class="quote">' + esc(String(n[0].text).slice(0, 120)) + '</p>' : '') + '</section>';
};

/* ===== Planner ===== */
SCREENS.plan = function (tab, arg) { return PLAN[tab](arg); };
var PLAN = {};
PLAN.today = function () { return SCREENS.dash(); };
PLAN.oldToday = function () {
  var vs = L.vs.day = L.vs.day || { d: L.today() }, d = vs.d, ot = openTasks();
  var h = '<div class="daynav"><button class="btn ghost sm" data-act="day" data-n="-1">‹</button><b>' + (d === L.today() ? 'Today · ' : '') + L.fdate(d) + '</b><button class="btn ghost sm" data-act="day" data-n="1">›</button>' + (d !== L.today() ? '<button class="btn ghost sm" data-act="day" data-n="0">Today</button>' : '') + '</div>';
  var due = ot.filter(function (x) { return x.due === d; }).sort(C.tasks.sort), over = d === L.today() ? ot.filter(function (x) { return x.due && x.due < d; }) : [];
  // Done tasks stay in the list (green, struck through) instead of jumping away; ones finished today but planned for another day sit under Done.
  var doneHere = L.all('tasks').filter(function (x) { return x.status === 'Done' && x.due === d; });
  var done = L.all('tasks').filter(function (x) { return x.status === 'Done' && x.doneAt === d && x.due !== d; });
  var ev = L.all('events').filter(function (x) { return x.date === d || (x.end && x.date <= d && x.end >= d); }).sort(C.events.sort);
  h += '<div class="cols2"><div>';
  h += '<section class="card tdtasks">' + dayPlant(d) + '<div class="ch"><h3>Tasks</h3><button class="btn ghost sm" data-act="new" data-c="tasks" data-preset=\'{"due":"' + d + '"}\'>Full form</button></div>';
  h += L.qaddHtml({ due: d });
  if (over.length) h += '<h4 class="gh warn">Overdue</h4><div class="mini">' + over.map(taskRow).join('') + '</div><p class="sm mt"><button class="btn ghost sm" data-act="rollover">Move all overdue to today</button></p>';
  h += due.length || doneHere.length ? '<div class="mini">' + due.concat(doneHere).map(taskRow).join('') + '</div>' : '<p class="mut sm">Nothing planned for this day.</p>';
  if (done.length) h += '<h4 class="gh">Done</h4><div class="mini">' + done.map(taskRow).join('') + '</div>';
  h += '</section>';
  h += '<section class="card"><div class="ch"><h3>Schedule</h3><button class="btn ghost sm" data-act="new" data-c="events" data-preset=\'{"date":"' + d + '"}\'>+ Event</button></div>' + (ev.length ? ev.map(function (e) { return '<a class="evt" data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + (e.time ? '<b>' + e.time + '</b> ' : '') + esc(e.name) + (e.place ? ' <small>· ' + esc(e.place) + '</small>' : '') + '</a>'; }).join('') : '<p class="mut sm">No events.</p>') + '</section>';
  h += '</div><div>';
  h += '<section class="card"><div class="ch"><h3>Habits</h3></div>' + habitsHtml(d) + '</section>';
  h += '<section class="card"><div class="ch"><h3>Week goals</h3></div>' + top3Html(L.monday(d)) + '</section>';
  var dn = (L.get('meta', 'daynotes') || { id: 'daynotes', n: {} }).n || {};
  h += '<section class="card"><div class="ch"><h3>Quick notes</h3></div><textarea id="dayNote" rows="4" placeholder="Scratchpad for this day…">' + esc(dn[d] || '') + '</textarea></section>';
  var j = L.all('journal').filter(function (x) { return x.date === d; })[0];
  h += '<section class="card"><div class="ch"><h3>Journal</h3></div>' + (j ? '<p class="quote">' + esc(String(j.high || j.feel || j.title || '').slice(0, 160)) + '</p><button class="btn ghost sm" data-act="journal" data-d="' + d + '">Open entry</button>' : '<button class="btn" data-act="journal" data-d="' + d + '">Write today\'s journal</button>') + '</section>';
  h += '</div></div>';
  L.after = function () { var ta = $('dayNote'); if (ta) ta.addEventListener('change', function () { var m = L.get('meta', 'daynotes') || { id: 'daynotes', n: {} }; m.n = m.n || {}; if (ta.value.trim()) m.n[d] = ta.value; else delete m.n[d]; L.save('meta', m, true); L.flash('Saved'); }); };
  return h;
};
L.acts.day = function (el) { var vs = L.vs.day; var n = +el.dataset.n; vs.d = n === 0 ? L.today() : L.addDays(vs.d, n); L.render(); };
L.acts.rollover = function () { var t = L.today(); openTasks().filter(function (x) { return x.due && x.due < t; }).forEach(function (x) { x.due = t; L.save('tasks', x, true); }); L.render(); L.flash('Moved to today'); };
L.acts.journal = function (el) { L.openJournal(el.dataset.d || L.today()); };
L.openJournal = function (d) { C.journal.create({ date: d }); };

PLAN.week = function () { return PLAN.week0() + weekExtras(); };
function weekExtras() {
  var notes = L.all('notes').length, ideas = L.all('kb').filter(function (x) { return x.cat === 'Inbox'; }).length, n = notes + ideas;
  return '<section class="card wkx"><div class="ch"><h3>End of week</h3></div><div class="row"><a class="btn ghost" href="#/plan/review">Weekly review →</a><a class="btn ghost" href="#/plan/inbox">Inbox' + (n ? ' · ' + n + ' to sort' : '') + ' →</a></div></section>';
}
function wgNote(mon) {
  var wgi = (weekTop(mon).items || []).filter(function (x) { return x && x.t; }), wgd = wgi.filter(function (x) { return x.done; }).length;
  return '<section class="card wgc"><div class="ch"><h3>Week goals</h3>' + (wgi.length ? '<span class="wgp"><b>' + wgd + '/' + wgi.length + '</b> done<i><s style="width:' + Math.round(100 * wgd / wgi.length) + '%"></s></i></span>' : '') + '</div>' + top3Html(mon, true, true) + '</section>';
}
// 28/12 Leia: this week's habits beside Week goals, one row per habit, tap a day to tick (same data as the Habits tab)
function wkHabits(mon) {
  var t = L.today(), days = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return L.addDays(mon, i); }), logs = days.map(function (d) { return hlog(d).done || {}; }), all = L.all('habits').sort(C.habits.sort);
  var h = '<section class="card whb"><div class="ch"><h3>Habits</h3><a class="more" href="#/plan/habits">' + (all.length ? 'Tracker →' : 'Set up your habits') + '</a></div>';
  if (!all.length) return h + '</section>';
  h += '<table class="whbt"><thead><tr><th><span class="sr">Habit</span></th>' + days.map(function (d, i) { return '<th scope="col"' + (d === t ? ' class="now"' : '') + '>' + L.DOW[i] + '</th>'; }).join('') + '</tr></thead><tbody>';
  all.forEach(function (x, i) {
    if (x.active === false && !logs.some(function (l) { return l[x.id]; })) return;
    var col = habitColor(x, i), born = String(x.created || '').slice(0, 10);
    h += '<tr style="--hc:' + col[0] + ';--ht:' + col[1] + '"><th scope="row"><a data-act="open" data-c="habits" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a></th>' + days.map(function (d, j) {
      var on = !!logs[j][x.id], fut = d > t, sched = x.active !== false && (x.days || []).indexOf(L.DOW[j]) >= 0 && !(born && d < born);
      return '<td><button class="whd ' + (on ? 'on' : !sched ? 'rest' : fut ? 'fut' : 'off') + '"' + (fut ? ' disabled' : ' data-act="hday" data-d="' + d + '" data-id="' + esc(x.id) + '"') + ' aria-pressed="' + on + '" aria-label="' + esc(x.name) + ', ' + L.fdate(d) + '">' + (on ? '✓' : '') + '</button></td>';
    }).join('') + '</tr>';
  });
  return h + '</tbody></table></section>';
}
PLAN.week0 = function () {
  var vs = L.vs.week = L.vs.week || { mon: L.monday() }, mon = vs.mon, sun = L.addDays(mon, 6), t = L.today();
  var h = '<div class="daynav"><button class="btn ghost sm" data-act="wk" data-n="-7">‹</button><b>' + L.dm(mon) + ' – ' + L.dm(sun) + '</b><button class="btn ghost sm" data-act="wk" data-n="7">›</button>' + (mon !== L.monday() ? '<button class="btn ghost sm" data-act="wk" data-n="0">This week</button>' : '') + '</div>';
  var tasks = L.all('tasks').filter(function (x) { return x.due >= mon && x.due <= sun && x.status !== 'Cancelled'; });
  var done = L.all('tasks').filter(function (x) { return x.status === 'Done' && x.doneAt >= mon && x.doneAt <= sun; }).length;
  var hp = habitPct(mon, t < sun ? (t < mon ? mon : t) : sun);
  var spent = L.sum(L.all('expense').filter(function (x) { return x.date >= mon && x.date <= sun; }), function (x) { return L.toVnd(x.amount, x.cur); });
  // 23/12 Leia removed Week Top 3 + Week summary; then asked for Week goals back with no fixed count
  h += '<div class="wktop">' + wgNote(mon) + wkHabits(mon) + '</div>';
  h += '<div class="week">';
  for (var i = 0; i < 7; i++) {
    var d = L.addDays(mon, i), dt = tasks.filter(function (x) { return x.due === d; }).sort(C.tasks.sort), ev = L.all('events').filter(function (x) { return x.date === d; }).sort(C.events.sort);
    h += '<div class="wday' + (d === t ? ' today' : '') + (dt.length || ev.length ? '' : ' wempty') + '"><div class="wdh"><b>' + L.DOW[i] + '</b> ' + L.parse(d).getDate() + '<button class="addc" data-act="new" data-c="tasks" data-preset=\'{"due":"' + d + '"}\'>+</button></div>';
    h += ev.map(function (e) { return '<a class="evt sm" data-act="open" data-c="events" data-id="' + esc(e.id) + '">' + (e.time ? e.time + ' ' : '') + esc(e.name) + '</a>'; }).join('');
    h += '<div class="mini">' + dt.map(taskRow).join('') + '</div>' + dayPlant(d) + '</div>';
  }
  h += '</div>';
  // 23/12 Leia: Week = the 7 day cards only (Deadlines / Active projects cards removed)
  var noDate = openTasks().filter(function (x) { return !x.due; });
  if (noDate.length) h += '<section class="card"><div class="ch"><h3>Unscheduled tasks</h3><span class="mut sm">give them a day</span></div><div class="mini">' + noDate.sort(C.tasks.sort).map(taskRow).join('') + '</div></section>';
  return h;
};
L.acts.wk = function (el) { var n = +el.dataset.n; L.vs.week.mon = n === 0 ? L.monday() : L.addDays(L.vs.week.mon, n); L.render(); };

function evCol(x) { if (!x.color) return ''; if (x.color === 'Espresso') return ' style="background:var(--esp);color:var(--ivory)"'; return ' style="background:' + (/^#/.test(x.color) ? hexTint(x.color, 0.35) : L.hc(x.color).sw) + '"'; }
PLAN.month = function () {
  var vs = L.vs.month = L.vs.month || { month: L.monthKey() }, mk = vs.month;
  var items = {}; var add = function (d, html) { if (d && d.slice(0, 7) === mk) (items[d] = items[d] || []).push(html); };
  L.all('tasks').forEach(function (x) { if (x.status !== 'Cancelled') add(x.due, '<a class="ev ' + (x.status === 'Done' ? 'done' : '') + ' p' + (x.pri || '') + '"' + evCol(x) + ' data-act="open" data-c="tasks" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>'); });
  L.all('events').forEach(function (x) { add(x.date, '<a class="ev evn"' + evCol(x) + ' data-act="open" data-c="events" data-id="' + esc(x.id) + '">' + (x.time ? x.time + ' ' : '') + esc(x.name) + '</a>'); });
  // deadlines from all modules (not limited to future)
  [['projects', 'deadline'], ['goals', 'target'], ['fprojects', 'deadline'], ['pprojects', 'deadline'], ['adocs', 'expiry'], ['subs', 'renew'], ['hevents', 'date'], ['trips', 'start'], ['courses', 'target']].forEach(function (p) { L.all(p[0]).forEach(function (x) { add(x[p[1]], '<a class="ev dl" data-act="open" data-c="' + p[0] + '" data-id="' + esc(x.id) + '">◆ ' + esc(L.titleOf(p[0], x)) + '</a>'); }); });
  L.all('dates').forEach(function (x) { var d = x.yearly && x.date ? mk.slice(0, 4) + x.date.slice(4) : x.date; add(d, '<a class="ev dl" data-act="open" data-c="dates" data-id="' + esc(x.id) + '">♥ ' + esc(x.name) + '</a>'); });
  // 02/01 Leia: goals above the calendar. Kept slim so the calendar stays on the first screen; a Month goal dated in another month no longer shows here.
  var goals = L.all('goals').filter(function (g) { return g.status === 'Active' && (g.target ? g.target.slice(0, 7) === mk : g.horizon === 'Month'); });
  var h = '<section class="card mgoals' + (goals.length > 2 ? ' many' : '') + '"><div class="ch"><h3>Goals for ' + L.fmonth(mk) + '</h3>' + (goals.length ? '' : '<span class="mut sm">No goals for this month yet.</span>') + '<button class="btn ghost sm" data-act="new" data-c="goals" data-preset=\'{"horizon":"Month","target":"' + mk + '-28"}\'>+ Goal</button></div>' + (goals.length ? '<div class="mini">' + goals.map(function (g) { return L.miniRow('goals', g); }).join('') + '</div>' : '') + '</section>';
  h += '<section class="card">' + L.monthGrid(mk, function (d) { return (items[d] || []).join(''); }, 'month') + '</section>';
  h += '<p class="mt"><a class="btn ghost sm" href="#/plan/review/M-' + mk + '">Monthly review</a></p>';
  return h;
};
L._monthState = function () { return L.vs.month; };
var oldMon = L.acts.mon; L.acts.mon = function (el) { if (el.dataset.k === 'month') L.vs.month = L.vs.month || { month: L.monthKey() }; oldMon(el); };

PLAN.tasks = function () { return L.qaddHtml() + (L.collView('tasks', 'tasks', { views: ['list', 'board', 'table', 'calendar'], filters: ['cat', 'area', 'pri', 'status'], where: L.vs.tasks && L.vs.tasks.f && L.vs.tasks.f.status ? null : function (x) { return x.status !== 'Cancelled'; } })).replace('<button class="btn" data-act="new" data-c="tasks"', '<button class="btn ghost" data-act="new" data-c="tasks"'); };
// Goals 2027 (Leia 20/12): the year's goals as cards grouped by life area, shorter goals listed under them.
PLAN.goals = function () {
  var Y = String(Math.max(2027, new Date().getFullYear()));
  var yg = L.all('goals').filter(function (g) { return g.horizon === 'Year' && g.status !== 'Dropped' && (!g.target || g.target.slice(0, 4) === Y); });
  var avg = yg.length ? Math.round(L.sum(yg, function (g) { return L.prog('goals', g) || 0; }) / yg.length) : 0, done = yg.filter(function (g) { return g.status === 'Done'; }).length;
  var pre = esc(JSON.stringify({ horizon: 'Year', start: Y + '-01-01', target: Y + '-12-31', status: 'Active' }));
  var h = '<section class="card g27h"><div class="grow"><h2>' + Y + ' goals</h2><p class="mut sm">' + (yg.length ? yg.length + ' goal' + (yg.length > 1 ? 's' : '') + ' · ' + done + ' done' : 'Pick a few things that would make ' + Y + ' a good year. Three to five is plenty.') + '</p></div><button class="btn ghost" data-act="new" data-c="areas" data-preset="' + esc(JSON.stringify({ order: L.all('areas').length + 1 })) + '">+ Area</button><button class="btn" data-act="new" data-c="goals" data-preset="' + pre + '">+ ' + Y + ' goal</button></section>';
  {
    // 30/12 Leia: areas lie across, not in tall columns. One full-width row per area, goals side by side in it.
    // (21/12 she found loose rows too scattered, so it is one board split by thin lines; empty areas are a single line.)
    var areas = L.all('areas').sort(C.areas.sort), groups = areas.map(function (a, i) { return { a: a, n: a.name, col: areaTone(a, i), gs: yg.filter(function (g) { return g.area === a.id; }).sort(g27sort) }; });
    var none = yg.filter(function (g) { return !g.area || !L.get('areas', g.area); }).sort(g27sort); if (none.length) groups.push({ n: 'Other', col: 'var(--line)', gs: none });
    h += '<div class="g27b">' + groups.map(function (gr) {
      var ap = gr.gs.length ? Math.round(L.sum(gr.gs, function (g) { return L.prog('goals', g) || 0; }) / gr.gs.length) : null;
      var add = gr.a ? '<a href="#" class="g27add" data-act="new" data-c="goals" data-preset="' + esc(JSON.stringify({ horizon: 'Year', start: Y + '-01-01', target: Y + '-12-31', status: 'Active', area: gr.a.id })) + '">+ goal</a>' : '';
      // 21/12 Leia: goals as a to-do list. Tick a goal = Done; milestones are ticks under it; Enter adds one.
      return '<section class="card g27col" data-area="' + esc(gr.a ? gr.a.id : '') + '" style="--ac:' + gr.col + '"><div class="g27ch"' + (gr.a ? ' draggable="true" data-ar="' + esc(gr.a.id) + '" title="Drag to move this area"' : '') + '><i></i><h3>' + (gr.a ? '<a data-act="open" data-c="areas" data-id="' + esc(gr.a.id) + '" title="Rename, colour or delete">' + esc(gr.n) + '</a>' : esc(gr.n)) + '</h3>' + (gr.gs.length > 1 ? '<b>' + ap + '%</b>' : '') + add + '</div>' + (gr.gs.length ? '<div class="g27gs">' : '') + gr.gs.map(function (g) {
        var p = L.prog('goals', g) || 0, st = (g.steps || []), dn = g.status === 'Done';
        // 30/12 Leia: a done goal folds its checklist away; tap the line to look inside
        var sd = st.filter(function (x) { return x.done; }).length, open = !dn || !!(L.vs.g27open || {})[g.id];
        return '<div class="g27t' + (dn ? ' done' : '') + '" draggable="true" data-g="' + esc(g.id) + '"><div class="g27r"><input type="checkbox" data-act="g27done" data-id="' + esc(g.id) + '"' + (dn ? ' checked' : '') + ' aria-label="Mark goal done"><a class="g27n" data-act="open" data-c="goals" data-id="' + esc(g.id) + '">' + esc(g.name) + '</a><span class="g27p">' + p + '%</span><span class="g27x"><button type="button" data-act="g27bingo" data-id="' + esc(g.id) + '" title="Move to Bingo card" aria-label="Move to Bingo card">✦</button><button type="button" data-act="g27del" data-id="' + esc(g.id) + '" title="Delete goal" aria-label="Delete goal">×</button></span></div>' +
          (dn && st.length ? '<button type="button" class="g27fold" data-act="g27fold" data-id="' + esc(g.id) + '" aria-expanded="' + open + '"><i aria-hidden="true"></i>' + (sd < st.length ? sd + ' of ' : '') + st.length + ' milestone' + (st.length > 1 ? 's' : '') + (sd < st.length ? ' done' : '') + '</button>' : '') +
          (st.length && open ? '<ul class="g27ms">' + st.map(function (x, i) { return '<li class="' + (x.done ? 'on' : '') + '"><label><input type="checkbox" data-act="g27step" data-id="' + esc(g.id) + '" data-i="' + i + '"' + (x.done ? ' checked' : '') + '><span>' + esc(x.t) + '</span></label></li>'; }).join('') + '</ul>' : '') +
          (dn ? '' : '<form class="g27f" data-id="' + esc(g.id) + '"><input placeholder="+ milestone" aria-label="Add a milestone to ' + esc(g.name) + '"></form>') + '</div>';
      }).join('') + (gr.gs.length ? '</div>' : '') + '</section>';
    }).join('') + '</div>';
  }
  h += '<h3 class="sh mt2">Quarter & month goals</h3>' + L.collView('goals', 'goals', { filters: ['area', 'horizon', 'status'], addLabel: 'Quarter or month goal', preset: { horizon: 'Quarter' }, where: function (g) { return g.horizon !== 'Year' && ((L.vs.goals && L.vs.goals.f.status) || g.status !== 'Dropped'); } }).replace('<button class="btn" data-act="new" data-c="goals"', '<button class="btn ghost" data-act="new" data-c="goals"');
  return h;
};
// 23/12 Leia: drag goals between areas / reorder, delete or send to Bingo right on the board
function g27sort(a, b) { return (a.order || 0) - (b.order || 0) || String(a.created || '').localeCompare(String(b.created || '')); }
L.acts.g27del = function (el) { var g = L.get('goals', el.dataset.id); if (!g) return; L.confirm('Delete "' + g.name + '"' + ((g.steps || []).length ? ' and its milestones?' : '?'), function () { L.del('goals', g.id); L.flash('Goal deleted'); }); };
L.acts.g27bingo = function (el) {
  var g = L.get('goals', el.dataset.id); if (!g) return;
  var used = {}; L.all('bucket').forEach(function (b) { if (b.pos != null) used[b.pos] = 1; }); var pos = 0; while (used[pos] && pos < 25) pos++;
  L.save('bucket', { name: g.name, done: g.status === 'Done', note: g.why || g.desc || '', pos: pos < 25 ? pos : null }, true);
  L.del('goals', g.id); L.flash('Moved to your Bingo card ✦');
};
(function () {
  var drag = null, dragA = null;
  document.addEventListener('dragstart', function (e) { var h = e.target.closest && e.target.closest('.g27ch[data-ar]'); if (!h || e.target.closest('.g27t')) return; dragA = h.dataset.ar; e.stopPropagation(); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragA); } catch (x) { } h.closest('.g27col').classList.add('dragging'); }, true);
  document.addEventListener('dragover', function (e) { if (!dragA) return; var col = e.target.closest && e.target.closest('.g27col[data-area]'); if (!col || !col.dataset.area) return; e.preventDefault(); clear(); if (col.dataset.area !== dragA) { var r = col.getBoundingClientRect(); col.classList.add(e.clientY < r.top + r.height / 2 ? 'dropl' : 'dropr'); } });
  document.addEventListener('drop', function (e) {
    if (!dragA) return; var col = e.target.closest && e.target.closest('.g27col[data-area]'); var a = dragA; dragA = null; clear(); if (!col || !col.dataset.area || col.dataset.area === a) return; e.preventDefault();
    var ids = L.all('areas').sort(C.areas.sort).map(function (x) { return x.id; }).filter(function (id) { return id !== a; }), r = col.getBoundingClientRect();
    ids.splice(ids.indexOf(col.dataset.area) + (e.clientY < r.top + r.height / 2 ? 0 : 1), 0, a);
    ids.forEach(function (id, i) { var x = L.get('areas', id); if (x && x.order !== i + 1) { x.order = i + 1; L.save('areas', x, true); } }); L.render();
  });
  document.addEventListener('dragend', function () { dragA = null; clear(); Array.prototype.forEach.call(document.querySelectorAll('.g27col.dragging'), function (x) { x.classList.remove('dragging'); }); });
  // goals sit side by side (left/right half) or, on a narrow screen, under each other (top/bottom half)
  function across(row) { return getComputedStyle(row.parentNode).gridTemplateColumns.split(' ').length > 1; }
  function before(e, row) { var r = row.getBoundingClientRect(), x = across(row); row.classList.toggle('dropx', x); return x ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2; }
  function clear() { Array.prototype.forEach.call(document.querySelectorAll('.g27col.dropl,.g27col.dropr'), function (x) { x.classList.remove('dropl', 'dropr'); }); Array.prototype.forEach.call(document.querySelectorAll('.g27col.over,.g27t.dropb,.g27t.dropa'), function (x) { x.classList.remove('over', 'dropb', 'dropa', 'dropx'); }); }
  document.addEventListener('dragstart', function (e) { var t = e.target.closest && e.target.closest('.g27t[data-g]'); if (!t) return; if (e.target.closest('input,form')) { e.preventDefault(); return; } drag = t.dataset.g; t.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag); } catch (x) { } });
  document.addEventListener('dragend', function () { drag = null; clear(); Array.prototype.forEach.call(document.querySelectorAll('.g27t.dragging'), function (x) { x.classList.remove('dragging'); }); });
  document.addEventListener('dragover', function (e) {
    if (!drag || dragA) return; var col = e.target.closest && e.target.closest('.g27col'); if (!col) return; e.preventDefault(); clear(); col.classList.add('over');
    var row = e.target.closest('.g27t[data-g]'); if (row && row.dataset.g !== drag) { row.classList.add(before(e, row) ? 'dropb' : 'dropa'); }
  });
  document.addEventListener('drop', function (e) {
    if (!drag) return; var col = e.target.closest && e.target.closest('.g27col'); if (!col) return; e.preventDefault();
    var g = L.get('goals', drag); if (!g) return; var area = col.dataset.area || '';
    var ids = Array.prototype.map.call(col.querySelectorAll('.g27t[data-g]'), function (x) { return x.dataset.g; }).filter(function (id) { return id !== drag; });
    var row = e.target.closest('.g27t[data-g]'), at = ids.length;
    if (row && row.dataset.g !== drag) { at = ids.indexOf(row.dataset.g) + (before(e, row) ? 0 : 1); }
    ids.splice(at, 0, drag); clear(); drag = null;
    var moved = (g.area || '') !== area; g.area = area;
    ids.forEach(function (id, i) { var x = id === g.id ? g : L.get('goals', id); if (x && x.order !== i + 1) { x.order = i + 1; L.save('goals', x, true); } else if (x === g) L.save('goals', g, true); });
    if (moved) L.save('goals', g, true); L.render(); if (moved) L.flash('Moved to ' + (col.querySelector('h3') || {}).textContent);
  });
})();
// 30/12 Leia: a goal and its milestones agree. Goal ticked with open milestones = ask first; last milestone ticked = goal done; one unticked = goal open again.
function g27set(g, done) { g.status = done ? 'Done' : 'Active'; if (L.vs.g27open) delete L.vs.g27open[g.id]; L.save('goals', g); if (done) L.flash('Goal done 🎉'); }
L.acts.g27done = function (el, e) {
  e.stopPropagation(); var g = L.get('goals', el.dataset.id); if (!g) return;
  var left = (g.steps || []).filter(function (x) { return !x.done; }).length;
  if (!el.checked || !left) { g27set(g, el.checked); return; }
  el.checked = false; // stays open unless she says yes
  L.confirm((left === 1 ? '1 milestone is' : left + ' milestones are') + ' still open. Mark this goal as done anyway?', function () { g27set(L.get('goals', g.id) || g, true); }, 'Mark as done');
};
L.acts.g27fold = function (el) { var o = L.vs.g27open = L.vs.g27open || {}; o[el.dataset.id] = !o[el.dataset.id]; L.render(); };
L.acts.g27step = function (el, e) {
  e.stopPropagation(); var g = L.get('goals', el.dataset.id); if (!g || !g.steps || !g.steps[+el.dataset.i]) return;
  g.steps[+el.dataset.i].done = el.checked;
  var all = g.steps.every(function (x) { return x.done; });
  if (all && g.status !== 'Done') g27set(g, true); else if (!el.checked && g.status === 'Done') g27set(g, false); else L.save('goals', g);
};
document.addEventListener('submit', function (e) {
  var f = e.target; if (!f.classList || !f.classList.contains('g27f')) return; e.preventDefault();
  var inp = f.querySelector('input'), t = inp.value.trim(), id = f.dataset.id, g = L.get('goals', id); if (!t || !g) return;
  g.steps = (g.steps || []).concat([{ t: t, done: false }]); L.save('goals', g);
  setTimeout(function () { var n = document.querySelector('.g27f[data-id="' + id + '"] input'); if (n) n.focus(); }, 60);
});
function careerProjects() {
  var h = L.collView('projects', 'projects', { filters: ['area', 'goal', 'kind'] });
  // Areas are only labels for goals/projects/tasks: a quiet chip row to rename/add.
  h += '<div class="arow mt2"><span class="mut sm">Areas</span>' + L.all('areas').sort(C.areas.sort).map(function (a) { return '<button class="chip" data-act="open" data-c="areas" data-id="' + esc(a.id) + '">' + esc(a.name) + '</button>'; }).join('') + '<button class="chip ghost" data-act="new" data-c="areas">+ Add</button></div>';
  return h;
}

// Only the app palette: Cloudy Sky, Rose Mist, Butter Cream, Espresso (done colour, light tint for missed days)
var HCOL = { Sky: ['var(--habit-sky)', 'var(--habit-sky-off)'], Rose: ['var(--habit-rose)', 'var(--habit-rose-off)'], Butter: ['var(--habit-butter)', 'var(--habit-butter-off)'], Espresso: ['var(--habit-espresso)', 'var(--habit-espresso-off)'], Green: ['var(--habit-green)', 'var(--habit-green-off)'] };
HCOL.Pink = HCOL.Rose;
['Lavender', 'Peach', 'Mint', 'Sand'].forEach(function (n) { var k = n.toLowerCase(); HCOL[n] = ['var(--habit-' + k + ')', 'var(--habit-' + k + '-off)']; });
var HCOLS = ['Sky', 'Rose', 'Butter', 'Espresso'];
L.HCOLS = HCOLS;
function habitColor(x, i) { if (isHex(x.color)) { var t = L.hc(x.color); return [t.c, t.off]; } return HCOL[x.color] || HCOL[HCOLS[i % HCOLS.length]]; }
L.acts.hday = function (el) {
  var d = el.dataset.d; if (d > L.today()) return;
  var l = hlog(d); l.done = l.done || {};
  if (l.done[el.dataset.id]) delete l.done[el.dataset.id]; else { l.done[el.dataset.id] = true; POP = el.dataset.id + '|' + d; }
  L.beautyHabit(el.dataset.id, d, !!l.done[el.dataset.id]);
  L.save('habitlog', l);
};
// 23/12 Leia: same motion as Planner. Entrance only when the page/tab changes, pop on the habit just done, rings count up.
var LASTR = '', POP = '';
var TICK0 = L.acts.tick; L.acts.tick = function (el, e) { if (el.checked) POP = 'T|' + el.dataset.id; return TICK0.apply(this, arguments); };
function motion(main, fresh) {
  main.classList.remove('enter'); if (fresh) { void main.offsetWidth; main.classList.add('enter'); }
  if (POP && POP.indexOf('B|') === 0) { var bq = main.querySelector('.bsq[data-id="' + POP.slice(2) + '"]'); if (bq) bq.classList.add('pop'); POP = ''; }
  if (POP && POP.indexOf('T|') === 0) { var tk = main.querySelector('input[type=checkbox][data-id="' + POP.slice(2) + '"]'); if (tk) tk.classList.add('pop'); POP = ''; }
  if (POP) { var p = POP.split('|'), b = main.querySelector('[data-act="hday"][data-id="' + p[0] + '"][data-d="' + p[1] + '"]'); if (b) b.classList.add('pop'); POP = ''; }
  if (!fresh || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  [].forEach.call(main.querySelectorAll('.tdring b'), function (b) {
    var tn = b.firstChild, n = parseInt(tn && tn.nodeValue, 10); if (!(n > 0)) return; var t0 = null;
    var step = function (ts) { if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / 1100), e = 1 - Math.pow(1 - k, 3); tn.nodeValue = String(Math.round(n * e)); if (k < 1) requestAnimationFrame(step); };
    tn.nodeValue = '0'; requestAnimationFrame(step);
  });
}
function habitCard(x, i, weeks) {
  var col = habitColor(x, i), born = String(x.created || '').slice(0, 10), t = L.today(), mon = L.monday(), start = L.addDays(mon, -7 * (weeks - 1));
  var on = 0, tot = 0, st = 0, counting = true;
  for (var k = 0; k <= 400; k++) {
    var dd = L.addDays(t, -k), w = L.DOW[(L.parse(dd).getDay() + 6) % 7], sch = (x.days || []).indexOf(w) >= 0, dn = (hlog(dd).done || {})[x.id];
    if (born && dd < born && !dn) sch = false;
    if (k < 28 && sch) { tot++; if (dn) on++; }
    if (counting && sch) { if (dn) st++; else if (k > 0) counting = false; }
    if (!counting && k >= 28) break;
  }
  var months = '', cells = '', lastM = -1;
  for (var wk = 0; wk < weeks; wk++) {
    var wd = L.addDays(start, 7 * wk), m = -1;
    for (var j = 0; j < 7; j++) { var dj = L.parse(L.addDays(wd, j)); if (dj.getDate() === 1) { m = dj.getMonth(); break; } }
    months += '<span>' + (m >= 0 && m !== lastM ? 'JFMAMJJASOND'[m] : '') + '</span>'; if (m >= 0) lastM = m;
    for (var j2 = 0; j2 < 7; j2++) {
      var d = L.addDays(wd, j2), sched = (x.days || []).indexOf(L.DOW[j2]) >= 0, done = (hlog(d).done || {})[x.id], fut = d > t;
      if (born && d < born && !done) sched = false;
      var cls = fut ? 'fut' : done ? 'on' : sched ? 'off' : 'rest';
      cells += '<button class="hm ' + cls + (d === t ? ' now' : '') + '"' + (fut ? ' disabled' : ' data-act="hday" data-d="' + d + '" data-id="' + esc(x.id) + '"') + ' aria-label="' + L.fdate(d) + ': ' + (done ? 'done' : sched ? 'not done' : 'rest day') + '" aria-pressed="' + (done ? 'true' : 'false') + '"></button>';
    }
  }
  return '<article class="hcard' + (x.active === false ? ' paused' : '') + '" style="--hc:' + col[0] + ';--ht:' + col[1] + ';--hw:' + weeks + '">' +
    '<div class="hch"><a class="hname" data-act="open" data-c="habits" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>' + (x.active === false ? '<small class="mut">paused</small>' : '') + '<span class="grow"></span>' +
    '<span class="hstat"><b>' + st + '</b> day streak</span><span class="hstat"><b>' + (tot ? Math.round(100 * on / tot) + '%' : '–') + '</b> last 4 wks</span></div>' +
    '<div class="hmonths" aria-hidden="true">' + months + '</div><div class="hmgrid" role="group" aria-label="' + esc(x.name) + ', last ' + weeks + ' weeks">' + cells + '</div></article>';
}
function streakOf(x) {
  var t = L.today(), born = String(x.created || '').slice(0, 10), st = 0;
  for (var k = 0; k <= 400; k++) {
    var dd = L.addDays(t, -k), sch = (x.days || []).indexOf(L.DOW[(L.parse(dd).getDay() + 6) % 7]) >= 0, dn = (hlog(dd).done || {})[x.id];
    if (born && dd < born && !dn) break;
    if (dn) st++; else if (sch && k > 0) break;
  }
  return st;
}
function habitTable(hs) {
  var t = L.today(), days = []; for (var k = 29; k >= 0; k--) days.push(L.addDays(t, -k));
  var h = '<div class="htwrap"><table class="htab"><thead><tr><th class="htn"><span class="sr">Habit</span></th>' + days.map(function (d) { var dt = L.parse(d); return '<th class="' + (d === t ? 'now' : '') + (dt.getDate() === 1 ? ' m1' : '') + '"><small>' + 'MTWTFSS'[(dt.getDay() + 6) % 7] + '</small>' + dt.getDate() + '</th>'; }).join('') + '<th class="htc"><span class="sr">Days done</span></th></tr></thead><tbody>';
  hs.forEach(function (x, i) {
    var col = habitColor(x, i), born = String(x.created || '').slice(0, 10), n = 0, row = '';
    days.forEach(function (d) {
      var w = L.DOW[(L.parse(d).getDay() + 6) % 7], sched = (x.days || []).indexOf(w) >= 0, done = (hlog(d).done || {})[x.id];
      if (born && d < born && !done) sched = false; if (done) n++;
      row += '<td><button class="hd ' + (done ? 'on' : sched ? 'off' : 'rest') + (d === t ? ' now' : '') + '" data-act="hday" data-d="' + d + '" data-id="' + esc(x.id) + '" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc(x.name) + ', ' + L.fdate(d) + (done ? ': done' : '') + '"></button></td>';
    });
    h += '<tr style="--hc:' + col[0] + ';--ht:' + col[1] + '"' + (x.active === false ? ' class="paused"' : '') + '><th class="htn"><a data-act="open" data-c="habits" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>' + (x.why ? '<small>' + esc(x.why) + '</small>' : '') + '</th>' + row + '<td class="htc"><b>' + n + '</b>/30' + (streakOf(x) > 1 ? '<small>' + streakOf(x) + ' day streak</small>' : '') + '</td></tr>';
  });
  return h + '</tbody></table></div>';
}
PLAN.habits = function () {
  // One card per habit, one month at a time, days wrap in rows of 10 (Leia 20/12: no sideways scrolling).
  var hs = L.all('habits').sort(C.habits.sort), vs = L.vs.hmon = L.vs.hmon || { m: L.today().slice(0, 7) }, mk = vs.m, t = L.today();
  var y = +mk.slice(0, 4), mo = +mk.slice(5, 7), dim = new Date(y, mo, 0).getDate();
  var h = '<div class="daynav"><button class="btn ghost sm" data-act="hmon" data-n="-1" aria-label="Previous month">‹</button><b>' + MONTHS[mo - 1] + ' ' + y + '</b><button class="btn ghost sm" data-act="hmon" data-n="1" aria-label="Next month"' + (mk >= t.slice(0, 7) ? ' disabled' : '') + '>›</button><span class="grow"></span><button class="btn sm" data-act="new" data-c="habits" data-preset=\'{"order":' + (hs.length + 1) + ',"color":"' + HCOLS[hs.length % HCOLS.length] + '"}\'>+ Habit</button></div>';
  if (!hs.length) return h + '<section class="card"><p class="mut sm">No habits yet. Add things like Workout, Deep work 5h, Study, Journal.</p></section>';
  h += '<div class="hmons">' + hs.map(function (x, i) {
    var col = habitColor(x, i), born = String(x.created || '').slice(0, 10), n = 0, cells = '';
    for (var dn = 1; dn <= dim; dn++) {
      var d = mk + '-' + ('0' + dn).slice(-2), w = L.DOW[(L.parse(d).getDay() + 6) % 7], sched = (x.days || []).indexOf(w) >= 0, done = (hlog(d).done || {})[x.id], fut = d > t;
      if (born && d < born && !done) sched = false; if (done) n++;
      cells += '<button class="hq ' + (fut ? 'fut' : done ? 'on' : sched ? 'off' : 'rest') + (d === t ? ' now' : '') + '"' + (fut ? ' disabled' : ' data-act="hday" data-d="' + d + '" data-id="' + esc(x.id) + '"') + ' aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc(x.name) + ', ' + L.fdate(d) + (done ? ': done' : '') + '">' + dn + '</button>';
    }
    var st = streakOf(x);
    return '<section class="card hmon' + (x.active === false ? ' paused' : '') + '" style="--hc:' + col[0] + ';--ht:' + col[1] + '"><div class="ch"><h3><a data-act="open" data-c="habits" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a></h3><span class="mut sm"><b>' + n + '</b>/' + dim + (st > 1 ? ' · ' + st + ' day streak' : '') + '</span></div><div class="hqgrid">' + cells + '</div></section>';
  }).join('') + '</div>';
  return h;
};
L.acts.hmon = function (el) { var v = L.vs.hmon, d = new Date(+v.m.slice(0, 4), +v.m.slice(5, 7) - 1 + (+el.dataset.n), 1); v.m = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); L.render(); };
function visionTile(r) {
  var g = r.goal ? L.get('goals', r.goal) : null;
  return '<figure class="vtile" data-act="open" data-c="vision" data-id="' + esc(r.id) + '"><img data-img="' + esc(r.photo) + '" alt="' + esc(r.caption || '') + '">' + (r.caption || g ? '<figcaption>' + (r.caption ? '<b>' + esc(r.caption) + '</b>' : '') + (g ? '<small>→ ' + esc(g.name) + '</small>' : '') + '</figcaption>' : '') + '</figure>';
}
/* Free-form vision board: x/y in % of the board, w in % of board width, rot in degrees, z for stacking */
function vRand(a, b) { return Math.round((a + Math.random() * (b - a)) * 10) / 10; }
function vMaxZ() { return L.all('vision').reduce(function (m, x) { return Math.max(m, L.num(x.z)); }, 0); }
// 23/12 Leia: sticky notes on the vision board. "+ Note" drops a blank sticker; click it to type (inline), colour dots show when selected.
var VNC = ['Butter', 'Rose', 'Sky', 'Mint', 'Lavender'];
function vNote(r) {
  var hx = isHex(r.ncol), c = hx ? 'Own' : VNC.indexOf(r.ncol) >= 0 ? r.ncol : 'Butter', own = hx ? r.ncol : '#C8B6E2';
  return '<figure class="vt vnote n' + c + '" data-id="' + esc(r.id) + '" style="left:' + L.num(r.x) + '%;top:' + L.num(r.y) + '%;width:' + (L.num(r.w) || 18) + '%;transform:rotate(' + L.num(r.rot) + 'deg);z-index:' + (L.num(r.z) || 1) + (hx ? ';background:' + esc(hexTint(r.ncol, 0.45)) : '') + '">'
    + '<p class="vntx" spellcheck="false">' + esc(r.text || '') + '</p>'
    + '<span class="vrot" title="Drag to rotate" aria-hidden="true"></span><span class="vrs" title="Drag to resize" aria-hidden="true"></span>'
    + '<div class="vnpal" role="group" aria-label="Note colour">' + VNC.map(function (k) { return '<button class="n' + k + (k === r.ncol || (!r.ncol && k === 'Butter') ? ' on' : '') + '" data-act="vncol" data-id="' + esc(r.id) + '" data-c="' + k + '" title="' + k + '" aria-label="' + k + '"></button>'; }).join('')
    + '<label class="vnown' + (hx ? ' on' : '') + '" title="My own colour"' + (hx ? ' style="background:' + esc(r.ncol) + '"' : '') + '><input type="color" data-vn="' + esc(r.id) + '" value="' + esc(own) + '" aria-label="My own colour"></label>'
    + '<button class="vndel" data-act="vndel" data-id="' + esc(r.id) + '" title="Remove note" aria-label="Remove note">×</button></div></figure>';
}
L.acts.vnadd = function () {
  var r = L.save('vision', { kind: 'note', text: '', ncol: 'Butter', board: vBoard() || '', x: vRand(30, 60), y: vRand(20, 45), w: 18, rot: vRand(-5, 5), z: vMaxZ() + 1 }, true);
  L.render(); var t = document.querySelector('.vnote[data-id="' + r.id + '"]'); if (t) { t.classList.add('sel'); vNoteEdit(t); }
};
L.acts.vncol = function (el, e) { e.stopPropagation(); var r = L.get('vision', el.dataset.id); if (!r) return; r.ncol = el.dataset.c; L.save('vision', r, true); L.render(); var t = document.querySelector('.vnote[data-id="' + r.id + '"]'); if (t) t.classList.add('sel'); };
L.acts.vndel = function (el, e) { e.stopPropagation(); L.del('vision', el.dataset.id, true); L.render(); };
document.addEventListener('input', function (e) {
  var id = e.target.dataset && e.target.dataset.vn; if (!id) return;
  var t = e.target.closest('.vnote'), lb = e.target.parentNode; t.style.background = hexTint(e.target.value, 0.45); lb.style.background = e.target.value;
});
document.addEventListener('change', function (e) {
  var id = e.target.dataset && e.target.dataset.vn; if (!id) return; var r = L.get('vision', id); if (!r) return; r.ncol = e.target.value; L.save('vision', r, true);
});
function vNoteEdit(t) {
  var p = t.querySelector('.vntx'); if (!p || p.isContentEditable) return;
  p.contentEditable = 'true'; t.classList.add('editing'); p.focus();
  var rg = document.createRange(); rg.selectNodeContents(p); rg.collapse(false); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(rg);
  p.onblur = function () {
    p.contentEditable = 'false'; t.classList.remove('editing'); p.onblur = null;
    var r = L.get('vision', t.dataset.id), v = (p.innerText || '').replace(/\n+$/, '').trim(); if (r && v !== (r.text || '')) { r.text = v; L.save('vision', r, true); }
  };
}
L.vNoteEdit = vNoteEdit;
function vPiece(r) {
  if (r.kind === 'note') return vNote(r);
  var g = r.goal ? L.get('goals', r.goal) : null, cap = r.caption || (g ? g.name : '');
  return '<figure class="vt" data-id="' + esc(r.id) + '" style="left:' + L.num(r.x) + '%;top:' + L.num(r.y) + '%;width:' + (L.num(r.w) || 22) + '%;transform:rotate(' + L.num(r.rot) + 'deg);z-index:' + (L.num(r.z) || 1) + '">'
    + '<img data-img="' + esc(r.photo) + '" alt="' + esc(cap) + '" draggable="false">' + (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '')
    + '<span class="vrot" title="Drag to rotate" aria-hidden="true"></span><span class="vrs" title="Drag to resize" aria-hidden="true"></span>'
    + '<button class="vedit" data-act="open" data-c="vision" data-id="' + esc(r.id) + '" aria-label="Edit picture">✎</button><button class="vcrop" data-act="vcrop" data-id="' + esc(r.id) + '" aria-label="Crop picture">✂</button></figure>';
}
var VB_DEF = [{ id: 'career', name: 'My career' }, { id: 'life', name: 'My life' }, { id: 'partner', name: 'My future partner' }];
function vBoards() { var b = L.settings().vboards; return b && b.length ? b : VB_DEF; }
function vBoard() {
  var st = L.vs.vb = L.vs.vb || {}, bs = vBoards();
  if (st.cur == null || (st.cur && !bs.some(function (x) { return x.id === st.cur; }))) { var pics = L.all('vision'), hasB = pics.some(function (r) { return r.board && bs.some(function (x) { return x.id === r.board; }); }); st.cur = bs.length && (hasB || !pics.some(function (r) { return !r.board; })) ? bs[0].id : ''; }
  return st.cur;
}
L.acts.vbedit = function () {
  var bs = vBoards().map(function (x) { return { id: x.id, name: x.name }; });
  var m = L.modal('<h2>Boards</h2><p class="mut sm">Rename, add or remove boards. Pictures on a removed board move to Unsorted.</p><div id="vbl"></div><button class="btn ghost sm mt" id="vbadd">+ Board</button><div class="row mt"><span class="grow"></span><button class="btn ghost" id="vbc">Cancel</button><button class="btn" id="vbs">Save</button></div>');
  var box = m.el.querySelector('#vbl');
  function draw() { box.innerHTML = bs.map(function (x, i) { return '<div class="row vbrow"><input type="text" data-i="' + i + '" value="' + esc(x.name) + '" placeholder="Board name"><button class="btn ghost sm" data-rm="' + i + '" aria-label="Remove">×</button></div>'; }).join(''); }
  draw();
  box.addEventListener('input', function (e) { var i = e.target.dataset.i; if (i != null) bs[+i].name = e.target.value; });
  box.addEventListener('click', function (e) { var i = e.target.dataset.rm; if (i != null) { bs.splice(+i, 1); draw(); } });
  m.el.querySelector('#vbadd').onclick = function () { bs.push({ id: L.uid(), name: '' }); draw(); var ins = box.querySelectorAll('input'); ins[ins.length - 1].focus(); };
  m.el.querySelector('#vbc').onclick = m.close;
  m.el.querySelector('#vbs').onclick = function () {
    bs = bs.filter(function (x) { return String(x.name).trim(); }).map(function (x) { return { id: x.id, name: String(x.name).trim() }; });
    var ids = bs.map(function (x) { return x.id; });
    L.all('vision').forEach(function (r) { if (r.board && ids.indexOf(r.board) < 0) { r.board = ''; L.save('vision', r, true); } });
    L.saveSettings({ vboards: bs }); m.close(); L.render(); L.flash('Saved');
  };
};
function vAdd(photo, x, y) {
  var w = 24, z = vMaxZ() + 1;
  L.save('vision', { photo: photo, caption: '', board: vBoard() || '', x: x != null ? L.clamp(x - w / 2, 0, 100 - w) : vRand(4, 70), y: y != null ? L.clamp(y - 12, 0, 80) : vRand(4, 55), w: w, rot: vRand(-7, 7), z: z }, true);
}
PLAN.vision = function () {
  var cur = vBoard(), all = L.all('vision').filter(function (x) { return x.photo || x.kind === 'note'; });
  var rs = all.filter(function (x) { return (x.board || '') === cur; }).sort(C.vision.sort);
  rs.forEach(function (r, i) { if (r.x == null) { r.x = 3 + (i % 4) * 24; r.y = 4 + Math.floor(i / 4) * 34; r.w = 21; r.rot = vRand(-6, 6); r.z = i + 1; L.save('vision', r, true); } });
  var cnt = function (id) { return all.filter(function (x) { return (x.board || '') === id; }).length; };
  var tabs = vBoards().map(function (a) { var n = cnt(a.id); return '<button class="chipbtn' + (cur === a.id ? ' on' : '') + '" data-act="vbset" data-id="' + esc(a.id) + '">' + esc(a.name) + '</button>'; }).join(''); // 23/12 Leia: no counts on board tabs
  var un = cnt(''); if (un || !vBoards().length) tabs += '<button class="chipbtn' + (cur === '' ? ' on' : '') + '" data-act="vbset" data-id="">Unsorted</button>';
  var preset = esc(JSON.stringify({ board: cur }));
  var bl = L.vs.vb && L.vs.vb.bl, bAll = L.all('bucket'), bDone = bAll.filter(function (x) { return x.done; }).length;
  if (bl) tabs = tabs.replace(/ on"/g, '"');
  tabs += '<button class="chipbtn blchip' + (bl ? ' on' : '') + '" data-act="blset">✦ Bingo card</button>';
  if (bl) return '<div class="vtabs">' + tabs + '<button class="btn ghost sm" data-act="vbedit">Edit boards</button></div>' + bucketHtml();
  var h = '<div class="vtabs">' + tabs + '<button class="btn ghost sm" data-act="vbedit">Edit boards</button><span class="grow"></span><button class="btn ghost sm" data-act="vnadd">+ Note</button><button class="btn sm" data-act="vmulti">+ Pictures</button></div>';
  h += '<p class="mut sm vhint">Drag to move, corner to resize, top dot to rotate. Drag on empty space to select several, Ctrl+A selects all, Delete removes. Paste (Ctrl+V) or drop images onto the board.</p>';
  h += '<div class="vselbar" id="vselbar" hidden><b id="vseln"></b><span class="grow"></span><label class="sm mut">Move to <select id="vselmove"><option value="">…</option>' + vBoards().map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>'; }).join('') + '<option value="__none">Unsorted</option></select></label><button class="btn ghost sm" data-act="vselclear">Clear</button><button class="btn sm danger" data-act="vseldel">Delete</button></div>';
  return h + '<div class="vcanvas" id="vcanvas">' + rs.map(vPiece).join('') + (rs.length ? '' : '<p class="vempty">Paste or drop pictures, or add a note, for this part of your life.</p>') + '</div>';
};
L.acts.vmulti = function () {
  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
  inp.onchange = function () {
    var fs = Array.prototype.slice.call(inp.files || []); if (!fs.length) return; L.flash('Adding ' + fs.length + '…');
    var chain = Promise.resolve(), n = 0;
    fs.forEach(function (f) { chain = chain.then(function () { return L.shrink(f, 1000, 0.72).then(function (d) { vAdd(L.saveImg(d)); n++; }).catch(function () {}); }); });
    chain.then(function () { L.render(); L.flash('Added ' + n + ' picture' + (n === 1 ? '' : 's') + '. Drag them where you like'); });
  };
  inp.click();
};
L.acts.blset = function () { (L.vs.vb = L.vs.vb || {}).bl = true; L.render(); };
function bucketHtml() {
  // 5x5 bingo card. Items keep a square (pos 0-24); ones without one fill the first free squares.
  var all = L.all('bucket').sort(function (a, b) { return String(a.created || '').localeCompare(String(b.created || '')); }), grid = [], extra = [];
  all.forEach(function (x) { var p = x.pos; if (p != null && p >= 0 && p < 25 && !grid[p]) grid[p] = x; });
  all.forEach(function (x) { if (grid.indexOf(x) >= 0) return; for (var k = 0; k < 25; k++) if (!grid[k]) { grid[k] = x; x.pos = k; L.save('bucket', x, true); return; } extra.push(x); });
  var on = function (k) { return grid[k] && grid[k].done; }, lines = [];
  for (var r = 0; r < 5; r++) { lines.push([0, 1, 2, 3, 4].map(function (c) { return r * 5 + c; })); lines.push([0, 1, 2, 3, 4].map(function (c) { return c * 5 + r; })); }
  lines.push([0, 6, 12, 18, 24]); lines.push([4, 8, 12, 16, 20]);
  var full = lines.filter(function (l) { return l.every(on); }), inLine = {}; full.forEach(function (l) { l.forEach(function (k) { inLine[k] = 1; }); });
  var done = all.filter(function (x) { return x.done; }).length;
  var cells = '';
  for (var k = 0; k < 25; k++) {
    var x = grid[k];
    if (!x) { cells += '<button class="bsq empty" data-act="new" data-c="bucket" data-preset="' + esc(JSON.stringify({ pos: k })) + '" aria-label="Add a square"><span>+</span></button>'; continue; }
    cells += '<div class="bsq' + (x.photo ? ' ph' : '') + (x.done ? ' on' : '') + (inLine[k] ? ' line' : '') + '" data-act="open" data-c="bucket" data-id="' + esc(x.id) + '">' + (x.photo ? '<img data-img="' + esc(x.photo) + '" alt="">' : '') +
      '<b>' + esc(x.name) + '</b>' + (x.done ? '<i class="bstamp" aria-hidden="true">✓</i>' : '') +
      '<button class="bck" data-act="bltick" data-id="' + esc(x.id) + '" aria-pressed="' + !!x.done + '" aria-label="' + (x.done ? 'Mark not done' : 'Mark done') + '">' + (x.done ? '✓' : '') + '</button></div>';
  }
  var h = '<section class="card bingo"><div class="ch"><h3>2027 Bingo</h3><span class="mut sm">' + done + ' of 25 done' + (full.length ? ' · <b class="bgo">' + full.length + ' bingo' + (full.length > 1 ? 's' : '') + '!</b>' : '') + '</span></div>' +
    '<p class="mut sm">Tap a square to name it and add a photo. Tick the corner when you’ve done it. A full row, column or diagonal is a bingo.</p>' +
    '<div class="bgrid">' + cells + '</div>' +
    (extra.length ? '<div class="bextra"><h4>Not on the card</h4>' + extra.map(function (x) { return '<a data-act="open" data-c="bucket" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>'; }).join('') + '</div>' : '') + '</section>';
  return h;
}
L.acts.bltick = function (el, e) { if (e) e.stopPropagation(); var r = L.get('bucket', el.dataset.id); if (!r) return; r.done = !r.done; r.doneOn = r.done ? (r.doneOn || L.today()) : ''; if (r.done) POP = 'B|' + r.id; L.save('bucket', r); if (r.done) L.flash('Done! ✓'); };
L.acts.vbset = function (el) { var st = (L.vs.vb = L.vs.vb || {}); st.cur = el.dataset.id; st.bl = false; L.render(); };
function vSel() { var cv = document.getElementById('vcanvas'); return cv ? Array.prototype.slice.call(cv.querySelectorAll('.vt.sel')) : []; }
L.vSelUpdate = function () { vSelUpdate(); };
function vSelUpdate() {
  var s = vSel(), bar = document.getElementById('vselbar'), cv = document.getElementById('vcanvas'); if (!bar || !cv) return;
  cv.classList.toggle('multi', s.length > 1); bar.hidden = s.length < 2;
  var n = document.getElementById('vseln'); if (n) n.textContent = s.length + ' selected';
}
L.vSelUpdate = vSelUpdate;
L.acts.vselclear = function () { vSel().forEach(function (t) { t.classList.remove('sel'); }); vSelUpdate(); };
function vDeleteSel() {
  var ids = vSel().map(function (t) { return t.dataset.id; }); if (!ids.length) return;
  var m = L.modal('<h2>Delete ' + ids.length + ' picture' + (ids.length === 1 ? '' : 's') + '?</h2><p class="mut">' + (ids.length === 1 ? 'It' : 'They') + ' will be removed from your board. This can\'t be undone.</p><div class="row mt"><span class="grow"></span><button class="btn ghost" id="vdc">Cancel</button><button class="btn danger" id="vdy">Delete</button></div>');
  m.el.querySelector('#vdc').onclick = m.close;
  m.el.querySelector('#vdy').onclick = function () { ids.forEach(function (id) { L.del('vision', id, true); }); m.close(); L.render(); L.flash('Deleted ' + ids.length); };
}
L.acts.vseldel = vDeleteSel;
document.addEventListener('change', function (e) {
  if (e.target.id !== 'vselmove' || !e.target.value) return;
  var to = e.target.value === '__none' ? '' : e.target.value, s = vSel();
  s.forEach(function (t) { var r = L.get('vision', t.dataset.id); if (r) { r.board = to; L.save('vision', r, true); } });
  L.render(); L.flash('Moved ' + s.length);
});
/* crop: draws the chosen area to a new image; keeps the first original in r.orig so Reset works */
L.acts.vcrop = function (el) {
  var r = L.get('vision', el.dataset.id); if (!r) return;
  var src = r.orig || r.photo;
  var m = L.modal('<h2>Crop picture</h2><div class="crops"><span class="mut sm">Shape</span>' + [['free', 'Free'], ['1', '1:1'], ['0.8', '4:5'], ['0.75', '3:4'], ['1.333', '4:3'], ['1.778', '16:9']].map(function (a, i) { return '<button class="chipbtn' + (i ? '' : ' on') + '" data-ar="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div><div class="cstage"><img id="cimg" data-img="' + esc(src) + '" alt="" draggable="false"><div class="cbox" id="cbox"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div><div class="row mt">' + (r.orig ? '<button class="btn ghost" id="creset">Reset to original</button>' : '') + '<span class="grow"></span><button class="btn ghost" id="ccancel">Cancel</button><button class="btn" id="capply">Crop</button></div>', { wide: true });
  var root = m.el, img = root.querySelector('#cimg'), box = root.querySelector('#cbox'), ar = null;
  var c = r.crop ? JSON.parse(JSON.stringify(r.crop)) : { x: .05, y: .05, w: .9, h: .9 };
  function draw() { box.style.left = 100 * c.x + '%'; box.style.top = 100 * c.y + '%'; box.style.width = 100 * c.w + '%'; box.style.height = 100 * c.h + '%'; }
  function fitAr() { if (!ar || !img.naturalWidth) return; var k = ar * img.naturalHeight / img.naturalWidth; /* w/h in fractions */ var w = c.w, h = w / k; if (h > 1) { h = 1; w = h * k; } if (c.y + h > 1) c.y = 1 - h; if (c.x + w > 1) c.x = 1 - w; c.w = w; c.h = h; draw(); }
  draw();
  root.querySelectorAll('[data-ar]').forEach(function (b) { b.onclick = function () { root.querySelectorAll('[data-ar]').forEach(function (x) { x.classList.toggle('on', x === b); }); ar = b.dataset.ar === 'free' ? null : +b.dataset.ar; fitAr(); }; });
  var dr = null;
  box.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); var b = img.getBoundingClientRect(); dr = { h: e.target.dataset.h || 'move', sx: e.clientX, sy: e.clientY, c: JSON.parse(JSON.stringify(c)), bw: b.width, bh: b.height }; try { box.setPointerCapture(e.pointerId); } catch (er) {} });
  box.addEventListener('pointermove', function (e) {
    if (!dr) return; var dx = (e.clientX - dr.sx) / dr.bw, dy = (e.clientY - dr.sy) / dr.bh, o = dr.c, n = { x: o.x, y: o.y, w: o.w, h: o.h }, min = .05;
    if (dr.h === 'move') { n.x = L.clamp(o.x + dx, 0, 1 - o.w); n.y = L.clamp(o.y + dy, 0, 1 - o.h); }
    else {
      var left = dr.h.indexOf('w') >= 0, top = dr.h.indexOf('n') >= 0;
      var x2 = o.x + o.w, y2 = o.y + o.h;
      if (left) n.x = L.clamp(o.x + dx, 0, x2 - min); else x2 = L.clamp(x2 + dx, o.x + min, 1);
      if (top) n.y = L.clamp(o.y + dy, 0, y2 - min); else y2 = L.clamp(y2 + dy, o.y + min, 1);
      n.w = x2 - n.x; n.h = y2 - n.y;
      if (ar) { var k = ar * img.naturalHeight / img.naturalWidth; n.h = n.w / k; if (top) n.y = y2 - n.h; if (n.y < 0 || n.y + n.h > 1) { n.h = top ? y2 : 1 - n.y; n.y = top ? 0 : n.y; n.w = n.h * k; if (left) n.x = x2 - n.w; } }
    }
    c = n; draw();
  });
  box.addEventListener('pointerup', function () { dr = null; }); box.addEventListener('pointercancel', function () { dr = null; });
  root.querySelector('#ccancel').onclick = m.close;
  var rs = root.querySelector('#creset'); if (rs) rs.onclick = function () { r.photo = r.orig; delete r.orig; delete r.crop; L.save('vision', r); m.close(); L.flash('Back to the original'); };
  root.querySelector('#capply').onclick = function () {
    if (!img.naturalWidth) { L.flash('Picture is still loading'); return; }
    var cv = document.createElement('canvas'), sw = Math.round(c.w * img.naturalWidth), sh = Math.round(c.h * img.naturalHeight), sc = Math.min(1, 1000 / Math.max(sw, sh));
    cv.width = Math.max(1, Math.round(sw * sc)); cv.height = Math.max(1, Math.round(sh * sc));
    try {
      cv.getContext('2d').drawImage(img, Math.round(c.x * img.naturalWidth), Math.round(c.y * img.naturalHeight), sw, sh, 0, 0, cv.width, cv.height);
      var d = cv.toDataURL('image/jpeg', .82);
    } catch (er) { L.flash('This picture is a web link, so it can\'t be cropped. Save it and paste it instead.'); return; }
    if (!r.orig) r.orig = r.photo; r.crop = c; r.photo = L.saveImg(d); L.save('vision', r); m.close(); L.flash('Cropped');
  };
};
L.acts.vshuffle = function () {
  var cb = vBoard(); L.all('vision').filter(function (r) { return (r.board || '') === cb; }).forEach(function (r) { r.rot = vRand(-9, 9); r.x = L.clamp(L.num(r.x) + vRand(-3, 3), 0, 100 - (L.num(r.w) || 22)); r.y = L.clamp(L.num(r.y) + vRand(-3, 3), 0, 85); L.save('vision', r, true); });
  L.render();
};
(function () {
  var drag = null, marq = null;
  function canvas() { return document.getElementById('vcanvas'); }
  function onBoard() { return (location.hash || '').indexOf('#/vision') === 0 && canvas(); }
  document.addEventListener('pointerdown', function (e) {
    var cv = canvas(); if (!cv) return;
    var t = e.target.closest && e.target.closest('.vt');
    if (!t) {
      if (!cv.contains(e.target)) { if (!e.target.closest('.vselbar,.mwrap')) { vSel().forEach(function (x) { x.classList.remove('sel'); }); vSelUpdate(); } return; }
      /* empty board: start a selection box (mouse/pen only, touch keeps scrolling) */
      if (e.pointerType === 'touch') { vSel().forEach(function (x) { x.classList.remove('sel'); }); vSelUpdate(); return; }
      if (!(e.shiftKey || e.ctrlKey || e.metaKey)) vSel().forEach(function (x) { x.classList.remove('sel'); });
      var b0 = cv.getBoundingClientRect(), box = document.createElement('div'); box.className = 'vmarq'; cv.appendChild(box);
      marq = { b: b0, sx: e.clientX, sy: e.clientY, box: box, keep: vSel() };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault(); vSelUpdate(); return;
    }
    if (e.target.closest('.vedit,.vcrop,.vnpal')) return;
    if (e.target.isContentEditable) return;
    var r = L.get('vision', t.dataset.id); if (!r) return;
    e.preventDefault();
    if (e.shiftKey || e.ctrlKey || e.metaKey) { t.classList.toggle('sel'); vSelUpdate(); return; }
    if (!t.classList.contains('sel')) { vSel().forEach(function (x) { x.classList.remove('sel'); }); t.classList.add('sel'); }
    vSelUpdate();
    var group = vSel().filter(function (x) { return x !== t; }).map(function (x) { var rr = L.get('vision', x.dataset.id); return { t: x, r: rr, x: L.num(rr.x), y: L.num(rr.y), w: L.num(rr.w) || 22 }; });
    var z = vMaxZ() + 1, zc = false; if (L.num(r.z) < z - 1) { r.z = z; t.style.zIndex = z; zc = true; }
    var b = cv.getBoundingClientRect(), tb = t.getBoundingClientRect();
    drag = { t: t, r: r, group: group, mode: e.target.classList.contains('vrs') ? 'size' : e.target.classList.contains('vrot') ? 'rot' : 'move', sx: e.clientX, sy: e.clientY, x: L.num(r.x), y: L.num(r.y), w: L.num(r.w) || 22, rot: L.num(r.rot), zc: zc, b: b, cx: tb.left + tb.width / 2, cy: tb.top + tb.height / 2, moved: false };
    try { t.setPointerCapture(e.pointerId); } catch (er) {}
  });
  document.addEventListener('pointermove', function (e) {
    if (marq) {
      var m = marq, x1 = Math.min(m.sx, e.clientX), y1 = Math.min(m.sy, e.clientY), x2 = Math.max(m.sx, e.clientX), y2 = Math.max(m.sy, e.clientY);
      m.box.style.left = (x1 - m.b.left) + 'px'; m.box.style.top = (y1 - m.b.top) + 'px'; m.box.style.width = (x2 - x1) + 'px'; m.box.style.height = (y2 - y1) + 'px';
      canvas().querySelectorAll('.vt').forEach(function (t) { var r = t.getBoundingClientRect(), hit = r.left < x2 && r.right > x1 && r.top < y2 && r.bottom > y1; t.classList.toggle('sel', hit || m.keep.indexOf(t) >= 0); });
      vSelUpdate(); return;
    }
    if (!drag) return; var d = drag, dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true; if (!d.moved) return;
    if (d.mode === 'move') {
      var ddx = 100 * dx / d.b.width, ddy = 100 * dy / d.b.height;
      d.r.x = L.clamp(d.x + ddx, 0, 100 - d.w); d.r.y = L.clamp(d.y + ddy, 0, 92); d.t.style.left = d.r.x + '%'; d.t.style.top = d.r.y + '%';
      d.group.forEach(function (g) { g.r.x = L.clamp(g.x + ddx, 0, 100 - g.w); g.r.y = L.clamp(g.y + ddy, 0, 92); g.t.style.left = g.r.x + '%'; g.t.style.top = g.r.y + '%'; });
    }
    else if (d.mode === 'size') { d.r.w = L.clamp(d.w + 100 * dx / d.b.width, 8, Math.min(70, 100 - d.x)); d.t.style.width = d.r.w + '%'; }
    else { var a = Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180 / Math.PI + 90; d.r.rot = Math.round(a); d.t.style.transform = 'rotate(' + d.r.rot + 'deg)'; }
  });
  function end() {
    if (marq) { marq.box.remove(); marq = null; vSelUpdate(); return; }
    if (!drag) return; var d = drag; drag = null;
    if (!d.moved && d.mode === 'move' && d.r.kind === 'note' && !d.group.length) setTimeout(function () { L.vNoteEdit(d.t); }, 0);
    if (d.moved || d.zc) L.save('vision', d.r, true);
    if (d.moved) d.group.forEach(function (g) { L.save('vision', g.r, true); });
  }
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('keydown', function (e) {
    if (!onBoard() || document.querySelector('.mwrap')) return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); canvas().querySelectorAll('.vt').forEach(function (t) { t.classList.add('sel'); }); vSelUpdate(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && vSel().length) { e.preventDefault(); vDeleteSel(); }
    else if (e.key === 'Escape' && vSel().length) { vSel().forEach(function (t) { t.classList.remove('sel'); }); vSelUpdate(); }
  });
  function readFiles(files, x, y) {
    var fs = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type); }); if (!fs.length) return false;
    var chain = Promise.resolve();
    fs.forEach(function (f, i) { chain = chain.then(function () { return L.shrink(f, 1000, 0.72).then(function (dt) { vAdd(L.saveImg(dt), x != null ? x + i * 4 : null, y != null ? y + i * 4 : null); }).catch(function () {}); }); });
    chain.then(function () { L.render(); L.flash('Added to your board'); });
    return true;
  }
  document.addEventListener('paste', function (e) {
    if ((location.hash || '').indexOf('#/vision') !== 0) return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
    var cd = e.clipboardData; if (!cd) return;
    if (tg && tg.isContentEditable) { e.preventDefault(); document.execCommand('insertText', false, cd.getData('text/plain') || ''); return; }
    var files = []; Array.prototype.forEach.call(cd.items || [], function (it) { if (it.kind === 'file') { var f = it.getAsFile(); if (f) files.push(f); } });
    if (readFiles(files)) { e.preventDefault(); return; }
    var txt = (cd.getData('text') || '').trim();
    if (/^https?:\/\/\S+$/i.test(txt)) { e.preventDefault(); vAdd(txt); L.render(); L.flash('Added to your board'); }
  });
  document.addEventListener('dragover', function (e) { var cv = canvas(); if (cv && cv.contains(e.target)) { e.preventDefault(); cv.classList.add('over'); } });
  document.addEventListener('dragleave', function (e) { var cv = canvas(); if (cv && e.target === cv) cv.classList.remove('over'); });
  document.addEventListener('drop', function (e) {
    var cv = canvas(); if (!cv || !cv.contains(e.target)) return; e.preventDefault(); cv.classList.remove('over');
    var b = cv.getBoundingClientRect(), x = 100 * (e.clientX - b.left) / b.width, y = 100 * (e.clientY - b.top) / b.height;
    if (readFiles(e.dataTransfer && e.dataTransfer.files, x, y)) return;
    var u = e.dataTransfer && (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text'));
    if (u && /^https?:\/\//i.test(u.trim())) { vAdd(u.trim().split('\n')[0], x, y); L.render(); }
  });
})();
WID.vision = function () {
  var rs = L.all('vision').filter(function (x) { return x.photo; }).sort(C.vision.sort).slice(0, 6);
  if (!rs.length) return '';
  return '<section class="card"><div class="ch"><h3>Vision board</h3><a class="more" href="#/vision">Open →</a></div><div class="vstrip">' + rs.map(visionTile).join('') + '</div></section>';
};
PLAN.inbox = function () {
  var k = L.all('kb').filter(function (x) { return x.cat === 'Inbox'; });
  var h = '<p class="lead">Everything from Quick capture lands here. Once a week: turn notes into tasks, file ideas into a category, delete the rest.</p>';
  h += L.collView('notes', 'notes', { addLabel: 'Note' });
  h += '<h3 class="sh mt2">Ideas to file <small class="mut">(' + k.length + ')</small></h3>' + (k.length ? '<div class="list">' + k.map(function (r) { return L.cardHtml('kb', r); }).join('') + '</div>' : '<p class="mut sm">All filed.</p>');
  return h;
};
C.notes.open = function (r) {
  var m = L.form('notes', r);
  var row = document.createElement('div'); row.className = 'row mt'; row.innerHTML = '<button class="btn ghost sm" data-x="task">→ Make it a task</button><button class="btn ghost sm" data-x="kb">→ Move to Knowledge</button>';
  m.el.insertBefore(row, m.el.querySelector('.row.end'));
  row.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; m.close();
    if (b.dataset.x === 'task') { L.save('tasks', { name: String(r.text).split('\n')[0].slice(0, 120), desc: r.text, area: r.area || '', status: 'To Do', pri: 'Medium', repeat: 'None' }, true); }
    else L.save('kb', { title: String(r.text).split('\n')[0].slice(0, 120), notes: r.text, cat: 'Inbox', added: L.today() }, true);
    L.del('notes', r.id); L.flash('Moved');
  });
};

/* ===== Review (the "manager") ===== */
PLAN.review = function (arg) {
  if (!arg) {
    var mon = L.monday(), d = new Date().getDay(), wk = d === 0 ? mon : L.addDays(mon, -7);
    var mk = L.monthKey(); var prev = new Date(); prev.setDate(1); prev.setMonth(prev.getMonth() - 1); var pmk = L.monthKey(L.ymd(prev));
    var past = L.all('reviews').sort(function (a, b) { return String(b.id).localeCompare(a.id); });
    var h = '<p class="lead">This is the part that makes the system work. Every Sunday, 15 minutes. First days of the month, 30 minutes.</p><div class="cols2"><a class="card big-link" href="#/plan/review/W-' + wk + '"><b>Weekly review</b><span>' + L.dm(wk) + ' – ' + L.dm(L.addDays(wk, 6)) + '</span>' + (L.get('reviews', 'W-' + wk) ? L.chip('Done', 'ok') : L.chip('To do', 'warm')) + '</a><a class="card big-link" href="#/plan/review/M-' + pmk + '"><b>Monthly review</b><span>' + L.fmonth(pmk) + '</span>' + (L.get('reviews', 'M-' + pmk) ? L.chip('Done', 'ok') : L.chip('To do', 'warm')) + '</a></div>';
    h += '<h3 class="sh mt2">Past reviews</h3>' + (past.length ? '<div class="list">' + past.map(function (r) { var w = r.id[0] === 'W'; return '<a class="card rec" href="#/plan/review/' + r.id + '"><div class="rb"><b>' + (w ? 'Week of ' + L.fdate(r.id.slice(2)) : L.fmonth(r.id.slice(2))) + '</b><div class="sub">' + esc(String(r.wins || r.win || '').slice(0, 100)) + '</div></div></a>'; }).join('') + '</div>' : '<p class="mut sm">No reviews yet.</p>');
    return h;
  }
  return arg[0] === 'W' ? weeklyReview(arg.slice(2)) : monthlyReview(arg.slice(2));
};
function weeklyReview(mon) {
  var id = 'W-' + mon, sun = L.addDays(mon, 6), r = L.get('reviews', id) || { id: id };
  var inW = function (d) { return d && d >= mon && d <= sun; };
  var done = L.all('tasks').filter(function (x) { return x.status === 'Done' && inW(x.doneAt); }), missed = L.all('tasks').filter(function (x) { return x.status !== 'Done' && x.status !== 'Cancelled' && inW(x.due) && x.due < L.today(); });
  var top = weekTop(mon).items || [], hp = habitPct(mon, sun < L.today() ? sun : L.today());
  var spent = L.sum(L.all('expense').filter(function (x) { return inW(x.date); }), function (x) { return L.toVnd(x.amount, x.cur); });
  var jn = L.all('journal').filter(function (x) { return inW(x.date); }).length;
  var h = '<p><a href="#/plan/review">← All reviews</a></p><section class="card review"><h2>Weekly review · ' + L.dm(mon) + ' – ' + L.dm(sun) + '</h2>';
  h += '<div class="stats"><div><small>Tasks done</small><b>' + done.length + '</b></div><div><small>Slipped</small><b class="' + (missed.length ? 'neg' : '') + '">' + missed.length + '</b></div><div><small>Week goals</small><b>' + top.filter(function (x) { return x.done; }).length + '/' + top.filter(function (x) { return x.t; }).length + '</b></div><div><small>Habits</small><b>' + (hp == null ? '—' : hp + '%') + '</b></div><div><small>Spent</small><b>' + L.money(spent) + '</b></div><div><small>Journal</small><b>' + jn + '/7</b></div></div>';
  if (missed.length) h += '<details class="mt"><summary>' + missed.length + ' tasks slipped — decide: move, drop, or do</summary><div class="mini">' + missed.map(taskRow).join('') + '</div></details>';
  var q = function (k, label, ph, rows) { return '<label class="fld wide"><span>' + label + '</span><textarea data-rv="' + k + '" rows="' + (rows || 3) + '" placeholder="' + esc(ph || '') + '">' + esc(r[k] || '') + '</textarea></label>'; };
  h += '<div class="frm mt">' + q('wins', '1. What went well? What am I proud of?', '') + q('miss', '2. What did not go to plan, and why?', 'Be honest, not harsh') + q('learn', '3. What did I learn?', '', 2);
  var areas = L.all('areas').filter(function (a) { return a.check; }).sort(C.areas.sort);
  var ac = r.areas || {};
  h += '<div class="fld wide"><span>4. Area check-ins</span>' + (areas.length ? areas.map(function (a) { var v = ac[a.id] || {}; return '<div class="acheck"><b>' + esc(a.name) + '</b><span>' + esc(a.check) + '</span><div class="seg sm" data-ac="' + esc(a.id) + '">' + ['Yes', 'A bit', 'No'].map(function (o) { return '<button type="button" class="' + (v.a === o ? 'on' : '') + '">' + o + '</button>'; }).join('') + '</div></div>'; }).join('') : '<p class="mut sm">Add a weekly check-in question to your areas (e.g. Family: "Did I call Mom?") (Career → Projects → Areas).</p>') + '</div>';
  h += q('drop', '5. What will I stop or drop next week?', '', 2);
  var nmon = L.addDays(mon, 7);
  h += '<div class="fld wide"><span>6. Next week\'s goals (' + L.dm(nmon) + ')</span>' + top3Html(nmon, false, true) + '</div>';
  h += '<label class="fld"><span>How was the week overall?</span><div class="rate" id="rvRate" data-v="' + (r.rate || 0) + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-n="' + n + '" class="' + (n <= (r.rate || 0) ? 'on' : '') + '">★</button>'; }).join('') + '</div></label>';
  h += '</div><div class="row end mt"><button class="btn" data-act="saverv" data-id="' + id + '">Save review</button></div></section>';
  L.after = function () { bindReview(); };
  return h;
}
function bindReview() {
  var m = $('main'); L.bindInputs(m);
  m.querySelectorAll('[data-ac]').forEach(function (s) { s.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b && !b.classList.contains('on')); }); }); });
}
L.acts.saverv = function (el) {
  var id = el.dataset.id, r = L.get('reviews', id) || { id: id }, m = $('main');
  m.querySelectorAll('[data-rv]').forEach(function (t) { r[t.dataset.rv] = t.value.trim(); });
  var rt = $('rvRate'); if (rt) r.rate = +rt.dataset.v || 0;
  var ac = {}; m.querySelectorAll('[data-ac]').forEach(function (s) { var on = s.querySelector('.on'); if (on) ac[s.dataset.ac] = { a: on.textContent }; }); r.areas = ac;
  m.querySelectorAll('[data-mg]').forEach(function (s) { r.ar = r.ar || {}; r.ar[s.dataset.mg] = +s.dataset.v || 0; });
  L.save('reviews', r); L.flash('Review saved. Nice work.');
};
function monthlyReview(mk) {
  var id = 'M-' + mk, r = L.get('reviews', id) || { id: id }, mt = monthTotals(mk);
  var inM = function (d) { return d && String(d).slice(0, 7) === mk; };
  var done = L.all('tasks').filter(function (x) { return x.status === 'Done' && inM(x.doneAt); }).length;
  var js = L.all('journal').filter(function (x) { return inM(x.date); }), mood = js.filter(function (x) { return x.mood; });
  var books = L.all('books').filter(function (x) { return x.status === 'Read' && inM(x.end); });
  var first = mk + '-01', last = L.ymd(new Date(+mk.slice(0, 4), +mk.slice(5), 0));
  var hp = habitPct(first, last < L.today() ? last : L.today());
  var h = '<p><a href="#/plan/review">← All reviews</a></p><section class="card review"><h2>Monthly review · ' + L.fmonth(mk) + '</h2>';
  h += '<div class="stats"><div><small>Income</small><b class="pos">' + L.money(mt.inc) + '</b></div><div><small>Expenses</small><b class="neg">' + L.money(mt.exp) + '</b></div><div><small>Net</small><b>' + L.money(mt.net) + '</b></div><div><small>Tasks done</small><b>' + done + '</b></div><div><small>Habits</small><b>' + (hp == null ? '—' : hp + '%') + '</b></div><div><small>Journal days</small><b>' + js.length + '</b></div>' + (mood.length ? '<div><small>Avg mood</small><b>' + (L.sum(mood, function (x) { return x.mood; }) / mood.length).toFixed(1) + '/5</b></div>' : '') + (books.length ? '<div><small>Books finished</small><b>' + books.length + '</b></div>' : '') + '</div>';
  var goals = L.all('goals').filter(function (g) { return g.status === 'Active' || (g.status === 'Done' && inM((g.updated || '').slice(0, 10))); });
  h += '<h4 class="gh">Goal progress</h4>' + (goals.length ? '<div class="mini">' + goals.map(function (g) { return L.miniRow('goals', g); }).join('') + '</div>' : '<p class="mut sm">No active goals.</p>');
  var q = function (k, label, rows) { return '<label class="fld wide"><span>' + label + '</span><textarea data-rv="' + k + '" rows="' + (rows || 3) + '">' + esc(r[k] || '') + '</textarea></label>'; };
  h += '<div class="frm mt">' + q('win', '1. Biggest win this month') + q('miss', '2. What held me back?') + q('money', '3. Money: am I happy with where it went?', 2) + q('change', '4. One thing to change next month', 2);
  var areas = L.all('areas').sort(C.areas.sort), ar = r.ar || {};
  h += '<div class="fld wide"><span>5. Rate each area (1–5)</span><div class="arates">' + areas.map(function (a) { var v = ar[a.id] || 0; return '<div class="arate"><span>' + esc(a.name) + (a.focus ? ' ✦' : '') + '</span><div class="rate" data-mg="' + esc(a.id) + '" data-v="' + v + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-n="' + n + '" class="' + (n <= v ? 'on' : '') + '">●</button>'; }).join('') + '</div></div>'; }).join('') + '</div></div>';
  h += q('next', '6. Goals for next month (then add them below)', 2) + '</div>';
  var nm = new Date(+mk.slice(0, 4), +mk.slice(5), 1), nmk = L.monthKey(L.ymd(nm));
  h += '<div class="row end mt"><button class="btn ghost" data-act="new" data-c="goals" data-preset=\'{"horizon":"Month","start":"' + nmk + '-01","target":"' + nmk + '-28"}\'>+ Goal for ' + L.fmonth(nmk) + '</button><button class="btn" data-act="saverv" data-id="' + id + '">Save review</button></div></section>';
  L.after = function () { bindReview(); };
  return h;
}

/* ===== Career ===== */
SCREENS.career = function (tab) {
  if (tab === 'projects') return careerProjects();
  if (tab === 'portfolio') {
    var ph = L.all('pphases').sort(C.pphases.sort), ps = L.all('pprojects');
    var done = ps.filter(function (p) { return p.status === 'Completed'; }).length;
    // 23/12 Leia: the completion card sat beside Roadmap with a big blank gap; one card now, summary on top, phases below
    var pct = ps.length ? L.sum(ps, function (p) { return L.prog('pprojects', p); }) / ps.length : 0, inprog = ps.filter(function (p) { return p.status === 'In Progress'; }).length;
    var h = '<section class="card pfr"><div class="ch"><h3>Portfolio roadmap</h3><button class="btn ghost sm" data-act="new" data-c="pphases" data-preset=\'{"order":' + (ph.length + 1) + '}\'>+ Phase</button></div>' +
      '<div class="row pfsum">' + L.ring(pct, 56) + '<div class="stats grow"><div><small>Projects</small><b>' + ps.length + '</b></div><div><small>Completed</small><b>' + done + '</b></div><div><small>In progress</small><b>' + inprog + '</b></div></div></div>' +
      pfTimeline(ph) + '</section>';
    h += '<h3 class="sh mt2">Portfolio projects</h3>' + L.collView('pport', 'pprojects', {});
    return h;
  }
  if (tab === 'freelance') {
    var fp = L.all('fprojects'), active = fp.filter(function (x) { return ['Completed', 'Final Payment', 'Archived'].indexOf(x.stage) < 0 && ['New Inquiry', 'Initial Discussion', 'Brief Received', 'Proposal Sent', 'Negotiation'].indexOf(x.stage) < 0; });
    var contracted = L.sum(fp.filter(function (x) { return ['New Inquiry', 'Initial Discussion', 'Brief Received', 'Proposal Sent', 'Negotiation'].indexOf(x.stage) < 0; }), function (x) { return L.toVnd(x.budget, x.cur); });
    var received = L.sum(fp, function (x) { return L.toVnd(x.paid, x.cur); });
    var y = String(new Date().getFullYear()), incY = L.sum(L.all('income').filter(function (x) { return x.cat === 'Freelance' && String(x.date).slice(0, 4) === y; }), function (x) { return L.toVnd(x.amount, x.cur); });
    var fol = fp.filter(function (x) { return x.follow && x.follow <= L.addDays(L.today(), 3) && x.stage !== 'Archived'; });
    var h2 = '<section class="card"><div class="stats"><div><small>Active projects</small><b>' + active.length + '</b></div><div><small>Contracted value</small><b>' + L.money(contracted) + '</b></div><div><small>Received</small><b class="pos">' + L.money(received) + '</b></div><div><small>Outstanding</small><b class="neg">' + L.money(Math.max(0, contracted - received)) + '</b></div><div><small>Freelance income ' + y + '</small><b>' + L.money(incY) + '</b></div></div>' + (fol.length ? '<p class="warn sm mt">Follow up: ' + fol.map(function (x) { return '<a data-act="open" data-c="fprojects" data-id="' + esc(x.id) + '">' + esc(x.name) + '</a>'; }).join(', ') + '</p>' : '') + '</section>';
    return h2 + L.collView('fpipe', 'fprojects', { boardCols: L.STAGES, hideEmptyCols: false });
  }
  if (tab === 'clients') return L.collView('clients', 'clients', {});
  if (tab === 'docs') return L.collView('cdocs', 'cdocs', { groupBy: 'cat' });
  if (tab === 'dkb') return L.collView('dkb', 'dkb', {});
};

/* ===== Finance ===== */
SCREENS.finance = function (tab) {
  if (tab === 'overview') return financeOverview();
  if (tab === 'expense') return L.collView('exp', 'expense', { where: monthWhere('exp'), cols: ['name', 'date', 'cat', 'amount', 'type', 'method'] }).replace('<div class="tools">', '<div class="tools">' + monthPick('exp'));
  if (tab === 'income') return L.collView('inc', 'income', { where: monthWhere('inc') }).replace('<div class="tools">', '<div class="tools">' + monthPick('inc'));
  if (tab === 'budgets') {
    var mk = L.monthKey(), m = monthTotals(mk), b = L.all('budgets');
    var h = '<p class="lead">Set a monthly limit for the categories you want to watch. Bars show this month\'s spend against the limit.</p>';
    h += '<section class="card"><div class="ch"><h3>' + L.fmonth(mk) + '</h3><button class="btn sm" data-act="new" data-c="budgets">+ Budget</button></div>';
    var rows = b.map(function (x) { var sp = L.sum(m.expRows.filter(function (e) { return e.cat === x.cat; }), function (e) { return L.toVnd(e.amount, e.cur); }); return { x: x, sp: sp, lim: L.num(x.amount) }; });
    var tl = L.sum(rows, function (r) { return r.lim; }), ts = L.sum(rows, function (r) { return r.sp; });
    if (rows.length) h = h.replace('<button class="btn sm" data-act="new" data-c="budgets">', '<span class="mut sm">' + L.money(Math.max(0, tl - ts)) + ' left of ' + L.money(tl) + '</span><button class="btn sm" data-act="new" data-c="budgets">');
    h += rows.length ? '<div class="buds">' + rows.map(function (r) {
      var over = r.sp > r.lim, p = r.lim ? Math.min(100, 100 * r.sp / r.lim) : 0;
      return '<a class="bud' + (over ? ' over' : '') + '" data-act="open" data-c="budgets" data-id="' + esc(r.x.id) + '"><div class="budh"><b>' + esc(r.x.cat) + '</b><span class="chip ' + (over ? 'warm' : 'sky') + '">' + L.money(Math.abs(r.lim - r.sp)) + (over ? ' over' : ' left') + '</span></div>' +
        '<div class="ytrack" role="img" aria-label="' + Math.round(p) + '% of budget used"><div class="yfill" style="width:' + p + '%"></div></div><small class="mut">' + L.money(r.sp) + ' spent of ' + L.money(r.lim) + '</small></a>';
    }).join('') + '</div>' : '<p class="mut sm">No budgets yet.</p>';
    return h + '</section>';
  }
  if (tab === 'savings') {
    var sv = L.all('savings'); var tot = L.sum(sv, function (x) { return C.savings.saved(x); });
    return '<section class="card"><div class="stats"><div><small>Total saved</small><b>' + L.money(tot) + '</b></div><div><small>Goals</small><b>' + sv.length + '</b></div><div><small>Monthly contribution</small><b>' + L.money(L.sum(sv.filter(function (x) { return x.status === 'Active'; }), function (x) { return x.monthly; })) + '</b></div><div class="msave"><button class="btn" data-act="new" data-c="savetx">+ Transfer to savings</button></div></div></section>' + L.collView('sav', 'savings', {}) + '<p class="mut sm mt">Each time you move money into savings, log a transfer. It fills the goal and comes off Left to spend, without counting as spending.</p>' + (L.all('savetx').length ? '<section class="card mt"><div class="ch"><h3>Transfers</h3></div><div class="mini">' + L.all('savetx').sort(C.savetx.sort).slice(0, 12).map(function (x) { return '<div class="mrow"><a data-act="open" data-c="savetx" data-id="' + esc(x.id) + '"><b>' + L.money(x.amount) + '</b> → ' + esc(x.goal ? L.refName('savings', x.goal) : 'Savings') + '</a><span class="grow"></span><span class="sub">' + L.fdate(x.date) + '</span></div>'; }).join('') + '</div></section>' : '');
  }
  if (tab === 'debts') {
    var ds = L.all('debts'), out = L.sum(ds, function (x) { return Math.max(0, L.num(x.original) - C.debts.paid(x)); }), paid = L.sum(ds, function (x) { return C.debts.paid(x); });
    return (ds.length ? '<section class="card"><div class="stats"><div><small>Outstanding</small><b class="neg">' + L.money(out) + '</b></div><div><small>Repaid</small><b class="pos">' + L.money(paid) + '</b></div><div><small>Monthly repayments</small><b>' + L.money(L.sum(ds.filter(function (x) { return L.num(x.original) > C.debts.paid(x); }), function (x) { return x.monthly; })) + '</b></div></div></section>' : '') + L.collView('debts', 'debts', {}) + '<p class="mut sm mt">Open a debt and use “+ Add” under Debt payments to log each payment. The balance updates itself.</p>';
  }
};
function monthPick(k) { var st = L.vs[k] = L.vs[k] || { q: '', f: {}, view: 'list' }; st.mk = st.mk || L.monthKey(); return '<div class="mpick"><button class="btn ghost sm" data-act="fm" data-k="' + k + '" data-n="-1">‹</button><b>' + (st.mk === 'all' ? 'All time' : L.fmonth(st.mk)) + '</b><button class="btn ghost sm" data-act="fm" data-k="' + k + '" data-n="1">›</button><button class="btn ghost sm" data-act="fm" data-k="' + k + '" data-n="all">All</button></div>'; }
function monthWhere(k) { var st = L.vs[k] = L.vs[k] || { q: '', f: {}, view: 'list' }; st.mk = st.mk || L.monthKey(); return function (x) { return st.mk === 'all' || String(x.date).slice(0, 7) === st.mk; }; }
L.acts.fm = function (el) { var st = L.vs[el.dataset.k]; var n = el.dataset.n; if (n === 'all') st.mk = st.mk === 'all' ? L.monthKey() : 'all'; else { var mk = st.mk === 'all' ? L.monthKey() : st.mk; var d = new Date(+mk.slice(0, 4), +mk.slice(5) - 1 + (+n), 1); st.mk = L.monthKey(L.ymd(d)); } L.render(); };
function financeOverview() {
  var st = L.vs.fin = L.vs.fin || { mk: curPeriod() }, mk = st.mk, m = periodTotals(mk), pd = L.payDay();
  // 21/12 (Leia found "Month starts on day" confusing): set payday once (prompt until set, then in Settings); the nav shows the real date range.
  var pdSel = L.settings().payDay == null ? '<section class="card pdask"><div><b>When does your salary arrive?</b><p class="sm mut">Finance counts your money month from that day to the day before the next one.</p></div>' + L.payDaySel() + '</section>' : '';
  var h = '<div class="daynav"><button class="btn ghost sm" data-act="finm" data-n="-1">‹</button><b>' + periodLabel(mk) + '</b><button class="btn ghost sm" data-act="finm" data-n="1">›</button>' + (pd > 1 ? '<span class="sm mut">pay month · <a href="#/settings">payday ' + pd + '</a></span>' : '') + '<span class="grow"></span><button class="btn ghost sm" data-act="new" data-c="expense">Expense form</button></div>' + pdSel;
  var curMk = curPeriod(), prevMk = L.monthKey(L.ymd(new Date(+curMk.slice(0, 4), +curMk.slice(5) - 2, 1))), sset = L.settings(), tday = L.today();
  if (mk === curMk && sset.payDay != null) {
    var pr = periodTotals(prevMk);
    if (!(sset.payClosed || {})[prevMk] && (pr.inc || pr.exp) && dayDiff(periodRange(curMk).from, tday) < 10) h += closeCard(prevMk);
    if (!(sset.payDone || {})[mk]) h += paydayCard(mk);
  }
  var fixed = L.sum(m.expRows.filter(function (x) { return x.type === 'Fixed'; }), function (x) { return L.toVnd(x.amount, x.cur); });
  var sr = m.inc ? Math.round(100 * (m.saved ? m.saved : m.net) / m.inc) : null;
  h += moneyHero(mk, m);
  h += '<section class="card"><div class="stats big"><div><small>Income</small><b class="pos">' + L.moneyFull(m.inc) + '</b></div><div><small>Expenses</small><b class="neg">' + L.moneyFull(m.exp) + '</b></div><div><small>Net cash flow</small><b>' + L.moneyFull(m.net) + '</b></div><div><small>Savings rate</small><b>' + (sr == null ? '—' : sr + '%') + '</b></div></div></section>';
  var cats = {}; m.expRows.forEach(function (x) { cats[x.cat || 'Other'] = (cats[x.cat || 'Other'] || 0) + L.toVnd(x.amount, x.cur); });
  var bud = {}; L.all('budgets').forEach(function (b) { bud[b.cat] = L.num(b.amount); });
  var ci = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).map(function (c) { return { label: c, v: cats[c], v2: bud[c] != null ? bud[c] : null, color: bud[c] != null && cats[c] > bud[c] ? 'var(--merlot)' : null }; });
  h += '<div class="cols2"><section class="card"><div class="ch"><h3>Spending by category</h3></div>' + (ci.length ? L.barChart(ci, { fmt: L.money }) : '<p class="mut sm">No expenses in this period.</p>') + '</section>';
  var inc = {}; m.incRows.forEach(function (x) { inc[x.cat || 'Other Income'] = (inc[x.cat || 'Other Income'] || 0) + L.toVnd(x.amount, x.cur); });
  h += '<section class="card"><div class="ch"><h3>Income sources</h3></div>' + (Object.keys(inc).length ? L.barChart(Object.keys(inc).map(function (k) { return { label: k, v: inc[k], color: 'var(--chart-1)' }; }), { fmt: L.money }) : '<p class="mut sm">No income logged in this period.</p>') + '</section></div>';
  var groups = []; for (var i = 5; i >= 0; i--) { var d = new Date(+mk.slice(0, 4), +mk.slice(5) - 1 - i, 1), k = L.monthKey(L.ymd(d)), t = periodTotals(k); groups.push({ label: L.MON[d.getMonth()], vals: [t.inc, t.exp] }); }
  if (!groups.some(function (g) { return g.vals[0] || g.vals[1]; })) h += '<section class="card"><div class="ch"><h3>Cash flow · last 6 months</h3></div><p class="mut sm">Shows up once you log income or expenses.</p></section>';
  else h += '<section class="card"><div class="ch"><h3>Cash flow · last 6 months</h3></div>' + L.colChart(groups, [{ name: 'Income', color: 'var(--chart-1)' }, { name: 'Expenses', color: 'var(--chart-2)' }], L.money) + '</section>';
  var recent = m.expRows.concat(m.incRows).sort(function (a, b) { return String(b.date).localeCompare(a.date); }).slice(0, 10);
  h += '<section class="card"><div class="ch"><h3>Recent transactions</h3><a class="more" href="#/finance/expense">All →</a></div>' + (recent.length ? '<div class="mini">' + recent.map(function (x) { var isInc = m.incRows.indexOf(x) >= 0; return L.miniRow(isInc ? 'income' : 'expense', x); }).join('') + '</div>' : '<p class="mut sm">Nothing yet. Use + Quick capture to log as you go.</p>') + '</section>';
  return h;
}

/* Money hero: left to spend, safe per day, bills still to pay this month */
function billsDue(fromD, toD) {
  var out = L.all('subs').filter(function (x) { return x.status !== 'Cancelled' && x.renew && x.renew >= fromD && x.renew <= toD; });
  /* debts with a monthly payment + due day show up as bills automatically */
  L.all('debts').forEach(function (dbt) {
    var amt = L.num(dbt.monthly), dd = Math.round(L.num(dbt.dueDay));
    if (!amt || !dd || C.debts.paid(dbt) >= L.num(dbt.original)) return;
    var f = L.parse(fromD), y = f.getFullYear(), mo = f.getMonth();
    for (var i = 0; i < 3; i++) {
      var due = L.ymd(new Date(y, mo + i, Math.min(dd, new Date(y, mo + i + 1, 0).getDate())));
      if (due < fromD || due > toD) continue;
      var lo = L.addDays(due, -25), hi = L.addDays(due, 5);
      var done = L.all('debtpay').some(function (p) { return p.debt === dbt.id && (p.due ? p.due === due : p.date >= lo && p.date <= hi); });
      if (!done) out.push({ id: 'debt:' + dbt.id + ':' + due, name: dbt.name, amount: amt, cur: 'VND', renew: due, debt: dbt.id });
    }
  });
  return out.sort(function (a, b) { return String(a.renew).localeCompare(b.renew); });
}
function vSpent(m) { return L.sum(m.expRows.filter(function (x) { return x.type !== 'Fixed'; }), function (x) { return L.toVnd(x.amount, x.cur); }); }
function dayDiff(a, b) { return Math.round((L.parse(b) - L.parse(a)) / 864e5); }
/* 21/12 Payday flow (Leia): pay yourself first, then one number a day.
   left = income − fixed paid − bills still due − savings − day-to-day spent (+ manual adjustment).
   Today's allowance = (left + spent today) / days left incl. today, so underspend rolls forward by itself. */
function moneyState(mk) {
  var m = periodTotals(mk), t = L.today(), r = periodRange(mk), cur = mk === curPeriod();
  var dim = dayDiff(r.from, r.to) + 1, dayN = cur ? dayDiff(r.from, t) + 1 : (r.to < t ? dim + 1 : 0);
  var bills = cur ? billsDue(t, r.to) : [], billSum = L.sum(bills, function (x) { return L.toVnd(x.amount, x.cur); });
  var adj = L.num((L.settings().ltsAdj || {})[mk]);
  var left = m.inc - m.exp - billSum - (m.saved || 0) + adj;
  var vToday = cur ? L.sum(m.expRows.filter(function (x) { return x.type !== 'Fixed' && String(x.date).slice(0, 10) === t; }), function (x) { return L.toVnd(x.amount, x.cur); }) : 0;
  var daysLeft = cur ? dim - dayN + 1 : 0, allowance = daysLeft ? Math.max(0, left + vToday) / daysLeft : 0;
  var fixed = m.exp - vSpent(m), pool = m.inc - fixed - billSum - (m.saved || 0) + adj;
  return { m: m, r: r, cur: cur, dim: dim, dayN: dayN, bills: bills, billSum: billSum, adj: adj, left: left, vToday: vToday, daysLeft: daysLeft, allowance: allowance, canToday: allowance - vToday, pool: pool, fixed: fixed };
}
L.moneyState = function () { return moneyState(curPeriod()); };
/* one-line expense: "35k tra sua", "1.2tr rent", "hom qua 50k grab" */
var EXP_KW = [['Housing', /rent|tiền nhà|tien nha|tiền điện|tien dien|điện nước|wifi|internet|phòng trọ/], ['Food & Groceries', /trà|tra sua|cafe|cà phê|ca phe|coffee|cơm|com |bún|phở|pho|bánh|ăn|an sang|đồ ăn|food|lunch|dinner|breakfast|chợ|siêu thị|market|milk tea|snack|nước|kem|lẩu|gà|pizza|bread|grocer/],
  ['Transportation', /grab|be |xanh sm|xăng|xang|gas|taxi|bus|xe|parking|gửi xe|vé|train|ticket/], ['Shopping', /shopee|lazada|tiki|áo|quần|giày|túi|shopping|clothes|shirt|shoes/],
  ['Beauty & Self-care', /makeup|skincare|son |tóc|nail|spa|gội|serum|kem chống|sunscreen/], ['Health & Fitness', /thuốc|thuoc|gym|doctor|bác sĩ|bệnh viện|pharmacy|vitamin|whey|protein/],
  ['Entertainment', /phim|movie|cinema|netflix|game|concert|karaoke|bar|club/], ['Gifts', /quà|qua tang|gift|sinh nhật|birthday/], ['Family', /mẹ|má|ba |bố|family|em gái|anh trai/],
  ['Education', /sách|book|course|khóa học|class|ielts|udemy/], ['Work Tools', /figma|adobe|canva|font|domain|hosting|plugin/]];
L.parseExp = function (str) {
  var s0 = ' ' + String(str || '').trim() + ' ', low = s0.toLowerCase(), date = L.today();
  var dw = [[/\s(hôm qua|hom qua|hqua|yesterday)\s/, -1], [/\s(hôm kia|hom kia)\s/, -2]];
  dw.forEach(function (x) { if (x[0].test(low)) { date = L.addDays(L.today(), x[1]); low = low.replace(x[0], ' '); } });
  var dm = low.match(/\s(\d{1,2})\/(\d{1,2})\s/); if (dm) { var y = +L.today().slice(0, 4); date = y + '-' + ('0' + dm[2]).slice(-2) + '-' + ('0' + dm[1]).slice(-2); if (date > L.today()) date = (y - 1) + date.slice(4); low = low.replace(dm[0], ' '); }
  var am = low.match(/\s(\d+(?:[.,]\d+)*)\s*(k|nghìn|ngàn|ng|tr|triệu|trieu|m|đ|d|vnd|₫)?(?=\s)/), amount = 0;
  if (am) {
    var num = am[1], unit = am[2] || '';
    if (/^(k|nghìn|ngàn|ng)$/.test(unit)) amount = parseFloat(num.replace(',', '.')) * 1e3;
    else if (/^(tr|triệu|trieu|m)$/.test(unit)) amount = parseFloat(num.replace(',', '.')) * 1e6;
    else { var plain = +num.replace(/[.,]/g, ''); amount = plain < 1000 ? plain * 1e3 : plain; }
    low = low.replace(am[0], ' ');
  }
  var name = low.replace(/\s+/g, ' ').trim(); name = name ? name.charAt(0).toUpperCase() + name.slice(1) : 'Spending';
  var cat = 'Other'; for (var i = 0; i < EXP_KW.length; i++) if (EXP_KW[i][1].test(' ' + name.toLowerCase() + ' ')) { cat = EXP_KW[i][0]; break; }
  return { name: name, amount: Math.round(amount), date: date, cat: cat };
};
L.xaddHtml = function () { return '<form class="xadd" autocomplete="off"><input name="x" aria-label="Log spending" placeholder="Add an expense" title="Type amount + what: 35k bubble tea · 1.2tr rent · hom qua 50k grab · 20/12 90k lunch. Enter to save."><button class="btn ghost sm" type="submit" aria-label="Log">+</button></form>'; };
document.addEventListener('submit', function (e) {
  var f = e.target; if (!f.classList || !f.classList.contains('xadd')) return; e.preventDefault();
  var x = L.parseExp(f.x.value); if (!x.amount) { L.flash('Add an amount, e.g. 35k'); return; }
  L.save('expense', { name: x.name, amount: x.amount, cur: 'VND', date: x.date, cat: x.cat, type: 'Variable' });
  var st = moneyState(curPeriod());
  L.flash('Logged ' + L.moneyFull(x.amount) + ' · ' + x.cat + (x.date === L.today() ? ' · ' + L.money(st.canToday) + ' left today' : ' · ' + L.fdate(x.date)));
  setTimeout(function () { var i = document.querySelector('.xadd input'); if (i) i.focus(); }, 60);
});
function lastSalary() { var s = L.all('income').filter(function (x) { return x.cat === 'Primary Employment'; }).sort(function (a, b) { return String(b.date).localeCompare(a.date); })[0]; return s ? L.toVnd(s.amount, s.cur) : L.num(L.settings().salary); }
function moneyIn(v) { return '<input class="minp" type="text" inputmode="numeric" value="' + (v ? Math.round(v).toLocaleString('en-US') : '') + '">'; }
function moneyVal(el) { return el ? +String(el.value).replace(/[^0-9]/g, '') || 0 : 0; }
document.addEventListener('input', function (e) { if (!e.target.classList || !e.target.classList.contains('minp')) return; var n = e.target.value.replace(/[^0-9]/g, ''); e.target.value = n ? (+n).toLocaleString('en-US') : ''; if (e.target.closest('.payday')) pdCalc(); if (e.target.closest('.xincm')) xiCalc(); });
/* Step 1–3: payday card */
function paydayCard(mk) {
  var x = moneyState(mk), r = x.r, m = x.m, t = L.today();
  var sal = m.incRows.filter(function (i) { return i.cat === 'Primary Employment'; }), salSum = L.sum(sal, function (i) { return L.toVnd(i.amount, i.cur); });
  var fixedRows = m.expRows.filter(function (e) { return e.type === 'Fixed'; });
  var h = '<section class="card payday" data-mk="' + mk + '" data-base="' + Math.round(x.m.inc - x.fixed - x.billSum - (m.saved || 0) + x.adj) + '" data-vspent="' + Math.round(vSpent(m) - x.vToday) + '" data-days="' + x.daysLeft + '" data-sal="' + (salSum ? 1 : 0) + '">';
  h += '<div class="ch"><h3>Payday: plan ' + L.dm(r.from) + ' – ' + L.dm(r.to) + '</h3><button class="btn ghost sm" data-act="pdskip" data-mk="' + mk + '">Not now</button></div>';
  h += '<ol class="pdsteps"><li><b>Salary in</b>' + (salSum ? '<span class="pdv">' + L.moneyFull(salSum) + ' <span class="chip ok">logged</span></span>' : '<span class="pdv">' + moneyIn(lastSalary()).replace('class="minp"', 'class="minp" id="pdSal" aria-label="Salary"') + '</span>') + '</li>';
  h += '<li><b>Bills first</b><div class="pdbills">' + fixedRows.map(function (e) { return '<span>' + esc(e.name) + ' <i>' + L.money(L.toVnd(e.amount, e.cur)) + ' · paid</i></span>'; }).concat(x.bills.map(function (b) { return '<span>' + esc(b.name) + ' <i>' + L.money(L.toVnd(b.amount, b.cur)) + ' · ' + L.dm(b.renew) + '</i></span>'; })).join('') + (fixedRows.length || x.bills.length ? '' : '<span class="mut">No bills yet. <a data-act="new" data-c="subs" data-preset=\'{"cat":"Housing","freq":"Monthly"}\'>+ Bill</a></span>') + '</div><span class="pdv neg">−' + L.moneyFull(x.fixed + x.billSum) + '</span></li>';
  var goals = L.all('savings').filter(function (g) { return g.status !== 'Done'; });
  h += '<li><b>Pay yourself</b><span class="pdv">' + (m.saved ? '<span class="mut sm">' + L.money(m.saved) + ' already saved +</span> ' : '') + moneyIn(m.saved ? 0 : L.num(L.settings().paySave)).replace('class="minp"', 'class="minp" id="pdSave" aria-label="Save now"') + (goals.length ? '<select id="pdGoal" aria-label="Into">' + goals.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === L.settings().payGoal ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select>' : '') + '</span></li>';
  h += '<li class="pdres"><b>Spending money</b><span class="pdv"><b id="pdPool"></b><small id="pdDay" class="mut"></small></span></li></ol>';
  h += '<div class="row end"><button class="btn" data-act="pdgo" data-mk="' + mk + '">Start my pay month</button></div></section>';
  return h;
}
function pdCalc() {
  var c = document.querySelector('.payday'); if (!c) return;
  var pool = +c.dataset.base + (c.dataset.sal === '1' ? 0 : moneyVal(c.querySelector('#pdSal'))) - moneyVal(c.querySelector('#pdSave'));
  var days = +c.dataset.days || 1, per = Math.max(0, pool - (+c.dataset.vspent)) / days;
  c.querySelector('#pdPool').textContent = L.moneyFull(pool); c.querySelector('#pdDay').textContent = '≈ ' + L.money(per) + ' a day for ' + days + ' day' + (days === 1 ? '' : 's');
  c.querySelector('#pdPool').className = pool < 0 ? 'neg' : '';
}
L.acts.pdgo = function (el) {
  var c = el.closest('.payday'), mk = el.dataset.mk, t = L.today(), r = periodRange(mk), d = t < r.from ? r.from : t;
  var sal = c.dataset.sal === '1' ? 0 : moneyVal(c.querySelector('#pdSal')), sv = moneyVal(c.querySelector('#pdSave')), g = c.querySelector('#pdGoal');
  if (sal) L.save('income', { name: 'Salary', amount: sal, cur: 'VND', date: d, cat: 'Primary Employment' }, true);
  if (sv) L.save('savetx', { amount: sv, goal: g ? g.value : '', date: d, note: 'Payday' }, true);
  var done = Object.assign({}, L.settings().payDone || {}); done[mk] = 1;
  var set = { payDone: done }; if (sal) set.salary = sal; if (sv) { set.paySave = sv; if (g) set.payGoal = g.value; }
  L.saveSettings(set); L.render(); L.flash('Pay month planned. ' + L.money(moneyState(mk).canToday) + ' to spend today');
};
L.acts.pdskip = function (el) { var done = Object.assign({}, L.settings().payDone || {}); done[el.dataset.mk] = 'skip'; L.saveSettings({ payDone: done }); L.render(); };
/* Step 5: close last pay month */
function closeCard(pk) {
  var x = moneyState(pk), m = x.m, v = vSpent(m), pool = m.inc - x.fixed - (m.saved || 0) + x.adj, diff = pool - v;
  var cats = {}; m.expRows.filter(function (e) { return e.type !== 'Fixed'; }).forEach(function (e) { cats[e.cat || 'Other'] = (cats[e.cat || 'Other'] || 0) + L.toVnd(e.amount, e.cur); });
  var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).slice(0, 3);
  var h = '<section class="card pclose"><div class="ch"><h3>Close last pay month · ' + L.dm(x.r.from) + ' – ' + L.dm(x.r.to) + '</h3><button class="btn ghost sm" data-act="pcdone" data-mk="' + pk + '">Close</button></div>';
  h += '<div class="stats"><div><small>Spending money</small><b>' + L.money(pool) + '</b></div><div><small>Day-to-day spent</small><b>' + L.money(v) + '</b></div><div><small>' + (diff >= 0 ? 'Left over' : 'Over by') + '</small><b class="' + (diff >= 0 ? 'pos' : 'neg') + '">' + L.money(Math.abs(diff)) + '</b></div></div>';
  if (top.length) h += '<p class="sm mut">Most went to ' + top.map(function (k) { return '<b>' + esc(k) + '</b> ' + L.money(cats[k]); }).join(' · ') + '</p>';
  if (diff > 0) h += '<div class="row end"><button class="btn" data-act="pcsave" data-mk="' + pk + '" data-v="' + Math.round(diff) + '">Move leftover to savings</button></div>';
  return h + '</section>';
}
L.acts.pcdone = function (el) { var d = Object.assign({}, L.settings().payClosed || {}); d[el.dataset.mk] = 1; L.saveSettings({ payClosed: d }); L.render(); };
// opens the transfer form prefilled, so she can change the amount to what is really left
L.acts.pcsave = function (el) { var r = periodRange(el.dataset.mk); L.acts.pcdone(el); L.form('savetx', null, { amount: +el.dataset.v, goal: L.settings().payGoal || '', date: r.to, note: 'Leftover' }); };
/* Step 4: extra income (freelance etc.) and where it goes */
L.acts.xinc = function () {
  var goals = L.all('savings').filter(function (g) { return g.status !== 'Done'; }), debts = L.all('debts').filter(function (d) { return L.num(d.original) > C.debts.paid(d); });
  var m = L.modal('<div class="xincm"><h2>Money came in</h2><div class="frm"><label class="fld"><span>Amount</span>' + moneyIn(0).replace('class="minp"', 'class="minp" id="xiAmt"') + '</label><label class="fld"><span>From</span><select id="xiCat">' + L.INC.map(function (c) { return '<option' + (c === 'Freelance' ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label><label class="fld" style="grid-column:1/-1"><span>What for</span><input id="xiName" type="text"></label></div>' +
    '<h4 class="gh mt">Where does it go?</h4><div class="xisplit"><label><span>Savings</span>' + moneyIn(0).replace('class="minp"', 'class="minp" id="xiSave"') + (goals.length ? '<select id="xiGoal">' + goals.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === L.settings().payGoal ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select>' : '') + '</label>' +
    (debts.length ? '<label><span>Extra debt payment</span>' + moneyIn(0).replace('class="minp"', 'class="minp" id="xiDebt"') + '<select id="xiDebtId">' + debts.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('') + '</select></label>' : '') +
    '<p class="xirest">To spending: <b id="xiRest">0 ₫</b></p></div><div class="row mt"><a class="sm" data-act="new" data-c="income">Full form</a><span class="grow"></span><button class="btn ghost" id="xiC">Cancel</button><button class="btn" id="xiS">Save</button></div></div>');
  m.el.querySelector('#xiAmt').focus(); m.el.querySelector('#xiC').onclick = m.close;
  m.el.querySelector('[data-act=new]').addEventListener('click', function () { m.close(); });
  m.el.querySelector('#xiS').onclick = function () {
    var q = function (id) { return m.el.querySelector(id); }, amt = moneyVal(q('#xiAmt')); if (!amt) { q('#xiAmt').focus(); return; }
    var cat = q('#xiCat').value, t = L.today(), sv = Math.min(amt, moneyVal(q('#xiSave'))), db = Math.min(amt - sv, moneyVal(q('#xiDebt')));
    L.save('income', { name: q('#xiName').value.trim() || cat, amount: amt, cur: 'VND', date: t, cat: cat }, true);
    if (sv) L.save('savetx', { amount: sv, goal: q('#xiGoal') ? q('#xiGoal').value : '', date: t, note: cat }, true);
    if (db) { var dd = L.get('debts', q('#xiDebtId').value); L.save('debtpay', { debt: dd.id, amount: db, date: t }, true); L.save('expense', { name: dd.name + ' (extra)', amount: db, cur: 'VND', date: t, cat: 'Debt repayment', type: 'Fixed' }, true); }
    m.close(); L.render(); L.flash('Logged ' + L.money(amt) + (amt - sv - db ? ' · ' + L.money(amt - sv - db) + ' to spend' : ''));
  };
};
function xiCalc() { var m = document.querySelector('.xincm'); if (!m) return; var a = moneyVal(m.querySelector('#xiAmt')), r = a - moneyVal(m.querySelector('#xiSave')) - moneyVal(m.querySelector('#xiDebt')); m.querySelector('#xiRest').textContent = L.moneyFull(Math.max(0, r)); m.querySelector('#xiRest').className = r < 0 ? 'neg' : ''; }
function moneyHero(mk, m) {
  var x = moneyState(mk), t = L.today(), r = x.r, cur = x.cur;
  var ticks = ''; for (var d = 1; d <= x.dim; d++) ticks += '<i class="' + (d < x.dayN ? 'p' : d === x.dayN ? 'n' : '') + '"></i>';
  var mood = !m.inc ? '' : x.left < 0 ? 'Over by ' + L.money(-x.left) : cur && x.canToday < 0 ? 'Over today' : 'On track';
  var h = '<section class="card mhero"><div class="mhl"><div class="mhtop"><small>' + (cur ? 'You can spend today' : 'Left at the end') + '</small>' + (mood ? '<span class="mood">' + mood + '</span>' : '') + '</div>';
  if (!m.inc) h += '<b class="mbig">–</b><p class="mut">Log this pay month\'s income to see your daily number.</p>';
  else if (cur) h += '<b class="mbig' + (x.canToday < 0 ? ' neg' : '') + '">' + L.moneyFull(x.canToday) + '</b><p class="mut">Left until payday ' + L.dm(L.addDays(r.to, 1)) + ': <button class="linkbtn mleft" data-act="ltsedit" data-mk="' + mk + '" data-left="' + Math.round(x.left) + '" title="Tap to set the real amount">' + L.moneyFull(x.left) + ' ✎</button> · ' + x.daysLeft + ' day' + (x.daysLeft === 1 ? '' : 's') + (x.adj ? ' · adjusted ' + (x.adj > 0 ? '+' : '−') + L.money(Math.abs(x.adj)) + ' <a data-act="ltsreset" data-mk="' + mk + '">undo</a>' : '') + '</p>';
  else h += '<b class="mbig' + (x.left < 0 ? ' neg' : '') + '">' + L.moneyFull(x.left) + '</b><p class="mut">' + periodLabel(mk) + '</p>';
  if (cur) h += L.xaddHtml();
  h += '<div class="mticks" aria-hidden="true">' + ticks + '</div>';
  h += '<div class="mfoot"><span class="mut sm">' + (cur ? 'Day ' + x.dayN + ' of ' + x.dim : periodLabel(mk)) + '</span>' + (cur ? '<span class="row"><button class="btn ghost sm" data-act="xinc">+ Money in</button><button class="btn ghost sm" data-act="new" data-c="savetx">+ Save</button></span>' : '') + '</div></div>';
  var bl = billsDue(t, L.addDays(t, 30));
  h += '<div class="mhr"><div class="ch"><h3>Bills coming up</h3><span class="row"><button class="btn ghost sm" data-act="new" data-c="subs" data-preset=\'{"cat":"Housing","freq":"Monthly"}\'>+ Bill</button><a class="more" href="#/admin/subs">All →</a></span></div>';
  if (!bl.length) h += '<p class="mut sm">No bills in the next 30 days. Add rent and other fixed bills with their next due date, so your daily number counts them first.</p>';
  else h += '<div class="bills">' + bl.slice(0, 6).map(function (b) {
    var n = dayDiff(t, b.renew);
    return '<div class="bill"><button class="bck" data-act="billpaid" data-id="' + esc(b.id) + '" aria-label="Mark ' + esc(b.name) + ' paid"></button><span class="grow">' + esc(b.name) + '</span><span class="chip ' + (n <= 2 ? 'warm' : 'sky') + '">' + (n === 0 ? 'Today' : 'In ' + n + ' day' + (n === 1 ? '' : 's')) + '</span><b>' + L.money(L.toVnd(b.amount, b.cur)) + '</b></div>';
  }).join('') + '</div>';
  return h + '</div></section>';
}
L.acts.billpaid = function (el) {
  var id = el.dataset.id;
  if (id.indexOf('debt:') === 0) {
    var pp = id.split(':'), dbt = L.get('debts', pp[1]); if (!dbt) return;
    L.save('debtpay', { debt: dbt.id, amount: L.num(dbt.monthly), date: L.today(), due: pp[2] }, true);
    L.save('expense', { name: dbt.name, amount: L.num(dbt.monthly), cur: 'VND', date: L.today(), cat: 'Debt repayment', type: 'Fixed' });
    L.flash('Paid. Logged under Debts and Expenses'); return;
  }
  var x = L.get('subs', id); if (!x) return;
  L.save('expense', { name: x.name, amount: x.amount, cur: x.cur || 'VND', date: L.today(), cat: x.cat || 'Subscriptions', type: 'Fixed', method: x.method || '' }, true);
  var d = L.parse(x.renew); if (x.freq === 'Yearly') d.setFullYear(d.getFullYear() + 1); else if (x.freq === 'Weekly') d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
  x.renew = L.ymd(d); L.save('subs', x); L.flash('Paid. Added to expenses');
};
document.addEventListener('change', function (e) { if (e.target.id !== 'payDay' || !e.target.value) return; L.saveSettings({ payDay: +e.target.value }); L.vs.fin = { mk: curPeriod() }; L.render(); L.flash('Saved'); });
L.acts.ltsedit = function (el) {
  var mk = el.dataset.mk, cur = +el.dataset.left, adj0 = L.num((L.settings().ltsAdj || {})[mk]);
  var m = L.modal('<h2>Set Left to spend</h2><p class="mut sm">Type what you really have left to spend now. The app keeps the difference as an adjustment, so new expenses still come off it.</p><label class="fld"><span>Left to spend</span><input id="ltsv" type="text" inputmode="numeric" value="' + cur.toLocaleString('en-US') + '"></label><div class="row mt"><span class="grow"></span><button class="btn ghost" id="ltsc">Cancel</button><button class="btn" id="ltss">Save</button></div>');
  var inp = m.el.querySelector('#ltsv'); inp.focus(); inp.select();
  inp.addEventListener('input', function () { var n = inp.value.replace(/[^0-9-]/g, ''); inp.value = n ? (+n).toLocaleString('en-US') : ''; });
  m.el.querySelector('#ltsc').onclick = m.close;
  function save() { var want = +inp.value.replace(/[^0-9-]/g, ''); if (isNaN(want)) return; var a = Object.assign({}, L.settings().ltsAdj || {}); a[mk] = adj0 + (want - cur); if (!a[mk]) delete a[mk]; L.saveSettings({ ltsAdj: a }); m.close(); L.render(); L.flash('Updated'); }
  m.el.querySelector('#ltss').onclick = save; inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
};
L.acts.ltsreset = function (el) { var a = Object.assign({}, L.settings().ltsAdj || {}); delete a[el.dataset.mk]; L.saveSettings({ ltsAdj: a }); L.render(); L.flash('Adjustment removed'); };
L.acts.finm = function (el) { var st = L.vs.fin; var d = new Date(+st.mk.slice(0, 4), +st.mk.slice(5) - 1 + (+el.dataset.n), 1); st.mk = L.monthKey(L.ymd(d)); L.render(); };

/* ===== Side hustle ===== */
SCREENS.side = function (tab) {
  if (tab === 'streams') {
    var ss = L.all('streams'), tot = { r: 0, p: 0, c: 0 }; ss.forEach(function (s) { var x = C.streams.stats(s); tot.r += x.revenue; tot.p += x.profit; tot.c += x.cash; });
    return (ss.length ? '<section class="card"><div class="stats"><div><small>Streams</small><b>' + ss.length + '</b></div><div><small>Active</small><b>' + ss.filter(function (s) { return s.status === 'Active'; }).length + '</b></div><div><small>Total revenue</small><b>' + L.money(tot.r) + '</b></div><div><small>Net profit</small><b class="' + (tot.p >= 0 ? 'pos' : 'neg') + '">' + L.money(tot.p) + '</b></div><div><small>Cash received</small><b>' + L.money(tot.c) + '</b></div></div><p class="mut sm mt">Revenue = what you sold. Profit = revenue minus costs. Cash = money that actually reached you (Income records linked to the stream).</p></section>' : '') + L.collView('streams', 'streams', {});
  }
  if (tab === 'perf') {
    var ss2 = L.all('streams');
    if (!ss2.length) return L.empty('No income streams yet', 'Add one under Income streams first.');
    var h = '<section class="card"><div class="tblwrap"><table class="tbl"><thead><tr><th>Stream</th><th>Status</th><th>Invested</th><th>Revenue</th><th>Costs</th><th>Net profit</th><th>ROI</th><th>Sales</th><th>Cash in</th></tr></thead><tbody>';
    ss2.forEach(function (s) { var x = C.streams.stats(s); h += '<tr data-act="open" data-c="streams" data-id="' + esc(s.id) + '"><td class="t1">' + esc(s.name) + '</td><td data-l="Status">' + L.chip(s.status, L.tone(s.status)) + '</td><td data-l="Invested">' + L.money(s.invest) + '</td><td data-l="Revenue">' + L.money(x.revenue) + '</td><td data-l="Costs">' + L.money(x.costs) + '</td><td data-l="Net profit" class="' + (x.profit >= 0 ? 'pos' : 'neg') + '">' + L.money(x.profit) + '</td><td data-l="ROI">' + (x.roi == null ? '—' : Math.round(x.roi) + '%') + '</td><td data-l="Sales">' + (x.sales || 0) + '</td><td data-l="Cash in">' + L.money(x.cash) + '</td></tr>'; });
    h += '</tbody></table></div></section>';
    var months = {}; L.all('srev').forEach(function (r) { months[r.month] = months[r.month] || [0, 0]; months[r.month][0] += L.num(r.revenue); months[r.month][1] += L.num(r.costs); });
    var mk = Object.keys(months).sort().slice(-8);
    if (mk.length) {
      h += '<section class="card"><div class="ch"><h3>Monthly revenue vs costs</h3></div>' + L.colChart(mk.map(function (k) { return { label: L.fmonth(k).slice(0, 3), vals: months[k] }; }), [{ name: 'Revenue', color: 'var(--chart-1)' }, { name: 'Costs', color: 'var(--chart-2)' }], L.money);
      var g = mk.length > 1 && months[mk[mk.length - 2]][0] ? Math.round(100 * (months[mk[mk.length - 1]][0] - months[mk[mk.length - 2]][0]) / months[mk[mk.length - 2]][0]) : null;
      if (g != null) h += '<p class="sm mt">Revenue growth last month: <b class="' + (g >= 0 ? 'pos' : 'neg') + '">' + (g >= 0 ? '+' : '') + g + '%</b></p>';
      h += '</section>';
    }
    return h + '<h3 class="sh mt2">Monthly entries</h3>' + L.collView('srev', 'srev', { views: ['list'] });
  }
  if (tab === 'ideas') return L.collView('sideas', 'sideas', {});
};
C.srev.views = ['list'];

/* ===== Health ===== */
L.latestBody = function () {
  var all = L.all('measure').map(function (x) { return x; }).concat(L.leifitBody.map(function (b) { return { date: b.date, w: b.w, waist: b.waist, hip: b.hip, thigh: b.thigh, arm: b.arm, src: 'LeiFit' }; }));
  all.sort(function (a, b) { return String(b.date).localeCompare(a.date); });
  return all[0] || null;
};
SCREENS.health = function () {
  var g = L.get('bodygoal', 'main') || { id: 'main' };
  var mine = L.all('measure'), lf = L.leifitBody.map(function (b) { return { date: b.date, w: b.w, waist: b.waist, hip: b.hip, thigh: b.thigh, arm: b.arm, note: b.note, src: 'LeiFit' }; });
  var all = mine.concat(lf).sort(function (a, b) { return String(a.date).localeCompare(b.date); });
  var st = L.vs.hm = L.vs.hm || { k: 'w' };
  var KEYS = [['w', 'Weight', 'kg'], ['waist', 'Waist', 'cm'], ['hip', 'Hips', 'cm'], ['chest', 'Chest', 'cm'], ['arm', 'Arms', 'cm'], ['thigh', 'Thighs', 'cm']];
  var latest = {}; all.forEach(function (x) { KEYS.forEach(function (k) { if (x[k[0]] !== '' && x[k[0]] != null) latest[k[0]] = { v: +x[k[0]], d: x.date }; }); });
  var first = {}; all.slice().reverse().forEach(function (x) { KEYS.forEach(function (k) { if (x[k[0]] !== '' && x[k[0]] != null) first[k[0]] = +x[k[0]]; }); });
  var h = '<p class="lead">Kept simple on purpose: body goals and monthly numbers. Workouts and food stay in <a href="../" target="_blank">LeiFit</a>; its check-ins show up here automatically.</p>';
  // no goal yet: no empty card, just a button on the numbers card
  h += g.goal ? '<div class="cols2"><section class="card"><div class="ch"><h3>Body goal</h3><button class="btn ghost sm" data-act="bgoal">Edit</button></div><p class="big-t">' + esc(g.goal) + '</p>' + (g.desc ? '<p class="sm">' + esc(g.desc) + '</p>' : '') + (g.target ? '<p class="mut sm">Target date ' + L.fdate(g.target) + '</p>' : '') + '</section>' : '<div>';
  h += '<section class="card"><div class="ch"><h3>Now vs target</h3>' + (g.goal ? '' : '<button class="btn ghost sm" data-act="bgoal">+ Set body goal</button>') + '</div><div class="tblwrap"><table class="tbl cmp"><thead><tr><th></th><th>Start</th><th>Now</th><th>Target</th><th>Change</th></tr></thead><tbody>' + KEYS.filter(function (k) { return latest[k[0]] || g[k[0]]; }).map(function (k) { var l = latest[k[0]], f = first[k[0]], ch = l && f != null ? (l.v - f) : null; return '<tr><td class="t1">' + k[1] + '</td><td data-l="Start">' + (f != null ? f : '—') + '</td><td data-l="Now"><b>' + (l ? l.v : '—') + '</b></td><td data-l="Target">' + (g[k[0]] || '—') + '</td><td data-l="Change">' + (ch == null ? '' : (ch > 0 ? '+' : '') + (+ch.toFixed(1)) + ' ' + k[2]) + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>';
  h += '<section class="card"><div class="ch"><h3>Progress</h3><div class="seg sm">' + KEYS.map(function (k) { return '<button data-act="hk" data-k="' + k[0] + '" class="' + (st.k === k[0] ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</div></div>' + L.lineChart(all.map(function (x) { return { x: x.date, y: x[st.k] }; }), { target: g[st.k] }) + '</section>';
  var photos = mine.filter(function (x) { return x.photo; }).sort(function (a, b) { return String(a.date).localeCompare(b.date); });
  if (photos.length >= 2) h += '<section class="card"><div class="ch"><h3>Before / after</h3></div><div class="ba"><figure><img data-img="' + esc(photos[0].photo) + '"><figcaption>' + L.fdate(photos[0].date) + '</figcaption></figure><figure><img data-img="' + esc(photos[photos.length - 1].photo) + '"><figcaption>' + L.fdate(photos[photos.length - 1].date) + '</figcaption></figure></div></section>';
  h += '<h3 class="sh mt2">Monthly measurements</h3>' + L.collView('measure', 'measure', { addLabel: 'Add this month\'s numbers' });
  if (lf.length) h += '<details class="mt"><summary class="mut">' + lf.length + ' check-ins from LeiFit (read only)</summary><div class="mini">' + lf.sort(function (a, b) { return String(b.date).localeCompare(a.date); }).map(function (x) { return '<div class="mrow"><span>' + L.fdate(x.date) + '</span><span class="grow"></span><span class="sub">' + [x.w ? x.w + ' kg' : '', x.waist ? 'waist ' + x.waist : '', x.hip ? 'hips ' + x.hip : ''].filter(Boolean).join(' · ') + '</span></div>'; }).join('') + '</div></details>';
  return h;
};
L.acts.hk = function (el) { L.vs.hm.k = el.dataset.k; L.render(); };
L.acts.bgoal = function () { L.form('bodygoal', L.get('bodygoal', 'main') || null, { id: 'main' }); };

/* ===== Knowledge ===== */
SCREENS.kb = function () {
  var all = L.all('kb'), cats = {}; all.forEach(function (x) { cats[x.cat || 'Other Topics'] = (cats[x.cat || 'Other Topics'] || 0) + 1; });
  var st = L.vs.kb = L.vs.kb || { q: '', f: {}, view: 'shelf' };
  var h = '<div class="catpills"><button data-act="kbc" data-v="" class="' + (!st.f.cat ? 'on' : '') + '">All <small>' + all.length + '</small></button>' + C.kb.fields[1].o.map(function (c) { return cats[c] ? '<button data-act="kbc" data-v="' + esc(c) + '" class="' + (st.f.cat === c ? 'on' : '') + '">' + esc(c) + ' <small>' + cats[c] + '</small></button>' : ''; }).join('') + '</div>';
  return h + L.collView('kb', 'kb', { filters: ['tags'] });
};
/* Shelf: one folder per category, covers in a row (layout after her "Fav Books" reference; app palette only) */
C.kb.viewFns = { shelf: function (c, rows) {
  var groups = {}; rows.forEach(function (r) { var k = r.cat || 'Other Topics'; (groups[k] = groups[k] || []).push(r); });
  var order = C.kb.fields[1].o.concat(Object.keys(groups).filter(function (k) { return C.kb.fields[1].o.indexOf(k) < 0; }));
  return order.filter(function (k) { return groups[k]; }).map(function (k) {
    var rs = groups[k];
    return '<section class="shelf"><div class="shtab"><h3>' + esc(k) + '</h3></div><div class="shbody"><div class="shrow">' +
      rs.map(function (r) {
        var im = r.image, meta = [r.subcat, L.fdate(String(r.added || r.updated || r.created || '').slice(0, 10))].filter(Boolean).map(esc).join(' · ');
        return '<a class="shit" data-act="open" data-c="kb" data-id="' + esc(r.id) + '"><div class="shcov">' + (im ? '<img data-img="' + esc(im) + '" alt="">' : '<span>' + esc(String(r.title || '?').slice(0, 1)) + '</span>') + '</div><b>' + esc(r.title || 'Untitled') + '</b>' + (meta ? '<small>' + meta + '</small>' : '') + '</a>';
      }).join('') +
      '<button class="shadd" data-act="new" data-c="kb" data-preset="' + esc(JSON.stringify({ cat: k })) + '" aria-label="Add to ' + esc(k) + '"><span>+</span>Add</button></div></div></section>';
  }).join('');
} };
L.acts.kbc = function (el) { L.vs.kb.f.cat = el.dataset.v; L.render(); };
/* ===== Design knowledge: Collections (23/12 Leia) =====
   Her own named sets (like Pinterest boards). settings.dcols = ordered names; entry.cols = names. One entry can sit in several. */
L.dcols = function () { return (L.settings().dcols || []).slice(); };
function dcolRows(name) { return L.all('dkb').filter(function (r) { return (r.cols || []).indexOf(name) >= 0; }).sort(function (a, b) { return String(b.updated || b.created || '').localeCompare(String(a.updated || a.created || '')); }); }
/* 27/12 Leia: each collection can have its own cover picture. settings.dcovs = { name: 'img:<id>' }; without one the tile shows its entries' pictures. */
function dcovs() { return Object.assign({}, L.settings().dcovs || {}); }
function dcolMosaic(rs, name) {
  var cov = dcovs()[name];
  if (cov) return '<div class="dcm n1"><img data-img="' + esc(cov) + '" alt="" draggable="false"></div>';
  var ims = rs.filter(function (r) { return r.image; }).slice(0, 4);
  if (!ims.length) return '<div class="dcm n0"><em>' + esc(String(name || '?').slice(0, 1).toUpperCase()) + '</em></div>';
  var cells = ''; for (var i = 0; i < 4; i++) cells += ims[i] ? '<img data-img="' + esc(ims[i].image) + '" alt="">' : '<span></span>';
  return '<div class="dcm n' + ims.length + '">' + cells + '</div>';
}
C.dkb.viewFns = { collections: function (c, rows, key) {
  var st = L.vs[key], names = L.dcols(), cur = st.col;
  if (cur && cur !== '__none' && names.indexOf(cur) < 0) cur = st.col = '';
  if (cur) {
    var rs = cur === '__none' ? rows.filter(function (r) { return !(r.cols || []).filter(function (n) { return names.indexOf(n) >= 0; }).length; }) : rows.filter(function (r) { return (r.cols || []).indexOf(cur) >= 0; });
    var h = '<div class="dchead"><button class="btn ghost sm" data-act="dcol" data-v="" aria-label="All collections">←</button><h3>' + esc(cur === '__none' ? 'Not in a collection' : cur) + '</h3><span class="mut sm">' + rs.length + ' ' + (rs.length === 1 ? 'entry' : 'entries') + '</span><span class="grow"></span>' +
      (cur === '__none' ? '' : '<button class="btn ghost sm" data-act="dcpick">+ Add entries</button><button class="btn ghost sm" data-act="dcren" aria-label="Rename or delete collection">⋯</button>') + '</div>';
    var cards = rs.map(function (r) { return '<div class="gcard" data-act="open" data-c="dkb" data-id="' + esc(r.id) + '">' + (r.image ? '<img data-img="' + esc(r.image) + '" alt="">' : '<div class="gph">' + esc(String(r.title || '?').slice(0, 1)) + '</div>') + '<b>' + esc(r.title || 'Untitled') + '</b><div class="sub">' + C.dkb.sub(r) + '</div></div>'; }).join('');
    if (cur !== '__none') cards += '<button class="gcard dcnew" data-act="new" data-c="dkb" data-preset="' + esc(JSON.stringify({ cols: [cur] })) + '"><span>+</span>New entry here</button>';
    return h + (cards ? '<div class="gallery">' + cards + '</div>' : L.empty('Nothing here yet'));
  }
  var loose = rows.filter(function (r) { return !(r.cols || []).filter(function (n) { return names.indexOf(n) >= 0; }).length; });
  var tiles = names.map(function (n) { var rs = rows.filter(function (r) { return (r.cols || []).indexOf(n) >= 0; }); return '<button class="dcol" data-act="dcol" data-v="' + esc(n) + '">' + dcolMosaic(rs, n) + '<b>' + esc(n) + '</b><small>' + rs.length + ' ' + (rs.length === 1 ? 'entry' : 'entries') + '</small></button>'; }).join('');
  tiles += '<button class="dcol dcadd" data-act="dcadd"><div class="dcm"><i>+</i></div><b>New collection</b><small>' + (names.length ? 'group entries your way' : 'e.g. Packaging inspo, Type I love') + '</small></button>';
  // 23/12 Leia: drag a card onto a collection. Unsorted entries sit under the collections as draggable cards (laptop); phone uses "+ Add entries".
  var card = function (r) { return '<div class="gcard dkdrag" draggable="true" data-dk="' + esc(r.id) + '" data-act="open" data-c="dkb" data-id="' + esc(r.id) + '">' + (r.image ? '<img data-img="' + esc(r.image) + '" alt="" draggable="false">' : '<div class="gph">' + esc(String(r.title || '?').slice(0, 1)) + '</div>') + '<b>' + esc(r.title || 'Untitled') + '</b>' + (r.cat ? '<div class="sub">' + L.chip(r.cat) + '</div>' : '') + '</div>'; };
  // searching or filtering: list the matching entries themselves, not only smaller counts on the tiles
  if (st.q || Object.keys(st.f).some(function (k) { return st.f[k]; })) {
    return '<div class="dchead"><h3>Results</h3><span class="mut sm">' + rows.length + ' ' + (rows.length === 1 ? 'entry' : 'entries') + '</span></div><div class="gallery">' + rows.map(card).join('') + '</div>';
  }
  var h = '<div class="dcgrid">' + tiles + '</div>';
  if (loose.length) h += '<div class="dcloose"><div class="ch"><h3>Not in a collection</h3><span class="mut sm dchint">Drag a card onto a collection</span></div><div class="gallery">' + loose.map(card).join('') + '</div></div>';
  return h;
} };
(function () {
  // drag & drop entries onto collection tiles (desktop browsers; iOS Safari has no HTML drag here)
  var dragId = '';
  document.addEventListener('dragstart', function (e) { var c = e.target.closest && e.target.closest('[data-dk]'); if (!c) return; dragId = c.dataset.dk; c.classList.add('dragging'); try { e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'copy'; } catch (x) { } });
  document.addEventListener('dragend', function (e) { var c = e.target.closest && e.target.closest('[data-dk]'); if (c) c.classList.remove('dragging'); [].forEach.call(document.querySelectorAll('.dcol.over'), function (x) { x.classList.remove('over'); }); dragId = ''; });
  var tileOf = function (e) { var t = e.target.closest && e.target.closest('.dcol'); return t && dragId && (t.dataset.v || t.classList.contains('dcadd')) ? t : null; };
  document.addEventListener('dragover', function (e) { var t = tileOf(e); if (!t) return; e.preventDefault(); try { e.dataTransfer.dropEffect = 'copy'; } catch (x) { } if (!t.classList.contains('over')) { [].forEach.call(document.querySelectorAll('.dcol.over'), function (x) { x.classList.remove('over'); }); t.classList.add('over'); } });
  document.addEventListener('dragleave', function (e) { var t = e.target.closest && e.target.closest('.dcol'); if (t && !t.contains(e.relatedTarget)) t.classList.remove('over'); });
  document.addEventListener('drop', function (e) {
    var t = tileOf(e); if (!t) return; e.preventDefault(); var id = dragId; dragId = ''; t.classList.remove('over');
    if (t.classList.contains('dcadd')) { L.acts.dcadd(null, id); return; }
    dcAddTo(t.dataset.v, id);
  });
})();
function dcAddTo(name, id) {
  var r = L.get('dkb', id); if (!r || !name) return;
  var cs = (r.cols || []).slice(); if (cs.indexOf(name) >= 0) { L.flash('Already in ' + name); return; }
  cs.push(name); r.cols = cs; L.save('dkb', r, true); L.render(); L.flash('Added to ' + name);
}
L.acts.dcol = function (el) { L.vs.dkb.col = el.dataset.v; L.render(); window.scrollTo(0, 0); };
L.acts.dcadd = function (el, dropId) {
  var m = L.modal('<h2>New collection</h2><input id="dcn" maxlength="40" placeholder="Collection name"><div class="row mt"><span class="grow"></span><button class="btn ghost" id="dcx">Cancel</button><button class="btn" id="dcs">Create</button></div>');
  var inp = m.el.querySelector('#dcn'); inp.focus();
  var go = function () { var n = inp.value.trim(); if (!n) return inp.focus(); var ns = L.dcols(); if (ns.indexOf(n) < 0) ns.push(n); L.saveSettings({ dcols: ns }); m.close(); if (typeof dropId === 'string' && dropId) { dcAddTo(n, dropId); return; } L.vs.dkb.col = n; L.render(); L.acts.dcpick(); };
  m.el.querySelector('#dcs').onclick = go; m.el.querySelector('#dcx').onclick = m.close;
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
};
L.acts.dcpick = function () {
  var cur = L.vs.dkb.col, all = L.all('dkb').sort(function (a, b) { return String(a.title || '').localeCompare(String(b.title || '')); });
  if (!all.length) { L.flash('Add an entry first'); return; }
  var m = L.modal('<h2>Add to ' + esc(cur) + '</h2><p class="mut sm">Tick the entries that belong here. An entry can be in more than one collection.</p><div class="dcpick">' + all.map(function (r) { var on = (r.cols || []).indexOf(cur) >= 0; return '<label class="dcpi"><input type="checkbox" value="' + esc(r.id) + '"' + (on ? ' checked' : '') + '>' + (r.image ? '<img data-img="' + esc(r.image) + '" alt="">' : '<span class="dcph">' + esc(String(r.title || '?').slice(0, 1)) + '</span>') + '<b>' + esc(r.title || 'Untitled') + '</b></label>'; }).join('') + '</div><div class="row mt"><span class="grow"></span><button class="btn ghost" id="dpx">Cancel</button><button class="btn" id="dps">Done</button></div>', { wide: true });
  m.el.querySelector('#dpx').onclick = m.close;
  m.el.querySelector('#dps').onclick = function () {
    [].forEach.call(m.el.querySelectorAll('.dcpick input'), function (x) {
      var r = L.get('dkb', x.value); if (!r) return; var cs = (r.cols || []).slice(), i = cs.indexOf(cur);
      if (x.checked && i < 0) cs.push(cur); else if (!x.checked && i >= 0) cs.splice(i, 1); else return;
      r.cols = cs; L.save('dkb', r, true);
    });
    m.close(); L.render();
  };
};
L.acts.dcren = function () {
  var cur = L.vs.dkb.col;
  var m = L.modal('<h2>Collection</h2><label class="fld"><span>Name</span><input id="dcr" maxlength="40" value="' + esc(cur) + '"></label><div class="fld mt"><span>Cover picture</span><div class="dccov"></div></div><div class="row mt"><button class="btn ghost sm" id="dcd">Delete collection</button><span class="grow"></span><button class="btn ghost" id="drx">Cancel</button><button class="btn" id="drs">Save</button></div><p class="mut sm mt">Deleting keeps the entries; they just leave this collection.</p>');
  var cov = dcovs()[cur] || '', box = m.el.querySelector('.dccov');
  var paint = function () {
    box.innerHTML = (cov ? '<img data-img="' + esc(cov) + '" alt="">' : '') + '<label class="btn ghost sm">' + (cov ? 'Change' : 'Add picture') + '<input type="file" accept="image/*" hidden></label>' + (cov ? '<button type="button" class="btn ghost sm" data-rm>Remove</button>' : '');
    L.loadImgs(box);
    var f = box.querySelector('input'); f.onchange = function () { if (f.files[0]) L.shrink(f.files[0], 800, 0.8).then(function (d) { cov = L.saveImg(d); paint(); }).catch(function () { L.flash('Could not read that image'); }); };
    var rm = box.querySelector('[data-rm]'); if (rm) rm.onclick = function () { cov = ''; paint(); };
  };
  paint();
  m.el.querySelector('#drx').onclick = m.close;
  m.el.querySelector('#drs').onclick = function () {
    var n = m.el.querySelector('#dcr').value.trim() || cur, cv = dcovs();
    if (n !== cur) delete cv[cur];
    if (cov) cv[n] = cov; else if (n === cur) delete cv[n];
    if (n === cur) { L.saveSettings({ dcovs: cv }); m.close(); L.render(); return; }
    var ns = L.dcols().map(function (x) { return x === cur ? n : x; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    L.all('dkb').forEach(function (r) { var i = (r.cols || []).indexOf(cur); if (i >= 0) { r.cols = r.cols.slice(); r.cols[i] = n; r.cols = r.cols.filter(function (x, j, a) { return a.indexOf(x) === j; }); L.save('dkb', r, true); } });
    L.saveSettings({ dcols: ns, dcovs: cv }); L.vs.dkb.col = n; m.close(); L.render();
  };
  m.el.querySelector('#dcd').onclick = function () {
    m.close();
    L.confirm('Delete the collection "' + cur + '"? Its entries stay in Design knowledge.', function () {
      L.all('dkb').forEach(function (r) { var i = (r.cols || []).indexOf(cur); if (i >= 0) { r.cols = r.cols.filter(function (x) { return x !== cur; }); L.save('dkb', r, true); } });
      var cv = dcovs(); delete cv[cur];
      L.saveSettings({ dcols: L.dcols().filter(function (x) { return x !== cur; }), dcovs: cv }); L.vs.dkb.col = ''; L.render();
    });
  };
};


/* ===== Life admin ===== */
SCREENS.admin = function (tab) {
  if (tab === 'upcoming') {
    var subs = L.all('subs').filter(function (x) { return x.status !== 'Cancelled'; }), mo = L.sum(subs, function (x) { return C.subs.monthly(x); });
    var exp = L.all('adocs').filter(function (x) { return x.expiry && x.expiry < L.addDays(L.today(), 90); });
    var h = '<div class="cols2"><section class="card"><div class="ch"><h3>Next 60 days</h3></div>' + upcomingHtml(upcoming(60).filter(function (x) { return ['Renewal', 'Document', 'Appointment', 'Deadline', 'Birthday', 'Anniversary', 'Other', 'Date', 'Debt'].indexOf(x.kind) >= 0; })) + '</section>';
    h += '<section class="card"><div class="ch"><h3>Subscriptions</h3></div><div class="stats"><div><small>Active</small><b>' + subs.length + '</b></div><div><small>Per month</small><b>' + L.money(mo) + '</b></div><div><small>Per year</small><b>' + L.money(mo * 12) + '</b></div></div>' + (exp.length ? '<h4 class="gh warn">Documents expiring within 90 days</h4><div class="mini">' + exp.map(function (x) { return L.miniRow('adocs', x); }).join('') + '</div>' : '') + '</section></div>';
    return h;
  }
  if (tab === 'subs') return L.collView('subs', 'subs', {});
  if (tab === 'adocs') return L.collView('adocs', 'adocs', { groupBy: 'cat' });
  if (tab === 'dates') return L.collView('dates', 'dates', {});
  if (tab === 'pinfo') return '<p class="warn">Do not store passwords, 2FA codes or recovery keys here. Use a password manager and paste only a link to the vault item.</p>' + L.collView('pinfo', 'pinfo', { groupBy: 'cat' });
};

/* ===== Hobbies ===== */
SCREENS.hobby = function (tab) {
  if (tab === 'reading') {
    var b = L.all('books'), y = String(new Date().getFullYear()), readY = b.filter(function (x) { return x.status === 'Read' && String(x.end).slice(0, 4) === y; });
    var cur = b.filter(function (x) { return x.status === 'Reading'; });
    var h = '<section class="card"><div class="stats"><div><small>Reading now</small><b>' + cur.length + '</b></div><div><small>Read in ' + y + '</small><b>' + readY.length + '</b></div><div><small>Wishlist</small><b>' + b.filter(function (x) { return x.status === 'Wishlist'; }).length + '</b></div></div>';
    h += cur.map(function (x) { return '<div class="readnow" data-act="open" data-c="books" data-id="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span class="grow">' + L.bar(L.prog('books', x)) + '</span><small>' + L.prog('books', x) + '%</small><button class="btn ghost sm" data-act="pg" data-id="' + esc(x.id) + '">Update page</button></div>'; }).join('') + '</section>';
    return h + L.collView('books', 'books', {});
  }
  if (tab === 'events') return L.collView('hevents', 'hevents', {});
  if (tab === 'hobbies') return '<p class="lead">Some things are just for fun. No KPIs required.</p>' + L.collView('hobbies', 'hobbies', {});
};
L.acts.pg = function (el, e) {
  e.stopPropagation(); var b = L.get('books', el.dataset.id); if (!b) return;
  var m = L.modal('<h3>' + esc(b.name) + '</h3><label class="fld"><span>Current page' + (b.pages ? ' (of ' + b.pages + ')' : '') + '</span><input id="pgv" type="number" inputmode="numeric" value="' + esc(b.page || '') + '"></label><div class="row end mt"><button class="btn" id="pgok">Save</button></div>');
  var go = function () { b.page = +m.el.querySelector('#pgv').value || 0; if (b.pages && b.page >= b.pages) { b.status = 'Read'; b.end = L.today(); L.flash('Finished! Add a rating and takeaways.'); } L.save('books', b); m.close(); };
  m.el.querySelector('#pgok').onclick = go; m.el.querySelector('#pgv').addEventListener('keydown', function (e2) { if (e2.key === 'Enter') go(); });
};

/* ===== Study ===== */
SCREENS.notes = function () { return L.collView('jots', 'jots', { addLabel: 'Note' }); };
/* ===== Study (24/12 Leia: "xóa hệ thống này" → timetable + study time + modules per subject; old courses data kept, unused) ===== */
function stMig() {
  var st = L.settings(); if (st.studyMig) return;
  L.all('courses').forEach(function (c) {
    var sj = L.save('subjects', { name: c.name, color: 'Sky', note: c.overview || '' }, true);
    L.all('lessons').filter(function (x) { return x.course === c.id; }).forEach(function (x) { L.save('smods', { name: x.name, subject: sj.id, done: !!x.done }, true); });
  });
  L.saveSettings({ studyMig: true });
}
function stMin(t) { var a = String(t || '0:0').split(':'); return (+a[0] || 0) * 60 + (+a[1] || 0); }
/* 26/12: start–end of a session; end = start + minutes */
function stRange(x) { var st = x.start; if (!st && x.from) { var d = new Date(x.from); if (!isNaN(d)) st = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); } if (!st || !/^\d{1,2}:\d{2}/.test(st)) return ''; var p = st.split(':'), a = (+p[0]) * 60 + (+p[1]), b = (a + Math.round(+x.mins || 0)) % 1440; var f = function (n) { return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + n % 60).slice(-2); }; return f(a) + '–' + f(b); }
function stWhen(x) { var r = stRange(x); return L.fdate(x.date) + (r ? ' · ' + r : '') + ' · ' + stDur(x.mins); }
function stDur(m) { m = Math.round(m || 0); var h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? ' ' + r + 'm' : '') : r + 'm'; }
function stSubj(id) { return L.get('subjects', id) || { name: 'Focus', color: 'Sky' }; }
/* 26/12 Leia: Study → Focus (work, study, personal). Areas of type Study keep "modules"; others call them "steps" */
function stKind(s) { return (s && s.kind) || 'Study'; }
function stUnit(s) { return stKind(s) === 'Study' ? 'module' : 'step'; }
function stToday() { var d = L.today(); return L.sum(L.all('studylog').filter(function (x) { return x.date === d; }), function (x) { return +x.mins || 0; }); }
/* 26/12: Pomodoro was tried and removed the same day (Leia: just track time). Kept only so a round started before the removal still ends cleanly. stimer = { s, t, p: focus mins } while focusing; after the round it becomes { s, brk: true, t: break start, b: break mins, n: rounds done } */
function stLeft(t) { var len = (t.brk ? t.b : t.p) * 60; return len - Math.floor((Date.now() - new Date(t.t).getTime()) / 1000); }
function stMMSS(sec) { sec = Math.max(0, sec); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
function stCdAttr(t) { return (t.p || t.brk) ? ' data-cd="1"' : ''; }
function stShow(t) { return (t.p || t.brk) ? stMMSS(stLeft(t)) : stClock(t.t); }
function stHM(iso) { var d = new Date(iso); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function stSave(t, m) { var dup = L.all('studylog').some(function (x) { return x.from === t.t; }); if (dup) return false; L.save('studylog', { subject: t.s, date: L.today(), start: stHM(t.t), mins: m, from: t.t, id: 'st-' + String(t.t).replace(/[^0-9]/g, '') }, true); return true; }
function stPing(title, body) { try { if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, { body: body, icon: 'icon-192.png', tag: 'focus' }); }); } catch (e) {} }
/* called every second: ends a Pomodoro round or break even if the app was closed meanwhile */
function stTick() {
  var t = stTimer(); if (!t || (!t.p && !t.brk) || stLeft(t) > 0) return false;
  if (t.brk) { L.saveSettings({ stimer: { s: t.s, done: true, n: t.n } }); stPing('Break is over', 'Ready for the next round?'); return true; }
  var n = (t.n || 0) + 1, b = n % 4 ? 5 : 15, end = new Date(new Date(t.t).getTime() + t.p * 60000).toISOString();
  stSave(t, t.p); L.saveSettings({ stimer: { s: t.s, brk: true, t: end, b: b, n: n } });
  stPing('Round ' + n + ' done', t.p + ' min saved. Take ' + b + ' min off.'); L.flash(t.p + 'm saved · break ' + b + 'm'); return true;
}
function stName(s) { return (s.icon ? s.icon + ' ' : '') + esc(s.name); }
function stMins(id, from, to) { return L.sum(L.all('studylog').filter(function (x) { return x.subject === id && (!from || x.date >= from) && (!to || x.date <= to); }), function (x) { return +x.mins || 0; }); }
function stClock(t) { var s = Math.max(0, Math.floor((Date.now() - new Date(t).getTime()) / 1000)); return Math.floor(s / 3600) + ':' + ('0' + Math.floor(s / 60) % 60).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
function stTimer() { var t = L.settings().stimer; return t && t.s && (t.t || t.done) ? t : null; }
function stTimerCard(subs) {
  var t = stTimer(), td = stToday(), tdl = td ? '<span class="sttoday">Today ' + stDur(td) + '</span>' : '';
  if (t) { var s = stSubj(t.s), st = ' style="--stc:' + L.hc(s.color).sw + '"';
    if (t.done) return '<section class="card sttimer on"' + st + '><div><small>Break is over · ' + t.n + ' round' + (t.n > 1 ? 's' : '') + ' done</small><h3>' + stName(s) + '</h3></div>' + tdl + '<button class="btn" data-act="stnext">Next round</button><button class="btn ghost sm" data-act="stcancel">Finish</button></section>';
    if (t.brk) return '<section class="card sttimer on brk"' + st + '><div><small>Break · round ' + t.n + ' saved</small><h3>' + stName(s) + '</h3></div><b class="stclock" data-t="' + esc(t.t) + '" data-cd="1">' + stShow(t) + '</b><button class="btn" data-act="stnext">Skip break</button><button class="btn ghost sm" data-act="stcancel">Finish</button></section>';
    return '<section class="card sttimer on"' + st + '><div><small>' + (t.p ? 'Focus round ' + ((t.n || 0) + 1) + ' · ' + t.p + ' min' : 'Focusing now') + '</small><h3>' + stName(s) + '</h3></div><b class="stclock" data-t="' + esc(t.t) + '"' + stCdAttr(t) + '>' + stShow(t) + '</b><button class="btn" data-act="ststop">Stop & save</button><button class="btn ghost sm" data-act="stcancel">Discard</button></section>'; }
  if (!subs.length) return '<section class="card sttimer"><div><h3>Add your first focus area</h3><p class="mut sm">A project, a job or a subject. Then time your focus on it.</p></div><button class="btn" data-act="new" data-c="subjects">+ Area</button></section>';
  return '<section class="card sttimer"><div><small>Start focusing</small><div class="stpick">' + subs.map(function (s) { return '<button class="stgo" data-act="ststart" data-id="' + esc(s.id) + '" style="--stc:' + L.hc(s.color).sw + '"><i></i>' + stName(s) + '</button>'; }).join('') + '</div></div>' + tdl + '<button class="btn ghost sm" data-act="new" data-c="studylog">+ Log time</button></section>';
}
function stWeek(subs) {
  var mon = L.monday(), sun = L.addDays(mon, 6), rows = subs.map(function (s) { return [s, stMins(s.id, mon, sun)]; }), mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([60]));
  if (!subs.length) return '';
  return '<section class="card stwk"><div class="ch"><h3>Focus time this week</h3></div>' + rows.map(function (r) { var op = L.vs.stOpen === r[0].id, ss = L.all('studylog').filter(function (x) { return x.subject === r[0].id && x.date >= mon && x.date <= sun; }).sort(C.studylog.sort);
    return '<div class="stbar' + (op ? ' open' : '') + '" data-act="stexp" data-id="' + esc(r[0].id) + '" role="button" aria-expanded="' + op + '"><span>' + stName(r[0]) + '</span><div class="sttrack"><i style="width:' + Math.round(r[1] / mx * 100) + '%;background:' + L.hc(r[0].color).sw + '"></i></div><b>' + (r[1] ? stDur(r[1]) : '–') + '</b><em class="stchev">›</em></div>' +
      (op ? '<div class="stsess">' + (ss.length ? ss.map(function (x) { return '<div class="stses"><a data-act="open" data-c="studylog" data-id="' + esc(x.id) + '">' + stWhen(x) + (x.note ? ' · ' + esc(x.note) : '') + '</a><button class="btn ghost sm" data-act="open" data-c="studylog" data-id="' + esc(x.id) + '">Edit</button><button class="t3x" data-act="stdel" data-id="' + esc(x.id) + '" title="Delete" aria-label="Delete session">×</button></div>'; }).join('') : '<p class="mut sm">No sessions this week.</p>') + '</div>' : ''); }).join('') + '</section>';
}
function stGrid(slots) {
  var t0 = 8 * 60, t1 = 21 * 60, PX = 0.7, td = (new Date().getDay() + 6) % 7;
  slots.forEach(function (x) { t0 = Math.min(t0, Math.floor(stMin(x.start) / 60) * 60); t1 = Math.max(t1, Math.ceil(stMin(x.end) / 60) * 60); });
  var hrs = ''; for (var m = t0; m < t1; m += 60) hrs += '<div class="tth" style="top:' + (m - t0) * PX + 'px">' + (m / 60) + ':00</div>';
  var h = '<div class="ttgrid" style="--tth:' + (t1 - t0) * PX + 'px"><div class="ttcol tthours"><div class="ttd"></div><div class="ttbody">' + hrs + '</div></div>';
  L.DOW.forEach(function (d, i) {
    h += '<div class="ttcol' + (i === td ? ' today' : '') + '"><div class="ttd">' + d + '</div><div class="ttbody" data-act="ttadd" data-day="' + d + '" data-t0="' + t0 + '">';
    slots.filter(function (x) { return x.day === d; }).forEach(function (x) { var s = stSubj(x.subject), c = L.hc(s.color), a = stMin(x.start), b = Math.max(stMin(x.end), a + 20);
      h += '<div class="ttb" data-act="open" data-c="slots" data-id="' + esc(x.id) + '" style="top:' + (a - t0) * PX + 'px;height:' + (b - a) * PX + 'px;background:' + c.tint + ';border-color:' + c.sw + '"><b>' + stName(s) + '</b><small>' + esc(x.start) + '–' + esc(x.end) + (x.place ? ' · ' + esc(x.place) : '') + '</small></div>'; });
    h += '</div></div>';
  });
  h += '</div>';
  /* phone: day list */
  var ls = '<div class="ttlist">' + L.DOW.map(function (d, i) { var xs = slots.filter(function (x) { return x.day === d; }); if (!xs.length) return ''; return '<div class="ttday' + (i === td ? ' today' : '') + '"><h4>' + d + '</h4>' + xs.map(function (x) { var s = stSubj(x.subject); return '<div class="ttrow" data-act="open" data-c="slots" data-id="' + esc(x.id) + '" style="border-color:' + L.hc(s.color).sw + '"><span class="tdtime">' + esc(x.start) + '<br>' + esc(x.end) + '</span><b>' + stName(s) + '</b>' + (x.place ? '<small>' + esc(x.place) + '</small>' : '') + '</div>'; }).join('') + '</div>'; }).join('') + '</div>';
  return h + ls;
}
function stSubjCard(s) {
  var ms = L.all('smods').filter(function (x) { return x.subject === s.id; }).sort(C.smods.sort), dn = ms.filter(function (x) { return x.done; }).length, mon = L.monday();
  var wk = stMins(s.id, mon, L.addDays(mon, 6)), tot = stMins(s.id);
  var h = '<section class="card stsub" style="--stc:' + L.hc(s.color).sw + '"><div class="ch"><h3>' + stName(s) + '</h3><button class="btn ghost sm" data-act="open" data-c="subjects" data-id="' + esc(s.id) + '">Edit</button></div>';
  h += '<p class="mut sm">' + (tot ? stDur(wk) + ' this week · ' + stDur(tot) + ' in total' : 'No focus time yet') + '</p>';
  if (ms.length) h += '<div class="stprog">' + L.bar(Math.round(dn / ms.length * 100)) + '</div>';
  h += '<ul class="stmods">' + ms.map(function (x) { return '<li class="' + (x.done ? 'done' : '') + '"><input type="checkbox" data-act="smtick" data-id="' + esc(x.id) + '"' + (x.done ? ' checked' : '') + ' aria-label="Done"><span data-act="open" data-c="smods" data-id="' + esc(x.id) + '">' + esc(x.name) + '</span></li>'; }).join('') + '</ul>';
  h += '<input class="qin smadd" data-sub="' + esc(s.id) + '" placeholder="+ Add a ' + stUnit(s) + '" aria-label="Add a ' + stUnit(s) + '">';
  return h + '</section>';
}
function fcMig() { /* 26/12: areas made before Focus get a type; work-like names become Work */
  if (L.settings().focusMig) return;
  L.all('subjects').forEach(function (x) { if (!x.kind) { x.kind = /freelanc|work|client|job|project|dự án|việc/i.test(x.name || '') ? 'Work' : 'Study'; L.save('subjects', x); } });
  L.saveSettings({ focusMig: true });
}
SCREENS.study = function (tab) {
  stMig(); fcMig();
  var subs = L.all('subjects').sort(C.subjects.sort);
  if (tab === 'subjects') {
    var h = '<div class="row end mb"><button class="btn" data-act="new" data-c="subjects">+ Area</button></div>';
    h += subs.length ? '<div class="stsubs">' + subs.map(stSubjCard).join('') + '</div>' : '';
    var lg = L.all('studylog').sort(C.studylog.sort).slice(0, 12);
    if (lg.length) h += '<section class="card mt"><div class="ch"><h3>Recent sessions</h3><button class="btn ghost sm" data-act="new" data-c="studylog">+ Log time</button></div>' + lg.map(function (x) { var s = stSubj(x.subject); return '<div class="mrow stses"><span class="stdot" style="background:' + L.hc(s.color).sw + '"></span><a data-act="open" data-c="studylog" data-id="' + esc(x.id) + '">' + stName(s) + (x.note ? ' <span class="mut sm">· ' + esc(x.note) + '</span>' : '') + '</a><span class="sub">' + stWhen(x) + '</span><button class="btn ghost sm" data-act="open" data-c="studylog" data-id="' + esc(x.id) + '">Edit</button><button class="t3x" data-act="stdel" data-id="' + esc(x.id) + '" title="Delete" aria-label="Delete session">×</button></div>'; }).join('') + '</section>';
    return h;
  }
  var slots = L.all('slots').sort(C.slots.sort);
  var hasStudy = subs.some(function (s) { return stKind(s) === 'Study'; });
  var g = stTimerCard(subs) + stWeek(subs);
  if (slots.length) g += '<section class="card ttcard"><div class="ch"><h3>Timetable</h3><button class="btn ghost sm" data-act="new" data-c="slots">+ Class</button></div>' + stGrid(slots) + '</section>';
  else if (hasStudy) g += '<div class="row end"><button class="btn ghost sm" data-act="new" data-c="slots">+ Class timetable</button></div>';
  return g;
};
L.acts.ttadd = function (el, e) {
  if (e.target !== el || !L.all('subjects').length) return;
  var r = el.getBoundingClientRect(), m = +el.dataset.t0 + Math.floor((e.clientY - r.top) / 0.7 / 30) * 30, f = function (x) { x = Math.min(x, 23 * 60 + 30); return ('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + x % 60).slice(-2); };
  L.form('slots', null, { day: el.dataset.day, start: f(m), end: f(m + 60) });
};
L.acts.stexp = function (el) { L.vs.stOpen = L.vs.stOpen === el.dataset.id ? '' : el.dataset.id; L.render(); };
L.acts.stdel = function (el, e) { e.stopPropagation(); var r = L.get('studylog', el.dataset.id); if (!r) return; L.confirm('Delete this ' + stDur(r.mins) + ' session?', function () { L.del('studylog', r.id); L.flash('Deleted'); }); };
L.acts.ststart = function (el) { L.saveSettings({ stimer: { s: el.dataset.id, t: new Date().toISOString() } }); L.render(); };
L.acts.stnext = function () { var t = stTimer(); if (!t) return; L.saveSettings({ stimer: { s: t.s, t: new Date().toISOString(), p: 25, n: t.n || 0 } }); L.render(); };
L.acts.stcancel = function () { L.saveSettings({ stimer: null }); L.render(); };
L.acts.ststop = function () { var t = stTimer(); if (!t || !t.t || t.brk) return; var m = Math.max(1, Math.round((Date.now() - new Date(t.t).getTime()) / 60000)); if (t.p) m = Math.min(m, t.p); L.saveSettings({ stimer: null }); /* 26/12: one session per timer start, even if Stop is pressed twice or on two devices */ if (stSave(t, m)) L.flash(stDur(m) + ' saved'); L.render(); };
L.acts.smtick = function (el, e) { e.stopPropagation(); var r = L.get('smods', el.dataset.id); if (r) { r.done = el.checked; L.save('smods', r); } };
document.addEventListener('keydown', function (e) { var t = e.target; if (e.key !== 'Enter' || !t.classList || !t.classList.contains('smadd') || !t.value.trim()) return; L.save('smods', { name: t.value.trim(), subject: t.dataset.sub }); var n = document.querySelector('.smadd[data-sub="' + t.dataset.sub + '"]'); if (n) n.focus(); });
setInterval(function () { if (stTick()) { if (L.render) L.render(); return; } var t = stTimer(), c = document.querySelectorAll('.stclock[data-t]'); for (var i = 0; i < c.length; i++) c[i].textContent = c[i].dataset.cd && t ? stShow(t) : stClock(c[i].dataset.t); }, 1000);

/* ===== Travel ===== */
SCREENS.travel = function (tab) {
  if (tab === 'wish') return L.collView('dest', 'dest', {});
  var tr = L.all('trips'), next = tr.filter(function (x) { return x.start >= L.today() && x.status !== 'Cancelled'; }).sort(function (a, b) { return a.start.localeCompare(b.start); })[0];
  var h = next ? '<section class="card nudge"><div class="stamp">✈</div><div><h3>' + esc(next.name) + '</h3><p>' + L.fdate(next.start) + ' · ' + L.rel(next.start) + (next.budget ? ' · budget ' + L.money(next.budget) : '') + '</p></div></section>' : '';
  h += L.collView('trips', 'trips', { groupBy: 'status' });
  return h + '<p class="mut sm mt">Open a trip to plan the itinerary day by day. Expenses linked to a trip roll up into its actual spend.</p>';
};
C.trips.open = function (r) {
  var its = L.all('itin').filter(function (x) { return x.trip === r.id; }).sort(C.itin.sort), actual = C.trips.actual(r), est = L.sum(its, function (x) { return x.cost; });
  var days = {}; its.forEach(function (x) { (days[x.date] = days[x.date] || []).push(x); });
  var m = L.form('trips', r);
  var box = document.createElement('div'); box.className = 'tripx';
  box.innerHTML = '<div class="stats"><div><small>Budget</small><b>' + L.money(r.budget) + '</b></div><div><small>Itinerary cost</small><b>' + L.money(est) + '</b></div><div><small>Actually spent</small><b>' + L.money(actual) + '</b></div></div>' + (its.length ? '<h4>Itinerary</h4>' + Object.keys(days).sort().map(function (d) { return '<div class="itday"><b>' + L.fdate(d) + '</b>' + days[d].map(function (x) { return L.miniRow('itin', x); }).join('') + '</div>'; }).join('') : '');
  m.el.insertBefore(box, m.el.querySelector('.linked'));
};

/* ===== Journal ===== */
SCREENS.journal = function (tab) {
  if (tab === 'write') {
    var t = L.today(), j = L.all('journal').filter(function (x) { return x.date === t; })[0];
    var streak = 0; for (var d = (j ? t : L.addDays(t, -1)); L.all('journal').some(function (x) { return x.date === d; }); d = L.addDays(d, -1)) streak++;
    var h = '<section class="card jhero"><div><p class="date">' + L.fdate(t) + '</p><h2>Dear diary,</h2><p class="sm">' + (streak ? streak + '-day streak. ' : '') + 'Write as little or as much as you like.</p></div><button class="btn" data-act="journal" data-d="' + t + '">' + (j ? 'Continue today\'s entry' : 'Start today\'s entry') + '</button></section>';
    var prompts = ['What went well today?', 'What could have been better?', 'What did I learn?', 'What am I grateful for?', 'What is on my mind right now?', 'What do I want to improve?'];
    h += '<section class="card"><div class="ch"><h3>Prompt of the day</h3></div><p class="quote">' + prompts[new Date().getDate() % prompts.length] + '</p></section>';
    var recent = L.all('journal').sort(C.journal.sort).slice(0, 5);
    if (recent.length) h += '<h3 class="sh mt2">Recent</h3><div class="list">' + recent.map(function (r) { return L.cardHtml('journal', r); }).join('') + '</div>';
    return h;
  }
  if (tab === 'archive') return L.collView('jarch', 'journal', { views: ['list', 'calendar'], addLabel: 'Entry' });
  if (tab === 'reflect') {
    var st = L.vs.jr = L.vs.jr || { mk: L.monthKey() }, mk = st.mk;
    var es = L.all('journal').filter(function (x) { return String(x.date).slice(0, 7) === mk; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    var mood = es.filter(function (x) { return x.mood; });
    var h2 = '<div class="daynav"><button class="btn ghost sm" data-act="jrm" data-n="-1">‹</button><b>' + L.fmonth(mk) + '</b><button class="btn ghost sm" data-act="jrm" data-n="1">›</button></div>';
    h2 += '<section class="card"><div class="stats"><div><small>Entries</small><b>' + es.length + '</b></div><div><small>Avg mood</small><b>' + (mood.length ? (L.sum(mood, function (x) { return x.mood; }) / mood.length).toFixed(1) : '—') + '</b></div></div>' + (mood.length > 1 ? L.lineChart(mood.map(function (x) { return { x: x.date, y: x.mood }; })) : '') + '</section>';
    var sec = function (k, title) { var xs = es.filter(function (x) { return x[k]; }); return xs.length ? '<section class="card"><div class="ch"><h3>' + title + '</h3></div>' + xs.map(function (x) { return '<p class="refl"><small>' + L.dm(x.date) + '</small> ' + esc(x[k]) + '</p>'; }).join('') + '</section>' : ''; };
    if (es.length) h2 += '<section class="card"><div class="ch"><h3>Pages this month</h3></div><div class="list">' + es.slice().reverse().map(function (r) { return L.cardHtml('journal', r); }).join('') + '</div></section>';
    if (!es.length) h2 += L.empty('No entries this month');
    var wks = L.all('reviews').filter(function (r) { return r.id.slice(0, 2) === 'W-' && r.id.slice(2, 9) === mk; });
    if (wks.length) h2 += '<section class="card"><div class="ch"><h3>Weekly reviews</h3></div>' + wks.map(function (r) { return '<p class="refl"><a href="#/plan/review/' + r.id + '">Week of ' + L.dm(r.id.slice(2)) + '</a> ' + esc(r.wins || '') + '</p>'; }).join('') + '</section>';
    return h2;
  }
};
L.acts.jrm = function (el) { var st = L.vs.jr; var d = new Date(+st.mk.slice(0, 4), +st.mk.slice(5) - 1 + (+el.dataset.n), 1); st.mk = L.monthKey(L.ymd(d)); L.render(); };

/* ===== Settings ===== */
/* ===== Push reminders (24/12 Leia: "làm luôn"). Server: supabase/functions/lifeos-push + push-setup.sql ===== */
var PUSH_DEF = { brief: true, morning: '08:00', events: true, lead: 15, tasks: true, classes: true, habits: true };
function pushCfg() { return Object.assign({}, PUSH_DEF, L.settings().push || {}); }
function b64u(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function pushFn(body) { var sb = L.sbc && L.sbc(); if (!sb) return Promise.reject(new Error('Not signed in')); return sb.functions.invoke('lifeos-push', { body: body }).then(function (r) { if (r.error) throw r.error; return r.data; }); }
function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function pushState() { var el = document.getElementById('pushS'); if (!el) return;
  if (!pushSupported()) { el.innerHTML = /iPhone|iPad/.test(navigator.userAgent) ? 'On iPhone, open the app from your <b>Home Screen</b> icon first (Safari → Share → Add to Home Screen), then turn reminders on there.' : 'This browser cannot get notifications.'; return; }
  navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
    el.innerHTML = s ? '<b>On</b> for this device.' : (Notification.permission === 'denied' ? 'Notifications are blocked for this app. Allow them in the device settings, then try again.' : 'Off on this device.');
    var b = document.getElementById('pushBtns'); if (b) b.innerHTML = s ? '<button class="btn ghost sm" data-act="pushtest">Send a test</button><button class="btn ghost sm" data-act="pushoff">Turn off here</button>' : '<button class="btn" data-act="pushon">Turn on reminders</button>';
  });
}
L.acts.pushon = function (el) {
  if (!pushSupported()) return pushState();
  el.disabled = true;
  Notification.requestPermission().then(function (p) {
    if (p !== 'granted') throw new Error('Notifications were not allowed');
    return Promise.all([navigator.serviceWorker.ready, pushFn({ action: 'key' })]);
  }).then(function (a) {
    return a[0].pushManager.getSubscription().then(function (old) { return old || a[0].pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(a[1].key) }); });
  }).then(function (sub) {
    var tz = 'Asia/Bangkok'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (x) { }
    return pushFn({ action: 'subscribe', sub: sub.toJSON(), tz: tz });
  }).then(function () { L.flash('Reminders on'); pushState(); }, function (e) { el.disabled = false; L.flash(/Function|fetch|404/i.test(String(e && e.message)) ? 'Reminder server is not set up yet' : String(e && e.message || e)); });
};
L.acts.pushoff = function () { navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) { if (!s) return; var ep = s.endpoint; return s.unsubscribe().then(function () { return pushFn({ action: 'unsubscribe', endpoint: ep }).catch(function () { }); }); }).then(function () { L.flash('Reminders off on this device'); pushState(); }); };
L.acts.pushtest = function () { pushFn({ action: 'test' }).then(function (r) { L.flash(r && r.sent ? 'Test sent' : 'No device got it. Turn reminders on again.'); }, function (e) { L.flash(String(e && e.message || e)); }); };
document.addEventListener('change', function (e) { var t = e.target; if (!t.dataset || !t.dataset.push) return; var p = pushCfg(); p[t.dataset.push] = t.type === 'checkbox' ? t.checked : (t.dataset.push === 'lead' ? +t.value : t.value); L.saveSettings({ push: p }); });
function pushCard() {
  var p = pushCfg(), ck = function (k) { return p[k] ? ' checked' : ''; };
  var h = '<section class="card pushc"><div class="ch"><h3>Reminders</h3></div><p class="sm" id="pushS">Checking…</p><div class="row wrap mt" id="pushBtns"></div>';
  h += '<div class="pushl"><label class="tick"><input type="checkbox" data-push="brief"' + ck('brief') + '><span>Morning brief: today\'s events and tasks due</span></label><input type="time" data-push="morning" value="' + esc(p.morning) + '" aria-label="Morning brief time"></div>';
  h += '<div class="pushl"><label class="tick"><input type="checkbox" data-push="events"' + ck('events') + '><span>Events with a time</span></label><select data-push="lead" aria-label="How early">' + [5, 10, 15, 30, 60].map(function (m) { return '<option value="' + m + '"' + (+p.lead === m ? ' selected' : '') + '>' + m + ' min before</option>'; }).join('') + '</select></div>';
  h += '<div class="pushl"><label class="tick"><input type="checkbox" data-push="tasks"' + ck('tasks') + '><span>Tasks, at the time set on each task</span></label></div>';
  h += '<div class="pushl"><label class="tick"><input type="checkbox" data-push="classes"' + ck('classes') + '><span>Study classes, 10 min before</span></label></div>';
  h += '<div class="pushl"><label class="tick"><input type="checkbox" data-push="habits"' + ck('habits') + '><span>Habits, at the time set on each habit</span></label><a class="more" href="#/plan/habits">Habits →</a></div>';
  return h + '</section>';
}
SCREENS.settings = function () {
  var s = L.settings(), wo = widgetOrder();
  setTimeout(pushState, 0);
  var h = pushCard() + '<section class="card"><div class="ch"><h3>Dashboard widgets</h3></div><p class="mut sm">Show, hide and reorder.</p><div class="wlist">' + wo.map(function (w, i) { var name = (WIDGETS.filter(function (x) { return x[0] === w.k; })[0] || [])[1]; return '<div class="mrow"><label class="tick"><input type="checkbox" data-act="wtog" data-i="' + i + '"' + (w.on ? ' checked' : '') + '><span>' + esc(name) + '</span></label><span class="grow"></span><button class="btn ghost sm" data-act="wmv" data-i="' + i + '" data-d="-1"' + (i ? '' : ' disabled') + '>↑</button><button class="btn ghost sm" data-act="wmv" data-i="' + i + '" data-d="1"' + (i < wo.length - 1 ? '' : ' disabled') + '>↓</button></div>'; }).join('') + '</div></section>';
  h += '<section class="card"><div class="ch"><h3>Currency</h3></div><p class="mut sm">Everything is totalled in VND. If you log something in USD or EUR, it is converted with these rates.</p><div class="grid2"><label class="fld"><span>1 USD = ? VND</span><input id="rUSD" inputmode="numeric" value="' + esc((s.rates || {}).USD || 25000) + '"></label><label class="fld"><span>1 EUR = ? VND</span><input id="rEUR" inputmode="numeric" value="' + esc((s.rates || {}).EUR || 27000) + '"></label></div><button class="btn ghost sm mt" data-act="rates">Save rates</button></section>';
  h += '<section class="card"><div class="ch"><h3>Backup & export</h3></div><p class="mut sm">Your data lives in your private Supabase database and a copy is kept on this device. Download a backup once a month anyway.</p><div class="row wrap"><button class="btn" data-act="bk">Download full backup (JSON)</button><label class="btn ghost">Restore from backup<input type="file" id="bkIn" accept=".json,application/json" hidden></label></div>';
  h += '<div class="row wrap mt"><select id="csvC">' + Object.keys(C).filter(function (k) { return C[k].fields.length; }).map(function (k) { return '<option value="' + k + '">' + esc(C[k].label) + '</option>'; }).join('') + '</select><button class="btn ghost" data-act="csv">Export as CSV (Excel)</button></div></section>';
  h += '<section class="card"><div class="ch"><h3>Account</h3></div><p class="sm">Signed in as ' + esc(L.user && L.user.email || '') + '. Same account as LeiFit.</p><p class="sm" id="syncS">Sync: <span>' + esc(($('sync') || {}).textContent || '') + '</span></p><div class="row"><button class="btn ghost" data-act="resync">Sync now</button><button class="btn ghost danger" data-act="signout">Sign out</button></div></section>';
  h += '<section class="card"><div class="ch"><h3>Install on your phone</h3></div><p class="sm">iPhone: open this page in <b>Safari</b> → Share → <b>Add to Home Screen</b>. It opens full screen like an app and works offline with the last synced copy.</p><p class="sm">Laptop: in Chrome or Edge, click the install icon in the address bar.</p></section>';
  L.after = function () { var f = $('bkIn'); if (f) f.onchange = async function () { try { var n = await L.importBackup(JSON.parse(await f.files[0].text())); L.flash('Restored ' + n + ' records'); } catch (e) { L.flash(e.message || 'That file is not a Life OS backup'); } }; };
  return h;
};
L.acts.wtog = function (el) { var wo = widgetOrder(); wo[+el.dataset.i].on = el.checked; L.saveSettings({ widgets: wo, dashV4: true }); };
L.acts.wmv = function (el) { var wo = widgetOrder(), i = +el.dataset.i, j2 = i + (+el.dataset.d); var x = wo[i]; wo[i] = wo[j2]; wo[j2] = x; L.saveSettings({ widgets: wo, dashV4: true }); L.render(); };
L.acts.rates = function () { L.saveSettings({ rates: { USD: L.num($('rUSD').value), EUR: L.num($('rEUR').value) } }); L.flash('Saved'); };
L.acts.bk = async function () {
  L.flash('Preparing backup…');
  try { await L.allImgs(); } catch (e) { L.flash('Could not load your pictures. Check your connection and try again.'); return; }
  L.download('life-os-backup-' + L.today() + '.json', L.exportBackup(), 'application/json');
};
L.acts.csv = function () {
  var c = $('csvC').value, spec = C[c], rows = L.all(c), q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var head = spec.fields.filter(function (f) { return f.t !== 'image'; });
  var out = [head.map(function (f) { return q(f.l); }).join(',')].concat(rows.map(function (r) { return head.map(function (f) { var v = r[f.k]; if (f.t === 'ref') v = L.refName(f.r, v); else if (f.t === 'refs') v = (v || []).map(function (id) { return L.refName(f.r, id); }).join('; '); else if (Array.isArray(v)) v = f.t === 'checklist' ? v.map(function (x) { return (x.done ? '[x] ' : '[ ] ') + x.t; }).join('; ') : v.join('; '); return q(v); }).join(','); }));
  L.download('life-os-' + c + '-' + L.today() + '.csv', '﻿' + out.join('\n'), 'text/csv');
};
L.acts.resync = function () { L.status('Syncing…'); L.flush().then(L.pullAll).then(function () { L.render(); L.status('Synced'); L.flash('Synced'); }).catch(function () { L.flash('Could not reach the cloud'); }); };
L.acts.signout = function () { L.signOut(); };
// 23/12 Leia "visualize roadmap": phases on a time axis (from → to), progress fill, today line, month ticks
function pfTimeline(ph) {
  if (!ph.length) return '<p class="mut sm">Break the portfolio into phases, e.g. 1 Preparation, 2 Redesign, 3 Case studies, 4 Publish.</p>';
  var t = L.today(), prev = '', rows = ph.map(function (p) { var e = p.deadline || '', st = p.start || prev || (e ? L.addDays(e, -14) : ''); if (e) prev = e; return { p: p, s: st, e: e }; });
  var dated = rows.filter(function (r) { return r.s && r.e; });
  function day(s) { var q = s.split('-'); return Date.UTC(+q[0], +q[1] - 1, +q[2]) / 864e5; }
  var lo = Math.min.apply(null, dated.map(function (r) { return day(r.s); }).concat(dated.length ? [] : [day(t)])), hi = Math.max.apply(null, dated.map(function (r) { return day(r.e); }).concat([lo + 7]));
  lo = Math.min(lo, day(t) - 3); hi = Math.max(hi, day(t) + 3); var span = hi - lo + 1;
  function pos(s) { return ((day(s) - lo) / span * 100).toFixed(2); }
  var d0 = new Date(lo * 864e5), ticks = '<span class="pft first" style="left:0%"><i>' + MONTHS[d0.getUTCMonth()].slice(0, 3) + ' ' + String(d0.getUTCFullYear()).slice(2) + '</i></span>', m = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 1));
  while (m.getTime() / 864e5 <= hi) { var mk = m.toISOString().slice(0, 10); ticks += '<span class="pft" style="left:' + pos(mk) + '%"><i>' + MONTHS[m.getUTCMonth()].slice(0, 3) + (m.getUTCMonth() ? '' : ' ' + String(m.getUTCFullYear()).slice(2)) + '</i></span>'; m.setUTCMonth(m.getUTCMonth() + 1); }
  var today = '<span class="pftoday" style="left:' + pos(t) + '%"><i>Today</i></span>';
  if (!dated.length) return '<div class="phases">' + ph.map(function (p, i) { var pr = L.prog('pphases', p); return '<a class="phase" data-act="open" data-c="pphases" data-id="' + esc(p.id) + '"><span class="pn">' + (i + 1) + '</span><span class="grow"><b>' + esc(p.name) + '</b><small class="mut">Add From/To dates to see it on the timeline</small>' + L.bar(pr) + '</span><small>' + pr + '%</small></a>'; }).join('') + '</div>';
  return '<div class="pftl"><div class="pfaxis"><span></span><div class="pftrack">' + ticks + today + '</div></div>' + rows.map(function (r, i) {
    var p = r.p, pr = L.prog('pphases', p), cls = p.status === 'Completed' ? 'done' : p.status === 'In Progress' ? 'now' : '', late = r.e && r.e < t && p.status !== 'Completed';
    var bar = r.s && r.e ? '<a class="pfbar ' + cls + (late ? ' late' : '') + '" style="left:' + pos(r.s) + '%;width:' + Math.max(1.5, (day(r.e) - day(r.s) + 1) / span * 100).toFixed(2) + '%" data-act="open" data-c="pphases" data-id="' + esc(p.id) + '" title="' + esc(L.fdate(r.s) + ' – ' + L.fdate(r.e)) + '"><i style="width:' + pr + '%"></i><span>' + pr + '%</span></a>' : '<span class="mut sm pfnod">Add dates</span>';
    return '<div class="pfrow"><a class="pfl" data-act="open" data-c="pphases" data-id="' + esc(p.id) + '"><span class="pn">' + (p.status === 'Completed' ? '✓' : i + 1) + '</span><span><b>' + esc(p.name) + '</b><small' + (late ? ' class="due"' : '') + '>' + (r.e ? (p.start ? L.fdate(p.start) + ' – ' : 'by ') + L.fdate(r.e) + (late ? ' · late' : '') : '') + '</small></span></a><div class="pftrack">' + bar + '<span class="pftoday" style="left:' + pos(t) + '%"></span></div></div>';
  }).join('') + '</div>';
}
// 23/12 Leia: tap a day in Planner > Month to add a task or event on that day (one line + Enter)
var DCOL = { k: 'color', t: 'swatch', o: function () { return L.HPAL; } };
L.dayAdd = function (d, kind) {
  kind = kind || 'task';
  var w = new Date(d + 'T00:00:00'), DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var m = L.modal('<h3>' + DN[w.getDay()] + ' ' + L.fdate(d) + '</h3><div class="seg dseg" role="tablist"><button type="button" data-k="task">Task</button><button type="button" data-k="event">Event</button></div>' +
    '<form class="dadd"><input class="dname" aria-label="Name"><input class="dtime" type="time" aria-label="Time"><div class="dcol"><small class="mut">Colour</small>' + L.inputFor(DCOL, '') + '</div><div class="row end dbtn"><button type="button" class="btn ghost sm dmore">More details</button><button class="btn">Add</button></div></form>');
  var el = m.el, nm = el.querySelector('.dname'), tm = el.querySelector('.dtime'), col = function () { return L.readInput(DCOL, el.querySelector('#f_color')) || ''; };
  function set(k) { kind = k; Array.prototype.forEach.call(el.querySelectorAll('.dseg button'), function (b) { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-selected', b.dataset.k === k); }); tm.style.display = k === 'event' ? '' : 'none'; nm.setAttribute('aria-label', k === 'event' ? 'Event name' : 'Task name'); nm.focus(); }
  Array.prototype.forEach.call(el.querySelectorAll('.dseg button'), function (b) { b.addEventListener('click', function () { set(b.dataset.k); }); });
  function rec() {
    var v = nm.value.trim(); if (kind === 'event') return { c: 'events', r: { name: v, date: d, time: tm.value || '', color: col() } };
    var r = L.parseTask(v), o = { status: 'To Do', repeat: 'None', name: r.name || v, pri: r.pri, due: d, color: col() }; if (r.area) o.area = r.area; if (r.cat) o.cat = r.cat; return { c: 'tasks', r: o };
  }
  el.querySelector('.dadd').addEventListener('submit', function (e) { e.preventDefault(); if (!nm.value.trim()) { nm.focus(); return; } var x = rec(); m.close(); L.save(x.c, x.r); L.flash((kind === 'event' ? 'Event' : 'Task') + ' added · ' + L.fdate(d)); });
  el.querySelector('.dmore').addEventListener('click', function () { var x = rec(); m.close(); if (!x.r.name) delete x.r.name; L.form(x.c, null, x.r); });
  set(kind);
};
/* 30/12 phone: the month only has room for colour bars, so tapping a day lists what is on it (names, ticks) */
L.dayList = function (d, cd) {
  var seen = {}, rows = '';
  cd.querySelectorAll('.ev[data-id]').forEach(function (a) {
    var c = a.dataset.c, r = L.get(c, a.dataset.id), k = c + '/' + a.dataset.id; if (!r || seen[k]) return; seen[k] = 1; rows += L.miniRow(c, r);
  });
  var DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var m = L.modal('<h3>' + DN[L.parse(d).getDay()] + ' ' + L.fdate(d) + '</h3><div class="mini mt">' + rows + '</div><div class="row end mt"><button type="button" class="btn dladd">+ Add</button></div>');
  m.el.querySelector('.dladd').onclick = function () { m.close(); L.dayAdd(d); };
  m.el.querySelector('.mini').addEventListener('click', function (e) { if (e.target.closest('[data-act="open"]')) m.close(); });
};
document.addEventListener('click', function (e) { // capture: a bar is too thin to aim at, so it opens the day too
  var cd = window.innerWidth <= 760 && e.target.closest && e.target.closest('.mcal[data-k="month"] .cd[data-d]'); if (!cd || !cd.querySelector('.ev[data-id]')) return;
  e.preventDefault(); e.stopPropagation(); L.dayList(cd.dataset.d, cd);
}, true);
document.addEventListener('click', function (e) {
  var cd = e.target.closest && e.target.closest('.mcal[data-k="month"] .cd[data-d]'); if (!cd) return;
  if (e.target.closest('a,button,[data-act]')) return;
  L.dayAdd(cd.dataset.d);
});
})();
