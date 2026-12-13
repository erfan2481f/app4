/* ژرفا — ذخیره‌سازی امن، اعتبارسنجی و مهاجرت نسخه‌های قدیمی */
(function (Z) {
  'use strict';
  var KEY = 'zharfa.save.v1';
  Z.now = Z.now || function () { return Date.now(); };

  function defaults() {
    return {
      v: 1,
      created: 0,
      onboarded: false,
      profile: { name: 'غواص آرام', avatar: 'clownfish' },
      xp: 0,
      level: 1,
      pearls: 0,
      settings: {
        master: 0.9, music: 0.55, sfx: 0.8, amb: 0.8,
        haptics: true, breathSound: true, reduceMotion: false, bgAudio: false,
        technique: 'calm', duration: 3, station: 0
      },
      stats: {
        breaths: 0, perfect: 0, good: 0, ok: 0, miss: 0, breathSec: 0,
        dives: 0, maxDepth: 0, bestCombo: 0, perfectRun: 0, dailyDone: 0,
        mixerSec: 0, harpNotes: 0, harpSec: 0, feeds: 0, sightings: 0,
        pearlsEarned: 0, mixesSaved: 0, sleepTimers: 0, nightDives: 0, dawnDives: 0,
        chestsOpened: 0, decorPlaced: 0, techniques: {}
      },
      history: {},
      creatures: {},
      achievements: {},
      streak: { cur: 0, best: 0, last: '', shields: 0 },
      daily: { key: '', missions: [], chest: false, tides: {} },
      mixer: { levels: {}, custom: [], timer: 0 },
      aquarium: { backdrop: 'lagoon', owned: ['lagoon'], decor: [null, null, null, null, null, null], ownedDecor: [], lastFeed: '', residents: [] },
      harp: { scale: 'calm', auto: false },
      seen: {}
    };
  }
  Z.defaultState = defaults;

  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function merge(def, val) {
    if (isObj(def)) {
      var keys = Object.keys(def);
      if (keys.length === 0) { // دیکشنری پویا
        var d = {};
        if (isObj(val)) Object.keys(val).forEach(function (k) { if (k.length < 64) d[k] = val[k]; });
        return d;
      }
      var out = {};
      keys.forEach(function (k) { out[k] = merge(def[k], isObj(val) ? val[k] : undefined); });
      return out;
    }
    if (Array.isArray(def)) return Array.isArray(val) ? val.slice(0, 500) : def.slice();
    if (typeof def === 'number') return (typeof val === 'number' && isFinite(val)) ? val : def;
    if (typeof def === 'string') return typeof val === 'string' ? val.slice(0, 300) : def;
    if (typeof def === 'boolean') return typeof val === 'boolean' ? val : def;
    return val === undefined ? def : val;
  }
  function num(v, d, min, max) {
    v = (typeof v === 'number' && isFinite(v)) ? v : d;
    if (min !== undefined && v < min) v = min;
    if (max !== undefined && v > max) v = max;
    return v;
  }

  function fix(s) {
    s.level = Math.floor(num(s.level, 1, 1, 60));
    s.xp = num(s.xp, 0, 0, 1e9);
    s.pearls = Math.floor(num(s.pearls, 0, 0, 1e8));
    var st = s.settings;
    ['master', 'music', 'sfx', 'amb'].forEach(function (k) { st[k] = num(st[k], 0.8, 0, 1); });
    st.duration = num(st.duration, 3, 0, 60);
    st.station = Math.floor(num(st.station, 0, 0, 4));
    if (!s.profile.name.trim()) s.profile.name = 'غواص آرام';
    s.profile.name = s.profile.name.slice(0, 24);
    Object.keys(s.stats).forEach(function (k) {
      if (k === 'techniques') return;
      s.stats[k] = num(s.stats[k], 0, 0, 1e12);
    });
    var tq = {};
    Object.keys(s.stats.techniques).forEach(function (k) { tq[k] = num(s.stats.techniques[k], 0, 0, 1e9); });
    s.stats.techniques = tq;
    // تاریخچه‌ی روزانه
    var hist = {};
    Object.keys(s.history).forEach(function (k) {
      var e = s.history[k];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !isObj(e)) return;
      hist[k] = { sec: num(e.sec, 0, 0, 86400), xp: num(e.xp, 0, 0, 1e7), dives: num(e.dives, 0, 0, 1e4), mixer: num(e.mixer, 0, 0, 86400), active: !!e.active, mx: num(e.mx, 0, 0, 1000), hx: num(e.hx, 0, 0, 1000) };
    });
    var hk = Object.keys(hist).sort();
    while (hk.length > 120) delete hist[hk.shift()];
    s.history = hist;
    // موجودات
    var cr = {};
    Object.keys(s.creatures).forEach(function (k) {
      var e = s.creatures[k];
      if (isObj(e)) cr[k] = { n: Math.floor(num(e.n, 1, 1, 1e7)), first: typeof e.first === 'string' ? e.first.slice(0, 10) : '' };
    });
    s.creatures = cr;
    var ach = {};
    Object.keys(s.achievements).forEach(function (k) { if (typeof s.achievements[k] === 'string') ach[k] = s.achievements[k].slice(0, 10); });
    s.achievements = ach;
    s.streak.cur = Math.floor(num(s.streak.cur, 0, 0, 1e5));
    s.streak.best = Math.floor(num(s.streak.best, 0, 0, 1e5));
    s.streak.shields = Math.floor(num(s.streak.shields, 0, 0, 2));
    // ماموریت‌ها
    s.daily.missions = s.daily.missions.filter(function (m) {
      return isObj(m) && typeof m.id === 'string' && typeof m.type === 'string' && typeof m.target === 'number';
    }).slice(0, 3).map(function (m) {
      return { id: m.id, type: m.type, target: Math.max(1, m.target), progress: num(m.progress, 0, 0, 1e9), claimed: !!m.claimed, xp: num(m.xp, 40, 0, 1000), pearls: num(m.pearls, 10, 0, 1000) };
    });
    var tides = {};
    Object.keys(s.daily.tides).forEach(function (k) {
      var t = s.daily.tides[k];
      if (!isObj(t)) return;
      tides[k] = {
        depth: num(t.depth, 0, 0, 20000), sync: num(t.sync, 0, 0, 1),
        grid: typeof t.grid === 'string' ? t.grid.slice(0, 200) : '',
        featured: !!t.featured, breaths: num(t.breaths, 0, 0, 1000)
      };
    });
    var tk = Object.keys(tides).sort();
    while (tk.length > 60) delete tides[tk.shift()];
    s.daily.tides = tides;
    // میکسر
    var lv = {};
    Object.keys(s.mixer.levels).forEach(function (k) { lv[k] = num(s.mixer.levels[k], 0, 0, 1); });
    s.mixer.levels = lv;
    s.mixer.custom = s.mixer.custom.filter(function (m) { return isObj(m) && typeof m.name === 'string' && isObj(m.levels); }).slice(0, 20).map(function (m) {
      var l = {};
      Object.keys(m.levels).forEach(function (k) { l[k] = num(m.levels[k], 0, 0, 1); });
      return { id: typeof m.id === 'string' ? m.id : Z.uid(), name: m.name.slice(0, 24), levels: l };
    });
    s.mixer.timer = num(s.mixer.timer, 0, 0, 600);
    // آکواریوم
    var aq = s.aquarium;
    aq.owned = aq.owned.filter(function (x) { return typeof x === 'string'; });
    if (aq.owned.indexOf('lagoon') < 0) aq.owned.unshift('lagoon');
    if (aq.owned.indexOf(aq.backdrop) < 0) aq.backdrop = 'lagoon';
    aq.ownedDecor = aq.ownedDecor.filter(function (x) { return typeof x === 'string'; });
    var dec = [];
    for (var i = 0; i < 6; i++) {
      var dv = aq.decor[i];
      dec.push(typeof dv === 'string' && aq.ownedDecor.indexOf(dv) >= 0 ? dv : null);
    }
    aq.decor = dec;
    aq.residents = aq.residents.filter(function (x) { return typeof x === 'string'; }).slice(0, 14);
    return s;
  }

  function load() {
    var raw = null;
    try { raw = window.localStorage ? window.localStorage.getItem(KEY) : null; } catch (e) { raw = null; }
    var data = null;
    if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
    var s;
    try { s = fix(merge(defaults(), isObj(data) ? data : {})); } catch (e) { s = defaults(); }
    if (!s.created) s.created = Z.now();
    return s;
  }

  var dirty = false;
  Z.store = {
    KEY: KEY,
    load: function () { Z.state = load(); return Z.state; },
    save: function () {
      dirty = false;
      try {
        if (window.localStorage) window.localStorage.setItem(KEY, JSON.stringify(Z.state));
        return true;
      } catch (e) { return false; }
    },
    dirty: function () { dirty = true; },
    isDirty: function () { return dirty; },
    reset: function () {
      try { if (window.localStorage) window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      Z.state = fix(defaults());
      Z.state.created = Z.now();
      Z.store.save();
      Z.emit('reset');
    },
    _merge: merge,
    _fix: fix
  };
  Z.state = Z.state || null;

  // ذخیره‌ی خودکار
  if (typeof setInterval !== 'undefined' && typeof document !== 'undefined') {
    setInterval(function () { if (dirty && Z.state) Z.store.save(); }, 8000);
  }
})(window.Z = window.Z || {});
