// The Time Machine: turn the dial to a year, look through the window, and go there.
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NOW = new Date().getFullYear(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STOPS = [{ era: '1984', year: 1984, href: './classic.html', say: 'Travel to 1984' }, { era: '1997', year: 1997, href: './nineties.html', say: 'Travel to 1997' }, { era: 'today', year: NOW, href: './index.html', say: 'Back to today' }];
// Where each part sits in the picture, as fractions of it (written by the script that rendered the console)
const SHOTS = { tall: {"w": 1170, "h": 2340, "view": [0.09799, 0.12199, 0.90201, 0.33807], "count": [0.2594, 0.3666, 0.7406, 0.42926], "knob": [0.4127, 0.52084, 0.5873, 0.60814], "grip": [0.38658, 0.50348, 0.61342, 0.6169], "go": [0.24747, 0.64015, 0.75253, 0.69066], "quote": [0.08448, 0.7031, 0.91552, 0.89834], "plate": [0.05, 0.08, 0.95, 0.92], "stops": [[0.185, 0.532], [0.5, 0.4625], [0.815, 0.532]]}, wide: {"w": 2640, "h": 1320, "view": [0.18479, 0.12334, 0.5868, 0.72636], "count": [0.63215, 0.18911, 0.80531, 0.29392], "knob": [0.6926, 0.47097, 0.75496, 0.59569], "grip": [0.68044, 0.44557, 0.76145, 0.6076], "go": [0.63774, 0.67264, 0.80303, 0.75069], "quote": [0.19735, 0.78735, 0.80265, 0.91478], "plate": [0.16364, 0.06364, 0.83636, 0.93636], "stops": [[0.6385, 0.5], [0.7182, 0.3482], [0.7982, 0.5]]} };
const room = $('#room'), stage = $('#stage'), dial = $('#dial'), hand = $('#dial i'), stops = $$('.stop'), count = $('#count'), cv = $('#window canvas'), g = cv.getContext('2d');
count.insertAdjacentHTML('beforeend', `<div aria-hidden="true"><ol>${[...'01234567890'].map(n => `<li>${n}</li>`).join('')}</ol></div>`.repeat(4)); const reels = $$('#count ol');

let box;
function layout() {
  const W = room.clientWidth, H = room.clientHeight, tall = matchMedia('(max-aspect-ratio: 4/5)').matches, S = tall ? SHOTS.tall : SHOTS.wide, p = S.plate;
  // Fill the window, but never lose an edge of the metal plate
  const low = !tall && H < 480, across = W / S.w / (p[2] - p[0] + .02); room.style.overflowY = low ? 'auto' : ''; // a phone on its side scrolls
  const k = low ? across : Math.min(Math.max(W / S.w, H / S.h), across, H / S.h / (p[3] - p[1] + .016)), w = S.w * k, h = S.h * k;
  box = { x: (W - w) / 2, y: low ? 8 - p[1] * h : (H - h) / 2, w, h, view: S.view, W, H }; stage.className = stage.className.replace(/tall|wide/g, '') + (tall ? ' tall' : ' wide');
  Object.assign(stage.style, { left: box.x + 'px', top: box.y + 'px', width: w + 'px', height: h + 'px' }); stage.style.setProperty('--u', (tall ? w : w / 2.2) + 'px');
  const put = (el, r) => Object.assign(el.style, { left: r[0] * w + 'px', top: r[1] * h + 'px', width: (r[2] - r[0]) * w + 'px', height: (r[3] - r[1]) * h + 'px' });
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = (S.view[2] - S.view[0]) * w * dpr; cv.height = (S.view[3] - S.view[1]) * h * dpr;
  put($('#window'), S.view); put(count, S.count); put(dial, S.knob); put($('#go'), S.go); put($('#words'), S.quote);
  const words = $('#words'), space = (S.quote[3] - S.quote[1]) * h * .9; for (let f = 1.06; f > .6; f -= .03) { words.style.setProperty('--fit', f); if ([...words.children].reduce((t, c) => t + c.offsetHeight + parseFloat(getComputedStyle(c).marginTop), 0) <= space) break; } // the words always fit their plate
  stops.forEach((s, i) => { s.style.left = S.stops[i][0] * w + 'px'; s.style.top = S.stops[i][1] * h + 'px'; });
}
addEventListener('resize', layout);

/* Sound: the clicks of the dial, and a rush of air */
let ac;
const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; } catch { return null; } };
function click(f = 1900, v = .12) { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime; o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 5, t + .025); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + .03); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + .04); }
function whoosh(len, back) { if (!ac) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(back ? 1500 : 200, t); f.frequency.exponentialRampToValueAtTime(back ? 180 : 1700, t + len); a.gain.setValueAtTime(.001, t); a.gain.linearRampToValueAtTime(.3, t + len * .5); a.gain.linearRampToValueAtTime(.001, t + len); s.connect(f).connect(a).connect(ac.destination); s.start(); }

/* The year counter rolls like the one in a car */
function show(y) { let carry = y % 1; for (let i = 3, n = Math.floor(y); i >= 0; i--, n = Math.floor(n / 10)) { const d = n % 10; reels[i].style.transform = `translateY(${-(d + carry) * 100}%)`; if (d !== 9) carry = 0; } }

let at = 2, year = NOW, angle = 60, trip = 0, leaving = false;
const turnTo = a => hand.style.transform = `rotate(${angle = a}deg)`;
// The window shows only the tunnel between years. Each era stays hidden until Travel locks the year in
const DRIFT = .035;
let pace = DRIFT, want = DRIFT, phase = 0, seen = 0, glow = 0, drawn = 0;
function tunnel(t) {
  if (!still) requestAnimationFrame(tunnel); const dt = Math.min(.05, (t - seen) / 1000); seen = t; pace += (want - pace) * Math.min(1, dt * 7); phase += pace * dt; const fast = Math.min(1, Math.abs(pace)); glow += ((fast > .25 ? 1 : 0) - glow) * Math.min(1, dt * 8);
  if (fast < .1 && t - drawn < 32) return; drawn = t; // half the frames when it only drifts
  const W = cv.width, H = cv.height, u = W / 320; g.globalAlpha = 1; g.fillStyle = `rgba(8,6,10,${1 - fast * .6})`; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, W * .5); q.addColorStop(0, `rgba(255,190,110,${.1 + fast * .1})`); q.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = q; g.fillRect(-W / 2, -H / 2, W, H); g.lineCap = 'round';
  for (let i = 0; i < 150; i++) { let z = (Math.abs(Math.sin(i * 12.9898) * 43758.5453) + phase) % 1; if (z < 0) z++; const n = i * 2.39996, d = z * z * W * .75, l = (d * .25 + u) * fast + u * .5, c = Math.cos(n), v = Math.sin(n) * .75; g.strokeStyle = `rgba(255,${195 + i % 3 * 25},${125 + i % 4 * 38},${Math.min(1, z * 1.8) * (.8 + fast * .2)})`; g.lineWidth = (.7 + z * (1.5 + fast)) * u; g.beginPath(); g.moveTo(c * d, v * d); g.lineTo(c * (d + l), v * (d + l)); g.stroke(); }
  if (glow > .02) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe2b0'; for (let i = 0; i < 4; i++) { let z = (i / 4 + phase * .75) % 1; if (z < 0) z++; g.globalAlpha = Math.sin(z * Math.PI) * .9 * glow; g.font = `700 ${(8 + z * z * 130) * u}px Georgia, serif`; g.fillText(Math.round(year), 0, 0); } }
  g.restore();
}
function set(n) {
  const s = STOPS[n]; at = n; stops.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); });
  dial.setAttribute('aria-valuenow', n); dial.setAttribute('aria-valuetext', s.era === 'today' ? 'Today' : s.era); $('#go').href = s.href; $('#go').textContent = s.say;
}
const settle = () => { want = DRIFT; $('#count .sr').textContent = STOPS[at].year; };
const reveal = on => $$('#window img').forEach(i => i.classList.toggle('on', on && i.dataset.era === STOPS[at].era));
function travel(n) {
  if (leaving) return; const me = ++trip, from = year, a0 = angle, a1 = (n - 1) * 60, to = STOPS[n].year, back = to < from, T = still ? 0 : from === to ? 250 : 700 + Math.min(900, Math.abs(to - from) * 32), t0 = performance.now(); set(n);
  if (T > 300) { document.body.classList.add('travelling'); want = back ? -1.5 : 1.5; whoosh(T / 1000, back); } let tick = Math.round(from);
  const step = t => {
    if (me !== trip) return; const k = T ? Math.min(1, Math.max(0, t - t0) / T) : 1, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; year = from + (to - from) * e; show(year); turnTo(a0 + (a1 - a0) * Math.min(1, e * 1.15));
    if (Math.round(year) !== tick) { tick = Math.round(year); click(); }
    if (k > .8) want = DRIFT; if (k < 1) return requestAnimationFrame(step); year = to; show(year); turnTo(a1); settle(); click(700, .25); document.body.classList.remove('travelling');
  };
  step(t0);
}
stops.forEach((b, i) => b.onclick = () => { audio(); travel(i); });
dial.onkeydown = e => { const n = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: 2 }[e.key]; if (n === undefined) return; e.preventDefault(); audio(); if (n >= 0 && n < 3) travel(n); };
let grab = null;
const aim = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI; };
dial.onpointerdown = e => { audio(); dial.setPointerCapture(e.pointerId); grab = { a: aim(e), from: angle, moved: 0 }; };
dial.onpointermove = e => { if (!grab) return; let d = aim(e) - grab.a; d -= Math.round(d / 360) * 360; grab.moved = Math.max(grab.moved, Math.abs(d)); if (grab.moved < 4) return; ++trip; document.body.classList.remove('travelling'); const a = Math.max(-66, Math.min(66, grab.from + d)), p = Math.max(0, Math.min(2, a / 60 + 1)), i = Math.min(1, Math.floor(p)), y = STOPS[i].year + (STOPS[i + 1].year - STOPS[i].year) * (p - i); if (Math.round(y) !== Math.round(year)) click(); if (Math.abs(y - year) > .01) want = y < year ? -.9 : .9; year = y; turnTo(a); show(year); const n = Math.round(p); if (n !== at) set(n); };
dial.onpointerup = dial.onpointercancel = () => { if (!grab) return; const tap = grab.moved < 4; grab = null; travel(tap ? (at + 1) % 3 : at); };

/* Going there: into the window, and out the other side */
$('#go').onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); leave(); };
$('#window').onclick = leave;
function leave() {
  if (leaving) return; const stop = STOPS[at], href = stop.href; leaving = true; ++trip; year = stop.year; show(year); turnTo((at - 1) * 60); settle(); audio();
  if (still) { location.href = href; return; }
  document.body.classList.add('travelling'); click(500, .3); whoosh(1.7, at < 2); want = at < 2 ? -2.2 : 2.2;
  const v = box.view, w = (v[2] - v[0]) * box.w, h = (v[3] - v[1]) * box.h, s = Math.max(box.W / w, box.H / h) * 1.15, cx = (v[0] + v[2]) / 2 * box.w, cy = (v[1] + v[3]) / 2 * box.h;
  setTimeout(() => reveal(true), 800);
  setTimeout(() => { stage.classList.add('leaving'); stage.style.transform = `translate(${box.W / 2 - box.x - cx * s}px, ${box.H / 2 - box.y - cy * s}px) scale(${s})`; }, 1250);
  setTimeout(() => location.href = href, 2230);
}
addEventListener('pageshow', e => { if (!e.persisted) return; leaving = false; want = DRIFT; reveal(false); document.body.classList.remove('travelling'); stage.classList.remove('leaving'); stage.style.transform = ''; });

layout(); show(year); turnTo(60); set(2); settle(); tunnel(performance.now());
setTimeout(() => { if (!trip && !leaving) travel(0); }, still ? 0 : 900);
})();
