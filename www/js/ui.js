/* ژرفا — چارچوب رابط: مسیریابی صفحه‌ها، نوار پایین، پنجره‌ها، اعلان‌ها، صف جشن‌ها و حلقه‌ی ۶۰ فریم */
(function (Z) {
  'use strict';
  var U = Z.ui = { cur: null, stack: [] };
  var TABS = ['home', 'mixer', 'aqua', 'profile'];
  var modals = [], queue = [];
  function S() { return Z.screens || {}; }

  U.hydrate = function (root) {
    Z.$$('[data-ic]', root).forEach(function (el) {
      var span = document.createElement('span'); span.innerHTML = Z.icon(el.getAttribute('data-ic'));
      el.parentNode.replaceChild(span.firstChild, el);
    });
  };

  U.init = function () {
    U.hydrate(document);
    Z.$$('#nav [data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.getAttribute('data-go');
        if (g === 'dive-setup') { Z.audio.sfx.tap(); U.diveSetup(); return; }
        if (g === U.cur) return;
        Z.audio.sfx.soft(); U.go(g);
      });
    });
    Z.$$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { Z.audio.sfx.soft(); U.back(); }); });
    window.addEventListener('resize', Z.debounce(function () { var s = S()[U.cur]; if (s && s.resize) s.resize(); }, 120));
    ['xp', 'pearls', 'missions', 'streak', 'mixer:change', 'reset'].forEach(function (ev) {
      Z.on(ev, Z.debounce(function () { var s = S()[U.cur]; if (s && s.refresh) s.refresh(); }, 60));
    });
    Z.on('levelup', function (d) { U.queue(function () { levelUpModal(d); }); });
    Z.on('achievement', function (a) { U.notify(function () { Z.audio.sfx.achievement(); U.toast(a.name, 'ach', 3000, 'نشان تازه · +' + Z.fa(a.xp) + ' XP'); }); });
    Z.on('missionDone', function (m) { U.notify(function () { Z.audio.sfx.chime(6, 0.4); U.toast('ماموریت انجام شد', 'ok', 2800, Z.progress.missionText(m)); }); });
    Z.on('shieldUsed', function () { U.toast('سپرِ صدف، موجِ پیاپی‌ات را نجات داد', 'info', 4200); });
    Z.on('shieldEarned', function () { U.toast('یک سپرِ صدف گرفتی!', 'ok', 3600, 'اگر یک روز جا بمانی، رشته‌ی روزهایت نمی‌پرد'); });
    Z.on('mixer:timerDone', function () { U.toast('تایمر خواب تمام شد. شب آرامی داشته باشی', 'info', 5000); Z.progress.checkAchievements(); });
    loop();
  };

  U.go = function (name, params, keepScroll) {
    var s = S()[name]; if (!s) return;
    while (modals.length) U.closeModal(true);
    var prev = U.cur;
    if (prev && S()[prev] && S()[prev].leave) { try { S()[prev].leave(name); } catch (e) { console.error(e); } }
    if (prev) U.dropToasts(prev);
    Z.$$('.screen').forEach(function (el) { el.classList.remove('active'); });
    var el = Z.$('#s-' + name); if (el) el.classList.add('active');
    if (el && !keepScroll) Z.$$('.scroll', el).forEach(function (n) { n.scrollTop = 0; });
    var isTab = TABS.indexOf(name) >= 0;
    Z.$('#nav').classList.toggle('hidden', !isTab);
    Z.$$('#nav [data-go]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-go') === name); });
    if (isTab) U.stack = [name];
    else if (U.stack[U.stack.length - 1] !== name) U.stack.push(name);
    U.cur = name;
    if (s.enter) { try { s.enter(params || {}); } catch (e) { console.error(e); } }
    setTimeout(runQueue, 400);
  };
  U.back = function () {
    if (modals.length) {
      var top = modals[modals.length - 1];
      if (top.o.dismissible !== false) U.closeModal();
      return true;
    }
    var s = S()[U.cur];
    if (s && s.back && s.back()) return true;
    if (U.stack.length > 1) { U.stack.pop(); U.go(U.stack[U.stack.length - 1], null, true); return true; }
    if (U.cur !== 'home' && U.cur !== 'start') { U.go('home'); return true; }
    return false;
  };
  U.currentMood = function () { return U.cur === 'aqua' ? 'aquarium' : U.cur === 'harp' ? 'off' : 'home'; };

  // ---------- پنجره‌ها ----------
  U.modal = function (o) {
    o = o || {};
    var wrap = Z.h('div', { class: 'modal-wrap' + (o.center ? ' center' : '') });
    var m = Z.h('div', { class: 'modal ' + (o.cls || '') + (o.center ? ' center-modal' : ''), role: 'dialog' });
    if (o.title || o.icon) {
      m.appendChild(Z.h('div', { class: 'modal-head', html: (o.icon ? '<div class="mi">' + Z.icon(o.icon) + '</div>' : '') + '<h3>' + (o.title || '') + '</h3>' }));
    }
    var body = Z.h('div', { class: 'modal-body' });
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    m.appendChild(body);
    if (o.actions && o.actions.length) {
      var act = Z.h('div', { class: 'modal-actions' });
      o.actions.forEach(function (a) {
        var b = Z.h('button', { class: 'btn ' + (a.cls || 'btn-ghost'), type: 'button', html: (a.icon ? Z.icon(a.icon) : '') + '<span>' + a.text + '</span>' });
        b.addEventListener('click', function () {
          Z.audio.sfx.soft();
          if (!a.keep) U.closeModal();
          if (a.fn) a.fn(b);
        });
        act.appendChild(b);
      });
      m.appendChild(act);
    }
    wrap.appendChild(m);
    wrap.addEventListener('click', function (e) { if (e.target === wrap && o.dismissible !== false) U.closeModal(); });
    Z.$('#modal-root').appendChild(wrap);
    modals.push({ wrap: wrap, o: o, m: m });
    if (o.onOpen) { try { o.onOpen(m); } catch (e) { console.error(e); } }
    return m;
  };
  U.closeModal = function (instant) {
    var top = modals.pop(); if (!top) return;
    if (top.o.onClose) { try { top.o.onClose(); } catch (e) { console.error(e); } }
    if (instant) top.wrap.remove();
    else { top.wrap.classList.add('closing'); setTimeout(function () { top.wrap.remove(); }, 230); }
    setTimeout(runQueue, 320);
  };
  U.modalOpen = function () { return modals.length > 0; };
  U.confirm = function (o) {
    U.modal({ title: o.title, icon: o.icon || 'info', center: true, body: '<p class="muted">' + o.text + '</p>',
      actions: [{ text: o.yes || 'تأیید', cls: o.danger ? 'btn-danger' : 'btn-primary', fn: o.onYes }, { text: o.no || 'انصراف', cls: 'btn-text', fn: o.onNo }] });
  };
  U.input = function (o) {
    var m = U.modal({ title: o.title, icon: o.icon || 'edit', center: true,
      body: '<input class="field" id="ui-input" maxlength="' + (o.max || 24) + '" placeholder="' + Z.esc(o.placeholder || '') + '" value="' + Z.esc(o.value || '') + '">',
      actions: [{ text: o.yes || 'ذخیره', cls: 'btn-primary', fn: function () { var v = (Z.$('#ui-input', m) || {}).value || ''; v = v.trim(); if (v && o.onOk) o.onOk(v); } }, { text: 'انصراف', cls: 'btn-text' }] });
    setTimeout(function () { var i = Z.$('#ui-input', m); if (i) { i.focus(); i.select(); } }, 350);
  };

  // ---------- اعلان‌ها ----------
  var TI = { ok: 'check', info: 'info', ach: 'trophy', pearl: 'pearl' };
  // scope (اختیاری): نام صفحه‌ای که اعلان به آن تعلق دارد؛ با خروج از آن صفحه برداشته می‌شود
  U.toast = function (text, type, ms, sub, scope) {
    var box = Z.$('#toasts'); if (!box) return null;
    while (box.children.length >= 3) box.removeChild(box.firstChild);
    var t = Z.h('div', { class: 'toast ' + (type || 'ok'), html: '<div class="ti">' + Z.icon(TI[type] || 'check') + '</div><div>' + Z.esc(text) + (sub ? '<small>' + Z.esc(sub) + '</small>' : '') + '</div>' });
    if (scope) t.setAttribute('data-scope', scope);
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, ms || 2600);
    return t;
  };
  U.dropToasts = function (scope) {
    Z.$$('#toasts .toast').forEach(function (t) { if (t.getAttribute('data-scope') === scope) t.remove(); });
  };

  // ---------- صف اعلان‌های پاداش: یکی‌یکی، نه وسط غواصی و نه روی پنجره‌ها ----------
  var notes = [], noteBusy = false;
  U.notify = function (fn) { notes.push(fn); pumpNotes(); };
  function pumpNotes() {
    if (noteBusy || !notes.length) return;
    if (U.cur === 'dive' || U.cur === 'start' || U.cur === 'tut' || modals.length) { setTimeout(pumpNotes, 900); return; }
    var fn = notes.shift(); noteBusy = true;
    try { fn(); } catch (e) { console.error(e); }
    setTimeout(function () { noteBusy = false; pumpNotes(); }, 3100);
  }

  // ---------- صف جشن‌ها (ارتقای سطح بعد از بسته شدن پنجره‌ها) ----------
  U.queue = function (fn) { queue.push(fn); setTimeout(runQueue, 50); };
  function runQueue() {
    if (modals.length || !queue.length) return;
    if (U.cur === 'start' || U.cur === 'tut') return;
    var fn = queue.shift();
    try { fn(); } catch (e) { console.error(e); }
  }
  function levelUpModal(d) {
    Z.audio.sfx.levelUp();
    var un = d.unlocks || [];
    U.modal({
      center: true, cls: 'lvl-modal',
      body: '<div class="lvl-burst"><small class="muted">سطح تازه</small><div class="big">' + Z.fa(d.level) + '</div><b>' + Z.progress.rank(d.level) + '</b>' +
        '<div class="reward-row"><span class="rw pearl">+' + Z.fa(d.pearls) + ' مروارید</span></div>' +
        (un.length ? '<div class="unlock-list">' + un.map(function (u) { return '<div class="unlock-item"><div class="ic-wrap sun">' + Z.icon(u.icon) + '</div><div><small>' + u.kind + ' · باز شد</small><b>' + u.name + '</b></div></div>'; }).join('') + '</div>' : '') + '</div>',
      actions: [{ text: 'عالی!', cls: 'btn-sun' }]
    });
  }

  // ---------- برگه‌ی تنظیم غواصی ----------
  function techSvg(t) {
    var tot = 0; t.ph.forEach(function (p) { tot += p[1]; });
    var x = 2, pts = ['2,26'], W = 42;
    t.ph.forEach(function (p) {
      var dx = p[1] / tot * W;
      var y = p[0] === 'in' ? 4 : p[0] === 'out' ? 26 : (p[0] === 'hold' ? 4 : 26);
      x += dx; pts.push(x.toFixed(1) + ',' + y);
    });
    return '<svg class="tv" viewBox="0 0 46 30"><polyline points="' + pts.join(' ') + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }
  U.techSvg = techSvg;
  U.diveSetup = function () {
    var st = Z.state.settings, P = Z.progress;
    if (!P.isUnlocked('technique', st.technique)) st.technique = 'calm';
    if (!P.isUnlocked('duration', st.duration)) st.duration = 3;
    if (!P.isUnlocked('station', st.station)) st.station = 0;
    function body() {
      var tech = Z.TECHNIQUES.map(function (t) {
        var un = P.isUnlocked('technique', t.id);
        return '<button class="tech' + (st.technique === t.id ? ' on' : '') + (un ? '' : ' locked') + '" data-t="' + t.id + '" type="button">' + techSvg(t) +
          '<div><b>' + (un ? '' : '🔒 ') + t.name + '</b><span>' + (un ? t.desc : 'در سطح ' + Z.fa(t.lvl) + ' باز می‌شود') + '</span></div></button>';
      }).join('');
      var dur = Z.DURATIONS.map(function (d) {
        var un = P.isUnlocked('duration', d.min);
        return '<button class="chip' + (st.duration === d.min ? ' on' : '') + (un ? '' : ' locked') + '" data-d="' + d.min + '" type="button">' + (un ? '' : Z.icon('lock')) + (d.min ? Z.fa(d.min) + ' دقیقه' : 'آزاد') + '</button>';
      }).join('');
      var sta = Z.ZONES.map(function (z) {
        var un = P.isUnlocked('station', z.id);
        return '<button class="chip' + (st.station === z.id ? ' on' : '') + (un ? '' : ' locked') + '" data-s="' + z.id + '" type="button">' + (un ? '' : Z.icon('lock')) + z.short + '<small>' + Z.fa(z.from) + ' م</small></button>';
      }).join('');
      return '<span class="opt-label">تکنیک تنفس</span><div class="tech-list">' + tech + '</div>' +
        '<span class="opt-label">مدت غواصی</span><div class="dur-row">' + dur + '</div>' +
        '<span class="opt-label">ایستگاه شروع</span><div class="station-row">' + sta + '</div>' +
        '<p class="muted small mt">ایستگاه‌های عمیق‌تر با رسیدن به عمقشان باز می‌شوند. هر چه پایین‌تر بروی، هماهنگی دقیق‌تری لازم است.</p>';
    }
    var m = U.modal({
      title: 'آماده‌ی شیرجه', icon: 'mask', cls: 'setup-modal', body: body(),
      actions: [{ text: 'شیرجه بزن', cls: 'btn-primary', icon: 'mask', fn: function () {
        Z.store.dirty();
        U.go('dive', { mode: 'normal', tech: st.technique, duration: st.duration, station: st.station });
      } }, { text: 'انصراف', cls: 'btn-text' }]
    });
    function bind() {
      var bodyEl = Z.$('.modal-body', m);
      Z.$$('[data-t]', bodyEl).forEach(function (b) { b.onclick = function () { var id = b.dataset.t; if (!P.isUnlocked('technique', id)) { Z.audio.sfx.error(); U.toast('این تکنیک در سطح ' + Z.fa(P.reqLevel('technique', id)) + ' باز می‌شود', 'info'); return; } st.technique = id; Z.audio.sfx.tap(); redraw(); }; });
      Z.$$('[data-d]', bodyEl).forEach(function (b) { b.onclick = function () { var v = +b.dataset.d; if (!P.isUnlocked('duration', v)) { Z.audio.sfx.error(); U.toast('در سطح ' + Z.fa(P.reqLevel('duration', v)) + ' باز می‌شود', 'info'); return; } st.duration = v; Z.audio.sfx.tap(); redraw(); }; });
      Z.$$('[data-s]', bodyEl).forEach(function (b) { b.onclick = function () { var v = +b.dataset.s; if (!P.isUnlocked('station', v)) { Z.audio.sfx.error(); U.toast('اول باید به عمق ' + Z.fa(Z.ZONES[v].from) + ' متر برسی', 'info'); return; } st.station = v; Z.audio.sfx.tap(); redraw(); }; });
    }
    function redraw() { var bodyEl = Z.$('.modal-body', m), top = m.scrollTop; bodyEl.innerHTML = body(); bind(); m.scrollTop = top; }
    bind();
  };

  // ---------- حلقه‌ی رندر ----------
  function loop() {
    var last = performance.now();
    function f(now) {
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      if (!document.hidden) {
        var s = S()[U.cur];
        if (s && s.frame) { try { s.frame(dt); } catch (e) { console.error(e); } }
      }
      Z.raf(f);
    }
    Z.raf(f);
  }
})(window.Z = window.Z || {});
