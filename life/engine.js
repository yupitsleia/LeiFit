/* Generic collection engine: forms, record pages, list / table / board / calendar / gallery views. */
(function () {
'use strict';
var L = window.L, esc = L.esc;
L.C = {};          // collection specs, filled by schema.js
L.acts = {};       // click actions (event delegation)
L.vs = {};         // view state per view key

/* ---------- field rendering ---------- */
function titleOf(c, rec) { var s = L.C[c]; if (!rec) return ''; return rec[s.title || 'name'] || (s.titleFn ? s.titleFn(rec) : '') || 'Untitled'; }
L.titleOf = titleOf;
L.refName = function (c, id) { var r = L.get(c, id); return r ? titleOf(c, r) : ''; };

L.prog = function (c, rec) { var s = L.C[c]; if (s && s.prog) { var p = s.prog(rec); if (p != null && isFinite(p)) return L.clamp(Math.round(p), 0, 100); } return null; };

function fmtVal(f, v, rec) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '';
  switch (f.t) {
    case 'money': return L.money(v, rec && rec[f.cur || 'cur'] || 'VND');
    case 'date': return L.fdate(v);
    case 'check': return v ? '✓' : '';
    case 'rating': return '<span class="stars">' + '★'.repeat(+v) + '<i>' + '★'.repeat(5 - v) + '</i></span>';
    case 'pct': return L.barp(v);
    case 'ref': return esc(L.refName(f.r, v));
    case 'refs': return (v || []).map(function (id) { return esc(L.refName(f.r, id)); }).filter(Boolean).join(', ');
    case 'multi': case 'tags': return (v || []).map(function (x) { return L.chip(x); }).join(' ');
    case 'select': return L.chip(v, L.tone(v));
    case 'swatch': return '<i class="swdot" style="background:' + esc(L.hc(v).sw) + '"></i>';
    case 'url': return '<a href="' + esc(v) + '" target="_blank" rel="noopener" class="lnk" data-stop>Open ↗</a>';
    case 'image': return '<img data-img="' + esc(v) + '" class="thumb" alt="">';
    case 'file': return v && v.ref ? '<a class="lnk fchip" data-act="openfile" data-v="' + esc(v.ref) + '" data-n="' + esc(v.name || 'file') + '">' + esc(v.name || 'File') + '</a>' : '';
    case 'checklist': var d = (v || []).filter(function (x) { return x.done; }).length; return d + '/' + (v || []).length;
    case 'long': return esc(String(v).slice(0, 140)) + (String(v).length > 140 ? '…' : '');
    case 'num': return esc((+v).toLocaleString('en-US'));
    default: return esc(v);
  }
}
L.fmtVal = fmtVal;

/* ---------- form ---------- */
function inputFor(f, v, rec) {
  var id = 'f_' + f.k, ph = f.ph ? ' placeholder="' + esc(f.ph) + '"' : '', req = f.req ? ' required' : '';
  switch (f.t) {
    case 'long': return '<textarea id="' + id + '" rows="' + (f.rows || 4) + '"' + ph + '>' + esc(v || '') + '</textarea>';
    case 'num': case 'pct': return '<input id="' + id + '" type="number" inputmode="decimal" step="any" value="' + esc(v == null ? '' : v) + '"' + ph + '>';
    case 'money': return '<input id="' + id + '" inputmode="decimal" value="' + esc(v == null || v === '' ? '' : (+v).toLocaleString('en-US')) + '" data-money' + ph + '>';
    case 'date': return '<input id="' + id + '" type="date" value="' + esc(v || '') + '">';
    case 'time': return '<input id="' + id + '" type="time" value="' + esc(v || '') + '">';
    case 'url': return '<input id="' + id + '" type="url" inputmode="url" value="' + esc(v || '') + '" placeholder="https://…">';
    case 'check': return '<label class="tick"><input id="' + id + '" type="checkbox"' + (v ? ' checked' : '') + '><span>' + esc(f.cl || 'Yes') + '</span></label>';
    case 'rating': return '<div class="rate" id="' + id + '" data-v="' + (v || 0) + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-n="' + n + '" class="' + (n <= (v || 0) ? 'on' : '') + '">★</button>'; }).join('') + '</div>';
    case 'select':
      var opts = typeof f.o === 'function' ? f.o() : f.o;
      return '<select id="' + id + '"><option value="">—</option>' + opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + (v && opts.indexOf(v) < 0 ? '<option selected>' + esc(v) + '</option>' : '') + '</select>';
    case 'swatch':
      // 23/12 Leia: pick a colour by sight; last dot = her own colour (native picker)
      var so = f.o(), cust = v && so.indexOf(v) < 0 ? v : '', nm = 'sw_' + f.k;
      return '<div class="swatches" id="' + id + '" role="radiogroup">' + so.map(function (o) { return '<label class="sw" title="' + esc(o) + '"><input type="radio" name="' + nm + '" value="' + esc(o) + '"' + (o === v ? ' checked' : '') + '><i style="background:' + L.hc(o).sw + '"></i><span class="vh">' + esc(o) + '</span></label>'; }).join('') +
        '<label class="sw swc" title="My own colour"><input type="radio" name="' + nm + '" value="' + esc(cust || '#C8B6E2') + '"' + (cust ? ' checked' : '') + '><i' + (cust ? ' style="background:' + esc(cust) + '"' : '') + '>+</i><input type="color" value="' + esc(cust || '#C8B6E2') + '" aria-label="My own colour"></label></div>';
    case 'emoji':
      // 23/12 Leia: typing an emoji on Windows is hard, so pick one by tapping; "Other" box for anything else
      var eo = f.o(), eown = v && eo.indexOf(v) < 0 ? v : '', en = 'em_' + f.k;
      return '<div class="swatches emojis" id="' + id + '" role="radiogroup">' + eo.map(function (o) { return '<label class="sw em"><input type="radio" name="' + en + '" value="' + esc(o) + '"' + (o === v ? ' checked' : '') + '><i>' + esc(o) + '</i></label>'; }).join('') +
        '<input class="emo" maxlength="8" value="' + esc(eown) + '" placeholder="+" title="Type your own emoji" aria-label="Your own emoji"></div>';
    case 'multi':
      var mo = typeof f.o === 'function' ? f.o() : f.o; v = v || [];
      if (!mo.length && f.none) return '<p class="mut sm" id="' + id + '">' + esc(f.none) + '</p>';
      return '<div class="pills" id="' + id + '">' + mo.map(function (o) { return '<label><input type="checkbox" value="' + esc(o) + '"' + (v.indexOf(o) >= 0 ? ' checked' : '') + '><span>' + esc(o) + '</span></label>'; }).join('') + '</div>';
    case 'tags': return '<input id="' + id + '" value="' + esc((v || []).join(', ')) + '" placeholder="comma, separated">';
    case 'ref':
      var items = L.all(f.r).filter(function (r) { return !f.rf || f.rf(r, rec) || r.id === v; }).sort(function (a, b) { return titleOf(f.r, a).localeCompare(titleOf(f.r, b)); });
      return '<select id="' + id + '"><option value="">—</option>' + items.map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === v ? ' selected' : '') + '>' + esc(titleOf(f.r, r)) + '</option>'; }).join('') + '</select>';
    case 'refs':
      v = v || []; var its = L.all(f.r).filter(function (r) { return r.id !== rec.id; });
      if (!its.length) return '<p class="mut sm">Nothing to link yet.</p>';
      return '<div class="pills" id="' + id + '">' + its.map(function (r) { return '<label><input type="checkbox" value="' + esc(r.id) + '"' + (v.indexOf(r.id) >= 0 ? ' checked' : '') + '><span>' + esc(titleOf(f.r, r)) + '</span></label>'; }).join('') + '</div>';
    case 'image':
      return '<div class="imgin" id="' + id + '" data-v="' + esc(v || '') + '">' + (v ? '<img data-img="' + esc(v) + '" alt="">' : '') + '<label class="btn ghost sm">' + (v ? 'Change' : 'Add image') + '<input type="file" accept="image/*" hidden></label>' + (v ? ' <button type="button" class="btn ghost sm" data-rm>Remove</button>' : '') + '<input type="url" placeholder="…or paste an image link" value="' + esc(v && v.indexOf('img:') ? v : '') + '"></div>';
    case 'file':
      return '<div class="filein" id="' + id + '" data-v="' + esc(v && v.ref ? JSON.stringify(v) : '') + '">' + (v && v.ref ? '<a class="fchip" data-act="openfile" data-v="' + esc(v.ref) + '" data-n="' + esc(v.name || 'file') + '">' + esc(v.name || 'File') + '</a><span class="mut sm">' + (v.size ? Math.max(1, Math.round(v.size / 1024)) + ' KB' : '') + '</span>' : '<span class="mut sm">No file yet</span>') + '<span class="grow"></span><label class="btn ghost sm">' + (v && v.ref ? 'Replace' : 'Upload file') + '<input type="file" hidden></label>' + (v && v.ref ? '<button type="button" class="btn ghost sm" data-rmf>Remove</button>' : '') + '</div>';
    case 'checklist':
      v = v || [];
      return '<div class="clist" id="' + id + '">' + v.map(function (x) { return clRow(x); }).join('') + '<button type="button" class="btn ghost sm" data-add>+ Add item</button></div>';
    default: return '<input id="' + id + '" value="' + esc(v == null ? '' : v) + '"' + ph + req + '>';
  }
}
function clRow(x) { return '<div class="clr"><input type="checkbox"' + (x.done ? ' checked' : '') + '><input value="' + esc(x.t || '') + '" placeholder="Step"><button type="button" class="x" title="Remove">×</button></div>'; }

function readInput(f, el) {
  if (!el) return undefined;
  switch (f.t) {
    case 'num': case 'pct': return el.value === '' ? '' : +el.value;
    case 'money': return el.value === '' ? '' : L.num(el.value);
    case 'check': return el.checked;
    case 'rating': return +el.getAttribute('data-v') || 0;
    case 'emoji': var eot = el.querySelector('.emo'), ec = el.querySelector('input[type=radio]:checked'); return eot && eot.value.trim() ? eot.value.trim() : (ec ? ec.value : '');
    case 'swatch': var sc = el.querySelector('input[type=radio]:checked'); return sc ? sc.value : '';
    case 'multi': case 'refs': return Array.prototype.map.call(el.querySelectorAll('input:checked'), function (x) { return x.value; });
    case 'tags': return el.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    case 'image': return el.getAttribute('data-v') || '';
    case 'file': try { return JSON.parse(el.getAttribute('data-v') || '""'); } catch (e) { return ''; }
    case 'checklist': return Array.prototype.map.call(el.querySelectorAll('.clr'), function (r) { var i = r.querySelectorAll('input'); return { t: i[1].value.trim(), done: i[0].checked }; }).filter(function (x) { return x.t; });
    default: return el.value.trim();
  }
}
function bindInputs(root) {
  root.querySelectorAll('.rate').forEach(function (r) {
    r.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var n = +b.dataset.n; if (+r.dataset.v === n) n = 0; r.dataset.v = n; r.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', +x.dataset.n <= n); }); });
  });
  root.querySelectorAll('[data-money]').forEach(function (i) {
    i.addEventListener('blur', function () { if (i.value !== '') i.value = L.num(i.value).toLocaleString('en-US'); });
  });
  root.querySelectorAll('.filein').forEach(function (box) {
    var fi = box.querySelector('input[type=file]'), rm = box.querySelector('[data-rmf]');
    if (fi) fi.onchange = function () {
      var fl = fi.files[0]; if (!fl) return;
      if (fl.size > 5 * 1024 * 1024) { L.flash('That file is over 5 MB. Put it in Google Drive and paste the link instead.'); return; }
      var rd = new FileReader();
      rd.onload = function () { var v = { ref: L.saveImg(rd.result), name: fl.name, size: fl.size, type: fl.type }; var nb = document.createElement('div'); nb.innerHTML = inputFor({ k: box.id.slice(2), t: 'file' }, v); var nw = nb.firstChild; box.parentNode.replaceChild(nw, box); bindInputs(nw.parentNode); L.flash('Uploaded ' + fl.name); };
      rd.onerror = function () { L.flash('Could not read that file'); };
      rd.readAsDataURL(fl);
    };
    if (rm) rm.onclick = function () { var nb = document.createElement('div'); nb.innerHTML = inputFor({ k: box.id.slice(2), t: 'file' }, ''); var nw = nb.firstChild; box.parentNode.replaceChild(nw, box); bindInputs(nw.parentNode); };
  });
  root.querySelectorAll('.imgin').forEach(function (box) {
    var file = box.querySelector('input[type=file]'), url = box.querySelector('input[type=url]'), rm = box.querySelector('[data-rm]');
    var setV = function (v) { box.dataset.v = v; var im = box.querySelector('img'); if (!v) { if (im) im.remove(); return; } if (!im) { im = document.createElement('img'); box.insertBefore(im, box.firstChild); } im.src = L.imgSrc(v) || v; };
    file.onchange = function () { var fl = file.files[0]; if (!fl) return; L.shrink(fl, 1000, 0.72).then(function (d) { setV(L.saveImg(d)); }).catch(function () { L.flash('Could not read that image'); }); };
    url.onchange = function () { if (url.value.trim()) setV(url.value.trim()); };
    if (rm) rm.onclick = function () { setV(''); url.value = ''; };
  });
  root.querySelectorAll('.clist').forEach(function (cl) {
    cl.addEventListener('click', function (e) {
      if (e.target.matches('[data-add]')) { var d = document.createElement('div'); d.innerHTML = clRow({}); cl.insertBefore(d.firstChild, e.target); cl.querySelector('.clr:last-of-type input:not([type])') && cl.querySelectorAll('.clr')[cl.querySelectorAll('.clr').length - 1].querySelectorAll('input')[1].focus(); }
      if (e.target.matches('.x')) e.target.closest('.clr').remove();
    });
  });
}
L.bindInputs = bindInputs; L.inputFor = inputFor; L.readInput = readInput;

function visibleFields(spec, rec) { return spec.fields.filter(function (f) { return !f.hide && (!f.when || f.when(rec)); }); }
L.visibleFields = visibleFields;

L.form = function (c, rec, preset, onSaved) {
  var spec = L.C[c]; var isNew = !rec || !rec.id;
  rec = rec ? JSON.parse(JSON.stringify(rec)) : {};
  if (isNew) { spec.fields.forEach(function (f) { if (f.def != null && rec[f.k] == null) rec[f.k] = typeof f.def === 'function' ? f.def() : f.def; }); Object.assign(rec, preset || {}); }
  var fs = visibleFields(spec, rec);
  // New record: only the few fields people fill every time; the rest wait behind "More details".
  var quick = null;
  if (isNew) {
    var qk = spec.quick || fs.filter(function (f) { return !f.hide; }).slice(0, 3).map(function (f) { return f.k; });
    var extra = fs.filter(function (f) { return !(f.req || qk.indexOf(f.k) >= 0 || (preset && preset[f.k] != null && preset[f.k] !== '')); });
    if (extra.length >= 2) quick = extra.map(function (f) { return f.k; });
  }
  var h = '<h2>' + (isNew ? 'New ' + esc(spec.one) : esc(titleOf(c, rec))) + '</h2>' + (spec.formNote ? '<p class="note">' + spec.formNote + '</p>' : '') + '<form class="frm" autocomplete="off">';
  var ends = {}; fs.forEach(function (f) { if (f.range) ends[f.range] = f; });
  fs.forEach(function (f) {
    if (ends[f.k]) return; // drawn together with its start date
    if (f.range) { var e = spec.fields.filter(function (x) { return x.k === f.range; })[0]; h += '<div class="fld wide' + (quick && quick.indexOf(f.k) >= 0 ? ' fmore' : '') + '"><span>Dates</span><div class="drange">' + inputFor(f, rec[f.k], rec) + '<span class="mut" aria-hidden="true">→</span>' + inputFor(e, rec[e.k], rec) + '</div></div>'; return; }
    h += '<label class="fld' + (quick && quick.indexOf(f.k) >= 0 ? ' fmore' : '') + (f.w || f.k === spec.title || ['long', 'multi', 'refs', 'image', 'checklist', 'swatch', 'emoji'].indexOf(f.t) >= 0 ? ' wide' : '') + '"><span>' + esc(f.l) + (f.req ? ' *' : '') + (f.help ? ' <small>' + esc(f.help) + '</small>' : '') + '</span>' + inputFor(f, rec[f.k], rec) + '</label>';
  });
  h += '</form>' + (quick ? '<button type="button" class="btn ghost sm fmorebtn" data-more>More details (' + quick.length + ')</button>' : '') + '<div class="row end mt">' + (isNew ? '' : '<button class="btn ghost danger" data-del>Delete</button><span class="grow"></span>') + '<button class="btn ghost" data-cancel>Cancel</button><button class="btn" data-ok>' + (isNew ? 'Add' : 'Save') + '</button></div>';
  if (!isNew) h += L.linkedHtml(c, rec);
  var m = L.modal(h, { wide: fs.length - (quick ? quick.length : 0) > 6 });
  bindInputs(m.el);
  var mb = m.el.querySelector('[data-more]');
  if (mb) mb.onclick = function () { m.el.querySelector('.frm').classList.add('showmore'); mb.remove(); if (fs.length > 6) m.el.classList.add('wide'); };
  m.el.querySelector('.frm').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); if (e.target.classList.contains('dtx')) e.target.dispatchEvent(new Event('change')); m.el.querySelector('[data-ok]').click(); } });
  var first = m.el.querySelector('input:not([type=checkbox]):not([type=file]),textarea'); if (first && isNew && window.innerWidth > 700) first.focus();
  m.el.querySelector('[data-cancel]').onclick = m.close;
  var del = m.el.querySelector('[data-del]');
  if (del) del.onclick = function () { L.confirm('Delete "' + titleOf(c, rec) + '"?', function () { m.close(); L.del(c, rec.id); if (spec.onDelete) spec.onDelete(rec); L.flash('Deleted'); }); };
  m.el.querySelector('[data-ok]').onclick = function () {
    var miss = null;
    spec.fields.forEach(function (f) { var el = m.el.querySelector('#f_' + f.k); if (!el) return; var v = readInput(f, el); rec[f.k] = v; if (f.req && (v === '' || v == null)) miss = f.l; });
    if (miss) { L.flash(miss + ' is required'); return; }
    var bad = spec.fields.filter(function (f) { return f.range && rec[f.k] && rec[f.range] && rec[f.range] < rec[f.k]; })[0];
    if (bad) { L.flash('The end date is before the start date'); return; }
    if (spec.beforeSave) spec.beforeSave(rec, isNew);
    var saved = L.save(c, rec);
    if (spec.afterSave) spec.afterSave(saved, isNew);
    m.close(); L.flash(isNew ? 'Added' : 'Saved'); if (onSaved) onSaved(saved);
  };
  return m;
};

/* records in other collections that point to this one */
L.backrefs = function (c, id) {
  var out = [];
  Object.keys(L.C).forEach(function (oc) {
    L.C[oc].fields.forEach(function (f) {
      if ((f.t === 'ref' || f.t === 'refs') && f.r === c && !f.noBack) {
        var rows = L.all(oc).filter(function (r) { return f.t === 'ref' ? r[f.k] === id : (r[f.k] || []).indexOf(id) >= 0; });
        out.push({ c: oc, f: f, rows: rows });
      }
    });
  });
  return out;
};
L.linkedHtml = function (c, rec) {
  var spec = L.C[c]; var groups = L.backrefs(c, rec.id).filter(function (g) { return g.rows.length || (spec.links || []).indexOf(g.c) >= 0; });
  if (!groups.length) return '';
  return '<div class="linked">' + groups.map(function (g) {
    var os = L.C[g.c], pre = {}; pre[g.f.k] = g.f.t === 'ref' ? rec.id : [rec.id];
    return '<section><div class="row"><h4>' + esc(os.label) + (g.f.l !== spec.one ? ' <small class="mut">(' + esc(g.f.l) + ')</small>' : '') + '</h4><span class="grow"></span><button class="btn ghost sm" data-act="new" data-c="' + g.c + '" data-preset="' + esc(JSON.stringify(pre)) + '">+ Add</button></div>' +
      (g.rows.length ? '<div class="mini">' + g.rows.map(function (r) { return miniRow(g.c, r); }).join('') + '</div>' : '<p class="mut sm">None yet.</p>') + '</section>';
  }).join('') + '</div>';
};
function miniRow(c, r) {
  var s = L.C[c], p = L.prog(c, r), sub = s.sub ? s.sub(r) : '';
  var chk = s.check ? '<input type="checkbox" class="ck" data-act="tick" data-c="' + c + '" data-id="' + esc(r.id) + '"' + (s.check.is(r) ? ' checked' : '') + '>' : '';
  return '<div class="mrow' + (s.check && s.check.is(r) ? ' done' : '') + (s.cls ? ' ' + s.cls(r) : '') + '">' + chk + '<a data-act="open" data-c="' + c + '" data-id="' + esc(r.id) + '">' + esc(titleOf(c, r)) + '</a><span class="grow"></span>' + (sub ? '<span class="sub">' + sub + '</span>' : '') + (p != null ? '<span class="mp">' + L.barp(p) + '</span>' : '') + '</div>';
}
L.miniRow = miniRow;

/* ---------- collection view ---------- */
L.collView = function (key, c, opts) {
  opts = opts || {}; var spec = L.C[c];
  var st = L.vs[key] = L.vs[key] || { q: '', f: {}, view: opts.view || (spec.views || ['list'])[0], sort: '' };
  var views = opts.views || spec.views || ['list'];
  if (views.indexOf(st.view) < 0) st.view = views[0];
  var filters = (opts.filters || spec.filters || []).map(function (k) { return spec.fields.filter(function (f) { return f.k === k; })[0]; }).filter(Boolean);
  // search + filters only earn their place once there is something to sift (8+ records), or one is already in use
  var many = (opts.where ? L.all(c).filter(opts.where) : L.all(c)).length > 8 || st.q || filters.some(function (f) { return st.f[f.k]; });
  if (!many) filters = [];
  var h = '<div class="cv" id="cv-' + key + '"><div class="tools">';
  if (many) h += '<input class="search" type="search" placeholder="Search ' + esc(spec.label.toLowerCase()) + '…" value="' + esc(st.q) + '" data-search="' + key + '">';
  filters.forEach(function (f) {
    var opts2 = f.t === 'ref' ? L.all(f.r).map(function (r) { return [r.id, titleOf(f.r, r)]; }) : (typeof f.o === 'function' ? f.o() : f.o || []).map(function (o) { return [o, o]; });
    if (f.t === 'tags') { var all = {}; L.all(c).forEach(function (r) { (r[f.k] || []).forEach(function (t) { all[t] = 1; }); }); opts2 = Object.keys(all).sort().map(function (o) { return [o, o]; }); }
    h += '<select data-filter="' + key + '" data-k="' + f.k + '"><option value="">' + esc(f.l) + ': all</option>' + opts2.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (st.f[f.k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
  });
  var total = (opts.where ? L.all(c).filter(opts.where) : L.all(c)).length;
  if (views.length > 1 && (total || st.view !== views[0])) h += '<div class="seg">' + views.map(function (v) { return '<button data-act="view" data-k="' + key + '" data-v="' + v + '" class="' + (st.view === v ? 'on' : '') + '">' + ({ list: 'List', table: 'Table', board: 'Board', calendar: 'Calendar', gallery: 'Gallery', shelf: 'Shelf', collections: 'Collections' })[v] + '</button>'; }).join('') + '</div>';
  h += '<span class="grow"></span>' + (opts.noAdd ? '' : '<button class="btn" data-act="new" data-c="' + c + '" data-preset="' + esc(JSON.stringify(opts.preset || {})) + '">+ ' + esc(opts.addLabel || 'New ' + spec.one.toLowerCase()) + '</button>');
  h += '</div><div class="cvb" id="cvb-' + key + '">' + L.collBody(key, c, opts) + '</div></div>';
  L._cvOpts = L._cvOpts || {}; L._cvOpts[key] = { c: c, opts: opts };
  return h;
};
L.filterRows = function (key, c, opts) {
  var spec = L.C[c], st = L.vs[key];
  var rows = L.all(c);
  if (opts.where) rows = rows.filter(opts.where);
  Object.keys(st.f).forEach(function (k) {
    var v = st.f[k]; if (!v) return; var f = spec.fields.filter(function (x) { return x.k === k; })[0];
    rows = rows.filter(function (r) { var rv = r[k]; return Array.isArray(rv) ? rv.indexOf(v) >= 0 : rv === v; });
  });
  if (st.q) {
    var q = st.q.toLowerCase();
    rows = rows.filter(function (r) { return JSON.stringify(r).toLowerCase().indexOf(q) >= 0; });
  }
  var sort = opts.sort || spec.sort;
  if (sort) rows.sort(sort); else rows.sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
  return rows;
};
L.collBody = function (key, c, opts) {
  var spec = L.C[c], st = L.vs[key], rows = L.filterRows(key, c, opts);
  if (st.view === 'calendar') return L.calView(key, c, rows, opts);
  if (!rows.length) return L.empty(st.q || Object.keys(st.f).some(function (k) { return st.f[k]; }) ? 'Nothing matches' : (opts.emptyTitle || spec.empty || 'Nothing here yet'), opts.emptySub || spec.emptySub);
  if (st.view === 'table') return tableView(c, rows, opts);
  if (st.view === 'board') return boardView(c, rows, opts);
  if (spec.viewFns && spec.viewFns[st.view]) return spec.viewFns[st.view](c, rows, key, opts);
  if (st.view === 'gallery') return galleryView(c, rows);
  return listView(c, rows, opts);
};
L.refreshView = function (key) { var dp = document.querySelector('.docpage'); if (dp) { L.after = function () { var i = document.querySelector('[data-search="' + key + '"]'); if (i && L.vs[key].q) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) { } } }; location.hash = L.C[dp.dataset.c].doc.home.h; return; } var o = L._cvOpts && L._cvOpts[key]; var b = document.getElementById('cvb-' + key); if (o && b) { b.innerHTML = L.collBody(key, o.c, o.opts); L.loadImgs(b); } };

function cardHtml(c, r, opts) {
  var spec = L.C[c], p = L.prog(c, r), sub = spec.sub ? spec.sub(r) : '';
  var img = spec.img && r[spec.img] ? '<img data-img="' + esc(r[spec.img]) + '" class="cimg' + (spec.tall ? ' tall' : '') + '" alt="">' : '';
  var chk = spec.check ? '<input type="checkbox" class="ck" data-act="tick" data-c="' + c + '" data-id="' + esc(r.id) + '"' + (spec.check.is(r) ? ' checked' : '') + ' aria-label="Done">' : '';
  return '<div class="card rec' + (spec.check && spec.check.is(r) ? ' done' : '') + (spec.cls ? ' ' + spec.cls(r) : '') + '" data-act="open" data-c="' + c + '" data-id="' + esc(r.id) + '">' + chk + img + '<div class="rb"><b>' + esc(titleOf(c, r)) + '</b>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + (p != null ? '<div class="pr">' + L.bar(p) + '<small>' + p + '%</small></div>' : '') + '</div></div>';
}
L.cardHtml = cardHtml;
function listView(c, rows, opts) {
  var spec = L.C[c];
  if (opts.groupBy) {
    var f = spec.fields.filter(function (x) { return x.k === opts.groupBy; })[0];
    var order = f && f.o ? (typeof f.o === 'function' ? f.o() : f.o) : [];
    var groups = {}; rows.forEach(function (r) { var g = r[opts.groupBy] || '—'; (groups[g] = groups[g] || []).push(r); });
    var keys = order.filter(function (o) { return groups[o]; }).concat(Object.keys(groups).filter(function (g) { return order.indexOf(g) < 0; }));
    return keys.map(function (g) { return '<h4 class="gh">' + esc(g) + ' <small>' + groups[g].length + '</small></h4><div class="list">' + groups[g].map(function (r) { return cardHtml(c, r, opts); }).join('') + '</div>'; }).join('');
  }
  return '<div class="list">' + rows.map(function (r) { return cardHtml(c, r, opts); }).join('') + '</div>';
}
function tableView(c, rows, opts) {
  var spec = L.C[c]; var cols = (opts.cols || spec.cols || spec.fields.slice(0, 6).map(function (f) { return f.k; })).map(function (k) { return spec.fields.filter(function (f) { return f.k === k; })[0] || { k: k, l: k }; });
  var h = '<div class="tblwrap"><table class="tbl"><thead><tr>' + cols.map(function (f) { return '<th>' + esc(f.l) + '</th>'; }).join('') + (spec.prog ? '<th>Progress</th>' : '') + '</tr></thead><tbody>';
  rows.forEach(function (r) {
    h += '<tr data-act="open" data-c="' + c + '" data-id="' + esc(r.id) + '">' + cols.map(function (f, i) { var v = f.calc ? f.calc(r) : fmtVal(f, r[f.k], r); return '<td' + (i ? '' : ' class="t1"') + ' data-l="' + esc(f.l) + '">' + (i === 0 ? esc(titleOf(c, r)) : v) + '</td>'; }).join('') + (spec.prog ? '<td data-l="Progress">' + (L.prog(c, r) != null ? L.barp(L.prog(c, r)) : '') + '</td>' : '') + '</tr>';
  });
  return h + '</tbody></table></div>';
}
function boardView(c, rows, opts) {
  var spec = L.C[c], gk = opts.group || spec.group; var f = spec.fields.filter(function (x) { return x.k === gk; })[0];
  var cols = (typeof f.o === 'function' ? f.o() : f.o).slice(); if (opts.boardCols) cols = opts.boardCols;
  var h = '<div class="board">';
  cols.forEach(function (col) {
    var rs = rows.filter(function (r) { return (r[gk] || cols[0]) === col; });
    if (opts.hideEmptyCols && !rs.length) return;
    h += '<div class="bcol" data-drop="' + esc(col) + '" data-c="' + c + '" data-k="' + gk + '"><h4>' + esc(col) + ' <small>' + rs.length + '</small></h4>' + rs.map(function (r) { return cardHtml(c, r, opts).replace('class="card rec', 'draggable="true" class="card rec'); }).join('') + '<button class="addc" data-act="new" data-c="' + c + '" data-preset="' + esc(JSON.stringify(Object.assign({}, opts.preset || {}, (function () { var o = {}; o[gk] = col; return o; })()))) + '">+</button></div>';
  });
  return h + '</div>';
}
function galleryView(c, rows) {
  var spec = L.C[c];
  return '<div class="gallery' + (spec.tall ? ' tall' : '') + '">' + rows.map(function (r) {
    var im = spec.img && r[spec.img];
    return '<div class="gcard" data-act="open" data-c="' + c + '" data-id="' + esc(r.id) + '">' + (im ? '<img data-img="' + esc(im) + '" alt="">' : '<div class="gph">' + esc(titleOf(c, r).slice(0, 1)) + '</div>') + '<b>' + esc(titleOf(c, r)) + '</b>' + (spec.sub ? '<div class="sub">' + spec.sub(r) + '</div>' : '') + '</div>';
  }).join('') + '</div>';
}

/* month calendar for any collection with a date field */
L.calView = function (key, c, rows, opts) {
  var spec = L.C[c], st = L.vs[key]; st.month = st.month || L.monthKey();
  var df = opts.date || spec.date;
  var items = {}; rows.forEach(function (r) { var d = r[df]; if (d) (items[d] = items[d] || []).push({ c: c, r: r }); });
  return L.monthGrid(st.month, function (d) { return (items[d] || []).map(function (x) { return '<a class="ev ' + (spec.check && spec.check.is(x.r) ? 'done' : '') + '" data-act="open" data-c="' + x.c + '" data-id="' + esc(x.r.id) + '">' + esc(titleOf(x.c, x.r)) + '</a>'; }).join(''); }, key);
};
L.monthGrid = function (mk, cellFn, key) {
  var p = mk.split('-'), first = new Date(+p[0], +p[1] - 1, 1), start = (first.getDay() + 6) % 7, days = new Date(+p[0], +p[1], 0).getDate();
  var h = '<div class="calhead"><button class="btn ghost sm" data-act="mon" data-k="' + key + '" data-d="-1">‹</button><b>' + L.fmonth(mk) + '</b><button class="btn ghost sm" data-act="mon" data-k="' + key + '" data-d="1">›</button></div><div class="mcal" data-k="' + key + '">' + L.DOW.map(function (d) { return '<i>' + d + '</i>'; }).join('');
  for (var i = 0; i < start; i++) h += '<div class="cd blank"></div>';
  var t = L.today();
  for (var dd = 1; dd <= days; dd++) { var ds = mk + '-' + (dd < 10 ? '0' : '') + dd; var lu = L.lunar ? L.lunar(ds) : null; h += '<div class="cd' + (ds === t ? ' today' : '') + '" data-d="' + ds + '"><span class="dn">' + dd + '</span>' + (lu ? '<span class="lu' + (lu.d === 1 || lu.d === 15 ? ' key' : '') + '" title="Lunar ' + lu.d + '/' + lu.m + '">' + (lu.d === 1 ? lu.d + '/' + lu.m : lu.d) + '</span>' : '') + cellFn(ds) + '</div>'; }
  return h + '</div>';
};

/* ---------- delegated events ---------- */
L.acts.openfile = function (el, e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  var name = el.dataset.n || 'file';
  L.getImg(el.dataset.v).then(function (d) {
    var m = String(d).match(/^data:([^;,]*)(;base64)?,(.*)$/); if (!m) throw new Error('bad');
    var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([arr], { type: m[1] || 'application/octet-stream' }));
    var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
    if (!/pdf|image|text/.test(m[1])) a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }).catch(function () { L.flash('Could not open the file (are you online?)'); });
};
L.acts.open = function (el) { var c = el.dataset.c, r = L.get(c, el.dataset.id); if (!r) return; if (L.C[c].open) L.C[c].open(r); else L.form(c, r); };
L.acts['new'] = function (el) { var pre = {}; try { pre = JSON.parse(el.dataset.preset || '{}'); } catch (e) { } if (L.C[el.dataset.c].create) L.C[el.dataset.c].create(pre); else L.form(el.dataset.c, null, pre); };
L.acts.view = function (el) { L.vs[el.dataset.k].view = el.dataset.v; L.render(); };
L.acts.mon = function (el) { var st = L.vs[el.dataset.k] = L.vs[el.dataset.k] || {}; var mk = st.month || L.monthKey(); var p = mk.split('-'); var d = new Date(+p[0], +p[1] - 1 + (+el.dataset.d), 1); st.month = d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1); L.render(); };
L.acts.tick = function (el, e) { e.stopPropagation(); var c = el.dataset.c, r = L.get(c, el.dataset.id); if (!r) return; L.C[c].check.set(r, el.checked); };
L.acts.go = function (el) { location.hash = el.dataset.h; };

document.addEventListener('click', function (e) {
  if (e.target.closest('[data-stop]')) return;
  var el = e.target.closest('[data-act]'); if (!el) return;
  var a = L.acts[el.dataset.act]; if (!a) return;
  if (el.tagName !== 'INPUT') e.preventDefault();
  a(el, e);
});
document.addEventListener('change', function (e) {
  if (e.target.type === 'radio' && e.target.closest('.emojis')) { var eb = e.target.closest('.emojis').querySelector('.emo'); if (eb) eb.value = ''; }
});
document.addEventListener('input', function (e) {
  var cp = e.target.type === 'color' && e.target.closest('.swc');
  if (cp) { var rr = cp.querySelector('input[type=radio]'); rr.value = e.target.value; rr.checked = true; cp.querySelector('i').style.background = e.target.value; cp.querySelector('i').textContent = ''; return; }
  if (e.target.classList && e.target.classList.contains('emo') && e.target.value) Array.prototype.forEach.call(e.target.parentNode.querySelectorAll('input[type=radio]'), function (r) { r.checked = false; });
  var k = e.target.dataset && e.target.dataset.search; if (!k) return;
  L.vs[k].q = e.target.value; L.refreshView(k);
});
document.addEventListener('change', function (e) {
  var k = e.target.dataset && e.target.dataset.filter; if (!k) return;
  L.vs[k].f[e.target.dataset.k] = e.target.value; L.refreshView(k);
});
/* board drag and drop (desktop) */
var dragId = null, dragC = null;
document.addEventListener('dragstart', function (e) { var c = e.target.closest && e.target.closest('.rec'); if (!c) return; dragId = c.dataset.id; dragC = c.dataset.c; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) { } });
document.addEventListener('dragover', function (e) { var col = e.target.closest && e.target.closest('[data-drop]'); if (col && dragId) { e.preventDefault(); col.classList.add('over'); } });
document.addEventListener('dragleave', function (e) { var col = e.target.closest && e.target.closest('[data-drop]'); if (col) col.classList.remove('over'); });
document.addEventListener('drop', function (e) {
  var col = e.target.closest && e.target.closest('[data-drop]'); if (!col || !dragId) return; e.preventDefault();
  var r = L.get(dragC, dragId); if (r) { r[col.dataset.k] = col.dataset.drop; var spec = L.C[dragC]; if (spec.beforeSave) spec.beforeSave(r, false); L.save(dragC, r); if (spec.afterSave) spec.afterSave(r, false); }
  dragId = null;
});

/* ---------- dates typed as dd/mm/yy everywhere ----------
   The browser's date box follows its own language (often mm/dd/yyyy). Each one gets a text box that reads and
   shows dd/mm/yy, and a calendar button; the real date input stays (hidden) so every reader of .value still works. */
function dParse(t) {
  t = String(t || '').trim().toLowerCase(); if (!t) return '';
  var td = L.today();
  if (t === 'today' || t === 'hôm nay' || t === 'hnay' || t === 'tod') return td;
  if (t === 'tomorrow' || t === 'mai' || t === 'tmr' || t === 'ngày mai') return L.addDays(td, 1);
  if (t === 'yesterday' || t === 'hôm qua') return L.addDays(td, -1);
  var pl = t.match(/^\+(\d+)$/); if (pl) return L.addDays(td, +pl[1]);
  var wd = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0, t2: 1, t3: 2, t4: 3, t5: 4, t6: 5, t7: 6, cn: 0 }, k = t.slice(0, 3).replace(/\s/g, '');
  if (wd[t] != null || wd[k] != null) { var want = wd[t] != null ? wd[t] : wd[k], d0 = L.parse(td), n = (want - d0.getDay() + 7) % 7 || 7; return L.addDays(td, n); }
  var m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?$/);
  if (!m) { var iso = t.match(/^\d{4}-\d{2}-\d{2}$/); return iso ? t : null; }
  var dd = +m[1], mm = +m[2], yy = m[3] ? +m[3] : null, now = L.parse(td);
  if (yy == null) { yy = now.getFullYear(); } else if (yy < 100) yy += 2000;
  var dt = new Date(yy, mm - 1, dd); if (dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
  return yy + '-' + ('0' + mm).slice(-2) + '-' + ('0' + dd).slice(-2);
}
L.dParse = dParse;
function dateFix(n) {
  if (n.dataset.dfx || !n.parentNode) return; n.dataset.dfx = '1';
  var w = document.createElement('span'); w.className = 'dfx';
  n.parentNode.insertBefore(w, n);
  var t = document.createElement('input'); t.type = 'text'; t.className = 'dtx'; t.placeholder = 'dd/mm/yy'; t.autocomplete = 'off';
  t.setAttribute('aria-label', (n.getAttribute('aria-label') || 'Date') + ' (dd/mm/yy)');
  var b = document.createElement('span'); b.className = 'dcal'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  w.appendChild(t); w.appendChild(b); w.appendChild(n); n.classList.add('dnat'); n.tabIndex = -1;
  var show = function () { t.value = n.value ? L.fdate(n.value) : ''; };
  show();
  n.addEventListener('change', show); n.addEventListener('input', show);
  n.addEventListener('click', function () { if (n.showPicker) { try { n.showPicker(); } catch (e) { } } });
  t.addEventListener('change', function () {
    var v = dParse(t.value);
    if (v === null) { t.classList.add('bad'); L.flash('Type the date as dd/mm/yy (or today, mai, fri, +3)'); return; }
    t.classList.remove('bad');
    if (v !== n.value) { n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); }
    show();
  });
}
L.dateFix = function (root) { (root || document).querySelectorAll('input[type=date]:not([data-dfx])').forEach(dateFix); };
if (window.MutationObserver) new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { L.dateFix(); return; } }).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- one-line task add: "Call mom fri !high #health" ---------- */
L.parseTask = function (txt) {
  var r = { name: '', due: '', pri: 'Medium', area: '' }, words = String(txt || '').trim().split(/\s+/), keep = [];
  var areas = L.all('areas');
  var pmap = { '!!': 'Urgent', '!urgent': 'Urgent', '!high': 'High', '!h': 'High', '!low': 'Low', '!l': 'Low', '!med': 'Medium' };
  for (var i = 0; i < words.length; i++) {
    var w = words[i], lw = w.toLowerCase();
    if (pmap[lw]) { r.pri = pmap[lw]; continue; }
    var tc = { '#work': 'Work', '#cv': 'Work', '#home': 'Home', '#nha': 'Home', '#nhà': 'Home', '#personal': 'Personal', '#me': 'Personal', '#cn': 'Personal' }[lw];
    if (tc) { r.cat = tc; continue; }
    if (lw.charAt(0) === '#' && lw.length > 1) { var q = lw.slice(1), a = areas.filter(function (x) { return String(x.name).toLowerCase().replace(/[^a-z0-9à-ỹ]/g, '').indexOf(q) === 0; })[0]; if (a) { r.area = a.id; continue; } }
    if (lw === 'hôm' && (words[i + 1] || '').toLowerCase() === 'nay') { r.due = L.today(); i++; continue; }
    if (lw === 'ngày' && (words[i + 1] || '').toLowerCase() === 'mai') { r.due = L.addDays(L.today(), 1); i++; continue; }
    var d = /^(today|tomorrow|tmr|mai|hnay|mon|tue|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|t[2-7]|cn|\+\d+|\d{1,2}[\/.]\d{1,2}([\/.]\d{2,4})?)$/.test(lw) ? dParse(lw) : null;
    if (d) { r.due = d; continue; }
    var tm = /^(\d{1,2})(?:h(\d{2})?|:(\d{2})|(am|pm))$/.exec(lw); // 24/12: "8h", "8h30", "20:15", "8pm" = reminder time
    if (tm && +tm[1] < 24) { var hh = +tm[1] + (tm[4] === 'pm' && +tm[1] < 12 ? 12 : 0), mm = +(tm[2] || tm[3] || 0); if (mm < 60) { r.time = ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2); continue; } }
    keep.push(w);
  }
  r.name = keep.join(' ');
  return r;
};
L.qaddHtml = function (preset) {
  return '<form class="qadd" data-preset="' + esc(JSON.stringify(preset || {})) + '"><input class="qin" placeholder="+ Add a task" aria-label="Add a task" title="Shortcuts: mai, fri, 24/12, +3 for the date · 8h, 20:30 to be reminded · !high, !low · #work, #home, #personal"></form>';
};
document.addEventListener('submit', function (e) {
  var f = e.target; if (!f.classList || !f.classList.contains('qadd')) return; e.preventDefault();
  var inp = f.querySelector('.qin'), r = L.parseTask(inp.value); if (!r.name) return;
  var pre = {}; try { pre = JSON.parse(f.dataset.preset || '{}'); } catch (x) { }
  var rec = Object.assign({ status: 'To Do', repeat: 'None' }, pre, { name: r.name, pri: r.pri });
  if (r.due) rec.due = r.due; if (r.time) { rec.time = r.time; if (!rec.due) rec.due = L.today(); } if (r.area) rec.area = r.area; if (r.cat) rec.cat = r.cat;
  L.save('tasks', rec);
  L.flash('Added' + (rec.due ? ' · due ' + L.fdate(rec.due) : '') + (rec.time ? ' · 🔔 ' + rec.time : '') + (rec.pri !== 'Medium' ? ' · ' + rec.pri : ''));
  setTimeout(function () { var n = document.querySelector('.qadd .qin'); if (n) n.focus(); }, 60);
});
})();
