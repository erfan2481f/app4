/* ژرفا — لایه‌های صدای مولدِ دریا، میکسر، تایمر خواب و ضبط WAV */
(function (Z) {
  'use strict';
  var A = Z.audio;
  function C() { return A.ctx; }

  // ---------- کمک‌ها ----------
  function loopNoise(type, dest, filterType, freq, q) {
    var ctx = C(), s = A.noiseSrc(type), f = ctx.createBiquadFilter();
    f.type = filterType || 'lowpass'; f.frequency.value = freq || 800; f.Q.value = q || 0.7;
    s.connect(f); f.connect(dest); s.start(0, Math.random() * 5);
    return { s: s, f: f };
  }
  function oneShotNoise(type, dest, t, dur, ftype, f0, f1, q, peak, att) {
    var ctx = C(), s = A.noiseSrc(type, false), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = ftype; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + (att || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t, Math.random() * 4); s.stop(t + dur + 0.05);
  }
  function osc(type, f, t, dur, dest) {
    var o = C().createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function sendRev(node, amt) { var g = C().createGain(); g.gain.value = amt; node.connect(g); g.connect(A.rev); return g; }
  function pannedGain(dest, pan) { var g = C().createGain(), p = A.pan(pan); g.connect(p); p.connect(dest); return g; }
  function every(a, b) { return function (inst, t) { inst.next = t + Z.rand(a, b); }; }

  // ---------- تعریف لایه‌ها ----------
  var L = [
    { id: 'waves', name: 'موج ساحل', icon: 's_wave', lvl: 1,
      make: function (out) {
        var bed = loopNoise('brown', out, 'lowpass', 380, 0.5); var bg = C().createGain(); bg.gain.value = 0.35;
        bed.f.disconnect(); bed.f.connect(bg); bg.connect(out);
        return { nodes: [bed.s], next: 0, v: 0, ev: function (t) {
          var dur = Z.rand(5.5, 9), ctx = C(), s = A.noiseSrc('pink', false), f = ctx.createBiquadFilter(), g = pannedGain(out, Z.rand(-0.5, 0.5));
          f.type = 'lowpass'; f.Q.value = 0.6; s.connect(f); f.connect(g); sendRev(g, 0.15);
          var up = dur * Z.rand(0.32, 0.42);
          f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(Z.rand(1500, 2600), t + up); f.frequency.exponentialRampToValueAtTime(320, t + dur);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Z.rand(0.45, 0.75), t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          s.start(t, Math.random() * 6); s.stop(t + dur + 0.1);
          this.next = t + dur * Z.rand(0.55, 0.8);
        } };
      } },
    { id: 'rain', name: 'باران روی دریا', icon: 's_rain', lvl: 1,
      make: function (out) {
        var g = C().createGain(); g.gain.value = 0.35; g.connect(out);
        var hp = loopNoise('white', g, 'highpass', 900, 0.5);
        var lp = C().createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500; hp.f.disconnect(); hp.f.connect(lp); lp.connect(g);
        var low = loopNoise('pink', out, 'lowpass', 600, 0.5); var lg = C().createGain(); lg.gain.value = 0.18; low.f.disconnect(); low.f.connect(lg); lg.connect(out);
        return { nodes: [hp.s, low.s], next: 0, ev: function (t) {
          var f = Z.rand(2200, 5200), gg = pannedGain(out, Z.rand(-0.9, 0.9)), o = osc('sine', f, t, 0.06, gg);
          o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.04);
          gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(Z.rand(0.02, 0.06), t + 0.003); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
          this.next = t + Z.rand(0.05, 0.25);
        } };
      } },
    { id: 'wind', name: 'باد دریا', icon: 's_wind', lvl: 1,
      make: function (out) {
        var g = C().createGain(); g.gain.value = 0.3; g.connect(out);
        var n = loopNoise('pink', g, 'bandpass', 500, 1.4);
        return { nodes: [n.s], next: 0, ev: function (t) {
          var d = Z.rand(2.5, 6);
          n.f.frequency.setTargetAtTime(Z.rand(260, 1100), t, d / 3);
          n.f.Q.setTargetAtTime(Z.rand(0.8, 2.6), t, d / 3);
          g.gain.setTargetAtTime(Z.rand(0.15, 0.55), t, d / 3);
          this.next = t + d;
        } };
      } },
    { id: 'gulls', name: 'مرغان دریایی', icon: 's_gull', lvl: 1,
      make: function (out) {
        return { nodes: [], next: 0, first: 2, ev: function (t) {
          var n = Z.randi(2, 4), pan = Z.rand(-0.9, 0.9), base = Z.rand(0.85, 1.2);
          for (var i = 0; i < n; i++) {
            var tt = t + i * Z.rand(0.28, 0.45), ctx = C(), o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = pannedGain(out, pan);
            o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1700 * base; f.Q.value = 3.5;
            o.frequency.setValueAtTime(1050 * base, tt); o.frequency.linearRampToValueAtTime(1850 * base, tt + 0.07); o.frequency.exponentialRampToValueAtTime(820 * base, tt + 0.3);
            o.connect(f); f.connect(g); sendRev(g, 0.35);
            g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.11, tt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.32);
            o.start(tt); o.stop(tt + 0.35);
          }
          this.next = t + Z.rand(5, 13);
        } };
      } },
    { id: 'bubbles', name: 'حباب‌ها', icon: 's_bubbles', lvl: 1,
      make: function (out) {
        return { nodes: [], next: 0, ev: function (t) {
          var n = Z.randi(2, 7), pan = Z.rand(-0.8, 0.8), base = Z.rand(300, 700);
          for (var i = 0; i < n; i++) {
            var tt = t + i * Z.rand(0.04, 0.14), f = base * Z.rand(0.8, 1.6), g = pannedGain(out, pan + Z.rand(-0.15, 0.15)), o = osc('sine', f, tt, 0.1, g);
            o.frequency.exponentialRampToValueAtTime(f * 1.9, tt + 0.07); sendRev(g, 0.3);
            g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.09, tt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09);
          }
          this.next = t + Z.rand(0.8, 3.2);
        } };
      } },
    { id: 'drone', name: 'زمزمه‌ی ژرفا', icon: 's_drone', lvl: 1,
      make: function (out) {
        var ctx = C(), g = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = 0.5;
        f.type = 'lowpass'; f.frequency.value = 320; f.connect(g); g.connect(out); sendRev(g, 0.3);
        var os = [55, 55.35, 82.4, 110.2].map(function (fr, i) { var o = ctx.createOscillator(); o.type = i === 3 ? 'triangle' : 'sine'; o.frequency.value = fr; var og = ctx.createGain(); og.gain.value = i === 3 ? 0.05 : 0.16; o.connect(og); og.connect(f); o.start(); return o; });
        var n = loopNoise('brown', g, 'lowpass', 170, 0.5);
        return { nodes: os.concat([n.s]), next: 0, ev: function (t) {
          f.frequency.setTargetAtTime(Z.rand(180, 520), t, 3); this.next = t + Z.rand(5, 9);
        } };
      } },
    { id: 'whale', name: 'آواز نهنگ', icon: 's_whale', lvl: 2,
      make: function (out) {
        return { nodes: [], next: 0, first: 1.5, ev: function (t) {
          var ctx = C(), dur = Z.rand(2.2, 4.2), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = pannedGain(out, Z.rand(-0.7, 0.7)), g2 = ctx.createGain();
          var vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = Z.rand(3, 6); vg.gain.value = Z.rand(2, 7);
          var f0 = Z.rand(110, 260), f1 = f0 * Z.rand(0.6, 1.9), f2 = f1 * Z.rand(0.7, 1.3);
          o.type = 'sine'; o2.type = 'triangle'; g2.gain.value = 0.18;
          [o, o2].forEach(function (oo, k) {
            var m = k ? 2 : 1;
            oo.frequency.setValueAtTime(f0 * m, t); oo.frequency.exponentialRampToValueAtTime(f1 * m, t + dur * 0.55); oo.frequency.exponentialRampToValueAtTime(f2 * m, t + dur);
            vg.connect(oo.frequency);
          });
          vib.connect(vg); o.connect(g); o2.connect(g2); g2.connect(g); sendRev(g, 0.9);
          var ds = ctx.createGain(); ds.gain.value = 0.3; g.connect(ds); ds.connect(A.dly);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.12, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
          [o, o2, vib].forEach(function (oo) { oo.start(t); oo.stop(t + dur + 0.5); });
          this.next = t + (Math.random() < 0.4 ? Z.rand(0.6, 1.6) + dur : Z.rand(9, 20));
        } };
      } },
    { id: 'bell', name: 'زنگ بندر', icon: 's_bell', lvl: 3,
      make: function (out) {
        return { nodes: [], next: 0, first: 1, ev: function (t) {
          A.bell(Math.random() < 0.6 ? 392 : 440, Z.rand(0.25, 0.45), Z.rand(3, 5), out, t);
          this.next = t + Z.rand(3, 9);
        } };
      } },
    { id: 'fire', name: 'آتش ساحلی', icon: 's_fire', lvl: 4,
      make: function (out) {
        var r = loopNoise('brown', out, 'lowpass', 300, 0.5); var rg = C().createGain(); rg.gain.value = 0.3; r.f.disconnect(); r.f.connect(rg); rg.connect(out);
        return { nodes: [r.s], next: 0, ev: function (t) {
          oneShotNoise('white', out, t, Z.rand(0.015, 0.05), 'bandpass', Z.rand(1500, 4500), 0, Z.rand(1, 4), Z.rand(0.1, 0.45), 0.002);
          this.next = t + (Math.random() < 0.2 ? Z.rand(0.01, 0.04) : Z.rand(0.05, 0.35));
        } };
      } },
    { id: 'sonar', name: 'سونار', icon: 's_sonar', lvl: 5,
      make: function (out) {
        return { nodes: [], next: 0, first: 0.8, ev: function (t) {
          var ctx = C(), g = ctx.createGain(); g.connect(out);
          osc('sine', 1180, t, 1.2, g); sendRev(g, 0.7);
          var ds = ctx.createGain(); ds.gain.value = 0.6; g.connect(ds); ds.connect(A.dly);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          this.next = t + Z.rand(5, 8);
        } };
      } },
    { id: 'crickets', name: 'جیرجیرک شب', icon: 's_cricket', lvl: 6,
      make: function (out) {
        return { nodes: [], next: 0, ev: function (t) {
          var n = Z.randi(2, 4), f = Z.rand(4200, 4800), pan = Z.rand(-0.9, 0.9);
          for (var i = 0; i < n; i++) {
            var tt = t + i * 0.06, g = pannedGain(out, pan); osc('sine', f, tt, 0.04, g);
            g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.035, tt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.04);
          }
          this.next = t + Z.rand(0.35, 1.6);
        } };
      } },
    { id: 'bowl', name: 'کاسه‌ی آوازخوان', icon: 's_bowl', lvl: 7,
      make: function (out) {
        return { nodes: [], next: 0, first: 0.5, ev: function (t) {
          var ctx = C(), f = Z.pickRandom([196, 220, 261.6]), g = ctx.createGain(); g.connect(out); sendRev(g, 0.6);
          [[1, 0.5], [1.007, 0.35], [2.71, 0.22], [5.2, 0.1], [8.4, 0.05]].forEach(function (p) {
            var og = ctx.createGain(); og.gain.value = p[1]; og.connect(g); osc('sine', f * p[0], t, 9, og);
          });
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 9);
          this.next = t + Z.rand(11, 22);
        } };
      } },
    { id: 'thunder', name: 'رعد دوردست', icon: 's_thunder', lvl: 8,
      make: function (out) {
        return { nodes: [], next: 0, first: 3, ev: function (t) {
          var dur = Z.rand(3.5, 6.5);
          oneShotNoise('brown', out, t, dur, 'lowpass', Z.rand(140, 240), 70, 0.7, Z.rand(0.5, 0.9), Z.rand(0.15, 0.5));
          oneShotNoise('brown', out, t + Z.rand(0.3, 1), dur * 0.6, 'lowpass', 120, 60, 0.7, 0.4, 0.4);
          this.next = t + Z.rand(16, 42);
        } };
      } },
    { id: 'dolphins', name: 'دلفین‌ها', icon: 's_dolphin', lvl: 9,
      make: function (out) {
        return { nodes: [], next: 0, first: 1, ev: function (t) {
          var ctx = C(), pan = Z.rand(-0.8, 0.8), g = pannedGain(out, pan), dur = Z.rand(0.4, 0.9), o = ctx.createOscillator();
          var f0 = Z.rand(4500, 7000); o.type = 'sine';
          o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * Z.rand(1.2, 1.6), t + dur * 0.4); o.frequency.linearRampToValueAtTime(f0 * Z.rand(0.7, 1.1), t + dur);
          o.connect(g); sendRev(g, 0.5);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.start(t); o.stop(t + dur + 0.05);
          var clicks = Z.randi(4, 12), cr = Z.rand(0.02, 0.06);
          for (var i = 0; i < clicks; i++) oneShotNoise('white', out, t + dur + 0.1 + i * cr, 0.008, 'highpass', 3000, 0, 1, 0.12, 0.001);
          this.next = t + Z.rand(2.5, 8);
        } };
      } },
    { id: 'boat', name: 'قایق چوبی', icon: 's_boat', lvl: 10,
      make: function (out) {
        return { nodes: [], next: 0, ev: function (t) {
          if (Math.random() < 0.45) {
            var ctx = C(), o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = pannedGain(out, Z.rand(-0.5, 0.5)), d = Z.rand(0.5, 1.1);
            o.type = 'sawtooth'; o.frequency.setValueAtTime(Z.rand(70, 120), t); o.frequency.linearRampToValueAtTime(Z.rand(90, 160), t + d);
            f.type = 'bandpass'; f.Q.value = 7; f.frequency.setValueAtTime(Z.rand(500, 900), t); f.frequency.linearRampToValueAtTime(Z.rand(900, 1500), t + d);
            o.connect(f); f.connect(g); sendRev(g, 0.2);
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.start(t); o.stop(t + d + 0.05);
          } else {
            oneShotNoise('pink', out, t, Z.rand(0.3, 0.7), 'lowpass', Z.rand(500, 900), 200, 0.8, Z.rand(0.2, 0.4), 0.05);
          }
          this.next = t + Z.rand(0.9, 3);
        } };
      } },
    { id: 'drips', name: 'چکه‌ی غار', icon: 's_drip', lvl: 11,
      make: function (out) {
        return { nodes: [], next: 0, ev: function (t) {
          var f = Z.rand(900, 2100), g = pannedGain(out, Z.rand(-0.8, 0.8)), o = osc('sine', f, t, 0.12, g);
          o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.05); sendRev(g, 0.9);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
          this.next = t + Z.rand(0.6, 2.6);
        } };
      } }
  ];
  var BY = {}; L.forEach(function (l) { BY[l.id] = l; });

  var PRESETS = [
    { id: 'shore', name: 'ساحل آرام', levels: { waves: 0.8, wind: 0.3, gulls: 0.35 } },
    { id: 'rainy', name: 'باران شبانه', levels: { rain: 0.8, waves: 0.4, thunder: 0.5 } },
    { id: 'pier', name: 'اسکله‌ی قدیمی', levels: { waves: 0.6, bell: 0.5, boat: 0.5, gulls: 0.25 } },
    { id: 'fire', name: 'آتش کنار دریا', levels: { waves: 0.55, fire: 0.75, crickets: 0.4 } },
    { id: 'under', name: 'زیر آب', levels: { bubbles: 0.5, drone: 0.6, whale: 0.6 } },
    { id: 'midnight', name: 'ژرفای نیمه‌شب', levels: { drone: 0.7, sonar: 0.45, whale: 0.4, drips: 0.3 } },
    { id: 'coral', name: 'مراقبه‌ی مرجانی', levels: { bowl: 0.6, waves: 0.4, wind: 0.2 } },
    { id: 'pod', name: 'همراه دلفین‌ها', levels: { dolphins: 0.55, bubbles: 0.4, waves: 0.5 } }
  ];

  // ---------- میکس: مجموعه‌ای از نمونه‌ی لایه‌ها ----------
  var active = [];
  function Mix(bus) { this.bus = bus; this.inst = {}; this.levels = {}; this.out = null; this.gainMul = 1; }
  Mix.prototype._out = function () {
    if (!this.out) { this.out = C().createGain(); this.out.gain.value = 1; this.out.connect(this.bus || A.buses.mixer); }
    return this.out;
  };
  Mix.prototype.set = function (id, level) {
    if (!A.ready || !BY[id]) return;
    level = Z.clamp(level, 0, 1);
    this.levels[id] = level;
    var inst = this.inst[id], t = C().currentTime;
    if (level > 0.001 && !inst) {
      var g = C().createGain(); g.gain.value = 0.0001; g.connect(this._out());
      inst = BY[id].make(g); inst.g = g; inst.id = id;
      inst.next = t + (inst.first !== undefined ? inst.first : Z.rand(0.05, 0.6));
      this.inst[id] = inst; active.push(inst);
    }
    if (inst) {
      inst.g.gain.cancelScheduledValues(t);
      inst.g.gain.setTargetAtTime(Math.max(0.0001, level * level * 1.2), t, 0.25);
      if (level <= 0.001) this._kill(id, 1.2);
    }
  };
  Mix.prototype._kill = function (id, fade) {
    var inst = this.inst[id]; if (!inst) return;
    delete this.inst[id];
    active = active.filter(function (x) { return x !== inst; });
    var t = C().currentTime;
    try { inst.g.gain.cancelScheduledValues(t); inst.g.gain.setTargetAtTime(0.0001, t, (fade || 0.6) / 4); } catch (e) { /* ignore */ }
    setTimeout(function () {
      (inst.nodes || []).forEach(function (n) { try { n.stop(); } catch (e) { /* ignore */ } });
      try { inst.g.disconnect(); } catch (e) { /* ignore */ }
    }, (fade || 0.6) * 1000 + 300);
  };
  Mix.prototype.setAll = function (levels) {
    var self = this;
    Object.keys(this.inst).forEach(function (id) { if (!levels[id]) self.set(id, 0); });
    Object.keys(levels).forEach(function (id) { self.set(id, levels[id]); });
  };
  Mix.prototype.stop = function (fade) {
    var self = this;
    Object.keys(this.inst).forEach(function (id) { self._kill(id, fade); });
    this.levels = {};
  };
  Mix.prototype.fade = function (mul, sec) {
    if (!A.ready) return;
    var o = this._out(), t = C().currentTime;
    this.gainMul = mul;
    o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(Math.max(0.0001, o.gain.value), t);
    o.gain.linearRampToValueAtTime(Math.max(0.0001, mul), t + Math.max(0.05, sec || 0.5));
  };
  Mix.prototype.count = function () { return Object.keys(this.inst).length; };

  function tickAll() {
    if (!A.ready || C().state !== 'running') return;
    var now = C().currentTime, horizon = now + 1.0;
    for (var i = 0; i < active.length; i++) {
      var inst = active[i]; if (!inst.ev) continue;
      if (inst.next < now - 2) inst.next = now + Z.rand(0.05, 0.5);
      var guard = 0;
      while (inst.next < horizon && guard++ < 40) {
        var t = Math.max(inst.next, now + 0.02);
        try { inst.ev(t); } catch (e) { inst.next = now + 2; }
      }
    }
  }
  setInterval(tickAll, 150);

  // ---------- میکسر اصلی (صفحه‌ی میکسر) ----------
  var S = Z.soundscape = {
    layers: L, byId: BY, presets: PRESETS, Mix: Mix,
    main: null, playing: false, timerEnd: 0, timerTotal: 0, fading: false, listenAcc: 0
  };
  S.isUnlocked = function (id) {
    var l = BY[id]; if (!l) return false;
    return Z.PRO || (Z.state && Z.state.level >= l.lvl);
  };
  S.dailyPreset = function (key) {
    var r = Z.rng('ocean-of-' + (key || Z.todayKey()));
    var ids = r.shuffle(L.map(function (l) { return l.id; })).slice(0, r.int(3, 4));
    var lv = {}; ids.forEach(function (id, i) { lv[id] = Math.round(r.range(i === 0 ? 0.55 : 0.25, i === 0 ? 0.85 : 0.6) * 100) / 100; });
    var names = ['اقیانوس امروز', 'نسیمِ امروز', 'جزرِ امروز'];
    return { id: 'daily', name: names[r.int(0, names.length - 1)], levels: lv };
  };
  S.ensure = function () { if (!S.main && A.ready) S.main = new Mix(A.buses.mixer); return S.main; };
  S.play = function (levels) {
    if (!S.ensure()) return;
    S.main.fade(1, 0.4);
    S.main.setAll(levels || Z.state.mixer.levels);
    S.playing = S.main.count() > 0;
    A.setMood(S.playing ? 'off' : (Z.ui && Z.ui.currentMood ? Z.ui.currentMood() : 'home'));
    Z.emit('mixer:change');
  };
  S.setLayer = function (id, v) {
    if (!S.ensure()) return;
    Z.state.mixer.levels[id] = v;
    if (!v) delete Z.state.mixer.levels[id];
    S.main.set(id, v);
    S.playing = S.main.count() > 0;
    if (S.playing) A.setMood('off');
    Z.store.dirty();
  };
  S.stop = function () {
    if (S.main) S.main.stop(1.5);
    S.playing = false; S.timerEnd = 0; S.fading = false;
    Z.emit('mixer:change');
  };
  S.setTimer = function (min) {
    Z.state.mixer.timer = min;
    S.timerTotal = min * 60;
    S.timerEnd = min > 0 ? Date.now() + min * 60000 : 0;
    S.fading = false;
    if (S.main) S.main.fade(1, 0.3);
    Z.store.dirty(); Z.emit('mixer:change');
  };
  S.timerLeft = function () { return S.timerEnd ? Math.max(0, (S.timerEnd - Date.now()) / 1000) : 0; };
  setInterval(function () {
    if (!S.playing) return;
    if (!document.hidden || (Z.state && Z.state.settings.bgAudio)) {
      S.listenAcc += 1;
      if (S.listenAcc >= 1 && Z.progress) { Z.progress.addMixerSeconds(1); S.listenAcc = 0; }
    }
    if (S.timerEnd) {
      var left = S.timerLeft();
      if (left <= 30 && !S.fading && S.main) { S.fading = true; S.main.fade(0.0001, Math.max(1, left)); }
      if (left <= 0) {
        S.stop(); Z.state.stats.sleepTimers++; Z.store.dirty();
        Z.emit('mixer:timerDone');
      }
    }
  }, 1000);

  // ---------- ضبط WAV از خروجی میکسر ----------
  S.record = function (sec, onProgress) {
    return new Promise(function (resolve, reject) {
      if (!A.ready || !C().createScriptProcessor) { reject(new Error('no-audio')); return; }
      var ctx = C(), sp = ctx.createScriptProcessor(4096, 2, 2), sink = ctx.createGain();
      sink.gain.value = 0; var L1 = [], R1 = [], got = 0, need = Math.floor(sec * ctx.sampleRate);
      A.buses.mixer.connect(sp); sp.connect(sink); sink.connect(ctx.destination);
      sp.onaudioprocess = function (e) {
        if (got >= need) return;
        var l = e.inputBuffer.getChannelData(0), r = e.inputBuffer.numberOfChannels > 1 ? e.inputBuffer.getChannelData(1) : l;
        L1.push(new Float32Array(l)); R1.push(new Float32Array(r)); got += l.length;
        if (onProgress) onProgress(Math.min(1, got / need));
        if (got >= need) {
          try { A.buses.mixer.disconnect(sp); } catch (er) { /* ignore */ }
          try { sp.disconnect(); sink.disconnect(); } catch (er) { /* ignore */ }
          resolve(S.encodeWav(L1, R1, need, ctx.sampleRate));
        }
      };
    });
  };
  S.encodeWav = function (L1, R1, frames, rate) {
    var bytes = 44 + frames * 4, buf = new ArrayBuffer(bytes), v = new DataView(buf);
    function ws(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    ws(0, 'RIFF'); v.setUint32(4, bytes - 8, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, rate, true);
    v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, frames * 4, true);
    var o = 44, n = 0, fadeN = Math.min(frames >> 2, Math.floor(rate * 0.4));
    for (var c = 0; c < L1.length && n < frames; c++) {
      var a = L1[c], b = R1[c];
      for (var i = 0; i < a.length && n < frames; i++, n++) {
        var fm = n < fadeN ? n / fadeN : (n > frames - fadeN ? (frames - n) / fadeN : 1);
        v.setInt16(o, Z.clamp(a[i] * fm, -1, 1) * 32767, true); v.setInt16(o + 2, Z.clamp(b[i] * fm, -1, 1) * 32767, true); o += 4;
      }
    }
    return new Uint8Array(buf);
  };

  // ---------- اشتراک فایل (Filesystem + Share داخل try/catch) ----------
  function b64(u8, from, to) {
    var s = '', CH = 0x8000;
    for (var i = from; i < to; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(to, i + CH)));
    return btoa(s);
  }
  Z.shareFile = function (u8, name, mime, title, text) {
    var FS = Z.plugin('Filesystem'), SH = Z.plugin('Share');
    if (FS && SH) {
      var CHUNK = 3 * 131072, pos = 0;
      var first = Math.min(u8.length, CHUNK);
      return FS.writeFile({ path: name, data: b64(u8, 0, first), directory: 'CACHE' }).then(function () {
        pos = first;
        function next() {
          if (pos >= u8.length) return Promise.resolve();
          var end = Math.min(u8.length, pos + CHUNK), d = b64(u8, pos, end); pos = end;
          return FS.appendFile({ path: name, data: d, directory: 'CACHE' }).then(next);
        }
        return next();
      }).then(function () {
        return FS.getUri({ path: name, directory: 'CACHE' });
      }).then(function (r) {
        return SH.share({ title: title, text: text, url: r.uri, dialogTitle: title });
      }).then(function () { return 'shared'; });
    }
    return new Promise(function (resolve, reject) {
      try {
        var blob = new Blob([u8], { type: mime }), url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
        resolve('downloaded');
      } catch (e) { reject(e); }
    });
  };
  Z.shareText = function (text, title) {
    var SH = Z.plugin('Share');
    if (SH) return SH.share({ title: title || 'ژرفا', text: text, dialogTitle: title || 'اشتراک' }).then(function () { return 'shared'; });
    return Z.copyText(text).then(function () { return 'copied'; });
  };
  Z.copyText = function (text) {
    return new Promise(function (resolve, reject) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(resolve, function () { fallback(); });
        } else fallback();
      } catch (e) { fallback(); }
      function fallback() {
        try {
          var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); resolve();
        } catch (e) { reject(e); }
      }
    });
  };
})(window.Z = window.Z || {});
