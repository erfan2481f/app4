/* ژرفا — موتور صدا: باس‌ها، نویز، ریورب، افکت‌ها، موسیقی مولد و صدای موج تنفس */
(function (Z) {
  'use strict';
  var A = Z.audio = { ctx: null, ready: false };
  var ctx = null, master, comp, buses = {}, reverb, revSend, delay, delaySend, noise = {};

  function mkNoise(type, sec) {
    var len = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (type === 'white') d[i] = w * 0.5;
        else if (type === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856; b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      }
      // اتصال نرم ابتدا و انتهای حلقه
      var f = Math.min(2000, len >> 3);
      for (var j = 0; j < f; j++) { var t = j / f; d[len - f + j] = d[len - f + j] * (1 - t) + d[j] * t; }
    }
    return buf;
  }
  function mkImpulse(sec, decay) {
    var len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  A.init = function () {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = A.ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) { ctx = null; return false; }
    try {
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.25;
      master = ctx.createGain(); master.gain.value = 0.9;
      master.connect(comp); comp.connect(ctx.destination);
      ['music', 'sfx', 'amb', 'mixer', 'breath'].forEach(function (n) { var g = ctx.createGain(); g.connect(master); buses[n] = g; });
      reverb = ctx.createConvolver(); reverb.buffer = mkImpulse(3.4, 2.6);
      var revOut = ctx.createGain(); revOut.gain.value = 0.55; reverb.connect(revOut); revOut.connect(master);
      revSend = ctx.createGain(); revSend.gain.value = 1; revSend.connect(reverb);
      delay = ctx.createDelay(2); delay.delayTime.value = 0.42;
      var fb = ctx.createGain(); fb.gain.value = 0.38;
      var dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
      delay.connect(dlp); dlp.connect(fb); fb.connect(delay);
      var dOut = ctx.createGain(); dOut.gain.value = 0.5; dlp.connect(dOut); dOut.connect(master); dlp.connect(revSend);
      delaySend = ctx.createGain(); delaySend.connect(delay);
      noise.white = mkNoise('white', 6); noise.pink = mkNoise('pink', 8); noise.brown = mkNoise('brown', 8);
      A.buses = buses; A.rev = revSend; A.dly = delaySend; A.noise = noise; A.master = master;
      A.ready = true;
      A.applyVolumes();
      musicLoop();
    } catch (e) { A.ready = false; }
    return A.ready;
  };
  A.resume = function () { try { if (ctx && ctx.state !== 'running') ctx.resume(); } catch (e) { /* ignore */ } };
  A.suspend = function () { try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) { /* ignore */ } };
  A.now = function () { return ctx ? ctx.currentTime : 0; };
  A.applyVolumes = function () {
    if (!A.ready) return;
    var s = (Z.state && Z.state.settings) || { master: 0.9, music: 0.55, sfx: 0.8, amb: 0.8, breathSound: true };
    var t = ctx.currentTime;
    master.gain.setTargetAtTime(s.master, t, 0.05);
    buses.music.gain.setTargetAtTime(s.music * 0.5 * musicDuck, t, 0.3);
    buses.sfx.gain.setTargetAtTime(s.sfx, t, 0.05);
    buses.amb.gain.setTargetAtTime(s.amb, t, 0.2);
    buses.mixer.gain.setTargetAtTime(1, t, 0.05);
    buses.breath.gain.setTargetAtTime(s.breathSound ? s.amb * 0.9 : 0, t, 0.2);
  };

  // ---------- ابزار ساخت صدا ----------
  A.noiseSrc = function (type, loop) {
    var s = ctx.createBufferSource(); s.buffer = noise[type || 'white']; s.loop = loop !== false;
    return s;
  };
  A.pan = function (v) {
    if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Z.clamp(v, -1, 1); return p; }
    return ctx.createGain();
  };
  A.env = function (g, t, a, peak, dec, end) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, end || 0.0001), t + a + dec);
  };
  A.mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  // نت کالیمبا/زنگوله‌ی نرم
  A.pluck = function (freq, vel, opts) {
    if (!A.ready) return;
    opts = opts || {};
    var t = opts.t || ctx.currentTime, dest = opts.bus || buses.sfx;
    var dec = opts.dec || 2.2, g = ctx.createGain();
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = opts.wave || 'sine'; o1.frequency.value = freq;
    o2.type = 'sine'; o2.frequency.value = freq * (opts.ratio || 2.756);
    g2.gain.value = opts.bright === undefined ? 0.18 : opts.bright;
    o1.connect(g); o2.connect(g2); g2.connect(g);
    var p = A.pan(opts.pan || 0); g.connect(p); p.connect(dest);
    if (opts.rev !== 0) { var rs = ctx.createGain(); rs.gain.value = opts.rev || 0.35; g.connect(rs); rs.connect(revSend); }
    if (opts.delay) { var ds = ctx.createGain(); ds.gain.value = opts.delay; g.connect(ds); ds.connect(delaySend); }
    A.env(g, t, opts.att || 0.006, (vel || 0.5) * 0.4, dec);
    g2.gain.setValueAtTime(g2.gain.value, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + dec * 0.35);
    o1.start(t); o2.start(t); o1.stop(t + dec + 0.1); o2.stop(t + dec + 0.1);
  };

  // زنگ FM
  A.bell = function (freq, vel, dec, bus, t) {
    if (!A.ready) return;
    t = t || ctx.currentTime; dec = dec || 3;
    var c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    c.frequency.value = freq; m.frequency.value = freq * 3.5;
    mg.gain.setValueAtTime(freq * 2.2, t); mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dec * 0.6);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(bus || buses.sfx);
    var rs = ctx.createGain(); rs.gain.value = 0.5; g.connect(rs); rs.connect(revSend);
    A.env(g, t, 0.004, (vel || 0.5) * 0.3, dec);
    c.start(t); m.start(t); c.stop(t + dec + 0.1); m.stop(t + dec + 0.1);
  };

  // ---------- افکت‌های صوتی ----------
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  A.sfx = {
    tap: function () {
      if (!A.ready) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.05);
      o.connect(g); g.connect(buses.sfx); A.env(g, t, 0.004, 0.12, 0.11); o.start(t); o.stop(t + 0.15);
    },
    soft: function () {
      if (!A.ready) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.08);
      o.connect(g); g.connect(buses.sfx); A.env(g, t, 0.004, 0.09, 0.1); o.start(t); o.stop(t + 0.14);
    },
    bubble: function (pan, base) {
      if (!A.ready) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), p = A.pan(pan || Z.rand(-0.6, 0.6));
      var f = base || Z.rand(380, 900);
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
      o.connect(g); g.connect(p); p.connect(buses.sfx); A.env(g, t, 0.003, 0.1, 0.09); o.start(t); o.stop(t + 0.12);
    },
    bubbles: function (n) { for (var i = 0; i < (n || 6); i++) setTimeout(function () { A.sfx.bubble(); }, i * Z.rand(40, 110)); },
    chime: function (i, vel, pan) {
      var deg = PENTA[Z.clamp(i | 0, 0, PENTA.length - 1)];
      A.pluck(A.mtof(74 + deg), vel || 0.5, { pan: pan || 0, rev: 0.45, delay: 0.15 });
    },
    whoosh: function () {
      if (!A.ready) return;
      var t = ctx.currentTime, s = A.noiseSrc('pink'), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 0.9;
      f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(220, t + 1.6);
      s.connect(f); f.connect(g); g.connect(buses.sfx);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      s.start(t, Math.random() * 4); s.stop(t + 2);
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.6);
      o.connect(og); og.connect(buses.sfx); A.env(og, t, 0.01, 0.5, 0.7); o.start(t); o.stop(t + 0.8);
      setTimeout(function () { A.sfx.bubbles(10); }, 250);
    },
    sonar: function (vel) {
      if (!A.ready) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), ds = ctx.createGain();
      o.frequency.value = 1180; o.connect(g); g.connect(buses.sfx); ds.gain.value = 0.6; g.connect(ds); ds.connect(delaySend);
      var rs = ctx.createGain(); rs.gain.value = 0.6; g.connect(rs); rs.connect(revSend);
      A.env(g, t, 0.004, (vel || 0.4) * 0.22, 1.1); o.start(t); o.stop(t + 1.2);
    },
    discover: function (rarity) {
      if (!A.ready) return;
      var t = ctx.currentTime, notes = rarity === 'legendary' ? [0, 4, 7, 12, 16, 19, 24, 28] : rarity === 'rare' ? [0, 4, 7, 12, 16, 19] : [0, 7, 12, 16];
      notes.forEach(function (n, i) { A.pluck(A.mtof(67 + n), 0.55, { t: t + i * 0.09, rev: 0.5, delay: 0.12, pan: (i / notes.length) * 1.2 - 0.6 }); });
      if (rarity !== 'common') A.bell(A.mtof(43), 0.6, 4.5, buses.sfx, t);
      Z.haptic(rarity === 'legendary' ? [20, 60, 20, 60, 40] : [15, 40, 15]);
    },
    levelUp: function () {
      if (!A.ready) return;
      var t = ctx.currentTime;
      [0, 2, 4, 7, 9, 12, 16, 19, 24].forEach(function (n, i) { A.pluck(A.mtof(62 + n), 0.5, { t: t + i * 0.07, rev: 0.5, delay: 0.1 }); });
      A.bell(A.mtof(50), 0.5, 4, buses.sfx, t + 0.6);
      Z.haptic([20, 50, 20, 50, 60]);
    },
    achievement: function () {
      if (!A.ready) return;
      var t = ctx.currentTime;
      A.bell(A.mtof(79), 0.5, 2.6, buses.sfx, t); A.bell(A.mtof(86), 0.45, 3, buses.sfx, t + 0.18);
      Z.haptic([15, 40, 25]);
    },
    coin: function () {
      if (!A.ready) return;
      var t = ctx.currentTime;
      A.pluck(2093, 0.35, { t: t, dec: 0.5, rev: 0.25 }); A.pluck(2637, 0.35, { t: t + 0.07, dec: 0.7, rev: 0.25 });
    },
    error: function () {
      if (!A.ready) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(105, t + 0.2);
      o.connect(g); g.connect(buses.sfx); A.env(g, t, 0.005, 0.2, 0.25); o.start(t); o.stop(t + 0.3);
      Z.haptic(30);
    },
    tick: function (hi) {
      if (!A.ready) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hi ? 1320 : 880; o.connect(g); g.connect(buses.sfx);
      A.env(g, t, 0.003, 0.05, 0.08); o.start(t); o.stop(t + 0.1);
    },
    gong: function () { A.bell(A.mtof(38), 0.7, 6); },
    chest: function () {
      if (!A.ready) return;
      var t = ctx.currentTime;
      [0, 4, 7, 11, 14, 19, 23].forEach(function (n, i) { A.pluck(A.mtof(72 + n), 0.4, { t: t + i * 0.05, dec: 1.4, rev: 0.4 }); });
      setTimeout(function () { A.sfx.coin(); }, 400);
    }
  };

  // ---------- صدای موج تنفس ----------
  var br = null;
  A.breath = {
    start: function () {
      if (!A.ready || br) return;
      var s = A.noiseSrc('pink'), f = ctx.createBiquadFilter(), g = ctx.createGain();
      var o = ctx.createOscillator(), og = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 0.6; g.gain.value = 0.0001;
      o.type = 'sine'; o.frequency.value = 110; og.gain.value = 0.0001;
      s.connect(f); f.connect(g); g.connect(buses.breath);
      o.connect(og); og.connect(buses.breath);
      var rs = ctx.createGain(); rs.gain.value = 0.25; g.connect(rs); rs.connect(revSend);
      s.start(0, Math.random() * 6); o.start();
      br = { s: s, f: f, g: g, o: o, og: og };
    },
    phase: function (type, dur) {
      if (!br) return;
      var t = ctx.currentTime;
      var tgt = { in: [1500, 0.34, 0.05, 165], hold: [1050, 0.2, 0.035, 165], out: [230, 0.03, 0.012, 110], hold2: [200, 0.015, 0.004, 110] }[type] || [300, 0.02, 0.005, 110];
      [[br.f.frequency, tgt[0]], [br.g.gain, tgt[1]], [br.og.gain, tgt[2]], [br.o.frequency, tgt[3]]].forEach(function (pv) {
        var p = pv[0];
        try { p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); } catch (e) { /* ignore */ }
        if (type === 'out' || type === 'hold2') p.exponentialRampToValueAtTime(Math.max(0.0001, pv[1]), t + Math.max(0.2, dur));
        else p.linearRampToValueAtTime(pv[1], t + Math.max(0.2, dur));
      });
    },
    stop: function () {
      if (!br) return;
      var b = br, t = ctx.currentTime; br = null;
      try {
        b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0.0001, t, 0.2);
        b.og.gain.cancelScheduledValues(t); b.og.gain.setTargetAtTime(0.0001, t, 0.2);
        b.s.stop(t + 1.2); b.o.stop(t + 1.2);
      } catch (e) { /* ignore */ }
    }
  };

  // ---------- موسیقی مولد (زمان‌بندی با currentTime و lookahead) ----------
  var MOODS = {
    home: { root: 50, beat: 1.05, chords: [[0, 7, 16], [-3, 4, 12], [5, 12, 16], [2, 9, 14]], scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], dens: 0.32, cut: 1300, wave: 'sine' },
    aquarium: { root: 53, beat: 0.9, chords: [[0, 7, 16], [5, 12, 21], [-3, 7, 16], [2, 9, 17]], scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], dens: 0.42, cut: 1700, wave: 'triangle' },
    z0: { root: 50, beat: 1.1, chords: [[0, 7, 16], [-3, 4, 12], [5, 12, 16], [2, 9, 14]], scale: [0, 2, 4, 7, 9, 12, 14, 16, 19], dens: 0.26, cut: 1400, wave: 'sine' },
    z1: { root: 48, beat: 1.2, chords: [[0, 7, 15], [-4, 3, 12], [-2, 5, 14], [3, 10, 15]], scale: [0, 3, 5, 7, 10, 12, 15, 17, 19], dens: 0.2, cut: 1000, wave: 'sine' },
    z2: { root: 45, beat: 1.3, chords: [[0, 5, 10], [-2, 5, 12], [3, 10, 15], [0, 7, 14]], scale: [0, 2, 3, 7, 8, 12, 14, 15, 19], dens: 0.15, cut: 800, wave: 'sine' },
    z3: { root: 43, beat: 1.4, chords: [[0, 7, 12], [1, 8, 13], [0, 7, 15], [-2, 5, 10]], scale: [0, 1, 5, 7, 8, 12, 13], dens: 0.1, cut: 650, wave: 'sine' },
    z4: { root: 41, beat: 1.5, chords: [[0, 7, 12], [0, 6, 12], [-1, 6, 11]], scale: [0, 1, 6, 7, 12], dens: 0.07, cut: 520, wave: 'sine' }
  };
  A.MOODS = MOODS;
  var mus = { mood: null, next: 0, step: 0, chord: 0, timer: null, custom: null };
  var musicDuck = 1;
  A.setMood = function (name, custom) {
    // وقتی میکسر صدا در حال پخش است، موسیقیِ صفحه‌ها خاموش می‌ماند (به‌جز موسیقیِ غواصی)
    if (name !== 'off' && !/^z\d$/.test(name) && Z.soundscape && Z.soundscape.playing) { name = 'off'; custom = null; }
    if (mus.mood === name && !custom) return;
    mus.mood = name; mus.custom = custom || null; mus.step = 0;
    if (ctx) mus.next = ctx.currentTime + 0.15;
  };
  A.duckMusic = function (v) { musicDuck = v; A.applyVolumes(); };
  function pad(freq, t, dur, cut) {
    var g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.4;
    [0, 1].forEach(function (k) {
      var o = ctx.createOscillator(); o.type = k ? 'triangle' : 'sine';
      o.frequency.value = freq; o.detune.value = k ? 6 : -6; o.connect(f); o.start(t); o.stop(t + dur + 3.5);
    });
    f.connect(g); g.connect(buses.music);
    var rs = ctx.createGain(); rs.gain.value = 0.6; g.connect(rs); rs.connect(revSend);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 2.4);
    g.gain.setValueAtTime(0.07, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 3.2);
  }
  function musicTick() {
    if (!A.ready || !mus.mood || mus.mood === 'off') return;
    var M = mus.custom || MOODS[mus.mood]; if (!M) return;
    if (ctx.state !== 'running') return;
    if (mus.next < ctx.currentTime - 1) mus.next = ctx.currentTime + 0.1;
    while (mus.next < ctx.currentTime + 0.6) {
      var t = mus.next;
      if (mus.step % 8 === 0) {
        mus.chord = (mus.step / 8) % M.chords.length;
        M.chords[mus.chord].forEach(function (n) { pad(A.mtof(M.root + n), t, M.beat * 8 - 0.5, M.cut); });
      }
      var r = Math.random();
      if (mus.step % 2 === 0 ? r < M.dens : r < M.dens * 0.5) {
        var deg = M.scale[Math.floor(Math.random() * M.scale.length)];
        A.pluck(A.mtof(M.root + 12 + deg), Z.rand(0.25, 0.5), { t: t + Z.rand(0, 0.08), bus: buses.music, wave: M.wave, rev: 0.6, delay: 0.25, pan: Z.rand(-0.7, 0.7), dec: Z.rand(1.8, 3.2) });
      }
      mus.next += M.beat; mus.step++;
    }
  }
  function musicLoop() { if (mus.timer) return; mus.timer = setInterval(musicTick, 120); }
})(window.Z = window.Z || {});
