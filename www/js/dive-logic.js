/* ژرفا — منطق خالصِ غواصی تنفسی (بدون DOM؛ قابل تست با node) */
(function (Z) {
  'use strict';
  var QF = { perfect: 1, good: 0.75, ok: 0.4, miss: 0.1 };
  var SYM = { perfect: '🔵', good: '🟢', ok: '🟡', miss: '⚪' };
  Z.QUALITY_NAME = { perfect: 'عالی', good: 'خوب', ok: 'آرام', miss: 'ناهماهنگ' };
  Z.qualityOf = function (sync) { return sync >= 0.9 ? 'perfect' : sync >= 0.75 ? 'good' : sync >= 0.6 ? 'ok' : 'miss'; };

  function Session(o) {
    var mod = o.mod || {};
    var stretch = mod.stretch || 0;
    this.ph = o.tech.ph.map(function (p) { return [p[0], p[1] + (p[0] === 'in' || p[0] === 'out' ? stretch : 0)]; });
    this.techId = o.tech.id;
    this.ends = []; var acc = 0;
    for (var i = 0; i < this.ph.length; i++) { acc += this.ph[i][1]; this.ends.push(acc); }
    this.cycle = acc;
    this.starts = [0].concat(this.ends.slice(0, -1));
    // مرزهایی که حالت مورد انتظار (فشار/رها) عوض می‌شود
    this.bounds = [];
    for (var j = 0; j < this.ph.length; j++) {
      var prev = this.ph[(j - 1 + this.ph.length) % this.ph.length][0];
      if (exp(prev) !== exp(this.ph[j][0])) this.bounds.push(this.starts[j]);
    }
    this.dur = Math.max(0, (o.duration || 0) * 60);
    this.depth = this.start = o.startDepth || 0;
    this.grace = Z.zoneAt(this.depth).grace;
    this.mod = mod; this.speedMul = mod.speed || 1; this.graceAdd = mod.grace || 0;
    this.t = 0; this.ct = 0; this.pi = 0; this.match = 0; this.total = 0;
    this.combo = 0; this.bestCombo = 0; this.run = 0; this.bestRun = 0; this.calm = 0.5;
    this.breaths = []; this.ended = false; this.finishing = false;
    this.rng = o.rng || Math.random; this.isKnown = o.isKnown || function () { return false; };
    this.featured = o.featured || null; this.guarantee = !!o.guarantee; this.lastEnc = -10; this.encCount = 0;
  }
  function exp(p) { return p === 'in' || p === 'hold'; }
  Session.prototype.expected = function () { return exp(this.ph[this.pi][0]); };
  Session.prototype.phase = function () {
    var p = this.ph[this.pi], el = this.ct - this.starts[this.pi];
    return { type: p[0], dur: p[1], el: el, k: Z.clamp(el / p[1], 0, 1), left: Math.max(0, p[1] - el) };
  };
  Session.prototype.inGrace = function () {
    var pre = this.grace * 0.5, post = this.grace + this.graceAdd;
    for (var i = 0; i < this.bounds.length; i++) {
      var b = this.bounds[i];
      for (var w = -1; w <= 1; w++) {
        var d = this.ct - (b + w * this.cycle);
        if (d >= -pre && d <= post) return true;
      }
    }
    return false;
  };
  Session.prototype.update = function (dt, pressed) {
    var ev = []; if (this.ended) return ev;
    var rem = Math.min(dt, 0.25);
    while (rem > 1e-6 && !this.ended) {
      var step = Math.min(rem, 0.02); rem -= step;
      this.t += step; this.ct += step;
      while (!this.ended && this.ct >= this.ends[this.pi]) {
        this.pi++;
        if (this.pi >= this.ph.length) {
          ev.push(this._complete());
          this.ct -= this.cycle; this.pi = 0;
          if ((this.dur > 0 && this.t >= this.dur - 0.05) || this.finishing) { this.ended = true; ev.push({ type: 'end' }); break; }
        }
        ev.push({ type: 'phase', phase: this.ph[this.pi][0], dur: this.ph[this.pi][1] });
      }
      if (this.ended) break;
      if (!this.inGrace()) { this.total += step; if (!!pressed === this.expected()) this.match += step; }
    }
    return ev;
  };
  Session.prototype._complete = function () {
    var sync = this.total > 0.3 ? this.match / this.total : 0;
    var q = Z.qualityOf(sync);
    if (q === 'perfect' || q === 'good') this.combo++; else if (q === 'miss') this.combo = 0;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.run = q === 'perfect' ? this.run + 1 : 0; this.bestRun = Math.max(this.bestRun, this.run);
    var mult = 1 + 0.25 * Math.min(this.combo, 8);
    var z0 = Z.zoneAt(this.depth);
    var gain = z0.rate * QF[q] * mult * this.speedMul * (this.cycle / 8);
    var from = this.depth;
    this.depth = Math.min(11000, this.depth + gain);
    var z1 = Z.zoneAt(this.depth);
    this.grace = z1.grace;
    this.calm += (sync - this.calm) * 0.35;
    var b = { q: q, sync: sync, gain: this.depth - from, depth: this.depth, zone: z1.id, combo: this.combo, mult: mult, enc: null };
    b.enc = this._encounter(q, z1);
    this.breaths.push(b);
    this.match = 0; this.total = 0;
    return { type: 'breath', b: b, zoneFrom: z0.id, zoneTo: z1.id };
  };
  Session.prototype._encounter = function (q, zone) {
    if (q === 'miss') return null;
    var n = this.breaths.length;
    var p = Math.min(0.5, 0.16 + 0.24 * this.calm) * (this.mod.encounter || 1);
    if (n - this.lastEnc < 2) p *= 0.3;
    if (this.guarantee && this.encCount === 0 && n >= 1) p = 1;
    if (this.rng() >= p) return null;
    var self = this, calm = this.calm, rare = this.mod.rare || 1;
    var pool = Z.creaturesInZone(zone.id);
    if (!pool.length) return null;
    var tot = 0, ws = pool.map(function (c) {
      var w = c.rar === 'c' ? 60 : c.rar === 'r' ? 28 * (0.5 + calm) * rare : (calm > 0.65 ? 7 : 1.5) * rare;
      if (!self.isKnown(c.id)) w *= 1.6;
      if (c.id === self.featured) w *= 3;
      tot += w; return w;
    });
    var x = this.rng() * tot, pick = pool[pool.length - 1];
    for (var i = 0; i < pool.length; i++) { x -= ws[i]; if (x <= 0) { pick = pool[i]; break; } }
    this.lastEnc = n; this.encCount++;
    return pick.id;
  };
  Session.prototype.finish = function () { this.finishing = true; };
  Session.prototype.abort = function () { this.ended = true; };
  Session.prototype.summary = function () {
    var c = { perfect: 0, good: 0, ok: 0, miss: 0 }, ssum = 0, enc = [];
    this.breaths.forEach(function (b) { c[b.q]++; ssum += b.sync; if (b.enc) enc.push(b.enc); });
    var n = this.breaths.length;
    return {
      techId: this.techId, breaths: n, counts: c, sync: n ? ssum / n : 0, depth: this.depth, start: this.start,
      gained: this.depth - this.start, bestCombo: this.bestCombo, bestRun: this.bestRun, sec: this.t, encounters: enc,
      grid: this.breaths.map(function (b) { return SYM[b.q]; }).join(''), zone: Z.zoneAt(this.depth).id
    };
  };
  Z.DiveSession = Session;
  Z.QSYM = SYM;
})(window.Z = window.Z || {});
