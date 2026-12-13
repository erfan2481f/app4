/* ژرفا — «چنگ موج»: اسباب‌بازی صوتیِ لمسی با موج‌های نورانی و گام‌های ایرانی */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress;
  var H = { cv: null, g: null, w: 1, h: 1, dpr: 1, t: 0, ripples: [], plank: [], sparks: [], pairs: {}, ptr: {}, autoT: 1, notes: 0, built: false, rid: 0 };

  function scale() { var id = Z.state.harp.scale; return Z.SCALES.filter(function (s) { return s.id === id; })[0] || Z.SCALES[0]; }
  function noteAt(y) {
    var sc = scale(), len = sc.cents.length, N = len * 2 + 1;
    var idx = Z.clamp(Math.floor((1 - y / H.h) * N), 0, N - 1);
    var oct = Math.floor(idx / len), deg = idx % len;
    return { idx: idx, f: A.mtof(55) * Math.pow(2, oct + sc.cents[deg] / 1200), hue: 170 + idx / N * 140 };
  }
  function play(x, y, vel, auto) {
    var n = noteAt(y);
    A.pluck(n.f, vel, { pan: (x / H.w) * 1.6 - 0.8, bright: 0.12 + (x / H.w) * 0.25, rev: 0.55, delay: 0.22, dec: 2.8, bus: A.buses.sfx });
    H.ripples.push({ id: ++H.rid, x: x, y: y, r: 2, a: 1, v: 70 + vel * 60, hue: n.hue });
    if (H.ripples.length > 26) H.ripples.shift();
    for (var i = 0; i < 6; i++) { var a = Math.random() * 6.283; H.sparks.push({ x: x, y: y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, l: 0.7, hue: n.hue }); }
    if (!auto) {
      H.notes++; P.addHarpNotes(1);
      var c = Z.$('#harp-count'); if (c) c.textContent = Z.fa(Z.state.stats.harpNotes);
      if (H.notes % 25 === 0) P.checkAchievements();
    }
    return n;
  }

  function build() {
    H.cv = Z.$('#harp-cv'); H.g = H.cv.getContext('2d', { alpha: false });
    var down = function (e) {
      e.preventDefault();
      var r = H.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var n = play(x, y, 0.55);
      H.ptr[e.pointerId] = { idx: n.idx, last: performance.now(), x: x, y: y };
      Z.haptic(5);
    };
    var move = function (e) {
      var p = H.ptr[e.pointerId]; if (!p) return;
      var r = H.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
      var n = noteAt(y);
      if ((n.idx !== p.idx && now - p.last > 60) || (Math.hypot(x - p.x, y - p.y) > 70 && now - p.last > 140)) {
        play(x, y, 0.4); p.idx = n.idx; p.last = now; p.x = x; p.y = y;
      }
    };
    var up = function (e) { delete H.ptr[e.pointerId]; };
    H.cv.addEventListener('pointerdown', down); H.cv.addEventListener('pointermove', move);
    H.cv.addEventListener('pointerup', up); H.cv.addEventListener('pointercancel', up);
    Z.$('#harp-auto').onclick = function () {
      Z.state.harp.auto = !Z.state.harp.auto; Z.store.dirty(); A.sfx.soft(); syncUI();
      Z.ui.toast(Z.state.harp.auto ? 'موج خودکار روشن شد؛ فقط گوش بده' : 'موج خودکار خاموش شد', 'ok');
    };
    H.built = true;
  }
  function syncUI() {
    var row = Z.$('#harp-scales');
    row.innerHTML = Z.SCALES.map(function (s) {
      var un = P.isUnlocked('scale', s.id);
      return '<button class="chip glass' + (Z.state.harp.scale === s.id ? ' on' : '') + (un ? '' : ' locked') + '" data-s="' + s.id + '">' + (un ? '' : Z.icon('lock')) + s.name + '<small>' + (un ? s.sub : 'سطح ' + Z.fa(s.lvl)) + '</small></button>';
    }).join('');
    Z.$$('[data-s]', row).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.s;
        if (!P.isUnlocked('scale', id)) { A.sfx.error(); Z.ui.toast('این گام در سطح ' + Z.fa(P.reqLevel('scale', id)) + ' باز می‌شود', 'info'); return; }
        Z.state.harp.scale = id; Z.store.dirty(); A.sfx.chime(4, 0.4); syncUI();
      };
    });
    Z.$('#harp-auto').classList.toggle('on', !!Z.state.harp.auto);
    Z.$('#harp-count').textContent = Z.fa(Z.state.stats.harpNotes);
  }
  function resize() {
    var r = H.cv.getBoundingClientRect();
    H.w = Math.max(1, Math.round(r.width)); H.h = Math.max(1, Math.round(r.height)); H.dpr = Math.min(1.75, window.devicePixelRatio || 1);
    H.cv.width = Math.round(H.w * H.dpr); H.cv.height = Math.round(H.h * H.dpr);
    H.plank = [];
    var n = Z.state.settings.reduceMotion ? 50 : 130;
    for (var i = 0; i < n; i++) H.plank.push({ x: Math.random() * H.w, y: Math.random() * H.h, s: Z.rand(0.6, 1.8), ph: Math.random() * 6, b: 0 });
  }
  function frame(dt) {
    var g = H.g, w = H.w, h = H.h, i, j; if (!g) return;
    H.t += dt; Z.state.stats.harpSec += dt;
    if (Z.state.harp.auto) {
      H.autoT -= dt;
      if (H.autoT <= 0) { H.autoT = Z.rand(0.7, 1.9); play(Z.rand(w * 0.1, w * 0.9), Z.rand(h * 0.15, h * 0.85), Z.rand(0.25, 0.45), true); }
    }
    g.setTransform(H.dpr, 0, 0, H.dpr, 0, 0);
    var gr = g.createRadialGradient(w / 2, h * 0.4, 20, w / 2, h / 2, Math.max(w, h) * 0.8);
    gr.addColorStop(0, '#06304a'); gr.addColorStop(1, '#010a16');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // خطوط راهنمای نت‌ها
    var N = scale().cents.length * 2 + 1;
    g.strokeStyle = 'rgba(120,220,255,0.05)'; g.lineWidth = 1;
    for (i = 1; i < N; i++) { var yy = h - i * h / N; g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
    g.globalCompositeOperation = 'lighter';
    // موج‌ها
    for (i = H.ripples.length - 1; i >= 0; i--) {
      var r = H.ripples[i]; r.r += r.v * dt; r.v *= 0.995; r.a -= dt * 0.33;
      if (r.a <= 0) { H.ripples.splice(i, 1); continue; }
      g.strokeStyle = 'hsla(' + r.hue + ',90%,65%,' + (r.a * 0.75).toFixed(3) + ')'; g.lineWidth = 2.2;
      g.beginPath(); g.arc(r.x, r.y, r.r, 0, 6.283); g.stroke();
      g.strokeStyle = 'hsla(' + r.hue + ',90%,75%,' + (r.a * 0.3).toFixed(3) + ')'; g.lineWidth = 1;
      g.beginPath(); g.arc(r.x, r.y, r.r * 0.7, 0, 6.283); g.stroke();
    }
    // برخورد موج‌ها: جرقه و هارمونی آرام
    for (i = 0; i < H.ripples.length; i++) for (j = i + 1; j < H.ripples.length; j++) {
      var a = H.ripples[i], b = H.ripples[j], key = a.id + '-' + b.id;
      if (H.pairs[key]) continue;
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 30 && Math.abs(a.r + b.r - d) < 4 && a.a > 0.25 && b.a > 0.25) {
        H.pairs[key] = 1;
        var mx = a.x + (b.x - a.x) * (a.r / (a.r + b.r)), my = a.y + (b.y - a.y) * (a.r / (a.r + b.r));
        for (var k = 0; k < 10; k++) { var an = Math.random() * 6.283; H.sparks.push({ x: mx, y: my, vx: Math.cos(an) * 60, vy: Math.sin(an) * 60, l: 0.9, hue: (a.hue + b.hue) / 2 }); }
        A.pluck(noteAt(my).f * 1.5, 0.18, { pan: (mx / w) * 1.6 - 0.8, rev: 0.7, dec: 3.2, bright: 0.05 });
      }
    }
    if (Object.keys(H.pairs).length > 400) H.pairs = {};
    // پلانکتون‌ها
    for (i = 0; i < H.plank.length; i++) {
      var p = H.plank[i];
      p.x += Math.sin(H.t * 0.3 + p.ph) * 3 * dt; p.y += Math.cos(H.t * 0.25 + p.ph) * 3 * dt;
      p.b *= Math.pow(0.2, dt);
      for (j = 0; j < H.ripples.length; j++) {
        var rr = H.ripples[j], dd = Math.abs(Math.hypot(p.x - rr.x, p.y - rr.y) - rr.r);
        if (dd < 8) p.b = Math.max(p.b, rr.a);
      }
      var al = 0.12 + 0.12 * Math.sin(H.t * 2 + p.ph) + p.b * 0.8;
      g.fillStyle = 'rgba(90,255,230,' + al.toFixed(3) + ')';
      g.beginPath(); g.arc(p.x, p.y, p.s + p.b * 2, 0, 6.283); g.fill();
    }
    for (i = H.sparks.length - 1; i >= 0; i--) {
      var s = H.sparks[i]; s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.95; s.vy *= 0.95;
      if (s.l <= 0) { H.sparks.splice(i, 1); continue; }
      g.fillStyle = 'hsla(' + s.hue + ',100%,75%,' + Math.min(1, s.l * 1.4).toFixed(3) + ')';
      g.beginPath(); g.arc(s.x, s.y, 1.8, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }

  Z.screens = Z.screens || {};
  Z.screens.harp = {
    full: true,
    enter: function () {
      if (!H.built) build();
      resize(); syncUI(); A.setMood('off');
      if (!Z.state.seen.harpIntro) {
        Z.state.seen.harpIntro = 1; Z.store.dirty();
        Z.ui.toast('هر جای آب را لمس کن؛ بالا زیرتر، پایین بم‌تر. انگشتت را بکش تا آرپژ بنوازی', 'info', 5200, null, 'harp');
      }
    },
    leave: function () { A.setMood('home'); P.checkAchievements(); Z.store.dirty(); },
    frame: frame,
    resize: function () { if (H.built) resize(); }
  };
})(window.Z = window.Z || {});
