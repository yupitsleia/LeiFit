/* All collections (data model). One record = one row in Supabase `docs`. */
(function () {
'use strict';
var L = window.L, C = L.C, esc = L.esc;
var P = ['Low', 'Medium', 'High', 'Urgent'];
var CUR = ['VND', 'USD', 'EUR'];
var pctOf = function (a, b) { return b ? 100 * a / b : null; };
var due = function (d, done) { if (!d) return ''; var n = L.daysBetween(L.today(), d); return '<span class="due' + (!done && n < 0 ? ' late' : !done && n <= 2 ? ' soon' : '') + '">' + L.rel(d) + '</span>'; };
L.dueHtml = due;
var j = function (arr) { return arr.filter(Boolean).join(' · '); };
var cl = function (list) { list = list || []; return list.length ? pctOf(list.filter(function (x) { return x.done; }).length, list.length) : null; };

/* ---------- Planner core ---------- */
C.areas = { label: 'Life areas', one: 'Area', title: 'name', views: ['list'], quick: ['name', 'color'],
  sort: function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(b.name); },
  fields: [
    { k: 'name', l: 'Area', req: true },
    { k: 'vision', l: 'Who I want to be in this area', t: 'long', rows: 2 },
    { k: 'focus', l: 'Focus this quarter', t: 'check', cl: 'One of my top 3 this quarter' },
    { k: 'check', l: 'Weekly check-in question', ph: 'e.g. Did I call Mom this week?', help: 'asked in your weekly review' },
    { k: 'color', l: 'Color', t: 'swatch', o: function () { return ['Sky', 'Pink', 'Butter', 'Green', 'Lavender', 'Peach', 'Mint', 'Sand', 'Espresso']; } },
    { k: 'order', l: 'Order', t: 'num', hide: true }, { k: 'board', l: 'board', hide: true }, { k: 'x', l: 'x', t: 'num', hide: true }, { k: 'y', l: 'y', t: 'num', hide: true }, { k: 'w', l: 'w', t: 'num', hide: true }, { k: 'rot', l: 'rot', t: 'num', hide: true }, { k: 'z', l: 'z', t: 'num', hide: true }, { k: 'orig', l: 'orig', hide: true }, { k: 'crop', l: 'crop', hide: true }
  ],
  links: ['goals', 'projects', 'tasks'],
  sub: function (r) { return j([r.focus ? '<span class="chip warm">Q focus</span>' : '', esc(r.vision || '')]); }
};
C.goals = { label: 'Goals', one: 'Goal', title: 'name', quick: ['area', 'metric'], views: ['list', 'table'], filters: ['area', 'status', 'horizon'],
  fields: [
    { k: 'name', l: 'Goal', req: true },
    { k: 'area', l: 'Area', t: 'ref', r: 'areas' },
    { k: 'horizon', l: 'Horizon', t: 'select', o: ['Year', 'Quarter', 'Month'], def: 'Quarter' },
    { k: 'start', l: 'From', t: 'date', def: L.today, range: 'target' },
    { k: 'target', l: 'Target date', t: 'date' },
    { k: 'metric', l: 'How I will measure it', ph: 'e.g. 4 case studies live' },
    { k: 'status', l: 'Status', t: 'select', o: ['Not started', 'Active', 'Done', 'Dropped'], def: 'Active' },
    { k: 'next', l: 'Next milestone' },
    { k: 'steps', l: 'Milestones', t: 'checklist' },
    { k: 'pct', l: 'Manual progress %', t: 'pct', help: 'used only if there are no milestones, projects or tasks' },
    { k: 'note', l: 'Notes', t: 'long' }
  ],
  cols: ['name', 'area', 'horizon', 'target', 'status'],
  // 30/12 Leia: the last milestone ticked = goal done (same rule in the form as on the Goals board)
  beforeSave: function (r) { var old = L.get('goals', r.id); if (old && old !== r && r.status === 'Active' && cl(r.steps) === 100 && cl(old.steps) !== 100) r.status = 'Done'; },
  links: ['projects', 'tasks'],
  prog: function (r) {
    if (r.status === 'Done') return 100;
    var tasks = L.all('tasks').filter(function (t) { return t.goal === r.id || (t.project && (L.get('projects', t.project) || {}).goal === r.id); }).filter(function (t) { return t.status !== 'Cancelled'; });
    var parts = [];
    if ((r.steps || []).length) parts.push(cl(r.steps));
    if (tasks.length) parts.push(pctOf(tasks.filter(function (t) { return t.status === 'Done'; }).length, tasks.length));
    if (parts.length) return L.sum(parts) / parts.length;
    return r.pct === '' || r.pct == null ? null : +r.pct;
  },
  sub: function (r) { return j([L.chip(L.refName('areas', r.area)), r.horizon, r.target ? 'by ' + L.fdate(r.target) : '', r.status !== 'Active' ? L.chip(r.status, L.tone(r.status)) : '']); }
};
C.projects = { label: 'Projects', one: 'Project', title: 'name', views: ['board', 'list', 'table'], group: 'status', filters: ['area', 'kind'],
  fields: [
    { k: 'name', l: 'Project', req: true },
    { k: 'area', l: 'Area', t: 'ref', r: 'areas' },
    { k: 'goal', l: 'Goal', t: 'ref', r: 'goals' },
    { k: 'kind', l: 'Type', t: 'select', o: ['Personal', 'Career', 'Side hustle', 'Study', 'Home', 'Other'] },
    { k: 'status', l: 'Status', t: 'select', o: ['Not started', 'Active', 'On hold', 'Done'], def: 'Active' },
    { k: 'start', l: 'From', t: 'date', range: 'deadline' }, { k: 'deadline', l: 'To', t: 'date' },
    { k: 'pct', l: 'Manual progress %', t: 'pct', help: 'used only if it has no tasks' },
    { k: 'note', l: 'Notes', t: 'long' }
  ],
  cols: ['name', 'area', 'goal', 'status', 'deadline'],
  links: ['tasks'],
  prog: function (r) {
    if (r.status === 'Done') return 100;
    var t = L.all('tasks').filter(function (x) { return x.project === r.id && x.status !== 'Cancelled'; });
    if (t.length) return pctOf(t.filter(function (x) { return x.status === 'Done'; }).length, t.length);
    return r.pct === '' || r.pct == null ? null : +r.pct;
  },
  sub: function (r) { return j([L.chip(L.refName('areas', r.area)), r.deadline ? (r.start ? L.fdate(r.start).slice(0, 5) + ' → ' : '') + due(r.deadline, r.status === 'Done') : '']); }
};
var REPEAT = ['None', 'Daily', 'Weekdays', 'Weekly', 'Monthly'];
C.tasks = { label: 'Tasks', one: 'Task', title: 'name', quick: ['due', 'time', 'cat'],
  // Card colour by category (Leia 20/12): Work butter, Home rose, Personal latte; no category stays paper.
  cls: function (r) { return r.cat ? 'k-' + String(r.cat).toLowerCase() : ''; }, views: ['list', 'board', 'table', 'calendar'], group: 'status', date: 'due', filters: ['cat', 'area', 'pri', 'status'],
  fields: [
    { k: 'name', l: 'Task', req: true },
    { k: 'due', l: 'Due', t: 'date' },
    { k: 'time', l: 'Remind me at', t: 'time' }, // 24/12: push reminder on the due day
    { k: 'cat', l: 'Category', t: 'select', o: ['Work', 'Home', 'Personal'] },
    { k: 'color', l: 'Calendar colour', t: 'swatch', o: function () { return L.HPAL; } },
    { k: 'pri', l: 'Priority', t: 'select', o: P, def: 'Medium' },
    { k: 'status', l: 'Status', t: 'select', o: ['To Do', 'In Progress', 'Done', 'Cancelled'], def: 'To Do' },
    { k: 'area', l: 'Area', t: 'ref', r: 'areas' },
    // Hidden from the form (Leia 20/12: too many fields); kept so older data and links still work.
    { k: 'goal', l: 'Goal', t: 'ref', r: 'goals', hide: true },
    { k: 'project', l: 'Project', t: 'ref', r: 'projects', hide: true },
    { k: 'repeat', l: 'Repeat', t: 'select', o: REPEAT, def: 'None', hide: true },
    { k: 'est', l: 'Estimate (min)', t: 'num', hide: true },
    { k: 'desc', l: 'Description / notes', t: 'long', rows: 3, hide: true },
    { k: 'doneAt', l: 'Done on', t: 'date', hide: true }
  ],
  cols: ['name', 'cat', 'due', 'pri', 'status', 'area'],
  sort: function (a, b) { var A = a.status === 'Done' || a.status === 'Cancelled', B = b.status === 'Done' || b.status === 'Cancelled'; if (A !== B) return A ? 1 : -1; return String(a.due || '9999').localeCompare(String(b.due || '9999')) || P.indexOf(b.pri) - P.indexOf(a.pri); },
  check: { is: function (r) { return r.status === 'Done'; }, set: function (r, v) { L.setTaskDone(r, v); } },
  beforeSave: function (r) { if (r.status === 'Done' && !r.doneAt) r.doneAt = L.today(); if (r.status !== 'Done') r.doneAt = ''; if (r.project && !r.area) r.area = (L.get('projects', r.project) || {}).area || ''; if (r.goal && !r.area) r.area = (L.get('goals', r.goal) || {}).area || ''; },
  afterSave: function (r, isNew) { if (r.status === 'Done') L.spawnRepeat(r); },
  sub: function (r) { var done = r.status === 'Done'; return j([r.due ? due(r.due, done) : '', r.pri === 'High' || r.pri === 'Urgent' ? L.chip(r.pri, L.tone(r.pri)) : '', r.project ? esc(L.refName('projects', r.project)) : (r.area ? esc(L.refName('areas', r.area)) : ''), r.repeat && r.repeat !== 'None' ? '↻ ' + r.repeat : '', r.status === 'In Progress' ? L.chip('In progress', 'sky') : '']); }
};
L.nextDue = function (d, rep) {
  var x = L.parse(d || L.today());
  if (rep === 'Daily') x.setDate(x.getDate() + 1);
  else if (rep === 'Weekdays') { do { x.setDate(x.getDate() + 1); } while (x.getDay() === 0 || x.getDay() === 6); }
  else if (rep === 'Weekly') x.setDate(x.getDate() + 7);
  else if (rep === 'Monthly') x.setMonth(x.getMonth() + 1);
  return L.ymd(x);
};
L.spawnRepeat = function (r) {
  if (!r.repeat || r.repeat === 'None' || r.spawned) return;
  var n = JSON.parse(JSON.stringify(r)); delete n.id; delete n.created; n.status = 'To Do'; n.doneAt = ''; n.due = L.nextDue(r.due, r.repeat); n.spawned = false;
  r.spawned = true; L.save('tasks', r, true); L.save('tasks', n, true); L.flash('Next one added for ' + L.fdate(n.due));
};
L.setTaskDone = function (r, v) { r.status = v ? 'Done' : 'To Do'; r.doneAt = v ? L.today() : ''; L.save('tasks', r, true); if (v) L.spawnRepeat(r); L.render(); };

C.events = { label: 'Events', one: 'Event', title: 'name', views: ['list', 'calendar'], date: 'date',
  fields: [
    { k: 'name', l: 'Event', req: true }, { k: 'date', l: 'Date', t: 'date', def: L.today, req: true }, { k: 'time', l: 'Time', t: 'time' }, { k: 'color', l: 'Colour', t: 'swatch', o: function () { return L.HPAL; } },
    { k: 'end', l: 'End date', t: 'date' }, { k: 'place', l: 'Location' }, { k: 'area', l: 'Area', t: 'ref', r: 'areas' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  sort: function (a, b) { return String(a.date).localeCompare(b.date) || String(a.time || '').localeCompare(b.time || ''); },
  sub: function (r) { return j([due(r.date, r.date < L.today()), r.time, esc(r.place || '')]); }
};
C.habits = { label: 'Habits', one: 'Habit', title: 'name', views: ['list'],
  fields: [
    { k: 'name', l: 'Habit', req: true },
    { k: 'icon', l: 'Icon', t: 'emoji', o: function () { return ['✿', '📖', '💪', '🏃‍♀️', '🧘‍♀️', '💧', '🥗', '😴', '✍️', '🎨', '💻', '🇬🇧', '💰', '🧹', '🌿', '☀️', '🎧', '📞']; } },
    { k: 'days', l: 'Days', t: 'multi', o: L.DOW, def: function () { return L.DOW.slice(); } },
    { k: 'why', l: 'Why it matters', ph: 'e.g. Strong, not just thin' },
    { k: 'remind', l: 'Remind me at', t: 'time' },
    { k: 'area', l: 'Area', t: 'ref', r: 'areas' },
    { k: 'color', l: 'Color', t: 'swatch', o: function () { return L.HPAL; } },
    { k: 'active', l: 'Active', t: 'check', def: true, cl: 'Show it in my day' },
    { k: 'order', l: 'Order', t: 'num', hide: true }, { k: 'x', l: 'x', t: 'num', hide: true }, { k: 'y', l: 'y', t: 'num', hide: true }, { k: 'w', l: 'w', t: 'num', hide: true }, { k: 'rot', l: 'rot', t: 'num', hide: true }, { k: 'z', l: 'z', t: 'num', hide: true }, { k: 'orig', l: 'orig', hide: true }, { k: 'crop', l: 'crop', hide: true }
  ],
  sort: function (a, b) { return (a.order || 0) - (b.order || 0); },
  sub: function (r) { return j([(r.days || []).length === 7 ? 'Every day' : (r.days || []).join(' '), r.active ? '' : 'Paused']); }
};
C.notes = { label: 'Inbox', one: 'Note', title: 'text', views: ['list'],
  fields: [{ k: 'text', l: 'Note', t: 'long', req: true, rows: 3 }, { k: 'area', l: 'Area', t: 'ref', r: 'areas' }, { k: 'pinned', l: 'Pinned', t: 'check' }],
  titleFn: function (r) { return r.text; },
  sort: function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.created).localeCompare(a.created); },
  sub: function (r) { return j([r.pinned ? '📌' : '', L.fdate((r.created || '').slice(0, 10))]); }
};

/* ---------- Career ---------- */
C.pphases = { label: 'Portfolio roadmap', one: 'Phase', title: 'name', views: ['list'],
  fields: [
    { k: 'name', l: 'Phase', req: true, ph: 'Phase 01 — Portfolio preparation' }, { k: 'goal', l: 'Objective', t: 'long', rows: 2 },
    { k: 'start', l: 'From', t: 'date', range: 'deadline' }, { k: 'deadline', l: 'To', t: 'date' }, { k: 'status', l: 'Status', t: 'select', o: ['Not Started', 'In Progress', 'Completed'], def: 'Not Started' },
    { k: 'steps', l: 'Tasks', t: 'checklist' }, { k: 'order', l: 'Order', t: 'num', help: '1, 2, 3…' }
  ],
  links: ['pprojects'],
  sort: function (a, b) { return (a.order || 99) - (b.order || 99) || String(a.name).localeCompare(b.name); },
  prog: function (r) {
    if (r.status === 'Completed') return 100;
    var parts = []; if ((r.steps || []).length) parts.push(cl(r.steps));
    var ps = L.all('pprojects').filter(function (p) { return p.phase === r.id; }); if (ps.length) parts.push(L.sum(ps, function (p) { return L.prog('pprojects', p) || 0; }) / ps.length);
    return parts.length ? L.sum(parts) / parts.length : 0;
  },
  sub: function (r) { return j([L.chip(r.status, L.tone(r.status)), r.deadline ? (r.start ? L.fdate(r.start).slice(0, 5) + ' → ' : '') + due(r.deadline, r.status === 'Completed') : '']); }
};
C.pprojects = { label: 'Portfolio projects', one: 'Portfolio project', title: 'name', views: ['board', 'gallery', 'table'], group: 'status', img: 'cover', filters: ['type', 'status', 'phase'],
  fields: [
    { k: 'name', l: 'Project', req: true }, { k: 'type', l: 'Type', t: 'select', o: ['Branding', 'Visual Identity', 'Packaging', 'Logo', 'Other'] },
    { k: 'origin', l: 'Origin', t: 'select', o: ['Old Project', 'New Project'] }, { k: 'status', l: 'Status', t: 'select', o: ['To Review', 'Selected', 'In Progress', 'Completed'], def: 'To Review' },
    { k: 'work', l: 'Required work', t: 'multi', o: ['Logo', 'Full Identity', 'Case Study', 'Mockups', 'Redesign', 'Copy'] },
    { k: 'pri', l: 'Priority', t: 'select', o: ['Low', 'Medium', 'High'] }, { k: 'start', l: 'From', t: 'date', range: 'deadline' }, { k: 'deadline', l: 'To', t: 'date' },
    { k: 'phase', l: 'Roadmap phase', t: 'ref', r: 'pphases' }, { k: 'pct', l: 'Progress %', t: 'pct' },
    { k: 'link', l: 'Project link', t: 'url' }, { k: 'cover', l: 'Cover image', t: 'image' }, { k: 'note', l: 'Notes', t: 'long' }
  ],
  cols: ['name', 'type', 'origin', 'status', 'pri', 'deadline'],
  prog: function (r) { return r.status === 'Completed' ? 100 : (r.pct === '' || r.pct == null ? 0 : +r.pct); },
  sub: function (r) { return j([esc(r.type || ''), r.origin === 'Old Project' ? 'Old' : r.origin ? 'New' : '', r.pri === 'High' ? L.chip('High', 'warm') : '', r.deadline ? (r.start ? L.fdate(r.start).slice(0, 5) + ' → ' : '') + due(r.deadline, r.status === 'Completed') : '']); }
};
C.clients = { label: 'Clients', one: 'Client', title: 'name', views: ['list', 'table'],
  fields: [{ k: 'name', l: 'Client / company', req: true }, { k: 'contact', l: 'Contact person' }, { k: 'email', l: 'Email / contact' }, { k: 'country', l: 'Country / location' }, { k: 'web', l: 'Website / social', t: 'url' }, { k: 'note', l: 'Notes', t: 'long' }],
  cols: ['name', 'contact', 'email', 'country'],
  links: ['fprojects'],
  sub: function (r) { var n = L.all('fprojects').filter(function (p) { return p.client === r.id; }); return j([esc(r.contact || ''), esc(r.country || ''), n.length ? n.length + ' project' + (n.length > 1 ? 's' : '') : '']); }
};
var STAGES = ['New Inquiry', 'Initial Discussion', 'Brief Received', 'Proposal Sent', 'Negotiation', 'Agreement Signed', 'Deposit Paid', 'In Progress', 'Client Review', 'Revision', 'Completed', 'Final Payment', 'Archived'];
L.STAGES = STAGES;
C.fprojects = { label: 'Freelance projects', one: 'Freelance project', title: 'name', views: ['board', 'table', 'list'], group: 'stage', filters: ['client', 'pay'],
  fields: [
    { k: 'name', l: 'Project', req: true }, { k: 'client', l: 'Client', t: 'ref', r: 'clients' },
    { k: 'service', l: 'Service', t: 'select', o: ['Branding', 'Logo', 'Visual Identity', 'Packaging', 'Other'] },
    { k: 'stage', l: 'Stage', t: 'select', o: STAGES, def: 'New Inquiry' },
    { k: 'budget', l: 'Fee', t: 'money' }, { k: 'cur', l: 'Currency', t: 'select', o: CUR, def: 'VND' },
    { k: 'pay', l: 'Payment', t: 'select', o: ['Unpaid', 'Deposit Paid', 'Partially Paid', 'Fully Paid'], def: 'Unpaid' },
    { k: 'paid', l: 'Amount received', t: 'money' },
    { k: 'start', l: 'From', t: 'date', range: 'deadline' }, { k: 'deadline', l: 'To', t: 'date' },
    { k: 'next', l: 'Next action' }, { k: 'follow', l: 'Follow up on', t: 'date' },
    { k: 'brief', l: 'Brief', t: 'long' }, { k: 'files', l: 'Project files', t: 'url' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'client', 'stage', 'budget', 'pay', 'deadline'],
  links: ['income'],
  sub: function (r) { return j([esc(L.refName('clients', r.client)), r.budget ? L.money(r.budget, r.cur) : '', r.pay && r.pay !== 'Unpaid' ? L.chip(r.pay, L.tone(r.pay)) : '', r.follow ? 'follow up ' + due(r.follow, false) : r.deadline ? (r.start ? L.fdate(r.start).slice(0, 5) + ' → ' : '') + due(r.deadline, ['Completed', 'Final Payment', 'Archived'].indexOf(r.stage) >= 0) : '', r.next ? '→ ' + esc(r.next) : '']); }
};
C.cdocs = { label: 'Documents & templates', one: 'Document', title: 'name', views: ['list', 'table'], filters: ['cat'],
  fields: [
    { k: 'cat', l: 'Category', t: 'select', o: ['Client Inquiry Form', 'Project Brief Template', 'Proposal', 'Service Agreement / Contract', 'Invoice', 'Payment Receipt', 'Email Template', 'Client Onboarding', 'Brand Guidelines Template', 'Design Presentation Template', 'License / Certification', 'Tool Subscription'] },
    { k: 'file', l: 'File', t: 'file', w: true, help: 'PDF, Word, image… up to 5 MB' },
    { k: 'name', l: 'Name', ph: 'Optional: the category is used if empty' },
    { k: 'link', l: 'Or a link', t: 'url', help: 'Drive, Figma, Canva' }, { k: 'desc', l: 'Description', t: 'long', rows: 2 }, { k: 'upd', l: 'Last updated', t: 'date', def: L.today }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  quick: ['cat', 'file', 'name'],
  // Leia 20/12: the name is often just the category, so it is optional; an uploaded file's name is the next best title.
  beforeSave: function (r) { if (!String(r.name || '').trim()) r.name = r.cat || (r.file && r.file.name ? r.file.name.replace(/\.[^.]+$/, '') : 'Untitled'); },
  cols: ['name', 'cat', 'file', 'upd', 'link'],
  sub: function (r) { return j([r.cat && r.cat !== r.name ? L.chip(r.cat) : '', r.file && r.file.ref ? L.fmtVal({ t: 'file' }, r.file) : '', r.upd ? 'updated ' + L.fdate(r.upd) : '']); }
};
/* 23/12 Leia: Bingo card on the Vision board (was Bucket list): 5x5 squares, each can carry a photo; tick = done with date. pos = square 0-24 */
C.bucket = { label: 'Bingo card', one: 'Bingo square', title: 'name', views: ['list'], quick: ['name', 'photo'],
  fields: [{ k: 'name', l: 'What', req: true }, { k: 'done', l: 'Done', t: 'check', cl: 'Done it' }, { k: 'doneOn', l: 'Done on', t: 'date' }, { k: 'note', l: 'Note / memory', t: 'long', rows: 3 }, { k: 'photo', l: 'Photo', t: 'image' }]
};
C.vision = { label: 'Vision board', one: 'Picture', title: 'caption', titleFn: function (r) { return r.caption || 'Picture'; }, views: ['gallery'], img: 'photo',
  fields: [
    { k: 'photo', l: 'Picture', t: 'image', req: true }, { k: 'caption', l: 'Caption', ph: 'A calm morning in my own flat' },
    { k: 'goal', l: 'Goal it stands for', t: 'ref', r: 'goals', help: 'optional, links the picture to a real goal' }, { k: 'area', l: 'Life area', t: 'ref', r: 'areas' },
    { k: 'order', l: 'Order', t: 'num', hide: true }, { k: 'x', l: 'x', t: 'num', hide: true }, { k: 'y', l: 'y', t: 'num', hide: true }, { k: 'w', l: 'w', t: 'num', hide: true }, { k: 'rot', l: 'rot', t: 'num', hide: true }, { k: 'z', l: 'z', t: 'num', hide: true }, { k: 'orig', l: 'orig', hide: true }, { k: 'crop', l: 'crop', hide: true }
  ],
  sort: function (a, b) { return (L.num(a.order) - L.num(b.order)) || String(b.created || '').localeCompare(a.created || ''); }
};
/* first line of a document body, for list cards (L.docText lives in doc.js, loaded later) */
function docSnip(v) { if (!v || !L.docText) return ''; var t = L.docText(v); return t ? '<span class="snip">' + esc(t.length > 120 ? t.slice(0, 118) + '…' : t) + '</span>' : ''; }
C.dkb = { label: 'Design knowledge', one: 'Entry', title: 'title', views: ['collections', 'gallery', 'list'], img: 'image', filters: ['cat', 'tags'],
  doc: { key: 'dkb', body: 'desc', home: { h: '#/career/dkb', m: 'career', name: 'Design knowledge' } },
  open: function (r) { L.docOpen('dkb', r.id); }, create: function (pre) { L.docNew('dkb', pre); },
  fields: [
    { k: 'title', l: 'Title', req: true },
    { k: 'cat', l: 'Category', t: 'select', o: ['Branding & Strategy', 'Typography', 'Logo Design', 'Visual Identity Systems', 'Print Production', 'Packaging', 'Color Theory', 'Layout & Composition', 'Illustration & Digital Art', 'Motion Graphics & Animation', 'Visual Styles & Trends', 'Art & Creative Direction', 'Editorial & Presentation', 'Design Process', 'Portfolio & Career', 'Marketing', 'UI & Web', 'AI Tools', 'Design Resources', 'Software & Tools'] },
    { k: 'cols', l: 'Collections', t: 'multi', o: function () { return L.dcols(); }, none: 'No collections yet. Make one under Collections.' },
    { k: 'desc', l: 'Notes', t: 'long', rows: 5 }, { k: 'link', l: 'Reference link', t: 'url' }, { k: 'image', l: 'Cover image', t: 'image' },
    { k: 'project', l: 'Related portfolio project', t: 'ref', r: 'pprojects' }, { k: 'tags', l: 'Tags', t: 'tags' }
  ],
  sub: function (r) { return j([L.chip(r.cat), (r.tags || []).map(function (t) { return '#' + esc(t); }).join(' '), 'edited ' + L.fdate(String(r.updated || r.created || '').slice(0, 10))]) + docSnip(r.desc); }
};

/* ---------- Notes (24/12 Leia: a place for random notes that are not journal; kept, unlike Inbox notes) ---------- */
// 02/01 Leia: notes are short, so the card shows the whole text and a click opens one plain box (no Word-like page). All text lives in body; title = older notes only.
C.jots = { label: 'Notes', one: 'Note', title: 'title', titleFn: function (r) { var t = L.docText(r.body).replace(/\s+/g, ' ').trim(); return t.length > 60 ? t.slice(0, 58) + '…' : t || 'Untitled'; }, views: ['list'], filters: ['tags'],
  doc: { key: 'jots', body: 'body', home: { h: '#/notes', m: 'notes', name: 'Notes' }, bodyPh: 'Write anything…', titlePh: function () { return 'Untitled'; } },
  open: function (r) { L.jotEdit(r); }, create: function () { L.jotEdit(null); },
  fields: [{ k: 'title', l: 'Title' }, { k: 'body', l: 'Note', t: 'long', hide: true }, { k: 'pinned', l: 'Pinned', t: 'check' }, { k: 'tags', l: 'Tags', t: 'tags' }],
  sort: function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.updated || b.created).localeCompare(a.updated || a.created); },
  sub: function (r) { return 'edited ' + L.fdate(String(r.updated || r.created || '').slice(0, 10)); },
  viewFns: { list: function (c, rows) {
    Promise.resolve().then(L.jotFit); // once the cards are on the page, before they are painted
    return '<div class="jots">' + rows.map(function (r) {
      return '<div class="card jot" data-act="jot" data-id="' + esc(r.id) + '"><i class="jclip" aria-hidden="true"></i><div class="jpaper"><div class="dbody">' + L.jotHtml(r) + '</div><div class="jfoot"><small class="sub">' + j([r.pinned ? '📌 Pinned' : '', (r.tags || []).map(function (t) { return '#' + esc(t); }).join(' '), 'edited ' + L.fdate(String(r.updated || r.created || '').slice(0, 10))]) + '</small><button type="button" class="jmore" data-act="jmore" data-id="' + esc(r.id) + '" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div></div>';
    }).join('') + '</div>';
  } }
};

/* ---------- Finance ---------- */
var INC = ['Primary Employment', 'Freelance', 'Side Hustle', 'Passive Income', 'Other Income'];
var EXP = ['Housing', 'Food & Groceries', 'Transportation', 'Shopping', 'Health & Fitness', 'Beauty & Self-care', 'Entertainment', 'Education', 'Subscriptions', 'Family', 'Gifts', 'Travel', 'Work Tools', 'Debt repayment', 'Other'];
L.INC = INC; L.EXP = EXP;
C.income = { label: 'Income', one: 'Income', title: 'name', views: ['list', 'table'], filters: ['cat'],
  fields: [
    { k: 'name', l: 'Income', req: true }, { k: 'amount', l: 'Amount', t: 'money', req: true }, { k: 'cur', l: 'Currency', t: 'select', o: CUR, def: 'VND' },
    { k: 'date', l: 'Date received', t: 'date', def: L.today, req: true }, { k: 'cat', l: 'Category', t: 'select', o: INC, def: 'Freelance' },
    { k: 'source', l: 'Source' }, { k: 'fproject', l: 'Freelance project', t: 'ref', r: 'fprojects', when: function (r) { return r.fproject || L.all('fprojects').length > 0; } }, { k: 'stream', l: 'Side hustle income?', t: 'ref', r: 'streams', when: function (r) { return r.stream || L.all('streams').some(function (x) { return x.status !== 'Discontinued' && x.status !== 'Idea'; }); } }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'date', 'cat', 'amount', 'source'],
  sort: function (a, b) { return String(b.date).localeCompare(a.date); },
  sub: function (r) { return j(['<b class="pos">+' + L.money(r.amount, r.cur) + '</b>', L.fdate(r.date), esc(r.cat || '')]); }
};
C.expense = { label: 'Expenses', one: 'Expense', title: 'name', views: ['list', 'table'], filters: ['cat', 'type', 'method'],
  fields: [
    { k: 'name', l: 'Expense', req: true }, { k: 'amount', l: 'Amount', t: 'money', req: true }, { k: 'cur', l: 'Currency', t: 'select', o: CUR, def: 'VND' },
    { k: 'date', l: 'Date', t: 'date', def: L.today, req: true }, { k: 'cat', l: 'Category', t: 'select', o: EXP, def: 'Food & Groceries' },
    { k: 'type', l: 'Type', t: 'select', o: ['Variable', 'Fixed'], def: 'Variable', hide: true }, { k: 'method', l: 'Paid with', t: 'select', o: ['Cash', 'Bank transfer', 'Card', 'E-wallet'] },
    { k: 'trip', l: 'Part of a trip?', t: 'ref', r: 'trips', help: 'counts toward that trip\'s budget', when: function (r) { return r.trip || L.all('trips').some(function (t) { return t.status === 'Planning' || t.status === 'Upcoming'; }); } }, { k: 'stream', l: 'Side hustle cost?', t: 'ref', r: 'streams', help: 'counts against that stream\'s profit', when: function (r) { return r.stream || L.all('streams').some(function (x) { return x.status !== 'Discontinued' && x.status !== 'Idea'; }); } }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'date', 'cat', 'amount', 'type', 'method'],
  sort: function (a, b) { return String(b.date).localeCompare(a.date) || String(b.created).localeCompare(a.created); },
  sub: function (r) { return j(['<b class="neg">−' + L.money(r.amount, r.cur) + '</b>', L.fdate(r.date), esc(r.cat || ''), r.type === 'Fixed' ? 'Fixed' : '']); }
};
C.budgets = { label: 'Monthly budgets', one: 'Budget', title: 'cat', views: ['list'],
  fields: [{ k: 'cat', l: 'Category', t: 'select', o: EXP, req: true }, { k: 'amount', l: 'Monthly limit', t: 'money', req: true }],
  sub: function (r) { return L.money(r.amount) + ' / month'; }
};
C.savetx = { label: 'Savings transfers', one: 'Transfer to savings', title: 'amount', titleFn: function (r) { return L.money(r.amount) + ' → ' + (r.goal ? L.refName('savings', r.goal) : 'Savings'); },
  fields: [{ k: 'amount', l: 'Amount', t: 'money', req: true }, { k: 'goal', l: 'Into', t: 'ref', r: 'savings', help: 'pick a savings goal, e.g. Túi Thần Tài' }, { k: 'date', l: 'Date', t: 'date', def: L.today, req: true }, { k: 'note', l: 'Note' }],
  sort: function (a, b) { return String(b.date).localeCompare(a.date); }
};
C.savings = { label: 'Savings goals', one: 'Savings goal', title: 'name', views: ['list'],
  fields: [
    { k: 'name', l: 'Goal', req: true }, { k: 'target', l: 'Target amount', t: 'money', req: true }, { k: 'current', l: 'Already saved before', t: 'money', help: 'what was in it before you started logging transfers' },
    { k: 'date', l: 'Target date', t: 'date' }, { k: 'monthly', l: 'Monthly contribution', t: 'money' },
    { k: 'status', l: 'Status', t: 'select', o: ['Active', 'Paused', 'Done'], def: 'Active' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  links: ['savetx'],
  saved: function (r) { return L.num(r.current) + L.sum(L.all('savetx').filter(function (t) { return t.goal === r.id; }), function (t) { return t.amount; }); },
  prog: function (r) { return pctOf(C.savings.saved(r), L.num(r.target)); },
  sub: function (r) {
    var left = L.num(r.target) - C.savings.saved(r), m = L.num(r.monthly), eta = m > 0 && left > 0 ? Math.ceil(left / m) + ' months at this pace' : '';
    return j([L.money(C.savings.saved(r)) + ' of ' + L.money(r.target), r.date ? 'by ' + L.fdate(r.date) : '', eta]);
  }
};
C.debts = { label: 'Debts', one: 'Debt', title: 'name', views: ['list'],
  fields: [
    { k: 'name', l: 'Debt', req: true }, { k: 'original', l: 'Original amount', t: 'money', req: true }, { k: 'rate', l: 'Interest rate % / year', t: 'num' },
    { k: 'monthly', l: 'Monthly payment', t: 'money' }, { k: 'dueDay', l: 'Due day of month', t: 'num', help: 'with Monthly payment, shows in Finance as a bill' }, { k: 'start', l: 'Start date', t: 'date' },
    { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  links: ['debtpay'],
  paid: function (r) { return L.sum(L.all('debtpay').filter(function (p) { return p.debt === r.id; }), function (p) { return p.amount; }); },
  prog: function (r) { return pctOf(C.debts.paid(r), L.num(r.original)); },
  sub: function (r) { var paid = C.debts.paid(r), bal = Math.max(0, L.num(r.original) - paid); return j([bal <= 0 ? L.chip('Paid off', 'ok') : 'Balance <b>' + L.money(bal) + '</b>', 'repaid ' + L.money(paid), r.monthly ? L.money(r.monthly) + '/mo' : '', r.dueDay ? 'due on the ' + r.dueDay + 'th' : '']); }
};
C.debtpay = { label: 'Debt payments', one: 'Payment', title: 'name', titleFn: function (r) { return L.money(r.amount) + ' · ' + L.fdate(r.date); },
  fields: [{ k: 'debt', l: 'Debt', t: 'ref', r: 'debts', req: true }, { k: 'amount', l: 'Amount', t: 'money', req: true }, { k: 'date', l: 'Date', t: 'date', def: L.today }, { k: 'note', l: 'Note' }],
  sort: function (a, b) { return String(b.date).localeCompare(a.date); }
};

/* ---------- Side hustle ---------- */
var SSTAT = ['Idea', 'Researching', 'Validating', 'Building', 'Launching', 'Active', 'On Hold', 'Discontinued'];
C.streams = { label: 'Income streams', one: 'Income stream', title: 'name', views: ['board', 'list', 'table'], group: 'status',
  fields: [
    { k: 'name', l: 'Business / idea', req: true }, { k: 'cat', l: 'Category', t: 'select', o: ['Print on Demand', 'Digital Products', 'Templates & Design Assets', 'TikTok Shop', 'Affiliate Marketing', 'Freelance Products / Services', 'Other'] },
    { k: 'model', l: 'Business model' }, { k: 'platform', l: 'Platform' }, { k: 'status', l: 'Status', t: 'select', o: SSTAT, def: 'Idea' }, { k: 'pri', l: 'Priority', t: 'select', o: ['Low', 'Medium', 'High'] },
    { k: 'desc', l: 'Description', t: 'long', rows: 2 }, { k: 'audience', l: 'Target audience' },
    { k: 'invest', l: 'Initial investment', t: 'money' }, { k: 'est', l: 'Estimated monthly revenue', t: 'money' }, { k: 'next', l: 'Next action' }
  ],
  cols: ['name', 'cat', 'platform', 'status', 'pri'],
  links: ['smiles', 'srev', 'sideas'],
  stats: function (r) {
    var rev = L.all('srev').filter(function (x) { return x.stream === r.id; });
    var revenue = L.sum(rev, function (x) { return x.revenue; }), costs = L.sum(rev, function (x) { return x.costs; }) + L.sum(L.all('expense').filter(function (x) { return x.stream === r.id; }), function (x) { return L.toVnd(x.amount, x.cur); });
    var cash = L.sum(L.all('income').filter(function (x) { return x.stream === r.id; }), function (x) { return L.toVnd(x.amount, x.cur); });
    var profit = revenue - costs, inv = L.num(r.invest);
    return { revenue: revenue, costs: costs, profit: profit, cash: cash, sales: L.sum(rev, function (x) { return x.sales; }), roi: inv ? 100 * (profit - inv) / inv : null };
  },
  prog: function (r) { var s = L.all('smiles').filter(function (x) { return x.stream === r.id; }); return s.length ? pctOf(s.filter(function (x) { return x.done; }).length, s.length) : null; },
  sub: function (r) { var s = C.streams.stats(r); return j([esc(r.platform || r.cat || ''), s.revenue ? 'Profit <b class="' + (s.profit >= 0 ? 'pos' : 'neg') + '">' + L.money(s.profit) + '</b>' : '', r.next ? '→ ' + esc(r.next) : '']); }
};
C.smiles = { label: 'Roadmap steps', one: 'Step', title: 'name', views: ['list'],
  fields: [{ k: 'name', l: 'Step', req: true }, { k: 'stream', l: 'Income stream', t: 'ref', r: 'streams', req: true }, { k: 'due', l: 'Deadline', t: 'date' }, { k: 'milestone', l: 'Milestone', t: 'check', cl: 'This is a milestone' }, { k: 'done', l: 'Done', t: 'check' }, { k: 'order', l: 'Order', t: 'num' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  sort: function (a, b) { return (a.order || 99) - (b.order || 99) || String(a.due || '9').localeCompare(b.due || '9'); },
  check: { is: function (r) { return !!r.done; }, set: function (r, v) { r.done = v; L.save('smiles', r); } },
  sub: function (r) { return j([r.milestone ? '◆ milestone' : '', r.due ? due(r.due, r.done) : '']); }
};
C.srev = { label: 'Monthly performance', one: 'Month entry', title: 'month', titleFn: function (r) { return L.refName('streams', r.stream) + ' · ' + (r.month ? L.fmonth(r.month) : ''); },
  fields: [{ k: 'stream', l: 'Income stream', t: 'ref', r: 'streams', req: true }, { k: 'month', l: 'Month (YYYY-MM)', def: function () { return L.monthKey(); }, req: true, ph: '2027-01' }, { k: 'revenue', l: 'Revenue', t: 'money' }, { k: 'costs', l: 'Operating costs', t: 'money' }, { k: 'sales', l: 'Number of sales', t: 'num' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  sort: function (a, b) { return String(b.month).localeCompare(a.month); },
  sub: function (r) { return j(['Rev ' + L.money(r.revenue), 'Cost ' + L.money(r.costs), r.sales ? r.sales + ' sales' : '']); }
};
C.sideas = { label: 'Ideas & research', one: 'Idea / note', title: 'title', views: ['list', 'table'], filters: ['kind'],
  fields: [{ k: 'title', l: 'Title', req: true }, { k: 'kind', l: 'Type', t: 'select', o: ['Business idea', 'Market research', 'Competitor', 'Product idea', 'Platform', 'Resource', 'Experiment', 'Lesson learned'] }, { k: 'stream', l: 'Related stream', t: 'ref', r: 'streams', help: 'optional, leave empty for a brand-new idea' }, { k: 'link', l: 'Link', t: 'url' }, { k: 'notes', l: 'Notes', t: 'long', rows: 5 }],
  sub: function (r) { return j([L.chip(r.kind), esc(L.refName('streams', r.stream))]); }
};

/* ---------- Health ---------- */
C.measure = { label: 'Body measurements', one: 'Measurement', title: 'date', titleFn: function (r) { return L.fdate(r.date); }, views: ['table', 'list'], img: 'photo',
  fields: [
    { k: 'date', l: 'Date', t: 'date', def: L.today, req: true }, { k: 'w', l: 'Weight (kg)', t: 'num' }, { k: 'waist', l: 'Waist (cm)', t: 'num' }, { k: 'hip', l: 'Hips (cm)', t: 'num' },
    { k: 'chest', l: 'Chest (cm)', t: 'num' }, { k: 'arm', l: 'Arms (cm)', t: 'num' }, { k: 'thigh', l: 'Thighs (cm)', t: 'num' }, { k: 'other', l: 'Other' },
    { k: 'photo', l: 'Progress photo', t: 'image' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['date', 'w', 'waist', 'hip', 'chest', 'arm', 'thigh'],
  sort: function (a, b) { return String(b.date).localeCompare(a.date); },
  sub: function (r) { return j([r.w ? r.w + ' kg' : '', r.waist ? 'waist ' + r.waist : '', r.hip ? 'hips ' + r.hip : '']); }
};

/* ---------- Knowledge ---------- */
var KCAT = ['Inbox', 'Philosophy', 'Psychology', 'Culture', 'Architecture', 'Art & Design', 'History', 'Science', 'Society', 'Literature', 'Other Topics'];
C.kb = { label: 'Knowledge', one: 'Knowledge entry', title: 'title', views: ['shelf', 'list', 'table'], img: 'image', filters: ['cat', 'tags'],
  doc: { key: 'kb', body: 'notes', home: { h: '#/kb', m: 'kb', name: 'Knowledge Hub' } },
  open: function (r) { L.docOpen('kb', r.id); }, create: function (pre) { L.docNew('kb', pre); },
  fields: [
    { k: 'title', l: 'Title', req: true }, { k: 'cat', l: 'Category', t: 'select', o: KCAT, def: 'Inbox' }, { k: 'subcat', l: 'Subcategory' },
    { k: 'summary', l: 'Summary', t: 'long', rows: 3 }, { k: 'notes', l: 'My notes', t: 'long', rows: 5 }, { k: 'link', l: 'Source / reference', t: 'url' },
    { k: 'image', l: 'Cover image', t: 'image' }, { k: 'tags', l: 'Tags', t: 'tags' }, { k: 'related', l: 'Related entries', t: 'refs', r: 'kb', noBack: true }, { k: 'added', l: 'Date added', t: 'date', def: L.today }
  ],
  cols: ['title', 'cat', 'subcat', 'added'],
  sort: function (a, b) { return String(b.added || b.created).localeCompare(a.added || a.created); },
  sub: function (r) { return j([L.chip(r.cat, r.cat === 'Inbox' ? 'butter' : ''), esc(r.subcat || ''), (r.tags || []).slice(0, 4).map(function (t) { return '#' + esc(t); }).join(' '), 'edited ' + L.fdate(String(r.updated || r.created || '').slice(0, 10))]) + docSnip(r.summary || r.notes); }
};

/* ---------- Life admin ---------- */
C.pinfo = { label: 'Personal information', one: 'Record', title: 'label', views: ['list'], filters: ['cat'],
  formNote: 'Never store passwords, codes or recovery keys here. Keep them in a password manager (Bitwarden, 1Password) and put only a link to the vault item.',
  fields: [{ k: 'label', l: 'Label', req: true, ph: 'e.g. Emergency contact — Mom' }, { k: 'cat', l: 'Category', t: 'select', o: ['Emergency contact', 'ID record', 'Health', 'Bank / tax', 'Address', 'Other'] }, { k: 'value', l: 'Details', t: 'long', rows: 3 }, { k: 'vault', l: 'Password manager link', t: 'url' }],
  sub: function (r) { return j([L.chip(r.cat), esc(String(r.value || '').split('\n')[0].slice(0, 60))]); }
};
C.subs = { label: 'Bills & subscriptions', one: 'Bill', title: 'name', views: ['list', 'table'],
  fields: [
    { k: 'name', l: 'Bill', req: true, ph: 'Rent + utilities' }, { k: 'provider', l: 'Provider' }, { k: 'amount', l: 'Amount', t: 'money', req: true }, { k: 'cur', l: 'Currency', t: 'select', o: CUR, def: 'VND' },
    { k: 'freq', l: 'Billing', t: 'select', o: ['Monthly', 'Yearly', 'Weekly'], def: 'Monthly' }, { k: 'renew', l: 'Next due date', t: 'date' }, { k: 'cat', l: 'Expense category', t: 'select', o: EXP, def: 'Subscriptions', help: 'used when you tick it paid' },
    { k: 'method', l: 'Paid with' }, { k: 'status', l: 'Status', t: 'select', o: ['Active', 'Cancelled'], def: 'Active' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'amount', 'freq', 'renew', 'status'],
  monthly: function (r) { var a = L.toVnd(r.amount, r.cur); return r.freq === 'Yearly' ? a / 12 : r.freq === 'Weekly' ? a * 52 / 12 : a; },
  sort: function (a, b) { return (a.status === 'Cancelled') - (b.status === 'Cancelled') || String(a.renew || '9').localeCompare(b.renew || '9'); },
  sub: function (r) { return j([L.money(r.amount, r.cur) + ' / ' + (r.freq || 'Monthly').toLowerCase().replace('ly', '').replace('dai', 'day'), r.status === 'Cancelled' ? L.chip('Cancelled', 'mut') : r.renew ? 'renews ' + due(r.renew, false) : '']); }
};
C.adocs = { label: 'Documents', one: 'Document', title: 'name', views: ['list', 'table'], filters: ['cat'],
  formNote: 'Tip: keep the file itself in Google Drive and paste the link, so private scans do not live in this app.',
  fields: [{ k: 'name', l: 'Document', req: true }, { k: 'cat', l: 'Category', t: 'select', o: ['Identification', 'Certificate', 'License', 'Contract', 'Insurance', 'Medical', 'Other'] }, { k: 'issue', l: 'Issue date', t: 'date' }, { k: 'expiry', l: 'Expiry date', t: 'date' }, { k: 'link', l: 'File link', t: 'url' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  cols: ['name', 'cat', 'issue', 'expiry'],
  sub: function (r) { return j([L.chip(r.cat), r.expiry ? 'expires ' + due(r.expiry, false) : '']); }
};
C.dates = { label: 'Important dates', one: 'Date', title: 'name', views: ['list', 'calendar'], date: 'date',
  fields: [{ k: 'name', l: 'What', req: true }, { k: 'date', l: 'Date', t: 'date', req: true }, { k: 'kind', l: 'Type', t: 'select', o: ['Appointment', 'Deadline', 'Birthday', 'Anniversary', 'Other'] }, { k: 'yearly', l: 'Repeats', t: 'check', cl: 'Every year' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  sort: function (a, b) { return String(L.nextDate(a)).localeCompare(L.nextDate(b)); },
  sub: function (r) { return j([L.chip(r.kind), due(L.nextDate(r), false), r.yearly ? '↻ yearly' : '']); }
};
L.nextDate = function (r) {
  if (!r.yearly || !r.date) return r.date; var t = L.today(), y = +t.slice(0, 4), d = y + r.date.slice(4);
  return d < t ? (y + 1) + r.date.slice(4) : d;
};

/* ---------- Hobbies ---------- */
C.books = { label: 'Books', one: 'Book', title: 'name', views: ['board', 'gallery', 'table'], group: 'status', img: 'cover', tall: true, filters: ['genre'],
  fields: [
    { k: 'name', l: 'Book', req: true }, { k: 'author', l: 'Author' }, { k: 'genre', l: 'Genre' },
    { k: 'status', l: 'Shelf', t: 'select', o: ['Wishlist', 'Reading', 'Read'], def: 'Wishlist' },
    { k: 'pages', l: 'Total pages', t: 'num' }, { k: 'page', l: 'Current page', t: 'num' },
    { k: 'start', l: 'Started', t: 'date' }, { k: 'end', l: 'Finished', t: 'date' }, { k: 'rating', l: 'My rating', t: 'rating' },
    { k: 'review', l: 'Review / key takeaways', t: 'long' }, { k: 'cover', l: 'Cover', t: 'image' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'author', 'genre', 'status', 'rating'],
  beforeSave: function (r) { if (r.status === 'Reading' && !r.start) r.start = L.today(); if (r.status === 'Read' && !r.end) r.end = L.today(); if (r.status === 'Read' && r.pages) r.page = r.pages; },
  prog: function (r) { if (r.status === 'Read') return 100; if (r.status === 'Wishlist') return null; return L.num(r.pages) ? 100 * L.num(r.page) / L.num(r.pages) : 0; },
  sub: function (r) { return j([esc(r.author || ''), r.status === 'Reading' && r.pages ? 'p. ' + (r.page || 0) + '/' + r.pages : '', r.rating ? '★'.repeat(r.rating) : '']); }
};
C.hevents = { label: 'Workshops & events', one: 'Event', title: 'name', views: ['list', 'calendar', 'table'], date: 'date', img: 'photo', filters: ['status'],
  fields: [
    { k: 'name', l: 'Event / workshop', req: true }, { k: 'cat', l: 'Category', t: 'select', o: ['Workshop', 'Exhibition', 'Talk', 'Concert', 'Market', 'Class', 'Other'] }, { k: 'place', l: 'Location' }, { k: 'date', l: 'Date', t: 'date' },
    { k: 'fee', l: 'Fee', t: 'money' }, { k: 'status', l: 'Status', t: 'select', o: ['Wishlist', 'Planned', 'Completed', 'Cancelled'], def: 'Wishlist' }, { k: 'link', l: 'Link', t: 'url' },
    { k: 'photo', l: 'Photo', t: 'image' }, { k: 'review', l: 'My review', t: 'long', rows: 3 }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'cat', 'date', 'fee', 'status'],
  sort: function (a, b) { return String(a.date || '9').localeCompare(b.date || '9'); },
  sub: function (r) { return j([L.chip(r.status, L.tone(r.status)), r.date ? due(r.date, r.status === 'Completed') : '', esc(r.place || ''), r.fee ? L.money(r.fee) : '']); }
};
C.hobbies = { label: 'Hobbies', one: 'Hobby', title: 'name', views: ['gallery', 'list'], img: 'photo',
  fields: [{ k: 'name', l: 'Hobby', req: true }, { k: 'cat', l: 'Category' }, { k: 'desc', l: 'Description', t: 'long', rows: 2 }, { k: 'goal', l: 'Goal (optional)', help: 'fine to leave empty' }, { k: 'status', l: 'Status', t: 'select', o: ['Active', 'Sometimes', 'Paused', 'Someday'], def: 'Active' }, { k: 'log', l: 'Activities / log', t: 'long', rows: 4 }, { k: 'photo', l: 'Photo', t: 'image' }],
  sub: function (r) { return j([L.chip(r.status, L.tone(r.status)), esc(r.goal || '')]); }
};

/* ---------- Study ---------- */
C.courses = { label: 'Courses', one: 'Course', title: 'name', views: ['board', 'list', 'table'], group: 'status', filters: ['cat'],
  fields: [
    { k: 'name', l: 'Course', req: true }, { k: 'provider', l: 'Provider' }, { k: 'cat', l: 'Category', t: 'select', o: ['English / IELTS', 'Design', 'Branding', 'Business', 'Software', 'Other'] },
    { k: 'status', l: 'Status', t: 'select', o: ['Upcoming', 'In Progress', 'Completed', 'On Hold'], def: 'Upcoming' },
    { k: 'start', l: 'Start', t: 'date' }, { k: 'target', l: 'Target completion', t: 'date' }, { k: 'pct', l: 'Progress %', t: 'pct', help: 'auto from lessons if you add them' },
    { k: 'overview', l: 'Overview', t: 'long', rows: 2 }, { k: 'link', l: 'Course link', t: 'url' }, { k: 'cert', l: 'Certificate link', t: 'url' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'provider', 'cat', 'status', 'target'],
  links: ['lessons'],
  prog: function (r) { if (r.status === 'Completed') return 100; var ls = L.all('lessons').filter(function (x) { return x.course === r.id; }); if (ls.length) return pctOf(ls.filter(function (x) { return x.done; }).length, ls.length); return r.pct === '' || r.pct == null ? 0 : +r.pct; },
  sub: function (r) { return j([esc(r.provider || ''), r.target ? 'target ' + due(r.target, r.status === 'Completed') : '', r.cert ? '🎓 certificate' : '']); }
};
/* ---------- Study (24/12 Leia: courses board replaced by subjects + weekly timetable + study time) ---------- */
C.subjects = { label: 'Focus areas', one: 'Focus area', title: 'name', views: ['list'],
  fields: [
    { k: 'name', l: 'Name', req: true },
    { k: 'kind', l: 'Type', t: 'select', o: ['Work', 'Study', 'Personal'], def: 'Study' },
    { k: 'icon', l: 'Icon', t: 'emoji', o: function () { return ['💼', '🎯', '📘', '🇬🇧', '🎨', '💻', '✍️', '📐', '🧮', '🗣️', '🎧', '📊', '🧠', '🎹']; } },
    { k: 'color', l: 'Color', t: 'swatch', o: function () { return L.HPAL; }, def: 'Sky' },
    { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  sort: function (a, b) { return String(a.created).localeCompare(b.created); }
};
C.smods = { label: 'Modules', one: 'Module', title: 'name',
  fields: [{ k: 'name', l: 'Module', req: true }, { k: 'subject', l: 'Subject', t: 'ref', r: 'subjects', req: true }, { k: 'done', l: 'Done', t: 'check' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  sort: function (a, b) { return String(a.created).localeCompare(b.created); },
  check: { is: function (r) { return !!r.done; }, set: function (r, v) { r.done = v; L.save('smods', r); } }
};
C.slots = { label: 'Timetable', one: 'Class', title: 'subject', titleFn: function (r) { var s = L.get('subjects', r.subject); return s ? s.name : 'Class'; },
  fields: [
    { k: 'subject', l: 'Subject', t: 'ref', r: 'subjects', req: true }, { k: 'day', l: 'Day', t: 'select', o: L.DOW, req: true },
    { k: 'start', l: 'Start', t: 'time', req: true, def: '19:00' }, { k: 'end', l: 'End', t: 'time', req: true, def: '20:00' }, { k: 'place', l: 'Where' }
  ],
  sort: function (a, b) { return L.DOW.indexOf(a.day) - L.DOW.indexOf(b.day) || String(a.start).localeCompare(b.start); }
};
C.studylog = { label: 'Focus time', one: 'Focus session', title: '_t', titleFn: function (r) { var s = L.get('subjects', r.subject); return (s ? s.name : 'Focus') + ' · ' + L.fdate(r.date); },
  fields: [{ k: 'subject', l: 'Area', t: 'ref', r: 'subjects', req: true }, { k: 'date', l: 'Date', t: 'date', def: L.today, req: true }, { k: 'start', l: 'Start time', t: 'time' }, { k: 'mins', l: 'Minutes', t: 'num', req: true }, { k: 'note', l: 'What I worked on', t: 'long', rows: 2 }],
  sort: function (a, b) { return String(b.date).localeCompare(a.date) || String(b.start || '').localeCompare(a.start || '') || String(b.created).localeCompare(a.created); }
};
C.lessons = { label: 'Lessons / modules', one: 'Lesson', title: 'name',
  fields: [{ k: 'name', l: 'Lesson / module', req: true }, { k: 'course', l: 'Course', t: 'ref', r: 'courses', req: true }, { k: 'done', l: 'Done', t: 'check' }, { k: 'order', l: 'Order', t: 'num' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  sort: function (a, b) { return (a.order || 99) - (b.order || 99) || String(a.created).localeCompare(b.created); },
  check: { is: function (r) { return !!r.done; }, set: function (r, v) { r.done = v; L.save('lessons', r); } }
};

/* ---------- Travel ---------- */
C.dest = { label: 'Travel wishlist', one: 'Destination', title: 'place', views: ['gallery', 'list'], img: 'photo',
  fields: [{ k: 'place', l: 'Destination', req: true }, { k: 'country', l: 'Country' }, { k: 'loc', l: 'Area / city' }, { k: 'pri', l: 'Priority', t: 'select', o: ['Low', 'Medium', 'High'] }, { k: 'budget', l: 'Estimated budget', t: 'money' }, { k: 'best', l: 'Best time to visit' }, { k: 'photo', l: 'Photo', t: 'image' }, { k: 'note', l: 'Notes', t: 'long', rows: 3 }],
  sub: function (r) { return j([esc(r.country || ''), esc(r.best || ''), r.budget ? '~' + L.money(r.budget) : '']); }
};
C.trips = { label: 'Trips', one: 'Trip', title: 'name', views: ['list', 'gallery'], img: 'photo',
  fields: [
    { k: 'name', l: 'Trip', req: true }, { k: 'dest', l: 'Destination' }, { k: 'start', l: 'Start', t: 'date' }, { k: 'end', l: 'End', t: 'date' },
    { k: 'status', l: 'Status', t: 'select', o: ['Wishlist', 'Planning', 'Upcoming', 'Completed', 'Cancelled'], def: 'Planning' },
    { k: 'with', l: 'Travel companions' }, { k: 'budget', l: 'Estimated budget', t: 'money' }, { k: 'transport', l: 'Transportation' }, { k: 'stay', l: 'Accommodation' },
    { k: 'photo', l: 'Cover photo', t: 'image' }, { k: 'places', l: 'Places visited', t: 'long', rows: 2 }, { k: 'memories', l: 'Memories / journal', t: 'long', rows: 4 }, { k: 'review', l: 'Review', t: 'long', rows: 2 }
  ],
  links: ['itin', 'expense'],
  actual: function (r) { return L.sum(L.all('expense').filter(function (x) { return x.trip === r.id; }), function (x) { return L.toVnd(x.amount, x.cur); }); },
  sort: function (a, b) { return String(b.start || '').localeCompare(a.start || ''); },
  sub: function (r) { var a = C.trips.actual(r); return j([L.chip(r.status, L.tone(r.status)), r.start ? L.fdate(r.start) + (r.end ? ' – ' + L.fdate(r.end) : '') : '', r.budget ? 'budget ' + L.money(r.budget) : '', a ? 'spent ' + L.money(a) : '']); }
};
C.itin = { label: 'Itinerary', one: 'Itinerary item', title: 'activity', views: ['list'],
  fields: [{ k: 'trip', l: 'Trip', t: 'ref', r: 'trips', req: true }, { k: 'date', l: 'Date', t: 'date', req: true }, { k: 'time', l: 'Time', t: 'time' }, { k: 'activity', l: 'Activity', req: true }, { k: 'place', l: 'Location' }, { k: 'cost', l: 'Estimated cost', t: 'money' }, { k: 'booking', l: 'Booking info' }, { k: 'note', l: 'Notes', t: 'long', rows: 2 }],
  sort: function (a, b) { return String(a.date).localeCompare(b.date) || String(a.time || '').localeCompare(b.time || ''); },
  sub: function (r) { return j([L.fdate(r.date), r.time, esc(r.place || ''), r.cost ? L.money(r.cost) : '']); }
};

/* ---------- Journal ---------- */
// Journal pages open like Knowledge Hub (Leia 20/12): one free page per day. Older entries written in the
// prompt boxes are turned into headings + text the first time they are opened; the old fields stay as data.
var JPROMPTS = [['high', 'Highlights'], ['feel', 'Thoughts & feelings'], ['chal', 'Challenges'], ['learn', 'Lessons learned'], ['grat', 'Gratitude'], ['improve', 'What I want to improve'], ['note', 'Other notes']];
function jBody(r) {
  if (r.body) return r.body;
  return JPROMPTS.filter(function (p) { return r[p[0]]; }).map(function (p) { return '<h3>' + esc(p[1]) + '</h3>' + String(r[p[0]]).split(/\n+/).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join(''); }).join('');
}
L.jText = function (r) { return L.docText ? L.docText(jBody(r)) : ''; };
C.journal = { label: 'Journal', one: 'Journal entry', title: 'title', titleFn: function (r) { return r.title || L.fdate(r.date); }, views: ['list', 'calendar'], date: 'date', img: 'photo',
  doc: { key: 'jarch', body: 'body', home: { h: '#/journal/archive', m: 'journal', name: 'Journal' }, bodyPh: 'Dear diary…', titlePh: function (r) { var d = L.parse(r.date || L.today()); return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()] + ', ' + L.fdate(r.date || L.today()); } },
  open: function (r) { if (!r.body && JPROMPTS.some(function (p) { return r[p[0]]; })) { r.body = jBody(r); L.save('journal', r, true); } L.docOpen('journal', r.id); },
  create: function (pre) { var d = (pre && pre.date) || L.today(), ex = L.all('journal').filter(function (x) { return x.date === d; })[0]; if (ex) C.journal.open(ex); else L.docNew('journal', Object.assign({ date: d }, pre || {})); },
  fields: [
    { k: 'date', l: 'Date', t: 'date', def: L.today, req: true }, { k: 'title', l: 'Title' }, { k: 'mood', l: 'Mood', t: 'rating' },
    { k: 'body', l: 'Entry', t: 'long', hide: true },
    { k: 'high', l: 'Highlights', t: 'long', hide: true }, { k: 'feel', l: 'Thoughts & feelings', t: 'long', hide: true },
    { k: 'chal', l: 'Challenges', t: 'long', hide: true }, { k: 'learn', l: 'Lessons learned', t: 'long', hide: true },
    { k: 'grat', l: 'Gratitude', t: 'long', hide: true }, { k: 'improve', l: 'What I want to improve', t: 'long', hide: true },
    { k: 'note', l: 'Other notes', t: 'long', hide: true }, { k: 'photo', l: 'Photo', t: 'image' }
  ],
  sort: function (a, b) { return String(b.date).localeCompare(a.date); },
  sub: function (r) { return j([r.title ? L.fdate(r.date) : '', r.mood ? ['', '😞', '😕', '😐', '🙂', '😄'][r.mood] : '']) + docSnip(jBody(r)); }
};

/* ---------- reviews & weekly top 3 (custom screens) ---------- */
C.weekly = { label: 'Week goals', one: 'Week', title: 'id', fields: [] };
C.reviews = { label: 'Reviews', one: 'Review', title: 'id', fields: [] };
C.habitlog = { label: 'Habit log', one: 'Day', title: 'id', fields: [] };
C.meta = { label: 'Settings', one: 'Setting', title: 'id', fields: [] };
C.bodygoal = { label: 'Body goal', one: 'Body goal', title: 'goal',
  fields: [
    { k: 'goal', l: 'Current goal', ph: 'e.g. Build muscle, gain slowly' }, { k: 'desc', l: 'Description', t: 'long', rows: 2 },
    { k: 'w', l: 'Target weight (kg)', t: 'num' }, { k: 'waist', l: 'Target waist (cm)', t: 'num' }, { k: 'hip', l: 'Target hips (cm)', t: 'num' },
    { k: 'chest', l: 'Target chest (cm)', t: 'num' }, { k: 'arm', l: 'Target arms (cm)', t: 'num' }, { k: 'thigh', l: 'Target thighs (cm)', t: 'num' },
    { k: 'start', l: 'Start date', t: 'date' }, { k: 'target', l: 'Target date', t: 'date' }
  ]
};
})();
