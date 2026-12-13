/* ژرفا — ترسیم رویه‌ای موجودات دریایی روی canvas (بدون تصویر و ایموجی) */
(function (Z) {
  'use strict';
  var S = false, SIL = 'rgba(150,200,230,0.16)', GLOW = false;
  function col(c) { return S ? SIL : c; }
  function fill(g, c, a) { g.globalAlpha = (a === undefined ? 1 : a) * baseA; g.fillStyle = col(c); g.fill(); g.globalAlpha = baseA; }
  function stroke(g, c, w, a) { g.globalAlpha = (a === undefined ? 1 : a) * baseA; g.strokeStyle = col(c); g.lineWidth = w; g.stroke(); g.globalAlpha = baseA; }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.0001, r), 0, Math.PI * 2); }
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, Math.max(0.0001, rx), Math.max(0.0001, ry), rot || 0, 0, Math.PI * 2); }
  var baseA = 1, U = 0.01;
  function glowDot(g, x, y, r, c, a) {
    if (S) return;
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = (a || 1) * baseA; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.globalAlpha = baseA;
  }
  function eye(g, x, y, r, iris) {
    if (S) return;
    circ(g, x, y, r); fill(g, '#ffffff');
    circ(g, x + r * 0.15, y, r * 0.62); fill(g, iris || '#0b1020');
    circ(g, x + r * 0.3, y - r * 0.3, r * 0.22); fill(g, '#ffffff', 0.9);
  }

  // ---------- ماهی ----------
  function fish(g, d, t) {
    var hh = d.h * 0.5, sw = Math.sin(t * 6) * 0.05, sp = d.sp || '';
    var tailX = sp === 'rattail' || d.tail === 'thin' ? -0.25 : -0.3;
    if (sp === 'wings' || sp === 'soft') baseA *= 0.82;
    // دم
    g.beginPath();
    if (d.tail === 'fork') { g.moveTo(tailX, 0); g.quadraticCurveTo(-0.42, -hh * 0.4 + sw, -0.52, -hh * 1.05 + sw); g.quadraticCurveTo(-0.44, sw * 0.6, -0.52, hh * 1.05 + sw); g.quadraticCurveTo(-0.42, hh * 0.4 + sw, tailX, 0); }
    else if (d.tail === 'lunate') { g.moveTo(tailX, 0); g.lineTo(-0.5, -hh * 1.8 + sw); g.quadraticCurveTo(-0.42, sw, -0.5, hh * 1.8 + sw); g.closePath(); }
    else if (d.tail === 'thin') { g.moveTo(tailX, -hh * 0.3); g.quadraticCurveTo(-0.45, -hh * 0.1 + sw, -0.62, sw * 1.6); g.quadraticCurveTo(-0.45, hh * 0.1 + sw, tailX, hh * 0.3); g.closePath(); }
    else { g.moveTo(tailX, 0); g.quadraticCurveTo(-0.5, -hh * 1.2 + sw, -0.48, sw); g.quadraticCurveTo(-0.5, hh * 1.2 + sw, tailX, 0); }
    fill(g, d.pat === 'tang' ? d.c2 : d.c1, 0.95);
    // باله‌ی پشتی
    g.beginPath(); g.moveTo(0.18, -hh * 0.82); g.quadraticCurveTo(0.0, -hh - d.fin * 0.9, -0.2, -hh * 0.55); g.lineTo(-0.05, -hh * 0.7); g.closePath();
    fill(g, d.c1, 0.85);
    if (sp === 'wings') { // باله‌های بال‌مانند
      var fl = Math.sin(t * 2.4) * 0.12;
      g.beginPath(); g.moveTo(0.12, 0); g.quadraticCurveTo(0.0, hh * 2.6 + fl, -0.22, hh * 2.2 + fl); g.quadraticCurveTo(-0.05, hh, 0.12, 0); fill(g, '#dff1ff', 0.35);
      g.beginPath(); g.moveTo(0.12, 0); g.quadraticCurveTo(0.0, -hh * 2.4 - fl, -0.2, -hh * 2.0 - fl); g.quadraticCurveTo(-0.05, -hh, 0.12, 0); fill(g, '#dff1ff', 0.3);
    }
    // بدن
    var nose = sp === 'lure' ? 0.46 : 0.5, top = sp === 'rattail' ? 1.6 : 1.33;
    g.beginPath(); g.moveTo(nose, sp === 'lure' ? -hh * 0.2 : 0);
    g.bezierCurveTo(0.42, -hh * top, 0.02, -hh * top, tailX, -hh * 0.18);
    g.lineTo(tailX, hh * 0.18);
    g.bezierCurveTo(0.02, hh * (sp === 'belly' ? 2.1 : top), 0.42, hh * top, nose, sp === 'lure' ? hh * 0.25 : 0);
    g.closePath();
    if (!S) {
      var gr = g.createLinearGradient(0, -hh, 0, hh);
      gr.addColorStop(0, d.c1); gr.addColorStop(0.62, d.c1); gr.addColorStop(1, d.pat === 'belly' || d.pat === 'none' || d.pat === 'spots' || d.pat === 'lights' ? d.c2 : d.c1);
      g.globalAlpha = baseA; g.fillStyle = gr; g.fill();
    } else fill(g, SIL);
    // نقش‌ها
    if (!S) {
      g.save(); g.clip();
      if (d.pat === 'bands') {
        [0.3, 0.05, -0.2].forEach(function (x, i) {
          g.beginPath(); g.ellipse(x, 0, 0.045 - i * 0.008, hh * 1.4, 0, 0, Math.PI * 2);
          g.fillStyle = '#1a1010'; g.fill();
          g.beginPath(); g.ellipse(x, 0, 0.03 - i * 0.006, hh * 1.4, 0, 0, Math.PI * 2); g.fillStyle = d.c2; g.fill();
        });
      } else if (d.pat === 'tang') {
        g.beginPath(); g.moveTo(0.3, -hh * 0.4); g.quadraticCurveTo(0.0, hh * 0.3, -0.28, -hh * 0.6); g.quadraticCurveTo(0.0, -hh * 0.1, 0.3, -hh * 0.4);
        g.lineWidth = hh * 0.35; g.strokeStyle = '#0b1640'; g.stroke();
      } else if (d.pat === 'spots') {
        for (var i = 0; i < 9; i++) { circ(g, 0.3 - i * 0.07, (i % 3 - 1) * hh * 0.45, 0.012); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill(); }
      }
      g.restore();
      if (d.pat === 'lights' || d.pat === 'belly') {
        var pulse = 0.6 + 0.4 * Math.sin(t * 3);
        for (var j = 0; j < 7; j++) {
          var lx = 0.3 - j * 0.085, ly = hh * (d.pat === 'belly' ? 0.82 : 0.55);
          glowDot(g, lx, ly, 0.04, d.glow || '#7fe8ff', pulse * (GLOW ? 1 : 0.5));
          circ(g, lx, ly, 0.008); fill(g, '#ffffff', 0.9);
        }
      }
    }
    // باله‌ی سینه‌ای
    var pf = Math.sin(t * 5) * 0.25;
    g.beginPath(); g.ellipse(0.16, hh * 0.25, 0.08, hh * 0.22, 0.6 + pf, 0, Math.PI * 2); fill(g, d.pat === 'tang' ? d.c2 : d.c1, 0.6);
    // ویژگی‌های خاص
    if (sp === 'bill') { g.beginPath(); g.moveTo(0.48, -0.012); g.lineTo(0.86, 0); g.lineTo(0.48, 0.012); fill(g, d.c1); }
    if (sp === 'lobe') { [[0.05, 1], [-0.12, 1], [0.05, -1]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1] * hh * 1.1, 0.05, 0.025, p[1] * 0.8 + pf, 0, Math.PI * 2); fill(g, d.c1, 0.9); }); }
    if (sp === 'belly') { ell(g, 0.08, hh * 0.9, 0.17, hh * 0.85); fill(g, '#3a3248', 0.85); }
    if (sp === 'tripod') {
      g.beginPath(); g.moveTo(0.1, hh * 0.6); g.lineTo(0.16, 0.36); g.moveTo(-0.05, hh * 0.6); g.lineTo(-0.1, 0.36); g.moveTo(-0.45, hh * 0.3); g.lineTo(-0.55, 0.36);
      stroke(g, d.c2, 0.012, 0.9);
    }
    if (sp === 'dome') {
      ell(g, 0.26, -hh * 0.75, 0.2, hh * 0.95); fill(g, '#bfefff', 0.18); stroke(g, '#dffaff', 0.008, 0.6);
      if (!S) { ell(g, 0.28, -hh * 0.7, 0.04, 0.025, -0.6 + Math.sin(t) * 0.3); fill(g, d.c2); glowDot(g, 0.28, -hh * 0.7, 0.07, 'rgba(125,255,176,0.6)', GLOW ? 1 : 0.4); }
    }
    if (sp === 'lure') {
      var lx2 = 0.52 + Math.sin(t * 1.7) * 0.03, ly2 = -hh * 1.9;
      g.beginPath(); g.moveTo(0.2, -hh * 1.05); g.quadraticCurveTo(0.42, -hh * 2.4, lx2, ly2); stroke(g, d.c1, 0.012);
      glowDot(g, lx2, ly2, 0.16, d.glow || '#9dfff0', (0.7 + 0.3 * Math.sin(t * 4)) * (GLOW ? 1 : 0.6));
      circ(g, lx2, ly2, 0.025); fill(g, '#eafffb');
      // دندان‌ها
      if (!S) { g.beginPath(); for (var k = 0; k < 5; k++) { var tx = 0.46 - k * 0.04; g.moveTo(tx, -hh * 0.18); g.lineTo(tx - 0.012, hh * 0.05); g.lineTo(tx - 0.024, -hh * 0.18); } fill(g, '#f0f0f0', 0.85); }
    }
    if (sp === 'barbel') {
      var bx = 0.3 + Math.sin(t * 2) * 0.04;
      g.beginPath(); g.moveTo(0.38, hh * 0.6); g.quadraticCurveTo(0.35, hh * 3, bx, hh * 4.2); stroke(g, '#2a2433', 0.008);
      glowDot(g, bx, hh * 4.2, 0.06, '#ff4d6d', GLOW ? 1 : 0.5);
      glowDot(g, 0.36, -hh * 0.05, 0.06, '#ff3355', GLOW ? 0.9 : 0.4);
    }
    var big = sp === 'lure' || sp === 'rattail' || d.pat === 'lights' || sp === 'hatchet' || sp === 'soft' || sp === 'wings' || sp === 'belly';
    if (sp !== 'dome') eye(g, sp === 'lure' ? 0.3 : 0.34, sp === 'lure' ? -hh * 0.55 : -hh * 0.25, big ? 0.05 : 0.035);
    baseA = curA;
  }

  // ---------- عروس دریایی و شانه‌دار ----------
  function jelly(g, d, t) {
    var p = Math.sin(t * 2.4), sx = 1 + p * 0.07, sy = 1 - p * 0.06;
    if (d.ring === 'comb') {
      ell(g, 0, 0, 0.22, 0.38);
      if (!S) { var gr = g.createRadialGradient(0, -0.1, 0.02, 0, 0, 0.4); gr.addColorStop(0, 'rgba(230,250,255,0.55)'); gr.addColorStop(1, 'rgba(160,220,255,0.12)'); g.fillStyle = gr; g.globalAlpha = baseA; g.fill(); } else fill(g, SIL);
      stroke(g, '#e6fbff', 0.01, 0.5);
      if (!S) for (var r = 0; r < 8; r++) {
        var ax = Math.cos(r / 8 * Math.PI * 2) * 0.2;
        for (var k = 0; k < 9; k++) {
          var yy = -0.32 + k * 0.08, hue = (t * 120 + k * 40 + r * 25) % 360;
          var xx = ax * Math.sqrt(Math.max(0, 1 - Math.pow(yy / 0.38, 2)));
          circ(g, xx, yy, 0.014); g.fillStyle = 'hsla(' + hue + ',100%,70%,0.9)'; g.fill();
        }
      }
      return;
    }
    g.save(); g.scale(sx, sy);
    // شاخک‌ها
    for (var i = 0; i < d.ten; i++) {
      var x0 = -0.28 + 0.56 * (i / Math.max(1, d.ten - 1)), ph = t * 2 + i;
      g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + Math.sin(ph) * 0.08, 0.22, x0 + Math.sin(ph + 1) * 0.1, 0.5 + (i % 3) * 0.06);
      stroke(g, d.ring === 'atolla' ? '#ff6b8a' : d.c1, 0.008, 0.55);
    }
    // بازوهای دهانی
    if (d.ring === 'clover') for (var m = 0; m < 4; m++) { g.beginPath(); g.moveTo(-0.06 + m * 0.04, 0); g.quadraticCurveTo(-0.1 + m * 0.07 + Math.sin(t * 1.5 + m) * 0.05, 0.2, -0.04 + m * 0.03, 0.34); stroke(g, d.c2, 0.022, 0.5); }
    // چتر
    g.beginPath(); g.moveTo(-0.32, 0); g.bezierCurveTo(-0.32, -0.42, 0.32, -0.42, 0.32, 0); g.quadraticCurveTo(0, -0.06, -0.32, 0);
    if (!S) {
      var gb = g.createRadialGradient(0, -0.18, 0.02, 0, -0.1, 0.36);
      gb.addColorStop(0, d.ring === 'atolla' ? 'rgba(255,90,110,0.95)' : 'rgba(240,250,255,0.75)'); gb.addColorStop(1, d.ring === 'atolla' ? 'rgba(120,10,40,0.8)' : 'rgba(170,215,255,0.25)');
      g.fillStyle = gb; g.globalAlpha = baseA; g.fill();
    } else fill(g, SIL);
    stroke(g, d.ring === 'atolla' ? '#ff8aa0' : '#eefaff', 0.01, 0.6);
    if (!S && d.ring === 'clover') for (var q = 0; q < 4; q++) { ell(g, -0.15 + q * 0.1, -0.13, 0.04, 0.05); stroke(g, d.c2, 0.014, 0.75); }
    if (!S && d.ring === 'atolla') {
      for (var a = 0; a < 10; a++) {
        var ang = t * 3 + a * 0.63, rx = Math.cos(ang) * 0.24, ry = -0.12 + Math.sin(ang) * 0.06;
        glowDot(g, rx, ry, 0.07, d.c2, (0.5 + 0.5 * Math.sin(t * 6 + a)) * (GLOW ? 1 : 0.5));
      }
    }
    g.restore();
  }

  // ---------- سرپایان ----------
  function ceph(g, d, t) {
    var ty = d.t;
    if (ty === 'dumbo') {
      var fl = Math.sin(t * 3) * 0.5;
      [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(s * 0.2, -0.22, 0.13, 0.07, s * (0.5 + fl * 0.4), 0, Math.PI * 2); fill(g, d.c1, 0.9); });
      g.beginPath(); g.moveTo(-0.24, 0.05); g.bezierCurveTo(-0.26, -0.42, 0.26, -0.42, 0.24, 0.05);
      for (var i = 0; i <= 6; i++) { var x = 0.24 - i * 0.08; g.quadraticCurveTo(x - 0.04, 0.2 + Math.sin(t * 2 + i) * 0.03, x - 0.08, 0.05); }
      g.closePath(); fill(g, d.c1);
      ell(g, 0, -0.2, 0.12, 0.08); fill(g, d.c2, 0.5);
      eye(g, -0.09, -0.06, 0.04); eye(g, 0.09, -0.06, 0.04);
      return;
    }
    if (ty === 'vamp') {
      var op = 0.5 + 0.5 * Math.sin(t * 1.5);
      g.beginPath(); g.moveTo(0, -0.38); g.quadraticCurveTo(0.2, -0.3, 0.16, -0.05);
      g.quadraticCurveTo(0.34 + op * 0.08, 0.2, 0.22, 0.4); g.quadraticCurveTo(0.08, 0.28, 0, 0.42); g.quadraticCurveTo(-0.08, 0.28, -0.22, 0.4);
      g.quadraticCurveTo(-0.34 - op * 0.08, 0.2, -0.16, -0.05); g.quadraticCurveTo(-0.2, -0.3, 0, -0.38); fill(g, d.c1);
      [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(s * 0.13, -0.3, 0.07, 0.035, s * 0.6, 0, Math.PI * 2); fill(g, d.c1); });
      eye(g, -0.07, -0.08, 0.045, '#1b3a80'); eye(g, 0.07, -0.08, 0.045, '#1b3a80');
      [[0.22, 0.4], [-0.22, 0.4], [0, 0.42]].forEach(function (p) { glowDot(g, p[0], p[1], 0.07, d.c2, GLOW ? 0.9 : 0.4); });
      return;
    }
    if (ty === 'bigfin') {
      g.beginPath(); g.moveTo(0, -0.42); g.quadraticCurveTo(0.08, -0.3, 0.05, -0.18); g.lineTo(-0.05, -0.18); g.quadraticCurveTo(-0.08, -0.3, 0, -0.42); fill(g, d.c1);
      [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(s * 0.09, -0.36, 0.1, 0.04, s * 0.3 + Math.sin(t * 2) * 0.2 * s, 0, Math.PI * 2); fill(g, d.c1, 0.85); });
      for (var a = 0; a < 8; a++) {
        var ox = -0.05 + a * 0.014, ex = -0.25 + a * 0.07 + Math.sin(t * 0.8 + a) * 0.02;
        g.beginPath(); g.moveTo(ox, -0.17); g.lineTo(ox + (ex - ox) * 0.5, -0.12); g.lineTo(ex, 0.55); stroke(g, d.c2, 0.006, 0.8);
      }
      eye(g, 0, -0.2, 0.025);
      return;
    }
    // ماهی مرکب
    var giant = ty === 'giant', len = giant ? 0.55 : 0.5;
    for (var k = 0; k < (giant ? 10 : 8); k++) {
      var ph = t * 2.2 + k * 0.7, L2 = giant && k < 2 ? 0.6 : 0.32;
      g.beginPath(); g.moveTo(0.18, (k - 4) * 0.012);
      g.quadraticCurveTo(0.3 + L2 * 0.4, (k - 4) * 0.03 + Math.sin(ph) * 0.04, 0.2 + L2, (k - 4) * 0.035 + Math.sin(ph + 1) * 0.06);
      stroke(g, d.c1, giant && k < 2 ? 0.01 : 0.016, 0.9);
    }
    g.beginPath(); g.moveTo(0.2, -0.07); g.bezierCurveTo(0, -0.1, -len * 0.6, -0.07, -len, 0); g.bezierCurveTo(-len * 0.6, 0.07, 0, 0.1, 0.2, 0.07); g.closePath(); fill(g, d.c1);
    g.beginPath(); g.moveTo(-len + 0.02, 0); g.lineTo(-len + 0.14, -0.1); g.lineTo(-len + 0.18, 0); g.lineTo(-len + 0.14, 0.1); g.closePath(); fill(g, d.c2, 0.85);
    if (d.dots && !S) for (var j = 0; j < 12; j++) glowDot(g, 0.12 - j * 0.045, (j % 2 ? -1 : 1) * 0.03, 0.035, d.dots, (0.5 + 0.5 * Math.sin(t * 5 + j)) * (GLOW ? 1 : 0.6));
    eye(g, 0.15, -0.02, giant ? 0.055 : 0.035);
  }

  // ---------- نهنگ، دلفین و کوسه‌نهنگ ----------
  function whale(g, d, t) {
    var sw = Math.sin(t * 2.5) * 0.06, ty = d.t;
    g.beginPath(); g.moveTo(-0.38, 0); g.quadraticCurveTo(-0.46, -0.02 + sw, -0.52, -0.1 + sw); g.quadraticCurveTo(-0.47, sw * 0.5, -0.52, 0.1 + sw); g.quadraticCurveTo(-0.46, 0.02 + sw, -0.38, 0);
    if (ty === 'shark') { g.moveTo(-0.38, 0); g.lineTo(-0.54, -0.2 + sw); g.lineTo(-0.48, sw); g.lineTo(-0.52, 0.12 + sw); g.closePath(); }
    fill(g, d.c1);
    g.beginPath();
    if (ty === 'sperm') { g.moveTo(0.5, -0.06); g.lineTo(0.5, 0.08); g.quadraticCurveTo(0.45, 0.14, 0.2, 0.13); g.quadraticCurveTo(-0.15, 0.12, -0.4, 0.02); g.lineTo(-0.4, -0.02); g.quadraticCurveTo(-0.1, -0.12, 0.15, -0.13); g.quadraticCurveTo(0.48, -0.14, 0.5, -0.06); }
    else if (ty === 'dolphin') { g.moveTo(0.52, 0.02); g.lineTo(0.44, 0.0); g.quadraticCurveTo(0.35, -0.12, 0.05, -0.11); g.quadraticCurveTo(-0.25, -0.08, -0.4, -0.01); g.lineTo(-0.4, 0.01); g.quadraticCurveTo(-0.15, 0.1, 0.15, 0.09); g.quadraticCurveTo(0.4, 0.07, 0.52, 0.02); }
    else { g.moveTo(0.5, -0.02); g.quadraticCurveTo(0.48, -0.12, 0.2, -0.13); g.quadraticCurveTo(-0.15, -0.12, -0.4, -0.02); g.lineTo(-0.4, 0.02); g.quadraticCurveTo(-0.1, 0.12, 0.2, 0.12); g.quadraticCurveTo(0.48, 0.1, 0.5, 0.03); }
    g.closePath();
    if (!S) { var gr = g.createLinearGradient(0, -0.13, 0, 0.13); gr.addColorStop(0, d.c1); gr.addColorStop(0.6, d.c1); gr.addColorStop(1, d.c2); g.globalAlpha = baseA; g.fillStyle = gr; g.fill(); } else fill(g, SIL);
    // باله‌ها
    g.beginPath(); g.moveTo(ty === 'sperm' ? -0.15 : 0.0, -0.1); g.lineTo(ty === 'sperm' ? -0.2 : -0.08, ty === 'dolphin' ? -0.22 : -0.17); g.lineTo(ty === 'sperm' ? -0.27 : -0.12, -0.08); g.closePath(); fill(g, d.c1);
    g.beginPath(); g.ellipse(0.18, 0.1, 0.08, 0.025, 0.6 + Math.sin(t * 2) * 0.2, 0, Math.PI * 2); fill(g, d.c1, 0.9);
    if (!S && ty === 'shark') for (var i = 0; i < 22; i++) { circ(g, 0.38 - (i % 8) * 0.09, -0.08 + Math.floor(i / 8) * 0.045, 0.01); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill(); }
    if (!S && ty === 'sperm') for (var w = 0; w < 6; w++) { g.beginPath(); g.moveTo(0.1 - w * 0.08, 0.02); g.lineTo(0.06 - w * 0.08, 0.06); stroke(g, '#2e323b', 0.006, 0.6); }
    eye(g, ty === 'sperm' ? 0.2 : (ty === 'dolphin' ? 0.36 : 0.38), ty === 'sperm' ? 0.05 : -0.01, 0.018);
  }

  function turtle(g, d, t) {
    var f = Math.sin(t * 2.2) * 0.35;
    [[0.15, -0.12, -1], [0.15, 0.12, 1]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1] * 1.4, 0.16, 0.05, p[2] * (0.7 + f), 0, Math.PI * 2); fill(g, d.c1); });
    [[-0.2, -0.12, -1], [-0.2, 0.12, 1]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1] * 1.2, 0.08, 0.035, p[2] * (0.4 - f * 0.5), 0, Math.PI * 2); fill(g, d.c1); });
    ell(g, 0.36, 0, 0.09, 0.065); fill(g, d.c1);
    ell(g, 0, 0, 0.3, 0.2); fill(g, d.c2);
    if (!S) {
      var cells = [[0, 0], [0.13, -0.07], [0.13, 0.07], [-0.13, -0.07], [-0.13, 0.07], [0.0, -0.13], [0.0, 0.13]];
      cells.forEach(function (c) { ell(g, c[0], c[1], 0.07, 0.055); stroke(g, '#bfe3a4', 0.008, 0.55); });
    }
    eye(g, 0.4, -0.02, 0.018);
  }

  function ray(g, d, t) {
    var f = Math.sin(t * 1.8) * 0.12;
    g.beginPath(); g.moveTo(0.3, 0); g.quadraticCurveTo(0.1, -0.1, -0.05, -0.48 + f); g.quadraticCurveTo(-0.1, -0.15, -0.3, 0); g.quadraticCurveTo(-0.1, 0.15, -0.05, 0.48 - f); g.quadraticCurveTo(0.1, 0.1, 0.3, 0);
    fill(g, d.c1);
    g.beginPath(); g.moveTo(-0.3, 0); g.lineTo(-0.6, Math.sin(t * 2) * 0.03); stroke(g, d.c1, 0.01);
    [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(0.31, s * 0.05, 0.04, 0.015, s * 0.4, 0, Math.PI * 2); fill(g, d.c1); });
    if (!S) { ell(g, 0.05, -0.12, 0.08, 0.05, 0.4); fill(g, d.c2, 0.6); ell(g, 0.05, 0.12, 0.08, 0.05, -0.4); fill(g, d.c2, 0.6); }
  }

  function star(g, d, t) {
    var n = d.arms || 5, rot = t * 0.05;
    g.beginPath();
    for (var i = 0; i <= n * 2; i++) {
      var a = rot + i / (n * 2) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.14 : 0.42;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.quadraticCurveTo(Math.cos(a - 0.3) * r * 0.95, Math.sin(a - 0.3) * r * 0.95, x, y);
    }
    g.closePath(); fill(g, d.c1);
    if (!S) for (var k = 0; k < n; k++) for (var j = 1; j < 4; j++) {
      var aa = rot + k / n * Math.PI * 2 - Math.PI / 2; circ(g, Math.cos(aa) * j * 0.09, Math.sin(aa) * j * 0.09, 0.016); fill(g, d.c2, 0.9);
    }
  }

  function seahorse(g, d, t) {
    var b = Math.sin(t * 1.6) * 0.02;
    g.save(); g.translate(0, b);
    g.beginPath(); g.moveTo(0.05, -0.38); g.quadraticCurveTo(0.2, -0.36, 0.3, -0.3); g.lineTo(0.3, -0.26); g.quadraticCurveTo(0.18, -0.27, 0.1, -0.24);
    g.quadraticCurveTo(0.18, -0.05, 0.08, 0.12); g.quadraticCurveTo(0.0, 0.28, 0.05, 0.36); g.quadraticCurveTo(0.12, 0.44, 0.03, 0.46); g.quadraticCurveTo(-0.06, 0.44, -0.02, 0.34);
    g.quadraticCurveTo(-0.08, 0.2, -0.06, 0.05); g.quadraticCurveTo(-0.1, -0.15, -0.04, -0.3); g.quadraticCurveTo(-0.02, -0.38, 0.05, -0.38); g.closePath();
    fill(g, d.c1);
    g.beginPath(); g.moveTo(-0.07, -0.05); g.quadraticCurveTo(-0.18 + Math.sin(t * 9) * 0.02, 0.0, -0.08, 0.08); fill(g, d.c2, 0.7);
    if (!S) for (var i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-0.05 + i * 0.004, -0.2 + i * 0.06); g.lineTo(0.09 - i * 0.008, -0.2 + i * 0.06); stroke(g, d.c2, 0.006, 0.5); }
    eye(g, 0.08, -0.31, 0.022);
    g.restore();
  }

  function eel(g, d, t) {
    g.beginPath(); g.moveTo(0.1, 0);
    for (var i = 0; i <= 20; i++) { var x = 0.1 - i * 0.035, y = Math.sin(t * 3 - i * 0.5) * 0.05 * (i / 20); g.lineTo(x, y); }
    stroke(g, d.c1, 0.03);
    var tx = 0.1 - 20 * 0.035, ty = Math.sin(t * 3 - 10) * 0.05;
    glowDot(g, tx, ty, 0.07, d.c2, (0.6 + 0.4 * Math.sin(t * 5)) * (GLOW ? 1 : 0.6));
    var o = 0.1 + Math.sin(t * 1.2) * 0.04;
    g.beginPath(); g.moveTo(0.06, -0.03); g.lineTo(0.5, -0.12 - o); g.quadraticCurveTo(0.36, 0, 0.5, 0.12 + o); g.lineTo(0.06, 0.03); g.closePath();
    fill(g, d.c1);
    if (!S) { g.beginPath(); g.moveTo(0.5, -0.12 - o); g.quadraticCurveTo(0.36, 0, 0.5, 0.12 + o); stroke(g, '#4a3f5a', 0.008); }
    eye(g, 0.12, -0.03, 0.012);
  }

  function iso(g, d, t) {
    var ty = d.t, curl = ty === 'amph' ? 0.5 : (ty === 'shrimp' ? 0.35 : 0.05);
    var seg = ty === 'iso' ? 8 : 7;
    for (var k = 0; k < 7; k++) { var lx = 0.2 - k * 0.07; g.beginPath(); g.moveTo(lx, 0.06); g.lineTo(lx + Math.sin(t * 8 + k) * 0.02, 0.17); stroke(g, d.c2, 0.008, 0.8); }
    for (var i = seg - 1; i >= 0; i--) {
      var a = (i / seg - 0.5) * curl * 2.2, R = 0.42;
      var x = Math.sin(a) * R * 0.9, y = (1 - Math.cos(a)) * R * 0.6 - 0.02;
      ell(g, x * (ty === 'iso' ? 1.1 : 1), y, ty === 'iso' ? 0.07 : 0.06, ty === 'iso' ? 0.13 : 0.09, a);
      fill(g, i % 2 ? d.c1 : d.c2, 0.98);
    }
    var hx = Math.sin(0.5 * curl * 2.2) * 0.42 * 0.9 + 0.04;
    g.beginPath(); g.moveTo(hx, -0.04); g.quadraticCurveTo(hx + 0.2, -0.2 + Math.sin(t * 2) * 0.03, hx + (ty === 'shrimp' ? 0.45 : 0.25), -0.12); stroke(g, d.c2, 0.007, 0.9);
    g.beginPath(); g.moveTo(hx, -0.02); g.quadraticCurveTo(hx + 0.2, -0.06, hx + (ty === 'shrimp' ? 0.4 : 0.22), 0.02 + Math.sin(t * 2.3) * 0.03); stroke(g, d.c2, 0.007, 0.9);
    eye(g, hx - 0.02, -0.04, 0.02, '#111');
  }

  function worm(g, d, t) {
    for (var i = 0; i < 5; i++) {
      var bx = -0.24 + i * 0.12, h = 0.5 + (i % 2) * 0.12, sw = Math.sin(t * 1.2 + i) * 0.05;
      g.beginPath(); g.moveTo(bx, 0.42); g.quadraticCurveTo(bx + sw * 0.5, 0.42 - h * 0.5, bx + sw, 0.42 - h); stroke(g, d.c1, 0.05);
      var px = bx + sw, py = 0.42 - h;
      for (var k = 0; k < 6; k++) { g.beginPath(); g.ellipse(px, py - 0.03, 0.022, 0.06, (k - 2.5) * 0.35 + sw * 2, 0, Math.PI * 2); fill(g, d.c2, 0.9); }
    }
  }

  function cucumber(g, d, t) {
    var b = Math.sin(t * 1.5) * 0.015;
    if (d.t === 'swim') {
      g.beginPath(); g.moveTo(0.25, -0.05); g.quadraticCurveTo(0.35, -0.35 + b * 3, 0.15, -0.3); g.quadraticCurveTo(0.12, -0.15, 0.2, -0.08); fill(g, d.c1, 0.55);
    }
    g.beginPath(); g.moveTo(0.34, 0); g.bezierCurveTo(0.3, -0.16 + b, -0.3, -0.16 + b, -0.36, 0); g.bezierCurveTo(-0.3, 0.12, 0.3, 0.12, 0.34, 0); g.closePath();
    fill(g, d.c1, d.t === 'swim' ? 0.8 : 1);
    if (d.t === 'pig') {
      for (var i = 0; i < 6; i++) { var lx = 0.24 - i * 0.1; g.beginPath(); g.moveTo(lx, 0.08); g.lineTo(lx + Math.sin(t * 3 + i) * 0.02, 0.17); stroke(g, d.c1, 0.024); }
      [[0.2, -0.12], [0.1, -0.14]].forEach(function (p, k) { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + 0.04, p[1] - 0.12, p[0] + 0.02 + Math.sin(t * 2 + k) * 0.03, p[1] - 0.18); stroke(g, d.c1, 0.018); });
    }
    if (!S) { ell(g, 0, -0.04, 0.24, 0.04); fill(g, d.c2, 0.4); }
  }

  function siphon(g, d, t) {
    for (var i = 0; i < 14; i++) {
      var x = 0.45 - i * 0.07, y = Math.sin(t * 1.4 - i * 0.45) * 0.08;
      ell(g, x, y, 0.035, 0.05); fill(g, d.c1, 0.45);
      stroke(g, '#e6fdff', 0.006, 0.5);
      g.beginPath(); g.moveTo(x, y + 0.04); g.quadraticCurveTo(x + Math.sin(t + i) * 0.03, y + 0.15, x - 0.01, y + 0.26); stroke(g, d.c2, 0.004, 0.5);
      if (i % 3 === 0) glowDot(g, x, y, 0.06, d.c2, GLOW ? 0.6 : 0.3);
    }
  }

  function blob(g, d, t) {
    g.beginPath();
    for (var i = 0; i <= 24; i++) {
      var a = i / 24 * Math.PI * 2, r = 0.3 + Math.sin(a * 5 + 1) * 0.04 + Math.sin(a * 9) * 0.02;
      var x = Math.cos(a) * r, y = Math.sin(a) * r * 0.85;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath(); fill(g, d.c1);
    if (!S) for (var k = 0; k < 7; k++) { g.beginPath(); g.arc(Math.cos(k) * 0.12, Math.sin(k * 1.7) * 0.1, 0.06, k, k + 2.2); stroke(g, d.c2, 0.014, 0.8); }
  }

  var R = { fish: fish, jelly: jelly, ceph: ceph, whale: whale, turtle: turtle, ray: ray, star: star, seahorse: seahorse, eel: eel, iso: iso, worm: worm, cucumber: cucumber, siphon: siphon, blob: blob };
  var curA = 1;

  // ترسیم: (x,y) مرکز، size طول تقریبی به پیکسل، t زمان (ثانیه)
  Z.drawCreature = function (g, c, x, y, size, t, opts) {
    opts = opts || {};
    var fn = R[c.draw.k]; if (!fn) return;
    S = !!opts.silhouette; GLOW = !!opts.glow;
    curA = baseA = opts.alpha === undefined ? 1 : opts.alpha;
    g.save();
    g.translate(x, y);
    if (opts.rot) g.rotate(opts.rot);
    g.scale((opts.dir || 1) * size, size);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (GLOW && !S) {
      var gc = c.draw.glow || c.draw.c2;
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, 0.7);
      gr.addColorStop(0, hexA(gc, 0.22)); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.globalAlpha = baseA; g.beginPath(); g.arc(0, 0, 0.7, 0, Math.PI * 2); g.fill();
    }
    try { fn(g, c.draw, t || 0); } catch (e) { /* ignore drawing errors */ }
    g.restore();
    g.globalAlpha = 1; S = false; GLOW = false; baseA = curA = 1;
  };
  function hexA(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); if (!isFinite(n)) return 'rgba(150,220,255,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  Z.hexA = hexA;
  // آیکون مینیاتوری موجود به صورت dataURL (برای کارت‌ها و آواتار)
  var cache = {};
  Z.creatureThumb = function (id, px, sil) {
    var key = id + ':' + px + ':' + (sil ? 1 : 0);
    if (cache[key]) return cache[key];
    var c = Z.CREATURE[id]; if (!c || typeof document === 'undefined') return '';
    var cv = document.createElement('canvas'), dpr = 2; cv.width = cv.height = px * dpr;
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var big = { whale: 1, ray: 1, siphon: 1, eel: 1 }[c.draw.k] ? 0.95 : 0.82;
    Z.drawCreature(g, c, px / 2, px / 2, px * big, 1.3, { silhouette: sil });
    try { cache[key] = cv.toDataURL('image/png'); } catch (e) { cache[key] = ''; }
    return cache[key];
  };
})(window.Z = window.Z || {});
