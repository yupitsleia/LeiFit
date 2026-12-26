/* Beauty (26/12 Leia): morning/evening care routine, the products it uses, and progress phase by phase.
   The routine itself is data in her account, never in this file.
   Ticking is shared with Habits: a finished session ticks its linked habit (settings.bHab), and the other way round. */
(function () {
'use strict';
var L = window.L, C = L.C, esc = L.esc;
var SLOTS = ['Morning', 'Evening'], STATUS = ['To buy', 'Testing', 'In use', 'Finished'];
var TEST_DAYS = 2, GAP_DAYS = 7, CHECK_DAYS = 28;
var byOrder = function (a, b) { return (a.order || 99) - (b.order || 99) || String(a.created || '').localeCompare(String(b.created || '')); };

/* ---------- data ---------- */
C.bsteps = { label: 'Routine steps', one: 'Step', title: 'name', views: ['list'], quick: ['name', 'slot', 'product'],
  fields: [
    { k: 'name', l: 'Step', req: true, ph: 'e.g. Moisturise' },
    { k: 'slot', l: 'Session', t: 'select', o: SLOTS, def: 'Evening' },
    { k: 'part', l: 'For', t: 'select', o: ['Face', 'Body', 'Hair', 'Other'], def: 'Face' },
    { k: 'product', l: 'Product', t: 'ref', r: 'bprods' },
    { k: 'days', l: 'Days', t: 'multi', o: L.DOW, def: function () { return L.DOW.slice(); } },
    { k: 'phases', l: 'Only in these phases', t: 'refs', r: 'bphases', noBack: true, help: 'none = always' },
    { k: 'treat', l: 'Treatment', t: 'check', cl: 'Pause it when my skin is irritated' },
    { k: 'shave', l: 'Shaving nights', t: 'select', o: ['Same as usual', 'Skip', 'Only then'], def: 'Same as usual' },
    { k: 'note', l: 'Note', t: 'long', rows: 2 },
    { k: 'order', l: 'Order', t: 'num' }
  ],
  sort: byOrder
};
C.bprods = { label: 'Products', one: 'Product', title: 'name', views: ['list'], quick: ['name', 'what', 'status'],
  fields: [
    { k: 'name', l: 'Product', req: true },
    { k: 'what', l: 'What it is for', ph: 'e.g. Daily moisturiser' },
    { k: 'status', l: 'Status', t: 'select', o: STATUS, def: 'To buy' },
    { k: 'opened', l: 'Opened', t: 'date' },
    { k: 'started', l: 'Using since', t: 'date' },
    { k: 'note', l: 'Note', t: 'long', rows: 2 }
  ],
  sort: byOrder,
  beforeSave: function (r) { stamp(r); }
};
C.bphases = { label: 'Phases', one: 'Phase', title: 'name', views: ['list'], quick: ['name', 'weeks', 'goal'],
  fields: [
    { k: 'name', l: 'Phase', req: true, ph: 'e.g. Weeks 1–2' },
    { k: 'weeks', l: 'Length in weeks', t: 'num', help: 'empty = no end' },
    { k: 'goal', l: 'What this phase is for', t: 'long', rows: 2 },
    { k: 'todo', l: 'To do', t: 'checklist' },
    { k: 'start', l: 'Started', t: 'date' },
    { k: 'end', l: 'Finished', t: 'date' },
    { k: 'order', l: 'Order', t: 'num' }
  ],
  sort: byOrder
};
C.bchecks = { label: 'Skin check-ins', one: 'Check-in', title: 'date', titleFn: function (r) { return L.fdate(r.date); }, views: ['list'], quick: ['date', 'skin', 'note'],
  fields: [
    { k: 'date', l: 'Date', t: 'date', def: L.today, req: true },
    { k: 'skin', l: 'Skin feels', t: 'select', o: ['Calm', 'Dry or tight', 'Irritated'], def: 'Calm' },
    { k: 'note', l: 'What changed', t: 'long', rows: 3 },
    { k: 'photo', l: 'Face photo', t: 'image' },
    { k: 'body', l: 'Body photos', t: 'check', cl: 'Taken today, kept in my phone only' }
  ],
  sort: function (a, b) { return String(b.date).localeCompare(a.date); }
};
C.blog = { label: 'Beauty log', one: 'Day', title: 'id', fields: [] };

/* a product's dates follow its status, so she never fills them by hand */
function stamp(p) {
  if ((p.status === 'Testing' || p.status === 'In use') && !p.opened) p.opened = L.today();
  if (p.status === 'In use' && !p.started) p.started = L.today();
}

/* ---------- logic ---------- */
function phases() { return L.all('bphases').sort(byOrder); }
function curPhase() { return phases().filter(function (p) { return !p.end; })[0] || null; }
function nextPhase(cur) { var ps = phases(), i = ps.indexOf(cur); return ps.slice(i + 1).filter(function (p) { return !p.end; })[0] || null; }
function log(d) { return L.get('blog', d) || { id: d, done: {} }; }
function dow(d) { return L.DOW[(L.parse(d).getDay() + 6) % 7]; }
function irritated() { return L.settings().bIrr || ''; }
function waiting(s) { var p = L.get('bprods', s.product); return !!p && p.status !== 'In use'; }
function planned(slot, d) {
  var cur = curPhase(), lg = log(d);
  return L.all('bsteps').filter(function (s) {
    if (s.slot !== slot || (s.days || []).indexOf(dow(d)) < 0) return false;
    var ph = (s.phases || []).filter(function (id) { return L.get('bphases', id); });
    if (ph.length && (!cur || ph.indexOf(cur.id) < 0)) return false;
    if (s.treat && irritated()) return false;
    if (slot === 'Evening' && (lg.shave ? s.shave === 'Skip' : s.shave === 'Only then')) return false;
    return !(slot === 'Morning' && s.shave === 'Only then');
  }).sort(byOrder);
}
function due(slot, d) { return planned(slot, d).filter(function (s) { return !waiting(s); }); }
function habit(slot) { return L.get('habits', (L.settings().bHab || {})[slot]); }
function setHabit(slot, d, on) {
  var h = habit(slot); if (!h) return;
  var l = L.get('habitlog', d) || { id: d, done: {} }; l.done = l.done || {};
  if (!!l.done[h.id] === !!on) return;
  if (on) l.done[h.id] = true; else delete l.done[h.id];
  L.save('habitlog', l, true);
}
function allDone(slot, d) { var ss = due(slot, d), dn = log(d).done || {}; return ss.length > 0 && ss.every(function (s) { return dn[s.id]; }); }
/* called by Habits when a habit is ticked there: a linked session follows */
L.beautyHabit = function (hid, d, on) {
  if (d !== L.today()) return;
  SLOTS.forEach(function (slot) {
    var h = habit(slot); if (!h || h.id !== hid) return;
    var l = log(d); l.done = l.done || {};
    due(slot, d).forEach(function (s) { if (on) l.done[s.id] = true; else delete l.done[s.id]; });
    L.save('blog', l, true);
  });
};
function linkHabits(times) {
  var area = L.all('areas').filter(function (a) { return /health/i.test(a.name || ''); })[0], ids = {}, top = 0;
  L.all('habits').forEach(function (h) { top = Math.max(top, +h.order || 0); });
  [['Morning', 'Morning care', '☀️', 'Butter'], ['Evening', 'Evening care', '🌙', 'Lavender']].forEach(function (x) {
    var h = habit(x[0]) || L.all('habits').filter(function (y) { return String(y.name || '').trim().toLowerCase() === x[1].toLowerCase(); })[0];
    if (!h) h = L.save('habits', { name: x[1], icon: x[2], color: x[3], days: L.DOW.slice(), active: true, remind: (times || {})[x[0]] || '', area: area ? area.id : '', order: ++top }, true);
    ids[x[0]] = h.id;
  });
  L.saveSettings({ bHab: ids });
}
/* one-time set-up link, see importLink in views.js: ids inside the data link steps to products and phases */
L.beautyImport = function (b) {
  if (L.all('bsteps').length || L.all('bprods').length) return false;
  ['bphases', 'bprods', 'bsteps'].forEach(function (c) {
    (Array.isArray(b[c]) ? b[c] : []).forEach(function (r, i) { if (r && r.name) L.save(c, Object.assign({ order: i + 1 }, c === 'bsteps' ? { days: L.DOW.slice(), shave: 'Same as usual' } : {}, r), true); });
  });
  var p = curPhase(); if (p && !p.start) { p.start = L.today(); L.save('bphases', p, true); }
  linkHabits(b.times); return true;
};

/* ---------- actions ---------- */
L.acts.bstep = function (el) {
  var d = L.today(), l = log(d), slot = el.dataset.slot; l.done = l.done || {};
  if (el.checked) l.done[el.dataset.id] = true; else delete l.done[el.dataset.id];
  L.save('blog', l, true); setHabit(slot, d, allDone(slot, d)); L.render();
};
L.acts.ball = function (el) {
  var d = L.today(), l = log(d), slot = el.dataset.slot; l.done = l.done || {};
  due(slot, d).forEach(function (s) { l.done[s.id] = true; });
  L.save('blog', l, true); setHabit(slot, d, true); L.render();
};
L.acts.bshave = function () {
  var d = L.today(), l = log(d); l.shave = !l.shave; L.save('blog', l, true);
  if (allDone('Evening', d)) setHabit('Evening', d, true);
  L.render();
};
L.acts.birr = function () {
  var on = !irritated(), t = L.today();
  L.saveSettings({ bIrr: on ? t : '' });
  if (on && !L.all('bchecks').some(function (x) { return x.date === t; })) L.save('bchecks', { date: t, skin: 'Irritated', note: '' }, true);
  L.render(); L.flash(on ? 'Treatments paused' : 'Treatments are back on');
};
L.acts.bnext = function () {
  var cur = curPhase(), nx = cur && nextPhase(cur); if (!nx) return;
  cur.end = L.today(); L.save('bphases', cur, true); nx.start = L.today(); L.save('bphases', nx, true);
  L.render(); L.flash(nx.name + ' started');
};
L.acts.bwait = function () { var cur = curPhase(); if (!cur) return; cur.ask = L.addDays(L.today(), 7); L.save('bphases', cur, true); if (!irritated()) L.acts.birr(); };
L.acts.bstat = function (el) { var p = L.get('bprods', el.dataset.id); if (!p) return; p.status = el.dataset.v; stamp(p); L.save('bprods', p); L.flash(p.name + ': ' + p.status.toLowerCase()); };
L.acts.btodo = function (el) { var p = L.get('bphases', el.dataset.id), x = p && (p.todo || [])[+el.dataset.i]; if (!x) return; x.done = el.checked; L.save('bphases', p); };
L.acts.bhab = function () { linkHabits(); L.render(); L.flash('Added to Habits'); };

/* ---------- screens ---------- */
function phaseWhen(p) {
  if (p.end) return (p.start ? L.fdate(p.start) + ' – ' : 'Finished ') + L.fdate(p.end);
  if (p.start) return +p.weeks ? L.fdate(p.start) + ' – ' + L.fdate(L.addDays(p.start, p.weeks * 7 - 1)) : 'Since ' + L.fdate(p.start);
  return +p.weeks ? p.weeks + (+p.weeks === 1 ? ' week' : ' weeks') : '';
}
function phaseDue(p) { return p && p.start && +p.weeks && L.today() >= L.addDays(p.start, p.weeks * 7) && L.today() >= (p.ask || ''); }
function lastCheck() { return L.all('bchecks').sort(C.bchecks.sort)[0] || null; }
function checkDue() {
  var c = lastCheck(), ps = phases()[0], from = c ? c.date : ps && ps.start; return from ? L.addDays(from, CHECK_DAYS) : '';
}
function prodName(s, p) { return p && p.name !== s.name ? '<em>' + esc(p.name) + '</em>' : ''; }
function stepRow(s, slot, dn) {
  var p = L.get('bprods', s.product), on = !!dn[s.id];
  return '<label class="bst' + (on ? ' done' : '') + '"><input type="checkbox" data-act="bstep" data-slot="' + slot + '" data-id="' + esc(s.id) + '"' + (on ? ' checked' : '') + '><span><b>' + esc(s.name) + '</b>' + prodName(s, p) + (s.note ? '<small>' + esc(s.note) + '</small>' : '') + '</span></label>';
}
function sessionCard(slot) {
  var d = L.today(), all = planned(slot, d), ss = due(slot, d), lg = log(d), dn = lg.done || {}, wait = all.length - ss.length;
  var now = (new Date().getHours() >= 15 ? 'Evening' : 'Morning') === slot;
  var shaves = slot === 'Evening' && L.all('bsteps').some(function (s) { return s.shave === 'Skip' || s.shave === 'Only then'; });
  var h = '<section class="card bses' + (now ? ' now' : '') + '"><div class="ch"><h3>' + slot + '</h3>' + (ss.length && !allDone(slot, d) ? '<button class="btn ghost sm" data-act="ball" data-slot="' + slot + '">All done</button>' : '') + '</div>';
  if (shaves) h += '<label class="tick bshv"><input type="checkbox" data-act="bshave"' + (lg.shave ? ' checked' : '') + '><span>Shaving tonight</span></label>';
  var parts = []; ss.forEach(function (s) { var p = s.part || 'Other'; if (parts.indexOf(p) < 0) parts.push(p); });
  h += parts.map(function (p) { return (parts.length > 1 ? '<h4 class="bpart">' + esc(p) + '</h4>' : '') + ss.filter(function (s) { return (s.part || 'Other') === p; }).map(function (s) { return stepRow(s, slot, dn); }).join(''); }).join('');
  if (!ss.length) h += '<p class="mut sm">' + (wait ? 'Nothing to do yet.' : 'No steps today.') + ' <a href="#/beauty/routine">See the routine</a></p>';
  if (wait) h += '<p class="mut sm bwait"><a href="#/beauty/products">' + wait + (wait === 1 ? ' step is' : ' steps are') + ' waiting for a product</a></p>';
  return h + '</section>';
}
function askCard() {
  var irr = irritated(), cur = curPhase();
  if (irr) return '<section class="card bask"><div><b>Treatments are paused since ' + L.fdate(irr) + '</b><p class="sm">Keep to cleansing, moisturiser and sunscreen until your skin is calm.' + (L.daysBetween(irr, L.today()) >= 7 ? ' It has been a week: time to see a dermatologist.' : '') + '</p></div><button class="btn" data-act="birr">My skin is calm again</button></section>';
  var nx = cur && nextPhase(cur);
  if (nx && phaseDue(cur)) return '<section class="card bask"><div><b>' + esc(cur.name) + ' is over. Any stinging, redness or itching?</b><p class="sm">Next: ' + esc(nx.name) + (nx.goal ? '. ' + esc(nx.goal) : '') + '</p></div><div class="row wrap"><button class="btn ghost" data-act="bwait">Yes, pause treatments</button><button class="btn" data-act="bnext">No, move on</button></div></section>';
  var cd = checkDue();
  if (cd && L.today() >= cd) return '<section class="card bask"><div><b>Time for a skin check-in</b><p class="sm">Same place and same light as last time.</p></div><button class="btn" data-act="new" data-c="bchecks">Check in</button></section>';
  return '';
}
function todayTab() {
  if (!L.all('bsteps').length) return '<div class="row wrap bempty"><p class="mut">Add the steps you do in the morning and evening. They will show here every day.</p><button class="btn" data-act="new" data-c="bsteps">+ Step</button></div>';
  var cur = curPhase(), h = askCard();
  h += '<div class="bbar">' + (cur ? '<a href="#/beauty/progress">' + esc(cur.name) + '</a><span class="mut sm">' + phaseWhen(cur) + '</span>' : '') + '<span class="grow"></span>' + (irritated() ? '' : '<button class="btn ghost sm" data-act="birr">My skin is irritated</button>') + '</div>';
  h += '<div class="bgrid">' + SLOTS.map(sessionCard).join('') + '</div>';
  if (!SLOTS.some(habit)) h += '<div class="row wrap"><p class="mut sm">Keep a streak and get reminders for both sessions.</p><button class="btn ghost sm" data-act="bhab">Add to Habits</button></div>';
  return h;
}
function dayText(ds) { ds = ds || []; return ds.length === 7 ? 'Every day' : L.DOW.filter(function (x) { return ds.indexOf(x) >= 0; }).join(', ') || 'No days yet'; }
function routineTab() {
  var cur = curPhase();
  return '<div class="bgrid">' + SLOTS.map(function (slot) {
    var ss = L.all('bsteps').filter(function (s) { return s.slot === slot; }).sort(byOrder);
    return '<section class="card"><div class="ch"><h3>' + slot + '</h3><button class="btn ghost sm" data-act="new" data-c="bsteps" data-preset="' + esc(JSON.stringify({ slot: slot, order: ss.length + 1 })) + '">+ Step</button></div>' +
      (ss.length ? ss.map(function (s) {
        var p = L.get('bprods', s.product), ph = (s.phases || []).map(function (id) { return L.get('bphases', id); }).filter(Boolean), off = ph.length && ph.indexOf(cur) < 0;
        var meta = [dayText(s.days)].concat(ph.map(function (x) { return x.name; })); if (s.shave === 'Only then') meta.push('Shaving nights only');
        return '<a class="brow' + (off ? ' off' : '') + '" data-act="open" data-c="bsteps" data-id="' + esc(s.id) + '"><span><b>' + esc(s.name) + '</b>' + prodName(s, p) + '<small>' + esc((s.part ? s.part + ' · ' : '') + meta.join(' · ')) + '</small></span>' + (s.treat ? L.chip('Treatment', 'butter') : '') + '</a>';
      }).join('') : '<p class="mut sm">No steps yet.</p>') + '</section>';
  }).join('') + '</div>';
}
function prodSteps(p) { return L.all('bsteps').filter(function (s) { return s.product === p.id; }); }
function clash(p) { /* two treatments started close together: a reaction could not be traced to one */
  if (!prodSteps(p).some(function (s) { return s.treat; })) return '';
  var o = L.all('bprods').filter(function (x) { return x.id !== p.id && x.status === 'In use' && x.started && L.addDays(x.started, GAP_DAYS) > L.today() && prodSteps(x).some(function (s) { return s.treat; }); }).sort(function (a, b) { return String(b.started).localeCompare(a.started); })[0];
  return o ? 'Better from ' + L.fdate(L.addDays(o.started, GAP_DAYS)) + ', so you can tell it apart from ' + o.name : '';
}
function prodRow(p) {
  var ss = prodSteps(p), when = SLOTS.filter(function (x) { return ss.some(function (s) { return s.slot === x; }); }), sub = '', btn = '';
  var go = function (v, t) { return '<button class="btn ghost sm" data-act="bstat" data-v="' + v + '" data-id="' + esc(p.id) + '">' + t + '</button>'; };
  if (p.status === 'To buy') btn = go('Testing', 'Got it, test it');
  if (p.status === 'Testing') { var rd = L.addDays(p.opened || L.today(), TEST_DAYS); sub = L.today() < rd ? 'Test on a small spot until ' + L.fdate(rd) : clash(p) || 'Test finished'; if (L.today() >= rd) btn = go('In use', 'Start using'); }
  if (p.status === 'In use' && p.opened) sub = 'Opened ' + L.fdate(p.opened);
  return '<div class="brow"><a data-act="open" data-c="bprods" data-id="' + esc(p.id) + '"><b>' + esc(p.name) + '</b>' + (p.what ? '<em>' + esc(p.what) + '</em>' : '') + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</a><span class="bwhen">' + when.map(function (x) { return L.chip(x, x === 'Morning' ? 'butter' : 'sky'); }).join('') + '</span>' + btn + '</div>';
}
function productsTab() {
  var ps = L.all('bprods').sort(byOrder), h = '<div class="row end bnew"><button class="btn" data-act="new" data-c="bprods">+ Product</button></div>';
  if (!ps.length) return h + '<p class="mut">Add what you own and what you plan to buy. A step shows in Today once its product is in use.</p>';
  return h + ['In use', 'Testing', 'To buy', 'Finished'].map(function (st) {
    var rs = ps.filter(function (p) { return (p.status || 'To buy') === st; }); if (!rs.length) return '';
    return '<section class="card"><div class="ch"><h3>' + st + '</h3></div>' + rs.map(prodRow).join('') + '</section>';
  }).join('');
}
function progressTab() {
  var ps = phases(), cur = curPhase(), nx = cur && nextPhase(cur), irr = irritated();
  var h = '<section class="card"><div class="ch"><h3>Phases</h3><button class="btn ghost sm" data-act="new" data-c="bphases" data-preset="' + esc(JSON.stringify({ order: ps.length + 1 })) + '">+ Phase</button></div>';
  h += ps.length ? '<ol class="bphs">' + ps.map(function (p) {
    var st = p.end ? 'past' : p === cur ? 'cur' : '';
    var x = '<li class="' + st + '"><i aria-hidden="true">' + (p.end ? '✓' : '') + '</i><div><a data-act="open" data-c="bphases" data-id="' + esc(p.id) + '"><b>' + esc(p.name) + '</b></a> <span class="mut sm">' + (p === cur ? 'Now · ' : '') + phaseWhen(p) + '</span>';
    if (p.goal) x += '<p>' + esc(p.goal) + '</p>';
    if (p === cur && (p.todo || []).length) x += '<div class="btodo">' + p.todo.map(function (t, i) { return '<label class="tick"><input type="checkbox" data-act="btodo" data-id="' + esc(p.id) + '" data-i="' + i + '"' + (t.done ? ' checked' : '') + '><span>' + esc(t.t) + '</span></label>'; }).join('') + '</div>';
    if (p === cur && nx) x += irr ? '<p class="mut sm">On hold until your skin is calm.</p>' : '<button class="btn ghost sm" data-act="bnext">Start ' + esc(nx.name) + '</button>';
    return x + '</div></li>';
  }).join('') + '</ol>' : '<p class="mut sm">Split the plan into phases, like the first two weeks and what comes after.</p>';
  h += '</section>';
  var cs = L.all('bchecks').sort(C.bchecks.sort), ph = cs.filter(function (c) { return c.photo; }), cd = checkDue();
  if (ph.length >= 2) h += '<section class="card"><div class="ch"><h3>First and latest</h3></div><div class="ba bpho">' + [ph[ph.length - 1], ph[0]].map(function (c) { return '<figure><img data-img="' + esc(c.photo) + '" alt="Face photo"><figcaption>' + L.fdate(c.date) + '</figcaption></figure>'; }).join('') + '</div></section>';
  h += '<section class="card"><div class="ch"><h3>Skin check-ins</h3><button class="btn" data-act="new" data-c="bchecks">+ Check-in</button></div>' + (cd ? '<p class="mut sm">Next one: ' + L.fdate(cd) + '</p>' : '');
  h += cs.map(function (c) {
    return '<div class="brow"><a data-act="open" data-c="bchecks" data-id="' + esc(c.id) + '"><b>' + L.fdate(c.date) + '</b>' + (c.note ? '<em>' + esc(c.note) + '</em>' : '') + (c.body ? '<small>Body photos taken</small>' : '') + '</a>' + L.chip(c.skin, { Calm: 'ok', Irritated: 'warm' }[c.skin] || 'butter') + '</div>';
  }).join('');
  return h + '</section>';
}
L.SCREENS.beauty = function (tab) { return ({ routine: routineTab, products: productsTab, progress: progressTab }[tab] || todayTab)(); };
})();
