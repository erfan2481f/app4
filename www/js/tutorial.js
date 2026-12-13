/* ژرفا — آموزش تعاملی ۵ مرحله‌ای: لمس آب، نفس با حلقه، کشف موجود، بطری روزانه، پایان */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress, U = Z.ui;
  var ocean = null, cv = null, step = -1, T = {}, replay = false, holding = false, finishing = false, token = 0;

  var STEPS = [
    { title: 'اقیانوس را لمس کن', text: 'اینجا اقیانوسِ توست. روی آب بزن و صدایش را بشنو.' },
    { title: 'نفس با حلقه', text: 'وقتی حلقه بزرگ می‌شود، انگشتت را روی صفحه نگه دار تا دم بگیری. وقتی کوچک می‌شود، رها کن تا بازدم بکشی.' },
    { title: 'موجودات را پیدا کن', text: 'هر چه هماهنگ‌تر نفس بکشی، پایین‌تر می‌روی و موجودات بیشتری از کنارت رد می‌شوند. روی دلقک‌ماهی بزن تا کشفش کنی.' },
    { title: 'بطریِ روزانه', text: 'هر روز یک «جزر و مد» برای همه‌ی غواص‌ها یکی است؛ همان قانون، همان موجودِ ویژه، همان پیامِ بطری. بطری را باز کن.' },
    { title: 'آماده‌ای', text: 'ماموریت‌های روزانه، تقویم همراهی، میکسر صدا، آکواریوم و چنگ موج هم منتظرت هستند. اولین شیرجه را خودت بزن.' }
  ];

  function later(fn, ms) {
    var tk = token;
    setTimeout(function () { if (tk === token && U.cur === 'tut') fn(); }, ms);
  }
  function setText(t) { var e = Z.$('#tut-text'); if (e) e.textContent = t; }
  function clearNext() { var b = Z.$('#tut-next'); if (b) b.remove(); }
  function showNext(label, fn) {
    clearNext();
    var b = Z.h('button', { class: 'btn btn-primary', id: 'tut-next', type: 'button', html: '<span>' + label + '</span>' });
    b.style.pointerEvents = 'auto'; b.style.marginTop = '12px';
    b.addEventListener('click', function () { A.sfx.tap(); fn(); });
    Z.$('#tut-card').appendChild(b);
  }
  function setCard(i) {
    var s = STEPS[i], card = Z.$('#tut-card');
    Z.$('#tut-step').textContent = 'گام ' + Z.fa(i + 1) + ' از ' + Z.fa(STEPS.length);
    Z.$('#tut-title').textContent = s.title;
    setText(s.text); clearNext();
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    Z.$('#tut-dots').innerHTML = STEPS.map(function (_, k) { return '<i class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"></i>'; }).join('');
  }

  function go(i) {
    if (i >= STEPS.length) { finish(false); return; }
    A.breath.stop();
    token++; step = i; T = { t: 0, n: 0, done: false };
    setCard(i);
    var W = ocean.w, H = ocean.h;
    if (i === 0) { ocean.depth = 14; ocean.speed = 0; T.auto = 0.5; }
    if (i === 1) {
      ocean.depth = 46; ocean.speed = 0;
      T.pre = 2.4; T.begun = false; T.s = 0; T.age = 0; T.ph = 'in'; T.match = 0; T.total = 0; T.good = 0; T.cycles = 0; T.u = 0;
    }
    if (i === 2) { ocean.depth = 120; ocean.speed = 0.15; T.respawn = 0.3; T.sw = null; }
    if (i === 3) {
      ocean.depth = 260; ocean.speed = 0.1;
      T.b = { x: W / 2, y: H + 70, rot: 0 }; T.open = false; T.corkT = 0;
    }
    if (i === 4) {
      ocean.depth = 40; ocean.speed = 0.5; T.target = 900;
      showNext('برو به خانه', function () { finish(false); });
    }
    if (i > 0) { A.sfx.whoosh(); ocean.burst(W / 2, H * 0.6, 16, true); }
  }
  function next() { go(step + 1); }

  function finish(skipped) {
    if (finishing) return; finishing = true; token++;
    A.breath.stop();
    if (!replay) {
      var s = Z.state;
      s.onboarded = true;
      if (!s.creatures.clownfish) P.recordSighting('clownfish');
      if (!skipped) { P.addXP(60); P.addPearls(20); }
      Z.store.dirty(); Z.store.save();
      P.checkAchievements();
    }
    A.sfx.chime(7, 0.5);
    setTimeout(function () { finishing = false; U.go('home'); }, 60);
  }

  // ---------- ورودی لمس ----------
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onDown(e) {
    e.preventDefault();
    var p = pos(e); holding = true;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    if (step === 0) tap0(p); else if (step === 2) tap2(p); else if (step === 3) tap3(p);
    else { ocean.ripple(p.x, p.y, 0.8); ocean.burst(p.x, p.y, 4, false); }
  }
  function onUp() { holding = false; }
  function onMove(e) {
    if (!holding || step === 1) return;
    var now = performance.now();
    if (now - (T.lastMove || 0) < 110) return; T.lastMove = now;
    var p = pos(e); ocean.ripple(p.x, p.y, 0.5); ocean.burst(p.x, p.y, 1, false);
  }

  // ---------- گام ۱: لمس آب ----------
  function tap0(p) {
    ocean.ripple(p.x, p.y, 1); ocean.burst(p.x, p.y, 7, false);
    A.sfx.bubble(); A.sfx.chime(T.n * 2 + 1, 0.45, (p.x / ocean.w) * 2 - 1); Z.haptic(10);
    T.n++;
    if (T.done) return;
    if (T.n >= 3) {
      T.done = true; setText('عالی! حالا بیا نفس بکشیم.');
      ocean.spark(p.x, p.y, 22, '#ffe39b'); A.sfx.chime(9, 0.5);
      later(next, 1000);
    } else setText(STEPS[0].text + ' (' + Z.fa(T.n) + ' از ۳)');
  }
  function frame0(dt) {
    if (T.n === 0) { T.auto -= dt; if (T.auto <= 0) { ocean.ripple(ocean.w / 2, ocean.h * 0.38, 0.6); T.auto = 1.9; } }
  }

  // ---------- گام ۲: نفس با حلقه ----------
  function guideR(s) {
    var c = s % 8;
    return c < 4 ? Z.easeInOut(c / 4) : 1 - Z.easeInOut((c - 4) / 4);
  }
  function endCycle() {
    var r = T.total > 0 ? T.match / T.total : 0;
    T.match = 0; T.total = 0; T.cycles++;
    var q = r >= 0.9 ? 'perfect' : r >= 0.75 ? 'good' : r >= 0.6 ? 'ok' : 'miss';
    setText({ perfect: 'عالی! کاملاً هماهنگ بودی.', good: 'خوب بود! همین‌طور ادامه بده.', ok: 'بد نیست؛ کمی دقیق‌تر با حلقه همراه شو.', miss: 'با حلقه هماهنگ شو: نگه‌دار = دم، رها کن = بازدم.' }[q]);
    if (q !== 'miss') {
      T.good++; A.sfx.chime(4 + T.good * 2, 0.45); Z.haptic([8, 30, 8]);
      ocean.spark(ocean.w / 2, ocean.h * 0.38, 18, '#9ffcff');
    } else A.sfx.soft();
    if (!T.done && (T.good >= 2 || T.cycles >= 5)) {
      T.done = true; A.breath.stop();
      later(function () { setText(T.good >= 2 ? 'آفرین! نفست با اقیانوس هماهنگ شد.' : 'با تمرین بهتر می‌شود؛ در شیرجه هم فرصت داری.'); }, 50);
      later(next, 1700);
    }
  }
  function frame1(dt) {
    if (!T.begun) {
      T.pre -= dt;
      if (T.pre <= 0) { T.begun = true; T.s = 0; T.age = 0; T.ph = 'in'; A.breath.start(); A.breath.phase('in', 4); }
    } else {
      T.s += dt; T.age += dt;
      var ph = (T.s % 8) < 4 ? 'in' : 'out';
      if (ph !== T.ph) {
        T.ph = ph; T.age = 0;
        if (!T.done) A.breath.phase(ph, 4);
        Z.haptic(8);
        if (ph === 'in') endCycle();
      }
      if (!T.done) {
        var want = ph === 'in';
        T.match += (holding === want || T.age < 0.45) ? dt : 0; T.total += dt;
      }
    }
    T.u += ((holding ? 1 : 0) - T.u) * Math.min(1, dt * 2.4);
  }
  function overlay1() {
    var g = ocean.g, w = ocean.w, cx = w / 2, cy = ocean.h * 0.38;
    var rMin = 44, rMax = Math.min(w * 0.34, 128);
    var gr = T.begun ? guideR(T.s) : 0, rg = rMin + (rMax - rMin) * gr;
    var ru = rMin * 0.78 + (rMax * 0.94 - rMin * 0.78) * T.u;
    var want = T.ph === 'in', okNow = T.begun && (holding === want || T.age < 0.45);
    var glow = g.createRadialGradient(cx, cy, ru * 0.2, cx, cy, ru * 1.7);
    glow.addColorStop(0, 'rgba(110,255,240,' + (okNow ? 0.34 : 0.16) + ')'); glow.addColorStop(1, 'rgba(60,200,230,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, ru * 1.7, 0, 6.283); g.fill();
    var orb = g.createRadialGradient(cx - ru * 0.25, cy - ru * 0.3, ru * 0.1, cx, cy, ru);
    orb.addColorStop(0, 'rgba(210,255,252,0.55)'); orb.addColorStop(0.6, 'rgba(70,210,230,0.28)'); orb.addColorStop(1, 'rgba(40,150,220,0.1)');
    g.fillStyle = orb; g.beginPath(); g.arc(cx, cy, ru, 0, 6.283); g.fill();
    g.strokeStyle = okNow ? 'rgba(140,255,240,0.9)' : 'rgba(140,200,230,0.5)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, ru, 0, 6.283); g.stroke();
    g.strokeStyle = 'rgba(255,226,150,0.95)'; g.lineWidth = 3; g.setLineDash([2, 7]); g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, rg, 0, 6.283); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    g.font = '900 22px ' + Z.FONT;
    g.fillText(!T.begun ? 'آماده شو…' : T.done ? 'آفرین' : (T.ph === 'in' ? 'دَم' : 'بازدم'), cx, cy - 6);
    g.font = '700 12px ' + Z.FONT; g.fillStyle = 'rgba(230,250,255,0.85)';
    if (T.begun && !T.done) g.fillText(T.ph === 'in' ? 'نگه دار' : 'رها کن', cx, cy + 16);
    g.textBaseline = 'alphabetic';
  }

  // ---------- گام ۳: کشف موجود ----------
  function spawnClown() {
    T.sw = ocean.swim(Z.CREATURE.clownfish, { size: 84, speed: 26, ring: true, y: Z.rand(ocean.h * 0.24, ocean.h * 0.46), label: 'روی من بزن' });
  }
  function tap2(p) {
    ocean.ripple(p.x, p.y, 0.7);
    var s = ocean.hitSwimmer(p.x, p.y);
    if (!s || s.c.id !== 'clownfish' || T.done) { A.sfx.bubble(); return; }
    T.done = true; s.ring = false; s.label = 'دلقک‌ماهی'; s.v *= 0.4;
    ocean.spark(s.x, s.y, 30, '#ffe39b'); ocean.burst(s.x, s.y, 12, true);
    A.sfx.discover('common');
    if (!replay) { P.recordSighting('clownfish'); P.addXP(30); }
    setText('دلقک‌ماهی کشف شد! از حالا او را در دانشنامه و آکواریومت می‌بینی.');
    later(next, 2100);
  }
  function frame2(dt) {
    if (!T.done && (!T.sw || ocean.swimmers.indexOf(T.sw) < 0)) {
      T.respawn -= dt;
      if (T.respawn <= 0) { spawnClown(); T.respawn = 0.8; }
    }
    if (Math.random() < dt * 0.35) {
      var c = Z.CREATURE[Z.pickRandom(['bluetang', 'moonjelly', 'turtle', 'seahorse'])];
      if (c) ocean.swim(c, { alpha: 0.65, size: Z.rand(44, 66), y: Z.rand(ocean.h * 0.5, ocean.h * 0.8) });
    }
  }

  // ---------- گام ۴: بطری ----------
  function bottlePos() { return T.b ? { x: T.b.x, y: T.b.y + Math.sin(T.t * 1.6) * 6 } : { x: 0, y: 0 }; }
  function tap3(p) {
    var b = bottlePos();
    ocean.ripple(p.x, p.y, 0.7);
    if (T.open || Math.hypot(p.x - b.x, p.y - b.y) > 62) { A.sfx.bubble(); return; }
    T.open = true; T.corkT = 0;
    A.sfx.bubbles(8); A.sfx.chime(6, 0.45); Z.haptic([10, 40, 10]);
    ocean.spark(b.x, b.y, 26, '#ffe39b'); ocean.burst(b.x, b.y, 10, true);
    var dl = Z.daily.today();
    setText('«' + dl.bottle[0] + '»' + (dl.bottle[1] ? ' — ' + dl.bottle[1] : ''));
    showNext('ادامه', next);
  }
  function frame3(dt) {
    if (!T.b) return;
    var ty = ocean.h * 0.42;
    T.b.y += (ty - T.b.y) * Math.min(1, dt * 1.6);
    T.b.rot = Math.sin(T.t * 1.1) * 0.22 + (T.open ? -0.5 : 0);
    if (T.open) T.corkT += dt;
  }
  function overlay3() {
    var g = ocean.g, b = bottlePos(), W = 1;
    g.save(); g.translate(b.x, b.y); g.rotate(T.b.rot); g.scale(1.5 * W, 1.5 * W);
    var gl = g.createRadialGradient(0, 0, 8, 0, 0, 90);
    gl.addColorStop(0, 'rgba(255,230,160,0.35)'); gl.addColorStop(1, 'rgba(255,230,160,0)');
    g.fillStyle = gl; g.fillRect(-90, -90, 180, 180);
    g.beginPath();
    g.moveTo(-8, -46); g.lineTo(-8, -26); g.quadraticCurveTo(-26, -18, -26, 0); g.lineTo(-26, 30); g.quadraticCurveTo(-26, 44, -12, 44);
    g.lineTo(12, 44); g.quadraticCurveTo(26, 44, 26, 30); g.lineTo(26, 0); g.quadraticCurveTo(26, -18, 8, -26); g.lineTo(8, -46); g.closePath();
    var gg = g.createLinearGradient(-26, 0, 26, 0);
    gg.addColorStop(0, 'rgba(190,245,255,0.6)'); gg.addColorStop(0.5, 'rgba(120,220,240,0.22)'); gg.addColorStop(1, 'rgba(190,245,255,0.5)');
    g.fillStyle = gg; g.fill(); g.strokeStyle = 'rgba(225,252,255,0.9)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,241,205,0.95)'; g.fillRect(-9, -4, 18, 34);
    g.strokeStyle = 'rgba(160,110,50,0.6)'; g.lineWidth = 1;
    for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-6, 3 + i * 7); g.lineTo(6, 3 + i * 7); g.stroke(); }
    if (!T.open) { g.fillStyle = '#c99a5b'; g.fillRect(-9, -56, 18, 11); }
    else if (T.corkT < 1.3) {
      var k = Z.easeOut(Math.min(1, T.corkT / 0.7));
      g.globalAlpha = Math.max(0, 1 - T.corkT / 1.3); g.fillStyle = '#c99a5b';
      g.save(); g.translate(14 * k, -56 - 70 * k); g.rotate(k * 2.4); g.fillRect(-9, -5, 18, 11); g.restore(); g.globalAlpha = 1;
    }
    g.restore();
    if (!T.open) {
      var a = 0.55 + 0.35 * Math.sin(T.t * 4);
      g.strokeStyle = 'rgba(255,230,160,' + a.toFixed(3) + ')'; g.lineWidth = 2;
      g.beginPath(); g.arc(b.x, b.y, 66 + Math.sin(T.t * 4) * 3, 0, 6.283); g.stroke();
    }
  }

  // ---------- گام ۵: پایان ----------
  function frame4(dt) {
    ocean.depth += (T.target - ocean.depth) * Math.min(1, dt * 0.25);
    if (Math.random() < dt * 0.6) {
      var ids = ['clownfish', 'bluetang', 'moonjelly', 'turtle', 'dolphin', 'manta', 'lanternfish'];
      var c = Z.CREATURE[Z.pickRandom(ids)];
      if (c) ocean.swim(c, { alpha: 0.8, size: Z.rand(44, 72), y: Z.rand(ocean.h * 0.15, ocean.h * 0.5) });
    }
  }

  function frame(dt) {
    if (!ocean) return;
    T.t = (T.t || 0) + dt;
    if (step === 0) frame0(dt); else if (step === 1) frame1(dt); else if (step === 2) frame2(dt); else if (step === 3) frame3(dt); else if (step === 4) frame4(dt);
    ocean.update(dt); ocean.render();
    if (step === 1) overlay1(); else if (step === 3) overlay3();
  }

  Z.screens = Z.screens || {};
  Z.screens.tut = {
    full: true,
    enter: function (params) {
      replay = !!(params && params.replay); finishing = false; holding = false;
      cv = Z.$('#tut-cv');
      if (!ocean) {
        ocean = new Z.Ocean(cv, { dprCap: 1.5, depth: 14 });
        cv.addEventListener('pointerdown', onDown);
        cv.addEventListener('pointerup', onUp);
        cv.addEventListener('pointercancel', onUp);
        cv.addEventListener('lostpointercapture', onUp);
        cv.addEventListener('pointermove', onMove);
      }
      ocean.resize();
      ocean.swimmers.length = 0; ocean.bubbles.length = 0; ocean.ripples.length = 0; ocean.sparks.length = 0;
      ocean.depth = ocean.view = 14; ocean.speed = 0;
      A.setMood('home');
      Z.$('#tut-skip').onclick = function () { A.sfx.soft(); finish(true); };
      go(0);
    },
    leave: function () { token++; A.breath.stop(); holding = false; if (ocean) ocean.speed = 0; },
    frame: frame,
    resize: function () { if (ocean) ocean.resize(); },
    back: function () { finish(true); return true; }
  };
})(window.Z = window.Z || {});
