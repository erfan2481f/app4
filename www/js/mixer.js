/* ژرفا — صفحه‌ی میکسر اقیانوس: حال‌وهواها، ۱۶ لایه، ترکیب‌های من، تایمر خواب و ضبط WAV */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress, SS = Z.soundscape;
  var TIMERS = [15, 30, 45, 60, 90, 0];
  var REC = [15, 30, 60];
  var recSec = 30, recBusy = false, lastTick = 0, presetLeft = null;

  function lv() { return Z.state.mixer.levels; }
  function cur(id) {
    if (SS.playing && SS.main) return SS.main.levels[id] || 0;
    return lv()[id] || 0;
  }
  function activeCount() {
    var n = 0;
    SS.layers.forEach(function (l) { if (cur(l.id) > 0.001) n++; });
    return n;
  }
  function presetLevel(p) {
    var m = 1;
    Object.keys(p.levels).forEach(function (id) { var l = SS.byId[id]; if (l && l.lvl > m) m = l.lvl; });
    return m;
  }
  function presetUnlocked(p) { return Z.PRO || Z.state.level >= presetLevel(p); }
  function onlyUnlocked(levels) {
    var out = {};
    Object.keys(levels).forEach(function (id) { if (SS.isUnlocked(id) && levels[id] > 0.001) out[id] = levels[id]; });
    return out;
  }
  function restoreMood() { A.setMood(Z.ui.currentMood()); }

  function playLevels(levels, name) {
    A.resume();
    Z.state.mixer.levels = onlyUnlocked(levels);
    Z.store.dirty();
    SS.play(levels);
    if (name) Z.ui.toast('«' + name + '» در حال پخش است', 'ok', 2200);
  }

  function statusText() {
    if (!SS.playing) return 'لایه‌ها را ترکیب کن یا یک حال‌وهوا انتخاب کن';
    var t = SS.timerLeft();
    return Z.fa(activeCount()) + ' لایه در حال پخش' + (t > 0 ? ' · خاموشی تا ' + Z.faTime(t) : '');
  }
  function timerChip() {
    var t = SS.timerLeft();
    return Z.icon('timer') + '<span>' + (t > 0 ? Z.faTime(t) : 'تایمر خواب') + '</span>';
  }

  function presetCard(p, daily) {
    var ids = Object.keys(p.levels), un = daily || presetUnlocked(p);
    var icons = ids.slice(0, 3).map(function (id) { return SS.byId[id] ? Z.icon(SS.byId[id].icon) : ''; }).join('');
    return '<button class="preset glass' + (daily ? ' daily' : '') + (un ? '' : ' locked') + '" type="button" data-p="' + p.id + '">' +
      '<div class="pi">' + icons + '</div><b>' + (un ? '' : '🔒 ') + p.name + '</b>' +
      '<span>' + (daily ? 'برای همه یکی · امروز' : (un ? Z.fa(ids.length) + ' لایه' : 'سطح ' + Z.fa(presetLevel(p)))) + '</span></button>';
  }
  function layerCard(l) {
    var un = SS.isUnlocked(l.id), v = cur(l.id), on = v > 0.001, pc = Math.round(v * 100);
    if (!un) {
      return '<div class="layer glass locked' + (on ? ' active' : '') + '"><div class="lh"><span class="lic">' + Z.icon(l.icon) + '</span><b>' + l.name + '</b></div>' +
        '<div class="lock-l">' + Z.icon('lock') + (on ? 'پیش‌نمایشِ امروز · سطح ' : 'سطح ') + Z.fa(l.lvl) + '</div></div>';
    }
    return '<div class="layer glass' + (on ? ' active' : '') + '" data-l="' + l.id + '">' +
      '<button class="lh" type="button" data-tg="' + l.id + '"><span class="lic">' + Z.icon(l.icon) + '</span><b>' + l.name + '</b></button>' +
      '<input type="range" min="0" max="100" step="1" value="' + pc + '" data-r="' + l.id + '" style="--v:' + pc + '%" aria-label="' + Z.esc(l.name) + '"></div>';
  }

  function render() {
    var box = Z.$('#mixer-scroll'); if (!box) return;
    var top = box.scrollTop, pr = Z.$('.preset-row', box);
    if (pr) presetLeft = pr.scrollLeft;
    var st = Z.state, daily = SS.dailyPreset(Z.todayKey());
    var custom = st.mixer.custom.map(function (m) {
      return '<div class="custom-mix glass"><button class="icon-btn" type="button" data-cp="' + m.id + '" aria-label="پخش">' + Z.icon('play') + '</button><b>' + Z.esc(m.name) + '</b>' +
        '<span class="muted small">' + Z.fa(Object.keys(m.levels).length) + ' لایه</span><button class="icon-btn" type="button" data-cd="' + m.id + '" aria-label="حذف">' + Z.icon('trash') + '</button></div>';
    }).join('');
    var t = SS.timerLeft();
    box.innerHTML =
      '<div class="mixer-head"><div class="mh-t"><h2>میکسر اقیانوس</h2><p id="mx-status">' + statusText() + '</p></div>' +
        '<button class="play-big' + (SS.playing ? ' on' : '') + '" id="mx-play" type="button" aria-label="پخش">' + Z.icon(SS.playing ? 'pause' : 'play') + '</button></div>' +
      '<div class="mixer-bar">' +
        '<button class="chip glass" type="button" id="mx-timer-chip">' + timerChip() + '</button>' +
        '<button class="chip glass" type="button" id="mx-save">' + Z.icon('save') + '<span>ذخیره</span></button>' +
        '<button class="chip glass" type="button" id="mx-stop">' + Z.icon('stop') + '<span>سکوت</span></button>' +
      '</div>' +
      '<div class="section-title">' + Z.icon('sparkle') + 'حال‌وهوا</div>' +
      '<div class="preset-row">' + presetCard(daily, true) + SS.presets.map(function (p) { return presetCard(p, false); }).join('') + '</div>' +
      '<div class="section-title">' + Z.icon('sliders') + 'لایه‌های صدا<span class="link" style="pointer-events:none;color:var(--muted)">' + Z.fa(SS.layers.filter(function (l) { return SS.isUnlocked(l.id); }).length) + ' از ' + Z.fa(SS.layers.length) + '</span></div>' +
      '<div class="layers">' + SS.layers.map(layerCard).join('') + '</div>' +
      '<div class="section-title">' + Z.icon('heart') + 'ترکیب‌های من</div>' +
      (custom || '<div class="card glass empty">هنوز ترکیبی ذخیره نکرده‌ای. لایه‌ها را تنظیم کن و «ذخیره» را بزن.</div>') +
      '<div class="section-title" id="mx-timer-sec">' + Z.icon('moon') + 'تایمر خواب</div>' +
      '<div class="card glass"><p class="muted small" style="margin-bottom:10px">صدا در ۳۰ ثانیه‌ی آخر آرام‌آرام محو می‌شود تا خوابت به هم نخورد.</p><div class="timer-grid">' +
        TIMERS.map(function (m) {
          var on = m ? (t > 0 && st.mixer.timer === m) : t <= 0;
          return '<button class="btn btn-sm ' + (on ? 'btn-primary' : 'btn-ghost') + '" type="button" data-tm="' + m + '">' + (m ? Z.fa(m) + ' دقیقه' : 'بدون تایمر') + '</button>';
        }).join('') + '</div></div>' +
      '<div class="section-title">' + Z.icon('record') + 'ضبط و اشتراک</div>' +
      '<div class="card glass"><p class="muted small" style="margin-bottom:10px">از ترکیبِ در حال پخش یک فایل WAV بساز و برای دوستانت بفرست.</p>' +
        '<div class="seg">' + REC.map(function (s) { return '<button type="button" class="' + (recSec === s ? 'on' : '') + '" data-rs="' + s + '">' + Z.fa(s) + ' ثانیه</button>'; }).join('') + '</div>' +
        '<button class="btn ' + (recBusy ? 'btn-ghost' : 'btn-sun') + ' w100 mt" type="button" id="mx-rec"' + (recBusy ? ' disabled' : '') + '>' + Z.icon('record') + (recBusy ? 'در حال ضبط…' : 'ضبط و اشتراک') + '</button>' +
        (recBusy ? '<div class="bar sun rec-prog"><i id="rec-bar" style="width:0%"></i></div>' : '') +
      '</div>' +
      '<div class="set-group glass mt2"><button class="set-row w100" type="button" id="mx-bg"><span class="si">' + Z.icon('moon') + '</span><span class="st"><b>پخش در پس‌زمینه</b><span>وقتی صفحه خاموش شد یا از برنامه بیرون رفتی، صدا ادامه پیدا کند</span></span><span class="toggle' + (st.settings.bgAudio ? ' on' : '') + '"></span></button></div>';
    box.scrollTop = top;
    var npr = Z.$('.preset-row', box); if (npr && presetLeft !== null) npr.scrollLeft = presetLeft;
    bind(box, daily);
  }

  function bind(box, daily) {
    Z.$('#mx-play', box).onclick = function () {
      A.sfx.tap();
      if (SS.playing) { SS.stop(); restoreMood(); return; }
      var levels = onlyUnlocked(lv());
      if (!Object.keys(levels).length) { playLevels(SS.presets[0].levels, SS.presets[0].name); return; }
      playLevels(levels);
    };
    Z.$('#mx-stop', box).onclick = function () { A.sfx.soft(); if (SS.playing) { SS.stop(); restoreMood(); } };
    Z.$('#mx-save', box).onclick = function () { A.sfx.tap(); saveMix(); };
    Z.$('#mx-timer-chip', box).onclick = function () {
      A.sfx.soft(); var sec = Z.$('#mx-timer-sec', box);
      if (sec) box.scrollTo ? box.scrollTo({ top: sec.offsetTop - 20, behavior: 'smooth' }) : (box.scrollTop = sec.offsetTop - 20);
    };
    Z.$$('[data-p]', box).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.p, p = id === 'daily' ? daily : SS.presets.filter(function (x) { return x.id === id; })[0];
        if (!p) return;
        if (id !== 'daily' && !presetUnlocked(p)) { A.sfx.error(); Z.ui.toast('این حال‌وهوا در سطح ' + Z.fa(presetLevel(p)) + ' باز می‌شود', 'info'); return; }
        A.sfx.tap(); playLevels(p.levels, p.name);
      };
    });
    Z.$$('[data-tg]', box).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.tg, v = cur(id) > 0.001 ? 0 : 0.6;
        A.sfx.soft(); setLayer(id, v, true);
      };
    });
    Z.$$('[data-r]', box).forEach(function (r) {
      r.addEventListener('input', function () { setLayer(r.dataset.r, (+r.value) / 100, false); });
      r.addEventListener('change', function () { Z.store.dirty(); });
    });
    Z.$$('[data-cp]', box).forEach(function (b) {
      b.onclick = function () {
        var m = Z.state.mixer.custom.filter(function (x) { return x.id === b.dataset.cp; })[0];
        if (m) { A.sfx.tap(); playLevels(m.levels, m.name); }
      };
    });
    Z.$$('[data-cd]', box).forEach(function (b) {
      b.onclick = function () {
        var m = Z.state.mixer.custom.filter(function (x) { return x.id === b.dataset.cd; })[0]; if (!m) return;
        A.sfx.soft();
        Z.ui.confirm({ title: 'حذف ترکیب', icon: 'trash', text: '«' + Z.esc(m.name) + '» برای همیشه حذف شود؟', yes: 'حذف کن', danger: true, onYes: function () {
          Z.state.mixer.custom = Z.state.mixer.custom.filter(function (x) { return x !== m; });
          Z.store.dirty(); render();
        } });
      };
    });
    Z.$$('[data-tm]', box).forEach(function (b) {
      b.onclick = function () {
        var m = +b.dataset.tm; A.sfx.tap();
        if (m && !SS.playing) {
          var levels = onlyUnlocked(lv());
          playLevels(Object.keys(levels).length ? levels : SS.presets[1].levels);
        }
        SS.setTimer(m);
        Z.ui.toast(m ? 'تایمر خواب: ' + Z.fa(m) + ' دقیقه' : 'تایمر خاموش شد', 'ok', 2000);
      };
    });
    Z.$$('[data-rs]', box).forEach(function (b) { b.onclick = function () { if (recBusy) return; recSec = +b.dataset.rs; A.sfx.soft(); render(); }; });
    Z.$('#mx-rec', box).onclick = function () { record(); };
    Z.$('#mx-bg', box).onclick = function () {
      var s = Z.state.settings; s.bgAudio = !s.bgAudio; Z.store.dirty(); A.sfx.tap();
      this.querySelector('.toggle').classList.toggle('on', s.bgAudio);
    };
  }

  function setLayer(id, v, rerenderCard) {
    if (!SS.isUnlocked(id)) return;
    A.resume();
    var wasPlaying = SS.playing;
    if (!wasPlaying && v > 0.001) {
      // شروع پخش با لایه‌های ذخیره‌شده به‌علاوه‌ی همین لایه
      var levels = onlyUnlocked(lv()); levels[id] = v;
      Z.state.mixer.levels = levels;
      SS.play(levels);
    } else {
      SS.setLayer(id, v);
      if (!SS.playing) restoreMood();
    }
    var box = Z.$('#mixer-scroll'), card = box && Z.$('.layer[data-l="' + id + '"]', box);
    if (card) {
      card.classList.toggle('active', v > 0.001);
      var r = Z.$('input', card);
      if (r) { if (rerenderCard) r.value = Math.round(v * 100); r.style.setProperty('--v', Math.round(v * 100) + '%'); }
    }
    var stEl = Z.$('#mx-status'); if (stEl) stEl.textContent = statusText();
    var pb = Z.$('#mx-play');
    if (pb && wasPlaying !== SS.playing) { pb.classList.toggle('on', SS.playing); pb.innerHTML = Z.icon(SS.playing ? 'pause' : 'play'); }
  }

  function saveMix() {
    var levels = {};
    SS.layers.forEach(function (l) { var v = cur(l.id); if (v > 0.001 && SS.isUnlocked(l.id)) levels[l.id] = Math.round(v * 100) / 100; });
    if (!Object.keys(levels).length) { A.sfx.error(); Z.ui.toast('اول چند لایه‌ی صدا را روشن کن', 'info'); return; }
    var list = Z.state.mixer.custom;
    Z.ui.input({ title: 'نامِ ترکیب', icon: 'save', placeholder: 'مثلاً شبِ بارانی', value: 'ترکیب ' + Z.fa(list.length + 1), max: 24, onOk: function (name) {
      list.unshift({ id: Z.uid(), name: name.slice(0, 24), levels: levels });
      if (list.length > 20) list.length = 20;
      Z.state.stats.mixesSaved++; Z.store.dirty();
      A.sfx.chime(4, 0.4); Z.ui.toast('«' + name + '» ذخیره شد', 'ok');
      P.checkAchievements(); render();
    } });
  }

  function record() {
    if (recBusy) return;
    if (!SS.playing) { A.sfx.error(); Z.ui.toast('اول یک صدا پخش کن، بعد ضبط کن', 'info'); return; }
    if (!A.ready) { Z.ui.toast('صدا در این دستگاه در دسترس نیست', 'info'); return; }
    recBusy = true; A.sfx.tick(true); render();
    var guard = new Promise(function (resolve, reject) { setTimeout(function () { reject(new Error('timeout')); }, (recSec + 12) * 1000); });
    Promise.race([SS.record(recSec, function (p) { var b = Z.$('#rec-bar'); if (b) b.style.width = Math.round(p * 100) + '%'; }), guard])
      .then(function (u8) {
        recBusy = false; render();
        return Z.shareFile(u8, 'zharfa-ocean-' + Z.todayKey() + '.wav', 'audio/wav', 'صدای اقیانوس من', 'ساخته‌شده با ژرفا 🌊');
      })
      .then(function (r) { Z.ui.toast(r === 'downloaded' ? 'فایل WAV ذخیره شد' : 'فایل آماده‌ی اشتراک شد', 'ok'); })
      .catch(function () { recBusy = false; render(); Z.ui.toast('ضبط یا اشتراک کامل نشد؛ دوباره امتحان کن', 'info'); });
  }

  Z.screens = Z.screens || {};
  Z.screens.mixer = {
    tab: true,
    enter: function () {
      if (!SS.playing) A.setMood('home');
      render();
    },
    leave: function () { Z.store.dirty(); },
    frame: function (dt) {
      lastTick += dt; if (lastTick < 0.5) return; lastTick = 0;
      var s = Z.$('#mx-status'); if (s) s.textContent = statusText();
      var c = Z.$('#mx-timer-chip'); if (c && (SS.timerEnd || c.textContent !== 'تایمر خواب')) c.innerHTML = timerChip();
    },
    refresh: render
  };
})(window.Z = window.Z || {});
