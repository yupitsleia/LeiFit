/* Life OS core: utils, store (Supabase + local cache), UI primitives, generic collection engine.
   Every file runs inside a strict function scope (iOS 16 Safari breaks on block-level functions). */
(function () {
'use strict';
var L = window.L = window.L || {};

/* ---------------- utils ---------------- */
var $ = L.$ = function (id) { return document.getElementById(id); };
var esc = L.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
L.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
var pad = function (n) { return (n < 10 ? '0' : '') + n; };
var ymd = L.ymd = function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
var parse = L.parse = function (s) { if (!s) return null; var p = String(s).slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); };
L.today = function () { return ymd(new Date()); };
L.addDays = function (s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
L.monday = function (s) { var d = parse(s || L.today()); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return ymd(d); };
L.monthKey = function (s) { return String(s || L.today()).slice(0, 7); };
L.daysBetween = function (a, b) { return Math.round((parse(b) - parse(a)) / 864e5); };
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var DOW = L.DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
L.MON = MON;
L.dmy = function (d) { return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2); };
L.dm = function (s) { var d = parse(s); return d ? L.dmy(d) : ''; };
L.fdate = function (s) { var d = parse(s); return d ? L.dmy(d) : ''; };
L.fmonth = function (k) { var p = k.split('-'); return MON[+p[1] - 1] + ' ' + p[0]; };
L.rel = function (s) {
  if (!s) return ''; var n = L.daysBetween(L.today(), s);
  if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
  if (n < 0) return Math.abs(n) + 'd overdue'; if (n < 7) return 'in ' + n + 'd'; return L.fdate(s);
};
L.num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
L.clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
L.sum = function (arr, f) { var s = 0; arr.forEach(function (x) { s += L.num(f ? f(x) : x); }); return s; };

/* money: everything is summed in VND; other currencies use the rate in settings */
L.toVnd = function (amount, cur) { var a = L.num(amount); if (!cur || cur === 'VND') return a; var r = L.num((L.settings().rates || {})[cur]) || { USD: 25000, EUR: 27000 }[cur] || 1; return a * r; };
L.money = function (v, cur) {
  cur = cur || 'VND'; var n = L.num(v);
  if (cur === 'VND') {
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + (a / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + 'B ₫';
    if (a >= 1e6) return s + (a >= 1e8 ? Math.round(a / 1e6) : (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '')) + 'M ₫';
    return s + Math.round(a).toLocaleString('en-US') + ' ₫';
  }
  var sym = { USD: '$', EUR: '€' }[cur];
  return (sym ? sym : '') + n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + (sym ? '' : ' ' + cur);
};
L.moneyFull = function (v) { return Math.round(L.num(v)).toLocaleString('en-US') + ' ₫'; };

/* ---------------- store ---------------- */
var DATA = {};             // coll -> {id: rec}
var IMG = {};              // imgId -> dataURL (memory cache)
var sb = null, uid = null, base = null;
var CACHE = 'lifeos-cache', QUEUE = 'lifeos-queue';
L.data = DATA;
L.all = function (c) { var o = DATA[c] || {}; return Object.keys(o).map(function (k) { return o[k]; }); };
L.get = function (c, id) { return id && DATA[c] ? DATA[c][id] || null : null; };
L.one = function (c, id) { return L.get(c, id) || { id: id }; };
L.settings = function () { return L.get('meta', 'settings') || { id: 'settings' }; };

function cacheLocal() { if (window.LIFE_PREVIEW) return; try { localStorage.setItem(CACHE, JSON.stringify(DATA)); } catch (e) { } }
function loadCache() { try { var d = JSON.parse(localStorage.getItem(CACHE) || '{}'); Object.keys(d).forEach(function (k) { DATA[k] = d[k]; }); } catch (e) { } }
function queue() { try { return JSON.parse(localStorage.getItem(QUEUE) || '[]'); } catch (e) { return []; } }
function setQueue(q) { try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch (e) { } }
function pathOf(c, id) { return base + c + '/' + id; }

function status(t) { var el = $('sync'); if (el) el.textContent = t; }
L.status = status;

async function push(op) {
  if (!sb || !uid) throw new Error('offline');
  if (op.op === 'del') {
    var r1 = await sb.from('docs').delete().eq('path', pathOf(op.c, op.id)); if (r1.error) throw r1.error; return;
  }
  var rec = op.op === 'img' ? { id: op.id, d: IMG[op.id] } : L.get(op.c, op.id);
  if (!rec) return;
  var r2 = await sb.from('docs').upsert({ user_id: uid, path: pathOf(op.c, op.id), data: rec, updated_at: new Date().toISOString() }, { onConflict: 'user_id,path' });
  if (r2.error) throw r2.error;
}
var flushing = false;
async function flush() {
  if (flushing || !sb || !uid) return; flushing = true;
  try {
    while (true) {
      var q = queue(); if (!q.length) break;
      var op = q[0]; await push(op);
      setQueue(queue().filter(function (x) { return x.n !== op.n; }));
    }
    status('Synced');
  } catch (e) { status('Offline: changes saved on this device'); }
  flushing = false;
}
L.flush = flush;
L.sbc = function () { return sb; }; // push reminders call the Edge Function with the signed-in session
function enqueue(op) {
  if (window.LIFE_PREVIEW) return;
  var q = queue().filter(function (x) { return !(x.c === op.c && x.id === op.id && x.op !== 'img'); });
  op.n = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  q.push(op); setQueue(q); flush();
}

L.save = function (c, rec, quiet) {
  if (!rec.id) rec.id = L.uid();
  var now = new Date().toISOString();
  if (!rec.created) rec.created = now; rec.updated = now;
  DATA[c] = DATA[c] || {}; DATA[c][rec.id] = rec;
  cacheLocal(); enqueue({ op: 'set', c: c, id: rec.id });
  if (!quiet) L.render();
  return rec;
};
L.del = function (c, id, quiet) {
  if (DATA[c]) delete DATA[c][id];
  cacheLocal(); enqueue({ op: 'del', c: c, id: id });
  if (!quiet) L.render();
};
L.saveSettings = function (patch) { var s = Object.assign({}, L.settings(), patch, { id: 'settings' }); L.save('meta', s, true); };

/* images live in their own rows so records stay small */
L.saveImg = function (dataUrl) { var id = L.uid(); IMG[id] = dataUrl; enqueue({ op: 'img', c: '_img', id: id }); return 'img:' + id; };
L.imgSrc = function (v) { if (!v) return ''; if (String(v).indexOf('img:') !== 0) return v; var id = v.slice(4); return IMG[id] || ''; };
// Same store for uploaded files (PDF, Word, …): resolve the data URL, fetching it once if needed.
L.getImg = function (v) {
  return new Promise(function (res, rej) {
    if (!v || String(v).indexOf('img:') !== 0) return res(v || '');
    var id = v.slice(4); if (IMG[id]) return res(IMG[id]); if (!sb) return rej(new Error('offline'));
    sb.from('docs').select('data').eq('path', pathOf('_img', id)).maybeSingle().then(function (r) { if (r.data && r.data.data) { IMG[id] = r.data.data.d; res(IMG[id]); } else rej(new Error('missing')); }, rej);
  });
};
var imgWait = {};
L.loadImgs = function (root) {
  (root || document).querySelectorAll('img[data-img]').forEach(function (im) {
    var v = im.getAttribute('data-img'); if (!v) return;
    if (v.indexOf('img:') !== 0) { im.src = v; return; }
    var id = v.slice(4);
    if (IMG[id]) { im.src = IMG[id]; return; }
    if (!sb || imgWait[id]) return; imgWait[id] = 1;
    sb.from('docs').select('data').eq('path', pathOf('_img', id)).maybeSingle().then(function (r) {
      if (r.data && r.data.data) { IMG[id] = r.data.data.d; document.querySelectorAll('img[data-img="' + v + '"]').forEach(function (x) { x.src = IMG[id]; }); }
      delete imgWait[id];
    });
  });
};
L.shrink = function (file, max, q) {
  max = max || 1000; q = q || 0.72;
  return new Promise(function (ok, no) {
    var u = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
      w = Math.round(w * k); h = Math.round(h * k);
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', q));
    };
    im.onerror = function () { URL.revokeObjectURL(u); no(new Error('Could not read image')); };
    im.src = u;
  });
};

// Pictures (16 MB+) are not part of this pull: with them in it, the screen stayed empty until every picture had arrived (30/12).
async function pullAll() {
  var rows = [], from = 0, step = 1000;
  while (true) {
    var r = await sb.from('docs').select('path,data').like('path', base + '%').not('path', 'like', base + '_img/%').order('path').range(from, from + step - 1);
    if (r.error) throw r.error;
    rows = rows.concat(r.data || []);
    if (!r.data || r.data.length < step) break; from += step;
  }
  var pend = {}; queue().forEach(function (o) { pend[o.c + '/' + o.id] = 1; });
  var fresh = {};
  rows.forEach(function (row) {
    var rest = row.path.slice(base.length), i = rest.indexOf('/'); if (i < 0) return;
    var c = rest.slice(0, i), id = rest.slice(i + 1);
    if (c === '_img') return;
    (fresh[c] = fresh[c] || {})[id] = row.data;
  });
  // keep local records that are still waiting to upload
  Object.keys(DATA).forEach(function (c) { Object.keys(DATA[c]).forEach(function (id) { if (pend[c + '/' + id]) (fresh[c] = fresh[c] || {})[id] = DATA[c][id]; }); });
  queue().forEach(function (o) { if (o.op === 'del' && fresh[o.c]) delete fresh[o.c][o.id]; });
  Object.keys(DATA).forEach(function (k) { delete DATA[k]; });
  Object.keys(fresh).forEach(function (k) { DATA[k] = fresh[k]; });
  cacheLocal();
}
L.pullAll = pullAll;
/* the pictures, after the screen is up: only the ones this session does not have yet, a few at a time */
async function pullImgs() {
  var ids = [], from = 0, step = 1000, p = base + '_img/';
  while (true) {
    var r = await sb.from('docs').select('path').like('path', p + '%').order('path').range(from, from + step - 1);
    if (r.error) throw r.error;
    (r.data || []).forEach(function (x) { ids.push(x.path); });
    if (!r.data || r.data.length < step) break; from += step;
  }
  ids = ids.filter(function (x) { return !IMG[x.slice(p.length)]; });
  for (var i = 0; i < ids.length; i += 6) {
    var g = await sb.from('docs').select('path,data').in('path', ids.slice(i, i + 6));
    if (g.error) throw g.error;
    (g.data || []).forEach(function (x) { if (x.data) IMG[x.path.slice(p.length)] = x.data.d; });
  }
}
var imgRun = null;
L.allImgs = function () { return imgRun = imgRun || pullImgs().then(function () { imgRun = null; }, function (e) { imgRun = null; throw e; }); };

/* LeiFit body check-ins (read only) */
L.leifitBody = [];
async function pullLeiFit() {
  try {
    var p = 'data/users/' + uid + '/profile/body/';
    var r = await sb.from('docs').select('data').like('path', p + '%').limit(1000);
    if (!r.error) L.leifitBody = (r.data || []).map(function (x) { return x.data; }).filter(function (b) { return b && b.date; });
  } catch (e) { }
}

/* ---------------- auth + boot ---------------- */
var SB_URL = 'https://ichyjisjuhzxatljbgdw.supabase.co', SB_KEY = 'sb_publishable_bTkEjEsYSs6IZWDTAvNsoQ_7zoZ-7ky';
var lastPull = 0;
async function boot(session) {
  uid = session.user.id; base = 'data/users/' + uid + '/lifeos/';
  L.user = session.user;
  $('auth').hidden = true; status('Syncing…');
  loadCache(); L.ready();
  var fin = pullAll().then(async function () {
    lastPull = Date.now(); await pullLeiFit(); if (L.afterPull) L.afterPull(); L.ready(); flush(); status('Synced');
    setTimeout(function () { L.allImgs().catch(function () { }); }, 3000);
  });
  // slow connection: say so after 15 s, but still show the data when it does arrive
  var slow = setTimeout(function () { status('Slow connection: showing the saved copy, still syncing…'); }, 15000);
  try { await fin; } catch (e) { status('Could not reach the cloud, showing saved copy'); }
  clearTimeout(slow);
}
L.signOut = async function () { try { await sb.auth.signOut(); } catch (e) { } try { localStorage.removeItem(CACHE); localStorage.removeItem(QUEUE); } catch (e) { } location.reload(); };
async function doAuth(signup) {
  var em = $('aEm').value.trim(), pw = $('aPw').value;
  if (!em || pw.length < 6) { $('aMsg').textContent = 'Enter your email and a password of 6+ characters.'; return; }
  $('aMsg').textContent = signup ? 'Creating account…' : 'Signing in…';
  var res = signup ? await sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword({ email: em, password: pw });
  if (res.error) { $('aMsg').textContent = res.error.message; return; }
  if (!res.data.session) { $('aMsg').textContent = 'Check your email and confirm, then sign in here.'; return; }
  boot(res.data.session);
}
L.start = async function () {
  $('aIn').onclick = function () { doAuth(false); };
  $('aUp').onclick = function () { doAuth(true); };
  $('aPw').addEventListener('keydown', function (e) { if (e.key === 'Enter') doAuth(false); });
  window.addEventListener('online', flush);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !window.LIFE_PREVIEW && sb && uid && Date.now() - lastPull > 60000) {
      lastPull = Date.now(); flush().then(pullAll).then(function () { L.render(); }).catch(function () { });
    }
  });
  if (!window.supabase) { $('auth').hidden = false; $('aMsg').textContent = 'Could not load the sync library. Check your connection and reload.'; return; }
  try {
    sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, lock: async function (n, t, fn) { return await fn(); } } });
    var r = await Promise.race([sb.auth.getSession(), new Promise(function (res) { setTimeout(function () { res({ timeout: true }); }, 8000); })]);
    var ses = r && r.data && r.data.session;
    if (ses) boot(ses); else { $('auth').hidden = false; if (r && r.timeout) $('aMsg').textContent = 'Taking too long to connect. Try signing in.'; }
  } catch (e) { $('auth').hidden = false; $('aMsg').textContent = 'Error: ' + (e && e.message || e); }
};

/* ---------------- UI primitives ---------------- */
L.flash = function (t) { var f = $('flash'); f.textContent = t; f.classList.add('on'); clearTimeout(L._ft); L._ft = setTimeout(function () { f.classList.remove('on'); }, 2200); };

var modalStack = [];
L.modal = function (html, opts) {
  opts = opts || {};
  var wrap = document.createElement('div'); wrap.className = 'mwrap';
  wrap.innerHTML = '<div class="modal' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true"><button class="mx" aria-label="Close">×</button>' + html + '</div>';
  document.body.appendChild(wrap); document.body.classList.add('noscroll');
  var close = function () { wrap.remove(); modalStack.pop(); if (!modalStack.length) document.body.classList.remove('noscroll'); if (opts.onClose) opts.onClose(); };
  wrap.querySelector('.mx').onclick = close;
  wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
  modalStack.push(close);
  L.loadImgs(wrap);
  return { el: wrap.querySelector('.modal'), close: close };
};
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modalStack.length) modalStack[modalStack.length - 1](); });
L.confirm = function (msg, yes, label) { // label: a neutral button instead of the red Delete
  var m = L.modal('<h3 class="cfm">' + esc(msg) + '</h3><div class="row end" style="margin-top:16px"><button class="btn ghost" data-n>Cancel</button><button class="btn' + (label ? '' : ' danger') + '" data-y>' + esc(label || 'Delete') + '</button></div>');
  m.el.querySelector('[data-n]').onclick = m.close;
  m.el.querySelector('[data-y]').onclick = function () { m.close(); yes(); };
};
L.barp = function (p) { p = L.clamp(Math.round(L.num(p)), 0, 100); return '<span class="pbar">' + L.bar(p) + '<small>' + p + '%</small></span>'; };
L.bar = function (p, cls) { p = L.clamp(Math.round(L.num(p)), 0, 100); return '<span class="bar ' + (cls || '') + '"><i style="width:' + p + '%"></i></span>'; };
L.ring = function (p, size) {
  p = L.clamp(Math.round(L.num(p)), 0, 100); size = size || 46; var r = 18, c = 2 * Math.PI * r;
  return '<svg class="ringsvg" width="' + size + '" height="' + size + '" viewBox="0 0 44 44"><circle cx="22" cy="22" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="22" cy="22" r="' + r + '" fill="none" stroke="var(--esp)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (c * p / 100) + ' ' + c + '" transform="rotate(-90 22 22)"/><text x="22" y="26" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">' + p + '%</text></svg>';
};
L.empty = function (title, sub) { return '<div class="empty"><div class="stamp">✦</div><b>' + esc(title) + '</b>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>'; };
L.chip = function (t, cls) { return t ? '<span class="chip ' + (cls || '') + '">' + esc(t) + '</span>' : ''; };
var TONE = {
  'Done': 'ok', 'Completed': 'ok', 'Read': 'ok', 'Fully Paid': 'ok', 'Active': 'ok', 'Paid off': 'ok', 'Archived': 'mut', 'Cancelled': 'mut', 'Discontinued': 'mut', 'Dropped': 'mut', 'On Hold': 'mut', 'On hold': 'mut', 'Paused': 'mut',
  'In Progress': 'sky', 'Reading': 'sky', 'In progress': 'sky', 'Planned': 'sky', 'Upcoming': 'sky', 'Planning': 'sky', 'Building': 'sky', 'Launching': 'sky',
  'Urgent': 'bad', 'High': 'warm', 'Unpaid': 'warm', 'Overdue': 'bad', 'Wishlist': 'butter', 'Idea': 'butter', 'To Review': 'butter'
};
L.tone = function (v) { return TONE[v] || ''; };

/* simple svg charts */
L.barChart = function (items, opts) {
  opts = opts || {}; if (!items.length) return '';
  var max = Math.max.apply(null, items.map(function (x) { return Math.max(L.num(x.v), L.num(x.v2)); }).concat([1]));
  return '<div class="hbars">' + items.map(function (x) {
    return '<div class="hb"><span class="hbl">' + esc(x.label) + '</span><span class="hbt"><i style="width:' + (100 * L.num(x.v) / max) + '%;' + (x.color ? 'background:' + x.color : '') + '"></i>' + (x.v2 != null ? '<em style="left:' + (100 * L.num(x.v2) / max) + '%"></em>' : '') + '</span><span class="hbv">' + esc(opts.fmt ? opts.fmt(x.v) : x.v) + (x.v2 != null ? '<small> / ' + esc(opts.fmt ? opts.fmt(x.v2) : x.v2) + '</small>' : '') + '</span></div>';
  }).join('') + '</div>';
};
L.colChart = function (groups, series, fmt) {
  // groups: [{label, vals:[...]}], series: [{name,color}]
  if (!groups.length) return '';
  var max = 1; groups.forEach(function (g) { g.vals.forEach(function (v) { max = Math.max(max, L.num(v)); }); });
  var W = 100 / groups.length;
  var h = '<div class="cols">' + groups.map(function (g) {
    return '<div class="colg" style="width:' + W + '%"><div class="colbars">' + g.vals.map(function (v, i) {
      return '<i title="' + esc(series[i].name + ': ' + (fmt ? fmt(v) : v)) + '" style="height:' + (100 * Math.max(0, L.num(v)) / max) + '%;background:' + series[i].color + '"></i>';
    }).join('') + '</div><span>' + esc(g.label) + '</span></div>';
  }).join('') + '</div><div class="leg">' + series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>'; }).join('') + '</div>';
  return h;
};
L.lineChart = function (pts, opts) {
  // pts: [{x:'YYYY-MM-DD', y:number}], sorted
  opts = opts || {}; pts = pts.filter(function (p) { return p.y != null && p.y !== '' && isFinite(+p.y); });
  if (pts.length < 2) return '<p class="mut sm">Add at least 2 entries to see a chart.</p>';
  var ys = pts.map(function (p) { return +p.y; }); if (opts.target != null && opts.target !== '') ys.push(+opts.target);
  var mn = Math.min.apply(null, ys), mx = Math.max.apply(null, ys); if (mx === mn) { mx += 1; mn -= 1; }
  var padY = (mx - mn) * 0.15; mn -= padY; mx += padY;
  var t0 = parse(pts[0].x).getTime(), t1 = parse(pts[pts.length - 1].x).getTime(); if (t1 === t0) t1 = t0 + 1;
  var X = function (s) { return 30 + 360 * (parse(s).getTime() - t0) / (t1 - t0); }, Y = function (v) { return 10 + 140 * (mx - v) / (mx - mn); };
  var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(+p.y).toFixed(1); }).join(' ');
  // lines in a stretchy SVG; dots and labels in HTML so they never get squashed
  var pc = function (v, of) { return (100 * v / of).toFixed(2) + '%'; };
  var s = '<div class="lchart"><svg class="line" viewBox="0 0 400 175" preserveAspectRatio="none" aria-hidden="true">';
  if (opts.target != null && opts.target !== '') s += '<line x1="30" x2="390" y1="' + Y(+opts.target) + '" y2="' + Y(+opts.target) + '" class="tgt"/>';
  s += '<path d="' + d + '" class="ln"/></svg>';
  pts.forEach(function (p) { s += '<i class="lpt" style="left:' + pc(X(p.x), 400) + ';top:' + pc(Y(+p.y), 175) + '" title="' + L.fdate(p.x) + ': ' + p.y + '"></i>'; });
  s += '<span class="lax" style="left:0;top:0">' + (+mx.toFixed(1)) + '</span><span class="lax" style="left:0;top:' + pc(150, 175) + '">' + (+mn.toFixed(1)) + '</span>';
  if (opts.target != null && opts.target !== '') s += '<span class="lax" style="right:2%;top:calc(' + pc(Y(+opts.target), 175) + ' - 16px)">target ' + opts.target + '</span>';
  s += '<span class="lax" style="left:' + pc(30, 400) + ';bottom:0">' + L.fdate(pts[0].x) + '</span><span class="lax" style="right:' + pc(10, 400) + ';bottom:0">' + L.fdate(pts[pts.length - 1].x) + '</span></div>';
  return s;
};

L.download = function (name, text, type) {
  var b = new Blob([text], { type: type || 'text/plain' }), u = URL.createObjectURL(b), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1000);
};
L.importBackup = async function (obj) {
  if (!obj || obj.app !== 'LifeOS' || !obj.data) throw new Error('Not a Life OS backup');
  var n = 0;
  Object.keys(obj.data).forEach(function (c) { Object.keys(obj.data[c]).forEach(function (id) { DATA[c] = DATA[c] || {}; DATA[c][id] = obj.data[c][id]; enqueue({ op: 'set', c: c, id: id }); n++; }); });
  Object.keys(obj.images || {}).forEach(function (id) { IMG[id] = obj.images[id]; enqueue({ op: 'img', c: '_img', id: id }); });
  cacheLocal(); L.render(); return n;
};
L.exportBackup = function () {
  // include images we have in memory
  var images = {}; JSON.stringify(DATA).replace(/"img:([a-z0-9]+)"/g, function (_, id) { if (IMG[id]) images[id] = IMG[id]; return _; });
  return JSON.stringify({ app: 'LifeOS', exported: new Date().toISOString(), data: DATA, images: images });
};
})();
