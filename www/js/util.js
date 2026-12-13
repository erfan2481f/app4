/* ژرفا — ابزارهای پایه */
(function (Z) {
  'use strict';

  // پرچم نسخه‌ی کامل. اگر true شود، همه‌ی قفل‌ها باز می‌شوند (برای نسخه‌ی پولی آینده).
  Z.PRO = false;
  Z.VERSION = '1.0.0';
  Z.EPOCH = '2026-12-01'; // روز صفرِ «جزر و مد»

  // ---------- DOM ----------
  Z.$ = function (sel, root) { return (root || document).querySelector(sel); };
  Z.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  Z.h = function (tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style[s] = v[s]; }
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    if (children !== undefined && children !== null) {
      if (!Array.isArray(children)) children = [children];
      children.forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
      });
    }
    return el;
  };
  Z.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  // ---------- اعداد فارسی ----------
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  Z.faDigits = function (s) { return String(s).replace(/[0-9]/g, function (d) { return FA[+d]; }); };
  Z.fa = function (n, dec) {
    if (typeof n !== 'number' || !isFinite(n)) n = 0;
    var neg = n < 0; n = Math.abs(n);
    var str = dec ? n.toFixed(dec) : String(Math.round(n));
    var parts = str.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    str = parts.join('٫');
    return (neg ? '−' : '') + Z.faDigits(str);
  };
  Z.faTime = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return Z.faDigits(m + ':' + (s < 10 ? '0' : '') + s);
  };
  Z.faDuration = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (h > 0) return Z.fa(h) + ' ساعت' + (m ? ' و ' + Z.fa(m) + ' دقیقه' : '');
    if (m > 0) return Z.fa(m) + ' دقیقه';
    return Z.fa(sec) + ' ثانیه';
  };
  Z.faPercent = function (x) { return Z.fa(Math.round(x * 100)) + '٪'; };

  // ---------- ریاضی ----------
  Z.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  Z.lerp = function (a, b, t) { return a + (b - a) * t; };
  Z.smooth = function (t) { t = Z.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  Z.easeOut = function (t) { t = Z.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  Z.easeInOut = function (t) { t = Z.clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  Z.rand = function (a, b) { return a + Math.random() * (b - a); };
  Z.randi = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  Z.pickRandom = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  Z.lerpColor = function (c1, c2, t) {
    return [Math.round(Z.lerp(c1[0], c2[0], t)), Math.round(Z.lerp(c1[1], c2[1], t)), Math.round(Z.lerp(c1[2], c2[2], t))];
  };
  Z.rgb = function (c, a) { return a === undefined ? 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' : 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };

  // ---------- تصادفیِ قطعی (برای حالت روزانه‌ی مشترک) ----------
  Z.hash = function (str) {
    var h1 = 0xdeadbeef ^ 0, h2 = 0x41c6ce57 ^ 0;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h1 >>> 0) ^ ((h2 & 0x1fffff) >>> 0);
  };
  Z.rng = function (seed) {
    var a = (typeof seed === 'string' ? Z.hash(seed) : seed) >>> 0;
    var r = function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    r.int = function (a1, b1) { return Math.floor(a1 + r() * (b1 - a1 + 1)); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    r.range = function (a1, b1) { return a1 + r() * (b1 - a1); };
    r.shuffle = function (arr) {
      var c = arr.slice();
      for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var tmp = c[i]; c[i] = c[j]; c[j] = tmp; }
      return c;
    };
    r.weighted = function (items, wfn) {
      var tot = 0, i;
      for (i = 0; i < items.length; i++) tot += Math.max(0, wfn(items[i]));
      var x = r() * tot;
      for (i = 0; i < items.length; i++) { x -= Math.max(0, wfn(items[i])); if (x <= 0) return items[i]; }
      return items[items.length - 1];
    };
    return r;
  };

  // ---------- تاریخ ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  Z.dateKey = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  Z.todayKey = function () { return Z.dateKey(Z.now ? new Date(Z.now()) : new Date()); };
  Z.keyToUTC = function (key) {
    var p = String(key).split('-');
    if (p.length !== 3) return NaN;
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  };
  Z.daysBetween = function (a, b) {
    var x = Z.keyToUTC(a), y = Z.keyToUTC(b);
    if (!isFinite(x) || !isFinite(y)) return NaN;
    return Math.round((y - x) / 86400000);
  };
  Z.addDays = function (key, n) {
    var t = Z.keyToUTC(key) + n * 86400000; var d = new Date(t);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  };
  Z.tideNumber = function (key) { return Math.max(1, Z.daysBetween(Z.EPOCH, key || Z.todayKey()) + 1); };
  Z.msToMidnight = function () {
    var n = new Date(); var m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 0, 0);
    return m - n;
  };
  var WEEK = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  Z.weekdayName = function (key) { return WEEK[new Date(Z.keyToUTC(key)).getUTCDay()]; };
  Z.weekdayShort = function (key) { return WEEK[new Date(Z.keyToUTC(key)).getUTCDay()].charAt(0); };

  // ---------- رویدادها ----------
  var bus = {};
  Z.on = function (name, fn) { (bus[name] = bus[name] || []).push(fn); };
  Z.off = function (name, fn) { if (bus[name]) bus[name] = bus[name].filter(function (f) { return f !== fn; }); };
  Z.emit = function (name, data) {
    (bus[name] || []).slice().forEach(function (fn) {
      try { fn(data); } catch (e) { if (typeof console !== 'undefined') console.error('event ' + name, e); }
    });
  };

  // ---------- افزونه‌های Capacitor (همه داخل try/catch) ----------
  Z.plugin = function (name) {
    try {
      var C = window.Capacitor;
      if (C && C.Plugins && C.Plugins[name]) return C.Plugins[name];
    } catch (e) { /* ignore */ }
    return null;
  };
  Z.isNative = function () {
    try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; }
  };

  // ---------- لرزش لمسی ----------
  Z.haptic = function (pattern) {
    try {
      if (Z.state && Z.state.settings && !Z.state.settings.haptics) return;
      if (navigator.vibrate) navigator.vibrate(pattern || 10);
    } catch (e) { /* ignore */ }
  };

  Z.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  Z.debounce = function (fn, ms) {
    var t = null;
    return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
  };
  Z.raf = function (fn) { return (window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); })(fn); };
})(window.Z = window.Z || {});
