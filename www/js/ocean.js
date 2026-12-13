/* ژرفا — رندرکننده‌ی اقیانوس زنده: نور، ذرات، حباب، موج لمسی و موجوداتِ شناور */
(function (Z) {
  'use strict';

  function Ocean(canvas, opts) {
    opts = opts || {};
    this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false });
    this.depth = opts.depth || 0; this.view = this.depth; this.speed = 0;
    this.t = 0; this.parts = []; this.bubbles = []; this.ripples = []; this.swimmers = []; this.sparks = [];
    this.dprCap = opts.dprCap || 2; this.surface = opts.surface !== false;
    this.w = 1; this.h = 1; this.dpr = 1; this.glowBoost = 0; this.tint = null;
    this.resize();
  }
  Ocean.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width || this.cv.clientWidth || 360)), h = Math.max(1, Math.round(r.height || this.cv.clientHeight || 640));
    var dpr = Math.min(this.dprCap, window.devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr && this.parts.length) return;
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    var n = Z.state && Z.state.settings.reduceMotion ? 28 : 70;
    this.parts = [];
    for (var i = 0; i < n; i++) this.parts.push(this._part(true));
  };
  Ocean.prototype._part = function (any) {
    return { x: Math.random() * this.w, y: any ? Math.random() * this.h : this.h + 10, z: Z.rand(0.25, 1), s: Z.rand(0.6, 2.2), ph: Math.random() * 6.28, tw: Math.random() };
  };
  Ocean.prototype.colors = function (d) {
    var zs = Z.ZONES, z = Z.zoneAt(d), nx = zs[Math.min(zs.length - 1, z.id + 1)];
    var k = Z.clamp((d - z.from) / (z.to - z.from), 0, 1);
    if (z.id === zs.length - 1) nx = z;
    var top = Z.lerpColor(z.top, nx.top, Z.smooth(k)), bot = Z.lerpColor(z.bot, nx.bot, Z.smooth(k)), glow = Z.lerpColor(z.glow, nx.glow, k);
    return { top: top, bot: bot, glow: glow, zone: z };
  };
  Ocean.prototype.ripple = function (x, y, strength, color) {
    this.ripples.push({ x: x, y: y, r: 4, a: 0.9 * (strength || 1), v: 90 + 60 * (strength || 1), c: color || null });
    if (this.ripples.length > 30) this.ripples.shift();
  };
  Ocean.prototype.burst = function (x, y, n, big) {
    for (var i = 0; i < (n || 8); i++) {
      this.bubbles.push({ x: x + Z.rand(-12, 12), y: y + Z.rand(-6, 6), r: Z.rand(1.5, big ? 7 : 4.5), vy: Z.rand(40, 110), ph: Math.random() * 6, life: Z.rand(1.4, 3.2) });
    }
    if (this.bubbles.length > 160) this.bubbles.splice(0, this.bubbles.length - 160);
  };
  Ocean.prototype.spark = function (x, y, n, color) {
    for (var i = 0; i < (n || 12); i++) {
      var a = Math.random() * 6.283, v = Z.rand(20, 120);
      this.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: Z.rand(0.6, 1.4), max: 1.4, c: color || '#9ffcff', s: Z.rand(1, 2.6) });
    }
    if (this.sparks.length > 240) this.sparks.splice(0, this.sparks.length - 240);
  };
  Ocean.prototype.swim = function (c, o) {
    o = o || {};
    var dir = o.dir || (Math.random() < 0.5 ? 1 : -1), size = o.size || Z.rand(46, 80);
    var big = { whale: 1.9, ray: 1.4, siphon: 1.8, eel: 1.2 }[c.draw.k] || 1;
    size *= big;
    var s = { c: c, dir: dir, size: size, x: dir > 0 ? -size : this.w + size, y: o.y !== undefined ? o.y : Z.rand(this.h * 0.18, this.h * 0.8),
      v: (o.speed || Z.rand(22, 42)) * (big > 1.5 ? 0.6 : 1), ph: Math.random() * 6, t: 0, label: o.label || null, ring: !!o.ring, alpha: o.alpha || 1, onTap: o.onTap || null, id: Z.uid() };
    if (c.draw.k === 'jelly' || c.draw.k === 'siphon' || c.draw.k === 'blob' || c.draw.k === 'worm' || c.draw.k === 'star') s.v *= 0.45;
    this.swimmers.push(s);
    if (this.swimmers.length > 10) this.swimmers.shift();
    return s;
  };
  Ocean.prototype.hitSwimmer = function (x, y) {
    for (var i = this.swimmers.length - 1; i >= 0; i--) {
      var s = this.swimmers[i];
      if (Math.abs(x - s.x) < s.size * 0.6 && Math.abs(y - s.y) < s.size * 0.5) return s;
    }
    return null;
  };
  Ocean.prototype.update = function (dt) {
    this.t += dt;
    this.view += (this.depth - this.view) * Math.min(1, dt * 2.2);
    var desc = this.speed, i;
    var deep = Z.clamp(this.view / 1500, 0, 1);
    for (i = 0; i < this.parts.length; i++) {
      var p = this.parts[i];
      p.y += (-desc * p.z * 60 + (6 + deep * 4) * p.z) * dt;
      p.x += Math.sin(this.t * 0.4 + p.ph) * 4 * dt * p.z;
      if (p.y < -10) { p.y = this.h + 10; p.x = Math.random() * this.w; }
      if (p.y > this.h + 12) { p.y = -8; p.x = Math.random() * this.w; }
    }
    for (i = this.bubbles.length - 1; i >= 0; i--) {
      var b = this.bubbles[i]; b.life -= dt; b.y -= (b.vy + desc * 40) * dt; b.x += Math.sin(this.t * 5 + b.ph) * 18 * dt;
      if (b.life <= 0 || b.y < -10) this.bubbles.splice(i, 1);
    }
    for (i = this.ripples.length - 1; i >= 0; i--) {
      var r = this.ripples[i]; r.r += r.v * dt; r.a -= dt * 0.75;
      if (r.a <= 0) this.ripples.splice(i, 1);
    }
    for (i = this.sparks.length - 1; i >= 0; i--) {
      var sp = this.sparks[i]; sp.life -= dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= 0.96; sp.vy *= 0.96; sp.vy -= 8 * dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
    for (i = this.swimmers.length - 1; i >= 0; i--) {
      var s = this.swimmers[i]; s.t += dt; s.x += s.dir * s.v * dt; s.y += Math.sin(s.t * 1.1 + s.ph) * 6 * dt - desc * 8 * dt;
      if ((s.dir > 0 && s.x > this.w + s.size * 1.2) || (s.dir < 0 && s.x < -s.size * 1.2) || s.y < -s.size * 2) this.swimmers.splice(i, 1);
    }
  };
  Ocean.prototype.render = function () {
    var g = this.g, w = this.w, h = this.h, d = this.view, col = this.colors(d), i;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    var top = col.top, bot = col.bot;
    if (this.tint) { top = Z.lerpColor(top, this.tint, 0.25); bot = Z.lerpColor(bot, this.tint, 0.15); }
    var gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, Z.rgb(top)); gr.addColorStop(1, Z.rgb(bot));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    // پرتوهای نور خورشید
    var ra = Z.clamp(1 - d / 320, 0, 1) * 0.13;
    if (ra > 0.003) {
      for (i = 0; i < 6; i++) {
        var x0 = w * (0.1 + i * 0.17) + Math.sin(this.t * 0.25 + i * 1.7) * w * 0.05, spread = w * (0.06 + 0.03 * Math.sin(this.t * 0.4 + i));
        var lg = g.createLinearGradient(0, 0, 0, h * 0.95);
        lg.addColorStop(0, 'rgba(255,248,220,' + (ra * (0.7 + 0.3 * Math.sin(this.t * 0.6 + i * 2))) + ')'); lg.addColorStop(1, 'rgba(255,248,220,0)');
        g.fillStyle = lg; g.beginPath(); g.moveTo(x0 - spread * 0.3, 0); g.lineTo(x0 + spread * 0.3, 0); g.lineTo(x0 + spread * 2 - w * 0.15, h); g.lineTo(x0 - spread - w * 0.15, h); g.closePath(); g.fill();
      }
    }
    // سطح آب از زیر
    if (this.surface && d < 45) {
      var sy = Z.lerp(h * 0.16, -40, Z.clamp(d / 45, 0, 1));
      var sg = g.createLinearGradient(0, sy - 60, 0, sy + 50);
      sg.addColorStop(0, 'rgba(220,250,255,0.35)'); sg.addColorStop(0.55, 'rgba(160,235,255,0.16)'); sg.addColorStop(1, 'rgba(120,220,255,0)');
      g.fillStyle = sg; g.fillRect(0, 0, w, sy + 50);
      g.strokeStyle = 'rgba(230,252,255,0.35)'; g.lineWidth = 1.4; g.beginPath();
      for (var x = 0; x <= w; x += 8) { var yy = sy + Math.sin(x * 0.03 + this.t * 1.6) * 4 + Math.sin(x * 0.011 - this.t) * 6; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
      g.stroke();
    }
    // ذرات: پلانکتون / برف دریایی / جرقه‌ی زیستی
    var glowAmt = Z.clamp((d - 200) / 900, 0, 1), gc = col.glow;
    for (i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], tw = 0.5 + 0.5 * Math.sin(this.t * (1 + p.tw * 2) + p.ph);
      var a = (0.18 + 0.35 * p.z) * (glowAmt > 0 ? (0.4 + tw * 0.6) : 1);
      if (glowAmt > 0.15 && p.tw > 0.75) {
        g.fillStyle = 'rgba(' + gc[0] + ',' + gc[1] + ',' + gc[2] + ',' + (a * glowAmt * 0.5).toFixed(3) + ')';
        g.beginPath(); g.arc(p.x, p.y, p.s * 3.2, 0, 6.283); g.fill();
      }
      g.fillStyle = 'rgba(220,245,255,' + a.toFixed(3) + ')';
      g.fillRect(p.x, p.y, p.s * p.z + 0.5, p.s * p.z + 0.5);
    }
    // موج‌های لمسی
    for (i = 0; i < this.ripples.length; i++) {
      var r = this.ripples[i], rc = r.c || 'rgba(170,250,255,';
      g.strokeStyle = rc + Math.max(0, r.a * 0.8).toFixed(3) + ')'; g.lineWidth = 2;
      g.beginPath(); g.arc(r.x, r.y, r.r, 0, 6.283); g.stroke();
      g.strokeStyle = rc + Math.max(0, r.a * 0.35).toFixed(3) + ')'; g.lineWidth = 1;
      g.beginPath(); g.arc(r.x, r.y, r.r * 0.62, 0, 6.283); g.stroke();
    }
    // جرقه‌ها
    for (i = 0; i < this.sparks.length; i++) {
      var s = this.sparks[i], sa = Z.clamp(s.life / s.max, 0, 1);
      g.globalAlpha = sa; g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.s * (0.5 + sa), 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // موجودات
    var glowOn = d > 250;
    for (i = 0; i < this.swimmers.length; i++) {
      var sw = this.swimmers[i];
      if (sw.ring) {
        var rr = sw.size * (0.75 + 0.06 * Math.sin(sw.t * 4));
        g.strokeStyle = 'rgba(255,230,160,' + (0.35 + 0.25 * Math.sin(sw.t * 4)).toFixed(3) + ')'; g.lineWidth = 2;
        g.beginPath(); g.arc(sw.x, sw.y, rr, 0, 6.283); g.stroke();
      }
      Z.drawCreature(g, sw.c, sw.x, sw.y, sw.size, sw.t + sw.ph, { dir: sw.dir, glow: glowOn, alpha: sw.alpha });
      if (sw.label) {
        g.font = '600 12px ' + Z.FONT; g.textAlign = 'center'; g.fillStyle = 'rgba(235,250,255,0.92)';
        g.fillText(sw.label, sw.x, sw.y - sw.size * 0.55);
      }
    }
    // حباب‌ها
    for (i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i], ba = Z.clamp(b.life, 0, 1) * 0.7;
      g.strokeStyle = 'rgba(220,250,255,' + ba.toFixed(3) + ')'; g.lineWidth = 1.1;
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283); g.stroke();
      g.fillStyle = 'rgba(255,255,255,' + (ba * 0.6).toFixed(3) + ')';
      g.beginPath(); g.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, 6.283); g.fill();
    }
    // سایه‌ی لبه‌ها
    var vg = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.5, Math.max(w, h) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,4,12,0.55)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  };
  Z.Ocean = Ocean;
  Z.FONT = '"Vazirmatn","Noto Sans Arabic","Noto Naskh Arabic",Tahoma,sans-serif';
})(window.Z = window.Z || {});
