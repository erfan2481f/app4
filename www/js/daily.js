/* ژرفا — «جزر و مد امروز»: حالت روزانه‌ی مشترک برای همه، پیام بطری و کارت اشتراک */
(function (Z) {
  'use strict';
  var A = Z.audio;

  // ---------- تاریخ شمسی ----------
  Z.jalali = function (key) {
    var p = String(key || Z.todayKey()).split('-'), gy = +p[0], gm = +p[1], gd = +p[2];
    var gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    var jy = gy <= 1600 ? 0 : 979; gy -= gy <= 1600 ? 621 : 1600;
    var gy2 = gm > 2 ? gy + 1 : gy;
    var days = 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd + gdm[gm - 1];
    jy += 33 * Math.floor(days / 12053); days %= 12053;
    jy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    var jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    var jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
    return [jy, jm, jd];
  };
  Z.JMONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  Z.jalaliText = function (key) { var j = Z.jalali(key); return Z.fa(j[2]) + ' ' + Z.JMONTHS[j[1] - 1] + ' ' + Z.faDigits(j[0]); };

  // ---------- پیام‌های بطری ----------
  var BOTTLE = [
    ['هر نفسی که فرو می‌رود مُمِدّ حیات است و چون برمی‌آید مُفرّح ذات.', 'سعدی، گلستان'],
    ['این قافله‌ی عمر عجب می‌گذرد / دریاب دمی که با طرب می‌گذرد', 'خیام'],
    ['ما ز بالاییم و بالا می‌رویم / ما ز دریاییم و دریا می‌رویم', 'مولانا'],
    ['شب تاریک و بیم موج و گردابی چنین هایل / کجا دانند حال ما سبکباران ساحل‌ها', 'حافظ'],
    ['از دی که گذشت هیچ از او یاد مکن / فردا که نیامده‌ست فریاد مکن', 'خیام'],
    ['بنی آدم اعضای یک پیکرند / که در آفرینش ز یک گوهرند', 'سعدی'],
    ['ابر و باد و مه و خورشید و فلک در کارند / تا تو نانی به کف آری و به غفلت نخوری', 'سعدی'],
    ['بشنو این نی چون شکایت می‌کند / از جدایی‌ها حکایت می‌کند', 'مولانا'],
    ['آب کم جو، تشنگی آور به دست / تا بجوشد آبت از بالا و پست', 'مولانا'],
    ['موج‌ها هیچ‌وقت عجله ندارند؛ با این حال همیشه به ساحل می‌رسند.'],
    ['امروز لازم نیست اقیانوس را آرام کنی. فقط نفست را.'],
    ['دریا با هر جزر عقب می‌رود تا با مدِّ بعدی برگردد. استراحت هم بخشی از حرکت است.'],
    ['در عمیق‌ترین تاریکی، موجودات نورِ خودشان را می‌سازند.'],
    ['هر بازدم، موجِ کوچکی است که به دریا پس می‌دهی.'],
    ['زیرِ طوفانی‌ترین سطح هم، چند متر پایین‌تر، آب آرام است.'],
    ['مرجان‌ها ذره‌ذره ساخته می‌شوند؛ صبوری، معماریِ دریاست.'],
    ['لازم نیست کامل باشی. فانوس‌ماهی‌ها هم فقط چند نقطه نور دارند و همان کافی است.'],
    ['آرام شدن یعنی جا دادن به موج، نه جنگیدن با آن.'],
    ['جزر و مد یادت می‌آورد که هیچ حالی ماندگار نیست؛ نه خوب، نه بد.'],
    ['امروز یک نفسِ عمیق، هدیه‌ای است که به خودت می‌دهی.'],
    ['دریا هر روز همان دریاست و هر روز تازه. تو هم.'],
    ['عمق، سکوت می‌آورد. کمی پایین‌تر برو.'],
    ['لاک‌پشت‌ها راهِ خانه را با میدانی نامرئی پیدا می‌کنند. تو هم راهت را پیدا می‌کنی.'],
    ['هر کس امروز این بطری را باز کند، همین پیام را می‌خواند. تنها نیستی.'],
    ['ماه از فاصله‌ای دور، دریا را جابه‌جا می‌کند. اثرِ آرام، بزرگ است.'],
    ['حباب‌ها راهِ بالا را بلدند؛ بگذار نگرانی‌ها هم همین‌طور بالا بروند و بروند.'],
    ['امروز را به اندازه‌ی یک نفسِ ساده، ساده کن.'],
    ['ستاره‌ی دریایی بازوی ازدست‌رفته‌اش را دوباره می‌سازد. ترمیم، آرام و بی‌عجله است.'],
    ['برای دیدن موجوداتِ ژرفا باید چراغ‌ها را خاموش کرد. گاهی سکوت، یعنی دیدن.'],
    ['بیش از هفتاد درصدِ زمین را اقیانوس پوشانده و بیشترش هنوز کشف نشده. در تو هم جاهای کشف‌نشده هست.'],
    ['پیش از هر موجِ بزرگ، دریا لحظه‌ای نفس می‌گیرد.'],
    ['تو امروز هم آمدی. همین یعنی موجِ پیاپی.'],
    ['نهنگ‌ها آوازشان را برای دوردست‌ها می‌خوانند. صدای آرام هم دور می‌رود.'],
    ['قطره‌ای که به دریا می‌رسد گم نمی‌شود؛ دریا می‌شود.']
  ];
  var RULES = [
    { id: 'warm', name: 'جریان گرم', desc: 'سرعت فرود ۲۵٪ بیشتر است', mod: { speed: 1.25 }, icon: 'wave' },
    { id: 'clear', name: 'آب زلال', desc: 'هماهنگی آسان‌تر؛ فرصتِ بیشتری برای جا افتادن هر نفس', mod: { grace: 0.12 }, icon: 'eye' },
    { id: 'moon', name: 'ماه کامل', desc: 'شانسِ دیدن موجودات کمیاب و افسانه‌ای دو برابر', mod: { rare: 2 }, icon: 'moon' },
    { id: 'migr', name: 'فصل مهاجرت', desc: 'موجودات بیشتری از کنارت می‌گذرند', mod: { encounter: 1.5 }, icon: 'fish' },
    { id: 'swell', name: 'امواج بلند', desc: 'دم و بازدم هر کدام یک ثانیه بلندتر؛ فرود کمی سریع‌تر', mod: { stretch: 1, speed: 1.1 }, icon: 's_wave' },
    { id: 'glow', name: 'شبِ درخشان', desc: 'دریا تاریک‌تر و پُر از درخشش زیستی', mod: { encounter: 1.25 }, icon: 'sparkle', tint: [40, 20, 90] }
  ];

  var DL = Z.daily = {};
  DL.today = function (key) {
    key = key || Z.todayKey();
    var r = Z.rng('tide-' + key);
    var rule = r.pick(RULES);
    var tech = r.pick(['calm', 'ocean', 'ebb']);
    var pool = Z.CREATURES.filter(function (c) { return c.zone <= 1; });
    var featured = r.pick(pool).id;
    var bottle = BOTTLE[r.int(0, BOTTLE.length - 1)];
    var root = 48 + r.int(0, 7), base = A.MOODS.home;
    var mood = { root: root, beat: 1 + r.int(0, 3) * 0.05, chords: r.shuffle(base.chords), scale: base.scale, dens: 0.3, cut: 1250, wave: 'sine' };
    return { key: key, num: Z.tideNumber(key), rule: rule, tech: tech, duration: 3, featured: featured, bottle: bottle, mood: mood, mod: rule.mod, tint: rule.tint || null };
  };
  DL.result = function (key) { return Z.state.daily.tides[key || Z.todayKey()] || null; };
  DL.start = function () {
    var t = DL.today();
    Z.ui.go('dive', { mode: 'daily', tech: t.tech, duration: t.duration, station: 0, mod: t.mod, featured: t.featured, tint: t.tint });
  };

  DL.shareText = function () {
    var t = DL.today(), res = DL.result();
    if (!res) return '';
    var rows = [], g = Array.from(res.grid);
    for (var i = 0; i < g.length; i += 8) rows.push(g.slice(i, i + 8).join(''));
    var c = Z.CREATURE[t.featured];
    return 'ژرفا 🌊 جزر و مد #' + Z.fa(t.num) + '\n' +
      '⬇️ ' + Z.fa(res.depth) + ' متر · هماهنگی ' + Z.faPercent(res.sync) + '\n' +
      rows.join('\n') + '\n' +
      '🐠 موجودِ امروز: ' + c.name + (res.featured ? ' ✓' : ' ✗') + '\n' +
      'اقیانوسِ امروز برای همه یکی است.';
  };

  function wrap(g, text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  DL.cardCanvas = function () {
    var t = DL.today(), res = DL.result() || { depth: 0, sync: 0, grid: '', featured: false };
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), z = Z.zoneAt(res.depth);
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, Z.rgb(Z.lerpColor(z.top, [255, 255, 255], 0.05))); gr.addColorStop(1, Z.rgb(z.bot));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 160; i++) {
      var r = Z.rng('card' + i + t.key), x = r() * W, y = r() * H, s = r() * 3 + 0.5;
      g.fillStyle = 'rgba(200,245,255,' + (0.15 + r() * 0.35).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill();
    }
    var halo = g.createRadialGradient(W / 2, 520, 40, W / 2, 520, 420);
    halo.addColorStop(0, Z.rgb(z.glow, 0.35)); halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    try { g.direction = 'rtl'; } catch (e) { /* ignore */ }
    g.textAlign = 'center'; g.fillStyle = '#eafcff';
    g.font = '800 64px ' + Z.FONT; g.fillText('ژرفا', W / 2, 130);
    g.font = '500 34px ' + Z.FONT; g.fillStyle = 'rgba(234,252,255,0.75)';
    g.fillText('جزر و مد #' + Z.fa(t.num) + ' · ' + Z.jalaliText(t.key), W / 2, 190);
    Z.drawCreature(g, Z.CREATURE[t.featured], W / 2, 470, 330, 1.2, { glow: res.depth > 250 });
    g.font = '900 150px ' + Z.FONT; g.fillStyle = '#ffffff'; g.fillText(Z.fa(res.depth), W / 2, 790);
    g.font = '600 40px ' + Z.FONT; g.fillStyle = 'rgba(234,252,255,0.85)';
    g.fillText('متر · ' + z.name + ' · هماهنگی ' + Z.faPercent(res.sync), W / 2, 850);
    var dots = Array.from(res.grid), cols = 10, ds = 34, gap = 14, rows = Math.ceil(dots.length / cols);
    var colMap = { '🔵': '#5fe8ff', '🟢': '#7dffb0', '🟡': '#ffe08a', '⚪': 'rgba(255,255,255,0.35)' };
    dots.forEach(function (d, k) {
      var row = Math.floor(k / cols), cnt = Math.min(cols, dots.length - row * cols), x0 = W / 2 + (cnt - 1) * (ds + gap) / 2;
      var x = x0 - (k % cols) * (ds + gap), y = 920 + row * (ds + gap);
      g.fillStyle = colMap[d] || '#fff'; g.beginPath(); g.arc(x, y, ds / 2, 0, 6.283); g.fill();
    });
    var by = 940 + rows * (ds + gap) + 30;
    g.font = '500 36px ' + Z.FONT; g.fillStyle = 'rgba(234,252,255,0.9)';
    wrap(g, '«' + t.bottle[0] + '»', W - 200).slice(0, 3).forEach(function (ln, k) { g.fillText(ln, W / 2, by + k * 54); });
    g.font = '500 28px ' + Z.FONT; g.fillStyle = 'rgba(234,252,255,0.55)';
    g.fillText('اقیانوسِ امروز برای همه یکی است', W / 2, H - 60);
    return cv;
  };
  DL.share = function () {
    if (!DL.result()) { Z.ui.toast('اول غواصیِ امروز را کامل کن', 'info'); return; }
    var cv = DL.cardCanvas(), url = '';
    try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; }
    Z.ui.modal({
      title: 'کارت جزر و مدِ امروز', icon: 'share', cls: 'share-modal',
      body: (url ? '<img class="share-img" alt="کارت نتیجه" src="' + url + '">' : '') + '<pre class="share-text">' + Z.esc(DL.shareText()) + '</pre>',
      actions: [
        { text: 'اشتراک تصویر', cls: 'btn-primary', icon: 'share', keep: true, fn: function () {
          if (!url) return;
          var bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          Z.shareFile(u8, 'zharfa-tide-' + DL.today().num + '.png', 'image/png', 'ژرفا', DL.shareText()).then(function (r) {
            if (r === 'downloaded') Z.ui.toast('تصویر ذخیره شد', 'ok');
          }).catch(function () { Z.ui.toast('اشتراک انجام نشد', 'info'); });
        } },
        { text: 'اشتراک متن', cls: 'btn-ghost', icon: 'note', keep: true, fn: function () {
          Z.shareText(DL.shareText(), 'ژرفا').then(function (r) { if (r === 'copied') Z.ui.toast('متن کپی شد', 'ok'); }).catch(function () { Z.ui.toast('کپی انجام نشد', 'info'); });
        } },
        { text: 'بستن', cls: 'btn-text' }
      ]
    });
  };

  // ---------- صفحه‌ی جزر و مد ----------
  var el = null, timer = null, ocean = null;
  function render() {
    var t = DL.today(), res = DL.result(), c = Z.CREATURE[t.featured], known = !!Z.state.creatures[t.featured];
    var tech = Z.TECH[t.tech];
    var week = [];
    for (var i = 6; i >= 0; i--) {
      var k = Z.addDays(t.key, -i), rr = DL.result(k);
      week.push('<div class="wk' + (rr ? ' done' : '') + (i === 0 ? ' today' : '') + '"><small>' + Z.weekdayShort(k) + '</small><b>' + (rr ? Z.fa(rr.depth) : '—') + '</b><span>#' + Z.fa(Z.tideNumber(k)) + '</span></div>');
    }
    var body = Z.$('#daily-body');
    body.innerHTML =
      '<div class="tide-hero glass">' +
        '<div class="tide-num"><small>جزر و مد</small><b>#' + Z.fa(t.num) + '</b><span>' + Z.weekdayName(t.key) + ' · ' + Z.jalaliText(t.key) + '</span></div>' +
        '<p class="muted small">اقیانوسِ امروز برای همه‌ی غواص‌های ژرفا یکی است: همان قانون، همان تکنیک، همان موجودِ ویژه و همان پیام بطری.</p>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="card glass mini"><div class="ic-wrap">' + Z.icon(t.rule.icon) + '</div><small>قانون امروز</small><b>' + t.rule.name + '</b><span>' + t.rule.desc + '</span></div>' +
        '<div class="card glass mini"><div class="ic-wrap">' + Z.icon('lungs') + '</div><small>تکنیک امروز</small><b>' + tech.name + '</b><span>' + Z.fa(t.duration) + ' دقیقه · شروع از سطح</span></div>' +
      '</div>' +
      '<div class="card glass featured"><img alt="" src="' + Z.creatureThumb(t.featured, 96, !known) + '"><div><small>موجودِ ویژه‌ی امروز</small><b>' + (known ? c.name : 'ناشناخته؛ شاید امروز ببینی‌اش') + '</b><span>' + (known ? Z.RARITY[c.rar].name + ' · ' + Z.ZONES[c.zone].short : 'شانس دیدنش در جزر و مدِ امروز سه برابر است') + '</span></div></div>' +
      '<button class="card glass bottle" id="bottle-btn"><div class="bottle-ic">' + Z.icon('bottle') + '</div><div class="bottle-txt"><small>پیام بطری</small><b id="bottle-msg">' + (Z.state.seen['bottle-' + t.key] ? '«' + t.bottle[0] + '»' : 'بطری را باز کن') + '</b>' + (t.bottle[1] && Z.state.seen['bottle-' + t.key] ? '<span>— ' + t.bottle[1] + '</span>' : '') + '</div></button>' +
      (res ?
        '<div class="card glass result"><small>نتیجه‌ی رسمی امروز</small><div class="res-line"><b>' + Z.fa(res.depth) + '</b> متر · هماهنگی ' + Z.faPercent(res.sync) + '</div><div class="sum-grid sm">' +
          Array.from(res.grid).map(function (s) { return '<i class="q-' + ({ '🔵': 'p', '🟢': 'g', '🟡': 'o', '⚪': 'm' }[s] || 'm') + '"></i>'; }).join('') + '</div>' +
          '<div class="row gap"><button class="btn btn-primary grow" id="tide-share">' + Z.icon('share') + 'اشتراک نتیجه</button><button class="btn btn-ghost" id="tide-again">تمرین دوباره</button></div></div>'
        : '<button class="btn btn-primary btn-xl" id="tide-go">' + Z.icon('mask') + 'شیرجه‌ی امروز</button>') +
      '<button class="btn btn-ghost w100" id="tide-sound">' + Z.icon('s_wave') + 'پخشِ صدای اقیانوسِ امروز</button>' +
      '<div class="section-title">هفت جزر و مدِ اخیر</div><div class="week-strip">' + week.join('') + '</div>' +
      '<div class="next-tide muted small center" id="next-tide"></div>';
    var go = Z.$('#tide-go'); if (go) go.onclick = function () { A.sfx.tap(); DL.start(); };
    var sh = Z.$('#tide-share'); if (sh) sh.onclick = function () { A.sfx.tap(); DL.share(); };
    var ag = Z.$('#tide-again'); if (ag) ag.onclick = function () { A.sfx.tap(); DL.start(); };
    Z.$('#tide-sound').onclick = function () {
      A.sfx.tap(); var p = Z.soundscape.dailyPreset(t.key);
      Z.soundscape.play(p.levels); Z.ui.toast('«' + p.name + '» در حال پخش است', 'ok');
    };
    Z.$('#bottle-btn').onclick = function () {
      var key = 'bottle-' + t.key;
      if (!Z.state.seen[key]) {
        Z.state.seen[key] = 1; Z.store.dirty();
        A.sfx.bubbles(8); A.sfx.chime(6, 0.4); Z.haptic([10, 40, 10]);
        var b = Z.$('#bottle-btn'); b.classList.add('opened');
        setTimeout(render, 450);
      }
    };
    tickNext();
  }
  function tickNext() {
    var n = Z.$('#next-tide'); if (!n) return;
    var ms = Z.msToMidnight(), s = Math.floor(ms / 1000), hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
    n.textContent = 'جزر و مدِ بعدی تا ' + Z.faDigits((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss);
    if (ms < 1500) { setTimeout(function () { Z.progress.ensureDay(); render(); }, 1600); }
  }
  Z.screens = Z.screens || {};
  Z.screens.daily = {
    full: true,
    enter: function () {
      el = Z.$('#s-daily');
      if (!ocean) ocean = new Z.Ocean(Z.$('#daily-cv'), { dprCap: 1.5, depth: 120 });
      ocean.resize(); ocean.depth = ocean.view = 160;
      A.setMood('daily', DL.today().mood);
      render();
      clearInterval(timer); timer = setInterval(tickNext, 1000);
    },
    leave: function () { clearInterval(timer); A.setMood('home'); },
    frame: function (dt) {
      if (!ocean) return;
      if (Math.random() < dt * 0.15) { var c = Z.CREATURE[DL.today().featured]; if (Z.state.creatures[c.id]) ocean.swim(c, { alpha: 0.5, size: 60 }); }
      ocean.update(dt); ocean.render();
    },
    resize: function () { if (ocean) ocean.resize(); },
    refresh: render
  };
})(window.Z = window.Z || {});
