/* Keyboard access (30/12 accessibility audit). Works from the outside so screens don't each need their own code:
   1. every [data-act] that is not a real button/link can be reached with Tab and pressed with Enter/Space
   2. a screen redraw keeps the focus where it was
   3. dialogs take the focus, keep it, and give it back when closed
   4. Vision board items: Tab to one, arrows move it, Enter edits, Delete removes */
(function () {
'use strict';
var L = window.L;
var NATIVE = 'a[href],button,input,select,textarea,summary,label,[contenteditable]';
var INNER = 'a,button,input,select,textarea,[data-act],[contenteditable]';
var FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled):not([type=hidden]),select:not(:disabled),textarea:not(:disabled),[tabindex],[contenteditable=true]';

/* ---------- 1. reachable ---------- */
function key(el, label) {
  el.setAttribute('data-kb', ''); el.tabIndex = 0;
  if (!el.getAttribute('role')) el.setAttribute('role', 'button');
  if (label && !el.getAttribute('aria-label')) el.setAttribute('aria-label', label);
}
function reach(el) {
  if (el.matches(NATIVE) || el.hasAttribute('data-kbo') || el.hasAttribute('data-kb') || el.hasAttribute('tabindex')) return;
  el.setAttribute('data-kbo', '');
  if (el.tagName === 'TR') { // a row must stay a row: its first cell's text becomes the button
    var td = el.cells[0]; if (!td) return;
    var s = document.createElement('span'); while (td.firstChild) s.appendChild(td.firstChild); td.appendChild(s); key(s); return;
  }
  if (el.classList.contains('ttbody')) { el.setAttribute('role', 'group'); key(el, 'Add a class'); return; }
  // a card that holds its own checkbox or links: the title is the button, so controls are never nested
  var t = el.querySelector(INNER) ? el.querySelector('.rb b, b') : null;
  if (t && !t.closest('a,button,label')) { key(t); return; }
  var im = el.querySelector('img');
  key(el, (el.textContent || '').trim() ? '' : (im && im.alt) || el.title || 'Open');
}
function scan(root) {
  if (root.nodeType !== 1) return;
  if (root.matches('[data-act]')) reach(root);
  root.querySelectorAll('[data-act]').forEach(reach);
  root.querySelectorAll('.mcal[data-k="month"] .cd[data-d] .dn:not([data-kb])').forEach(function (n) { var d = L.parse(n.parentNode.dataset.d); key(n, d.getDate() + ' ' + L.MON[d.getMonth()] + ', open day'); });
  root.querySelectorAll('.vt:not([tabindex])').forEach(function (t) {
    var im = t.querySelector('img'); t.tabIndex = 0; t.setAttribute('role', 'group');
    t.setAttribute('aria-label', t.classList.contains('vnote') ? 'Note' : 'Picture' + (im && im.alt ? ': ' + im.alt : ''));
  });
}
new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(scan); }); }).observe(document.body, { childList: true, subtree: true });
scan(document.body);
document.addEventListener('keydown', function (e) {
  if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || e.defaultPrevented || !e.target.hasAttribute || !e.target.hasAttribute('data-kb')) return;
  e.preventDefault(); e.target.click();
});

/* ---------- 2. focus survives a redraw ---------- */
function attrs(el) {
  var o = {}; Array.prototype.forEach.call(el.attributes, function (a) { if ((a.name.indexOf('data-') === 0 && a.name.indexOf('data-kb') !== 0) || a.name === 'href') o[a.name] = a.value; }); return o;
}
function alike(d) {
  var ks = Object.keys(d.a);
  return Array.prototype.filter.call(document.querySelectorAll(d.tag), function (x) { return ks.every(function (k) { return x.getAttribute(k) === d.a[k]; }) && !x.closest('.mwrap'); });
}
function kin(d) { return Array.prototype.filter.call(document.querySelectorAll('#main ' + d.tag + '[data-act="' + d.act + '"]'), function (x) { return x.getAttribute('data-c') === (d.a['data-c'] || null) && x.getClientRects().length; }); }
function remember(el) {
  if (!el || el === document.body || !el.closest || !el.closest('#app') || el.isContentEditable) return null;
  if (el.matches('textarea,select,input:not([type=checkbox]):not([type=radio])')) return null; // typing screens look after their own cursor
  var own = el.hasAttribute('data-act') || el.hasAttribute('href') ? el : el.closest('[data-act],[data-id],[data-d]');
  if (!own) return null;
  var d = { tag: own.tagName, a: attrs(own), inner: own !== el }; if (!Object.keys(d.a).length) return null;
  d.i = alike(d).indexOf(own); d.act = own.getAttribute('data-act'); d.n = d.act ? kin(d).indexOf(own) : -1; return d;
}
function restore(d) {
  if (!d || (document.activeElement && document.activeElement !== document.body)) return;
  var m = alike(d), t = m[d.i] || m[0];
  if (!t && d.n >= 0) { var k = kin(d); t = k[Math.min(d.n, k.length - 1)]; } // it left the list (done, deleted): stay at that spot
  if (t && d.inner) t = t.querySelector('[data-kb]') || t;
  if (t) t.focus({ preventScroll: true });
  if (document.activeElement === document.body) { var mn = L.$('main'); mn.tabIndex = -1; mn.focus({ preventScroll: true }); }
}
var draw = L.render;
L.render = function () { var d = remember(document.activeElement); draw.apply(L, arguments); restore(d); };

/* ---------- 3. dialogs ---------- */
var modal = L.modal, n = 0;
function inside(w) { return Array.prototype.filter.call(w.querySelectorAll(FOCUSABLE), function (x) { return x.tabIndex >= 0 && x.getClientRects().length; }); }
L.modal = function (html, opts) {
  opts = Object.assign({}, opts); var from = document.activeElement, d = remember(from), done = opts.onClose;
  opts.onClose = function () {
    if (done) done.apply(null, arguments);
    setTimeout(function () { // after the caller has saved and redrawn
      if (document.activeElement && document.activeElement !== document.body) return;
      if (from && from !== document.body && from.isConnected) from.focus({ preventScroll: true }); else restore(d);
    }, 0);
  };
  var m = modal(html, opts), h = m.el.querySelector('h1,h2,h3');
  if (h) { h.id = h.id || 'dlg' + (++n); m.el.setAttribute('aria-labelledby', h.id); } else m.el.setAttribute('aria-label', 'Dialog');
  m.el.tabIndex = -1; m.el.focus({ preventScroll: true }); // the dialog itself, so no keyboard pops up on the phone; forms may move it on
  return m;
};
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Tab') return;
  var ws = document.querySelectorAll('.mwrap'), w = ws[ws.length - 1]; if (!w) return;
  var f = inside(w); if (!f.length) { e.preventDefault(); return; }
  var a = document.activeElement, first = f[0], last = f[f.length - 1];
  if (!w.contains(a)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && (a === first || a.classList.contains('modal'))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
});

/* ---------- 4. vision board ---------- */
function pick(t) { document.querySelectorAll('.vt.sel').forEach(function (x) { x.classList.remove('sel'); }); t.classList.add('sel'); L.vSelUpdate(); }
document.addEventListener('focusin', function (e) { var t = e.target; if (t.classList && t.classList.contains('vt') && t.matches(':focus-visible') && !t.classList.contains('sel')) pick(t); });
var ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, late;
document.addEventListener('keydown', function (e) {
  var t = e.target; if (!t.classList || !t.classList.contains('vt')) return;
  var r = L.get('vision', t.dataset.id), a = ARROW[e.key]; if (!r) return;
  if (a) {
    e.preventDefault(); var s = e.shiftKey ? 5 : 1;
    r.x = L.clamp(L.num(r.x) + a[0] * s, 0, 100 - (L.num(r.w) || 22)); r.y = L.clamp(L.num(r.y) + a[1] * s, 0, 92);
    t.style.left = r.x + '%'; t.style.top = r.y + '%'; clearTimeout(late); late = setTimeout(function () { L.save('vision', r, true); }, 400);
  } else if (e.key === 'Enter') { e.preventDefault(); if (r.kind === 'note') L.vNoteEdit(t); else { var b = t.querySelector('.vedit'); if (b) b.click(); } }
});
})();
