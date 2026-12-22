/**
 * Game Store ads — one bottom banner shown only when the player loses (game over) or pauses,
 * never during play. Loaded by every store game after compat.js.
 *
 * Settings (edit here):
 *   client — Google publisher ID (the same ID as the AdMob account, from app-ads.txt).
 *   slot   — an AdSense *display ad unit* ID (numbers only). Leave '' until AdSense approves the site:
 *            until then the banner advertises another Game Store game instead ("house ad").
 *
 * How a game tells this file what is happening:
 *   - Games that publish their state as window.__state (a function or an object) are watched:
 *     a `mode` of over / done / won / lost / dead / gameover / pause / paused / result shows the banner.
 *   - Games can also call GSAds.show('pause') / GSAds.hide() directly.
 * AdMob itself only runs inside phone apps; in an Android/iOS app shell that injects
 * window.GSAdMob ({ showBanner(), hideBanner() }), that native AdMob banner is used instead.
 */
(function () {
  'use strict';
  var CFG = { client: 'ca-pub-9774007340367382', slot: '', width: 320, height: 50 };
  var END = /^(over|done|won|lost|dead|gameover|game_over|pause|paused|result|results)$/;
  var GAMES = [
    ['joker-rummy', 'Joker Rummy'], ['chess', 'Chess'], ['ludo', 'Ludo'], ['sudoku', 'Sudoku'], ['super-over', 'Super Over'],
    ['bubble-pop', 'Bubble Pop'], ['block-fit', 'Block Fit'], ['carrom-clash', 'Carrom Clash'], ['hill-rider', 'Hill Rider'],
    ['pool-break', 'Pool Break'], ['teen-patti', 'Teen Patti'], ['turbo-circuit', 'Turbo Circuit'], ['fruit-slice', 'Fruit Slice']
  ];
  var here = (location.pathname.match(/games\/([^/]+)\//) || [])[1];
  var box = null, shown = false, forced = null, adsenseDone = false;

  function online() { return /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname); }
  function make() {
    box = document.createElement('div');
    box.setAttribute('role', 'complementary'); box.setAttribute('aria-label', 'Advertisement');
    box.style.cssText = 'position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:50;' +
      'width:' + CFG.width + 'px;max-width:calc(100vw - 12px);height:' + CFG.height + 'px;display:none;font:600 13px system-ui,sans-serif';
    var tag = '<span style="position:absolute;top:-15px;left:0;font:700 10px system-ui,sans-serif;color:#cfd3dc;background:rgba(0,0,0,.55);padding:1px 5px;border-radius:4px">Ad</span>';
    if (CFG.slot && online()) {
      box.innerHTML = tag + '<ins class="adsbygoogle" style="display:inline-block;width:' + CFG.width + 'px;height:' + CFG.height + 'px" data-ad-client="' + CFG.client + '" data-ad-slot="' + CFG.slot + '"></ins>';
    } else {
      var pool = GAMES.filter(function (g) { return g[0] !== here; }), pick = pool[Math.floor(Math.random() * pool.length)];
      box.innerHTML = tag + '<a href="../../#game-' + pick[0] + '" target="_parent" style="display:flex;align-items:center;gap:10px;height:100%;padding:0 10px 0 4px;box-sizing:border-box;border-radius:10px;text-decoration:none;color:#fff;background:linear-gradient(90deg,#1e2a5a,#3b2f7a);box-shadow:0 6px 18px rgba(0,0,0,.4)">' +
        '<img src="../' + pick[0] + '/icon.jpg" alt="" width="42" height="42" style="border-radius:9px;flex:none">' +
        '<span style="flex:1;line-height:1.2">' + pick[1] + '<br><small style="font-weight:500;color:#c8ccff">Free on Game Store</small></span>' +
        '<span style="background:#2f9e44;padding:7px 12px;border-radius:8px;font-weight:800">PLAY</span></a>';
    }
    document.body.appendChild(box);
  }
  function fillAdsense() {
    if (adsenseDone || !CFG.slot || !online()) return;
    adsenseDone = true;
    var s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CFG.client;
    s.onerror = function () { if (box) { box.remove(); box = null; } CFG.slot = ''; if (shown) { shown = false; show(); } };
    document.head.appendChild(s);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }
  function show() {
    if (shown) return; shown = true;
    if (window.GSAdMob && window.GSAdMob.showBanner) { try { window.GSAdMob.showBanner(); } catch (e) {} return; }
    if (!box) make();
    box.style.display = 'block'; fillAdsense();
  }
  function hide() {
    if (!shown) return; shown = false;
    if (window.GSAdMob && window.GSAdMob.hideBanner) { try { window.GSAdMob.hideBanner(); } catch (e) {} return; }
    if (box) box.style.display = 'none';
  }
  function mode() {
    try { var s = typeof window.__state === 'function' ? window.__state() : window.__state; return s && (s.mode || s.scene || s.phase); } catch (e) { return null; }
  }
  setInterval(function () {
    var want = forced != null ? forced : END.test(String(mode() || ''));
    if (want) show(); else hide();
  }, 300);
  window.GSAds = {
    show: function () { forced = true; show(); },
    hide: function () { forced = null; hide(); },
    config: CFG
  };
})();
