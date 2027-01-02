/* Document pages: Knowledge Hub + Design knowledge entries open as a
   writing page (like Notion / Word) instead of a form.
   Route: #/doc/<collection>/<id>. Body is stored as clean HTML in spec.doc.body. */
(function () {
'use strict';
var L = window.L, esc = L.esc;

/* ---------- colours: only app tokens, stored as classes ---------- */
var TC = [['def', 'Default'], ['rose', 'Rose'], ['sky', 'Sky'], ['butter', 'Butter'], ['mut', 'Soft brown']];
var HL = [['none', 'None'], ['rose', 'Rose'], ['sky', 'Sky'], ['butter', 'Butter']];
// execCommand needs a real colour, so we paint with a code colour and swap it for a class
var TSENT = { def: '#010101', rose: '#010102', sky: '#010103', butter: '#010104', mut: '#010105' };
var HSENT = { none: '#020201', rose: '#020202', sky: '#020203', butter: '#020204' };
function rgbKey(v) {
  if (!v) return '';
  v = String(v).trim().toLowerCase();
  var m = v.match(/^#([0-9a-f]{6})$/);
  if (m) return [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16); }).join(',');
  m = v.match(/^rgba?\(([^)]+)\)/);
  if (m) return m[1].split(',').slice(0, 3).map(function (x) { return String(parseInt(x, 10)); }).join(',');
  return '';
}
var TMAP = {}, HMAP = {};
Object.keys(TSENT).forEach(function (k) { TMAP[rgbKey(TSENT[k])] = 'tc-' + k; });
Object.keys(HSENT).forEach(function (k) { HMAP[rgbKey(HSENT[k])] = 'hl-' + k; });
var OKCLASS = /^(tc-(def|rose|sky|butter|mut)|hl-(none|rose|sky|butter))$/;

/* ---------- sanitiser (also used for pasted content) ---------- */
var KEEP = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, DEL: 1, H1: 1, H2: 1, H3: 1, UL: 1, OL: 1, LI: 1, BLOCKQUOTE: 1, A: 1, SPAN: 1, IMG: 1, HR: 1, CODE: 1, PRE: 1, DIV: 1 };
var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, LINK: 1, META: 1, TITLE: 1, SVG: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1, FORM: 1, INPUT: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1, NOSCRIPT: 1, HEAD: 1 };
var RENAME = { H4: 'H3', H5: 'H3', H6: 'H3', MARK: 'SPAN', FONT: 'SPAN' };

function clean(root, keepColour) {
  Array.prototype.slice.call(root.childNodes).forEach(function (n) {
    if (n.nodeType === 8) { n.remove(); return; }
    if (n.nodeType !== 1) return;
    var tag = n.tagName;
    if (DROP[tag]) { n.remove(); return; }
    // colour classes from our own commands
    var cls = [];
    if (keepColour) {
      var fc = tag === 'FONT' ? n.getAttribute('color') : '', st = n.style || {};
      var tk = TMAP[rgbKey(fc)] || TMAP[rgbKey(st.color)], hk = HMAP[rgbKey(st.backgroundColor)];
      if (tk) cls.push(tk); if (hk) cls.push(hk);
      (n.getAttribute('class') || '').split(/\s+/).forEach(function (c) { if (OKCLASS.test(c) && cls.indexOf(c) < 0) cls.push(c); });
    }
    if (RENAME[tag]) {
      var r = document.createElement(RENAME[tag]);
      while (n.firstChild) r.appendChild(n.firstChild);
      n.parentNode.replaceChild(r, n); n = r; tag = r.tagName;
    }
    if (!KEEP[tag]) {
      // unknown wrapper (table, section…): keep its text, drop the tag
      clean(n, keepColour);
      var blockish = /^(TABLE|TBODY|TR|TD|TH|SECTION|ARTICLE|HEADER|FOOTER|MAIN|ASIDE|NAV|FIGURE|FIGCAPTION|DL|DT|DD)$/.test(tag);
      if (blockish && n.textContent.trim()) { var d = document.createElement('div'); while (n.firstChild) d.appendChild(n.firstChild); n.parentNode.replaceChild(d, n); return; }
      while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n);
      n.remove(); return;
    }
    // attributes: allow-list
    var href = n.getAttribute('href'), dimg = n.getAttribute('data-img') || n.getAttribute('src');
    Array.prototype.slice.call(n.attributes).forEach(function (a) { n.removeAttribute(a.name); });
    if (tag === 'A') {
      if (href && /^(https?:|mailto:)/i.test(href)) { n.setAttribute('href', href); n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); }
    }
    if (tag === 'IMG') {
      if (dimg && /^(img:|https:)/i.test(dimg)) n.setAttribute('data-img', dimg); else { n.remove(); return; }
      n.setAttribute('alt', '');
    }
    if (cls.length && (tag === 'SPAN' || tag === 'A' || tag === 'B' || tag === 'STRONG' || tag === 'I' || tag === 'EM' || tag === 'U')) n.setAttribute('class', cls.join(' '));
    clean(n, keepColour);
    if (tag === 'P' && n.querySelector('ul,ol,h1,h2,h3,blockquote,p,div')) { while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n); n.remove(); return; }
    if (tag === 'SPAN' && !n.getAttribute('class')) { while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n); n.remove(); }
  });
  return root;
}
function frag(html) { var t = document.createElement('template'); t.innerHTML = html || ''; return t.content; }
function toHtml(f) { var d = document.createElement('div'); d.appendChild(f); return d.innerHTML; }

/* old plain-text notes become paragraphs */
function isHtml(v) { return /<(p|div|br|h[1-6]|ul|ol|li|b|i|u|s|strong|em|span|a|img|blockquote)\b/i.test(String(v || '')); }
function textToHtml(v) {
  v = String(v || '').replace(/\r/g, '').trim();
  if (!v) return '';
  return v.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
}
L.docHtml = function (v) { return isHtml(v) ? toHtml(clean(frag(v), true)) : textToHtml(v); };
/* plain text of a body, for previews */
L.docText = function (v) { if (!isHtml(v)) return String(v || ''); var d = document.createElement('div'); d.innerHTML = L.docHtml(v).replace(/<\/h[1-3]>/g, '$&\u0001').replace(/<\/(p|div|li|blockquote)>/g, '$&\u0002').replace(/<br>/g, ' '); return d.textContent.replace(/\s*\u0001[\s\u0001\u0002]*/g, ': ').replace(/\s*\u0002[\s\u0002]*/g, ' · ').replace(/\s+/g, ' ').replace(/^[:· ]+|[:· ]+$/g, '').trim(); };

function serialize(body) {
  var c = body.cloneNode(true);
  c.querySelectorAll('img[data-img]').forEach(function (im) { im.removeAttribute('src'); });
  var f = document.createDocumentFragment(); while (c.firstChild) f.appendChild(c.firstChild);
  var h = toHtml(clean(f, true)).trim();
  var probe = document.createElement('div'); probe.innerHTML = h;
  if (!probe.textContent.trim() && !probe.querySelector('img,hr')) return '';
  return h;
}

/* ---------- page ---------- */
var fresh = null; // id of a just-created, still empty entry
L.docOpen = function (c, id) { location.hash = '#/doc/' + c + '/' + id; };
L.docNew = function (c, pre) {
  var spec = L.C[c], rec = {};
  spec.fields.forEach(function (f) { if (f.def != null) rec[f.k] = typeof f.def === 'function' ? f.def() : f.def; });
  Object.assign(rec, pre || {}); rec.title = rec.title || '';
  rec = L.save(c, rec, true); fresh = rec.id;
  L.docOpen(c, rec.id);
};

function homeOf(c) { return L.C[c].doc.home; }

var ICON_IMG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/><path d="M4 18l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
function coverHtml(v) {
  var menu = '<div class="dcmenu" id="dCovM" hidden><button type="button" data-cov="up">' + (v ? 'Replace picture' : 'Upload picture') + '</button><button type="button" data-cov="link">Paste image link</button>' + (v ? '<button type="button" data-cov="rm" class="dcrm">Remove cover</button>' : '') + '</div>';
  if (!v) return '<div class="dcovadd"><button type="button" class="dcovbtn ghosty" data-cov="menu">' + ICON_IMG + '<span>Add cover</span></button>' + menu + '</div>';
  return '<div class="dcover"><img data-img="' + esc(v) + '" alt=""><p class="dcoverr" hidden>This link is not a picture. Use ' + ICON_IMG + ' to replace it.</p>' +
    '<button type="button" class="dcovbtn" data-cov="menu" title="Change cover" aria-label="Change cover">' + ICON_IMG + '</button>' + menu + '</div>';
}
L.docPage = function (c, id) {
  var spec = L.C[c], rec = L.get(c, id);
  var home = homeOf(c);
  if (!spec || !spec.doc) return '<div class="card">This page can\'t open here.</div>';
  if (!rec) return '<div class="card">This entry was deleted. <a href="' + home.h + '">Back to ' + esc(home.name) + '</a></div>';
  var bk = spec.doc.body;
  var props = L.visibleFields(spec, rec).filter(function (f) { return f.k !== 'title' && f.k !== bk && f.k !== spec.img; });
  var cover = spec.img && rec[spec.img];
  var tb = function (cmd, label, title, extra) { return '<button type="button" data-cmd="' + cmd + '" title="' + esc(title) + '"' + (extra || '') + '>' + label + '</button>'; };
  var h = '<div class="docpage" data-c="' + c + '" data-id="' + esc(id) + '">' +
    '<div class="dtop"><a href="' + home.h + '" class="dicon dback" title="Back to ' + esc(home.name) + '" aria-label="Back to ' + esc(home.name) + '">←</a><span class="grow"></span>' +
    '<span class="dsave" id="dSave">Saved</span>' +
    '<button type="button" class="dicon" data-cmd="undo" title="Undo (Ctrl+Z)">↶</button><button type="button" class="dicon" data-cmd="redo" title="Redo (Ctrl+Y)">↷</button>' +
    '<button type="button" class="dicon ddel" id="dDel" title="Delete this entry" aria-label="Delete this entry"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 7h16M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7M6.5 7l.9 12.2c.1.5.5.8 1 .8h7.2c.5 0 .9-.3 1-.8L17.5 7M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
    '<div class="dgrid"><article class="dpaper">' +
    '<div id="dCoverW">' + coverHtml(cover) + '</div><input type="file" accept="image/*" id="dCovF" hidden>' +
    '<textarea class="dtitle" id="dTitle" rows="1" placeholder="' + esc(spec.doc.titlePh ? spec.doc.titlePh(rec) : 'Untitled') + '" aria-label="Title">' + esc(rec.title || '') + '</textarea>' +
    '<div class="dtool" id="dTool" role="toolbar" aria-label="Formatting">' +
      '<span class="dgrp">' + tb('p', 'Text', 'Normal text') + tb('h1', 'H1', 'Big heading') + tb('h2', 'H2', 'Medium heading') + tb('h3', 'H3', 'Small heading') + '</span>' +
      '<span class="dgrp">' + tb('bold', '<b>B</b>', 'Bold (Ctrl+B)') + tb('italic', '<i>I</i>', 'Italic (Ctrl+I)') + tb('underline', '<u>U</u>', 'Underline (Ctrl+U)') + tb('strikeThrough', '<s>S</s>', 'Strikethrough') + '</span>' +
      '<span class="dgrp dpopw">' + tb('colour', '<span class="dA">A</span>', 'Text colour and highlight', ' aria-haspopup="true"') +
        '<div class="dpop" id="dPop" hidden><small>Text colour</small><div class="dsw">' + TC.map(function (t) { return '<button type="button" data-tc="' + t[0] + '" title="' + t[1] + '" class="sw tc-' + t[0] + '">A</button>'; }).join('') + '</div>' +
        '<small>Highlight</small><div class="dsw">' + HL.map(function (t) { return '<button type="button" data-hl="' + t[0] + '" title="' + t[1] + '" class="sw hl-' + t[0] + '">' + (t[0] === 'none' ? '⌀' : '') + '</button>'; }).join('') + '</div></div></span>' +
      '<span class="dgrp">' + tb('insertUnorderedList', '•&nbsp;List', 'Bullet list') + tb('insertOrderedList', '1.&nbsp;List', 'Numbered list') + tb('quote', '❝', 'Quote') + tb('hr', '—', 'Divider') + '</span>' +
      '<span class="dgrp">' + tb('link', 'Link', 'Add link (Ctrl+K)') + tb('image', 'Image', 'Insert picture') + tb('removeFormat', 'Clear', 'Clear formatting') + '</span>' +
      '<input type="file" accept="image/*" id="dImg" hidden multiple>' +
    '</div>' +
    '<div class="dbody" id="dBody" contenteditable="true" spellcheck="true" data-ph="' + esc(spec.doc.bodyPh || 'Start writing… (tip: select text to style it)') + '">' + L.docHtml(rec[bk]) + '</div>' +
    '</article><aside class="dside"><h4>Details</h4><div class="frm dprops" id="dProps">' +
    props.map(function (f) { return '<label class="fld"><span>' + esc(f.l) + (f.help ? ' <small>' + esc(f.help) + '</small>' : '') + '</span>' + L.inputFor(f, rec[f.k], rec) + '</label>'; }).join('') +
    '</div>' + L.linkedHtml(c, rec) + '<p class="mut sm dmeta">Last edited ' + L.fdate((rec.updated || rec.created || '').slice(0, 10)) + '</p></aside></div></div>';
  L.after = function () { bind(c, id); };
  return h;
};

var leave = null;
L.docLeave = function () { if (leave) { var f = leave; leave = null; f(); } };

function bind(c, id) {
  var spec = L.C[c], bk = spec.doc.body, home = homeOf(c);
  var page = document.querySelector('.docpage'); if (!page) return;
  var body = document.getElementById('dBody'), title = document.getElementById('dTitle'), tool = document.getElementById('dTool');
  var pop = document.getElementById('dPop'), saveEl = document.getElementById('dSave'), props = document.getElementById('dProps');
  try { document.execCommand('styleWithCSS', false, false); document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { }
  L.bindInputs(props);
  L.loadImgs(page);
  var covW = document.getElementById('dCoverW'), covF = document.getElementById('dCovF');
  var wireCover = function () {
    var im = covW.querySelector('.dcover img');
    if (im) im.addEventListener('error', function () { im.hidden = true; covW.querySelector('.dcoverr').hidden = false; });
  };
  var setCover = function (v) {
    var rec = L.get(c, id); if (!rec) return;
    rec[spec.img] = v || ''; L.save(c, rec, true);
    covW.innerHTML = coverHtml(v); L.loadImgs(covW); wireCover(); setState('Saved');
  };
  wireCover();
  covW.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cov]'); if (!b) return;
    var menu = document.getElementById('dCovM'), k = b.dataset.cov;
    if (k === 'menu') { menu.hidden = !menu.hidden; return; }
    menu.hidden = true;
    if (k === 'up') covF.click();
    if (k === 'rm') setCover('');
    if (k === 'link') {
      var m = L.modal('<h2>Cover picture link</h2><form class="frm"><label class="fld wide"><span>Image address <small>a link that ends in .jpg / .png, not a post link</small></span><input id="dCovU" type="url" inputmode="url" placeholder="https://…"></label></form><div class="row end mt"><button class="btn ghost" data-x>Cancel</button><button class="btn" data-ok>Use picture</button></div>');
      var inp = m.el.querySelector('#dCovU'); setTimeout(function () { inp.focus(); }, 30);
      var ok = function () { var u = inp.value.trim(); m.close(); if (!u) return; if (!/^https:/i.test(u)) u = 'https://' + u.replace(/^http:\/\//i, ''); setCover(u); };
      m.el.querySelector('[data-x]').onclick = m.close; m.el.querySelector('[data-ok]').onclick = ok;
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
    }
  });
  covF.addEventListener('change', function () { var f = covF.files[0]; covF.value = ''; if (!f) return; L.shrink(f, 1600, 0.8).then(function (d) { setCover(L.saveImg(d)); }).catch(function () { L.flash('Could not read that image'); }); });
  document.addEventListener('click', function (e) { var mm = document.getElementById('dCovM'); if (mm && !mm.hidden && !e.target.closest('#dCoverW')) mm.hidden = true; });

  var grow = function () { title.style.height = 'auto'; title.style.height = title.scrollHeight + 'px'; };
  grow(); setTimeout(grow, 60); if (document.fonts && document.fonts.ready) document.fonts.ready.then(grow); window.addEventListener('resize', function () { if (document.body.contains(title)) grow(); });

  /* saving */
  var timer = null, dirty = false;
  var setState = function (t) { saveEl.textContent = t; saveEl.classList.toggle('busy', t !== 'Saved'); };
  var doSave = function () {
    clearTimeout(timer); timer = null; if (!dirty) return; dirty = false;
    var rec = L.get(c, id); if (!rec) return;
    rec.title = title.value.trim();
    rec[bk] = serialize(body);
    L.visibleFields(spec, rec).forEach(function (f) { var el = document.getElementById('f_' + f.k); if (el && f.k !== 'title' && f.k !== bk) rec[f.k] = L.readInput(f, el); });
    L.save(c, rec, true);
    setState('Saved');
  };
  var later = function (ms) { dirty = true; setState('Saving…'); clearTimeout(timer); timer = setTimeout(doSave, ms || 700); };
  leave = function () {
    doSave();
    var rec = L.get(c, id);
    if (rec && fresh === id && !String(rec.title || '').trim() && !rec[bk]) L.del(c, id, true);
    if (fresh === id) fresh = null;
  };
  window.addEventListener('beforeunload', doSave);
  document.addEventListener('visibilitychange', function () { if (document.hidden) doSave(); });

  title.addEventListener('input', function () { grow(); later(); });
  title.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); body.focus(); placeCaret(body, true); } });
  var inExec = false;
  body.addEventListener('input', function () { if (!inExec) tidyColours(); later(); });
  props.addEventListener('input', function () { later(500); });
  props.addEventListener('change', function () { later(200); });
  props.addEventListener('click', function () { later(400); });
  if (window.MutationObserver) props.querySelectorAll('.imgin').forEach(function (box) { new MutationObserver(function () { later(200); }).observe(box, { attributes: true, attributeFilter: ['data-v'] }); });
  if (!title.value && window.innerWidth > 700) title.focus();

  document.getElementById('dDel').onclick = function () {
    L.confirm('Delete "' + (title.value.trim() || 'Untitled') + '"?', function () { leave = null; clearTimeout(timer); L.del(c, id, true); L.flash('Deleted'); location.hash = home.h; });
  };

  /* selection keeping (toolbar buttons must not steal it) */
  var range = null;
  var keep = function () { var s = window.getSelection(); if (s.rangeCount && body.contains(s.getRangeAt(0).commonAncestorContainer)) range = s.getRangeAt(0).cloneRange(); };
  var restore = function () { body.focus(); if (!range) return; var s = window.getSelection(); s.removeAllRanges(); s.addRange(range); };
  document.addEventListener('selectionchange', function () { if (!document.body.contains(body)) return; keep(); paintTool(); });
  tool.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
  pop.addEventListener('mousedown', function (e) { e.preventDefault(); });

  var exec = function (cmd, val) { restore(); inExec = true; try { document.execCommand(cmd, false, val == null ? null : val); } finally { inExec = false; } tidyColours(true); keep(); later(); paintTool(); };
  var block = function (tag) {
    restore();
    var cur = blockOf();
    if (cur && cur.tagName === tag.toUpperCase() && tag !== 'p') tag = 'p';
    document.execCommand('formatBlock', false, '<' + tag + '>'); keep(); later(); paintTool();
  };
  var blockOf = function () { var s = window.getSelection(); if (!s.rangeCount || !body.contains(s.anchorNode)) return null; var n = s.anchorNode; while (n && n !== body) { if (n.nodeType === 1 && /^(P|H1|H2|H3|BLOCKQUOTE|LI|DIV|PRE)$/.test(n.tagName)) return n; n = n.parentNode; } return null; };

  tool.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var tc = b.dataset.tc, hl = b.dataset.hl;
    if (tc) { exec('foreColor', TSENT[tc]); pop.hidden = true; return; }
    if (hl) { try { document.execCommand('styleWithCSS', false, true); } catch (x) { } exec('hiliteColor', HSENT[hl]); try { document.execCommand('styleWithCSS', false, false); } catch (x) { } pop.hidden = true; return; }
    var cmd = b.dataset.cmd; if (!cmd) return;
    if (cmd === 'colour') { pop.hidden = !pop.hidden; return; }
    pop.hidden = true;
    if (/^(p|h1|h2|h3)$/.test(cmd)) return block(cmd);
    if (cmd === 'quote') return block('blockquote');
    if (cmd === 'hr') return exec('insertHorizontalRule');
    if (cmd === 'link') return askLink();
    if (cmd === 'image') { keep(); document.getElementById('dImg').click(); return; }
    if (cmd === 'removeFormat') { exec('removeFormat'); exec('unlink'); return; }
    exec(cmd);
  });
  page.querySelectorAll('.dtop [data-cmd]').forEach(function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.onclick = function () { exec(b.dataset.cmd); }; });
  document.addEventListener('click', function (e) { if (!pop.hidden && !e.target.closest('.dpopw')) pop.hidden = true; });

  function paintTool() {
    if (!document.body.contains(tool)) return;
    var sl = window.getSelection();
    if (!sl.rangeCount || !body.contains(sl.anchorNode)) { tool.querySelectorAll('button.on').forEach(function (b) { b.classList.remove('on'); }); return; }
    ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList'].forEach(function (k) {
      var b = tool.querySelector('[data-cmd="' + k + '"]'); var on = false; try { on = document.queryCommandState(k); } catch (e) { }
      if (b) b.classList.toggle('on', !!on);
    });
    var bl = blockOf(), t = bl ? bl.tagName : '';
    ['p', 'h1', 'h2', 'h3'].forEach(function (k) { var b = tool.querySelector('[data-cmd="' + k + '"]'); if (b) b.classList.toggle('on', t === k.toUpperCase()); });
    var q = tool.querySelector('[data-cmd="quote"]'); if (q) q.classList.toggle('on', !!(bl && bl.closest && bl.closest('blockquote')));
  }

  /* our colours → classes, so changing a token recolours old notes too */
  function tidyColours(select) {
    // a list typed inside a paragraph: lift it out (<p><ul> is not valid)
    body.querySelectorAll('p>ul,p>ol').forEach(function (l) { var pp = l.parentNode; while (pp.firstChild) pp.parentNode.insertBefore(pp.firstChild, pp); pp.remove(); });
    var hit = body.querySelectorAll('font[color],[style]'); if (!hit.length) return;
    var s = window.getSelection(), mark = null;
    hit.forEach(function (n) {
      var fc = n.tagName === 'FONT' ? n.getAttribute('color') : '';
      var tk = TMAP[rgbKey(fc)] || TMAP[rgbKey(n.style.color)], hk = HMAP[rgbKey(n.style.backgroundColor)];
      var el = n;
      if (n.tagName === 'FONT') { el = document.createElement('span'); while (n.firstChild) el.appendChild(n.firstChild); n.parentNode.replaceChild(el, n); }
      el.removeAttribute('style');
      // newer colour wins: drop the same kind of class from children
      if (tk) { el.querySelectorAll('[class*="tc-"]').forEach(function (x) { x.className = x.className.replace(/\btc-\w+/g, '').trim(); }); el.className = (el.className.replace(/\btc-\w+/g, '') + ' ' + tk).trim(); }
      if (hk) { el.querySelectorAll('[class*="hl-"]').forEach(function (x) { x.className = x.className.replace(/\bhl-\w+/g, '').trim(); }); el.className = (el.className.replace(/\bhl-\w+/g, '') + ' ' + hk).trim(); }
      if (!el.className) el.removeAttribute('class');
      mark = mark || el;
    });
    // keep the text selected after the swap
    if (select && mark) { try { var r = document.createRange(); r.selectNodeContents(mark); s.removeAllRanges(); s.addRange(r); } catch (e) { } }
  }

  /* links */
  function askLink() {
    keep(); var saved = range && range.cloneRange();
    var cur = ''; var s = window.getSelection(); var a = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode).closest('a'); if (a && body.contains(a)) cur = a.getAttribute('href') || '';
    var m = L.modal('<h2>Link</h2><form class="frm"><label class="fld wide"><span>Web address</span><input id="dLinkU" type="url" inputmode="url" placeholder="https://…" value="' + esc(cur) + '"></label></form><div class="row end mt">' + (cur ? '<button class="btn ghost danger" data-un>Remove link</button><span class="grow"></span>' : '') + '<button class="btn ghost" data-x>Cancel</button><button class="btn" data-ok>Add link</button></div>');
    var inp = m.el.querySelector('#dLinkU'); setTimeout(function () { inp.focus(); }, 30);
    var put = function (fn) { m.close(); range = saved; restore(); fn(); tidyColours(); later(); };
    m.el.querySelector('[data-x]').onclick = m.close;
    var un = m.el.querySelector('[data-un]'); if (un) un.onclick = function () { put(function () { if (a) { range = document.createRange(); range.selectNodeContents(a); restore(); } document.execCommand('unlink'); }); };
    var ok = function () {
      var u = inp.value.trim(); if (!u) { m.close(); return; }
      if (!/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
      put(function () {
        var sel = window.getSelection();
        if (sel.isCollapsed) document.execCommand('insertHTML', false, '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\//, '')) + '</a>&nbsp;');
        else document.execCommand('createLink', false, u);
        body.querySelectorAll('a[href]').forEach(function (x) { x.setAttribute('target', '_blank'); x.setAttribute('rel', 'noopener'); });
      });
    };
    m.el.querySelector('[data-ok]').onclick = ok;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
  }
  /* a click or tap opens the link (her phone has no ctrl key); dragging over the text still selects it, so it can be edited.
     Links to another page of this app stay in the same tab. */
  body.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a) return;
    var s = window.getSelection(); if (s && !s.isCollapsed) return;
    e.preventDefault();
    var own = a.href.match(/^https:\/\/yupitsleia\.github\.io\/leifit\/life\/(?:index\.html)?(?:\?[^#]*)?(#\/.+)$/i);
    if (own && !e.ctrlKey && !e.metaKey) location.hash = own[1];
    else window.open(a.href, '_blank', 'noopener');
  });
  body.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); askLink(); }
    if (e.key === ' ' ) mdShortcut(e);
  });

  /* markdown-style shortcuts at the start of a line: "# ", "## ", "### ", "- ", "1. ", "> " */
  function mdShortcut(e) {
    var s = window.getSelection(); if (!s.isCollapsed || !s.anchorNode || s.anchorNode.nodeType !== 3) return;
    var bl = blockOf(); var txt = s.anchorNode.textContent.slice(0, s.anchorOffset);
    if (bl && bl.tagName === 'LI') return;
    if (bl && bl.firstChild !== s.anchorNode && !(bl.firstChild && bl.firstChild.contains && bl.firstChild.contains(s.anchorNode))) return;
    if (!bl && s.anchorNode.parentNode !== body) return;
    var map = { '#': ['block', 'h1'], '##': ['block', 'h2'], '###': ['block', 'h3'], '-': ['cmd', 'insertUnorderedList'], '*': ['cmd', 'insertUnorderedList'], '1.': ['cmd', 'insertOrderedList'], '>': ['block', 'blockquote'] };
    var hit = map[txt]; if (!hit) return;
    e.preventDefault();
    var r = document.createRange(); r.setStart(s.anchorNode, 0); r.setEnd(s.anchorNode, s.anchorOffset); s.removeAllRanges(); s.addRange(r); document.execCommand('delete');
    keep();
    if (hit[0] === 'block') block(hit[1]); else exec(hit[1]);
  }

  /* images: toolbar, paste, drop */
  var addImages = function (files) {
    files = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type); }); if (!files.length) return false;
    restore();
    files.reduce(function (p, f) {
      return p.then(function () { return L.shrink(f, 1400, 0.78); }).then(function (d) {
        var v = L.saveImg(d); restore();
        document.execCommand('insertHTML', false, '<img data-img="' + v + '" src="' + d + '" alt=""><p><br></p>'); keep(); later(300);
      }).catch(function () { L.flash('Could not read that image'); });
    }, Promise.resolve());
    return true;
  };
  document.getElementById('dImg').addEventListener('change', function (e) { addImages(e.target.files); e.target.value = ''; });
  body.addEventListener('paste', function (e) {
    var cd = e.clipboardData; if (!cd) return;
    if (cd.files && cd.files.length && addImages(cd.files)) { e.preventDefault(); return; }
    var html = cd.getData('text/html'), text = cd.getData('text/plain');
    e.preventDefault();
    if (html) {
      // pasted pages keep bold/italic/headings/lists/links but not their colours or fonts
      var h = toHtml(clean(frag(html.replace(/<!--StartFragment-->|<!--EndFragment-->/g, '')), false));
      document.execCommand('insertHTML', false, h);
    } else if (text) {
      document.execCommand('insertHTML', false, isHtml(text) ? esc(text).replace(/\n/g, '<br>') : textToHtml(text).replace(/^<p>|<\/p>$/g, ''));
    }
    later();
  });
  body.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.some.call(e.dataTransfer.types || [], function (t) { return t === 'Files'; })) e.preventDefault(); });
  body.addEventListener('drop', function (e) {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(e.clientX, e.clientY); if (r) range = r; }
    addImages(e.dataTransfer.files);
  });
  function placeCaret(el, start) { var r = document.createRange(); r.selectNodeContents(el); r.collapse(!!start); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
  paintTool();
}

/* ---------- Notes: whole text on the card, one plain box to edit ---------- */
// older notes kept a separate title: show it as the first line (bold only when there is text under it)
L.jotHtml = function (r) { var b = L.docHtml(r.body), t = String(r.title || '').trim(); return (t ? '<p>' + (b ? '<b>' + esc(t) + '</b>' : esc(t)) + '</p>' : '') + b; };
L.jotSave = function (text) { return L.save('jots', { title: '', body: text.split('\n').map(function (t) { return '<p>' + (esc(t) || '<br>') + '</p>'; }).join('') }); };
L.acts.jot = function (el, e) { if (e.target.closest && e.target.closest('a[href]')) return; var r = L.get('jots', el.dataset.id); if (r) L.jotEdit(r); };
// 02/01 Leia: a note longer than 5 lines is cut at 5, the arrow opens it in place. Counted after layout, because wrapping depends on the width.
var jopen = {};
function jotState(card) {
  var b = card.querySelector('.jmore'), on = !!jopen[card.dataset.id], long = !b.hidden;
  card.classList.toggle('cut', long && !on); card.classList.toggle('open', long && on);
  b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', on ? 'Show less' : 'Show the whole note'); b.title = on ? 'Show less' : 'Show all';
}
L.jotFit = function () {
  document.querySelectorAll('.card.jot').forEach(function (card) {
    var t = card.querySelector('.dbody'), lh = parseFloat(getComputedStyle(t).lineHeight);
    card.classList.remove('cut'); card.querySelector('.jmore').hidden = t.scrollHeight < lh * 5.5; jotState(card);
  });
};
L.acts.jmore = function (el) { jopen[el.dataset.id] = !jopen[el.dataset.id]; jotState(el.closest('.jot')); };
window.addEventListener('resize', L.jotFit);
document.addEventListener('load', function (e) { if (e.target.closest && e.target.closest('.jot')) L.jotFit(); }, true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(L.jotFit);
L.jotEdit = function (r) {
  var id = r && r.id, pinned = !!(r && r.pinned), dirty = false, gone = false, timer = null;
  var save = function () {
    clearTimeout(timer); if (!dirty || gone) return; dirty = false;
    var h = serialize(box), rec = id ? L.get('jots', id) : null;
    if (!h && !rec) return;
    rec = rec || {}; rec.title = ''; rec.body = h; rec.pinned = pinned;
    id = L.save('jots', rec, true).id;
  };
  var hide = function () { if (document.hidden) save(); };
  var m = L.modal('<h2>' + (id ? 'Note' : 'New note') + '</h2><div class="dbody jbox" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Note" spellcheck="false" data-ph="Write anything…">' + (r ? L.jotHtml(r) : '') + '</div><div class="row mt">' + (id ? '<button class="btn ghost" data-d>Delete</button>' : '') + '<button class="btn ghost" data-p aria-pressed="' + pinned + '">' + (pinned ? 'Unpin' : 'Pin') + '</button><span class="grow"></span><button class="btn" data-ok>Done</button></div>', {
    onClose: function () {
      save(); document.removeEventListener('visibilitychange', hide); window.removeEventListener('beforeunload', save);
      var rec = !gone && id && L.get('jots', id); if (rec && !rec.body && !String(rec.title || '').trim()) L.del('jots', id, true);
      L.render();
    }
  });
  var box = m.el.querySelector('.jbox'), pin = m.el.querySelector('[data-p]'), del = m.el.querySelector('[data-d]');
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { }
  document.addEventListener('visibilitychange', hide); window.addEventListener('beforeunload', save);
  box.addEventListener('input', function () { if (!box.textContent && !box.querySelector('img,li')) box.innerHTML = ''; dirty = true; clearTimeout(timer); timer = setTimeout(save, 700); });
  box.addEventListener('paste', function (e) { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
  box.addEventListener('click', function (e) { var a = e.target.closest('a[href]'); if (a) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); } });
  pin.onclick = function () { pinned = !pinned; dirty = true; pin.textContent = pinned ? 'Unpin' : 'Pin'; pin.setAttribute('aria-pressed', pinned); };
  if (del) del.onclick = function () { L.confirm('Delete this note?', function () { gone = true; L.del('jots', id, true); m.close(); L.flash('Deleted'); }); };
  m.el.querySelector('[data-ok]').onclick = m.close;
  if (!id || window.innerWidth > 700) { box.focus(); var g = document.createRange(); g.selectNodeContents(box); g.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(g); }
};
})();
