/* Vietnamese lunar calendar (UTC+7), after Ho Ngoc Duc's public algorithm. L.lunar('YYYY-MM-DD') -> { d, m, y, leap, can } */
(function () {
  'use strict';
  var L = window.L, PI = Math.PI, F = Math.floor, TZ = 7;
  function jd(dd, mm, yy) { var a = F((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3, j = dd + F((153 * m + 2) / 5) + 365 * y + F(y / 4) - F(y / 100) + F(y / 400) - 32045; return j < 2299161 ? dd + F((153 * m + 2) / 5) + 365 * y + F(y / 4) - 32083 : j; }
  function newMoon(k) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180, s = Math.sin;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * s((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3, Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3, Fm = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * s(M * dr) + 0.0021 * s(2 * dr * M) - 0.4068 * s(Mpr * dr) + 0.0161 * s(dr * 2 * Mpr) - 0.0004 * s(dr * 3 * Mpr) + 0.0104 * s(dr * 2 * Fm) - 0.0051 * s(dr * (M + Mpr)) - 0.0074 * s(dr * (M - Mpr)) + 0.0004 * s(dr * (2 * Fm + M)) - 0.0004 * s(dr * (2 * Fm - M)) - 0.0006 * s(dr * (2 * Fm + Mpr)) + 0.0010 * s(dr * (2 * Fm - Mpr)) + 0.0005 * s(dr * (2 * Mpr + M));
    var dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return F(Jd1 + C1 - dt + 0.5 + TZ / 24);
  }
  function sunLong(j) {
    var T = (j - 2451545.5 - TZ / 24) / 36525, T2 = T * T, dr = PI / 180, M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2, L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var l = (L0 + DL) * dr; l = l - PI * 2 * F(l / (PI * 2)); return F(l / PI * 6);
  }
  function month11(yy) { var k = F((jd(31, 12, yy) - 2415021) / 29.530588853), nm = newMoon(k); return sunLong(nm) >= 9 ? newMoon(k - 1) : nm; }
  function leapOff(a11) { var k = F((a11 - 2415021.076998695) / 29.530588853 + 0.5), last, i = 1, arc = sunLong(newMoon(k + i)); do { last = arc; i++; arc = sunLong(newMoon(k + i)); } while (arc !== last && i < 14); return i - 1; }
  var CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'], CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var memo = {};
  L.lunar = function (ds) {
    if (memo[ds]) return memo[ds];
    var p = String(ds).split('-'), yy = +p[0], mm = +p[1], dd = +p[2], n = jd(dd, mm, yy), k = F((n - 2415021.076998695) / 29.530588853);
    var ms = newMoon(k + 1); if (ms > n) ms = newMoon(k);
    var a11 = month11(yy), b11 = a11, ly;
    if (a11 >= ms) { ly = yy; a11 = month11(yy - 1); } else { ly = yy + 1; b11 = month11(yy + 1); }
    var ld = n - ms + 1, diff = F((ms - a11) / 29), leap = false, lm = diff + 11;
    if (b11 - a11 > 365) { var lo = leapOff(a11); if (diff >= lo) { lm = diff + 10; if (diff === lo) leap = true; } }
    if (lm > 12) lm -= 12; if (lm >= 11 && diff < 4) ly -= 1;
    return (memo[ds] = { d: ld, m: lm, y: ly, leap: leap, can: CAN[(ly + 6) % 10] + ' ' + CHI[(ly + 8) % 12] });
  };
})();
