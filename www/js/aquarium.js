/* ژرفا — آکواریوم زنده، تزئین‌ها، پس‌زمینه‌ها، غذا دادن و دانشنامه‌ی موجودات */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress;

  Z.BACKDROPS = [
    { id: 'lagoon', name: 'لاگون آفتابی', price: 0, top: [40, 170, 205], bot: [10, 95, 150], sand: [222, 196, 150], rays: 0.12 },
    { id: 'reef', name: 'مرجان‌زار', price: 150, top: [26, 120, 175], bot: [12, 60, 120], sand: [235, 205, 170], rays: 0.09, flora: 1 },
    { id: 'night', name: 'شبِ درخشان', price: 300, top: [10, 22, 60], bot: [4, 8, 28], sand: [70, 70, 110], rays: 0, glow: 1 },
    { id: 'ice', name: 'غار یخی', price: 250, top: [130, 200, 230], bot: [40, 110, 160], sand: [220, 235, 245], rays: 0.06, ice: 1 },
    { id: 'vents', name: 'دودکش‌های گرمابی', price: 350, top: [12, 18, 34], bot: [6, 8, 16], sand: [60, 50, 50], rays: 0, vents: 1 }
  ];
  Z.DECOR = [
    { id: 'kelp', name: 'جلبک بلند', price: 30 }, { id: 'rocks', name: 'صخره‌ی مرجانی', price: 40 },
    { id: 'branch', name: 'مرجان شاخ‌گوزنی', price: 45 }, { id: 'brain', name: 'مرجان مغزی', price: 50 },
    { id: 'anemone', name: 'شقایق دریایی', price: 60 }, { id: 'bubbler', name: 'حباب‌ساز', price: 60 },
    { id: 'amphora', name: 'کوزه‌ی باستانی', price: 70 }, { id: 'anchor', name: 'لنگر قدیمی', price: 80 },
    { id: 'clam', name: 'صدف غول‌پیکر', price: 100 }, { id: 'chest', name: 'صندوق گنج', price: 120 },
    { id: 'castle', name: 'قلعه‌ی شنی', price: 150 }, { id: 'lighthouse', name: 'فانوس دریایی کوچک', price: 180 },
    { id: 'wreck', name: 'کشتی غرق‌شده', price: 220 }
  ];
  var DEC = {}; Z.DECOR.forEach(function (d) { DEC[d.id] = d; });
  var BD = {}; Z.BACKDROPS.forEach(function (b) { BD[b.id] = b; });

  // ---------- ترسیم تزئین‌ها ----------
  function decor(g, id, x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    var i;
    switch (id) {
      case 'kelp':
        for (i = 0; i < 4; i++) {
          g.beginPath(); g.moveTo(-0.3 + i * 0.2, 0);
          for (var k = 1; k <= 10; k++) g.lineTo(-0.3 + i * 0.2 + Math.sin(t * 1.2 + k * 0.6 + i) * 0.06 * k / 3, -k * (0.1 + i * 0.012));
          g.strokeStyle = ['#2f9e5b', '#3cb371', '#278a4f', '#45c07c'][i]; g.lineWidth = 0.07; g.stroke();
        }
        break;
      case 'rocks':
        [[-0.25, 0.28, '#5c6a78'], [0.15, 0.36, '#6f7d8c'], [-0.02, 0.22, '#4f5c69']].forEach(function (r) { g.beginPath(); g.ellipse(r[0], -r[1] * 0.5, r[1], r[1] * 0.6, 0, Math.PI, 0); g.fillStyle = r[2]; g.fill(); });
        ['#ff8fa3', '#ffd166', '#7ae7c7'].forEach(function (c, j) { g.beginPath(); g.arc(-0.2 + j * 0.2, -0.3 - (j % 2) * 0.08, 0.05, 0, 6.283); g.fillStyle = c; g.fill(); });
        break;
      case 'branch':
        (function br(x0, y0, a, len, d) {
          if (d === 0) { g.beginPath(); g.arc(x0, y0, 0.03, 0, 6.283); g.fillStyle = '#ffd1dc'; g.fill(); return; }
          var x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = '#ff7a8a'; g.lineWidth = 0.05 * d / 3 + 0.02; g.stroke();
          br(x1, y1, a - 0.45, len * 0.75, d - 1); br(x1, y1, a + 0.45, len * 0.75, d - 1);
        })(0, 0, -Math.PI / 2, 0.32, 4);
        break;
      case 'brain':
        g.beginPath(); g.ellipse(0, 0, 0.42, 0.34, 0, Math.PI, 0); g.fillStyle = '#d8a35c'; g.fill();
        for (i = 0; i < 6; i++) { g.beginPath(); g.arc(-0.2 + i * 0.08, -0.12, 0.12, Math.PI + i * 0.3, Math.PI * 1.7 + i * 0.3); g.strokeStyle = '#a8763a'; g.lineWidth = 0.025; g.stroke(); }
        break;
      case 'anemone':
        for (i = 0; i < 14; i++) {
          var a0 = -Math.PI + i / 13 * Math.PI, sw = Math.sin(t * 2 + i) * 0.08;
          g.beginPath(); g.moveTo(Math.cos(a0) * 0.12, -0.12); g.quadraticCurveTo(Math.cos(a0) * 0.3 + sw, -0.3, Math.cos(a0) * 0.36 + sw * 1.5, -0.42 - Math.sin(a0 + Math.PI) * 0.15);
          g.strokeStyle = i % 2 ? '#ff9ecb' : '#c86bff'; g.lineWidth = 0.05; g.stroke();
        }
        g.beginPath(); g.ellipse(0, -0.05, 0.16, 0.1, 0, 0, 6.283); g.fillStyle = '#b4428f'; g.fill();
        break;
      case 'bubbler':
        g.fillStyle = '#596778'; g.fillRect(-0.12, -0.12, 0.24, 0.12); g.fillStyle = '#7d8c9d'; g.fillRect(-0.05, -0.2, 0.1, 0.08);
        for (i = 0; i < 8; i++) { var by = -0.25 - ((t * 0.6 + i / 8) % 1) * 2.2; g.beginPath(); g.arc(Math.sin(t * 3 + i) * 0.06, by, 0.03 + (i % 3) * 0.01, 0, 6.283); g.strokeStyle = 'rgba(230,250,255,0.75)'; g.lineWidth = 0.012; g.stroke(); }
        break;
      case 'amphora':
        g.rotate(-0.35);
        g.beginPath(); g.moveTo(-0.06, -0.55); g.lineTo(0.06, -0.55); g.quadraticCurveTo(0.05, -0.45, 0.18, -0.3); g.quadraticCurveTo(0.24, -0.1, 0.06, 0); g.lineTo(-0.06, 0); g.quadraticCurveTo(-0.24, -0.1, -0.18, -0.3); g.quadraticCurveTo(-0.05, -0.45, -0.06, -0.55);
        g.fillStyle = '#c0703f'; g.fill(); g.strokeStyle = '#8a4a26'; g.lineWidth = 0.02; g.stroke();
        g.beginPath(); g.moveTo(-0.15, -0.25); g.lineTo(0.15, -0.25); g.strokeStyle = '#e8a06a'; g.lineWidth = 0.03; g.stroke();
        break;
      case 'anchor':
        g.rotate(0.3); g.strokeStyle = '#6b5a4c'; g.lineWidth = 0.07;
        g.beginPath(); g.moveTo(0, -0.6); g.lineTo(0, -0.05); g.moveTo(-0.15, -0.45); g.lineTo(0.15, -0.45); g.stroke();
        g.beginPath(); g.arc(0, -0.25, 0.25, 0.2, Math.PI - 0.2); g.stroke();
        g.beginPath(); g.arc(0, -0.66, 0.06, 0, 6.283); g.stroke();
        break;
      case 'clam':
        var op = 0.25 + 0.25 * Math.max(0, Math.sin(t * 0.6));
        g.beginPath(); g.ellipse(0, -0.08, 0.38, 0.12, 0, 0, Math.PI); g.fillStyle = '#7fa8c9'; g.fill();
        g.save(); g.translate(0, -0.08); g.rotate(-op); g.beginPath(); g.ellipse(0.0, 0, 0.38, 0.2, 0, Math.PI, 0); g.fillStyle = '#9cc4e4'; g.fill(); g.restore();
        var pg = g.createRadialGradient(0, -0.14, 0.01, 0, -0.14, 0.2); pg.addColorStop(0, 'rgba(255,255,255,1)'); pg.addColorStop(1, 'rgba(255,240,250,0)');
        g.fillStyle = pg; g.beginPath(); g.arc(0, -0.14, 0.2, 0, 6.283); g.fill();
        g.beginPath(); g.arc(0, -0.14, 0.07, 0, 6.283); g.fillStyle = '#fff7fb'; g.fill();
        break;
      case 'chest':
        g.fillStyle = '#7a4a24'; g.fillRect(-0.3, -0.3, 0.6, 0.3);
        var lid = 0.2 + 0.25 * Math.max(0, Math.sin(t * 0.5));
        g.save(); g.translate(-0.3, -0.3); g.rotate(-lid); g.fillStyle = '#93582b'; g.fillRect(0, -0.14, 0.6, 0.14); g.restore();
        var cg = g.createRadialGradient(0, -0.32, 0.02, 0, -0.32, 0.35); cg.addColorStop(0, 'rgba(255,220,120,0.9)'); cg.addColorStop(1, 'rgba(255,200,80,0)');
        g.fillStyle = cg; g.beginPath(); g.arc(0, -0.32, 0.35, 0, 6.283); g.fill();
        g.fillStyle = '#e8c15a'; g.fillRect(-0.04, -0.22, 0.08, 0.1);
        break;
      case 'castle':
        g.fillStyle = '#e3c58f';
        g.fillRect(-0.35, -0.35, 0.18, 0.35); g.fillRect(0.17, -0.35, 0.18, 0.35); g.fillRect(-0.17, -0.25, 0.34, 0.25); g.fillRect(-0.08, -0.6, 0.16, 0.6);
        g.fillStyle = '#c9a56a'; [[-0.35, -0.41], [0.17, -0.41], [-0.08, -0.66]].forEach(function (p) { for (var j = 0; j < 3; j++) g.fillRect(p[0] + j * 0.065, p[1], 0.045, 0.06); });
        g.fillStyle = '#2d3a4a'; g.beginPath(); g.arc(0, -0.08, 0.06, Math.PI, 0); g.fillRect(-0.06, -0.08, 0.12, 0.08); g.fill();
        break;
      case 'lighthouse':
        g.beginPath(); g.moveTo(-0.12, 0); g.lineTo(-0.07, -0.6); g.lineTo(0.07, -0.6); g.lineTo(0.12, 0); g.closePath(); g.fillStyle = '#f2f2f2'; g.fill();
        g.fillStyle = '#e04848'; g.fillRect(-0.105, -0.2, 0.21, 0.07); g.fillRect(-0.09, -0.42, 0.18, 0.07);
        g.fillStyle = '#39465a'; g.fillRect(-0.09, -0.72, 0.18, 0.12);
        var ba = t * 1.4;
        g.globalCompositeOperation = 'lighter';
        var lg = g.createRadialGradient(0, -0.66, 0, 0, -0.66, 0.9); lg.addColorStop(0, 'rgba(255,240,180,0.6)'); lg.addColorStop(1, 'rgba(255,240,180,0)');
        g.fillStyle = lg; g.beginPath(); g.moveTo(0, -0.66); g.arc(0, -0.66, 0.9, ba - 0.25, ba + 0.25); g.closePath(); g.fill();
        g.globalCompositeOperation = 'source-over';
        break;
      case 'wreck':
        g.rotate(-0.12);
        g.beginPath(); g.moveTo(-0.6, -0.25); g.lineTo(0.55, -0.25); g.lineTo(0.42, 0); g.lineTo(-0.5, 0); g.closePath(); g.fillStyle = '#5a4130'; g.fill();
        g.strokeStyle = '#3c2b20'; g.lineWidth = 0.02; for (i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-0.55 + i * 0.25, -0.25); g.lineTo(-0.47 + i * 0.22, 0); g.stroke(); }
        g.beginPath(); g.moveTo(-0.05, -0.25); g.lineTo(0.05, -0.85); g.strokeStyle = '#4a3527'; g.lineWidth = 0.04; g.stroke();
        g.beginPath(); g.moveTo(0.05, -0.8); g.quadraticCurveTo(0.3, -0.6, 0.06, -0.4); g.fillStyle = 'rgba(220,210,190,0.45)'; g.fill();
        g.fillStyle = '#1d2a36'; g.beginPath(); g.arc(-0.3, -0.14, 0.04, 0, 6.283); g.arc(0.1, -0.14, 0.04, 0, 6.283); g.fill();
        break;
    }
    g.restore();
  }
  Z.drawDecor = decor;

  function backdrop(g, b, w, h, t, floorY) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, Z.rgb(b.top)); gr.addColorStop(1, Z.rgb(b.bot));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    var i;
    if (b.rays) {
      g.globalCompositeOperation = 'lighter';
      for (i = 0; i < 5; i++) {
        var x0 = w * (0.1 + i * 0.2) + Math.sin(t * 0.3 + i) * 20;
        var lg = g.createLinearGradient(0, 0, 0, floorY); lg.addColorStop(0, 'rgba(255,250,225,' + b.rays + ')'); lg.addColorStop(1, 'rgba(255,250,225,0)');
        g.fillStyle = lg; g.beginPath(); g.moveTo(x0 - 10, 0); g.lineTo(x0 + 18, 0); g.lineTo(x0 + 60 - w * 0.1, floorY); g.lineTo(x0 - 40 - w * 0.1, floorY); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (b.ice) {
      g.fillStyle = 'rgba(230,248,255,0.55)';
      for (i = 0; i < 9; i++) { var ix = i * w / 8, ih = 30 + (i * 37 % 50); g.beginPath(); g.moveTo(ix - 26, 0); g.lineTo(ix + 26, 0); g.lineTo(ix + 4, ih); g.closePath(); g.fill(); }
    }
    if (b.vents) {
      for (i = 0; i < 3; i++) {
        var vx = w * (0.2 + i * 0.3), vh = 70 + i * 20;
        g.fillStyle = '#2a2224'; g.beginPath(); g.moveTo(vx - 22, floorY); g.lineTo(vx - 8, floorY - vh); g.lineTo(vx + 8, floorY - vh); g.lineTo(vx + 22, floorY); g.fill();
        for (var k = 0; k < 6; k++) {
          var sy = floorY - vh - ((t * 25 + k * 30 + i * 13) % 180), sr = 10 + (floorY - vh - sy) * 0.15;
          g.fillStyle = 'rgba(90,80,90,' + Math.max(0, 0.35 - (floorY - vh - sy) / 600).toFixed(3) + ')'; g.beginPath(); g.arc(vx + Math.sin(t + k) * 8, sy, sr, 0, 6.283); g.fill();
        }
        var hg = g.createRadialGradient(vx, floorY - vh, 2, vx, floorY - vh, 40); hg.addColorStop(0, 'rgba(255,120,60,0.6)'); hg.addColorStop(1, 'rgba(255,80,40,0)');
        g.fillStyle = hg; g.beginPath(); g.arc(vx, floorY - vh, 40, 0, 6.283); g.fill();
      }
    }
    if (b.flora) {
      for (i = 0; i < 7; i++) { var fx = (i * 97 + 30) % w; g.fillStyle = ['rgba(255,120,150,0.35)', 'rgba(255,200,90,0.3)', 'rgba(120,230,200,0.3)'][i % 3]; g.beginPath(); g.ellipse(fx, floorY - 6, 26, 40, 0, Math.PI, 0); g.fill(); }
    }
    if (b.glow) {
      g.globalCompositeOperation = 'lighter';
      for (i = 0; i < 40; i++) {
        var px = (i * 83.7) % w, py = (i * 47.3 + Math.sin(t * 0.5 + i) * 10) % floorY, a = 0.3 + 0.3 * Math.sin(t * 2 + i);
        g.fillStyle = 'rgba(80,240,220,' + a.toFixed(2) + ')'; g.beginPath(); g.arc(px, py, 1.6, 0, 6.283); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    g.fillStyle = Z.rgb(b.sand);
    g.beginPath(); g.moveTo(0, h); g.lineTo(0, floorY);
    for (var x = 0; x <= w; x += 20) g.lineTo(x, floorY + Math.sin(x * 0.02) * 5 + Math.sin(x * 0.007 + 1) * 7);
    g.lineTo(w, h); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (i = 0; i < 60; i++) g.fillRect((i * 61.3) % w, floorY + 10 + (i * 29.7) % (h - floorY - 10), 2, 2);
  }

  // ---------- صحنه‌ی آکواریوم ----------
  var S = { cv: null, g: null, w: 1, h: 1, dpr: 1, t: 0, fish: [], food: [], bubbles: [], sparks: [], floorY: 1 };
  function kindOf(c) {
    var k = c.draw.k, sp = c.draw.sp;
    if (k === 'jelly' || k === 'siphon') return 'drift';
    if (k === 'star' || k === 'worm' || k === 'iso' || k === 'cucumber' || k === 'blob' || sp === 'tripod' || k === 'seahorse') return 'floor';
    return 'swim';
  }
  function sizeOf(c) {
    var k = c.draw.k;
    return k === 'whale' ? 118 : k === 'ray' ? 100 : k === 'siphon' ? 120 : k === 'eel' ? 86 : (k === 'iso' || k === 'star' || k === 'blob') ? 46 : k === 'worm' ? 60 : 58;
  }
  function syncFish() {
    var res = Z.state.aquarium.residents.filter(function (id) { return Z.state.creatures[id] && Z.CREATURE[id]; });
    if (!res.length && Z.state.creatures.clownfish) res = ['clownfish'];
    var have = {}; S.fish.forEach(function (f) { have[f.id] = f; });
    S.fish = res.map(function (id, i) {
      if (have[id]) return have[id];
      var c = Z.CREATURE[id], kind = kindOf(c), size = sizeOf(c);
      return { id: id, c: c, kind: kind, size: size, x: Z.rand(size, S.w - size), y: kind === 'floor' ? S.floorY - size * 0.25 : Z.rand(S.h * 0.15, S.floorY - size * 0.8),
        dir: Math.random() < 0.5 ? 1 : -1, v: kind === 'swim' ? Z.rand(18, 34) : 8, ph: Math.random() * 6, t: Math.random() * 10, turn: 0 };
    });
  }
  function resize() {
    var r = S.cv.getBoundingClientRect();
    S.w = Math.max(1, Math.round(r.width)); S.h = Math.max(1, Math.round(r.height)); S.dpr = Math.min(1.75, window.devicePixelRatio || 1);
    S.cv.width = Math.round(S.w * S.dpr); S.cv.height = Math.round(S.h * S.dpr);
    S.floorY = S.h * 0.8;
    S.fish.forEach(function (f) { f.x = Z.clamp(f.x, f.size * 0.5, S.w - f.size * 0.5); if (f.kind === 'floor') f.y = S.floorY - f.size * 0.25; });
  }
  function slotX(i) { return S.w * (0.1 + i * 0.16); }
  function frame(dt) {
    var g = S.g; if (!g) return;
    S.t += dt;
    var w = S.w, h = S.h, b = BD[Z.state.aquarium.backdrop] || BD.lagoon, i, f;
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    backdrop(g, b, w, h, S.t, S.floorY);
    var dec = Z.state.aquarium.decor;
    for (i = 0; i < 6; i++) if (dec[i]) decor(g, dec[i], slotX(i), S.floorY + 4, i % 2 ? 78 : 92, S.t + i);
    // غذا
    for (i = S.food.length - 1; i >= 0; i--) {
      f = S.food[i]; f.y += 26 * dt; f.x += Math.sin(S.t * 2 + f.ph) * 10 * dt; f.life -= dt;
      if (f.y > S.floorY - 2) f.y = S.floorY - 2;
      if (f.life <= 0) { S.food.splice(i, 1); continue; }
      g.fillStyle = '#f2c46d'; g.fillRect(f.x - 1.6, f.y - 1.6, 3.2, 3.2);
    }
    // موجودات
    var glow = !!(b.glow || b.vents);
    S.fish.forEach(function (fi) {
      fi.t += dt;
      if (fi.kind === 'swim') {
        var tgt = null, best = 1e9;
        S.food.forEach(function (fd) { var d = Math.abs(fd.x - fi.x) + Math.abs(fd.y - fi.y); if (d < best) { best = d; tgt = fd; } });
        if (tgt && best < 400) {
          var dx = tgt.x - fi.x, dy = tgt.y - fi.y, dist = Math.hypot(dx, dy) || 1;
          fi.dir = dx >= 0 ? 1 : -1;
          fi.x += dx / dist * 70 * dt; fi.y += dy / dist * 70 * dt;
          if (dist < 10) {
            S.food.splice(S.food.indexOf(tgt), 1);
            for (var k = 0; k < 6; k++) S.sparks.push({ x: tgt.x, y: tgt.y, vx: Z.rand(-40, 40), vy: Z.rand(-40, 20), l: 0.6 });
            A.sfx.bubble(0, 700);
          }
        } else {
          fi.x += fi.dir * fi.v * dt;
          fi.y += Math.sin(fi.t * 0.8 + fi.ph) * 10 * dt;
          if (fi.x > w - fi.size * 0.5) fi.dir = -1; if (fi.x < fi.size * 0.5) fi.dir = 1;
        }
        fi.y = Z.clamp(fi.y, h * 0.1, S.floorY - fi.size * 0.35);
      } else if (fi.kind === 'drift') {
        fi.y += Math.sin(fi.t * 0.6 + fi.ph) * 12 * dt; fi.x += fi.dir * 5 * dt;
        if (fi.x > w - 30) fi.dir = -1; if (fi.x < 30) fi.dir = 1;
        fi.y = Z.clamp(fi.y, h * 0.1, S.floorY - fi.size * 0.6);
      } else {
        fi.x += fi.dir * 3 * dt * (fi.c.draw.k === 'worm' || fi.c.draw.k === 'blob' ? 0 : 1);
        if (fi.x > w - 30) fi.dir = -1; if (fi.x < 30) fi.dir = 1;
      }
      Z.drawCreature(g, fi.c, fi.x, fi.y, fi.size, fi.t + fi.ph, { dir: fi.c.draw.k === 'jelly' || fi.c.draw.k === 'star' ? 1 : fi.dir, glow: glow });
    });
    // حباب و جرقه
    if (Math.random() < dt * 1.2) S.bubbles.push({ x: Z.rand(0, w), y: S.floorY, r: Z.rand(1.5, 4), v: Z.rand(25, 60), ph: Math.random() * 6 });
    for (i = S.bubbles.length - 1; i >= 0; i--) {
      var bb = S.bubbles[i]; bb.y -= bb.v * dt; bb.x += Math.sin(S.t * 3 + bb.ph) * 10 * dt;
      if (bb.y < -10) { S.bubbles.splice(i, 1); continue; }
      g.strokeStyle = 'rgba(230,250,255,0.6)'; g.lineWidth = 1; g.beginPath(); g.arc(bb.x, bb.y, bb.r, 0, 6.283); g.stroke();
    }
    for (i = S.sparks.length - 1; i >= 0; i--) {
      var s = S.sparks[i]; s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.l <= 0) { S.sparks.splice(i, 1); continue; }
      g.fillStyle = 'rgba(255,240,170,' + (s.l * 1.5).toFixed(2) + ')'; g.beginPath(); g.arc(s.x, s.y, 2, 0, 6.283); g.fill();
    }
    var vg = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.4, w / 2, h * 0.5, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,6,16,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  }

  function feed() {
    A.sfx.tap();
    for (var i = 0; i < 18; i++) S.food.push({ x: S.w / 2 + Z.rand(-S.w * 0.3, S.w * 0.3), y: Z.rand(-20, 30), ph: Math.random() * 6, life: 14 });
    var aq = Z.state.aquarium, today = Z.todayKey();
    Z.state.stats.feeds++;
    if (aq.lastFeed !== today) {
      aq.lastFeed = today; P.addXP(10); P.mission('feed', 1);
      Z.ui.toast('ساکنان آکواریوم سیر شدند · +۱۰ XP', 'ok');
    }
    Z.store.dirty(); P.checkAchievements();
  }

  function onTap(e) {
    var r = S.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (var i = S.fish.length - 1; i >= 0; i--) {
      var f = S.fish[i];
      if (Math.abs(x - f.x) < f.size * 0.55 && Math.abs(y - f.y) < f.size * 0.45) { A.sfx.chime(4, 0.35); Z.aquarium.info(f.id); return; }
    }
    var dec = Z.state.aquarium.decor;
    for (var k = 0; k < 6; k++) if (dec[k] && Math.abs(x - slotX(k)) < 40 && y > S.floorY - 90 && y < S.floorY + 20) { A.sfx.soft(); slotSheet(k); return; }
    S.sparks.push({ x: x, y: y, vx: 0, vy: -30, l: 0.5 });
    for (var j = 0; j < 4; j++) S.bubbles.push({ x: x + Z.rand(-6, 6), y: y, r: Z.rand(1.5, 3.5), v: Z.rand(40, 80), ph: Math.random() * 6 });
    A.sfx.bubble();
  }

  // ---------- برگه‌ها ----------
  var AQ = Z.aquarium = {};
  AQ.info = function (id) {
    var c = Z.CREATURE[id], rec = Z.state.creatures[id]; if (!c) return;
    var rar = Z.RARITY[c.rar];
    Z.ui.modal({
      cls: 'creature-modal', title: '',
      body: '<div class="cr-hero zone-' + c.zone + '"><img alt="" src="' + Z.creatureThumb(id, 160, !rec) + '"></div>' +
        '<div class="cr-name">' + (rec ? c.name : '؟؟؟') + '</div>' +
        (rec ? '<div class="cr-sci">' + c.sci + '</div>' : '') +
        '<div class="cr-tags"><span style="color:' + rar.color + '">' + rar.name + '</span><span>' + Z.ZONES[c.zone].name + '</span></div>' +
        (rec ? '<p class="cr-fact">' + c.fact + '</p><div class="cr-meta">' + Z.fa(rec.n) + ' بار دیده شده' + (rec.first ? ' · نخستین بار: ' + Z.jalaliText(rec.first) : '') + '</div>'
          : '<p class="cr-fact muted">هنوز این موجود را ندیده‌ای. در ' + Z.ZONES[c.zone].name + ' زندگی می‌کند؛ با نفس‌های آرام‌تر شانس دیدنش بیشتر می‌شود.</p>'),
      actions: [{ text: 'بستن', cls: 'btn-ghost' }]
    });
  };
  function slotSheet(k) {
    var aq = Z.state.aquarium, cur = aq.decor[k];
    var owned = aq.ownedDecor.filter(function (id) { return aq.decor.indexOf(id) < 0 || id === cur; });
    var list = owned.map(function (id) { return '<button class="pick' + (id === cur ? ' on' : '') + '" data-id="' + id + '"><canvas width="96" height="96" data-dec="' + id + '"></canvas><span>' + DEC[id].name + '</span></button>'; }).join('');
    var m = Z.ui.modal({
      title: 'جایگاه ' + Z.fa(k + 1), icon: 'bag',
      body: (list ? '<div class="pick-grid">' + list + '</div>' : '<p class="muted center">تزئینی برای این جایگاه نداری. از فروشگاه بخر.</p>'),
      actions: [cur ? { text: 'برداشتن تزئین', cls: 'btn-ghost', fn: function () { aq.decor[k] = null; Z.store.dirty(); } } : null, { text: 'بستن', cls: 'btn-text' }].filter(Boolean)
    });
    paintDecorThumbs(m);
    Z.$$('.pick', m).forEach(function (b) {
      b.onclick = function () { aq.decor[k] = b.dataset.id; Z.store.dirty(); A.sfx.tap(); P.checkAchievements(); Z.ui.closeModal(); };
    });
  }
  function paintDecorThumbs(root) {
    Z.$$('canvas[data-dec]', root).forEach(function (cv) { var g = cv.getContext('2d'); g.clearRect(0, 0, 96, 96); decor(g, cv.dataset.dec, 48, 84, 64, 1); });
  }
  AQ.shop = function (tab) {
    tab = tab || 'decor';
    var aq = Z.state.aquarium;
    var items = tab === 'decor' ? Z.DECOR.map(function (d) {
      var own = aq.ownedDecor.indexOf(d.id) >= 0, placed = aq.decor.indexOf(d.id) >= 0;
      return '<div class="shop-item"><canvas width="96" height="96" data-dec="' + d.id + '"></canvas><b>' + d.name + '</b>' +
        (own ? '<button class="btn btn-sm ' + (placed ? 'btn-ghost' : 'btn-primary') + '" data-place="' + d.id + '">' + (placed ? 'چیده شده' : 'بچین') + '</button>'
          : '<button class="btn btn-sm btn-pearl" data-buy="' + d.id + '">' + Z.icon('pearl') + Z.fa(d.price) + '</button>') + '</div>';
    }).join('') : Z.BACKDROPS.map(function (b) {
      var own = aq.owned.indexOf(b.id) >= 0, on = aq.backdrop === b.id;
      return '<div class="shop-item"><div class="bd-sw" style="background:linear-gradient(' + Z.rgb(b.top) + ',' + Z.rgb(b.bot) + ' 75%,' + Z.rgb(b.sand) + ' 76%)"></div><b>' + b.name + '</b>' +
        (own ? '<button class="btn btn-sm ' + (on ? 'btn-ghost' : 'btn-primary') + '" data-bd="' + b.id + '">' + (on ? 'فعال' : 'انتخاب') + '</button>'
          : '<button class="btn btn-sm btn-pearl" data-buybd="' + b.id + '">' + Z.icon('pearl') + Z.fa(b.price) + '</button>') + '</div>';
    }).join('');
    var m = Z.ui.modal({
      title: 'صدف‌فروشی', icon: 'bag', cls: 'shop-modal',
      body: '<div class="seg"><button class="' + (tab === 'decor' ? 'on' : '') + '" data-tab="decor">تزئین‌ها</button><button class="' + (tab === 'bd' ? 'on' : '') + '" data-tab="bd">پس‌زمینه‌ها</button></div>' +
        '<div class="pearl-bal">' + Z.icon('pearl') + '<b>' + Z.fa(Z.state.pearls) + '</b> مروارید</div><div class="shop-grid">' + items + '</div>',
      actions: [{ text: 'بستن', cls: 'btn-ghost' }]
    });
    paintDecorThumbs(m);
    Z.$$('[data-tab]', m).forEach(function (b) { b.onclick = function () { A.sfx.soft(); Z.ui.closeModal(true); AQ.shop(b.dataset.tab); }; });
    Z.$$('[data-buy]', m).forEach(function (b) {
      b.onclick = function () {
        var d = DEC[b.dataset.buy];
        if (!P.spend(d.price)) { A.sfx.error(); Z.ui.toast('مروارید کافی نداری', 'info'); return; }
        aq.ownedDecor.push(d.id);
        var empty = aq.decor.indexOf(null); if (empty >= 0) aq.decor[empty] = d.id;
        A.sfx.coin(); Z.store.dirty(); P.checkAchievements();
        Z.ui.toast(d.name + (empty >= 0 ? ' در آکواریوم چیده شد' : ' خریده شد؛ یک جایگاه را خالی کن'), 'ok');
        Z.ui.closeModal(true); AQ.shop('decor');
      };
    });
    Z.$$('[data-place]', m).forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.place; if (aq.decor.indexOf(id) >= 0) return;
        var empty = aq.decor.indexOf(null);
        if (empty < 0) { Z.ui.toast('همه‌ی جایگاه‌ها پُرند؛ روی یک تزئین در آکواریوم بزن تا برداری', 'info'); return; }
        aq.decor[empty] = id; Z.store.dirty(); A.sfx.tap(); P.checkAchievements(); Z.ui.closeModal(true); AQ.shop('decor');
      };
    });
    Z.$$('[data-bd]', m).forEach(function (b) { b.onclick = function () { aq.backdrop = b.dataset.bd; Z.store.dirty(); A.sfx.tap(); Z.ui.closeModal(true); AQ.shop('bd'); }; });
    Z.$$('[data-buybd]', m).forEach(function (b) {
      b.onclick = function () {
        var bd = BD[b.dataset.buybd];
        if (!P.spend(bd.price)) { A.sfx.error(); Z.ui.toast('مروارید کافی نداری', 'info'); return; }
        aq.owned.push(bd.id); aq.backdrop = bd.id; A.sfx.coin(); Z.store.dirty();
        Z.ui.toast('پس‌زمینه‌ی «' + bd.name + '» فعال شد', 'ok'); Z.ui.closeModal(true); AQ.shop('bd');
      };
    });
  };

  Z.screens = Z.screens || {};
  Z.screens.aqua = {
    tab: true,
    enter: function () {
      if (!S.cv) {
        S.cv = Z.$('#aqua-cv'); S.g = S.cv.getContext('2d', { alpha: false });
        S.cv.addEventListener('pointerdown', onTap);
        Z.$('#aqua-feed').onclick = feed;
        Z.$('#aqua-shop').onclick = function () { A.sfx.tap(); AQ.shop('decor'); };
        Z.$('#aqua-book').onclick = function () { A.sfx.tap(); Z.ui.go('book'); };
      }
      resize(); syncFish();
      var n = P.discovered();
      Z.$('#aqua-count').innerHTML = Z.icon('fish') + Z.fa(n) + ' از ' + Z.fa(Z.CREATURES.length);
      Z.$('#aqua-pearls').innerHTML = Z.icon('pearl') + Z.fa(Z.state.pearls);
      Z.audio.setMood('aquarium');
    },
    frame: frame,
    resize: function () { if (S.cv) resize(); },
    refresh: function () { if (S.cv) { syncFish(); Z.$('#aqua-pearls').innerHTML = Z.icon('pearl') + Z.fa(Z.state.pearls); } }
  };

  // ---------- دانشنامه ----------
  Z.screens.book = {
    full: true,
    enter: function () {
      var body = Z.$('#book-body'), st = Z.state, total = 0, found = 0;
      var html = Z.ZONES.map(function (z) {
        var list = Z.creaturesInZone(z.id), got = list.filter(function (c) { return st.creatures[c.id]; }).length;
        total += list.length; found += got;
        return '<div class="book-zone"><div class="bz-head"><b>' + z.name + '</b><span>' + Z.fa(got) + '/' + Z.fa(list.length) + '</span></div>' +
          '<div class="bz-bar"><i style="width:' + Math.round(got / list.length * 100) + '%"></i></div><div class="book-grid">' +
          list.map(function (c) {
            var k = !!st.creatures[c.id];
            return '<button class="book-card' + (k ? '' : ' unk') + ' r-' + c.rar + '" data-id="' + c.id + '"><img alt="" loading="lazy" src="' + Z.creatureThumb(c.id, 84, !k) + '"><span>' + (k ? c.name : '؟؟؟') + '</span></button>';
          }).join('') + '</div></div>';
      }).join('');
      body.innerHTML = '<div class="book-top glass"><b>' + Z.fa(found) + '</b><span>از ' + Z.fa(total) + ' موجود کشف شده</span><div class="bz-bar big"><i style="width:' + Math.round(found / total * 100) + '%"></i></div></div>' + html;
      Z.$$('.book-card', body).forEach(function (b) { b.onclick = function () { A.sfx.soft(); AQ.info(b.dataset.id); }; });
    }
  };
})(window.Z = window.Z || {});
