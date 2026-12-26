/**
 * Pause for the Game Store's older games (the ones not built on kit.js, which has its own pause).
 * Load it right after compat.js, before the game's own script.
 *
 * - A small II button at the top right of the game, plus P / Esc, and an automatic pause when the
 *   player switches app or tab during play.
 * - While paused the game is frozen: its animation-frame loop is held (games cap their frame step,
 *   so nothing jumps on resume) and taps / keys don't reach it. Tap anywhere or press P to resume.
 * - The ad banner (ads.js) shows while paused and hides on resume.
 * It reads the game's window.__state (function or object) to know whether play is going on.
 */
(function () {
  'use strict';
  var rAF = window.requestAnimationFrame.bind(window), held = [], paused = false;
  window.requestAnimationFrame = function (cb) {
    if (paused) { held.push(cb); return 0; }
    return rAF(cb);
  };
  var IDLE = /^(title|over|done|won|lost|dead|gameover|result|results|intro)$/;
  function playing() {
    try { var s = typeof window.__state === 'function' ? window.__state() : window.__state; return !!s && !IDLE.test(String(s.mode || '')); } catch (e) { return false; }
  }
  var btn, veil;
  function canvas() { var c = document.querySelectorAll('canvas'), best = null; for (var i = 0; i < c.length; i++) if (!best || c[i].clientWidth * c[i].clientHeight > best.clientWidth * best.clientHeight) best = c[i]; return best; }
  function place() {
    var c = canvas(); if (!c || !btn) return; var r = c.getBoundingClientRect();
    btn.style.left = (r.right - 36) + 'px'; btn.style.top = (r.top + Math.max(6, r.height * 0.075)) + 'px';
  }
  function set(on) {
    if (on === paused) return; paused = on;
    btn.textContent = on ? '\u25B6' : 'II'; btn.setAttribute('aria-label', on ? 'Resume' : 'Pause');
    veil.style.display = on ? 'flex' : 'none';
    if (window.GSAds) { if (on) window.GSAds.show(); else window.GSAds.hide(); }
    if (!on) { var q = held; held = []; for (var i = 0; i < q.length; i++) rAF(q[i]); }
  }
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = 'II'; btn.setAttribute('aria-label', 'Pause');
    btn.style.cssText = 'position:fixed;z-index:45;width:30px;height:30px;border:0;border-radius:9px;background:rgba(0,0,0,.45);color:#fff;font:900 12px system-ui,sans-serif;cursor:pointer;opacity:.75;padding:0';
    veil = document.createElement('div');
    veil.style.cssText = 'position:fixed;inset:0;z-index:44;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(5,8,20,.62);color:#fff;font:900 34px system-ui,sans-serif;text-align:center;cursor:pointer';
    veil.innerHTML = 'PAUSED<small style="font:700 14px system-ui,sans-serif;color:#ced4da;margin-top:8px">Tap or press P to resume</small>';
    document.body.appendChild(veil); document.body.appendChild(btn);
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!paused); });
    place(); addEventListener('resize', place); setTimeout(place, 300);
  }
  // While paused, swallow input before the game sees it; a tap on the screen resumes.
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) {
    addEventListener(t, function (e) {
      if (e.target === btn) { e.stopImmediatePropagation(); return; } // the button's own click still fires
      if (!paused) return;
      e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
      if (t === 'pointerdown') set(false);
    }, { capture: true, passive: false });
  });
  ['pointerup', 'pointermove', 'mouseup', 'mousemove', 'touchmove', 'touchend', 'click'].forEach(function (t) {
    addEventListener(t, function (e) { if (paused && e.target !== btn) { e.stopImmediatePropagation(); } }, true);
  });
  addEventListener('keydown', function (e) {
    if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) { e.stopImmediatePropagation(); e.preventDefault(); if (paused || playing()) set(!paused); return; }
    if (paused) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  addEventListener('keyup', function (e) { if (paused) e.stopImmediatePropagation(); }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden && !paused && playing()) set(true); });
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
  window.GSPause = { set: set, get paused() { return paused; } };
})();
