/* Leia's Planner 2027: data model. One record = one row in Supabase `docs` (path .../planner27/<coll>/<id>). */
(function () {
'use strict';
var L = window.L, C = L.C, esc = L.esc;
var j = function (arr) { return arr.filter(Boolean).join(' · '); };
var pctOf = function (a, b) { return b ? 100 * a / b : null; };
var cl = function (list) { list = list || []; return list.length ? pctOf(list.filter(function (x) { return x.done; }).length, list.length) : null; };
var due = function (d, done) { if (!d) return ''; var n = L.daysBetween(L.today(), d); return '<span class="due' + (!done && n < 0 ? ' late' : !done && n <= 2 ? ' soon' : '') + '">' + L.rel(d) + '</span>'; };
L.dueHtml = due;
L.AREAS = ['Career & Craft', 'Health & Energy', 'Learning & Growth', 'Joy & Adventure'];
L.COLORS = ['Sky', 'Rose', 'Butter', 'Green', 'Espresso'];

/* ---------- Today ---------- */
C.tasks = { label: 'To-dos', one: 'To-do', title: 'name', quick: ['due', 'cat'], views: ['list', 'board', 'calendar'], group: 'status', date: 'due', filters: ['cat', 'status'],
  cls: function (r) { return r.cat ? 'k-' + String(r.cat).toLowerCase() : ''; },
  fields: [
    { k: 'name', l: 'To-do', req: true },
    { k: 'due', l: 'Day', t: 'date', def: L.today },
    { k: 'time', l: 'Time', t: 'time' },
    { k: 'cat', l: 'Category', t: 'select', o: ['Work', 'Home', 'Personal'] },
    { k: 'status', l: 'Status', t: 'select', o: ['To Do', 'Done'], def: 'To Do' },
    { k: 'note', l: 'Notes', t: 'long', rows: 2 },
    { k: 'doneAt', l: 'Done on', t: 'date', hide: true }
  ],
  cols: ['name', 'due', 'time', 'cat', 'status'],
  sort: function (a, b) { var A = a.status === 'Done', B = b.status === 'Done'; if (A !== B) return A ? 1 : -1; return String(a.due || '9999').localeCompare(String(b.due || '9999')) || String(a.time || '99').localeCompare(String(b.time || '99')); },
  check: { is: function (r) { return r.status === 'Done'; }, set: function (r, v) { r.status = v ? 'Done' : 'To Do'; r.doneAt = v ? L.today() : ''; L.save('tasks', r); } },
  beforeSave: function (r) { if (r.status === 'Done' && !r.doneAt) r.doneAt = L.today(); if (r.status !== 'Done') r.doneAt = ''; },
  sub: function (r) { var d = r.status === 'Done'; return j([r.due ? due(r.due, d) : '', r.time || '', r.cat ? esc(r.cat) : '']); }
};

/* Coming up + Reminders: one list of dated things (events, deadlines, birthdays, reminders). */
C.events = { label: 'Reminders', one: 'Reminder', title: 'name', views: ['list', 'calendar'], date: 'date', filters: ['kind'],
  fields: [
    { k: 'name', l: 'What', req: true },
    { k: 'date', l: 'Date', t: 'date', req: true, def: L.today },
    { k: 'time', l: 'Time', t: 'time' },
    { k: 'kind', l: 'Type', t: 'select', o: ['Event', 'Deadline', 'Birthday', 'Reminder'], def: 'Event' },
    { k: 'yearly', l: 'Every year', t: 'check', cl: 'Repeats every year (birthdays, anniversaries)' },
    { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['name', 'date', 'time', 'kind'],
  sort: function (a, b) { return String(L.nextDate(a)).localeCompare(String(L.nextDate(b))) || String(a.time || '').localeCompare(String(b.time || '')); },
  sub: function (r) { return j([due(L.nextDate(r)), r.time || '', esc(r.kind || '')]); }
};
/* the next time a reminder happens (yearly ones roll forward) */
L.nextDate = function (r) {
  if (!r.date) return '';
  if (!r.yearly) return r.date;
  var t = L.today(), y = +t.slice(0, 4), d = y + r.date.slice(4);
  if (d < t) d = (y + 1) + r.date.slice(4);
  return d;
};

/* ---------- Habits ---------- */
C.habits = { label: 'Habits', one: 'Habit', title: 'name', views: ['list'],
  sort: function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(b.name); },
  fields: [
    { k: 'name', l: 'Habit', req: true, ph: 'e.g. Read 10 pages' },
    { k: 'icon', l: 'Icon (one emoji)', ph: '📖' },
    { k: 'color', l: 'Colour', t: 'select', o: L.COLORS, def: 'Sky' },
    { k: 'days', l: 'Days a week', t: 'select', o: ['7', '6', '5', '4', '3', '2', '1'], def: '7' },
    { k: 'order', l: 'Order', t: 'num', hide: true }
  ],
  sub: function (r) { return j([r.days && r.days !== '7' ? r.days + '× a week' : 'Every day']); }
};
C.habitlog = { label: 'Habit log', one: 'Day', title: 'id', hidden: true, fields: [{ k: 'date', l: 'Date', t: 'date' }] };
/* one record per day: intention + mood (id = YYYY-MM-DD) */
C.days = { label: 'Days', one: 'Day', title: 'id', hidden: true, fields: [{ k: 'intention', l: 'Intention' }, { k: 'mood', l: 'Mood', t: 'num' }] };

/* ---------- Goals ---------- */
C.goals = { label: 'Goals', one: 'Goal', title: 'name', quick: ['area', 'why'], views: ['list'], filters: ['area', 'status'],
  fields: [
    { k: 'name', l: 'Goal', req: true },
    { k: 'area', l: 'Life area', t: 'select', o: L.AREAS, def: L.AREAS[0] },
    { k: 'why', l: 'Why it matters', t: 'long', rows: 2 },
    { k: 'target', l: 'By', t: 'date' },
    { k: 'status', l: 'Status', t: 'select', o: ['Active', 'Done', 'Dropped'], def: 'Active' },
    { k: 'steps', l: 'Milestones', t: 'checklist' }
  ],
  prog: function (r) { if (r.status === 'Done') return 100; var p = cl(r.steps); return p == null ? 0 : p; },
  sub: function (r) { return j([esc(r.area || ''), r.target ? 'by ' + L.fdate(r.target) : '']); }
};

/* ---------- Study & Work ---------- */
C.projects = { label: 'Study & Work', one: 'Project', title: 'name', views: ['board', 'list', 'table'], group: 'status', filters: ['kind', 'status'],
  fields: [
    { k: 'name', l: 'Project or course', req: true },
    { k: 'kind', l: 'Type', t: 'select', o: ['Study', 'Work', 'Side project'], def: 'Study' },
    { k: 'status', l: 'Status', t: 'select', o: ['Idea', 'Doing', 'Paused', 'Done'], def: 'Doing' },
    { k: 'due', l: 'Deadline', t: 'date' },
    { k: 'steps', l: 'Steps', t: 'checklist' },
    { k: 'link', l: 'Link', t: 'url' },
    { k: 'note', l: 'Notes', t: 'long', rows: 3 }
  ],
  cols: ['name', 'kind', 'status', 'due'],
  prog: function (r) { if (r.status === 'Done') return 100; return cl(r.steps); },
  sub: function (r) { return j([esc(r.kind || ''), r.due ? due(r.due, r.status === 'Done') : '', (r.steps || []).length ? (r.steps.filter(function (x) { return x.done; }).length + '/' + r.steps.length + ' steps') : '']); }
};

/* ---------- Vision board ---------- */
C.vision = { label: 'Vision board', one: 'Picture', title: 'caption', img: 'photo', views: ['gallery'],
  fields: [
    { k: 'photo', l: 'Picture', t: 'image' },
    { k: 'caption', l: 'Caption', ph: 'e.g. Lisbon in May' },
    { k: 'folder', l: 'Folder', t: 'select', o: function () { return L.folders(); } }
  ]
};
L.folders = function () { return (L.settings().folders || ['Career', 'Money', 'Travel', 'Health', 'Home', 'Me', 'Love', 'Study']).slice(); };

/* ---------- Letters ---------- */
C.letters = { label: 'Letters', one: 'Letter', title: 'title', views: ['list'],
  fields: [
    { k: 'title', l: 'Title', req: true, ph: 'e.g. To me, on New Year’s Eve' },
    { k: 'to', l: 'To', def: 'Future me' },
    { k: 'open', l: 'Open on', t: 'date', help: 'it stays sealed until this day' },
    { k: 'body', l: 'Letter', t: 'long', rows: 10 },
    { k: 'written', l: 'Written', t: 'date', def: L.today, hide: true }
  ],
  sort: function (a, b) { return String(a.open || '9999').localeCompare(String(b.open || '9999')); }
};

/* ---------- Review ---------- */
C.reviews = { label: 'Reviews', one: 'Review', title: 'title', views: ['list'],
  fields: [
    { k: 'title', l: 'Period', req: true },
    { k: 'kind', l: 'Type', t: 'select', o: ['Week', 'Month'], def: 'Week' },
    { k: 'start', l: 'Starts', t: 'date', hide: true },
    { k: 'rating', l: 'How it went', t: 'rating' },
    { k: 'wins', l: 'Wins', t: 'long', rows: 3 },
    { k: 'hard', l: 'What was hard', t: 'long', rows: 3 },
    { k: 'lesson', l: 'What I learned', t: 'long', rows: 2 },
    { k: 'next', l: 'Focus next', t: 'long', rows: 2 }
  ],
  sort: function (a, b) { return String(b.start || '').localeCompare(String(a.start || '')); },
  sub: function (r) { return j([esc(r.kind || ''), r.rating ? '★'.repeat(+r.rating) : '']); }
};

/* ---------- Self-care ---------- */
C.selfcare = { label: 'Self-care', one: 'Self-care idea', title: 'name', views: ['list'], filters: ['kind'],
  fields: [
    { k: 'name', l: 'Idea', req: true, ph: 'e.g. Face mask + podcast' },
    { k: 'kind', l: 'Kind', t: 'select', o: ['Rest', 'Body', 'Mind', 'Joy'], def: 'Rest' },
    { k: 'mins', l: 'Minutes', t: 'num' },
    { k: 'log', l: 'Done on', t: 'tags', hide: true }
  ]
};

/* ---------- Body ---------- */
C.body = { label: 'Body', one: 'Check-in', title: 'date', views: ['list', 'table'],
  fields: [
    { k: 'date', l: 'Date', t: 'date', req: true, def: L.today },
    { k: 'weight', l: 'Weight (kg)', t: 'num' },
    { k: 'waist', l: 'Waist (cm)', t: 'num' },
    { k: 'sleep', l: 'Sleep (h)', t: 'num' },
    { k: 'energy', l: 'Energy', t: 'rating' },
    { k: 'cycle', l: 'Cycle day', t: 'num' },
    { k: 'note', l: 'Notes', t: 'long', rows: 2 }
  ],
  cols: ['date', 'weight', 'waist', 'sleep', 'energy'],
  sort: function (a, b) { return String(b.date).localeCompare(String(a.date)); },
  sub: function (r) { return j([r.weight ? r.weight + ' kg' : '', r.sleep ? r.sleep + 'h sleep' : '', r.energy ? 'energy ' + r.energy + '/5' : '']); }
};

/* ---------- Home ---------- */
C.chores = { label: 'Home', one: 'Chore', title: 'name', views: ['list'], filters: ['room'],
  fields: [
    { k: 'name', l: 'Chore', req: true, ph: 'e.g. Change bed sheets' },
    { k: 'room', l: 'Room', t: 'select', o: ['Kitchen', 'Bathroom', 'Bedroom', 'Living room', 'Laundry', 'Other'], def: 'Other' },
    { k: 'every', l: 'Every (days)', t: 'num', def: 7 },
    { k: 'last', l: 'Last done', t: 'date' }
  ],
  sort: function (a, b) { return String(L.choreDue(a)).localeCompare(String(L.choreDue(b))); },
  sub: function (r) { return j([esc(r.room || ''), 'every ' + (r.every || 7) + ' days', r.last ? 'last ' + L.fdate(r.last) : 'not done yet']); }
};
L.choreDue = function (r) { return r.last ? L.addDays(r.last, +(r.every || 7)) : L.today(); };

/* ---------- Books ---------- */
C.books = { label: 'Books', one: 'Book', title: 'title', img: 'cover', tall: true, views: ['gallery', 'list', 'table'], filters: ['status'],
  fields: [
    { k: 'title', l: 'Title', req: true },
    { k: 'author', l: 'Author' },
    { k: 'cover', l: 'Cover', t: 'image' },
    { k: 'status', l: 'Status', t: 'select', o: ['Want to read', 'Reading', 'Finished', 'Gave up'], def: 'Want to read' },
    { k: 'pages', l: 'Pages', t: 'num' },
    { k: 'at', l: 'I am on page', t: 'num' },
    { k: 'rating', l: 'Rating', t: 'rating' },
    { k: 'finished', l: 'Finished on', t: 'date' },
    { k: 'quote', l: 'Favourite line', t: 'long', rows: 2 }
  ],
  cols: ['title', 'author', 'status', 'rating', 'finished'],
  prog: function (r) { if (r.status === 'Finished') return 100; return r.pages && r.at ? 100 * r.at / r.pages : null; },
  beforeSave: function (r) { if (r.status === 'Finished' && !r.finished) r.finished = L.today(); },
  sub: function (r) { return j([esc(r.author || ''), esc(r.status || ''), r.rating ? '★'.repeat(+r.rating) : '']); }
};

/* ---------- Travel ---------- */
C.trips = { label: 'Travel', one: 'Trip', title: 'name', img: 'cover', views: ['gallery', 'list'], filters: ['status'],
  fields: [
    { k: 'name', l: 'Trip', req: true, ph: 'e.g. Weekend in Da Lat' },
    { k: 'cover', l: 'Picture', t: 'image' },
    { k: 'status', l: 'Status', t: 'select', o: ['Dreaming', 'Planning', 'Booked', 'Done'], def: 'Dreaming' },
    { k: 'start', l: 'From', t: 'date', range: 'end' },
    { k: 'end', l: 'To', t: 'date' },
    { k: 'budget', l: 'Budget', t: 'money' },
    { k: 'pack', l: 'Packing list', t: 'checklist' },
    { k: 'plan', l: 'Plan & bookings', t: 'long', rows: 4 }
  ],
  sort: function (a, b) { return String(a.start || '9999').localeCompare(String(b.start || '9999')); },
  sub: function (r) { return j([esc(r.status || ''), r.start ? L.fdate(r.start) + (r.end ? ' – ' + L.fdate(r.end) : '') : '', r.start && r.start >= L.today() ? 'in ' + L.daysBetween(L.today(), r.start) + ' days' : '']); }
};

/* ---------- Wishlist ---------- */
C.wish = { label: 'Wishlist', one: 'Wish', title: 'name', img: 'photo', views: ['list'], filters: ['kind'],
  fields: [
    { k: 'name', l: 'Wish', req: true, ph: 'e.g. Reading lamp' },
    { k: 'kind', l: 'Type', t: 'select', o: ['To have', 'To do'], def: 'To have' },
    { k: 'love', l: 'How much I want it', t: 'select', o: ['1', '2', '3'], def: '2' },
    { k: 'cost', l: 'Cost', t: 'money' },
    { k: 'saved', l: 'Saved so far', t: 'money' },
    { k: 'when', l: 'When', ph: 'e.g. this spring' },
    { k: 'photo', l: 'Picture', t: 'image' },
    { k: 'got', l: 'Got it', t: 'check', cl: 'Got it / did it' },
    { k: 'gotOn', l: 'Got on', t: 'date', hide: true }
  ],
  prog: function (r) { if (r.got) return 100; return r.cost ? 100 * L.num(r.saved) / L.num(r.cost) : null; },
  beforeSave: function (r) { if (r.got && !r.gotOn) r.gotOn = L.today(); if (!r.got) r.gotOn = ''; }
};
})();
