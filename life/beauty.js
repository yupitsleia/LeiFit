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
function routineTab() {
  return '<div class="bgrid">' + SLOTS.map(function (slot) {
    var ss = L.all('bsteps').filter(function (s) { return s.slot === slot; }).sort(byOrder);
    return '<section class="card"><div class="ch"><h3>' + slot + '</h3><button class="btn ghost sm" data-act="new" data-c="bsteps" data-preset="' + esc(JSON.stringify({ slot: slot, order: ss.length + 1 })) + '">+ Step</button></div>' +
      (ss.length ? ss.map(function (s) {
        var p = L.get('bprods', s.product);
        var meta = [dayText(s.days)]; if (s.shave === 'Only then') meta.push('Shaving nights only');
        return '<a class="brow" data-act="open" data-c="bsteps" data-id="' + esc(s.id) + '"><span><b>' + esc(s.name) + '</b>' + prodName(s, p) + '<small>' + esc((s.part ? s.part + ' · ' : '') + meta.join(' · ')) + '</small></span>' + (s.treat ? L.chip('Treatment', 'butter') : '') + '</a>';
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
L.SCREENS.beauty = function (tab) { return ({ routine: routineTab, products: productsTab, progress: progressTab }[tab] || todayTab)(); };
})();
