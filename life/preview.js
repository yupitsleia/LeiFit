/* Preview mode: index.html?as=2027-03-15 shows the app as if it were that day.
   Nothing is saved: changes stay in memory and vanish on reload. */
(function () {
  'use strict';
  var m = /[?&]as=(\d{4}-\d{2}-\d{2})/.exec(location.search); if (!m) return;
  var RealDate = Date, target = new RealDate(m[1] + 'T10:00:00').getTime(); if (isNaN(target)) return;
  var offset = target - RealDate.now();
  function FakeDate() {
    var a = Array.prototype.slice.call(arguments);
    if (!(this instanceof FakeDate)) return new RealDate(RealDate.now() + offset).toString();
    if (!a.length) return new RealDate(RealDate.now() + offset);
    return new (Function.prototype.bind.apply(RealDate, [null].concat(a)))();
  }
  FakeDate.prototype = RealDate.prototype;
  FakeDate.now = function () { return RealDate.now() + offset; };
  FakeDate.parse = RealDate.parse; FakeDate.UTC = RealDate.UTC;
  window.Date = FakeDate;
  window.LIFE_PREVIEW = m[1];
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('div'); b.className = 'pvbar';
    var d = new RealDate(target), mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    b.innerHTML = 'Preview as <b>' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + String(d.getFullYear()).slice(2) + '</b> · nothing is saved · <a href="' + location.pathname + location.hash + '">Exit</a>';
    document.body.appendChild(b);
  });
})();
