// The 1990s version. Reads the site's own pages, and shows them as a 1997 home page.
(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const body = document.body, screen = $('#screen'), wait = ms => new Promise(r => setTimeout(r, ms));
const PAGES = [['index.html', 'Home'], ['writing.html', 'Writing'], ['projects.html', 'Projects'], ['maths.html', 'Maths'], ['physics.html', 'Physics'], ['computer-science.html', 'CS'], ['books.html', 'Books'], ['courses.html', 'Courses'], ['art.html', 'Art']];
const cache = {};
const load = p => cache[p] ||= fetch('./' + p).then(async r => { if (!r.ok) throw 0; return new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main'); });

/* Sound: the modem, made from tones and noise */
let ac, out, live = [];
function audio() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (!out) { out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } return ac; } catch { return null; } }
function tones(fs, at, len, vol = .12, type = 'sine') { const a = audio(); if (!a) return; for (const f of fs) { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setValueAtTime(vol, t + len - .01); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); live.push(o); } }
function hiss(at, len, f, q, vol) { const a = audio(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; g.gain.value = vol; s.connect(k).connect(g).connect(out); s.start(a.currentTime + at); live.push(s); }
const hush = () => { live.forEach(s => { try { s.stop(); } catch { /* already over */ } }); live = []; };
const KEYS = { 4: [770, 1209], 7: [852, 1209], 2: [697, 1336], 6: [770, 1477] };
function handshake() {
  tones([350, 440], 0, .7, .1);
  [...'47426'].forEach((k, i) => tones(KEYS[k], .8 + i * .17, .11));
  tones([440, 480], 1.95, .8, .07);
  tones([2100], 3.0, .6, .1);
  for (let i = 0; i < 5; i++) tones([i % 2 ? 1200 : 2250], 3.65 + i * .1, .1, .09, 'triangle');
  tones([600, 1800], 4.2, .35, .07, 'square');
  hiss(4.55, .45, 1700, 2, .5); tones([980, 1650], 5.0, .22, .08, 'square');
  hiss(5.2, 1.5, 1900, .6, .55); tones([1800], 5.25, 1.2, .03);
}

/* The camera: the desk is a picture, and the live screen sits exactly over the glass in it */
const room = $('#room'), scene = $('#scene'), crt = $('#crt'), ledBox = $('#leds');
const SHOTS = { tall: {"w": 1170, "h": 2340, "keep": 0.8, "crt": [0.21086, 0.31701, 0.78914, 0.53534], "dial": [0.63389, 0.70608, 0.78496, 0.74608], "leds": [[0.81354, 0.72265], [0.83619, 0.72265], [0.85883, 0.72265], [0.88147, 0.72265], [0.90412, 0.72265]]}, wide: {"w": 1920, "h": 1200, "keep": 0.3, "crt": [0.36095, 0.17869, 0.63905, 0.51468], "dial": [0.77133, 0.73384, 0.85457, 0.79248], "leds": [[0.86943, 0.75833], [0.88005, 0.75833], [0.89066, 0.75833], [0.90127, 0.75833], [0.91189, 0.75833]]} };
let shot, base;
ledBox.innerHTML = '<i></i>'.repeat(5);
function frame(view) { // 'desk': the whole desk. 'near': leaning in. 'in': the screen fills the window
  const W = room.clientWidth, H = room.clientHeight, tall = matchMedia('(max-aspect-ratio: 4/5)').matches; shot = tall ? SHOTS.tall : SHOTS.wide;
  const k = Math.max(W / shot.w, H / shot.h), w = shot.w * k, h = shot.h * k, [x0, y0, x1, y1] = shot.crt;
  const x = (W - w) / 2, y = Math.min(0, Math.max(H - h, (H - h) * shot.keep)); base = { x, y, w, h };
  Object.assign(scene.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  const d = $('#modem').style, q = shot.dial; d.left = q[0] * 100 + '%'; d.top = q[1] * 100 + '%'; d.width = (q[2] - q[0]) * 100 + '%'; d.height = (q[3] - q[1]) * 100 + '%';
  [...ledBox.children].forEach((l, i) => { l.style.left = shot.leds[i][0] * 100 + '%'; l.style.top = shot.leds[i][1] * 100 + '%'; });
  const c = { x: x + x0 * w, y: y + y0 * h, w: (x1 - x0) * w, h: (y1 - y0) * h }; let t = c, s = 1;
  if (view === 'near') { const g = Math.min(W * .93, H * .56 * c.w / c.h, c.w * 1.75); s = g / c.w; t = { w: g, h: c.h * s, x: (W - g) / 2, y: Math.max(H * .06, (H * .62 - c.h * s) / 2) }; }
  if (view === 'in') { const css = getComputedStyle(document.documentElement), e = parseFloat(css.getPropertyValue('--edge')), ch = parseFloat(css.getPropertyValue('--chin')); t = { x: e, y: e, w: W - 2 * e, h: H - e - ch }; s = Math.max(t.w / c.w, t.h / c.h); }
  const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
  scene.style.transform = `translate(${cx - x - (c.x - x + c.w / 2) * s}px, ${cy - y - (c.y - y + c.h / 2) * s}px) scale(${s})`;
  Object.assign(crt.style, { left: t.x + 'px', top: t.y + 'px', width: t.w + 'px', height: t.h + 'px', borderRadius: view === 'in' ? '20px' : t.w * .072 + 'px' });
}
let view = 'desk';
async function move(v) { view = v; room.classList.add('moving'); frame(v); await wait(matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 1120); room.classList.remove('moving'); }
addEventListener('resize', () => frame(view)); frame(view);

let run = 0, skip = false;
async function dial() {
  const me = ++run; skip = false; handshake();
  PAGES.forEach(p => load(p[0]).catch(() => delete cache[p[0]]));
  ledBox.className = 'busy'; body.dataset.state = 'dial'; screen.replaceChildren(); move('near');
  screen.innerHTML = `<div class="blank"></div><div class="dialer up" role="status"><div class="title">Connecting to 1997</div><div class="in">
    <svg viewBox="0 0 300 78" aria-hidden="true"><g stroke="#000" stroke-width="2"><path d="M14 12H70V54H14Z" fill="#dedede"/><path d="M20 18H64V47H20Z" fill="#10107e"/><path d="M8 58H76L82 68H2Z" fill="#dedede"/><path d="M230 12H286V54H230Z" fill="#dedede"/><path d="M236 18H280V47H236Z" fill="#0a7c80"/><path d="M224 58H292L298 68H218Z" fill="#dedede"/></g><path id="wave" fill="none" stroke="#10107e" stroke-width="3"/></svg>
    <div class="say"></div><div class="bar down">${'<i></i>'.repeat(18)}</div></div></div>`;
  const say = $('.say'), wave = $('#wave'), bars = $$('.bar i'), t0 = performance.now(), T = 6900;
  const steps = [[0, 'Waiting for dial tone'], [800, 'Dialing I-S-H-A-N'], [1900, 'Ringing'], [3000, 'Answered. Saying hello'], [4300, 'Agreeing on a speed'], [5600, 'Checking who you are'], [6500, 'Connected at 28,800 bps']];
  const stop = () => skip = true;
  await wait(50); screen.addEventListener('pointerdown', stop, { once: true });
  while (me === run) {
    const t = performance.now() - t0;
    if (t > T || (skip && t > 1500)) break;
    say.textContent = steps.findLast(s => s[0] <= t)[1];
    bars.forEach((b, i) => b.classList.toggle('on', i < t / T * 19));
    let d = 'M90 36'; for (let x = 92; x < 214; x += 3) { const k = t < 1900 ? 6 : t < 3000 ? 3 : t < 4500 ? 11 : 17; d += `L${x} ${36 + Math.sin(x * .3 + t / 50) * k * Math.sin((x - 90) / 124 * 3.14) + (t > 4500 ? (Math.random() - .5) * 15 : 0)}`; }
    wave.setAttribute('d', d);
    await wait(40);
  }
  if (me !== run) return;
  hush(); tones([880, 1175], 0, .15, .08); screen.replaceChildren(); ledBox.className = '';
  await move('in'); if (me !== run) return;
  body.dataset.state = 'on'; openBrowser(); idle();
}

/* Browser */
let past = [], ahead = [], now = '', stars;
const I = { Back: '<path d="M12 2L2 10L12 18V13H20V7H12Z" fill="#2f9e44"/>', Forward: '<path d="M10 2L20 10L10 18V13H2V7H10Z" fill="#2f9e44"/>', Home: '<path d="M3 10H19V19H3Z" fill="#ffe08a"/><path d="M11 1L1 10H21Z" fill="#c0392b"/><path d="M9 13H13V19H9Z" fill="#7a4a1c"/>', Reload: '<path d="M16 5A7 7 0 1 0 18 12H15A4 4 0 1 1 14 7L11 10H20V1Z" fill="#1a56c4"/>', Music: '<path d="M7 3L19 1V14A3.4 3 0 1 1 16 12V6L10 7V16A3.4 3 0 1 1 7 14Z" fill="#7b2fa8"/>' };
function openBrowser() {
  screen.innerHTML = `<div class="browser up"><div class="title"></div><div class="tools">${Object.keys(I).map(k => `<button type="button" class="up" data-do="${k}"><svg viewBox="0 0 22 20" aria-hidden="true" stroke="#000" stroke-width=".8">${I[k]}</svg>${k}</button>`).join('')}<canvas class="throb down" width="42" height="40" aria-hidden="true"></canvas></div>
    <div class="addr">Location <span class="down"></span></div><div class="body"><div class="side down"><div class="nav"></div><p>Ishan's<br>Home Page<br>on the World<br>Wide Web</p></div><div class="view down" tabindex="0"><canvas id="stars" aria-hidden="true"></canvas><div class="page"></div></div></div>
    <div class="stat"><span class="down what"></span><span class="down speed"></span></div></div>`;
  past = []; ahead = [];
  $('.tools').onclick = e => {
    const k = e.target.closest('button')?.dataset.do;
    if (k === 'Home') go('index.html'); if (k === 'Music') song(); if (k === 'Reload') show(now);
    if (k === 'Back' && past.length) { ahead.push(now); show(past.pop()); } if (k === 'Forward' && ahead.length) { past.push(now); show(ahead.pop()); }
  };
  $('.body').onclick = e => {
    const b = e.target.closest('button[data-page]'), a = e.target.closest('a');
    if (e.target.closest('.door')) return maze(); if (b && b.dataset.page !== now) return go(b.dataset.page);
    if (b) return;
    if (a?.matches('[data-out]')) return;
    const f = a && new URL(a.href).origin === location.origin && a.href.split('/').pop().split('#')[0];
    if (f && PAGES.some(p => p[0] === f)) { e.preventDefault(); go(f); }
  };
  cancelAnimationFrame(stars); warp(); now = ''; go('index.html');
}
function go(p) { if (now) { past.push(now); ahead = []; } show(p); }
let turn = 0;
async function show(p) {
  const me = ++turn, name = PAGES.find(x => x[0] === p)[1], page = $('.page'), what = $('.what'), speed = $('.speed');
  now = p; $('.view').dataset.page = p.replace('.html', ''); $('[data-do=Back]').disabled = !past.length; $('[data-do=Forward]').disabled = !ahead.length;
  $('.title').textContent = `Ishan's Home Page: ${name}`; $('.addr span').textContent = 'http://ishanpakuwal.com/' + (p === 'index.html' ? '' : p);
  what.textContent = 'Looking up ishanpakuwal.com'; speed.textContent = ''; page.replaceChildren(); $('.view').scrollTop = 0;
  for (let i = 0; i < 5; i++) hiss(i * .07, .03, 500 + i * 130, 2, .25);
  let main; try { main = (await load(p)).cloneNode(true); } catch { what.textContent = 'The server did not answer. Press Reload.'; return; }
  await wait(350); if (me !== turn) return;
  const nav = document.createElement('div'); nav.className = 'nav';
  const links = PAGES.map(x => `<button type="button" class="up${x[0] === p ? ' here' : ''}" data-page="${x[0]}">${x[1]}</button>`).join(''); nav.innerHTML = links; $('.side .nav').innerHTML = links;
  const bits = [nav];
  $$('[style]', main).forEach(x => x.removeAttribute('style'));
  if (p === 'index.html') {
    const word = document.createElement('div'); word.className = 'word'; word.setAttribute('aria-label', 'ISHAN'); word.innerHTML = `<b aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<i style="transform:translateZ(${i - 7}px)">ISHAN</i>`).join('')}<i class="skin" style="transform:translateZ(8px)">ISHAN</i><i class="skin" style="transform:rotateY(180deg) translateZ(8px)">ISHAN</i></b>`;
    const tick = document.createElement('div'); tick.className = 'ticker'; const s = document.createElement('span'); s.textContent = 'Welcome to my home page!  *  ' + $('.headline', main).textContent.trim(); tick.append(s);
    bits.unshift(word, tick); $('#profile_picture', main).className = 'slow';
    $$('p b', main).concat($$('b', main)).forEach(x => { if (/^(news|now|recent)/i.test(x.textContent.trim())) x.className = 'head'; });
    $$('.news li', main).slice(0, 3).forEach(li => { const n = document.createElement('span'); n.className = 'new'; n.textContent = 'NEW!'; li.prepend(n); });
  } else { const h = document.createElement('h1'); h.textContent = name === 'Courses' ? 'Coursework' : name; bits.unshift(h); $$('img', main).forEach(i => i.classList.add('slow')); }
  const inner = main.children.length === 1 ? main.firstElementChild : main;
  bits.push(...inner.childNodes);
  const o = document.createElement('div'), at = PAGES.findIndex(x => x[0] === p), near = d => PAGES[(at + d + PAGES.length) % PAGES.length]; let count = '';
  if (p === 'index.html') {
    const ms = await Promise.all(['maths.html', 'physics.html', 'computer-science.html'].map(x => load(x).catch(() => null)));
    count = String(ms.reduce((t, m) => t + (m ? $$('ol > li', m).length : 0), 0)).padStart(6, '0');
  }
  o.className = 'mid';
  o.innerHTML = (count ? `<div class="rule"></div><button type="button" class="door press"><canvas width="160" height="90"></canvas><b>Walk the Infinite Corridor in 3D</b></button>
    <div class="rule"></div>Maths, physics and CS results on this site<br><div class="odo" role="img" aria-label="${+count}">${count.split('').map(d => `<i>${d}</i>`).join('')}</div>` : '') +
    (p === 'art.html' ? '<div class="works"><svg viewBox="0 0 100 90" aria-hidden="true"><path d="M50 4L97 86H3Z" fill="#ffd21a" stroke="#111" stroke-width="6" stroke-linejoin="round"/><circle cx="55" cy="33" r="7"/><path d="M52 42L42 58L54 63L50 78M43 57L31 52M42 46L62 54M60 78Q70 62 80 78Z" stroke="#111" stroke-width="6" fill="none" stroke-linecap="round"/></svg><b>This page is under construction</b></div>' : '') +
    `<div class="rule"></div><b>Ishan's Web Ring</b><div class="ring"><button type="button" class="press" data-page="${near(-1)[0]}">&lt; ${near(-1)[1]}</button><button type="button" class="press" data-page="${near(1)[0]}">${near(1)[1]} &gt;</button></div><p><br><a href="./timemachine.html">Time Machine</a> | <a href="./${p}" data-out>This page today</a></p>${count ? '<p><br>Best viewed at 640 x 480</p>' : ''}`;
  bits.push(o);
  if (me !== turn) return;
  let k = 0;
  for (const b of bits) { page.append(b); if (b.nodeType !== 1) continue; k++; what.textContent = `Receiving ${p}`; speed.textContent = (2.6 + Math.random() * .9).toFixed(1) + 'K/sec'; if (b === o && count) peek($('.door canvas')); if (k < 14) await wait(85); if (me !== turn) return; }
  await wait(600); if (me !== turn) return;
  what.textContent = 'Document: Done'; speed.textContent = '';
}
// Flying through stars, behind the page and in the corner of the toolbar
function warp() {
  const c = $('#stars'), g = c.getContext('2d'), th = $('.throb'), q = th.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = Array.from({ length: 150 }, () => [Math.random() - .5, Math.random() - .5, Math.random()]); let last = 0;
  const frame = t => {
    if (!c.isConnected) return; stars = requestAnimationFrame(frame); if (t - last < 33) return; last = t;
    const v = c.parentNode, W = v.clientWidth, H = v.clientHeight; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.height = H + 'px'; c.style.marginBottom = -H + 'px'; }
    if (getComputedStyle(c).visibility === 'visible') {
    g.fillStyle = '#03031a'; g.fillRect(0, 0, W, H); } q.fillStyle = '#071033'; q.fillRect(0, 0, 40, 38);
    S.forEach((s, i) => { s[2] -= .004; if (s[2] < .04) s[2] = 1; const r = (1 - s[2]) * 2.4 + .4; g.fillStyle = `rgba(210,225,255,${1 - s[2] * .8})`; g.fillRect(W / 2 + s[0] * W / s[2], H / 2 + s[1] * H / s[2], r, r); if (i < 26) { q.fillStyle = '#fff'; q.fillRect(20 + s[0] * 30 / s[2], 19 + s[1] * 30 / s[2], r * .8, r * .8); } });
    q.fillStyle = '#ffe94a'; q.font = '900 29px Impact, "Arial Black", sans-serif'; q.textAlign = 'center'; q.save(); q.translate(20, 30); q.scale(Math.cos(t / 900), 1); q.fillText('I', 0, 0); q.restore();
    if (still) cancelAnimationFrame(stars);
  };
  stars = requestAnimationFrame(frame);
}

/* The Infinite Corridor, as a screen saver: one ray for every column of the screen */
const MAP = ['####################', '#..................#', '#.####.#######.###.#', '#.#..#.#.....#.#...#', '#.#..#.#.###.#.#.#.#', '#......#.#...#...#.#', '#.####...#.#####.#.#', '#....#.###.....#.#.#', '#.##.#.....###.#.#.#', '#..................#', '####################'].map(r => [...r]);
const solid = (x, y) => MAP[y | 0]?.[x | 0] !== '.';
const ART = ['great-dome', 'stata-center', 'roller-coaster', 'harvard-bridge-bike', 'charles-sailing', 'boston-skyline-night', 'dome-police-car', 'police-chase'];
let tex;
function textures() {
  if (tex) return tex; const T = 128, mk = f => { const c = document.createElement('canvas'); c.width = c.height = T; f(c.getContext('2d')); return c; };
  const wall = g => { g.fillStyle = '#d9d2bd'; g.fillRect(0, 0, T, T); g.fillStyle = '#c9c0a6'; for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 12 + 1, 30, 10); g.fillStyle = '#8c1f33'; g.fillRect(0, 96, T, 5); g.fillStyle = '#a79d83'; g.fillRect(0, 101, T, 27); g.fillStyle = '#5b5343'; g.fillRect(0, 122, T, 6); };
  tex = [mk(wall), mk(g => { wall(g); g.fillStyle = '#5b3a20'; g.fillRect(30, 18, 68, 110); g.fillStyle = '#8a5c34'; g.fillRect(35, 23, 58, 105); g.fillStyle = '#bfe3ee'; g.fillRect(44, 32, 40, 34); g.fillStyle = '#e2c04a'; g.fillRect(84, 76, 6, 6); g.fillStyle = '#222'; g.font = '700 13px sans-serif'; g.fillText('10-250', 42, 84); })];
  ART.forEach((n, i) => { const c = mk(wall), im = new Image(); tex.push(c); im.onload = () => { const g = c.getContext('2d'); g.fillStyle = '#3a2410'; g.fillRect(6, 14, 116, 76); g.drawImage(im, im.width * .12, 0, im.width * .76, im.height, 11, 19, 106, 66); }; im.src = `./images/projects/infinite-corridor/${n}-960.jpg`; });
  return tex;
}
function draw(g, W, H, px, py, dir) {
  const t = textures(), F = .62, A = W / H, mid = H / 2;
  let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#f2efe2'); q.addColorStop(.5, '#4b473c'); q.addColorStop(.5, '#2e2317'); q.addColorStop(1, '#b08a58'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const c = Math.cos(dir), s = Math.sin(dir), P = F * Math.min(1, Math.max(.55, A / 1.5));
  for (let d = .5; d < 14; d += .5) { const y = H * .62 / (d + (px * c + py * s) * -1 % .5 + .5); g.fillStyle = `rgba(0,0,0,${.18 / d})`; g.fillRect(0, mid + y, W, Math.max(1, 3 / d)); g.fillStyle = `rgba(255,255,255,${.5 / d})`; g.fillRect(W * (.5 - .16 / d), mid - y, W * .32 / d, Math.max(1, 5 / d)); }
  for (let x = 0; x < W; x++) {
    const k = (2 * x / W - 1) * P, rx = c - s * k, ry = s + c * k, ax = Math.abs(1 / rx), ay = Math.abs(1 / ry); let mx = px | 0, my = py | 0, side = 0, n = 0;
    const sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1; let dx = (rx < 0 ? px - mx : mx + 1 - px) * ax, dy = (ry < 0 ? py - my : my + 1 - py) * ay;
    do { if (dx < dy) { dx += ax; mx += sx; side = 0; } else { dy += ay; my += sy; side = 1; } } while (!solid(mx, my) && ++n < 40);
    const d = Math.max(.05, side ? dy - ay : dx - ax), h = H * .62 * 2 / d * .8; let u = side ? px + d * rx : py + d * ry; u -= Math.floor(u); if (side ? ry < 0 : rx > 0) u = 1 - u; if (side ? ry > 0 : rx < 0) { /* keep pictures the right way round */ } 
    const id = (mx * 7 + my * 13 + side * 5 + (sx > 0) * 3 + (sy > 0) * 2), im = t[id % 3 === 0 ? 0 : id % 7 === 1 ? 1 : 2 + id % ART.length];
    g.drawImage(im, Math.min(127, (1 - u) * 128 | 0), 0, 1, 128, x, mid - h / 2, 1, h);
    const a = Math.min(.82, d * .075 + side * .1); g.fillStyle = `rgba(20,16,8,${a})`; g.fillRect(x, mid - h / 2 - 1, 1, h + 2);
  }
}
function peek(c) { const g = c.getContext('2d'), paint = () => c.isConnected && draw(g, 160, 90, 4.3, 1.5, .12); paint(); setTimeout(paint, 900); setTimeout(paint, 2500); }
let walking = 0;
function maze() {
  const me = ++walking, box = document.createElement('div'); box.id = 'maze'; box.innerHTML = '<canvas></canvas><button type="button" class="up" aria-label="Close the corridor">X</button><p>Hold left, right or the middle to walk. Or just watch.</p>';
  screen.append(box); const c = $('canvas', box), g = c.getContext('2d'); let px = 1.5, py = 1.5, dir = 0, goal = 0, last = performance.now(), manual = 0, held = new Set(), touch = null, tx = 2.5, ty = 1.5;
  const close = () => { ++walking; box.remove(); removeEventListener('keydown', key); removeEventListener('keyup', key); idle(); $('.view')?.focus({ preventScroll: true }); };
  const key = e => { if (e.type === 'keydown' && e.key === 'Escape') return close(); if (!/^Arrow|^[wasd]$/.test(e.key)) return; e.preventDefault(); const k = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' }[e.key] || e.key; e.type === 'keydown' ? held.add(k) : held.delete(k); };
  addEventListener('keydown', key); addEventListener('keyup', key); $('button', box).onclick = close; $('button', box).focus({ preventScroll: true });
  const press = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; touch = x < .3 ? 'ArrowLeft' : x > .7 ? 'ArrowRight' : 'ArrowUp'; };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); press(e); }; c.onpointermove = e => touch && press(e); c.onpointerup = c.onpointercancel = () => touch = null;
  setTimeout(() => { const p = $('p', box); if (p) p.style.opacity = 0; }, 6000);
  const pick = () => { // where the screen saver walks next
    const h = Math.round(dir / (Math.PI / 2)), x = px | 0, y = py | 0, can = [0, 1, -1].filter(t => { const a = (h + t) * Math.PI / 2; return !solid(x + Math.round(Math.cos(a)), y + Math.round(Math.sin(a))); });
    const t = can.length ? (can.includes(0) && Math.random() < .55 ? 0 : can[Math.random() * can.length | 0]) : 2; goal = (h + t) * Math.PI / 2; tx = x + .5 + Math.round(Math.cos(goal)); ty = y + .5 + Math.round(Math.sin(goal));
  };
  const step = t => {
    if (me !== walking || !box.isConnected) return; requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000); last = t;
    const W = Math.min(360, Math.round(box.clientWidth * .75)), H = Math.round(W * box.clientHeight / box.clientWidth); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const on = k => held.has(k) || touch === k;
    if (held.size || touch) { manual = t; if (on('ArrowLeft')) dir -= dt * 2.1; if (on('ArrowRight')) dir += dt * 2.1; const v = (on('ArrowUp') - on('ArrowDown')) * dt * 2.2, nx = px + Math.cos(dir) * v, ny = py + Math.sin(dir) * v, m = .22; if (!solid(nx + Math.sign(nx - px) * m, py)) px = nx; if (!solid(px, ny + Math.sign(ny - py) * m)) py = ny; tx = null; }
    else if (!manual || t - manual > 5000) { if (tx === null) { tx = (px | 0) + .5; ty = (py | 0) + .5; goal = Math.atan2(ty - py, tx - px); if (Math.hypot(tx - px, ty - py) < .1) goal = Math.round(dir / 1.5708) * 1.5708; manual = 0; }
      let a = goal - dir; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > .02) dir += Math.sign(a) * Math.min(Math.abs(a), dt * 2.4); else { const d = Math.hypot(tx - px, ty - py), v = Math.min(d, dt * 1.35); if (d < .01) { px = tx; py = ty; dir = Math.round(dir / 1.5708) * Math.PI / 2; pick(); } else { px += (tx - px) / d * v; py += (ty - py) / d * v; } } }
    draw(g, W, H, px, py, dir);
  };
  requestAnimationFrame(step);
}
let rest; function idle() { clearTimeout(rest); if (body.dataset.state === 'on') rest = setTimeout(() => { if (!$('#maze') && !document.hidden) maze(); }, 90000); }
['pointerdown', 'keydown', 'wheel'].forEach(n => addEventListener(n, idle, { passive: true })); addEventListener('scroll', idle, { passive: true, capture: true });

/* A little tune, the way a home page had one. It plays only when asked */
let tune;
function song(stop) {
  const was = tune; clearInterval(tune); tune = 0; if (was || stop) { hush(); const b = $('[data-do=Music]'); if (b) b.style.background = ''; return; }
  if (!audio()) return; $('[data-do=Music]').style.background = '#ffe55c';
  const n = m => 440 * 2 ** ((m - 69) / 12), B = .21, chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], lead = [76, 0, 74, 72, 0, 72, 74, 76, 77, 0, 76, 72, 69, 0, 72, 0, 79, 0, 76, 74, 72, 0, 74, 76, 74, 0, 71, 67, 71, 0, 74, 0];
  const bar = () => { live = live.slice(-60); for (let i = 0; i < 32; i++) { const ch = chords[i >> 3]; tones([n(ch[i % 3] + 12)], i * B, B * .8, .035, 'triangle'); if (i % 4 === 0) tones([n(ch[0] - 12)], i * B, B * 3, .1, 'triangle'); if (lead[i]) tones([n(lead[i])], i * B, B * (lead[i + 1] ? .9 : 1.8), .035, 'square'); if (i % 4 === 2) hiss(i * B, .03, 6000, 1, .12); } };
  bar(); tune = setInterval(bar, 32 * B * 1000);
}

$('#modem').onclick = dial;
$('#power').onclick = async () => {
  if (body.dataset.state !== 'on') return; ++run; ++turn; ++walking; clearTimeout(rest); song(true); hush(); tones([220, 180], 0, .2, .1); screen.replaceChildren(); body.dataset.state = 'dial'; await wait(250); await move('desk'); body.dataset.state = 'off'; $('#modem').focus({ preventScroll: true });
};
})();
