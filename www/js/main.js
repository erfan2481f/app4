/* ژرفا — راه‌اندازی: بارگذاری ذخیره، افزونه‌های بومی، پس‌زمینه/پیش‌زمینه، تغییر روز */
(function (Z) {
  'use strict';
  var A = Z.audio, P = Z.progress, U = Z.ui;
  var M = Z.main = { hidden: false };

  M.applySettings = function () {
    var s = Z.state.settings;
    document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
    if (A.ready) A.applyVolumes();
  };

  function cur() { return (Z.screens || {})[U.cur]; }

  function onHidden() {
    if (M.hidden) return; M.hidden = true;
    try { Z.store.save(); } catch (e) { /* ignore */ }
    try { var s = cur(); if (U.cur === 'dive' && s && s.pause) s.pause(); } catch (e) { console.error(e); }
    try {
      var keep = Z.soundscape.playing && Z.state.settings.bgAudio;
      if (!keep) A.suspend();
    } catch (e) { console.error(e); }
  }
  function onVisible() {
    if (!M.hidden) return; M.hidden = false;
    try { if (A.ready && U.cur !== 'start') A.resume(); } catch (e) { /* ignore */ }
    try { checkDay(); var s = cur(); if (s && s.refresh) s.refresh(); } catch (e) { console.error(e); }
  }
  function checkDay() {
    if (!Z.state || Z.state.daily.key === Z.todayKey()) return;
    P.ensureDay();
  }

  function nativeSetup() {
    try {
      var SB = Z.plugin('StatusBar');
      if (SB) {
        if (SB.setBackgroundColor) SB.setBackgroundColor({ color: '#020b18' }).catch(function () { /* ignore */ });
        if (SB.setStyle) SB.setStyle({ style: 'DARK' }).catch(function () { /* ignore */ });
      }
    } catch (e) { /* ignore */ }
    try {
      var App = Z.plugin('App');
      if (App && App.addListener) {
        App.addListener('backButton', function () {
          var handled = false;
          try { handled = U.back(); } catch (e) { handled = false; }
          if (!handled) {
            try { Z.store.save(); } catch (e) { /* ignore */ }
            if (App.exitApp) App.exitApp();
          }
        });
        App.addListener('appStateChange', function (st) { if (st && st.isActive) onVisible(); else onHidden(); });
      }
    } catch (e) { /* ignore */ }
  }

  M.boot = function () {
    Z.store.load();
    P.ensureDay();
    M.applySettings();
    U.init();
    nativeSetup();

    document.addEventListener('visibilitychange', function () { if (document.hidden) onHidden(); else onVisible(); });
    window.addEventListener('pagehide', function () { try { Z.store.save(); } catch (e) { /* ignore */ } });
    window.addEventListener('blur', function () { try { if (Z.store.isDirty()) Z.store.save(); } catch (e) { /* ignore */ } });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

    Z.on('newday', function () {
      var s = cur(); if (s && s.refresh) s.refresh();
      if (U.cur !== 'start' && U.cur !== 'tut' && U.cur !== 'dive') U.toast('روز تازه! ماموریت‌ها و جزر و مدِ جدید آمدند', 'info', 3600);
    });
    setInterval(function () { if (!document.hidden) { try { checkDay(); } catch (e) { /* ignore */ } } }, 30000);

    U.go('start');
    P.checkAchievements();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', M.boot);
  else M.boot();
})(window.Z = window.Z || {});
