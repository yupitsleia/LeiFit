/* Beauty (26/12 Leia): morning/evening care routine, the products it uses, and progress photos.
   The routine itself is data in her account, never in this file.
   Ticking is shared with Habits: a finished session ticks its linked habit (settings.bHab), and the other way round. */
(function () {
'use strict';
var L = window.L, C = L.C, esc = L.esc;
var SLOTS = ['Morning', 'Evening'], STATUS = ['To buy', 'Testing', 'In use', 'Finished'];
var TEST_DAYS = 2, GAP_DAYS = 7;
var byOrder = function (a, b) { return (a.order || 99) - (b.order || 99) || String(a.created || '').localeCompare(String(b.created || '')); };

/* ---------- data ---------- */
C.bsteps = { label: 'Routine steps', one: 'Step', title: 'name', views: ['list'], quick: ['name', 'slot', 'product'],
  fields: [
    { k: 'name', l: 'Step', req: true, ph: 'e.g. Moisturise' },
    { k: 'slot', l: 'Session', t: 'select', o: SLOTS, def: 'Evening' },
    { k: 'part', l: 'For', t: 'select', o: ['Face', 'Body', 'Hair', 'Other'], def: 'Face' },
    { k: 'product', l: 'Product', t: 'ref', r: 'bprods' },
    { k: 'days', l: 'Days', t: 'multi', o: L.DOW, def: function () { return L.DOW.slice(); } },
    { k: 'treat', l: 'Treatment', t: 'check', cl: 'Pause it when my skin is irritated' },
    { k: 'shave', l: 'Shaving nights', t: 'select', o: ['Same as usual', 'Skip', 'Only then'], def: 'Same as usual' },
    { k: 'note', l: 'Note', t: 'long', rows: 2 },
    { k: 'order', l: 'Order', t: 'num', def: function () { return L.all('bsteps').length + 1; } }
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
C.bphotos = { label: 'Progress photos', one: 'Photo', title: 'date', titleFn: function (r) { return L.fdate(r.date); }, views: ['gallery'], img: 'photo',
  fields: [{ k: 'photo', l: 'Photo', t: 'image' }, { k: 'date', l: 'Date', t: 'date' }, { k: 'part', l: 'For', t: 'select', o: ['Face', 'Body'] }, { k: 'note', l: 'Note' }],
  sort: function (a, b) { return String(a.date).localeCompare(b.date) || String(a.created).localeCompare(String(b.created)); },
  open: function (r) { photoModal(r); }
};
C.blog = { label: 'Beauty log', one: 'Day', title: 'id', fields: [] };

/* a product's dates follow its status, so she never fills them by hand */
function stamp(p) {
  if ((p.status === 'Testing' || p.status === 'In use') && !p.opened) p.opened = L.today();
  if (p.status === 'In use' && !p.started) p.started = L.today();
}

/* ---------- logic ---------- */
function log(d) { return L.get('blog', d) || { id: d, done: {} }; }
function dow(d) { return L.DOW[(L.parse(d).getDay() + 6) % 7]; }
function irritated() { return L.settings().bIrr || ''; }
function waiting(s) { var p = L.get('bprods', s.product); return !!p && p.status !== 'In use'; }
function planned(slot, d) {
  var lg = log(d);
  return L.all('bsteps').filter(function (s) {
    if (s.slot !== slot || (s.days || []).indexOf(dow(d)) < 0) return false;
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
/* one-time set-up link, see importLink in views.js: ids inside the data link steps to products */
L.beautyImport = function (b) {
  if (L.all('bsteps').length || L.all('bprods').length) return false;
  ['bprods', 'bsteps'].forEach(function (c) {
    (Array.isArray(b[c]) ? b[c] : []).forEach(function (r, i) { if (r && r.name) L.save(c, Object.assign({ order: i + 1 }, c === 'bsteps' ? { days: L.DOW.slice(), shave: 'Same as usual' } : {}, r), true); });
  });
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
  L.render(); L.flash(on ? 'Treatments paused' : 'Treatments are back on');
};
L.acts.bstat = function (el) { var p = L.get('bprods', el.dataset.id); if (!p) return; p.status = el.dataset.v; stamp(p); L.save('bprods', p); L.flash(p.name + ': ' + p.status.toLowerCase()); };
L.acts.bhab = function () { linkHabits(); L.render(); L.flash('Added to Habits'); };

/* ---------- screens ---------- */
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
  var irr = irritated();
  if (irr) return '<section class="card bask"><div><b>Treatments are paused since ' + L.fdate(irr) + '</b><p class="sm">Keep to cleansing, moisturiser and sunscreen until your skin is calm.' + (L.daysBetween(irr, L.today()) >= 7 ? ' It has been a week: time to see a dermatologist.' : '') + '</p></div><button class="btn" data-act="birr">My skin is calm again</button></section>';
  return '';
}
function todayTab() {
  if (!L.all('bsteps').length) return '<div class="row wrap bempty"><p class="mut">Add the steps you do in the morning and evening. They will show here every day.</p><button class="btn" data-act="new" data-c="bsteps">+ Step</button></div>';
  var h = askCard();
  if (!irritated()) h += '<div class="row end bnew"><button class="btn ghost sm" data-act="birr">My skin is irritated</button></div>';
  h += '<div class="bgrid">' + SLOTS.map(sessionCard).join('') + '</div>';
  if (!SLOTS.some(habit)) h += '<div class="row wrap"><p class="mut sm">Keep a streak and get reminders for both sessions.</p><button class="btn ghost sm" data-act="bhab">Add to Habits</button></div>';
  return h;
}
function dayText(ds) { ds = ds || []; return ds.length === 7 ? 'Every day' : L.DOW.filter(function (x) { return ds.indexOf(x) >= 0; }).join(', ') || 'No days yet'; }
/* Routine = the week as a calendar: what each day uses. Steps done every day stay quiet, the ones that change stand out. */
function stepsOn(slot, day) { return L.all('bsteps').filter(function (s) { return s.slot === slot && (s.days || []).indexOf(day) >= 0; }).sort(byOrder); }
function special(s) { return s.treat || (s.days || []).length < 7; }
function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
function pName(s) { var p = L.get('bprods', s.product); return p ? p.name : s.name; }
function partsOf(ss) { return uniq(['Face', 'Body'].concat(ss.map(function (s) { return s.part || 'Other'; }))); }
function inPart(ss, part) { return ss.filter(function (s) { return (s.part || 'Other') === part; }); }
function calPart(part, day) {
  var ss = inPart(stepsOn('Evening', day), part).filter(function (s) { return s.shave !== 'Only then'; }), sp = ss.filter(special), seen = {};
  var out = '<span class="bcs"><small class="h">' + esc(part) + '</small>';
  sp.forEach(function (s) { var n = pName(s); if (seen[n]) return; seen[n] = 1; out += '<span class="bchip' + (waiting(s) ? ' w' : s.treat ? ' t' : '') + '">' + esc(n) + '</span>'; });
  var rest = uniq(ss.filter(function (s) { return !special(s); }).map(pName)).filter(function (n) { return !seen[n]; });
  return out + (rest.length ? '<small>' + esc(rest.join(', ')) + '</small>' : ss.length ? '' : '<small>Nothing</small>') + '</span>';
}
function remindRow(slot) { var hb = habit(slot); return '<label class="brem">' + slot + ' reminder <input type="time" data-btime="' + slot + '" value="' + esc(hb && hb.remind || '') + '"></label>'; }
function addStep(slot, part) { return '<button class="btn ghost sm" data-act="new" data-c="bsteps" data-preset="' + esc(JSON.stringify({ slot: slot, part: part })) + '">+ Step</button>'; }
function routineRow(s) {
  var p = L.get('bprods', s.product), meta = [dayText(s.days)]; if (s.shave === 'Only then') meta.push('Shaving nights only'); if (p && p.status !== 'In use') meta.push(p.status || 'To buy');
  return '<a class="brow" data-act="open" data-c="bsteps" data-id="' + esc(s.id) + '"><span><b>' + esc(s.name) + '</b>' + prodName(s, p) + '<small>' + esc(meta.filter(Boolean).join(' · ')) + '</small></span>' + (s.treat ? L.chip('Treatment', 'butter') : '') + '</a>';
}
/* Customize: every step with its seven days to tick, its place in the order, and a way out. Saves as she taps. */
function editRow(s, i, n) {
  var p = L.get('bprods', s.product), id = ' data-id="' + esc(s.id) + '"', nm = esc(s.name);
  return '<div class="bed"><span class="bmv"><button type="button" class="x" data-act="bmove" data-by="-1"' + id + (i ? '' : ' disabled') + ' aria-label="Move ' + nm + ' up">↑</button><button type="button" class="x" data-act="bmove" data-by="1"' + id + (i < n - 1 ? '' : ' disabled') + ' aria-label="Move ' + nm + ' down">↓</button></span>' +
    '<a class="bnm" data-act="open" data-c="bsteps"' + id + '><b>' + nm + '</b>' + prodName(s, p) + '</a>' +
    '<span class="bdt">' + L.DOW.map(function (d) { var on = (s.days || []).indexOf(d) >= 0; return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" aria-label="' + nm + ' on ' + d + '" data-act="bdayt" data-d="' + d + '"' + id + '>' + d + '</button>'; }).join('') + '</span>' +
    '<button type="button" class="x" data-act="bdrop"' + id + ' aria-label="Remove ' + nm + '">×</button></div>';
}
function editCard(title, slot, part, ss) {
  return '<section class="card bedc"><div class="ch"><h3>' + esc(title) + '</h3>' + addStep(slot, part) + '</div>' + (ss.length ? ss.map(function (s, i) { return editRow(s, i, ss.length); }).join('') : '<p class="mut sm">No steps yet.</p>') + '</section>';
}
function slotSteps(slot) { return L.all('bsteps').filter(function (s) { return s.slot === slot; }).sort(byOrder); }
function customize(parts) {
  return parts.map(function (p) { return editCard(p, 'Evening', p, inPart(slotSteps('Evening'), p)); }).join('') + editCard('Morning', 'Morning', 'Face', slotSteps('Morning'));
}
L.acts.bedit = function () { L.vs.bedit = !L.vs.bedit; L.render(); };
L.acts.bdayt = function (el) {
  var s = L.get('bsteps', el.dataset.id), had = s.days || [], d = el.dataset.d;
  s.days = L.DOW.filter(function (x) { return x === d ? had.indexOf(d) < 0 : had.indexOf(x) >= 0; }); L.save('bsteps', s);
};
L.acts.bmove = function (el) {
  var s = L.get('bsteps', el.dataset.id), all = slotSteps(s.slot), grp = s.slot === 'Morning' ? all : inPart(all, s.part || 'Other'), o = grp[grp.indexOf(s) + Number(el.dataset.by)]; if (!o) return;
  var a = all.indexOf(s), b = all.indexOf(o); all[a] = o; all[b] = s;
  all.forEach(function (x, i) { if (x.order !== i + 1) { x.order = i + 1; L.save('bsteps', x, true); } }); L.render();
};
L.acts.bdrop = function (el) { var s = L.get('bsteps', el.dataset.id); L.confirm('Remove "' + s.name + '" from your routine?', function () { L.del('bsteps', s.id); }); };
/* The calendar is the evening, by Face and Body. Morning is the same every day, so it stays folded at the bottom. */
function routineTab() {
  var today = dow(L.today()), day = L.vs.bday || today, all = L.all('bsteps'), parts = partsOf(all.filter(function (s) { return s.slot === 'Evening'; }));
  var edit = !!L.vs.bedit && all.length > 0;
  var h = all.length ? '<div class="bbar' + (edit ? ' ed' : '') + '">' + remindRow('Evening') + '<button class="btn sm' + (edit ? '' : ' ghost') + '" data-act="bedit">' + (edit ? 'Done' : 'Customize') + '</button></div><div class="bcal">' + L.DOW.map(function (d) {
    return '<button type="button" class="bday' + (d === day ? ' on' : '') + '" aria-pressed="' + (d === day) + '" data-act="bday" data-d="' + d + '"><b>' + d + (d === today ? '<i>Today</i>' : '') + '</b>' + parts.map(function (p) { return calPart(p, d); }).join('') + '</button>';
  }).join('') + '</div>' : '';
  if (edit) return h + customize(parts);
  var long = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][L.DOW.indexOf(day)];
  h += '<div class="bgrid" id="bdaysteps">' + parts.map(function (part) {
    var ss = inPart(stepsOn('Evening', day), part);
    return '<section class="card"><div class="ch"><h3>' + (all.length ? long + ' · ' : '') + esc(part) + '</h3>' + addStep('Evening', part) + '</div>' + (ss.length ? ss.map(routineRow).join('') : '<p class="mut sm">No steps yet.</p>') + '</section>';
  }).join('') + '</div>';
  var ms = all.filter(function (s) { return s.slot === 'Morning'; }).sort(byOrder);
  h += '<details class="bmorn"' + (L.vs.bmorn ? ' open' : '') + '><summary data-act="bmorn">Morning steps (' + ms.length + ')</summary><section class="card">' + remindRow('Morning') + ms.map(routineRow).join('') + '<div class="mt">' + addStep('Morning', 'Face') + '</div></section></details>';
  if (all.length && !('Notification' in window && Notification.permission === 'granted')) h += '<p class="mut sm"><a href="#/settings">Turn on reminders</a> on this device to get them.</p>';
  return h;
}
L.acts.bmorn = function () { L.vs.bmorn = !L.vs.bmorn; L.render(); };
L.acts.bday = function (el) {
  L.vs.bday = el.dataset.d; L.render();
  if (window.innerWidth <= 760) { var g = document.getElementById('bdaysteps'); if (g) g.scrollIntoView({ block: 'start' }); } // phone: the day's steps sit below the whole week
};
document.addEventListener('change', function (e) {
  var slot = e.target.dataset && e.target.dataset.btime; if (!slot) return;
  if (!habit(slot)) linkHabits();
  var h = habit(slot); h.remind = e.target.value; L.save('habits', h); L.flash(h.remind ? slot + ' reminder at ' + h.remind : slot + ' reminder off');
});
/* The reminder names that day's products (names only: it can show on a lock screen). The push server reads habit.whyDay. */
function syncReminders() {
  SLOTS.forEach(function (slot) {
    var h = habit(slot); if (!h) return; var w = {};
    L.DOW.forEach(function (d) {
      var ss = stepsOn(slot, d).filter(function (s) { return s.shave !== 'Only then' && !waiting(s) && !(s.treat && irritated()); }), sp = ss.filter(special);
      w[d] = uniq((sp.length ? sp : ss).map(pName)).join(', ');
    });
    if (JSON.stringify(h.whyDay) === JSON.stringify(w) && h.link === '#/beauty') return;
    h.whyDay = w; h.link = '#/beauty'; L.save('habits', h, true);
  });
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
  var ps = L.all('bphotos').sort(C.bphotos.sort);
  return ['Face', 'Body'].map(function (part) {
    var rs = ps.filter(function (p) { return (p.part || 'Face') === part; });
    return '<section class="card"><div class="ch"><h3>' + part + '</h3></div><div class="bphotos">' + rs.map(function (p) {
      return '<button type="button" class="bph" data-act="open" data-c="bphotos" data-id="' + esc(p.id) + '"><img data-img="' + esc(p.photo) + '" alt="' + part + ' on ' + L.fdate(p.date) + '"><b>' + L.fdate(p.date) + '</b>' + (p.note ? '<small>' + esc(p.note) + '</small>' : '') + '</button>';
    }).join('') + '<label class="bphadd"><input type="file" accept="image/*" multiple class="vh" data-bphoto="' + part + '"><span>+ Add photos</span></label></div></section>';
  }).join('');
}
document.addEventListener('change', function (e) {
  var part = e.target.dataset && e.target.dataset.bphoto; if (!part) return;
  var fs = Array.prototype.slice.call(e.target.files), n = 0, chain = Promise.resolve();
  if (!fs.length) return; L.flash('Adding…');
  fs.forEach(function (f) { chain = chain.then(function () { return L.shrink(f, 1200, 0.78).then(function (d) { L.save('bphotos', { photo: L.saveImg(d), date: L.today(), part: part, note: '' }, true); n++; }).catch(function () {}); }); });
  chain.then(function () { L.render(); L.flash(n < fs.length ? (fs.length - n) + ' could not be read' : n === 1 ? 'Photo added' : n + ' photos added'); });
});
function photoModal(r) {
  var f = C.bphotos.fields, fld = function (x) { return '<label class="fld' + (x.k === 'note' ? ' wide' : '') + '"><span>' + x.l + '</span>' + L.inputFor(x, r[x.k], r) + '</label>'; };
  var m = L.modal('<img class="bphbig" data-img="' + esc(r.photo) + '" alt="' + esc(r.part) + ' on ' + L.fdate(r.date) + '"><form class="frm">' + f.slice(1).map(fld).join('') + '</form><div class="row end mt"><button class="btn ghost danger" data-del>Delete</button><span class="grow"></span><button class="btn ghost" data-x>Cancel</button><button class="btn" data-ok>Save</button></div>');
  var q = function (s) { return m.el.querySelector(s); };
  q('[data-x]').onclick = m.close;
  q('[data-ok]').onclick = function () { f.slice(1).forEach(function (x) { var v = L.readInput(x, q('#f_' + x.k)); if (v || x.k === 'note') r[x.k] = v; }); m.close(); L.save('bphotos', r); };
  q('form').onsubmit = function (e) { e.preventDefault(); q('[data-ok]').click(); };
  // the picture itself is removed from the cloud too, not only its entry
  q('[data-del]').onclick = function () { L.confirm('Delete this photo?', function () { m.close(); if (String(r.photo).indexOf('img:') === 0) L.del('_img', r.photo.slice(4), true); L.del('bphotos', r.id); L.flash('Deleted'); }); };
}
L.SCREENS.beauty = function (tab) { syncReminders(); return ({ routine: routineTab, products: productsTab, progress: progressTab }[tab] || todayTab)(); };
})();
