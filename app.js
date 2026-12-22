{
/* Game Store frontend. Views by hash: #home, #search, #upload, #library, #game-<id>.
 * Server mode (served by server.js): uploads go to the server and every player sees them.
 * Demo mode (static hosting / preview): uploads stay in this browser (IndexedDB). */
const CATS = [['Action', '#e8432e'], ['Adventure', '#1f9d6b'], ['Arcade', '#2f5bea'], ['Board', '#8d5a2b'], ['Card', '#0b7a4b'], ['Casual', '#f08a24'],
  ['Fighting', '#c92a2a'], ['Puzzle', '#8a4fd8'], ['Racing', '#d6336c'], ['Simulation', '#1971c2'], ['Sports', '#0e8fb0'], ['Strategy', '#5b6072']];
const CAT_COLOR = Object.fromEntries(CATS);
const view = document.getElementById('view');
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^(https:\/\/|\/(?!\/)|games\/|blob:|data:image\/)/.test(String(u || '')) ? String(u) : '';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
const fmtDate = s => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '' };
const fmtSize = n => n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const fmtNum = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n);
const I = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0 5-5m-5 5-5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  img: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="2" fill="currentColor"/><path d="m4 18 5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  droid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10h12v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM6 9a6 6 0 0 1 12 0zM8 4l1.4 2M16 4l-1.4 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="7.3" r=".9" fill="currentColor"/><circle cx="14" cy="7.3" r=".9" fill="currentColor"/></svg>',
  globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};

const blankDraft = () => ({ title: '', developer: '', category: 'Arcade', tagline: '', description: '', tags: '', version: '1.0', url: '', orientation: 'portrait' });
const blankFiles = () => ({ icon: null, shots: [], game: null, apk: null, banner: null, poster: null });
const S = { mode: 'local', cfg: {}, cat: 'All', q: '', uploads: [], draft: blankDraft(), files: blankFiles(), busy: false, keys: {} };
try { S.keys = JSON.parse(localStorage.getItem('gs-keys') || '{}') } catch (e) {}

/* ---------- demo-mode storage (IndexedDB) ---------- */
const DB = {
  db: null,
  async open() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('game-store', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('games', { keyPath: 'id' });
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
    } catch (e) { this.db = null }
  },
  tx(mode, fn) {
    if (!this.db) return Promise.resolve(null);
    return new Promise((res, rej) => {
      const t = this.db.transaction('games', mode), r = fn(t.objectStore('games'));
      t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
    });
  },
  all() { return this.tx('readonly', s => s.getAll()).then(r => r || []).catch(() => []) },
  put(g) { return this.tx('readwrite', s => s.put(g)) },
  del(id) { return this.tx('readwrite', s => s.delete(id)) }
};

const allGames = () => [...window.CATALOG, ...S.uploads];
const find = id => allGames().find(g => g.id === id);
const isWeb = g => !!(g.play || g.html);
const hasApk = g => !!(g.apk || g.apkBlob);

/* ---------- pieces ---------- */
const initials = t => esc((t || '?').trim().slice(0, 1).toUpperCase());
const icon = (g, cls = 'ic') => safeUrl(g.icon) ? `<img class="${cls}" src="${esc(safeUrl(g.icon))}" alt="">`
  : `<div class="${cls}" style="background:${esc(CAT_COLOR[g.category] || '#2f5bea')}">${initials(g.title)}</div>`;
const badges = g => `<div class="badges">${isWeb(g) ? `<span class="bdg web">Play online</span>` : ''}${hasApk(g) ? `<span class="bdg apk">APK</span>` : ''}${!isWeb(g) && !hasApk(g) && g.url ? '<span class="bdg">Web link</span>' : ''}</div>`;
const tile = g => `<a class="tile" href="#game-${esc(g.id)}">${icon(g)}<b>${esc(g.title || 'Untitled game')}</b><small>${esc(g.category)}</small>${badges(g)}</a>`;
const cover = g => safeUrl(g.banner) || safeUrl((g.shots || [])[0]);
const card = g => `<a class="card" href="#game-${esc(g.id)}"><div class="cov">${cover(g) ? `<img src="${esc(cover(g))}" alt="" loading="lazy">` : `<div style="height:100%;background:${esc(CAT_COLOR[g.category] || '#2f5bea')}"></div>`}${badges(g)}</div>
  <div class="meta">${icon(g)}<div><b>${esc(g.title)}</b><small>${esc(g.developer)} · ${esc(g.category)}</small></div></div></a>`;
const rankScore = g => (g.plays || 0) + (g.downloads || 0) * 2;


/* ---------- views ---------- */
function home(focusSearch) {
  const q = S.q.trim().toLowerCase();
  const filtered = allGames().filter(g => (S.cat === 'All' || g.category === S.cat) &&
    (!q || [g.title, g.developer, g.category, g.tagline, ...(g.tags || [])].join(' ').toLowerCase().includes(q)));
  const feats = allGames().filter(g => safeUrl(g.banner) && (g.featured || g.uploaded)).sort((a, b) => (a.featured || 99) - (b.featured || 99)).slice(0, 8);
  const posters = allGames().filter(g => safeUrl(g.poster)).sort((a, b) => (a.featured || 99) - (b.featured || 99));
  const top = [...allGames()].sort((a, b) => rankScore(b) - rankScore(a) || (b.created || 0) - (a.created || 0)).slice(0, 6);
  const fresh = [...allGames()].sort((a, b) => (b.created || 0) - (a.created || 0) || String(b.updated).localeCompare(String(a.updated))).slice(0, 10);
  const web = allGames().filter(isWeb), apk = allGames().filter(hasApk), own = allGames().filter(g => g.own);
  const pills = `<div class="pills" role="group" aria-label="Categories">
    <button class="pill" data-cat="All" aria-pressed="${S.cat === 'All'}"><i style="background:var(--ink);color:var(--bg)">★</i>All</button>
    ${CATS.map(([c, col]) => `<button class="pill" data-cat="${c}" aria-pressed="${S.cat === c}"><i style="background:${col}">${c[0]}</i>${c}</button>`).join('')}</div>`;
  const filtering = q || S.cat !== 'All' || focusSearch;
  view.innerHTML = `<div class="fade">
  ${filtering ? '' : `<section class="hero">
    <div class="feat" aria-roledescription="carousel" aria-label="Featured games"><div class="slides" id="slides">${feats.map((f, i) => `<div class="slide" aria-label="${i + 1} of ${feats.length}">
      <img src="${esc(safeUrl(f.banner))}" alt="" ${i ? 'loading="lazy"' : ''}>
      <div class="in"><div><span class="kick">${I.play.replace('<svg', '<svg width="14" height="14"')} Featured · ${esc(f.category)}</span>
        <h1>${esc(f.title)}</h1><p>${esc(f.tagline)}</p></div>
        <div class="row">${isWeb(f) ? `<button class="btn" data-play="${esc(f.id)}">${I.play}Play now</button>` : ''}<a class="btn alt" href="#game-${esc(f.id)}">Details</a></div></div></div>`).join('')}</div>
      ${feats.length > 1 ? `<div class="cnav"><button class="ib" data-car="-1" aria-label="Previous featured game">‹</button><div class="dots">${feats.map((f, i) => `<button data-dot="${i}" aria-label="Show ${esc(f.title)}"${i ? '' : ' aria-current="true"'}></button>`).join('')}</div><button class="ib" data-car="1" aria-label="Next featured game">›</button></div>` : ''}</div>
  </section>
  ${pills}
    <div class="charts"><h2>Top games <span>by plays and installs</span></h2><div class="ranks">
      ${top.map((g, i) => `<a class="rank" href="#game-${esc(g.id)}"><span class="n">${i + 1}</span>${icon(g)}<div><b>${esc(g.title)}</b><small>${esc(g.category)}${g.plays ? ' · ' + fmtNum(g.plays) + ' plays' : ''}${g.downloads ? ' · ' + fmtNum(g.downloads) + ' installs' : ''}</small>${badges(g)}</div></a>`).join('')}
      ${top.length < 6 ? `<a class="rank add" href="#upload"><span class="n">${top.length + 1}</span><div class="ic">+</div><div><b>Your game here</b><small>Upload a web game or APK</small></div></a>` : ''}
    </div></div>`}
  ${filtering ? pills : ''}
  ${filtering ? `<div class="sec"><div><h2>${q ? `Results for “${esc(S.q)}”` : S.cat === 'All' ? 'All games' : esc(S.cat)}</h2><p>${filtered.length} game${filtered.length === 1 ? '' : 's'}</p></div></div>
    ${filtered.length ? `<div class="grid">${filtered.map(tile).join('')}</div>` : `<div class="empty"><h3>Nothing found</h3>Try another word or category.</div>`}`
  : `${own.length ? `<div class="sec"><div><h2>My studio</h2><p>Games we built and shipped ourselves</p></div></div>
    <div class="shelf">${own.map(card).join('')}</div>` : ''}
    ${posters.length ? `<div class="sec"><div><h2>Editors’ picks</h2><p>Hand-picked games to play today</p></div></div>
    <div class="shelf posters">${posters.map(g => `<a class="pcard" href="#game-${esc(g.id)}"><img src="${esc(safeUrl(g.poster))}" alt="${esc(g.title)} poster" loading="lazy"><span>${badges(g)}</span></a>`).join('')}</div>` : ''}
    <div class="sec"><div><h2>Fresh uploads</h2><p>The newest games on the store</p></div></div>
    <div class="shelf">${fresh.map(card).join('')}</div>
    ${CATS.map(([c]) => { const L = web.filter(g => g.category === c); return L.length ? `<div class="sec"><div><h2>${c} games</h2><p>${L.length} to play in your browser</p></div><button class="btn sm line" data-cat="${c}">See all</button></div>
    <div class="row">${L.map(tile).join('')}</div>` : '' }).join('')}
    <div class="sec"><div><h2>Android games</h2><p>Download the APK and install on your phone</p></div></div>
    ${apk.length ? `<div class="grid">${apk.map(tile).join('')}</div>` : `<div class="empty"><h3>No Android games yet</h3>Upload an APK and it shows up here.<br><a class="btn" href="#upload">${I.droid}Upload an APK</a></div>`}`}
  <section class="cta"><div><h2>Made a game? Put it on the store.</h2><p>Upload an HTML or ZIP web build so players can play instantly, an APK so they can install it on Android, or both.</p></div><a class="btn" href="#upload">Upload your game</a></section>
  </div>`;
  carousel();
}
/* Featured carousel: native scroll-snap, dots, arrows, gentle autoplay. */
let carTimer = 0;
function carousel() {
  clearInterval(carTimer);
  const box = $('#slides'); if (!box) return;
  const n = box.children.length, idx = () => Math.round(box.scrollLeft / box.clientWidth);
  const go = i => box.scrollTo({ left: ((i + n) % n) * box.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  box.onscroll = () => document.querySelectorAll('[data-dot]').forEach((d, i) => d.toggleAttribute('aria-current', i === idx()));
  box.goTo = d => go(idx() + d); box.goIdx = go;
  let paused = false;
  const feat = box.parentElement;
  feat.onpointerenter = () => paused = true; feat.onpointerleave = () => paused = false; feat.onfocusin = () => paused = true;
  if (n > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) carTimer = setInterval(() => { if (!paused && document.contains(box) && $('#player').hidden) go(idx() + 1) }, 6000);
}

function statsFor(g) {
  const s = [];
  if (g.plays != null && isWeb(g) && g.uploaded) s.push([fmtNum(g.plays), 'Plays']);
  if (hasApk(g) && g.downloads != null) s.push([fmtNum(g.downloads), 'Installs']);
  s.push([g.size || '—', 'Size'], [g.version || '1.0', 'Version'], [g.age || 'Everyone', 'Rated'], [fmtDate(g.updated) || '—', 'Updated']);
  return s;
}
function actions(g, preview) {
  const a = [];
  if (isWeb(g)) a.push(`<button class="btn" type="button" ${preview ? 'data-prevplay' : `data-play="${esc(g.id)}"`}>${I.play}Play now</button>`);
  if (hasApk(g)) a.push(`<button class="btn coral" type="button" ${preview ? 'disabled' : `data-apk="${esc(g.id)}"`}>${I.down}Download APK${g.apk?.size && !preview ? ' · ' + esc(g.apk.size) : ''}</button>`);
  if (g.url && safeUrl(g.url).startsWith('https://')) a.push(`<a class="btn ${a.length ? 'line' : ''}" href="${esc(g.url)}" target="_blank" rel="noopener">${I.ext}Open game site</a>`);
  if (!a.length) a.push(g.own ? `<button class="btn" disabled>Plays in the full Game Store</button>` : `<button class="btn" disabled>Add a game file to play</button>`);
  return a.join('');
}
function gameBody(g, preview) {
  const shots = (g.shots || []).map(safeUrl).filter(Boolean);
  return `
    ${shots.length ? `<div class="shots" id="${preview ? 'pshots' : 'shots'}">${shots.map((s, i) => `<img src="${esc(s)}" alt="Screenshot ${i + 1} of ${esc(g.title)}" loading="lazy">`).join('')}</div>
      ${!preview && shots.length > 1 ? `<div class="shotnav"><button class="ib" data-shot="-1" aria-label="Previous screenshot">‹</button><button class="ib" data-shot="1" aria-label="Next screenshot">›</button></div>` : ''}` : ''}
    <h2 class="h2">About this game</h2><p class="about">${esc(g.description || 'No description yet.')}</p>
    ${(g.tags || []).length ? `<div class="tags">${g.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    ${hasApk(g) && !preview ? `<details class="how"><summary>How to install the APK on Android</summary><ol>
      <li>Tap <b>Download APK</b> and open the file when it finishes.</li>
      <li>If Android asks, allow your browser to <b>install unknown apps</b> (Settings → Apps → your browser).</li>
      <li>Tap <b>Install</b>, then open the game from your home screen.</li>
      <li>Only install APKs from developers you trust.</li></ol></details>` : ''}`;
}
function detail(id) {
  const g = find(id);
  if (!g) { view.innerHTML = `<div class="empty"><h3>That game isn’t here</h3>It may have been removed${S.mode === 'local' ? ', or uploaded in another browser' : ''}.<br><a class="btn" href="#home">Back to games</a></div>`; return }
  document.title = g.title + ' · Game Store';
  const shot0 = safeUrl((g.shots || [])[0]);
  view.innerHTML = `<div class="fade">
  <section class="dhead${safeUrl(g.banner) ? ' hasban' : ''}">${safeUrl(g.banner) ? `<img class="dban" src="${esc(safeUrl(g.banner))}" alt="">` : ''}<div class="glow" style="background:radial-gradient(circle at 20% 30%,${esc(CAT_COLOR[g.category] || '#2f5bea')},transparent 60%)"></div>
    <div class="dtop">${icon(g)}<div class="t"><h1>${esc(g.title)}</h1><div class="dev">${esc(g.developer)}</div><div class="tg">${esc(g.tagline || '')}</div>${badges(g)}</div></div>
    <div class="acts">${actions(g, false)}${g.uploaded && (S.keys[g.id] || S.mode === 'local') ? `<a class="btn line" href="#library">Manage</a>` : ''}</div>
    <div class="stats">${statsFor(g).map(([v, l]) => `<div><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>
  </section>
  <div class="dbody"><div>${gameBody(g, false)}</div>
    ${isWeb(g) ? `<aside class="side"><h3>Try it right here</h3>
      <div class="frame" id="inline"><button class="start" data-inline="${esc(g.id)}">${shot0 ? `<img src="${esc(shot0)}" alt="">` : ''}<span>${I.play.replace('<svg', '<svg width="18" height="18"')}Tap to play</span></button></div>
      <p class="note">Runs in the page. Use Play now for full screen.</p></aside>` : ''}
  </div></div>`;
}

function drop(id, label, hint, accept, multiple, file, iconSvg) {
  const has = multiple ? file.length : file;
  const thumb = !multiple && file && file.url ? `<img src="${esc(file.url)}" alt="">` : iconSvg;
  const name = multiple ? (file.length ? `${file.length} screenshot${file.length > 1 ? 's' : ''} added` : label) : file ? file.name : label;
  const sub = multiple ? (file.length ? 'Drop or choose again to replace' : hint) : file ? fmtSize(file.size) : hint;
  return `<label class="drop" data-drop="${id}"><input id="${id}" type="file" accept="${accept}" ${multiple ? 'multiple' : ''}>
    <span class="di">${thumb}</span><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>
    ${has ? `<button type="button" class="ib x" data-clear="${id}" aria-label="Remove">✕</button>` : ''}</label>`;
}
function upload() {
  const d = S.draft, f = S.files, local = S.mode === 'local';
  view.innerHTML = `<div class="up fade">
    <div>
      <h1>Upload your game</h1>
      <p class="lead">Add a web game players can play instantly, an Android APK they can install, or both. The phone on the right shows your store page as you go.</p>
      ${local ? `<p class="msg">Demo mode: this copy of the store has no server, so uploads stay in this browser and ZIP builds can’t be unpacked. Run the store with its server to share uploads with every player.</p>` : ''}
      <form id="uf" novalidate>
        <section class="box"><h2><i>1</i>Game details</h2>
          <div class="f"><label for="u-title">Game name</label><input id="u-title" type="text" maxlength="40" value="${esc(d.title)}" placeholder="Dino Racer"></div>
          <div class="two">
            <div class="f"><label for="u-dev">Developer</label><input id="u-dev" type="text" maxlength="40" value="${esc(d.developer)}" placeholder="Your studio"></div>
            <div class="f"><label for="u-cat">Category</label><select id="u-cat">${CATS.map(([c]) => `<option${c === d.category ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
          </div>
          <div class="f"><label for="u-tag">Tagline</label><input id="u-tag" type="text" maxlength="80" value="${esc(d.tagline)}" placeholder="One line that sells the game"></div>
          <div class="f"><label for="u-desc">Description</label><textarea id="u-desc" maxlength="4000" placeholder="What is the game, how do you play, what are the controls?">${esc(d.description)}</textarea></div>
          <div class="two">
            <div class="f"><label for="u-tags">Tags</label><input id="u-tags" type="text" value="${esc(d.tags)}" placeholder="Endless, Offline"><small>Separate with commas</small></div>
            <div class="f"><label for="u-ver">Version</label><input id="u-ver" type="text" maxlength="12" value="${esc(d.version)}"></div>
          </div>
        </section>
        <section class="box"><h2><i>2</i>Game files</h2>
          <div class="f"><span>Web game · play in browser</span>
            ${drop('u-game', local ? 'Choose an HTML file' : 'Choose an HTML or ZIP file', local ? 'One self-contained .html file' : '.html file, or a .zip of your web build with index.html', local ? '.html,.htm,text/html' : '.html,.htm,.zip,text/html,application/zip', false, f.game, I.globe)}</div>
          <div class="f"><span>Screen orientation</span>
            <div class="seg"><label><input type="radio" name="orient" value="portrait" ${d.orientation === 'portrait' ? 'checked' : ''}>Portrait</label><label><input type="radio" name="orient" value="landscape" ${d.orientation === 'landscape' ? 'checked' : ''}>Landscape</label></div></div>
          <div class="f"><span>Android app · download</span>
            ${drop('u-apk', 'Choose an APK file', 'Your signed release .apk', '.apk,application/vnd.android.package-archive', false, f.apk, I.droid)}</div>
          <div class="f"><label for="u-url">Or link to where it’s hosted <small>(optional)</small></label><input id="u-url" type="url" value="${esc(d.url)}" placeholder="https://you.itch.io/your-game"></div>
        </section>
        <section class="box"><h2><i>3</i>Store art</h2>
          ${drop('u-icon', 'Choose an icon', 'Square PNG or JPG, 512×512 is best', 'image/png,image/jpeg,image/webp,image/gif', false, f.icon, I.img)}
          ${drop('u-shots', 'Add screenshots', 'Up to 8 images, PNG or JPG', 'image/png,image/jpeg,image/webp,image/gif', true, f.shots, I.img)}
          ${drop('u-banner', 'Add a banner', 'Wide 2:1 image, 1600×800 is best (shown on the home page)', 'image/png,image/jpeg,image/webp', false, f.banner, I.img)}
          ${drop('u-poster', 'Add a poster', 'Tall 2:3 image, 800×1200 is best', 'image/png,image/jpeg,image/webp', false, f.poster, I.img)}
        </section>
        ${S.cfg.uploadKeyRequired ? `<div class="f"><label for="u-key">Upload key</label><input id="u-key" type="password" autocomplete="off"><small>Ask the store owner for the key.</small></div>` : ''}
        <div id="umsg" aria-live="polite"></div>
        <div class="acts" style="margin:0"><button class="btn" type="submit" ${S.busy ? 'disabled' : ''}>${I.down.replace('M12 4v11m0 0 5-5m-5 5-5-5', 'M12 16V4m0 0-5 5m5-5 5 5')}Publish to store</button><button class="btn line" type="button" id="u-reset">Start over</button></div>
      </form>
    </div>
    <div class="prev"><div class="lbl">Live preview</div><div class="mock"><div class="scr" id="pv"></div></div>
      <div class="grid-prev" id="pvt"></div></div>
  </div>`;
  preview();
}

function draftGame() {
  const d = S.draft, f = S.files;
  const bytes = (f.game?.size || 0) + (f.apk?.size || 0);
  return {
    id: 'preview', title: d.title || 'Untitled game', developer: d.developer || 'Your studio', category: d.category,
    tagline: d.tagline, description: d.description, version: d.version || '1.0', updated: today(), age: 'Everyone',
    tags: d.tags.split(',').map(t => t.trim()).filter(Boolean), orientation: d.orientation,
    icon: f.icon?.url || '', shots: f.shots.map(s => s.url), banner: f.banner?.url || '', poster: f.poster?.url || '',
    size: bytes ? fmtSize(bytes) : d.url ? 'Online' : '—',
    html: f.game ? 'pending' : '', apk: f.apk ? { size: fmtSize(f.apk.size) } : null, url: d.url.trim()
  };
}
function preview() {
  const el = $('#pv'); if (!el) return;
  const g = draftGame();
  el.innerHTML = `<div class="in"><div class="dtop">${icon(g)}<div class="t"><h1>${esc(g.title)}</h1><div class="dev">${esc(g.developer)}</div></div></div>
    <p class="tg" style="color:var(--mute);margin-top:10px;font-size:14px">${esc(g.tagline)}</p>
    <div class="acts">${actions(g, true)}</div>
    <div class="stats">${statsFor(g).slice(0, 3).map(([v, l]) => `<div><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>
    ${gameBody(g, true)}</div>`;
  $('#pvt').innerHTML = `${tile(g).replace(/href="[^"]*"/, 'tabindex="-1" aria-hidden="true"')}<span>How it looks in the games grid</span>`;
}

function library() {
  const mine = S.mode === 'server' ? S.uploads.filter(g => S.keys[g.id]) : S.uploads;
  view.innerHTML = `<div class="fade"><div class="sec"><div><h2>My uploads</h2><p>${S.mode === 'server' ? 'Games you published from this browser' : 'Games saved in this browser'}</p></div><a class="btn sm" href="#upload">Upload a game</a></div>
  ${mine.length ? `<div class="list">${mine.map(g => `<div class="item">${icon(g)}
     <div class="grow"><b>${esc(g.title)}</b><small>${esc(g.category)} · v${esc(g.version)} · ${esc(fmtDate(g.updated))} · ${esc(g.size)}${g.plays ? ' · ' + fmtNum(g.plays) + ' plays' : ''}${g.downloads ? ' · ' + fmtNum(g.downloads) + ' installs' : ''}</small>${badges(g)}</div>
     <div class="row"><a class="btn sm" href="#game-${esc(g.id)}">Open</a><button class="btn sm line" data-del="${esc(g.id)}">Delete</button></div></div>`).join('')}</div>`
    : `<div class="empty"><h3>No uploads yet</h3>Games you publish show up here so you can manage them.<br><a class="btn" href="#upload">Upload your first game</a></div>`}</div>`;
}

/* ---------- player ---------- */
const SANDBOX = 'allow-scripts allow-pointer-lock allow-forms allow-modals allow-orientation-lock';
function frameFor(g, f) {
  f.removeAttribute('src'); f.removeAttribute('srcdoc');
  if (g.uploaded || g.html) f.setAttribute('sandbox', SANDBOX); else f.removeAttribute('sandbox'); // store games are trusted; uploads stay sandboxed
  if (g.html && g.html !== 'pending') f.srcdoc = g.html; else if (g.play) f.src = g.play;
}
function countPlay(g) { if (S.mode === 'server' && g.uploaded) fetch(`/api/games/${encodeURIComponent(g.id)}/play`, { method: 'POST' }).catch(() => {}) }
function openPlayer(g) {
  if (!g) return;
  $('#pt').textContent = g.title || 'Game';
  $('#pbox').classList.toggle('land', g.orientation === 'landscape');
  frameFor(g, $('#pf'));
  $('#player').hidden = false; document.body.style.overflow = 'hidden'; $('#pclose').focus();
  countPlay(g);
}
function closePlayer() {
  $('#player').hidden = true; document.body.style.overflow = '';
  $('#pf').removeAttribute('src'); $('#pf').removeAttribute('srcdoc');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

/* ---------- APK download ---------- */
async function downloadApk(g) {
  if (g.apk?.url && !g.uploaded && S.mode !== 'server' && window.claude?.use) {
    try { const dl = await window.claude.use('downloads'); if (dl) { const blob = await (await fetch(g.apk.url)).blob(); await dl.save({ filename: g.apk.name || g.id + '.apk', data: blob }); return } } catch (e) { return toast('The download was cancelled') }
  }
  if (g.apk?.url && (S.mode === 'server' || !g.uploaded)) {
    const a = document.createElement('a'); a.href = g.apk.url; a.download = g.apk.name || g.id + '.apk'; document.body.append(a); a.click(); a.remove();
    g.downloads = (g.downloads || 0) + 1; return;
  }
  if (!g.apkBlob) return toast('This APK isn’t available here');
  const name = g.apkName || g.id + '.apk';
  try {
    const dl = window.claude?.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename: name, data: g.apkBlob }); return }
  } catch (e) { return toast('The download was cancelled') }
  const a = document.createElement('a'); a.href = URL.createObjectURL(g.apkBlob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/* ---------- files ---------- */
const readURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f) });
const readText = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f) });
async function shrink(file, max) {
  const img = new Image(); img.src = URL.createObjectURL(file); await img.decode();
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
  return c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.86);
}
const withUrl = f => Object.assign(f, { url: URL.createObjectURL(f) });
function setFiles(id, list) {
  const f = S.files, one = list[0];
  if (id === 'u-icon' && one) f.icon = withUrl(one);
  if (id === 'u-banner' && one) f.banner = withUrl(one);
  if (id === 'u-poster' && one) f.poster = withUrl(one);
  if (id === 'u-shots' && list.length) f.shots = [...list].slice(0, 8).map(withUrl);
  if (id === 'u-game' && one) {
    if (!/\.(html?|zip)$/i.test(one.name)) return msg('The web game must be an .html or .zip file.', true);
    if (S.mode === 'local' && /\.zip$/i.test(one.name)) return msg('ZIP builds need the store server. In demo mode, choose a single .html file.', true);
    f.game = one;
  }
  if (id === 'u-apk' && one) { if (!/\.apk$/i.test(one.name)) return msg('That isn’t an .apk file.', true); f.apk = one }
  msg(''); rerenderUpload();
}
function rerenderUpload() { const y = scrollY; upload(); scrollTo(0, y) }
function msg(text, err) { const m = $('#umsg'); if (m) m.innerHTML = text ? `<div class="msg${err ? ' err' : ''}">${esc(text)}</div>` : '' }
function toast(t) { document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600) }

/* ---------- publish ---------- */
async function publish() {
  const d = S.draft, f = S.files;
  if (!d.title.trim()) return msg('Give your game a name.', true);
  if (!f.game && !f.apk && !d.url.trim()) return msg('Add a web game, an APK, or a link to your game.', true);
  if (d.url.trim() && !/^https:\/\//i.test(d.url.trim())) return msg('The link should start with https://', true);
  S.busy = true; $('#uf button[type=submit]').disabled = true;
  try {
    const rec = S.mode === 'server' ? await publishServer() : await publishLocal();
    S.uploads.push(rec);
    S.draft = blankDraft(); S.files = blankFiles(); saveDraft();
    toast('Published ' + rec.title); location.hash = 'game-' + rec.id;
  } catch (e) { msg(e.message || 'The upload failed. Try again.', true) }
  finally { S.busy = false; const b = $('#uf button[type=submit]'); if (b) b.disabled = false }
}
function publishServer() {
  const d = S.draft, f = S.files, fd = new FormData();
  for (const k of ['title', 'developer', 'category', 'tagline', 'description', 'tags', 'version', 'url', 'orientation']) fd.append(k, d[k]);
  if ($('#u-key')) fd.append('uploadKey', $('#u-key').value);
  if (f.icon) fd.append('icon', f.icon);
  if (f.banner) fd.append('banner', f.banner);
  if (f.poster) fd.append('poster', f.poster);
  f.shots.forEach(s => fd.append('shots', s));
  if (f.game) fd.append('game', f.game);
  if (f.apk) fd.append('apk', f.apk);
  $('#umsg').innerHTML = `<div class="msg">Uploading… <span id="pct">0%</span><div class="prog" style="margin-top:8px"><i id="bar"></i></div></div>`;
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/games');
    x.upload.onprogress = e => { if (e.lengthComputable) { const p = Math.round(e.loaded / e.total * 100); $('#bar').style.width = p + '%'; $('#pct').textContent = p === 100 ? 'processing…' : p + '%' } };
    x.onload = () => {
      let body = {}; try { body = JSON.parse(x.responseText) } catch (e) {}
      if (x.status === 201) { S.keys[body.game.id] = body.manageKey; try { localStorage.setItem('gs-keys', JSON.stringify(S.keys)) } catch (e) {} res(body.game) }
      else rej(new Error(body.error || 'The upload failed. Try again.'));
    };
    x.onerror = () => rej(new Error('Could not reach the server. Check your connection.'));
    x.send(fd);
  });
}
async function publishLocal() {
  const d = S.draft, f = S.files, g = draftGame();
  const base = g.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';
  let id = base, n = 2; while (find(id)) id = base + '-' + n++;
  const rec = { ...g, id, uploaded: true, created: Date.now(), plays: 0, downloads: 0,
    icon: f.icon ? await shrink(f.icon, 512) : '', banner: f.banner ? await shrink(f.banner, 1600) : '', poster: f.poster ? await shrink(f.poster, 1200) : '', shots: await Promise.all(f.shots.map(s => shrink(s, 1280))),
    html: f.game ? await readText(f.game) : '', apk: null,
    apkBlob: f.apk ? new Blob([f.apk], { type: 'application/vnd.android.package-archive' }) : null, apkName: f.apk?.name || '' };
  if (rec.apkBlob) rec.apk = { size: fmtSize(f.apk.size) };
  try { await DB.put(rec) } catch (e) { toast('Saved for this visit only') }
  return rec;
}
async function remove(g) {
  if (S.mode === 'server') {
    const r = await fetch('/api/games/' + encodeURIComponent(g.id), { method: 'DELETE', headers: { 'X-Manage-Key': S.keys[g.id] || '' } });
    if (!r.ok) { const b = await r.json().catch(() => ({})); return toast(b.error || 'Could not delete') }
    delete S.keys[g.id]; try { localStorage.setItem('gs-keys', JSON.stringify(S.keys)) } catch (e) {}
  } else await DB.del(g.id).catch(() => {});
  S.uploads = S.uploads.filter(x => x.id !== g.id); toast('Deleted ' + g.title); library();
}

/* ---------- draft keeping ---------- */
function saveDraft() { try { localStorage.setItem('gs-draft', JSON.stringify(S.draft)) } catch (e) {} }
function loadDraft(x) { try { x = x || JSON.parse(localStorage.getItem('gs-draft') || 'null'); if (x) S.draft = { ...blankDraft(), ...x } } catch (e) {} }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.play) openPlayer(find(t.dataset.play));
  else if (t.hasAttribute('data-prevplay')) {
    if (S.files.game && /\.html?$/i.test(S.files.game.name)) readText(S.files.game).then(html => openPlayer({ ...draftGame(), html, id: 'preview' }));
    else toast('ZIP games can be played once they’re published');
  }
  else if (t.dataset.apk) downloadApk(find(t.dataset.apk));
  else if (t.dataset.inline) {
    const g = find(t.dataset.inline), f = document.createElement('iframe');
    f.title = g.title; f.allow = 'fullscreen; autoplay; gamepad'; frameFor(g, f);
    $('#inline').replaceChildren(f); f.focus(); countPlay(g);
  }
  else if (t.dataset.car) $('#slides')?.goTo(+t.dataset.car);
  else if (t.dataset.dot) $('#slides')?.goIdx(+t.dataset.dot);
  else if (t.dataset.cat) { S.cat = t.dataset.cat; home(location.hash === '#search') }
  else if (t.dataset.shot) { const b = $('#shots'); b && b.scrollBy({ left: +t.dataset.shot * b.clientWidth * .8, behavior: 'smooth' }) }
  else if (t.dataset.clear) {
    e.preventDefault();
    const k = { 'u-icon': 'icon', 'u-game': 'game', 'u-apk': 'apk', 'u-shots': 'shots', 'u-banner': 'banner', 'u-poster': 'poster' }[t.dataset.clear];
    S.files[k] = k === 'shots' ? [] : null; rerenderUpload();
  }
  else if (t.dataset.del) {
    if (t.dataset.sure) remove(find(t.dataset.del));
    else { t.dataset.sure = 1; t.textContent = 'Tap again to delete' }
  }
  else if (t.id === 'pclose') closePlayer();
  else if (t.id === 'prot') $('#pbox').classList.toggle('land');
  else if (t.id === 'pfull') { const b = $('#pbox'); (b.requestFullscreen ? b.requestFullscreen() : Promise.reject()).catch(() => toast('Full screen isn’t available here')) }
  else if (t.id === 'u-reset') { S.draft = blankDraft(); S.files = blankFiles(); saveDraft(); rerenderUpload() }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#player').hidden) closePlayer();
  const b = $('#shots');
  if (b && /Arrow(Left|Right)/.test(e.key) && (b.contains(document.activeElement) || document.activeElement === document.body) && $('#player').hidden)
    b.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * b.clientWidth * .8, behavior: 'smooth' });
});
document.addEventListener('input', e => {
  const t = e.target, d = S.draft;
  if (t.id === 'q') { S.q = t.value; if (!/^#(home|search)?$/.test(location.hash)) location.hash = 'search'; else home(location.hash === '#search'); return }
  const map = { 'u-title': 'title', 'u-dev': 'developer', 'u-cat': 'category', 'u-tag': 'tagline', 'u-desc': 'description', 'u-tags': 'tags', 'u-ver': 'version', 'u-url': 'url' };
  if (map[t.id]) { d[map[t.id]] = t.value; saveDraft(); preview() }
  if (t.name === 'orient') { d.orientation = t.value; saveDraft() }
});
document.addEventListener('change', e => { const t = e.target; if (t.type === 'file' && t.files.length) setFiles(t.id, t.files) });
for (const ev of ['dragover', 'dragleave', 'drop']) document.addEventListener(ev, e => {
  const z = e.target.closest?.('[data-drop]'); if (!z) return;
  e.preventDefault(); z.classList.toggle('over', ev === 'dragover');
  if (ev === 'drop' && e.dataTransfer.files.length) setFiles(z.dataset.drop, e.dataTransfer.files);
});
document.addEventListener('submit', e => { if (e.target.id === 'uf') { e.preventDefault(); if (!S.busy) publish() } });
document.addEventListener('fullscreenchange', () => {});

/* ---------- router ---------- */
function route() {
  const h = location.hash.slice(1) || 'home';
  document.title = 'Game Store';
  if (!$('#player').hidden) closePlayer();
  const key = h.startsWith('game-') ? 'home' : h;
  document.querySelectorAll('[data-nav]').forEach(a => a.toggleAttribute('aria-current', a.dataset.nav === key));
  if (h.startsWith('game-')) detail(h.slice(5));
  else if (h === 'upload') upload();
  else if (h === 'library') library();
  else if (h === 'search') { home(true); $('#q').focus() }
  else home(false);
  if (h !== 'home' && h !== 'search') scrollTo(0, 0);
}
addEventListener('hashchange', route);

async function start(saved) {
  loadDraft(saved && saved.draft);
  try {
    const r = await fetch('/api/config', { cache: 'no-store' });
    if (r.ok && (r.headers.get('content-type') || '').includes('json')) { S.cfg = await r.json(); S.mode = S.cfg.server ? 'server' : 'local' }
  } catch (e) {}
  if (S.mode === 'server') {
    try { S.uploads = (await (await fetch('/api/games', { cache: 'no-store' })).json()).sort((a, b) => a.created - b.created) } catch (e) { S.uploads = [] }
  } else { await DB.open(); S.uploads = (await DB.all()).sort((a, b) => a.created - b.created) }
  await Promise.all(window.CATALOG.filter(g => g.own).map(async g => {
    const ok = async u => { try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); return r.ok } catch (e) { return false } };
    if (g.play && !(await ok(g.play))) delete g.play;
    if (g.apk?.url && !(await ok(g.apk.url))) delete g.apk;
  }));
  $('#mode').textContent = S.mode === 'server' ? 'Uploads are shared with every player on this store.' : 'Demo mode: uploads are saved in this browser only.';
  route();
}
/* Installable app: the Install button shows when the browser offers it; the service worker caches the store for offline play. */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('#install').hidden = false });
addEventListener('appinstalled', () => { installEvt = null; $('#install').hidden = true; toast('Game Store installed — find it on your home screen') });
$('#install').addEventListener('click', async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; $('#install').hidden = true });
if ('serviceWorker' in navigator && !window.claude && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
window.claude?.hot?.snapshot?.(() => ({ draft: S.draft }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
