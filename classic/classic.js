// Classic mode: shows the site's own pages as files on a 1980s computer.
// The words and pictures are read from the normal pages (maths.html and so on)
// when it starts, so a change to those pages shows up here with no extra work.
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const body = document.body, desktop = $('#desktop'), layer = $('#windows'), boot = $('#boot'), crt = $('#crt');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 30) : ms));
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in props) k in e && k !== 'role' ? e[k] = props[k] : e.setAttribute(k, props[k]);
  e.append(...kids);
  return e;
};
const keep = {
  get(k) { try { return localStorage.getItem('classic-' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('classic-' + k, v); } catch { /* private browsing */ } },
};
const phone = () => layer.parentNode.clientWidth < 700;

/* ---------- The files. `kind` says how a page is shown. ---------- */
const FILES = [
  { id: 'about', name: 'About Ishan', dos: 'ABOUT.TXT', page: 'index.html', kind: 'doc', art: 'about', w: 520 },
  { id: 'writing', name: 'Writing', dos: 'WRITING.TXT', page: 'writing.html', kind: 'doc', art: 'writing' },
  { id: 'projects', name: 'Projects', dos: 'PROJECTS.TXT', page: 'projects.html', kind: 'doc', art: 'projects' },
  { id: 'maths', name: 'Maths', dos: 'MATHS', page: 'maths.html', kind: 'catalog', art: 'maths' },
  { id: 'physics', name: 'Physics', dos: 'PHYSICS', page: 'physics.html', kind: 'catalog', art: 'physics' },
  { id: 'cs', name: 'CS', dos: 'CS', page: 'computer-science.html', kind: 'catalog', art: 'cs' },
  { id: 'books', name: 'Books', dos: 'BOOKS', page: 'books.html', kind: 'books', art: 'books' },
  { id: 'coursework', name: 'Coursework', dos: 'COURSES.TXT', page: 'courses.html', kind: 'doc', art: 'coursework', w: 560 },
  { id: 'art', name: 'Art', dos: 'ART', page: 'art.html', kind: 'art', art: 'art', w: 320, h: 230 },
  { id: 'cv', name: 'CV', dos: 'CV.PDF', href: 'Ishan_Pakuwal_CV.pdf', art: 'cv' },
];
const byId = id => FILES.find(f => f.id === id);
const byPage = url => {
  const u = new URL(url, location.href);
  if (u.origin !== location.origin && u.hostname !== 'ishanpakuwal.com') return null;
  const last = decodeURIComponent(u.pathname.split('/').pop()) || 'index.html';
  if (last === 'rose.html') return () => openRose();
  if (last.endsWith('.txt')) return () => openText(last);
  const f = FILES.find(x => x.page === last);
  return f && (() => open(f.id));
};

const pages = {};
function load(f) {
  return pages[f.id] ||= fetch('./' + f.page).then(async r => {
    if (!r.ok) throw new Error(r.status);
    const text = await r.text();
    f.size = new Blob([text]).size;
    const main = new DOMParser().parseFromString(text, 'text/html').querySelector('main');
    $$('script, style', main).forEach(x => x.remove());
    $$('[style]', main).forEach(x => x.removeAttribute('style'));
    return main;
  }).catch(e => { delete pages[f.id]; throw e; });
}

/* ---------- Icons: small vector drawings, snapped to a 32 by 32 black and white grid ---------- */
const PAGE = [['b', 'M6 2H20L26 8V30H6Z'], ['s', 'M20 2V8H26']];
const LINES = [['s', 'M9 12H23M9 15H23M9 18H23M9 21H23M9 24H18']];
const FOLDER = [['b', 'M2 8V6H12L14 9H30V28H2Z'], ['s', 'M2 12H30']];
const ART = {
  about: [['b', 'M5 2H27V25H5Z'], ['b', 'M8 5H24V19H8Z'], ['f', 'M13 9h1.1v3h-1.1zM19 9h1.1v3h-1.1z'], ['s', 'M12 14L14 16H18L20 14M17 22H24'], ['b', 'M7 25H25V29H7Z']],
  writing: [...PAGE, ['s', 'M9 11H17M9 14H19M9 17H15M9 26H20'], ['b', 'M28 9L31 12L19 24L15 25L16 21Z'], ['s', 'M25 12L28 15']],
  projects: [['b', 'M3 3H26L29 6V29H3Z'], ['b', 'M9 3H22V12H9Z'], ['f', 'M17 5h3v5h-3z'], ['b', 'M7 17H25V29H7Z'], ['s', 'M10 20H22M10 23H22M10 26H18']],
  maths: [...FOLDER, ['s', 'M8 21H10L13 25L17 15H25M19 18L24 24M24 18L19 24']],
  physics: [...FOLDER, ['s', 'M7 20A9 3.6 0 1 0 25 20A9 3.6 0 1 0 7 20M16 13.5A3 6.5 0 1 0 16 26.5A3 6.5 0 1 0 16 13.5'], ['f', 'M15 19h3v3h-3z']],
  cs: [...FOLDER, ['s', 'M8 16L12 20L8 24M14 24H23']],
  books: [['b', 'M3 5H10V29H3Z'], ['b', 'M10 8H17V29H10Z'], ['b', 'M18 9L24 7L30 27L24 29Z'], ['s', 'M3 9H10M3 25H10M10 12H17M10 15H17M20 13L25 11M23 25L29 23'], ['f', 'M5 13h3v8h-3z']],
  coursework: [['b', 'M5 2H27V30H5Z'], ['f', 'M5 2h5v28h-5z'], ['b', 'M13 7H24V14H13Z'], ['s', 'M15 10H22M13 19H24M13 22H24M13 25H20']],
  art: [['b', 'M2 3H30V29H2Z'], ['b', 'M5 6H27V26H5Z'], ['s', 'M5 22L11 15L16 20L20 16L27 22'], ['f', 'M19 9h4v4h-4z']],
  cv: [...PAGE, ['f', 'M9 6h6v6h-6z'], ['s', 'M9 16H23M9 19H23M9 22H23M9 25H16']],
  rose: [['f', 'M7 10A9 8 0 1 1 25 10A9 8 0 1 1 7 10'], ['l', 'M9 9C10 15 21 16 22 9M12 7C12 12 19 12 19 7M15 5V8M7 12C11 18 20 18 24 12'], ['s', 'M16 18V31M16 27L22 22L24 25L18 28M16 25L10 20L8 23L14 27']],
  disk: [['b', 'M2 2H27L30 5V30H2Z'], ['b', 'M9 2H23V11H9Z'], ['f', 'M17 4h4v5h-4z'], ['b', 'M6 16H26V30H6Z'], ['s', 'M9 20H23M9 23H23M9 26H17']],
  term: [['b', 'M1 4H31V28H1Z'], ['f', 'M4 7h24v18h-24z'], ['w', 'M7 11h2v2h-2zM9 13h2v2h-2zM7 15h2v2h-2zM13 17h6v2h-6z']],
  modern: [['b', 'M3 16A13 13 0 1 1 29 16A13 13 0 1 1 3 16'], ['s', 'M3 16H29M16 3V29M16 3C6 10 6 22 16 29M16 3C26 10 26 22 16 29M5 10H27M5 22H27']],
  file: [['f', 'M4 0H22L28 6V32H4Z'], ['w', 'M6 2H20V8H26V30H6Z'], ['f', 'M10 12h12v2h-12zM10 18h12v2h-12zM10 24h8v2h-8z']],
  mini: [['f', 'M2 0H30V26H26V32H6V26H2Z'], ['w', 'M4 2H28V24H4ZM8 26H24V30H8Z'], ['f', 'M10 6h2v6h-2zM20 6h2v6h-2zM8 14h2v2h-2zM22 14h2v2h-2zM10 16h12v2h-12z']],
  bomb: [['f', 'M4 20A10 10 0 1 1 24 20A10 10 0 1 1 4 20M17 7h6v5h-6z'], ['s', 'M21 8C22 3 26 3 27 6M29 3L31 1M30 7H32M27 2V0'], ['w', 'M8 16h3v4h-3z']],
};
const icons = {};
function icon(name) {
  if (icons[name]) return icons[name];
  const c = el('canvas', { width: 32, height: 32 }), g = c.getContext('2d', { willReadFrequently: true });
  for (const [how, d] of ART[name]) {
    const p = new Path2D(d);
    if (how === 'f' || how === 'w') { g.fillStyle = how === 'f' ? '#000' : '#fff'; g.fill(p); continue; }
    g.save(); g.translate(.5, .5);
    if (how === 'b') { g.fillStyle = '#fff'; g.fill(p); }
    g.strokeStyle = how === 'l' ? '#fff' : '#000'; g.stroke(p); g.restore();
  }
  const im = g.getImageData(0, 0, 32, 32), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const on = d[i + 3] > 105, v = d[i] > 140 ? [241, 244, 238] : [21, 23, 26];
    [d[i], d[i + 1], d[i + 2]] = v; d[i + 3] = on ? 255 : 0;
  }
  g.putImageData(im, 0, 0);
  return icons[name] = c.toDataURL();
}
function iconButton(name, label, act) {
  const b = el('button', { type: 'button', className: 'icon' }, el('img', { src: icon(name), alt: '' }), el('span', {}, label));
  b.onclick = async () => { b.classList.add('hit'); click(); await wait(110); b.classList.remove('hit'); act(b); };
  return b;
}

/* ---------- Sound: made in the browser, no files ---------- */
let audio, noise, muted = keep.get('sound') === 'off';
function sound() {
  if (muted) return null;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { return null; }
  return audio;
}
function tone(freq, at = 0, len = .1, vol = .05, type = 'square') {
  const a = sound(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + len);
}
function hiss(at, len, freq, vol) {
  const a = sound(); if (!a) return;
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + at;
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random() * .5, len);
}
const click = () => hiss(0, .025, 2600, .12);
const clunk = () => { hiss(0, .09, 380, .7); tone(70, .01, .12, .2, 'triangle'); };
function seek(n = 6) {
  for (let i = 0; i < n; i++) { const t = i * .085 + (i % 4 > 2 ? .05 : 0); hiss(t, .045, 620 + (i * 173) % 400, .3); tone(95 + (i % 3) * 14, t, .035, .05); }
  body.classList.add('busy');
  clearTimeout(seek.t); seek.t = setTimeout(() => body.classList.remove('busy'), n * 95 + 150);
}

/* ---------- Pictures: Atkinson dithering, the way early black and white screens showed photos ---------- */
function dither(src, label, width, toggle = true) {
  const box = el(toggle ? 'button' : 'div', { className: 'pic', 'aria-label': toggle ? `${label}. Press to switch between black and white and colour.` : label });
  if (toggle) box.type = 'button'; else box.setAttribute('role', 'img');
  const canvas = el('canvas');
  box.append(canvas);
  box.ready = (async () => {
    const bmp = await createImageBitmap(await (await fetch(src)).blob());
    const dpr = devicePixelRatio || 1, cell = Math.max(1, Math.round(1.25 * dpr)) / dpr;
    const w = Math.round(width / cell), h = Math.round(w * bmp.height / bmp.width);
    canvas.width = w; canvas.height = h;
    canvas.style.width = w * cell + 'px';
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data, v = new Float32Array(w * h), hist = new Uint32Array(256);
    for (let i = 0; i < v.length; i++) { v[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]; hist[v[i] | 0]++; }
    // Stretch the contrast and lift the middle greys, so dark scenes stay readable.
    let lo = 0, hi = 255, n = 0, sum = 0;
    while ((n += hist[lo]) < v.length * .02) lo++;
    n = 0; while ((n += hist[hi]) < v.length * .02) hi--;
    const span = Math.max(40, hi - lo);
    for (let i = 0; i < v.length; i++) sum += v[i] = Math.min(1, Math.max(0, (v[i] - lo) / span));
    const gamma = Math.min(1.25, Math.max(.5, Math.log(.47) / Math.log(sum / v.length)));
    for (let i = 0; i < v.length; i++) v[i] = v[i] ** gamma;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, on = v[i] > .5 ? 1 : 0, e = (v[i] - on) / 8;
      if (x + 1 < w) v[i + 1] += e;
      if (x + 2 < w) v[i + 2] += e;
      if (y + 1 < h) { if (x) v[i + w - 1] += e; v[i + w] += e; if (x + 1 < w) v[i + w + 1] += e; }
      if (y + 2 < h) v[i + 2 * w] += e;
      d[i * 4] = on ? 241 : 21; d[i * 4 + 1] = on ? 244 : 23; d[i * 4 + 2] = on ? 238 : 26; d[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  })().catch(() => canvas.replaceWith(el('img', { src, alt: '', style: `width:${width}px` })));
  if (toggle) box.onclick = () => {
    const shown = $('img', box);
    click();
    if (shown) { shown.remove(); canvas.hidden = false; return; }
    const img = el('img', { src, alt: '' });
    img.style.width = canvas.style.width;
    img.onload = () => { if (!canvas.hidden) { canvas.hidden = true; box.append(img); } };
  };
  return box;
}

/* ---------- Windows ---------- */
let top = 10, opened = 0;
const wins = new Map();
const front = () => $$('.win', layer).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
function focusWin(w) {
  if (!w) { setHash(''); return; }
  if (+w.style.zIndex !== top) w.style.zIndex = ++top;
  $$('.win', layer).forEach(x => x.classList.toggle('front-most', x === w));
  setHash(w.dataset.file || '');
}
function setHash(id) {
  try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch { /* not allowed in a preview frame */ }
}
function zoomRects(from, to, back) {
  if (calm || !from) return;
  const base = layer.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    const t = (back ? 5 - i : i) / 5, r = el('div', { className: 'zoomrect' }), mix = (p, q) => p + (q - p) * t + 'px';
    Object.assign(r.style, { left: mix(a.left - base.left, b.left - base.left), top: mix(a.top - base.top, b.top - base.top), width: mix(a.width, b.width), height: mix(a.height, b.height), visibility: 'hidden' });
    desktop.append(r);
    setTimeout(() => r.style.visibility = '', i * 32);
    setTimeout(() => r.remove(), i * 32 + 75);
  }
}
function win({ id, title, file, content, w = 640, h = 600, x, y, from, foot }) {
  let node = wins.get(id);
  if (node) { focusWin(node); node.focus({ preventScroll: true }); return node; }
  const W = desktop.clientWidth, H = desktop.clientHeight, bar = $('#menubar').offsetHeight, small = phone(), step = opened++ % 4;
  w = Math.min(w, W - 14); h = Math.min(h, H - bar - 16);
  if (small) { w = W - 14; x = 5 + step * 2; y = bar + 6 + step * 7; h = Math.min(h === 600 ? 1e4 : h, H - y - 10); }
  if (x === undefined && W - w - 125 > 515) x = 520 + step * 12;
  x ??= Math.max(8, Math.min(W - w - 130, 70 + step * 34 + (W - w) * .12)); y ??= Math.min(H - h - 8, bar + 16 + step * 26);

  node = el('section', { className: 'win', tabIndex: -1, 'aria-label': title });
  Object.assign(node.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  const bar1 = el('div', { className: 'bar' }), close = el('button', { type: 'button', className: 'close', 'aria-label': 'Close ' + title });
  const pane = el('div', { className: 'pane', tabIndex: 0 }), sb = el('div', { className: 'sb', 'aria-hidden': 'true' });
  const grow = el('div', { className: 'grow' });
  bar1.append(close, el('h1', {}, title));
  pane.append(content);
  node.append(bar1, el('div', { className: 'mid' }, pane, sb), el('div', { className: 'foot' }, ...(foot || []).map(x => typeof x === 'string' ? el('span', {}, x) : x)), grow);
  node.dataset.file = file || '';
  node.origin = from;
  node.pane = pane;
  layer.append(node);
  wins.set(id, node);
  zoomRects(from, node);
  focusWin(node);
  node.shut = () => {
    zoomRects(node, from?.isConnected ? from : bar1);
    node.onshut?.(); wins.delete(id); node.remove(); click(); focusWin(front());
  };
  close.onclick = node.shut;
  node.addEventListener('pointerdown', () => focusWin(node), true);
  drag(bar1, node, false); drag(grow, node, true);
  scrollbar(pane, sb);
  node.focus({ preventScroll: true });
  return node;
}
// Dragging moves a dashed outline, and the window follows when it is let go.
function drag(handle, node, resize) {
  const ghost = $('#ghost');
  handle.addEventListener('pointerdown', e => {
    if (e.target.closest('.close') || e.button) return;
    const L = node.offsetLeft, T = node.offsetTop, w = node.offsetWidth, h = node.offsetHeight, X = e.clientX, Y = e.clientY;
    let box = [L, T, w, h], moved = false;
    handle.setPointerCapture(e.pointerId);
    const move = m => {
      const dx = m.clientX - X, dy = m.clientY - Y, bar = $('#menubar').offsetHeight;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (!moved) return;
      box = resize ? [L, T, Math.max(230, w + dx), Math.max(170, h + dy)]
        : [Math.min(desktop.clientWidth - 60, Math.max(60 - w, L + dx)), Math.min(desktop.clientHeight - 40, Math.max(bar, T + dy)), w, h];
      ghost.hidden = false;
      ['left', 'top', 'width', 'height'].forEach((k, i) => ghost.style[k] = box[i] + 'px');
    };
    const end = () => {
      handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', end); handle.removeEventListener('pointercancel', end);
      ghost.hidden = true;
      if (moved) { ['left', 'top', 'width', 'height'].forEach((k, i) => node.style[k] = box[i] + 'px'); click(); }
    };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  });
}
function scrollbar(pane, sb) {
  const up = el('button', { type: 'button', tabIndex: -1 }), down = el('button', { type: 'button', tabIndex: -1 });
  const track = el('div', { className: 'track' }), thumb = el('div', { className: 'thumb' });
  track.append(thumb); sb.append(up, track, down);
  const room = () => pane.scrollHeight - pane.clientHeight;
  const draw = () => {
    sb.classList.toggle('idle', room() < 2);
    thumb.style.top = (track.clientHeight - 22) * Math.min(1, Math.max(0, pane.scrollTop / Math.max(1, room()))) + 'px';
  };
  pane.addEventListener('scroll', draw, { passive: true });
  const watch = new ResizeObserver(draw); watch.observe(pane); watch.observe(pane.firstElementChild);
  for (const [b, by] of [[up, -60], [down, 60]]) {
    let t;
    const stop = () => clearInterval(t);
    b.onpointerdown = () => { click(); pane.scrollTop += by; stop(); t = setInterval(() => pane.scrollTop += by / 3, 40); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
  }
  track.onpointerdown = e => {
    track.setPointerCapture(e.pointerId);
    const go = m => { const r = track.getBoundingClientRect(); pane.scrollTop = room() * (m.clientY - r.top - 11) / (r.height - 22); };
    go(e); track.onpointermove = go;
    track.onpointerup = track.onpointercancel = () => track.onpointermove = null;
  };
}
function alertBox(text, ...buttons) {
  const w = win({ id: 'alert', title: 'Message', w: 400, h: 230, content: el('div', { className: 'alert' }, el('img', { src: icon('bomb'), alt: '' }), el('div', {}, el('p', {}, text), ...buttons)) });
  tone(880, 0, .18, .06);
  return w;
}

/* ---------- Opening files ---------- */
const cleanWidth = w => Math.min(w, desktop.clientWidth - 14) - 68;
async function open(id, from) {
  const f = byId(id);
  if (!f) return;
  from ||= $(`[data-open="${id}"]`);
  if (f.href) { window.open(f.href, '_blank', 'noopener'); return; }
  if (wins.has(id)) { win({ id }); return; }
  seek(5);
  let main;
  try { main = (await load(f)).cloneNode(true); } catch {
    alertBox(`The disk could not read ${f.name}.`, el('a', { className: 'push', href: './' + f.page }, 'Open it on the modern site'));
    return;
  }
  const w = f.w || (f.kind === 'catalog' ? 600 : 680), opts = { id, file: id, title: f.name, w, h: f.h, from };
  if (f.kind === 'catalog') return openCatalog(f, main, opts);
  if (f.kind === 'art') {
    const grid = el('div', { className: 'files' });
    $$('li a', main).forEach(a => grid.append(iconButton('rose', a.textContent.trim(), b => (byPage(a.href) || (() => window.open(a.href, '_blank', 'noopener')))(b))));
    return win({ ...opts, content: grid, foot: [`${grid.children.length} item`] });
  }
  const doc = el('div', { className: 'doc' });
  if (f.kind === 'books') {
    let count = 0;
    $$('h4', main).forEach(h => {
      const shelf = el('div', { className: 'shelf' });
      $$('img', h.parentNode).forEach(i => { count++; shelf.append(el('figure', {}, dither(i.getAttribute('src'), i.alt, 100), i.alt)); });
      doc.append(el('h2', {}, h.textContent.trim()), shelf);
    });
    return win({ ...opts, content: doc, foot: [`${count} books`] });
  }
  doc.append(...main.childNodes);
  const width = cleanWidth(w);
  let pictures = 0;
  $$('.shots', doc).forEach(s => {
    s.replaceWith(...$$('img', s).map(i => dither(i.getAttribute('src'), i.alt, width - 24)), el('p', { className: 'hint' }, 'Press a picture to see it in colour.'));
  });
  $$('img', doc).forEach(i => { pictures++; i.replaceWith(dither(i.getAttribute('src'), i.alt, 240)); });
  win({ ...opts, content: doc, foot: [`${Math.ceil(f.size / 1024)}K on disk`] });
}

// Maths, Physics and CS are folders: each result in the page's lists is a file.
function readCatalog(main) {
  const root = $('ol', main).parentNode, out = { intro: [], groups: [], outro: [] };
  for (const n of root.children) {
    if (n.tagName === 'OL') {
      (out.groups.at(-1) || out.groups[out.groups.push({ name: 'Files', items: [] }) - 1]).items.push(...$$(':scope > li', n).map(li => ({ title: $('a', li).textContent.trim(), href: $('a', li).href, text: $('span', li) })));
    } else if (n.children.length === 1 && n.firstElementChild.tagName === 'B' && n.textContent.trim() === n.firstElementChild.textContent.trim()) {
      out.groups.push({ name: n.textContent.trim(), items: [] });
    } else (out.groups.length ? out.outro : out.intro).push(n);
  }
  return out;
}
function openCatalog(f, main, opts) {
  const cat = readCatalog(main), all = cat.groups.flatMap(g => g.items), doc = el('div', { className: 'doc' });
  doc.append(...cat.intro);
  for (const g of cat.groups) {
    const rows = el('div', { className: 'rows' });
    g.items.forEach(it => {
      const b = el('button', { type: 'button' }, el('img', { src: icon('file'), alt: '' }), el('span', {}, it.title));
      b.onclick = () => { click(); openResult(f, all, all.indexOf(it), b); };
      rows.append(b);
    });
    doc.append(el('h2', {}, g.name, el('span', { className: 'count' }, `${g.items.length}`)), rows);
  }
  doc.append(...cat.outro);
  return win({ ...opts, content: doc, foot: [`${all.length} files`] });
}
function openResult(f, all, i, from) {
  const id = f.id + '-file', old = wins.get(id);
  const page = el('div', { className: 'doc' });
  const prev = el('button', { type: 'button', className: 'push' }, 'Previous'), next = el('button', { type: 'button', className: 'push' }, 'Next'), where = el('span');
  const show = n => {
    i = n; seek(3);
    const it = all[i], p = el('p'), go = el('a', { className: 'push main', href: it.href, target: '_blank', rel: 'noopener' }, 'Open the proof');
    if (it.text) p.append(...it.text.cloneNode(true).childNodes);
    page.replaceChildren(el('h1', {}, it.title), p, go);
    prev.disabled = !i; next.disabled = i === all.length - 1; where.textContent = `${i + 1} of ${all.length}`;
    page.closest('.pane')?.scrollTo(0, 0);
  };
  prev.onclick = () => show(i - 1); next.onclick = () => show(i + 1);
  if (old) { wins.delete(id); old.remove(); }
  show(i);
  win({ id, file: f.id, title: f.name + ' file', w: 560, h: 480, content: page, from, foot: [prev, where, next] });
}
async function openText(name) {
  try {
    const r = await fetch('./' + name);
    if (!r.ok) throw 0;
    const pre = el('div', { className: 'doc' });
    pre.style.whiteSpace = 'pre-wrap'; pre.textContent = await r.text();
    seek(4); win({ id: name, title: name, content: pre });
  } catch { alertBox(`The disk could not read ${name}.`); }
}

/* ---------- The rose: petals placed by the golden angle, drawn in dots ---------- */
function openRose(from) {
  const canvas = el('canvas', { role: 'img', 'aria-label': 'A turning rose drawn in black and white dots' });
  const link = el('a', { href: './rose.html', target: '_blank' }, 'See it in colour');
  const box = el('div', { className: 'rose' }, canvas, el('p', {}, 'Drag to turn it. ', link));
  const w = win({ id: 'rose', file: 'rose', title: 'Rose', w: 440, h: 500, content: box, from, foot: ['30 petals, 137.5\u00b0 apart'] });
  if (w.pane.dataset.live) return;
  w.pane.dataset.live = 1; seek(8);
  const pts = rosePoints(), g = canvas.getContext('2d'), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let yaw = .4, pitch = .62, spin = calm ? 0 : .012, held = null, raf, last = 0, drawn = '';
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 40) return;
    last = t;
    if (!held) yaw += spin;
    const cell = 2, W = canvas.clientWidth / cell | 0, H = canvas.clientHeight / cell | 0, key = [yaw, pitch, W, H].join();
    if (!W || !H || key === drawn) return;
    drawn = key;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const z = new Float32Array(W * H).fill(-9), lum = new Float32Array(W * H).fill(-1), S = Math.min(W / 2.5, H / 3.05);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (let i = 0; i < pts.length; i += 7) {
      const x0 = pts[i], y0 = pts[i + 1], z0 = pts[i + 2], x = x0 * cy + z0 * sy, q = z0 * cy - x0 * sy;
      const y = y0 * cp - q * sp, d = y0 * sp + q * cp, X = W / 2 + x * S | 0, Y = H * .43 - y * S | 0;
      if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
      const nx0 = pts[i + 3], ny0 = pts[i + 4], nz0 = pts[i + 5];
      const nx = nx0 * cy + nz0 * sy, nq = nz0 * cy - nx0 * sy, ny = ny0 * cp - nq * sp, nd = ny0 * sp + nq * cp;
      const lit = Math.abs(nx * -.42 + ny * .68 + nd * .6) * (.25 + .8 * pts[i + 6]);
      for (let k = 0; k < 4; k++) { const j = (Y + (k >> 1)) * W + X + (k & 1); if (d > z[j]) { z[j] = d; lum[j] = lit; } }
    }
    const im = g.createImageData(W, H), out = new Uint32Array(im.data.buffer), ink = 0xff1a1715, paper = 0xffeef4f1;
    for (let j = 0; j < lum.length; j++) {
      const x = j % W, y = j / W | 0, edge = z[j] - Math.min(x ? z[j - 1] : 9, y ? z[j - W] : 9) > .09;
      out[j] = lum[j] < 0 ? paper : !edge && lum[j] > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? paper : ink;
    }
    g.putImageData(im, 0, 0);
  }
  canvas.onpointerdown = e => { held = [e.clientX, e.clientY, yaw, pitch]; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (held) { yaw = held[2] + (e.clientX - held[0]) * .012; pitch = Math.max(-.3, Math.min(1.45, held[3] + (e.clientY - held[1]) * .01)); } };
  canvas.onpointerup = canvas.onpointercancel = () => held = null;
  raf = requestAnimationFrame(frame);
  w.onshut = () => cancelAnimationFrame(raf);
}
function rosePoints() {
  const out = [], GOLD = Math.PI * (3 - Math.sqrt(5)), N = 30;
  // Samples a surface, with its direction at each point so that it can be lit.
  const sheet = (fn, nu, nv) => {
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
      const u = a / nu * 2 - 1, v = b / nv, p = fn(u, v), q = fn(u + .01, v), r = fn(u, v + .01);
      const A = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], B = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...n) || 1;
      out.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, p[3] ?? 1);
    }
  };
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1), turn = k * GOLD, long = .5 + .5 * t, lean = .05 + 1.02 * t ** 1.25, wide = 1.5 - .62 * t;
    sheet((u, v) => {
      const s = lean * (.35 + .65 * v), flare = .2 * t * v ** 5;
      const r = .05 + .1 * t + long * v * Math.sin(s) + .16 * Math.sin(Math.PI * Math.min(1, v * .8)) * (1 - t * .4) + flare;
      const y = long * v * Math.cos(s) * 1.05 - .28 * t - flare * .7 - .12 * u * u * v;
      const a = turn + u * wide * Math.sin(Math.PI * (.14 + .68 * v)) * (1 - .25 * v ** 6);
      return [r * Math.sin(a), y, r * Math.cos(a), .2 + .8 * v ** 1.3];
    }, 54 + 40 * t | 0, 46);
  }
  sheet((u, v) => [.035 * Math.sin(u * Math.PI) + .08 * Math.sin(v * 2), -.2 - 1.5 * v, .035 * Math.cos(u * Math.PI), .5], 14, 150);
  for (const [at, dir] of [[-.75, .6], [-1.05, 3.5]]) sheet((u, v) => {
    const wd = .17 * Math.sin(Math.PI * v) ** .8 * u, x = .55 * v, y = at + .26 * Math.sin(v * 2.2) - Math.abs(wd) * .3;
    return [x * Math.cos(dir) - wd * Math.sin(dir) + .05, y, x * Math.sin(dir) + wd * Math.cos(dir), .55];
  }, 30, 50);
  return new Float32Array(out);
}

/* ---------- Command line ---------- */
function openTerm(from) {
  const log = el('pre', { 'aria-live': 'polite' }), input = el('input', { type: 'text', autocapitalize: 'off', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go', 'aria-label': 'Command' });
  const form = el('form', {}, el('span', {}, 'A>\u00a0'), input), box = el('div', { className: 'term' }, log, form);
  const w = win({ id: 'term', title: 'Command Line', w: 580, h: phone() ? Math.min(330, desktop.clientHeight * .5) : 400, content: box, from, foot: ['Drive A'] });
  const print = s => { log.textContent += s + '\n'; w.pane.scrollTop = 1e6; };
  const list = () => FILES.map(f => {
    const [n, x] = f.dos.split('.');
    return n.padEnd(10) + (x || '<DIR>').padEnd(7) + (f.size ? String(f.size).padStart(6) : '      ');
  }).join('\n');
  const names = { ROSE: openRose, 'ROSE.EXE': openRose };
  FILES.forEach(f => [f.dos, f.dos.split('.')[0], f.id, f.name].forEach(n => names[n.toUpperCase()] = () => open(f.id)));
  const run = {
    HELP: () => print('DIR         list the files\nOPEN name   open a file, as in OPEN MATHS\nCOLOR name  WHITE, GREEN or AMBER screen\nDATE        today\'s date\nCLS         clear the screen\nEXIT        close this window\nSHUTDOWN    turn the computer off'),
    DIR: () => print(' Disk in drive A is ISHAN\n\n' + list() + '\nROSE      EXE'),
    DATE: () => print(new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })),
    CLS: () => log.textContent = '',
    EXIT: () => w.shut(), SHUTDOWN: () => shutDown(),
    COLOR: a => ['WHITE', 'GREEN', 'AMBER'].includes(a) ? setMonitor(a.toLowerCase()) : print('Try COLOR WHITE, COLOR GREEN or COLOR AMBER'),
    OPEN: a => names[a] ? (print('Opening ' + a), names[a]()) : print(a ? 'File not found: ' + a : 'Open what? Type DIR to see the files'),
  };
  Object.assign(run, { LS: run.DIR, '?': run.HELP, CLEAR: run.CLS, COLOUR: run.COLOR, TYPE: run.OPEN, CD: run.OPEN, CAT: run.OPEN, RUN: run.OPEN });
  form.onsubmit = e => {
    e.preventDefault();
    const line = input.value.trim().toUpperCase().replace(/\s+/g, ' ');
    input.value = '';
    print('A> ' + line);
    if (!line) return;
    const [cmd, ...rest] = line.split(' ');
    if (Object.hasOwn(run, cmd)) run[cmd](rest.join(' '));
    else if (Object.hasOwn(names, line)) run.OPEN(line);
    else print('Bad command or file name. Type HELP for a list.');
  };
  input.onkeydown = e => { if (e.key.length === 1) click(); };
  input.onblur = () => window.scrollTo(0, 0); // iPhones slide the page up for the keyboard
  if (!log.textContent) print('Type HELP and press Return.\n');
  box.onclick = () => { if (!String(getSelection())) input.focus({ preventScroll: true }); };
  if (!phone()) input.focus({ preventScroll: true });
}

/* ---------- Desktop and menus ---------- */
function setMonitor(m) { body.dataset.monitor = m; keep.set('monitor', m); }
const modernLink = () => './' + (byId(front()?.dataset.file)?.page || (front()?.dataset.file === 'rose' ? 'rose.html' : 'index.html'));
const leave = () => { location.href = modernLink(); };
function openDisk(from) {
  const grid = el('div', { className: 'files' });
  for (const f of FILES) {
    const b = iconButton(f.art, f.name, me => open(f.id, me));
    b.dataset.open = f.id;
    grid.append(b);
  }
  return win({ id: 'disk', title: 'Ishan\'s Disk', w: 480, h: phone() ? 412 : 400, x: 26, y: 56, content: grid, from, foot: [`${FILES.length} items`, `${Math.ceil(FILES.reduce((n, f) => n + (f.size || 0), 0) / 1024)}K in disk`] });
}
function aboutBox() {
  win({ id: 'computer', title: 'About This Computer', w: 430, h: 300, content: el('div', { className: 'alert' }, el('img', { src: icon('about'), alt: '' }), el('div', {},
    el('p', {}, 'The same website, as it might have looked on a personal computer in the 1980s.'),
    el('p', {}, 'Every file is read from the modern site, so the two always match.'), el('a', { className: 'push', href: './index.html' }, 'Modern site'))) });
}
function buildDesktop() {
  const icon1 = $('#icons'), bar = $('#menubar');
  icon1.append(iconButton('disk', 'Disk', openDisk), iconButton('rose', 'Rose', openRose), iconButton('term', 'Command', openTerm), iconButton('modern', 'Modern site', leave));
  const MENUS = [
    ['', [['About This Computer', aboutBox]], icon('mini'), 'Computer'],
    ['File', [['Open Ishan\'s Disk', () => openDisk()], ['Close Window', () => front()?.shut()], ['Close All', () => $$('.win', layer).forEach(w => w.shut())]]],
    ['View', [['Paper White', () => setMonitor('white'), () => body.dataset.monitor === 'white'], ['Green Screen', () => setMonitor('green'), () => body.dataset.monitor === 'green'], ['Amber Screen', () => setMonitor('amber'), () => body.dataset.monitor === 'amber'], ['-Sound', () => { muted = !muted; keep.set('sound', muted ? 'off' : 'on'); tone(660, 0, .1); }, () => !muted]]],
    ['Special', [['Time Machine', () => { location.href = './timemachine.html'; }], ['Modern Site', leave], ['Restart', () => shutDown(true)], ['Shut Down', () => shutDown()]]],
  ];
  const closeAll = () => $$('.menu ul', bar).forEach(u => { u.hidden = true; u.previousSibling.setAttribute('aria-expanded', 'false'); });
  for (const [name, items, pic, label] of MENUS) {
    const b = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-label': label || name }, pic ? el('img', { src: pic, alt: '' }) : name), ul = el('ul', { hidden: true });
    for (const [text, act, on] of items) {
      const i = el('button', { type: 'button' }, text.replace('-', ''));
      i.check = on; i.onclick = () => { closeAll(); click(); act(); b.focus({ preventScroll: true }); };
      if (on) i.setAttribute('role', 'menuitemcheckbox');
      ul.append(el('li', { className: text[0] === '-' ? 'rule' : '' }, i));
    }
    const show = () => { closeAll(); $$('button', ul).forEach(i => i.check && i.setAttribute('aria-checked', i.check())); ul.hidden = false; b.setAttribute('aria-expanded', 'true'); };
    b.onclick = () => { click(); ul.hidden ? show() : closeAll(); };
    b.onpointerenter = e => { if (e.pointerType === 'mouse' && ul.hidden && $('.menu ul:not([hidden])', bar)) show(); };
    bar.append(el('div', { className: 'menu' }, b, ul));
  }
  const clock = el('div', { id: 'clock' }), tick = () => clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  tick(); setInterval(tick, 10000); bar.append(clock);
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) closeAll(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || body.dataset.state !== 'on') return;
    if ($('.menu ul:not([hidden])', bar)) closeAll(); else front()?.shut();
  });
  // Links to the site's own pages open as windows here. Everything else opens as usual.
  layer.addEventListener('click', e => {
    const a = e.target.closest('.doc a');
    if (!a || e.metaKey || e.ctrlKey || a.classList.contains('push')) return;
    const go = byPage(a.href);
    if (go) { e.preventDefault(); go(a); }
  });
  let size = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === size) return;
    size = innerWidth;
    for (const w of $$('.win', layer)) {
      const W = desktop.clientWidth, H = desktop.clientHeight, b = bar.offsetHeight;
      const wd = Math.min(w.offsetWidth, W - 14), ht = Math.min(w.offsetHeight, H - b - 14);
      Object.assign(w.style, { width: wd + 'px', height: ht + 'px', left: Math.max(4, Math.min(w.offsetLeft, W - wd - 8)) + 'px', top: Math.max(b, Math.min(w.offsetTop, H - ht - 8)) + 'px' });
    }
  });
}

$('.keyboard').append(...[15, 14, 13, 12, 0].map((n, r) => {
  const keys = n ? Array(n).fill(1) : [1.4, 1.4, 7.6, 1.4, 1.4];
  if (n) { keys[n - 1] = r ? 1.3 + r * .35 : 1; if (r) keys[0] = 1 + r * .4; }
  return el('div', {}, ...keys.map((w, i) => el('i', { style: `flex-grow:${w}`, className: n && i && i < n - 1 || w > 5 ? '' : 'mod' })));
}));

/* ---------- Starting up and shutting down ---------- */
let run = 0;
async function start(quick) {
  const me = ++run, alive = () => me === run;
  let skip = quick;
  const pause = async ms => { for (let t = 0; t < ms && !skip; t += 40) await wait(40); };
  const reading = FILES.filter(f => f.page).map(f => [f, load(f).catch(() => null)]);
  if (!quick) {
    const disk = $('#disk'), d = disk.getBoundingClientRect(), s = $('.slot').getBoundingClientRect();
    const dx = s.left + s.width * .45 - d.left - d.width / 2, dy = s.top + s.height / 2 - d.top - d.height / 2, k = s.width * .8 / d.width;
    body.classList.add('inserting');
    if (!calm) await disk.animate([
      { transform: 'perspective(900px) rotateX(44deg) rotateZ(-7deg)', opacity: 1 },
      { transform: 'translate(0, -40px) rotateZ(0deg)', opacity: 1, offset: .22 },
      { transform: `translate(${dx}px, ${dy + 34}px) scale(${k}, ${k * .8})`, opacity: 1, offset: .62, easing: 'ease-in' },
      { transform: `translate(${dx}px, ${dy}px) scale(${k}, .03)`, opacity: 1 },
    ], { duration: 850, easing: 'ease-in-out' }).finished;
    clunk(); hiss(.1, .12, 240, .7);
    await wait(200);
  }
  body.classList.toggle('quick', !!quick);
  body.dataset.state = 'boot';
  const skipper = () => skip = true;
  if (!quick) {
    crt.addEventListener('pointerdown', skipper); addEventListener('keydown', skipper);
    await wait(1500); if (!alive()) return;
    boot.textContent = ''; boot.hidden = false; desktop.hidden = true;
    crt.classList.add('lit', 'warm'); tone(60, 0, .5, .12, 'sine');
    await pause(600);
    const say = s => boot.textContent += s;
    say('ISHAN COMPUTER\n\nMEMORY  ');
    const head = boot.textContent;
    for (let k = 64; k <= 640 && !skip; k += 64) { boot.textContent = head + k + 'K'; await pause(50); }
    boot.textContent = head + '640K OK\n'; tone(988, 0, .16, .05);
    await pause(260);
    say('DRIVE A ISHAN\'S DISK\n\n');
    for (const [f, p] of reading) { await p; say('  ' + f.dos.padEnd(14) + (f.size ? String(f.size).padStart(6) + '  OK' : 'NOT READ') + '\n'); if (!skip) seek(2); await pause(150); }
    say('\nREADY.\n'); await pause(480);
    crt.removeEventListener('pointerdown', skipper); removeEventListener('keydown', skipper);
  }
  if (!alive()) return;
  crt.classList.add('lit'); crt.classList.remove('warm');
  boot.hidden = true; desktop.hidden = false; body.dataset.state = 'on';
  try { sessionStorage.setItem('classic-on', '1'); } catch { /* private browsing */ }
  const want = decodeURIComponent(location.hash.slice(1));
  Promise.allSettled(reading.map(r => r[1])).then(async () => {
    if (!alive()) return;
    openDisk($('#icons button'));
    if (want === 'rose') openRose();
    else if (byId(want) && !byId(want).href) await open(want);
    else if (!phone()) {
      await open('about');
      const a = wins.get('about'), W = desktop.clientWidth;
      if (a) { const left = Math.min(540, W - a.offsetWidth - 120); if (left > 300) a.style.left = left + 'px'; a.style.top = '48px'; a.style.height = desktop.clientHeight - 66 + 'px'; }
    }
  });
}
async function shutDown(again) {
  const me = ++run;
  $$('.win', layer).forEach(w => { w.onshut?.(); w.remove(); });
  wins.clear(); opened = 0; setHash('');
  try { sessionStorage.removeItem('classic-on'); } catch { /* private browsing */ }
  clunk(); tone(300, 0, .35, .05, 'sine');
  crt.classList.remove('warm'); crt.classList.add('cool');
  await wait(560); if (me !== run) return;
  crt.classList.remove('lit', 'cool'); desktop.hidden = true;
  await wait(250); if (me !== run) return;
  body.classList.remove('inserting', 'quick');
  body.dataset.state = 'off';
  if (again) { await wait(1500); start(); } else { await wait(1500); $('#disk').focus({ preventScroll: true }); }
}

setMonitor(['green', 'amber'].includes(keep.get('monitor')) ? keep.get('monitor') : 'white');
buildDesktop();
$('#disk').onclick = () => { if (body.dataset.state === 'off' && !body.classList.contains('inserting')) start(); };
$('#power').onclick = () => { if (body.dataset.state === 'on') shutDown(); };
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (body.dataset.state === 'on' && id) id === 'rose' ? openRose() : open(id); });
// Coming back in the same visit goes straight to the desktop.
let seen; try { seen = sessionStorage.getItem('classic-on'); } catch { /* private browsing */ }
if (seen) start(true);
})();
