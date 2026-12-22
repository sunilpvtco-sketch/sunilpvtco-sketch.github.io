// PROTOTYPE - NOT FOR PRODUCTION
// Adsterra banners. They show only on the title, level select, pause and results screens, never
// during play, centred under the game. They load only when the game is served online (http or
// https), so a copy opened from disk, or a check, shows none. ?noads=1 turns them off;
// ?adpreview=1 draws an empty box where the banner goes, to check the layout without an ad.
window.ADS = {
  enabled: true,
  src: 'https://bauval.org/22/',               // Adsterra's script host for these units
  banners: [                                     // the widest that fits the window is used
    { w: 728, h: 90, key: '606bd5ab88cad38c8d26937201b24214' },
    { w: 320, h: 50, key: 'da435e7622847bd7893221a20c79d880' },
  ],
  showOn: ['title', 'select', 'pause', 'results'],
};

(function () {
  const A = window.ADS, q = new URLSearchParams(location.search);
  const online = /^https?:$/.test(location.protocol);
  const preview = q.get('adpreview') === '1';
  if (!A.enabled || q.get('noads') === '1' || (!online && !preview)) { A.update = () => {}; A.height = () => 0; return; }
  let box = null, shown = false, unit = null;
  function make() {
    // a short screen (a phone held sideways) takes the small banner, so the menus stay usable
    unit = A.banners.find(b => b.w <= innerWidth - 16 && b.h <= innerHeight * 0.14) || A.banners[A.banners.length - 1];
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:50%;bottom:calc(4px + env(safe-area-inset-bottom));transform:translateX(-50%);' +
      `width:${unit.w}px;height:${unit.h}px;z-index:5;display:none;`;
    if (preview) {
      box.style.cssText += 'border:2px dashed #ffd23f;box-sizing:border-box;color:#ffd23f;font:600 14px sans-serif;' +
        'display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.4);';
      box.textContent = `ad ${unit.w}x${unit.h}`;
    } else {
      // each banner lives in its own frame, so Adsterra's script writes into that frame only
      const f = document.createElement('iframe');
      f.width = unit.w; f.height = unit.h; f.scrolling = 'no'; f.frameBorder = '0';
      f.style.cssText = 'border:0;display:block;background:transparent;';
      f.title = 'Advertisement';
      f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent;overflow:hidden">' +
        '<script>atOptions={key:' + JSON.stringify(unit.key) + ",format:'iframe',height:" + unit.h + ',width:' + unit.w + ',params:{}};<\/script>' +
        '<script data-cfasync="false" src="' + A.src + unit.key + '"><\/script></body></html>';
      box.appendChild(f);
    }
    document.body.appendChild(box);
  }
  // called every frame with the scene's name: shows the banner on menus, hides it in play
  A.update = function (scene) {
    const want = A.showOn.includes(scene);
    if (want === shown) return;
    if (want && !box) make();
    if (box) box.style.display = want ? (preview ? 'flex' : 'block') : 'none';
    shown = want;
  };
  // how much of the game's bottom edge the banner covers, in the game's own pixels
  A.height = function (scale) { return shown && unit ? (unit.h + 8) / scale : 0; };
})();
