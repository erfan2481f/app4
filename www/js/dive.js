/* ژرفا — صفحه‌ی غواصی تنفسی: ورودی لمسی، رندر حلقه‌ی نفس، HUD، کشف موجودات و جمع‌بندی */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress;
  var PHASE_TXT = { in: 'دم', hold: 'نگه دار', out: 'بازدم', hold2: 'مکث' };
  var PHASE_SUB = { in: 'انگشتت را نگه دار', hold: 'همچنان نگه دار', out: 'رها کن و آرام بیرون بده', hold2: 'رها بمان' };
  var AMB = [
    { bubbles: 0.35, drone: 0.12 }, { drone: 0.35, whale: 0.35, bubbles: 0.15 },
    { drone: 0.5, sonar: 0.22, whale: 0.3, drips: 0.15 }, { drone: 0.6, drips: 0.25, thunder: 0.2 },
    { drone: 0.7, thunder: 0.3, sonar: 0.12 }
  ];

  var D = { el: null, cv: null, ocean: null, ses: null, opts: null, pressed: false, pointers: {}, userR: 0, paused: false,
    countdown: 0, started: false, floats: [], shake: 0, bubbleT: 0, sparkT: 0, hudT: 0, xpAcc: 0, found: [], amb: null,
    lastZone: 0, done: false, lastMatch: true };

  function build() {
    var el = D.el = Z.$('#s-dive');
    el.innerHTML = '';
    D.cv = Z.h('canvas', { id: 'dive-cv', class: 'full-cv' });
    el.appendChild(D.cv);
    el.appendChild(Z.h('div', { class: 'dive-hud', html:
      '<div class="dive-top">' +
        '<button class="icon-btn glass" id="dive-pause" aria-label="توقف">' + Z.icon('pause') + '</button>' +
        '<div class="dive-meta"><div id="dive-title" class="dive-title"></div><div id="dive-time" class="dive-time"></div></div>' +
        '<div class="dive-depth glass"><b id="dive-depth">۰</b><span>متر</span></div>' +
      '</div>' +
      '<div class="dive-chips"><span id="dive-zone" class="chip glass"></span><span id="dive-combo" class="chip glass combo">×۱</span></div>' +
      '<div class="dive-center"><div id="dive-phase" class="dive-phase"></div><div id="dive-left" class="dive-left"></div></div>' +
      '<div class="dive-bottom"><div id="dive-sub" class="dive-sub"></div>' +
        '<div class="calm-wrap"><span>آرامش</span><div class="calm-bar"><i id="dive-calm"></i></div></div></div>' }));
    el.appendChild(Z.h('div', { id: 'dive-banner', class: 'dive-banner' }));
    el.appendChild(Z.h('div', { id: 'dive-count', class: 'dive-count' }));
    Z.$('#dive-pause').addEventListener('click', function (e) { e.stopPropagation(); A.sfx.soft(); pause(); });
    var down = function (e) {
      if (e.target.closest && e.target.closest('button')) return;
      e.preventDefault(); D.pointers[e.pointerId] = 1; D.pressed = true;
      if (!D.started && D.countdown <= 0 && !D.paused) startNow();
    };
    var up = function (e) { delete D.pointers[e.pointerId]; D.pressed = Object.keys(D.pointers).length > 0; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    D.ocean = new Z.Ocean(D.cv, { dprCap: 1.75 });
  }

  function hud(id, v) { var e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; }

  function startNow() {
    D.started = true;
    var p = D.ses.phase();
    A.breath.phase(p.type, p.dur);
    setPhaseText();
    Z.haptic(12);
  }

  function setPhaseText() {
    var p = D.ses.phase();
    hud('dive-phase', PHASE_TXT[p.type]);
    hud('dive-sub', PHASE_SUB[p.type]);
    var el = Z.$('#dive-phase'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }

  function banner(html, cls, ms) {
    var b = Z.$('#dive-banner');
    b.className = 'dive-banner show ' + (cls || ''); b.innerHTML = html;
    clearTimeout(D.banT); D.banT = setTimeout(function () { b.classList.remove('show'); }, ms || 3200);
  }

  function enter(o) {
    if (!D.el) build();
    o = o || {};
    D.opts = o;
    var tech = Z.TECH[o.tech] || Z.TECH.calm;
    var station = o.station || 0;
    D.ses = new Z.DiveSession({
      tech: tech, duration: o.duration === undefined ? 3 : o.duration, startDepth: Z.ZONES[station].from,
      mod: o.mod || {}, featured: o.featured || null, guarantee: Z.state.stats.dives === 0 || o.mode === 'daily',
      isKnown: function (id) { return !!Z.state.creatures[id]; }
    });
    D.ocean.resize(); D.ocean.depth = D.ocean.view = D.ses.depth; D.ocean.swimmers = []; D.ocean.speed = 0;
    D.ocean.tint = o.mode === 'daily' && o.tint ? o.tint : null;
    D.pressed = false; D.pointers = {}; D.paused = false; D.started = false; D.done = false;
    D.floats = []; D.xpAcc = 0; D.found = []; D.shake = 0;
    D.userR = 0; D.lastZone = Z.zoneAt(D.ses.depth).id;
    hud('dive-title', o.mode === 'daily' ? 'جزر و مد #' + Z.fa(Z.tideNumber()) : tech.name);
    hud('dive-zone', Z.ZONES[D.lastZone].short);
    hud('dive-combo', '×' + Z.fa(1));
    hud('dive-phase', ''); hud('dive-left', '');
    hud('dive-sub', 'برای شروع، انگشتت را روی صفحه نگه دار');
    Z.$('#dive-calm').style.width = '50%';
    A.setMood(Z.ZONES[D.lastZone].mood);
    A.breath.start();
    if (!Z.soundscape.playing) { D.amb = new Z.soundscape.Mix(A.buses.amb); D.amb.setAll(AMB[D.lastZone]); }
    // شمارش معکوس
    D.countdown = 3.2;
    var c = Z.$('#dive-count'); c.classList.add('show');
    A.sfx.whoosh(); D.ocean.burst(D.ocean.w / 2, D.ocean.h * 0.7, 24, true);
  }

  function leave() {
    A.breath.stop();
    if (D.amb) { D.amb.stop(1.2); D.amb = null; }
    Z.$('#dive-count').classList.remove('show');
    D.cv.style.transform = '';
  }

  function pause() {
    if (D.done || D.paused) return;
    D.paused = true; D.pressed = false; D.pointers = {};
    A.breath.phase('hold2', 0.4);
    Z.ui.modal({
      title: 'غواصی متوقف شد', icon: 'pause', dismissible: false,
      body: '<p class="muted center">نفس عمیقی بکش. هر وقت آماده بودی ادامه بده.</p>',
      actions: [
        { text: 'ادامه‌ی غواصی', cls: 'btn-primary', fn: function () { resume(); } },
        { text: 'پایان و بازگشت به سطح', cls: 'btn-ghost', fn: function () { endDive(true); } }
      ]
    });
  }
  function resume() {
    D.paused = false;
    if (D.started && D.ses) { var p = D.ses.phase(); A.breath.phase(p.type, Math.max(0.3, p.left)); }
  }

  function onBreath(e) {
    var b = e.b, q = b.q, s = D.ses;
    var xp = P.recordBreath(q, s.cycle, s.techId) * (1 + Z.zoneAt(b.depth).id * 0.15);
    D.xpAcc += xp;
    if (s.run > 0) P.recordPerfectRun(s.run);
    var colr = { perfect: '#7ffcff', good: '#8dffb8', ok: '#ffe08a', miss: '#ff9a8a' }[q];
    D.floats.push({ t: Z.QUALITY_NAME[q] + (b.gain >= 1 ? '  +' + Z.fa(b.gain) + ' متر' : ''), x: D.ocean.w / 2, y: D.ocean.h * 0.5 - Math.min(D.ocean.w, D.ocean.h) * 0.4, a: 1, c: colr });
    if (q === 'perfect') { A.sfx.chime(5 + Math.min(4, s.combo % 5), 0.5); Z.haptic([8, 30, 8]); D.ocean.spark(D.ocean.w / 2, D.ocean.h * 0.5, 18, '#bffcff'); }
    else if (q === 'good') { A.sfx.chime(3 + (s.combo % 3), 0.42); Z.haptic(10); }
    else if (q === 'ok') A.sfx.soft();
    else { A.sfx.error(); }
    hud('dive-combo', '×' + Z.fa(b.mult, b.mult % 1 ? 2 : 0));
    var cb = Z.$('#dive-combo'); cb.classList.toggle('hot', s.combo >= 4); cb.classList.remove('pop'); void cb.offsetWidth; cb.classList.add('pop');
    Z.$('#dive-calm').style.width = Math.round(s.calm * 100) + '%';
    if (e.zoneTo !== e.zoneFrom) onZone(e.zoneTo);
    if (b.enc) onEncounter(b.enc);
    if (s.breaths.length % 4 === 0 && b.depth > 200) A.sfx.sonar(0.25);
  }

  function onZone(zid) {
    var z = Z.ZONES[zid]; D.lastZone = zid;
    hud('dive-zone', z.short);
    banner('<small>به منطقه‌ی تازه رسیدی</small><b>' + z.name + '</b><span>' + z.desc + '</span>', 'zone', 4200);
    A.setMood(z.mood); A.sfx.gong(); D.shake = 0.5; Z.haptic([20, 60, 20]);
    if (D.amb) D.amb.setAll(AMB[zid]);
  }

  function onEncounter(id) {
    var c = Z.CREATURE[id]; if (!c) return;
    var isNew = P.recordSighting(id);
    D.found.push({ id: id, isNew: isNew });
    D.xpAcc += isNew ? Z.RARITY[c.rar].xp : 5;
    var y = D.ocean.h * (Math.random() < 0.5 ? 0.24 : 0.76);
    D.ocean.swim(c, { ring: isNew, label: c.name, y: y, speed: 34 });
    if (isNew) {
      A.sfx.discover(c.rar === 'l' ? 'legendary' : c.rar === 'r' ? 'rare' : 'common');
      banner('<img alt="" src="' + Z.creatureThumb(id, 64) + '"><div><small>کشف تازه · ' + Z.RARITY[c.rar].name + '</small><b>' + c.name + '</b></div>', 'find r-' + c.rar, 3600);
      if (c.rar === 'l') D.shake = 0.7;
    } else A.sfx.chime(2, 0.3);
  }

  function endDive(manual) {
    if (D.done) return;
    D.done = true;
    var s = D.ses, sum = s.summary(), o = D.opts, st = Z.state;
    var prevMax = st.stats.maxDepth;
    var completed = (s.dur > 0 && s.ended && !manual) || (s.dur === 0 && sum.sec >= 60) || (manual && sum.sec >= Math.max(60, s.dur * 0.8));
    var xp = Math.round(D.xpAcc), pearls = Math.floor(sum.counts.perfect / 2), notes = [];
    if (completed && sum.breaths > 0) {
      xp += 20 + Math.round(sum.sec / 60) * 10;
      P.recordDive(sum);
      if (sum.depth > prevMax && prevMax > 0) { xp += 50; notes.push('رکورد تازه‌ی عمق!'); }
    }
    var tide = null;
    if (o.mode === 'daily' && completed) {
      var key = Z.todayKey();
      if (!st.daily.tides[key]) {
        tide = st.daily.tides[key] = { depth: Math.round(sum.depth), sync: sum.sync, grid: sum.grid, featured: sum.encounters.indexOf(o.featured) >= 0, breaths: sum.breaths };
        st.stats.dailyDone++; pearls += 30; xp += 100;
        P.mission('daily', 1);
        notes.push('نتیجه‌ی امروزت ثبت شد');
      } else notes.push('نتیجه‌ی رسمی امروز قبلاً ثبت شده');
    }
    D.found.forEach(function (f) { if (f.isNew && Z.CREATURE[f.id].rar === 'l') pearls += 25; });
    Z.store.dirty();
    A.breath.stop();
    if (D.amb) { D.amb.stop(2); D.amb = null; }
    A.setMood('home');
    D.ocean.depth = Math.max(0, sum.depth * 0.6);
    Z.ui.modal({ dismissible: false, cls: 'summary', body: summaryHTML(sum, xp, pearls, notes, completed, o), actions: summaryActions(o, sum),
      onOpen: function () { A.sfx.levelUp && A.sfx.chime(7, 0.4); } });
    // پاداش‌ها بعد از نمایش (برای جشن ارتقای سطح)
    setTimeout(function () {
      P.addXP(xp); if (pearls) P.addPearls(pearls);
      P.checkAchievements();
      Z.store.save();
    }, 350);
  }

  function summaryHTML(sum, xp, pearls, notes, completed, o) {
    var z = Z.ZONES[sum.zone], c = sum.counts;
    var dots = sum.grid ? Array.from(sum.grid).map(function (s) { return '<i class="q-' + ({ '🔵': 'p', '🟢': 'g', '🟡': 'o', '⚪': 'm' }[s] || 'm') + '"></i>'; }).join('') : '';
    var finds = D.found.map(function (f) {
      var cr = Z.CREATURE[f.id];
      return '<div class="find-chip' + (f.isNew ? ' new' : '') + '"><img alt="" src="' + Z.creatureThumb(f.id, 56) + '"><span>' + cr.name + '</span>' + (f.isNew ? '<em>تازه</em>' : '') + '</div>';
    });
    var uniq = {}; finds = finds.filter(function (h, i) { var id = D.found[i].id; if (uniq[id]) return false; uniq[id] = 1; return true; });
    return '<div class="sum-head"><small>' + (o.mode === 'daily' ? 'جزر و مد #' + Z.fa(Z.tideNumber()) : (completed ? 'غواصی کامل شد' : 'بازگشت به سطح')) + '</small>' +
      '<div class="sum-depth"><b>' + Z.fa(sum.depth) + '</b><span>متر</span></div><div class="sum-zone">' + z.name + '</div></div>' +
      (notes.length ? '<div class="sum-notes">' + notes.map(function (n) { return '<span>' + n + '</span>'; }).join('') + '</div>' : '') +
      '<div class="sum-grid">' + dots + '</div>' +
      '<div class="stat-row">' +
        '<div><b>' + Z.faPercent(sum.sync) + '</b><span>هماهنگی</span></div>' +
        '<div><b>' + Z.fa(sum.breaths) + '</b><span>نفس</span></div>' +
        '<div><b>' + Z.fa(c.perfect) + '</b><span>عالی</span></div>' +
        '<div><b>×' + Z.fa(1 + 0.25 * Math.min(8, sum.bestCombo), (1 + 0.25 * Math.min(8, sum.bestCombo)) % 1 ? 2 : 0) + '</b><span>بهترین زنجیره</span></div>' +
      '</div>' +
      (finds.length ? '<div class="sum-finds">' + finds.join('') + '</div>' : '<p class="muted center small">این بار موجودی ندیدی؛ آرام‌تر نفس بکش تا دریا خودش را نشانت دهد.</p>') +
      '<div class="reward-row"><span class="rw xp">+' + Z.fa(xp) + ' XP</span>' + (pearls ? '<span class="rw pearl">+' + Z.fa(pearls) + ' مروارید</span>' : '') + '</div>';
  }

  function summaryActions(o, sum) {
    var acts = [];
    if (o.mode === 'daily') {
      acts.push({ text: 'اشتراک نتیجه', cls: 'btn-primary', icon: 'share', keep: true, fn: function () { Z.daily.share(); } });
      acts.push({ text: 'بازگشت', cls: 'btn-ghost', fn: function () { Z.ui.go('home'); } });
    } else {
      acts.push({ text: 'دوباره شیرجه بزن', cls: 'btn-primary', icon: 'mask', fn: function () { Z.ui.go('dive', o); } });
      acts.push({ text: 'خانه', cls: 'btn-ghost', fn: function () { Z.ui.go('home'); } });
    }
    return acts;
  }

  function frame(dt) {
    var oc = D.ocean, s = D.ses; if (!s) return;
    if (D.countdown > 0 && !D.paused) {
      D.countdown -= dt;
      var c = Z.$('#dive-count'), n = Math.ceil(D.countdown);
      var txt = n > 0 ? Z.fa(n) : '';
      if (c.dataset.n !== txt) { c.dataset.n = txt; c.innerHTML = txt ? '<b>' + txt + '</b><span>آماده‌ی شیرجه</span>' : ''; if (txt) A.sfx.tick(n === 1); }
      if (D.countdown <= 0) { c.classList.remove('show'); startNow(); }
    }
    var running = D.started && !D.paused && !D.done;
    if (running) {
      var ev = s.update(dt, D.pressed);
      for (var i = 0; i < ev.length; i++) {
        var e = ev[i];
        if (e.type === 'phase') { A.breath.phase(e.phase, e.dur); setPhaseText(); Z.haptic(6); }
        else if (e.type === 'breath') onBreath(e);
        else if (e.type === 'end') { endDive(false); break; }
      }
    }
    oc.depth = s.depth;
    oc.speed = running ? Z.clamp((s.depth - oc.view) / 60, 0, 3) + 0.15 : 0.05;
    oc.update(dt); oc.render();
    // حلقه‌ی نفس
    var g = oc.g, w = oc.w, h = oc.h, cx = w / 2, cy = h * 0.5, mn = Math.min(w, h);
    var rMin = mn * 0.13, rMax = mn * 0.34, ph = s.phase();
    var gR = ph.type === 'in' ? Z.lerp(rMin, rMax, Z.easeInOut(ph.k)) : ph.type === 'hold' ? rMax : ph.type === 'out' ? Z.lerp(rMax, rMin, Z.easeInOut(ph.k)) : rMin;
    if (!D.started) gR = rMin + (rMax - rMin) * 0.15 * (1 + Math.sin(oc.t * 2));
    var inDur = (s.ph.filter(function (p) { return p[0] === 'in'; })[0] || ['in', 4])[1];
    var outDur = (s.ph.filter(function (p) { return p[0] === 'out'; })[0] || ['out', 4])[1];
    if (!D.userR) D.userR = rMin;
    D.userR += (D.pressed ? (rMax - rMin) / inDur : -(rMax - rMin) / outDur) * dt;
    D.userR = Z.clamp(D.userR, rMin, rMax);
    var match = !D.started || (D.pressed === s.expected()) || s.inGrace();
    var calm = s.calm, zc = oc.colors(oc.view).glow;
    g.setTransform(oc.dpr, 0, 0, oc.dpr, 0, 0);
    g.globalCompositeOperation = 'lighter';
    var gl = g.createRadialGradient(cx, cy, D.userR * 0.4, cx, cy, D.userR * 1.9);
    var gcol = match ? [110, 245, 240] : [255, 140, 120];
    gl.addColorStop(0, Z.rgb(gcol, 0.28 + calm * 0.25)); gl.addColorStop(1, Z.rgb(gcol, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, D.userR * 1.9, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'source-over';
    var og = g.createRadialGradient(cx - D.userR * 0.3, cy - D.userR * 0.35, D.userR * 0.05, cx, cy, D.userR);
    og.addColorStop(0, 'rgba(255,255,255,0.95)'); og.addColorStop(0.45, Z.rgb(Z.lerpColor([170, 240, 255], zc, 0.3), 0.75)); og.addColorStop(1, Z.rgb(match ? [40, 170, 200] : [200, 90, 90], 0.5));
    g.fillStyle = og; g.beginPath(); g.arc(cx, cy, D.userR, 0, 6.283); g.fill();
    // حلقه‌ی راهنما
    g.lineWidth = 3; g.strokeStyle = 'rgba(235,252,255,0.9)';
    g.beginPath(); g.arc(cx, cy, gR, 0, 6.283); g.stroke();
    g.lineWidth = 1; g.strokeStyle = 'rgba(235,252,255,0.18)';
    g.beginPath(); g.arc(cx, cy, rMax + 14, 0, 6.283); g.stroke();
    if (D.started) {
      g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,226,150,0.9)';
      g.beginPath(); g.arc(cx, cy, rMax + 14, -Math.PI / 2, -Math.PI / 2 + ph.k * 6.283); g.stroke();
    }
    // عمق‌سنج
    var gx = 20, gy0 = h * 0.24, gy1 = h * 0.78, mapY = function (d) { return gy0 + Math.log(1 + d / 10) / Math.log(1101) * (gy1 - gy0); };
    g.lineWidth = 2; g.strokeStyle = 'rgba(200,240,255,0.22)'; g.beginPath(); g.moveTo(gx, gy0); g.lineTo(gx, gy1); g.stroke();
    g.fillStyle = 'rgba(200,240,255,0.45)';
    Z.ZONES.forEach(function (z) { if (z.from > 0) g.fillRect(gx - 4, mapY(z.from) - 0.5, 8, 1); });
    var my = mapY(oc.view);
    g.fillStyle = 'rgba(255,230,160,0.95)'; g.beginPath(); g.arc(gx, my, 5, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,230,160,0.25)'; g.beginPath(); g.arc(gx, my, 11, 0, 6.283); g.fill(); g.globalCompositeOperation = 'source-over';
    // متن‌های شناور
    g.textAlign = 'center'; g.font = '700 16px ' + Z.FONT;
    for (var k = D.floats.length - 1; k >= 0; k--) {
      var f = D.floats[k]; f.y -= 26 * dt; f.a -= dt * 0.55;
      if (f.a <= 0) { D.floats.splice(k, 1); continue; }
      g.globalAlpha = Z.clamp(f.a, 0, 1); g.fillStyle = f.c; g.fillText(f.t, f.x, f.y);
    }
    g.globalAlpha = 1;
    // ذرات دم و حباب‌های بازدم
    if (running) {
      D.bubbleT -= dt; D.sparkT -= dt;
      if (ph.type === 'out' && !D.pressed && D.bubbleT <= 0) { D.bubbleT = 0.12; oc.burst(cx + Z.rand(-D.userR * 0.4, D.userR * 0.4), cy - D.userR * 0.8, 2); }
      if (ph.type === 'in' && D.pressed && D.sparkT <= 0 && !Z.state.settings.reduceMotion) {
        D.sparkT = 0.05;
        var a = Math.random() * 6.283, r0 = rMax * 1.5;
        oc.sparks.push({ x: cx + Math.cos(a) * r0, y: cy + Math.sin(a) * r0, vx: -Math.cos(a) * r0 * 1.1, vy: -Math.sin(a) * r0 * 1.1, life: 0.8, max: 0.8, c: Z.rgb(zc), s: 1.6 });
      }
    }
    // HUD
    D.hudT -= dt;
    if (D.hudT <= 0) {
      D.hudT = 0.1;
      hud('dive-depth', Z.fa(oc.view));
      hud('dive-time', s.dur ? Z.faTime(Math.max(0, s.dur - s.t)) : Z.faTime(s.t));
      hud('dive-left', D.started ? Z.fa(Math.ceil(ph.left)) : '');
    }
    if (D.shake > 0 && !Z.state.settings.reduceMotion) {
      D.shake -= dt; var m = D.shake * 9;
      D.cv.style.transform = 'translate(' + Z.rand(-m, m).toFixed(1) + 'px,' + Z.rand(-m, m).toFixed(1) + 'px)';
      if (D.shake <= 0) D.cv.style.transform = '';
    }
  }

  Z.screens = Z.screens || {};
  Z.screens.dive = {
    full: true,
    enter: enter, leave: leave, frame: frame,
    pause: function () { if (D.started && !D.paused && !D.done) pause(); },
    back: function () { if (D.done) { Z.ui.go('home'); return true; } if (!D.paused) pause(); return true; },
    resize: function () { if (D.ocean) D.ocean.resize(); }
  };
})(window.Z = window.Z || {});
