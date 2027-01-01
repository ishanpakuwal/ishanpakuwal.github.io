// The Time Machine: turn the dial to a year, look through the window, and go there.
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NOW = new Date().getFullYear(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STOPS = [{ era: '1984', year: 1984, href: './classic.html', say: 'Travel to 1984' }, { era: '1997', year: 1997, href: './nineties.html', say: 'Travel to 1997' }, { era: 'today', year: NOW, href: './index.html', say: 'Back to today' }];
// One more stop, which the dial only warns about: keep turning past 1984
const DEEP = 3, FAR = -67e6; STOPS[DEEP] = { era: '67m', year: FAR, href: './cretaceous.html', say: 'Travel to ?????? BC' };
const angleOf = n => n === DEEP ? -150 : (n - 1) * 60;
// Where each part sits in the picture, as fractions of it (written by the script that rendered the console)
const SHOTS = { tall: {"w": 1170, "h": 2340, "view": [0.09799, 0.12199, 0.90201, 0.33807], "count": [0.2594, 0.3666, 0.7406, 0.42926], "knob": [0.4127, 0.52084, 0.5873, 0.60814], "grip": [0.38658, 0.50348, 0.61342, 0.6169], "go": [0.24747, 0.64015, 0.75253, 0.69066], "quote": [0.08448, 0.7031, 0.91552, 0.89834], "plate": [0.05, 0.08, 0.95, 0.92], "stops": [[0.185, 0.532], [0.5, 0.4625], [0.815, 0.532], [0.363, 0.615]], "marks": [0.5, 0.556, 0.1119]}, wide: {"w": 2640, "h": 1320, "view": [0.18479, 0.12334, 0.5868, 0.72636], "count": [0.63215, 0.18911, 0.80531, 0.29392], "knob": [0.6926, 0.47097, 0.75496, 0.59569], "grip": [0.68044, 0.44557, 0.76145, 0.6076], "go": [0.63774, 0.67264, 0.80303, 0.75069], "quote": [0.19735, 0.78735, 0.80265, 0.91478], "plate": [0.16364, 0.06364, 0.83636, 0.93636], "stops": [[0.6385, 0.5], [0.7182, 0.3482], [0.7982, 0.5], [0.6765, 0.6115]], "marks": [0.7181, 0.5196, 0.0399]} };
const room = $('#room'), stage = $('#stage'), dial = $('#dial'), hand = $('#dial i'), stops = $$('.stop'), count = $('#count'), cv = $('#window canvas'), g = cv.getContext('2d');
count.insertAdjacentHTML('beforeend', `<div aria-hidden="true"><ol>${[...'01234567890'].map(n => `<li>${n}</li>`).join('')}</ol></div>`.repeat(4)); const reels = $$('#count ol');

let box;
function layout() {
  if (!stage.isConnected) return;
  const W = room.clientWidth, H = room.clientHeight, tall = matchMedia('(max-aspect-ratio: 4/5)').matches, S = tall ? SHOTS.tall : SHOTS.wide, p = S.plate;
  // Fill the window, but never lose an edge of the metal plate
  const low = !tall && H < 480, across = W / S.w / (p[2] - p[0] + .02); room.style.overflowY = low ? 'auto' : ''; // a phone on its side scrolls
  const k = low ? across : Math.min(Math.max(W / S.w, H / S.h), across, H / S.h / (p[3] - p[1] + .016)), w = S.w * k, h = S.h * k;
  box = { x: (W - w) / 2, y: low ? 8 - p[1] * h : (H - h) / 2, w, h, view: S.view, W, H }; stage.className = stage.className.replace(/tall|wide/g, '') + (tall ? ' tall' : ' wide');
  Object.assign(stage.style, { left: box.x + 'px', top: box.y + 'px', width: w + 'px', height: h + 'px' }); stage.style.setProperty('--u', (tall ? w : w / 2.2) + 'px');
  const put = (el, r) => Object.assign(el.style, { left: r[0] * w + 'px', top: r[1] * h + 'px', width: (r[2] - r[0]) * w + 'px', height: (r[3] - r[1]) * h + 'px' });
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = (S.view[2] - S.view[0]) * w * dpr; cv.height = (S.view[3] - S.view[1]) * h * dpr;
  put($('#window'), S.view); put(count, S.count); put(dial, S.knob); const [mx, my, mr] = S.marks, r = mr * 1.5; put($('#marks'), [mx - r, my - r * w / h, mx + r, my + r * w / h]); // the rest of the scale, past the painted part
  put($('#go'), S.go); put($('#words'), S.quote);
  const words = $('#words'), space = (S.quote[3] - S.quote[1]) * h * .9; for (let f = 1.06; f > .6; f -= .03) { words.style.setProperty('--fit', f); if ([...words.children].reduce((t, c) => t + c.offsetHeight + parseFloat(getComputedStyle(c).marginTop), 0) <= space) break; } // the words always fit their plate
  stops.forEach((s, i) => { s.style.left = S.stops[i][0] * w + 'px'; s.style.top = S.stops[i][1] * h + 'px'; });
}
addEventListener('resize', layout);

/* Sound: the clicks of the dial, and a rush of air */
let ac;
const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; } catch { return null; } };
function click(f = 1900, v = .12) { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime; o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 5, t + .025); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + .03); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + .04); }
function whoosh(len, back, v = .3) { if (!ac) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(back ? 1500 : 200, t); f.frequency.exponentialRampToValueAtTime(back ? 180 : 1700, t + len); a.gain.setValueAtTime(.001, t); a.gain.linearRampToValueAtTime(v, t + len * .5); a.gain.linearRampToValueAtTime(.001, t + len); s.connect(f).connect(a).connect(ac.destination); s.start(); }

/* The year counter rolls like the one in a car. It was only built for four digits */
$$('#count div').forEach((d, i) => { const b = document.createElement('b'); b.textContent = ['6', '7', 'M', 'BC'][i]; d.append(b); });
function show(y) {
  count.classList.toggle('far', y <= FAR); if (y < 0) y = y <= FAR ? 0 : -y % 9999;
  let carry = y % 1; for (let i = 3, n = Math.floor(y); i >= 0; i--, n = Math.floor(n / 10)) { const d = n % 10; reels[i].style.transform = `translateY(${-(d + carry) * 100}%)`; if (d !== 9) carry = 0; } }

let at = 2, year = NOW, angle = 60, trip = 0, leaving = false;
const turnTo = a => hand.style.transform = `rotate(${angle = a}deg)`;
// The window shows only the tunnel between years. Each era stays hidden until Travel locks the year in
const DRIFT = .035;
let pace = DRIFT, want = DRIFT, phase = 0, seen = 0, glow = 0, drawn = 0;
function tunnel(t) {
  if (!stage.isConnected) return; if (!still) requestAnimationFrame(tunnel); const dt = Math.min(.05, (t - seen) / 1000); seen = t; pace += (want - pace) * Math.min(1, dt * 7); phase += pace * dt; const fast = Math.min(1, Math.abs(pace)); glow += ((fast > .25 ? 1 : 0) - glow) * Math.min(1, dt * 8);
  if (fast < .1 && t - drawn < 32) return; drawn = t; // half the frames when it only drifts
  const W = cv.width, H = cv.height, u = W / 320; g.globalAlpha = 1; g.fillStyle = `rgba(8,6,10,${1 - fast * .6})`; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, W * .5); q.addColorStop(0, `rgba(255,190,110,${.1 + fast * .1})`); q.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = q; g.fillRect(-W / 2, -H / 2, W, H); g.lineCap = 'round';
  for (let i = 0; i < 150; i++) { let z = (Math.abs(Math.sin(i * 12.9898) * 43758.5453) + phase) % 1; if (z < 0) z++; const n = i * 2.39996, d = z * z * W * .75, l = (d * .25 + u) * fast + u * .5, c = Math.cos(n), v = Math.sin(n) * .75; g.strokeStyle = `rgba(255,${195 + i % 3 * 25},${125 + i % 4 * 38},${Math.min(1, z * 1.8) * (.8 + fast * .2)})`; g.lineWidth = (.7 + z * (1.5 + fast)) * u; g.beginPath(); g.moveTo(c * d, v * d); g.lineTo(c * (d + l), v * (d + l)); g.stroke(); }
  if (glow > .02) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe2b0'; for (let i = 0; i < 4; i++) { let z = (i / 4 + phase * .75) % 1; if (z < 0) z++; g.globalAlpha = Math.sin(z * Math.PI) * .9 * glow; g.font = `700 ${(8 + z * z * 130) * u * (year < 0 ? .45 : 1)}px Georgia, serif`; g.fillText(year < 0 ? Math.round(-year).toLocaleString('en-US') + ' BC' : Math.round(year), 0, 0); } }
  g.restore();
}
function set(n) {
  const s = STOPS[n]; at = n; stops.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); });
  dial.setAttribute('aria-valuenow', n === DEEP ? 0 : n); dial.setAttribute('aria-valuetext', n === DEEP ? 'NO' : s.era === 'today' ? 'Today' : s.era); if (n === DEEP) fetchAhead(); $('#go').href = s.href; $('#go').textContent = s.say; $('#go').classList.toggle('unsure', n === DEEP);
}
const settle = () => { want = DRIFT; $('#count .sr').textContent = at === DEEP ? 'NO! The knob went too far back. 67 million BC locked.' : STOPS[at].year; };
const reveal = on => $$('#window img').forEach(i => i.classList.toggle('on', on && i.dataset.era === STOPS[at].era));
function travel(n) {
  if (leaving) return; const me = ++trip, from = year, a0 = angle, a1 = angleOf(n), to = STOPS[n].year, back = to < from, slip = n === DEEP && from !== to, T = still ? 0 : slip ? 3000 : from === to ? 250 : 700 + Math.min(to === FAR || from === FAR ? 1700 : 900, Math.abs(to - from) * 32), t0 = performance.now(); set(n); document.body.classList.remove('slipping'); if (slip) { say('The knob went too far back', 'NO!'); speak('no', .1); if (T) { document.body.classList.add('slipping'); strain(T / 1000); } } else if (n !== DEEP) say(''); let next = 0;
  if (T > 300) { document.body.classList.add('travelling'); want = back ? -1.5 : 1.5; whoosh(T / 1000, back && !slip, slip ? .1 : .3); } let tick = Math.round(from);
  const step = t => {
    if (me !== trip) return; const k = T ? Math.min(1, Math.max(0, t - t0) / T) : 1, e = slip ? k ** 1.7 : k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; year = between(from, to, e); show(year); turnTo(a0 + (a1 - a0) * Math.min(1, e * (slip ? 1 : 1.15)) + (slip ? Math.sin(t * .09) * 2.2 * k : 0));
    if (slip) { if (t - t0 > next) { next = t - t0 + 230 - 205 * k; click(1100 + k * 1500, .1 + k * .12); } want = -.7 - k * 2; } else if (Math.round(year) !== tick) { tick = Math.round(year); click(); }
    if (k > .8 && !slip) want = DRIFT; if (k < 1) return requestAnimationFrame(step); year = to; show(year); turnTo(a1); settle(); document.body.classList.remove('travelling', 'slipping'); if (slip) { clunk(); document.body.classList.add('locked'); setTimeout(() => document.body.classList.remove('locked'), 500); setTimeout(() => { if (me === trip) { say('67 million BC locked'); speak('locked', .5); } }, still ? 2900 : 0); } else click(700, .25);
    if (n === DEEP) setTimeout(() => pressItself(me), (slip ? ac && ac.state === 'running' ? 3400 : 2000 : 800) + (slip && still ? 2900 : 0));
  };
  step(t0);
}
// From NO there is no asking: once the machine has had its say, the button goes down on its own. Turning the dial first calls it off
function pressItself(me) {
  if (me !== trip || leaving || grab) return; const go = $('#go'); go.classList.add('pressed'); click(260, .5);
  setTimeout(() => { go.classList.remove('pressed'); if (me === trip && !grab) leave(); }, 420);
}
stops.forEach((b, i) => b.onclick = () => { audio(); travel(i); });
dial.onkeydown = e => { const up = at === DEEP ? 0 : Math.min(2, at + 1), down = at === DEEP || at === 0 ? DEEP : at - 1, n = { ArrowRight: up, ArrowUp: up, ArrowLeft: down, ArrowDown: down, Home: 0, End: 2 }[e.key]; if (n === undefined) return; e.preventDefault(); audio(); if (n !== at) travel(n); };
let grab = null;
const aim = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI; };
dial.onpointerdown = e => { audio(); dial.setPointerCapture(e.pointerId); grab = { a: aim(e), turned: 0, from: angle, moved: 0, deep: at === DEEP }; };
dial.onpointermove = e => { if (!grab) return; const now = aim(e); let d = now - grab.a; d -= Math.round(d / 360) * 360; grab.a = now; d = grab.turned += d; grab.moved = Math.max(grab.moved, Math.abs(d)); if (grab.moved < 4) return; ++trip; document.body.classList.remove('travelling'); const a = Math.max(-154, Math.min(66, grab.from + d)); if (a < -66) return deeper(a); const p = Math.max(0, Math.min(2, a / 60 + 1)), i = Math.min(1, Math.floor(p)), y = STOPS[i].year + (STOPS[i + 1].year - STOPS[i].year) * (p - i); if (Math.round(y) !== Math.round(year)) click(); if (Math.abs(y - year) > .01) want = y < year ? -.9 : .9; year = y; turnTo(a); show(year); const n = Math.round(p); if (n !== at) set(n); };
addEventListener('touchend', () => audio(), { passive: true });
dial.onpointerup = dial.onpointercancel = () => { if (!grab) return; const tap = grab.moved < 4; if (!tap && !grab.deep && angle < -77) { grab = null; audio(); return travel(DEEP); } if (grab.deep && at === DEEP) year = FAR; grab = null; travel(tap ? (at === DEEP ? 0 : (at + 1) % 3) : at); };

// Past the last mark the years run away: 1984 back to zero, then faster and faster to 67 million
const LOG = Math.log(67e6), depth = y => y >= 0 ? .25 * (1 - y / 1984) : .25 + .75 * Math.log(1 - y) / LOG, yearAt = q => q <= .25 ? 1984 * (1 - q / .25) : 1 - Math.exp((q - .25) / .75 * LOG);
const between = (a, b, k) => k >= 1 ? b : a < 0 || b < 0 ? yearAt(depth(a) + (depth(b) - depth(a)) * k) : a + (b - a) * k;
// The dial gives a little past 1984, then slips out of your hand. Phones allow sound only once a finger lifts, so there it waits for that
function deeper(a) {
  if (grab.deep) { const k = Math.min(1, (-a - 66) / 84), n = a < -108 ? DEEP : 0; if (Math.abs(a - angle) > 1.5) click(900, .2); year = between(1984, FAR, k); want = .9; turnTo(a); show(year); say(''); if (at !== n) set(n); return; } // winding back out of it
  a = Math.max(-86, a); if (Math.abs(a - angle) > 1.5) click(900, .2); want = -.9; year = yearAt((-a - 66) / 300); turnTo(a + Math.sin(a * 9)); show(year); if (at !== 0) set(0); if (a < -80 && (!ac || ac.state === 'running')) { grab = null; travel(DEEP); } }
const says = $('#says'), say = (t, loud = '') => { says.textContent = t; if (loud) says.insertAdjacentHTML('afterbegin', `<b>${loud}</b>`); says.classList.toggle('on', !!t); if (!t && voice) { voice.stop(); voice = null; } };
// The machine's own voice, two short recordings
const lines = {}; let voice = null; for (const n of ['no', 'locked']) lines[n] = fetch(`./timemachine/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
async function speak(n, wait) {
  if (!ac) return; const t0 = ac.currentTime + wait, me = trip; let b = await lines[n]; if (b instanceof ArrayBuffer) b = await (lines[n] = ac.decodeAudioData(b).catch(() => null)); if (!b || me !== trip || ac.currentTime - t0 > .6) return;
  if (voice) voice.stop(); voice = ac.createBufferSource(); voice.buffer = b; voice.connect(ac.destination); voice.start(Math.max(t0, ac.currentTime));
}
function strain(len) { // a spring being wound too tight
  if (!ac) return; const t = ac.currentTime, f = ac.createBiquadFilter(), g = ac.createGain(), w = ac.createGain(), m = ac.createOscillator(), mg = ac.createGain(); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(1900, t + len); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.06, t + len * .9); g.gain.linearRampToValueAtTime(.001, t + len);
  m.type = 'triangle'; m.frequency.setValueAtTime(7, t); m.frequency.exponentialRampToValueAtTime(46, t + len); mg.gain.value = .5; w.gain.value = .5; m.connect(mg).connect(w.gain); m.start(t); m.stop(t + len); for (const k of [1, 1.013, 1.5]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(52 * k, t); o.frequency.exponentialRampToValueAtTime(196 * k, t + len); o.connect(w); o.start(t); o.stop(t + len); } w.connect(f).connect(g).connect(ac.destination);
}
function clunk() { // and the bolt dropping home
  if (!ac) return; const t = ac.currentTime, hit = (at, f0, f1, v, len, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + len); g.gain.setValueAtTime(.001, t + at); g.gain.linearRampToValueAtTime(v, t + at + .004); g.gain.exponentialRampToValueAtTime(.001, t + at + len); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + len); };
  hit(0, 130, 34, .9, .5); hit(0, 420, 300, .16, .22, 'square'); hit(0, 1370, 1340, .07, .7); hit(0, 2210, 2190, .04, .5); hit(.13, 95, 40, .45, .25); hit(.13, 880, 860, .06, .3);
  const n = ac.sampleRate * 2.6 | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); let p = 0; for (let i = 0; i < n; i++) { const k = i / n, h = 46 + 34 * Math.sin(Math.PI * Math.min(1, k * 1.5)); p += h / ac.sampleRate; d[i] = Math.tanh(4 * ((p % 1) * 2 - 1 + (Math.random() - .5) * .9)) * (.6 + .4 * Math.sin(i / ac.sampleRate * 140)) * Math.sin(Math.PI * k); } s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 340; g.gain.value = .20; s.connect(f).connect(g).connect(ac.destination); s.start(t + 3.4); // something very far away answers
}
let ahead = false;
function fetchAhead() { // the valley is big, so start loading it as soon as someone finds it
  if (ahead) return; ahead = true; $('#window [data-era="67m"]').src = './timemachine/67m.jpg';
  for (const f of ['three.min.js', 'plants.webp', ...['rex', 'trike', 'edmo', 'alamo', 'quetz'].flatMap(n => [n + '.bin', n + '.webp', n + '-n.webp'])]) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = './cretaceous/' + f; document.head.append(l); }
}

/* Going there: into the window, and out the other side */
$('#go').onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); leave(); };
$('#window').onclick = leave;
function leave() {
  if (leaving) return; const stop = STOPS[at], href = stop.href; leaving = true; ++trip; year = stop.year; show(year); turnTo(angleOf(at)); settle(); audio();
  if (still) return arrive(href);
  document.body.classList.add('travelling'); say(''); click(500, .3); whoosh(1.7, at !== 2); want = at !== 2 ? -2.2 : 2.2;
  const v = box.view, w = (v[2] - v[0]) * box.w, h = (v[3] - v[1]) * box.h, s = Math.max(box.W / w, box.H / h) * 1.15, cx = (v[0] + v[2]) / 2 * box.w, cy = (v[1] + v[3]) / 2 * box.h;
  setTimeout(() => reveal(true), 800);
  setTimeout(() => { stage.classList.add('leaving'); stage.style.transform = `translate(${box.W / 2 - box.x - cx * s}px, ${box.H / 2 - box.y - cy * s}px) scale(${s})`; }, 1250);
  setTimeout(() => arrive(href), 2230);
}
// A phone lets only the page you touched make sound. So the valley opens inside this page, and the sound you started with the knob carries on there
async function arrive(href) {
  if (at !== DEEP) { location.href = href; return; }
  try {
    const url = f => new URL(f, location.href).href, main = url('./cretaceous/main.js'), r = await fetch(href); if (!r.ok) throw 0;
    const page = new DOMParser().parseFromString(await r.text(), 'text/html'), css = document.createElement('link'), old = document.querySelector('link[href$="timemachine.css"]'); page.querySelectorAll('script, noscript').forEach(e => e.remove());
    css.rel = 'stylesheet'; css.href = url('./cretaceous/cretaceous.css'); await new Promise((ok, no) => { css.onload = ok; css.onerror = no; document.head.append(css); });
    window.timeMachineAudio = ac; document.body.className = ''; document.body.replaceChildren(...page.body.children); old.remove(); document.title = page.title;
    try { history.pushState(null, '', href); addEventListener('popstate', () => location.reload()); } catch { /* the address can stay as it was */ }
    await import(main);
  } catch { location.href = href; }
}
addEventListener('pageshow', e => { if (!e.persisted || !stage.isConnected) return; leaving = false; want = DRIFT; reveal(false); document.body.classList.remove('travelling'); stage.classList.remove('leaving'); stage.style.transform = ''; if (at === DEEP) travel(0); });

layout(); show(year); turnTo(60); set(2); settle(); tunnel(performance.now());
setTimeout(() => { if (!trip && !leaving) travel(0); }, still ? 0 : 900);
})();
