/* ژرفا — پیشرفت: XP و سطح، مروارید، ماموریت‌های روزانه، استریک، نشان‌ها و آنلاک‌ها */
(function (Z) {
  'use strict';
  var MAX_LEVEL = 60;

  Z.TECHNIQUES = [
    { id: 'calm', name: 'موج آرام', desc: 'دم ۴ · بازدم ۴ — شروعی نرم برای هماهنگ شدن', ph: [['in', 4], ['out', 4]], lvl: 1 },
    { id: 'ocean', name: 'نفس اقیانوسی', desc: 'دم ۵٫۵ · بازدم ۵٫۵ — تنفس هم‌دوس، حدود پنج نفس و نیم در دقیقه', ph: [['in', 5.5], ['out', 5.5]], lvl: 2 },
    { id: 'ebb', name: 'جزر بلند', desc: 'دم ۴ · بازدم ۶ — بازدمِ بلندتر، آرامشِ عمیق‌تر', ph: [['in', 4], ['out', 6]], lvl: 3 },
    { id: 'box', name: 'تنفس جعبه‌ای', desc: 'دم ۴ · نگه ۴ · بازدم ۴ · مکث ۴ — تمرکز در لحظه‌های پرفشار', ph: [['in', 4], ['hold', 4], ['out', 4], ['hold2', 4]], lvl: 5 },
    { id: 'night', name: '۴-۷-۸ شبانه', desc: 'دم ۴ · نگه ۷ · بازدم ۸ — آرام‌سازی پیش از خواب', ph: [['in', 4], ['hold', 7], ['out', 8]], lvl: 7 },
    { id: 'whale', name: 'نفس نهنگ', desc: 'دم ۶ · نگه ۲ · بازدم ۸ · مکث ۲ — برای غواص‌های باتجربه', ph: [['in', 6], ['hold', 2], ['out', 8], ['hold2', 2]], lvl: 10 }
  ];
  Z.TECH = {}; Z.TECHNIQUES.forEach(function (t) { Z.TECH[t.id] = t; });
  Z.DURATIONS = [{ min: 1, lvl: 1 }, { min: 3, lvl: 1 }, { min: 5, lvl: 2 }, { min: 10, lvl: 4 }, { min: 15, lvl: 8 }, { min: 0, lvl: 6 }];
  Z.SCALES = [
    { id: 'calm', name: 'آرام', sub: 'پنتاتونیک', lvl: 1, cents: [0, 200, 400, 700, 900] },
    { id: 'mahur', name: 'ماهور', sub: 'روشن و شاد', lvl: 3, cents: [0, 200, 400, 500, 700, 900, 1100] },
    { id: 'shur', name: 'شور', sub: 'با ربع‌پرده', lvl: 5, cents: [0, 150, 300, 500, 700, 800, 1000] },
    { id: 'dream', name: 'رؤیا', sub: 'تمام‌پرده', lvl: 8, cents: [0, 200, 400, 600, 800, 1000] }
  ];
  var RANKS = [[1, 'بچه‌ماهی'], [3, 'شناگر ساحل'], [5, 'غواص تازه‌کار'], [8, 'کاشف مرجان'], [12, 'همراه دلفین‌ها'], [16, 'نگهبان جزر و مد'],
    [20, 'رازدار گرگ‌ومیش'], [25, 'فانوس‌دار نیمه‌شب'], [30, 'همنوای نهنگ‌ها'], [38, 'ارباب ژرفا'], [45, 'افسانه‌ی اقیانوس']];

  var P = Z.progress = {};
  P.MAX_LEVEL = MAX_LEVEL;
  P.need = function (lvl) { return Math.round(80 * Math.pow(lvl, 1.45)); };
  P.rank = function (lvl) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (lvl >= x[0]) r = x[1]; }); return r; };
  P.today = function () {
    var k = Z.todayKey(), h = Z.state.history;
    if (!h[k]) h[k] = { sec: 0, xp: 0, dives: 0, mixer: 0, active: false, mx: 0, hx: 0 };
    return h[k];
  };

  // ---------- XP و مروارید ----------
  P.addXP = function (n, silent) {
    n = Math.max(0, Math.round(n)); if (!n) return 0;
    var s = Z.state; s.xp += n; P.today().xp += n;
    var ups = [];
    while (s.level < MAX_LEVEL && s.xp >= P.need(s.level)) {
      s.xp -= P.need(s.level); s.level++;
      ups.push(s.level);
    }
    if (s.level >= MAX_LEVEL) s.xp = Math.min(s.xp, P.need(MAX_LEVEL));
    Z.store.dirty();
    if (!silent) Z.emit('xp', n);
    ups.forEach(function (lv) {
      var reward = lv * 5; P.addPearls(reward, true);
      Z.emit('levelup', { level: lv, pearls: reward, unlocks: P.unlocksAt(lv) });
    });
    return n;
  };
  P.addPearls = function (n, silent) {
    n = Math.round(n); if (!n) return;
    Z.state.pearls = Math.max(0, Z.state.pearls + n);
    if (n > 0) Z.state.stats.pearlsEarned += n;
    Z.store.dirty();
    if (!silent) Z.emit('pearls', n);
  };
  P.spend = function (n) {
    if (Z.state.pearls < n) return false;
    Z.state.pearls -= n; Z.store.dirty(); Z.emit('pearls', -n); return true;
  };

  // ---------- آنلاک‌ها ----------
  P.isUnlocked = function (kind, id) {
    if (Z.PRO) return true;
    var lv = Z.state.level;
    if (kind === 'technique') return !!Z.TECH[id] && lv >= Z.TECH[id].lvl;
    if (kind === 'duration') { var d = Z.DURATIONS.filter(function (x) { return x.min === id; })[0]; return !!d && lv >= d.lvl; }
    if (kind === 'scale') { var sc = Z.SCALES.filter(function (x) { return x.id === id; })[0]; return !!sc && lv >= sc.lvl; }
    if (kind === 'layer') return Z.soundscape ? Z.soundscape.isUnlocked(id) : false;
    if (kind === 'station') return id === 0 || Z.state.stats.maxDepth >= Z.ZONES[id].from;
    return false;
  };
  P.reqLevel = function (kind, id) {
    if (kind === 'technique') return Z.TECH[id] ? Z.TECH[id].lvl : 1;
    if (kind === 'duration') { var d = Z.DURATIONS.filter(function (x) { return x.min === id; })[0]; return d ? d.lvl : 1; }
    if (kind === 'scale') { var sc = Z.SCALES.filter(function (x) { return x.id === id; })[0]; return sc ? sc.lvl : 1; }
    if (kind === 'layer') { var l = Z.soundscape && Z.soundscape.byId[id]; return l ? l.lvl : 1; }
    return 1;
  };
  P.unlocksAt = function (lv) {
    var out = [];
    Z.TECHNIQUES.forEach(function (t) { if (t.lvl === lv) out.push({ kind: 'تکنیک تنفس', name: t.name, icon: 'lungs' }); });
    Z.DURATIONS.forEach(function (d) { if (d.lvl === lv) out.push({ kind: 'مدت غواصی', name: d.min ? Z.fa(d.min) + ' دقیقه' : 'غواصی آزاد', icon: 'timer' }); });
    if (Z.soundscape) Z.soundscape.layers.forEach(function (l) { if (l.lvl === lv) out.push({ kind: 'صدای میکسر', name: l.name, icon: l.icon }); });
    Z.SCALES.forEach(function (s) { if (s.lvl === lv) out.push({ kind: 'گام چنگ موج', name: s.name, icon: 'note' }); });
    return out;
  };

  // ---------- استریک ----------
  P.ensureDay = function () {
    var s = Z.state, today = Z.todayKey();
    P.today();
    // بررسی استریک و سپر
    if (s.streak.last && s.streak.cur > 0) {
      var gap = Z.daysBetween(s.streak.last, today);
      if (gap >= 2) {
        if (gap === 2 && s.streak.shields > 0) {
          s.streak.shields--; s.streak.last = Z.addDays(today, -1);
          Z.emit('shieldUsed');
        } else if (gap > 1) { s.streak.cur = 0; }
      }
      if (gap < 0) s.streak.last = today; // ساعت گوشی به عقب برگشته
    }
    if (s.daily.key !== today) {
      s.daily.key = today; s.daily.chest = false;
      s.daily.missions = P.makeMissions(today);
      Z.store.dirty();
      Z.emit('newday');
    }
  };
  P.markActive = function () {
    var s = Z.state, today = Z.todayKey();
    var h = P.today(); if (!h.active) h.active = true;
    if (s.streak.last === today) return;
    var gap = s.streak.last ? Z.daysBetween(s.streak.last, today) : 99;
    s.streak.cur = gap === 1 ? s.streak.cur + 1 : 1;
    s.streak.last = today;
    if (s.streak.cur > s.streak.best) s.streak.best = s.streak.cur;
    if (s.streak.cur > 0 && s.streak.cur % 7 === 0 && s.streak.shields < 2) { s.streak.shields++; Z.emit('shieldEarned'); }
    Z.store.dirty();
    Z.emit('streak', s.streak.cur);
  };

  // ---------- ماموریت‌های روزانه (نوع‌ها برای همه یکسان) ----------
  var MT = {
    goodBreaths: { text: '{n} نفس هماهنگ بکش', icon: 'lungs', opts: [12, 20, 30] },
    perfectRun: { text: '{n} نفس عالیِ پشت‌سرهم', icon: 'sparkle', opts: [3, 5, 7] },
    breathMin: { text: '{n} دقیقه نفس‌آگاهانه', icon: 'clock', opts: [3, 5, 8], unit: 60 },
    depth: { text: 'در یک غواصی به {n} متر برس', icon: 'compass', opts: [1, 2, 3] },
    mixerMin: { text: '{n} دقیقه به میکسر صدا گوش بده', icon: 'sliders', opts: [5, 10, 15], unit: 60 },
    sightings: { text: '{n} موجود دریایی ببین', icon: 'fish', opts: [2, 3, 5] },
    daily: { text: 'جزر و مدِ امروز را کامل کن', icon: 'wave', opts: [1] },
    harpNotes: { text: 'در چنگ موج {n} نت بنواز', icon: 'note', opts: [30, 50, 80] },
    feed: { text: 'به ساکنان آکواریوم غذا بده', icon: 'feed', opts: [1] },
    dives: { text: '{n} غواصی کامل کن', icon: 'mask', opts: [2, 3, 4] }
  };
  P.MT = MT;
  function niceDepth(x) {
    if (x < 100) return Math.max(40, Math.round(x / 10) * 10);
    if (x < 1000) return Math.round(x / 50) * 50;
    return Math.round(x / 250) * 250;
  }
  P.makeMissions = function (key) {
    var r = Z.rng('missions-' + key), types = r.shuffle(Object.keys(MT)).slice(0, 3);
    return types.map(function (type, i) {
      var m = MT[type], k = r.int(0, m.opts.length - 1), target = m.opts[k];
      if (type === 'depth') {
        var md = Math.max(60, Z.state.stats.maxDepth);
        target = niceDepth(Z.clamp(md * [0.45, 0.65, 0.85][k], 40, 10000));
      }
      if (m.unit) target *= m.unit;
      return { id: type + '-' + key, type: type, target: target, progress: 0, claimed: false, xp: 40 + k * 20 + i * 5, pearls: 10 + k * 6 };
    });
  };
  P.missionText = function (m) {
    var d = MT[m.type]; if (!d) return '';
    var n = d.unit ? m.target / d.unit : m.target;
    return d.text.replace('{n}', Z.fa(n));
  };
  P.missionIcon = function (m) { return (MT[m.type] || {}).icon || 'star'; };
  P.mission = function (type, amount, isMax) {
    var changed = false;
    Z.state.daily.missions.forEach(function (m) {
      if (m.type !== type || m.claimed) return;
      var before = m.progress;
      m.progress = isMax ? Math.max(m.progress, amount) : m.progress + amount;
      if (m.progress !== before) changed = true;
      if (before < m.target && m.progress >= m.target) Z.emit('missionDone', m);
    });
    if (changed) { Z.store.dirty(); Z.emit('missions'); }
  };
  P.claim = function (id) {
    var m = Z.state.daily.missions.filter(function (x) { return x.id === id; })[0];
    if (!m || m.claimed || m.progress < m.target) return null;
    m.claimed = true; P.addXP(m.xp); P.addPearls(m.pearls);
    Z.store.dirty(); Z.emit('missions');
    return m;
  };
  P.allClaimed = function () { var ms = Z.state.daily.missions; return ms.length > 0 && ms.every(function (m) { return m.claimed; }); };
  P.openChest = function () {
    if (!P.allClaimed() || Z.state.daily.chest) return null;
    Z.state.daily.chest = true;
    var r = Z.rng('chest-' + Z.state.daily.key), pearls = 40 + r.int(0, 4) * 5, xp = 60 + r.int(0, 6) * 10;
    P.addPearls(pearls); P.addXP(xp); Z.state.stats.chestsOpened++;
    Z.store.dirty(); Z.emit('missions');
    return { pearls: pearls, xp: xp };
  };

  // ---------- ثبت رویدادها ----------
  P.recordBreath = function (q, dur, techId) {
    var st = Z.state.stats; st.breaths++; st[q]++;
    st.breathSec += dur; P.today().sec += dur;
    if (techId) st.techniques[techId] = (st.techniques[techId] || 0) + 1;
    if (q === 'perfect' || q === 'good') P.mission('goodBreaths', 1);
    P.mission('breathMin', dur);
    var xp = { perfect: 6, good: 4, ok: 2, miss: 0 }[q] || 0;
    Z.store.dirty();
    return xp;
  };
  P.recordPerfectRun = function (run) {
    var st = Z.state.stats;
    if (run > st.perfectRun) st.perfectRun = run;
    P.mission('perfectRun', run, true);
  };
  P.recordDive = function (sum) {
    var st = Z.state.stats; st.dives++;
    P.today().dives++;
    if (sum.depth > st.maxDepth) st.maxDepth = sum.depth;
    if (sum.bestCombo > st.bestCombo) st.bestCombo = sum.bestCombo;
    var hr = new Date(Z.now()).getHours();
    if (hr >= 22 || hr < 4) st.nightDives++;
    if (hr >= 5 && hr < 8) st.dawnDives++;
    P.mission('depth', sum.depth, true);
    P.mission('dives', 1);
    P.markActive();
    Z.store.dirty();
  };
  P.recordSighting = function (id) {
    var cr = Z.state.creatures, isNew = !cr[id];
    if (isNew) cr[id] = { n: 1, first: Z.todayKey() }; else cr[id].n++;
    Z.state.stats.sightings++;
    P.mission('sightings', 1);
    if (isNew && Z.state.aquarium.residents.indexOf(id) < 0 && Z.state.aquarium.residents.length < 14) Z.state.aquarium.residents.push(id);
    Z.store.dirty();
    return isNew;
  };
  P.addMixerSeconds = function (sec) {
    var st = Z.state.stats, h = P.today(); st.mixerSec += sec; h.mixer += sec;
    P.mission('mixerMin', sec);
    if (Math.floor(h.mixer) % 60 === 0 && h.mx < 60) { h.mx += 2; P.addXP(2, true); }
    if (h.mixer >= 300 && !h.active) P.markActive();
    Z.store.dirty();
  };
  P.addHarpNotes = function (n) {
    var st = Z.state.stats, h = P.today(); st.harpNotes += n;
    P.mission('harpNotes', n);
    if (st.harpNotes % 10 === 0 && h.hx < 40) { h.hx += 1; P.addXP(1, true); }
    Z.store.dirty();
  };
  function knownCount(s) { return Object.keys(s.creatures).filter(function (k) { return !!Z.CREATURE[k]; }).length; }
  P.discovered = function () { return knownCount(Z.state); };
  P.week = function (n) {
    var out = [], today = Z.todayKey();
    for (var i = (n || 7) - 1; i >= 0; i--) {
      var k = Z.addDays(today, -i), e = Z.state.history[k];
      out.push({ key: k, sec: e ? e.sec : 0, mixer: e ? e.mixer : 0, active: !!(e && e.active), xp: e ? e.xp : 0 });
    }
    return out;
  };

  // ---------- نشان‌ها ----------
  function zoneDone(s) {
    return Z.ZONES.some(function (z) { return Z.creaturesInZone(z.id).every(function (c) { return !!s.creatures[c.id]; }); });
  }
  function A(id, name, desc, icon, test, xp, pearls) { return { id: id, name: name, desc: desc, icon: icon, test: test, xp: xp, pearls: pearls }; }
  Z.ACHIEVEMENTS = [
    A('first_breath', 'اولین نفس', 'نخستین نفسِ هماهنگ را بکش', 'lungs', function (s) { return s.stats.perfect + s.stats.good >= 1; }, 20, 5),
    A('first_dive', 'شیرجه‌ی نخست', 'اولین غواصی را کامل کن', 'mask', function (s) { return s.stats.dives >= 1; }, 40, 10),
    A('twilight', 'گرگ‌ومیش', 'به عمق ۲۰۰ متر برس', 'compass', function (s) { return s.stats.maxDepth >= 200; }, 60, 15),
    A('midnight', 'نیمه‌شب', 'به عمق ۱٬۰۰۰ متر برس', 'moon', function (s) { return s.stats.maxDepth >= 1000; }, 100, 25),
    A('abyss', 'دشت ژرف', 'به عمق ۴٬۰۰۰ متر برس', 'anchor', function (s) { return s.stats.maxDepth >= 4000; }, 150, 40),
    A('hadal', 'گودال', 'به عمق ۶٬۰۰۰ متر برس', 'star', function (s) { return s.stats.maxDepth >= 6000; }, 200, 60),
    A('challenger', 'چلنجر', 'به ۱۰٬۹۳۵ متر، عمیق‌ترین نقطه‌ی زمین برس', 'crown', function (s) { return s.stats.maxDepth >= Z.CHALLENGER; }, 400, 150),
    A('perfect10', 'هماهنگی کامل', '۱۰ نفسِ عالیِ پشت‌سرهم', 'sparkle', function (s) { return s.stats.perfectRun >= 10; }, 120, 30),
    A('breaths500', 'همنفسِ نهنگ‌ها', '۵۰۰ نفسِ هماهنگ', 'wave', function (s) { return s.stats.perfect + s.stats.good >= 500; }, 150, 40),
    A('collector10', 'کلکسیونر', '۱۰ موجودِ متفاوت کشف کن', 'fish', function (s) { return knownCount(s) >= 10; }, 120, 30),
    A('zone_complete', 'زیست‌شناس دریا', 'همه‌ی موجوداتِ یک منطقه را کشف کن', 'book', zoneDone, 150, 40),
    A('legend', 'افسانه را دیدم', 'یک موجود افسانه‌ای کشف کن', 'crown', function (s) { return Z.CREATURES.some(function (c) { return c.rar === 'l' && s.creatures[c.id]; }); }, 150, 50),
    A('all', 'دانشنامه‌ی کامل', 'همه‌ی موجودات را کشف کن', 'trophy', function (s) { return knownCount(s) >= Z.CREATURES.length; }, 500, 200),
    A('streak7', 'هفت موج', '۷ روزِ پیاپی همراه باش', 'calendar', function (s) { return s.streak.best >= 7; }, 150, 40),
    A('streak30', 'ماهِ دریا', '۳۰ روزِ پیاپی همراه باش', 'moon', function (s) { return s.streak.best >= 30; }, 400, 120),
    A('composer', 'آهنگسازِ ساحل', 'اولین ترکیب صدای خودت را ذخیره کن', 'sliders', function (s) { return s.stats.mixesSaved >= 1; }, 50, 15),
    A('sleep', 'خواب عمیق', 'تایمر خواب را تا انتها همراهی کن', 'moon', function (s) { return s.stats.sleepTimers >= 1; }, 60, 15),
    A('harpist', 'نوازنده‌ی موج', '۳۰۰ نت در چنگ موج بنواز', 'note', function (s) { return s.stats.harpNotes >= 300; }, 80, 20),
    A('tides7', 'جزر و مدِ هفته', '۷ جزر و مدِ روزانه را کامل کن', 'wave', function (s) { return s.stats.dailyDone >= 7; }, 150, 40),
    A('hour', 'ساعت آبی', '۶۰ دقیقه نفس‌آگاهانه', 'clock', function (s) { return s.stats.breathSec >= 3600; }, 150, 40),
    A('pearls500', 'صیاد مروارید', '۵۰۰ مروارید جمع کن', 'pearl', function (s) { return s.stats.pearlsEarned >= 500; }, 100, 0),
    A('decorator', 'معمار مرجان', '۵ تزئین در آکواریوم بچین', 'bag', function (s) { return s.aquarium.decor.filter(Boolean).length >= 5; }, 80, 20),
    A('night', 'غواص شب', 'بین ساعت ۲۲ تا ۴ غواصی کن', 'moon', function (s) { return s.stats.nightDives >= 1; }, 40, 10),
    A('dawn', 'سحرخیز', 'بین ساعت ۵ تا ۸ صبح غواصی کن', 'sun', function (s) { return s.stats.dawnDives >= 1; }, 40, 10),
    A('techniques', 'استادِ نفس', 'با همه‌ی تکنیک‌های تنفس نفس بکش', 'lungs', function (s) { return Z.TECHNIQUES.every(function (t) { return s.stats.techniques[t.id] > 0; }); }, 200, 50),
    A('feeder', 'مهربانِ آکواریوم', '۱۰ بار به آکواریوم غذا بده', 'heart', function (s) { return s.stats.feeds >= 10; }, 60, 15)
  ];
  P.checkAchievements = function () {
    var s = Z.state, got = [];
    Z.ACHIEVEMENTS.forEach(function (a) {
      if (s.achievements[a.id]) return;
      var ok = false; try { ok = a.test(s); } catch (e) { ok = false; }
      if (ok) { s.achievements[a.id] = Z.todayKey(); got.push(a); }
    });
    got.forEach(function (a) { P.addXP(a.xp, true); if (a.pearls) P.addPearls(a.pearls, true); Z.emit('achievement', a); });
    if (got.length) Z.store.dirty();
    return got;
  };
})(window.Z = window.Z || {});
