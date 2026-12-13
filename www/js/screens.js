/* ژرفا — صفحه‌های اصلی: شروع، خانه، پروفایل، نشان‌ها، تنظیمات */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress, U = Z.ui;
  Z.screens = Z.screens || {};

  function greet() {
    var h = new Date(Z.now()).getHours();
    return h < 5 ? 'شب بخیر' : h < 12 ? 'صبح بخیر' : h < 17 ? 'ظهر بخیر' : h < 20 ? 'عصر بخیر' : 'شب بخیر';
  }
  function pool() {
    var ids = Object.keys(Z.state.creatures).filter(function (k) { return !!Z.CREATURE[k]; });
    return ids.length ? ids : ['clownfish', 'bluetang', 'moonjelly'];
  }
  function avatarHTML(extra) {
    var s = Z.state, C = 289.03;
    var pct = s.level >= P.MAX_LEVEL ? 1 : Z.clamp(s.xp / P.need(s.level), 0, 1);
    var id = Z.CREATURE[s.profile.avatar] ? s.profile.avatar : 'clownfish';
    return '<div class="avatar ' + (extra || '') + '"><svg class="ring" viewBox="0 0 100 100">' +
      '<circle cx="50" cy="50" r="46" fill="none" stroke="rgba(160,230,255,.16)" stroke-width="4"/>' +
      '<circle cx="50" cy="50" r="46" fill="none" stroke="#3ee6d8" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (pct * C).toFixed(1) + ' ' + C + '"/></svg>' +
      '<img alt="" src="' + Z.creatureThumb(id, 96) + '"><span class="lvl">' + Z.fa(s.level) + '</span></div>';
  }
  function swimBg(o, dt, alphaMax) {
    if (Math.random() < dt * 0.22) {
      var c = Z.CREATURE[Z.pickRandom(pool())];
      if (c) o.swim(c, { alpha: alphaMax, size: Z.rand(34, 58), y: Z.rand(o.h * 0.12, o.h * 0.6) });
    }
    if (Math.random() < dt * 1.1) o.burst(Z.rand(0, o.w), o.h + 6, 1, false);
  }

  // ==================== شروع ====================
  var startOcean = null, startBusy = false;
  function onStart() {
    if (startBusy) return; startBusy = true;
    try { A.init(); A.resume(); } catch (e) { console.error(e); }
    try {
      A.applyVolumes(); A.setMood('home');
      A.sfx.whoosh(); A.sfx.bubbles(7); A.sfx.chime(5, 0.5);
    } catch (e) { console.error(e); }
    Z.haptic(14);
    var sc = Z.$('#s-start'); sc.classList.add('leaving');
    if (startOcean) startOcean.burst(startOcean.w / 2, startOcean.h * 0.72, 34, true);
    setTimeout(function () {
      sc.classList.remove('leaving'); startBusy = false;
      U.go(Z.state.onboarded ? 'home' : 'tut');
    }, 880);
  }
  Z.screens.start = {
    full: true,
    enter: function () {
      var cv = Z.$('#start-cv');
      if (!startOcean) {
        startOcean = new Z.Ocean(cv, { depth: 18, dprCap: 1.5 });
        cv.addEventListener('pointerdown', function (e) {
          var r = cv.getBoundingClientRect();
          startOcean.ripple(e.clientX - r.left, e.clientY - r.top, 1);
          startOcean.burst(e.clientX - r.left, e.clientY - r.top, 5, false);
          if (A.ready) A.sfx.bubble();
        });
      }
      startOcean.resize(); startOcean.depth = startOcean.view = 18;
      var btn = Z.$('#start-btn');
      if (!btn._bound) { btn._bound = true; btn.addEventListener('click', onStart); }
    },
    frame: function (dt) {
      var o = startOcean; if (!o) return;
      o.depth = o.view = 18;
      swimBg(o, dt, 0.5);
      o.update(dt); o.render();
    },
    resize: function () { if (startOcean) startOcean.resize(); }
  };

  // ==================== خانه ====================
  var homeOcean = null;
  function tile(key, icon, title, sub) {
    return '<button class="tile glass" data-tile="' + key + '" type="button"><div class="ic-wrap">' + Z.icon(icon) + '</div><b>' + title + '</b><span>' + sub + '</span></button>';
  }
  function missionRow(m) {
    var d = P.MT[m.type] || {}, unit = d.unit || 1, done = m.progress >= m.target;
    var cur = Math.min(m.target, m.progress), pct = Math.round(Z.clamp(m.progress / m.target, 0, 1) * 100);
    var right = m.claimed ? '<span class="mr">' + Z.icon('check') + '</span>'
      : done ? '<button class="btn btn-sm btn-sun" data-claim="' + m.id + '" type="button">دریافت</button>'
      : '<div class="mr"><b>+' + Z.fa(m.xp) + '</b>XP</div>';
    return '<div class="mission' + (done ? ' done' : '') + (m.claimed ? ' claimed' : '') + '"><div class="mi">' + Z.icon(P.missionIcon(m)) + '</div>' +
      '<div class="mb"><b>' + P.missionText(m) + '</b><div class="bar' + (done ? ' sun' : '') + '"><i style="width:' + pct + '%"></i></div>' +
      '<small>' + Z.fa(Math.floor(cur / unit)) + ' از ' + Z.fa(m.target / unit) + '</small></div>' + right + '</div>';
  }
  function homeRender() {
    var box = Z.$('#home-scroll'); if (!box) return;
    var top = box.scrollTop, s = Z.state, st = s.settings, T = Z.TECH[st.technique] || Z.TECH.calm;
    var dl = Z.daily.today(), res = Z.daily.result(), known = !!s.creatures[dl.featured];
    var pct = s.level >= P.MAX_LEVEL ? 100 : Math.round(Z.clamp(s.xp / P.need(s.level), 0, 1) * 100);
    var week = P.week(7), wmax = 600, wtot = 0;
    week.forEach(function (d) { wtot += d.sec; if (d.sec > wmax) wmax = d.sec; });
    var dur = st.duration ? Z.fa(st.duration) + ' دقیقه' : 'آزاد';
    var seen = !!s.seen['bottle-' + dl.key];
    var sp = Z.soundscape.dailyPreset(dl.key);
    var achN = Z.ACHIEVEMENTS.filter(function (a) { return !!s.achievements[a.id]; }).length;
    var all = P.allClaimed(), opened = s.daily.chest;
    box.innerHTML =
      '<div class="home-top">' + avatarHTML() +
        '<div class="who"><small class="muted">' + greet() + '</small><b>' + Z.esc(s.profile.name) + '</b><span>سطح ' + Z.fa(s.level) + ' · ' + P.rank(s.level) + '</span><div class="bar xpbar"><i style="width:' + pct + '%"></i></div></div>' +
        '<button class="icon-btn glass" type="button" id="h-settings" aria-label="تنظیمات">' + Z.icon('gear') + '</button></div>' +
      '<div class="home-stats">' +
        '<div class="chip glass streak">' + Z.icon('calendar') + '<span>' + Z.fa(s.streak.cur) + ' روز پیاپی</span></div>' +
        '<div class="chip glass pearls">' + Z.icon('pearl') + '<span>' + Z.fa(s.pearls) + '</span></div>' +
        (s.streak.shields > 0 ? '<div class="chip glass shield">' + Z.icon('shield') + '<span>' + Z.fa(s.streak.shields) + '</span></div>' : '') +
      '</div>' +
      '<div class="hero">' +
        (s.stats.maxDepth > 0 ? '<div class="depth-rec"><b>' + Z.fa(s.stats.maxDepth) + '</b><span>متر · رکورد</span></div>' : '') +
        '<small>' + (s.stats.dives === 0 ? 'ماجرا از اینجا شروع می‌شود' : 'غواصی آزاد') + '</small>' +
        '<h2>' + (s.stats.dives === 0 ? 'اولین شیرجه‌ات را بزن' : 'آماده‌ی شیرجه‌ای؟') + '</h2>' +
        '<p>نفس بکش، با حلقه هماهنگ شو و آرام‌آرام پایین برو.</p>' +
        '<div class="opts"><button class="chip" type="button" data-setup>' + Z.icon('lungs') + T.name + '</button>' +
          '<button class="chip" type="button" data-setup>' + Z.icon('timer') + dur + '</button>' +
          '<button class="chip" type="button" data-setup>' + Z.icon('compass') + Z.ZONES[st.station].short + '</button></div>' +
        '<button class="btn btn-primary btn-xl" type="button" id="h-dive">' + Z.icon('mask') + 'شیرجه بزن</button>' +
      '</div>' +
      '<button class="card glass tide-card" type="button" id="h-tide"><div class="tc-num"><small>جزر و مد</small><b>#' + Z.fa(dl.num) + '</b></div>' +
        '<div class="tc-body"><b>جزر و مدِ امروز</b>' +
        (res ? '<div class="done-tag">' + Z.icon('check') + ' انجام شد · ' + Z.fa(res.depth) + ' متر</div>' : '<span>' + dl.rule.name + ' · برای همه یکسان است</span>') + '</div>' +
        '<img alt="" src="' + Z.creatureThumb(dl.featured, 64, !known) + '"></button>' +
      '<div class="section-title">' + Z.icon('star') + 'ماموریت‌های امروز</div>' +
      '<div class="card glass">' + s.daily.missions.map(missionRow).join('') +
        '<div class="chest-row' + (all && !opened ? ' ready' : '') + '">' + Z.icon('gift') + '<span class="grow">' +
        (opened ? 'صندوق گنجِ امروز باز شد' : all ? 'صندوق گنج آماده است!' : 'هر سه ماموریت را بگیر تا صندوق گنج باز شود') + '</span>' +
        (all && !opened ? '<button class="btn btn-sm btn-sun" id="h-chest" type="button">باز کن</button>' : '') + '</div></div>' +
      '<div class="quick">' +
        tile('harp', 'note', 'چنگ موج', 'با آب بنواز') +
        tile('book', 'book', 'دانشنامه', Z.fa(P.discovered()) + ' از ' + Z.fa(Z.CREATURES.length) + ' موجود') +
        tile('ach', 'trophy', 'نشان‌ها', Z.fa(achN) + ' از ' + Z.fa(Z.ACHIEVEMENTS.length)) +
        tile('sound', 's_wave', sp.name, 'صدای امروزِ اقیانوس') +
      '</div>' +
      '<div class="section-title">' + Z.icon('bottle') + 'پیام بطری</div>' +
      '<button class="card glass bottle-mini" type="button" id="h-bottle"><div class="ic-wrap sun">' + Z.icon('bottle') + '</div><p>' +
        (seen ? '«' + dl.bottle[0] + '»' : 'پیام بطریِ امروز منتظر توست؛ بازش کن.') + '</p></button>' +
      '<div class="section-title">' + Z.icon('chart') + 'نفس‌های این هفته<span class="sec-note">' + Z.faDuration(wtot) + '</span></div>' +
      '<div class="card glass"><div class="week-chart">' + week.map(function (d, i) {
        return '<div class="wc' + (i === 6 ? ' today' : '') + '"><i style="height:' + Math.max(4, Math.round(d.sec / wmax * 66)) + 'px"></i><span>' + Z.weekdayShort(d.key) + '</span></div>';
      }).join('') + '</div></div>';
    box.scrollTop = top;
    bindHome(box);
  }
  function bindHome(box) {
    var st = Z.state.settings;
    Z.$('#h-settings', box).onclick = function () { A.sfx.soft(); U.go('settings'); };
    Z.$('#h-dive', box).onclick = function () {
      A.sfx.tap();
      if (!P.isUnlocked('technique', st.technique)) st.technique = 'calm';
      if (!P.isUnlocked('duration', st.duration)) st.duration = 3;
      U.go('dive', { mode: 'normal', tech: st.technique, duration: st.duration, station: st.station });
    };
    Z.$$('[data-setup]', box).forEach(function (b) { b.onclick = function () { A.sfx.soft(); U.diveSetup(); }; });
    Z.$('#h-tide', box).onclick = function () { A.sfx.tap(); U.go('daily'); };
    Z.$('#h-bottle', box).onclick = function () { A.sfx.soft(); U.go('daily'); };
    Z.$$('[data-claim]', box).forEach(function (b) {
      b.onclick = function () {
        var m = P.claim(b.dataset.claim); if (!m) return;
        A.sfx.coin(); Z.haptic([10, 30, 10]);
        U.toast('+' + Z.fa(m.xp) + ' XP · +' + Z.fa(m.pearls) + ' مروارید', 'ok', 2200);
        P.checkAchievements(); homeRender();
      };
    });
    var ch = Z.$('#h-chest', box);
    if (ch) ch.onclick = function () {
      var r = P.openChest(); if (!r) return;
      A.sfx.chest(); Z.haptic([20, 60, 20, 60]);
      U.modal({ center: true, icon: 'gift', title: 'گنجِ امروز',
        body: '<div class="center"><p class="muted">اقیانوس برایت هدیه فرستاد</p><div class="reward-row"><span class="rw pearl">+' + Z.fa(r.pearls) + ' مروارید</span><span class="rw xp">+' + Z.fa(r.xp) + ' XP</span></div></div>',
        actions: [{ text: 'ممنون!', cls: 'btn-sun' }] });
      P.checkAchievements(); homeRender();
    };
    Z.$$('[data-tile]', box).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.tile; A.sfx.tap();
        if (k === 'sound') {
          var p = Z.soundscape.dailyPreset(Z.todayKey());
          A.resume(); Z.state.mixer.levels = p.levels; Z.store.dirty(); Z.soundscape.play(p.levels);
          U.go('mixer'); U.toast('«' + p.name + '» در حال پخش است', 'ok', 2200);
        } else U.go(k);
      };
    });
  }
  Z.screens.home = {
    tab: true,
    enter: function () {
      if (!homeOcean) homeOcean = new Z.Ocean(Z.$('#home-cv'), { dprCap: 1.25, depth: 24 });
      homeOcean.resize(); homeOcean.depth = homeOcean.view = 24;
      A.setMood(U.currentMood());
      homeRender();
    },
    frame: function (dt) {
      var o = homeOcean; if (!o) return;
      swimBg(o, dt, 0.32);
      o.update(dt); o.render();
    },
    resize: function () { if (homeOcean) homeOcean.resize(); },
    refresh: homeRender
  };

  // ==================== پروفایل ====================
  function heatCells() {
    var today = Z.todayKey(), hist = Z.state.history;
    var idx = (new Date(Z.keyToUTC(today)).getUTCDay() + 1) % 7; // شنبه = ۰
    var start = Z.addDays(today, -(28 + idx)), out = '';
    for (var i = 0; i < 35; i++) {
      var k = Z.addDays(start, i);
      if (k > today) { out += '<i class="fut"></i>'; continue; }
      var e = hist[k], mins = e ? (e.sec + e.mixer) / 60 : 0, cls = '';
      if (e && (e.active || mins > 0)) cls = mins >= 8 ? 'l3' : mins >= 3 ? 'l2' : 'l1';
      out += '<i class="' + cls + (k === today ? ' today' : '') + '"></i>';
    }
    return out;
  }
  function profileRender() {
    var box = Z.$('#profile-scroll'); if (!box) return;
    var top = box.scrollTop, s = Z.state, st = s.stats, need = P.need(s.level);
    var maxed = s.level >= P.MAX_LEVEL;
    var pct = maxed ? 100 : Math.round(Z.clamp(s.xp / need, 0, 1) * 100);
    var acc = st.breaths ? (st.perfect + st.good) / st.breaths : 0;
    var achN = Z.ACHIEVEMENTS.filter(function (a) { return !!s.achievements[a.id]; }).length;
    var cells = [
      [Z.fa(st.breaths), 'نفس کشیده'], [Z.faDuration(st.breathSec), 'نفس‌آگاهانه'], [Z.fa(st.dives), 'غواصی'],
      [Z.fa(st.maxDepth) + ' م', 'بیشترین عمق'], [Z.faPercent(acc), 'دقت هماهنگی'], [Z.fa(st.perfectRun), 'زنجیره‌ی نفسِ عالی'],
      [Z.fa(P.discovered()) + '/' + Z.fa(Z.CREATURES.length), 'موجود کشف‌شده'], [Z.fa(achN) + '/' + Z.fa(Z.ACHIEVEMENTS.length), 'نشان'], [Z.faDuration(st.mixerSec), 'گوش‌دادن به میکسر']
    ];
    box.innerHTML =
      '<div class="prof-head"><button type="button" id="p-av" aria-label="تغییر آواتار" style="display:block;margin:0 auto">' + avatarHTML() + '</button>' +
        '<button class="prof-name" type="button" id="p-name">' + Z.esc(s.profile.name) + Z.icon('edit') + '</button>' +
        '<div class="prof-rank">' + P.rank(s.level) + '</div>' +
        '<div class="xp-line"><span>سطح ' + Z.fa(s.level) + '</span><span>' + (maxed ? 'بالاترین سطح' : Z.fa(s.xp) + ' / ' + Z.fa(need) + ' XP') + '</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="section-title">' + Z.icon('chart') + 'آمار تو</div>' +
      '<div class="stats-grid">' + cells.map(function (c) { return '<div class="glass"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="section-title">' + Z.icon('calendar') + 'تقویم همراهی</div>' +
      '<div class="card glass"><div class="streak-line"><div class="chip streak">' + Z.icon('calendar') + 'الان ' + Z.fa(s.streak.cur) + ' روز</div><div class="chip">' + Z.icon('trophy') + 'بهترین ' + Z.fa(s.streak.best) + ' روز</div>' +
        '<div class="chip shield">' + Z.icon('shield') + Z.fa(s.streak.shields) + '</div></div>' +
        '<div class="heat-days"><span>ش</span><span>ی</span><span>د</span><span>س</span><span>چ</span><span>پ</span><span>ج</span></div>' +
        '<div class="heat">' + heatCells() + '</div>' +
        '<p class="muted small mt">هر هفت روز همراهیِ پیاپی، یک سپرِ صدف می‌گیری (تا دو عدد) تا اگر یک روز جا ماندی، رشته‌ی روزهایت نپرد.</p></div>' +
      '<div class="set-group glass mt2">' +
        linkRow('ach', 'trophy', 'نشان‌ها', Z.fa(achN) + ' از ' + Z.fa(Z.ACHIEVEMENTS.length) + ' نشان') +
        linkRow('book', 'book', 'دانشنامه‌ی ژرفا', Z.fa(P.discovered()) + ' از ' + Z.fa(Z.CREATURES.length) + ' موجود') +
        linkRow('daily', 'wave', 'جزر و مدِ امروز', 'اقیانوسِ مشترک') +
        linkRow('settings', 'gear', 'تنظیمات', 'صدا، لرزش، حرکت و داده‌ها') +
      '</div>';
    box.scrollTop = top;
    Z.$('#p-name', box).onclick = function () {
      A.sfx.soft();
      U.input({ title: 'نامِ تو', icon: 'edit', value: s.profile.name, max: 16, placeholder: 'نام غواص', onOk: function (v) {
        s.profile.name = v.slice(0, 24); Z.store.dirty(); A.sfx.chime(3, 0.4); profileRender();
      } });
    };
    Z.$('#p-av', box).onclick = function () { A.sfx.soft(); avatarPicker(); };
    Z.$$('[data-to]', box).forEach(function (b) { b.onclick = function () { A.sfx.soft(); U.go(b.dataset.to); }; });
  }
  function linkRow(to, icon, title, sub) {
    return '<button class="set-row" type="button" data-to="' + to + '"><span class="si">' + Z.icon(icon) + '</span><span class="st"><b>' + title + '</b><span>' + sub + '</span></span>' + Z.icon('back', 'chev') + '</button>';
  }
  function avatarPicker() {
    var s = Z.state;
    var m = U.modal({ title: 'آواتار', icon: 'fish', body: '<p class="muted small">موجوداتی را که کشف کرده‌ای می‌توانی انتخاب کنی.</p><div class="av-grid" id="av-grid"></div>',
      actions: [{ text: 'بستن', cls: 'btn-text' }] });
    var grid = Z.$('#av-grid', m);
    Z.CREATURES.forEach(function (c) {
      var ok = c.id === 'clownfish' || !!s.creatures[c.id];
      var b = Z.h('button', { class: 'av-pick' + (s.profile.avatar === c.id ? ' on' : ''), type: 'button', 'aria-label': ok ? c.name : 'ناشناخته',
        html: '<img alt="" style="' + (ok ? '' : 'opacity:.55') + '" src="' + Z.creatureThumb(c.id, 64, !ok) + '">' });
      b.onclick = function () {
        if (!ok) { A.sfx.error(); U.toast('اول این موجود را کشف کن', 'info', 1800); return; }
        s.profile.avatar = c.id; Z.store.dirty(); A.sfx.chime(4, 0.4);
        U.closeModal(); profileRender();
      };
      grid.appendChild(b);
    });
  }
  Z.screens.profile = {
    tab: true,
    enter: function () { A.setMood(U.currentMood()); profileRender(); },
    refresh: profileRender
  };

  // ==================== نشان‌ها ====================
  function achRender() {
    var box = Z.$('#ach-body'); if (!box) return;
    var top = box.scrollTop, s = Z.state, list = Z.ACHIEVEMENTS.slice();
    var n = list.filter(function (a) { return !!s.achievements[a.id]; }).length;
    list.sort(function (a, b) {
      var x = s.achievements[a.id] || '', y = s.achievements[b.id] || '';
      if (!!x !== !!y) return x ? -1 : 1;
      return x < y ? 1 : x > y ? -1 : 0;
    });
    box.innerHTML =
      '<div class="ach-sum glass"><b>' + Z.fa(n) + '</b><span class="muted"> از ' + Z.fa(list.length) + ' نشان</span><div class="bar sun mt"><i style="width:' + Math.round(n / list.length * 100) + '%"></i></div></div>' +
      '<div class="ach-grid">' + list.map(function (a) {
        var got = s.achievements[a.id];
        return '<div class="ach glass' + (got ? '' : ' locked') + '"><div class="medal">' + Z.icon(got ? a.icon : 'lock') + '</div><b>' + a.name + '</b><span>' + a.desc + '</span>' +
          '<small>' + (got ? Z.jalaliText(got) : '+' + Z.fa(a.xp) + ' XP' + (a.pearls ? ' · +' + Z.fa(a.pearls) + ' مروارید' : '')) + '</small></div>';
      }).join('') + '</div>';
    box.scrollTop = top;
  }
  Z.screens.ach = {
    full: true,
    enter: function () { A.setMood('home'); P.checkAchievements(); achRender(); },
    refresh: achRender
  };

  // ==================== تنظیمات ====================
  var SLIDERS = [['master', 'صدای کلی', 'volume'], ['music', 'موسیقی', 'note'], ['sfx', 'جلوه‌های صوتی', 'sparkle'], ['amb', 'صدای دریا در غواصی', 's_wave']];
  var TOGGLES = [
    ['haptics', 'لرزش', 'بازخورد لمسی هنگام نفس و رویدادها', 'vibrate'],
    ['breathSound', 'صدای راهنمای نفس', 'نغمه‌ی دم و بازدم هماهنگ با حلقه', 'lungs'],
    ['reduceMotion', 'کاهش حرکت', 'ذرات و لرزشِ کمتر؛ مناسب گوشی‌های ضعیف', 'eye'],
    ['bgAudio', 'پخش در پس‌زمینه', 'صدای میکسر وقتی صفحه خاموش یا برنامه بسته شد ادامه یابد', 'moon']
  ];
  function settingsRender() {
    var box = Z.$('#settings-body'); if (!box) return;
    var top = box.scrollTop, st = Z.state.settings;
    box.innerHTML =
      '<div class="section-title" style="margin-top:4px">' + Z.icon('volume') + 'صدا</div>' +
      '<div class="set-group glass">' + SLIDERS.map(function (r) {
        var pc = Math.round(st[r[0]] * 100);
        return '<div class="set-row slider"><span class="si">' + Z.icon(r[2]) + '</span><span class="st"><b>' + r[1] + '</b><span data-pc="' + r[0] + '">' + Z.fa(pc) + '٪</span></span>' +
          '<input type="range" min="0" max="100" step="1" value="' + pc + '" data-s="' + r[0] + '" style="--v:' + pc + '%" aria-label="' + r[1] + '"></div>';
      }).join('') + '</div>' +
      '<div class="section-title">' + Z.icon('gear') + 'تجربه</div>' +
      '<div class="set-group glass">' + TOGGLES.map(function (r) {
        return '<button class="set-row" type="button" data-t="' + r[0] + '"><span class="si">' + Z.icon(r[3]) + '</span><span class="st"><b>' + r[1] + '</b><span>' + r[2] + '</span></span><span class="toggle' + (st[r[0]] ? ' on' : '') + '"></span></button>';
      }).join('') + '</div>' +
      '<div class="section-title">' + Z.icon('info') + 'بیشتر</div>' +
      '<div class="set-group glass">' +
        '<button class="set-row" type="button" id="st-tut"><span class="si">' + Z.icon('play') + '</span><span class="st"><b>تماشای دوباره‌ی آموزش</b><span>مرورِ سریعِ روش بازی</span></span>' + Z.icon('back', 'chev') + '</button>' +
        '<button class="set-row" type="button" id="st-reset"><span class="si" style="color:var(--coral)">' + Z.icon('trash') + '</span><span class="st"><b style="color:var(--coral)">پاک‌کردنِ همه‌ی پیشرفت</b><span>شروع از صفر؛ برگشت‌پذیر نیست</span></span></button>' +
      '</div>' +
      '<div class="about"><b>ژرفا</b><br>نسخه‌ی ' + Z.faDigits(Z.VERSION) + '<br>همه‌چیز آفلاین است و فقط روی دستگاه خودت ذخیره می‌شود.<br>بی‌تبلیغ، بی‌اینترنت، فقط نفس و دریا.</div>';
    box.scrollTop = top;
    Z.$$('[data-s]', box).forEach(function (r) {
      r.addEventListener('input', function () {
        var k = r.dataset.s, v = (+r.value) / 100;
        st[k] = v; A.applyVolumes(); Z.store.dirty();
        r.style.setProperty('--v', r.value + '%');
        var pc = Z.$('[data-pc="' + k + '"]', box); if (pc) pc.textContent = Z.fa(+r.value) + '٪';
      });
      r.addEventListener('change', function () { Z.store.dirty(); if (r.dataset.s === 'sfx' || r.dataset.s === 'master') A.sfx.chime(4, 0.5); });
    });
    Z.$$('[data-t]', box).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.t; st[k] = !st[k]; Z.store.dirty();
        b.querySelector('.toggle').classList.toggle('on', st[k]);
        A.sfx.tap();
        if (k === 'haptics' && st[k]) Z.haptic(25);
        if (Z.main && Z.main.applySettings) Z.main.applySettings();
      };
    });
    Z.$('#st-tut', box).onclick = function () { A.sfx.soft(); U.go('tut', { replay: true }); };
    Z.$('#st-reset', box).onclick = function () {
      A.sfx.soft();
      U.confirm({ title: 'پاک‌کردنِ همه‌چیز', icon: 'trash', danger: true, yes: 'بله، پاک کن', no: 'نه، نگه دار',
        text: 'سطح، مروارید، موجودات، نشان‌ها، آکواریوم و آمارِ تو برای همیشه پاک می‌شود و برنامه از اول شروع می‌کند.',
        onYes: function () {
          if (Z.soundscape.playing) Z.soundscape.stop();
          Z.store.reset(); P.ensureDay();
          if (Z.main && Z.main.applySettings) Z.main.applySettings();
          U.toast('همه‌چیز از نو شروع شد', 'info');
          U.go('tut');
        } });
    };
  }
  Z.screens.settings = {
    full: true,
    enter: function () { A.setMood('home'); settingsRender(); },
    leave: function () { Z.store.dirty(); },
    refresh: function () { /* با اسلایدر در حال حرکت دوباره ساخته نشود */ }
  };
  Z.screens.settings.onReset = settingsRender;
})(window.Z = window.Z || {});
