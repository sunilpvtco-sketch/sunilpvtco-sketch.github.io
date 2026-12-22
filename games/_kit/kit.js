/**
 * Game Kit — shared helpers for the Game Store's built-in games.
 *
 * Usage (in games/<id>/index.html):
 *   <script src="../_kit/kit.js"></script>
 *   <script>{ const K = Kit({ id: 'my-game', title: 'My Game', bg: '#123' }); ... K.run(update, draw) }</script>
 *
 * Gives each game: a crisp 360×640 canvas scaled to the screen, pointer + keyboard input,
 * drawing helpers, procedural textures, particles, sound effects, best-score storage,
 * a standard title/game-over panel, buttons, and realistic playing cards (with jokers).
 */
(function () {
  'use strict';
  function Kit(o) {
    const W = o.W || 360, H = o.H || 640;
    const st = document.createElement('style');
    st.textContent = `html,body{margin:0;height:100%;background:${o.bg || '#111'};overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
canvas{display:block;margin:auto;width:min(100vw,${(W / H * 100).toFixed(3)}vh);height:min(100vh,${(H / W * 100).toFixed(3)}vw)}`;
    document.head.appendChild(st);
    if (!document.title) document.title = o.title || 'Game';
    const cv = document.createElement('canvas'); cv.setAttribute('aria-label', (o.title || 'Game') + ' game');
    document.body.appendChild(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const K = { W, H, g, cv, keys: {}, shake: 0, t: 0, pointers: new Map(), muted: false };
    try { K.muted = localStorage.getItem('gs-muted') === '1' } catch (e) {}

    /* ---------- math ---------- */
    K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    K.lerp = (a, b, k) => a + (b - a) * k;
    K.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
    K.ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
    K.pick = arr => arr[Math.floor(Math.random() * arr.length)];
    K.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] } return arr };
    K.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

    /* ---------- input ---------- */
    const hs = { down: [], move: [], up: [], key: [], keyup: [] };
    K.on = (ev, fn) => hs[ev].push(fn);
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, id: e.pointerId } };
    /* ---------- pause: button, P / Esc, and auto-pause when the player switches away; the ad banner shows while paused ---------- */
    K.paused = false;
    const pb = document.createElement('button');
    pb.type = 'button'; pb.setAttribute('aria-label', 'Pause'); pb.textContent = 'II';
    pb.style.cssText = 'position:fixed;z-index:40;width:30px;height:30px;border:0;border-radius:9px;background:rgba(0,0,0,.45);color:#fff;font:900 12px system-ui,sans-serif;cursor:pointer;opacity:.75;padding:0';
    document.body.appendChild(pb);
    const placePb = () => { const r = cv.getBoundingClientRect(); pb.style.left = (r.right - 36) + 'px'; pb.style.top = (r.top + 52 * r.height / H) + 'px'; };
    addEventListener('resize', placePb); setTimeout(placePb, 0);
    const playing = () => { try { const s = window.__state && window.__state(); return !s || !/^(title|over|done|won|lost|dead|gameover|result)$/.test(String(s.mode || '')); } catch (e) { return true } };
    K.pause = on => {
      if (on === K.paused) return; K.paused = on; K.pointers.clear(); for (const k in K.keys) K.keys[k] = false;
      pb.textContent = on ? '▶' : 'II'; pb.setAttribute('aria-label', on ? 'Resume' : 'Pause');
      if (window.GSAds) on ? window.GSAds.show() : window.GSAds.hide();
    };
    pb.addEventListener('click', e => { e.stopPropagation(); K.pause(!K.paused) });
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing()) K.pause(true) });
    cv.addEventListener('pointerdown', e => { if (K.paused) { K.pause(false); return } try { cv.setPointerCapture(e.pointerId) } catch (err) {} const p = pt(e); K.pointers.set(e.pointerId, p); unlock(); hs.down.forEach(f => f(p.x, p.y, p)) });
    cv.addEventListener('pointermove', e => { const p = pt(e), d = K.pointers.has(e.pointerId); if (d) K.pointers.set(e.pointerId, p); hs.move.forEach(f => f(p.x, p.y, d, p)) });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { const p = pt(e); K.pointers.delete(e.pointerId); hs.up.forEach(f => f(p.x, p.y, p)) });
    addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) { K.pause(!K.paused); return }
      if (K.paused) return;
      const first = !K.keys[e.key]; K.keys[e.key] = true; unlock();
      if (first) hs.key.forEach(f => f(e.key, e));
    });
    addEventListener('keyup', e => { K.keys[e.key] = false; hs.keyup.forEach(f => f(e.key, e)) });
    K.held = (...names) => names.some(n => K.keys[n]);

    /* ---------- drawing ---------- */
    K.rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) };
    K.text = (s, x, y, size = 16, col = '#fff', align = 'center', weight = 700, font = 'system-ui,-apple-system,"Segoe UI",sans-serif') => {
      g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = `${weight} ${size}px ${font}`; g.fillText(s, x, y);
    };
    K.vgrad = (y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr };
    K.circle = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() };
    K.shadow = (blur = 8, y = 3, col = 'rgba(0,0,0,.35)') => { g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetY = y };
    K.noShadow = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0 };
    /** A button is {x,y,w,h}. Draws a raised, textured button. */
    K.button = (b, label, opt = {}) => {
      const col = opt.col || '#2f5bea', down = opt.on, dis = opt.disabled;
      g.save(); g.globalAlpha = dis ? .45 : 1;
      K.rr(b.x + 1, b.y + 4, b.w, b.h, opt.r ?? 14); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
      K.rr(b.x, b.y + (down ? 3 : 0), b.w, b.h, opt.r ?? 14);
      const gr = g.createLinearGradient(0, b.y, 0, b.y + b.h); gr.addColorStop(0, shade(col, 22)); gr.addColorStop(1, shade(col, -12)); g.fillStyle = gr; g.fill();
      K.rr(b.x + 3, b.y + 3 + (down ? 3 : 0), b.w - 6, b.h * .42, (opt.r ?? 14) - 3); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();
      K.text(label, b.x + b.w / 2, b.y + b.h / 2 + (opt.size || 15) * .36 + (down ? 3 : 0), opt.size || 15, opt.ink || '#fff', 'center', 800);
      g.restore();
    };
    K.hit = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    /** Standard overlay panel used for title, pause and game-over screens. */
    K.panel = (title, lines, opt = {}) => {
      const h = 110 + lines.length * 27, y = opt.y ?? (H - h) / 2 - 20;
      g.save(); K.shadow(30, 10, 'rgba(0,0,0,.5)');
      K.rr(28, y, W - 56, h, 24); g.fillStyle = opt.bg || 'rgba(14,16,28,.9)'; g.fill(); K.noShadow();
      g.strokeStyle = opt.accent || '#ffd166'; g.lineWidth = 2; g.stroke();
      K.text(title, W / 2, y + 52, title.length > 14 ? 26 : 32, opt.accent || '#ffd166', 'center', 900);
      lines.forEach((l, i) => K.text(l, W / 2, y + 92 + i * 27, 15, i === lines.length - 1 && opt.cta !== false ? '#ffffff' : '#d9deea', 'center', i === lines.length - 1 ? 800 : 500));
      g.restore();
    };
    /** Top bar with up to three labels. */
    K.bar = (left, mid, right, opt = {}) => {
      g.fillStyle = opt.bg || 'rgba(0,0,0,.45)'; g.fillRect(0, 0, W, opt.h || 44);
      if (left) K.text(left, 12, 28, 15, '#fff', 'left', 800);
      if (mid) K.text(mid, W / 2, 28, 15, opt.midCol || '#ffd166', 'center', 900);
      if (right) K.text(right, W - 12, 28, 14, '#d9deea', 'right', 700);
    };
    function shade(hex, pct) {
      const n = parseInt(hex.slice(1), 16), f = pct / 100;
      const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(K.clamp(v + (f > 0 ? (255 - v) * f : v * f), 0, 255)));
      return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
    }
    K.shade = shade;

    /* ---------- textures (procedural, generated once) ---------- */
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] };
    const grainify = (x, w, h, amt) => { const d = x.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - .5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n } x.putImageData(d, 0, 0) };
    K.noise = (w, h, base, amt = 20) => { const [c, x] = mk(w, h); x.fillStyle = base; x.fillRect(0, 0, w, h); grainify(x, w, h, amt); return c };
    K.wood = (w, h, base, dark, lines = 80, vertical = false) => {
      const [c, x] = mk(w, h); x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (let i = 0; i < lines; i++) {
        const o = Math.random() * (vertical ? w : h), amp = 2 + Math.random() * 6, f = .004 + Math.random() * .012, ph = Math.random() * 6;
        x.strokeStyle = dark; x.globalAlpha = .05 + Math.random() * .13; x.lineWidth = .6 + Math.random() * 1.6; x.beginPath();
        for (let t = 0; t <= (vertical ? h : w); t += 4) { const v = o + Math.sin(t * f + ph) * amp + Math.sin(t * f * 3.1) * amp * .3; vertical ? x.lineTo(v, t) : x.lineTo(t, v) }
        x.stroke();
      }
      x.globalAlpha = 1; grainify(x, w, h, 12); return c;
    };
    K.felt = (w, h, base = '#13653a') => {
      const [c, x] = mk(w, h); x.fillStyle = base; x.fillRect(0, 0, w, h); grainify(x, w, h, 22);
      const v = x.createRadialGradient(w / 2, h * .45, Math.min(w, h) * .2, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
      x.fillStyle = v; x.fillRect(0, 0, w, h); return c;
    };
    K.bricks = (w, h, base, mortar, bw = 32, bh = 16) => {
      const [c, x] = mk(w, h); x.fillStyle = mortar; x.fillRect(0, 0, w, h);
      for (let r = 0; r * bh < h; r++) for (let cc = -1; cc * bw < w; cc++) { x.fillStyle = shade(base, (Math.random() - .5) * 18); x.fillRect(cc * bw + (r % 2) * bw / 2 + 1, r * bh + 1, bw - 2, bh - 2) }
      grainify(x, w, h, 16); return c;
    };
    K.grass = (w, h, base = '#3f9b3f') => { const [c, x] = mk(w, h); x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 30; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,40,0' : '200,255,160'},${Math.random() * .12})`; x.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 3) } grainify(x, w, h, 10); return c };
    K.pattern = c => g.createPattern(c, 'repeat');
    K.vignette = (a = .45) => { const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H) };

    /* ---------- particles and floating text ---------- */
    K.fx = [];
    K.burst = (x, y, col, n = 14, spd = 200) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = spd * (.3 + Math.random() * .7); K.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1, col, s: 2 + Math.random() * 2.5 }) } };
    K.float = (txt, x, y, col = '#ffd166', size = 18) => K.fx.push({ txt, x, y, vx: 0, vy: -50, a: 1.3, col, size });
    function fxStep(dt) { for (const p of K.fx) { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.txt) p.vy += 380 * dt; p.a -= dt * (p.txt ? .9 : 1.7) } K.fx = K.fx.filter(p => p.a > 0) }
    function fxDraw() {
      for (const p of K.fx) {
        g.globalAlpha = K.clamp(p.a, 0, 1);
        if (p.txt) { g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.font = `900 ${p.size}px system-ui,sans-serif`; g.textAlign = 'center'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y) }
        else { g.fillStyle = p.col; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s) }
      }
      g.globalAlpha = 1;
    }

    /* ---------- sound (tiny WebAudio synth, no files) ---------- */
    let ac = null;
    function unlock() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { ac = null } } else if (ac.state === 'suspended') ac.resume().catch(() => {}) }
    const SFX = {
      tap: [['square', 520, 520, .04, .05]], click: [['triangle', 800, 600, .03, .06]],
      card: [['triangle', 300, 180, .05, .08]], coin: [['sine', 880, 1320, .09, .12], ['sine', 1320, 1760, .08, .1, .06]],
      hit: [['sawtooth', 160, 60, .12, .14]], boom: [['sawtooth', 120, 30, .3, .25]], jump: [['square', 300, 620, .12, .08]],
      win: [['triangle', 523, 523, .12, .1], ['triangle', 659, 659, .12, .1, .12], ['triangle', 784, 784, .2, .12, .24], ['triangle', 1046, 1046, .3, .12, .36]],
      lose: [['sawtooth', 400, 300, .18, .1], ['sawtooth', 300, 180, .3, .1, .18]], bad: [['square', 180, 140, .12, .08]], pop: [['sine', 600, 900, .06, .1]]
    };
    K.sfx = name => {
      if (!ac || K.muted || !SFX[name]) return;
      const now = ac.currentTime;
      for (const [type, f0, f1, dur, vol, delay = 0] of SFX[name]) {
        const os = ac.createOscillator(), ga = ac.createGain(); os.type = type;
        os.frequency.setValueAtTime(f0, now + delay); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + delay + dur);
        ga.gain.setValueAtTime(vol, now + delay); ga.gain.exponentialRampToValueAtTime(.0001, now + delay + dur);
        os.connect(ga); ga.connect(ac.destination); os.start(now + delay); os.stop(now + delay + dur + .02);
      }
    };
    K.toggleMute = () => { K.muted = !K.muted; try { localStorage.setItem('gs-muted', K.muted ? '1' : '0') } catch (e) {} };

    /* ---------- storage ---------- */
    K.best = (v, key = 'best') => {
      const k = `gs-${o.id || o.title}-${key}`; let b = 0;
      try { b = +localStorage.getItem(k) || 0 } catch (e) {}
      if (v != null && (o.lowBest ? (b === 0 || v < b) : v > b)) { b = v; try { localStorage.setItem(k, b) } catch (e) {} }
      return b;
    };

    /* ---------- playing cards ---------- */
    const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const cache = {};
    const paper = (w, h) => cache['p' + w + 'x' + h] ||= K.noise(w, h, '#fdfaf2', 9);
    const back = (w, h, col) => cache['b' + w + 'x' + h + col] ||= (() => {
      const [c, x] = mk(w, h); x.fillStyle = col; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,215,140,.32)'; x.lineWidth = 1;
      for (let i = -h; i < w + h; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke() }
      x.strokeStyle = '#f2d38a'; x.lineWidth = 2; x.strokeRect(3.5, 3.5, w - 7, h - 7);
      x.fillStyle = '#f2d38a'; x.font = `700 ${Math.round(w * .34)}px Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♛', w / 2, h / 2 + 1);
      return c;
    })();
    K.cards = {
      SUITS, RANKS,
      red: c => c.s === 1 || c.s === 2,
      /** Standard deck. jokers: number of printed jokers to add; decks: how many 52-card packs. */
      deck(jokers = 0, decks = 1) { const d = []; for (let k = 0; k < decks; k++) for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) d.push({ s, r }); for (let j = 0; j < jokers; j++) d.push({ joker: true, s: -1, r: -1 }); return K.shuffle(d) },
      name: c => c.joker ? 'Joker' : RANKS[c.r] + SUITS[c.s],
      /** Draws a card. opt: up (default true), sel (raised + glow), dim, wild (gold star badge), back colour. */
      draw(c, x, y, w = 48, h = 68, opt = {}) {
        const up = opt.up !== false, r = Math.max(4, w * .1);
        g.save(); if (opt.sel) y -= h * .12;
        K.shadow(opt.sel ? 12 : 5, opt.sel ? 6 : 2, 'rgba(0,0,0,.4)');
        K.rr(x, y, w, h, r); g.fillStyle = '#fff'; g.fill(); K.noShadow();
        g.save(); K.rr(x, y, w, h, r); g.clip();
        if (!up) { g.drawImage(back(w, h, opt.back || '#8e1b2c'), x, y); g.restore(); K.rr(x + .5, y + .5, w - 1, h - 1, r); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke(); g.restore(); return }
        g.drawImage(paper(w, h), x, y);
        if (c.joker) {
          const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#5f3dc4'); gr.addColorStop(.5, '#d6336c'); gr.addColorStop(1, '#f59f00');
          g.fillStyle = gr; g.globalAlpha = .14; g.fillRect(x, y, w, h); g.globalAlpha = 1;
          g.fillStyle = '#7048e8'; g.font = `900 ${Math.round(w * .17)}px Georgia,serif`; g.textAlign = 'center';
          'JOKER'.split('').forEach((ch, i) => g.fillText(ch, x + w * .14, y + h * .2 + i * w * .17));
          // jester face
          const cx = x + w * .58, cy = y + h * .55, s = w * .3;
          g.fillStyle = '#d6336c'; g.beginPath(); g.moveTo(cx - s, cy - s * .4); g.lineTo(cx - s * .6, cy - s * 1.4); g.lineTo(cx, cy - s * .6); g.lineTo(cx + s * .6, cy - s * 1.4); g.lineTo(cx + s, cy - s * .4); g.fill();
          g.fillStyle = '#f59f00'; for (const dx of [-.6, .6]) K.circle(cx + s * dx, cy - s * 1.42, s * .17, '#f59f00');
          K.circle(cx, cy, s * .62, '#ffe8cc'); K.circle(cx - s * .22, cy - s * .1, s * .08, '#222'); K.circle(cx + s * .22, cy - s * .1, s * .08, '#222');
          g.strokeStyle = '#c2255c'; g.lineWidth = Math.max(1, w * .03); g.beginPath(); g.arc(cx, cy + s * .08, s * .3, .2, Math.PI - .2); g.stroke();
          K.circle(cx, cy + s * .02, s * .1, '#e03131');
        } else {
          const red = K.cards.red(c), col = red ? '#c8102e' : '#1b1b1f', fs = Math.round(w * .3);
          g.fillStyle = col; g.textAlign = 'left';
          g.font = `700 ${c.r === 9 ? Math.round(fs * .82) : fs}px Georgia,serif`; g.fillText(RANKS[c.r], x + w * .07, y + fs * .98);
          g.font = `${Math.round(fs * .78)}px Georgia,"Segoe UI Symbol",serif`; g.fillText(SUITS[c.s], x + w * .08, y + fs * 1.75);
          g.textAlign = 'center';
          if (c.r >= 10) {
            K.rr(x + w * .26, y + h * .28, w * .66, h * .64, 3); g.fillStyle = red ? '#fde3e3' : '#e3e8f5'; g.fill(); g.strokeStyle = '#c9a24a'; g.lineWidth = 1.5; g.stroke();
            g.fillStyle = col; g.font = `700 ${Math.round(w * .42)}px Georgia,serif`; g.fillText(['♞', '♛', '♚'][c.r - 10], x + w * .59, y + h * .72);
            g.font = `${Math.round(w * .2)}px Georgia,serif`; g.fillText(SUITS[c.s], x + w * .59, y + h * .86);
          } else { g.font = `${Math.round(w * (c.r === 0 ? .62 : .44))}px Georgia,"Segoe UI Symbol",serif`; g.fillText(SUITS[c.s], x + w * .6, y + h * .74) }
        }
        if (opt.wild) { K.circle(x + w - w * .16, y + w * .16, w * .13, '#f59f00'); g.fillStyle = '#fff'; g.font = `900 ${Math.round(w * .17)}px system-ui`; g.fillText('★', x + w - w * .16, y + w * .22) }
        g.restore();
        K.rr(x + .5, y + .5, w - 1, h - 1, r); g.strokeStyle = opt.sel ? '#ffd166' : 'rgba(0,0,0,.25)'; g.lineWidth = opt.sel ? 2.5 : 1; g.stroke();
        if (opt.dim) { K.rr(x, y, w, h, r); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill() }
        g.restore();
      }
    };

    /* ---------- loop ---------- */
    K.run = (update, draw) => {
      let last = performance.now();
      function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now; K.t += dt; K.shake = Math.max(0, K.shake - dt);
        if (!K.paused) { update(dt); fxStep(dt) }
        g.save(); if (K.shake > 0 && !K.paused) g.translate((Math.random() - .5) * 14 * K.shake, (Math.random() - .5) * 14 * K.shake);
        draw(); fxDraw(); g.restore();
        if (K.paused) { g.fillStyle = 'rgba(5,8,20,.62)'; g.fillRect(0, 0, W, H); K.text('PAUSED', W / 2, H / 2 - 20, 34, '#fff', 'center', 900); K.text('Tap or press P to resume', W / 2, H / 2 + 14, 14, '#ced4da', 'center', 700) }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    };
    /** Read-only hook for automated play tests. */
    K.expose = fn => { window.__state = fn };
    return K;
  }
  window.Kit = Kit;
})();
