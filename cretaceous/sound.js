// Every sound is made here, from noise and a few oscillators. Nothing plays until the visitor has touched the page, or the time machine's knob before it.
let ac, out, room, wind; const R = Math.random;
const noise = (len, f) => { const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); f(d, n); return b; };
const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to || out); return g; };
const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
const white = () => white.b ||= noise(3, (d, n) => { for (let i = 0; i < n; i++) d[i] = R() * 2 - 1; });
const src = (b, loop, to) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(to); return s; };
const env = (p, t, ...k) => { p.setValueAtTime(Math.max(k[0][1], .0001), t); for (const [d, v] of k.slice(1)) p.linearRampToValueAtTime(Math.max(v, .0001), t + d); };
const place = (x, to) => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(to); return p; };
export const live = () => ac?.state === 'running';
export function start() {
  try {
    if (ac) return ac.resume(); ac = window.timeMachineAudio || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); out = ac.createGain(); out.gain.value = .9; out.connect(comp);
    const cv = ac.createConvolver(); cv.buffer = (() => { const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (const c of [0, 1]) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += (R() * 2 - 1 - l) * .18; d[i] = l * Math.pow(1 - i / n, 2.6) * 1.6; } } return b; })(); room = gain(.55, cv); cv.connect(out); // the valley answers back
    wind = gain(0); wind.gain.linearRampToValueAtTime(1, ac.currentTime + 3); const a = gain(.10, wind), f = filt('lowpass', 420, .4, a), lfo = ac.createOscillator(), lg = gain(190, f.frequency); lfo.frequency.value = .09; lfo.connect(lg); lfo.start(); src(white(), true, f).start(); const w = gain(.012, wind); src(white(), true, filt('bandpass', 2600, .7, w)).start(0, 1);
    for (const [fr, am, v] of [[4150, 17, .0045], [5230, 23, .0035], [3480, 9.5, .003]]) { const o = ac.createOscillator(), g = gain(0, place(R() * 1.6 - .8, wind)), m = ac.createOscillator(), mg = gain(v, g.gain), s = ac.createOscillator(), sg = gain(v * .5, g.gain); o.frequency.value = fr; m.type = 'square'; m.frequency.value = am; s.frequency.value = .13 + R() * .1; o.connect(g); m.connect(mg); s.connect(sg); o.start(); m.start(); s.start(); }
  } catch { ac = null; }
}
export const hush = (v, s = 2) => wind && (wind.gain.cancelScheduledValues(ac.currentTime), wind.gain.setTargetAtTime(v, ac.currentTime, s / 3));
export function step(v, pan = 0) { if (!live()) return; const t = ac.currentTime, p = place(pan, out), g = gain(0, p), o = ac.createOscillator(); g.connect(room); o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(27, t + .22); env(g.gain, t, [0, 0], [.012, v], [.5, 0]); o.connect(g); o.start(t); o.stop(t + .55); const n = gain(0, p), s = src(white(), false, filt('lowpass', 260, .6, n)); env(n.gain, t, [0, 0], [.01, v * .8], [.22, 0]); s.start(t, R() * 2, .3);
  // the crunch of it, which is the part a phone's small speaker can play
  const c = gain(0, p), q = src(white(), false, filt('bandpass', 520, .7, c)); c.connect(room); env(c.gain, t, [0, 0], [.008, v * 1.5], [.07, v * .5], [.26, 0]); q.start(t, R() * 2, .3); }
// One throat for all of them: a rough buzz and breath, shaped by a moving mouth
function throat({ f, len, v, pan = 0, rasp = 24, breath = .5, mouth = [420, 900, 300], drive = 3, far = .5 }) {
  if (!live()) return; const t = ac.currentTime, p = place(pan, out), g = gain(0, p); g.connect(gain(far * 2, room)); env(g.gain, t, [0, 0], [len * .12, v], [len * .6, v * .85], [len, 0]); const ws = ac.createWaveShaper(), c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * drive); ws.curve = c;
  const low = filt('lowpass', 1500, .5, g), m1 = filt('peaking', mouth[0], 1.4, low), m2 = filt('peaking', mouth[0] * 2.3, 2, m1); m1.gain.value = 13; m2.gain.value = 9; env(m1.frequency, t, [0, mouth[0]], [len * .35, mouth[1]], [len, mouth[2]]); env(m2.frequency, t, [0, mouth[0] * 2.2], [len * .35, mouth[1] * 2.1], [len, mouth[2] * 2]); ws.connect(m2);
  const am = gain(.62, ws), lfo = ac.createOscillator(), lg = gain(.38, am.gain); lfo.type = 'sawtooth'; env(lfo.frequency, t, [0, rasp], [len * .4, rasp * 1.35], [len, rasp * .6]); lfo.connect(lg); lfo.start(t); lfo.stop(t + len);
  for (const [k, a] of [[1, .5], [1.007, .4], [.5, .5], [1.51, .16]]) { const o = ac.createOscillator(), og = gain(a, am); o.type = 'sawtooth'; env(o.frequency, t, [0, f[0] * k], [len * .3, f[1] * k], [len, f[2] * k]); o.connect(og); o.start(t); o.stop(t + len); } const ng = gain(breath, am), s = src(white(), true, filt('bandpass', 700, .5, ng)); s.start(t); s.stop(t + len);
}
export const roar = (v = .5, pan = 0) => { throat({ f: [62, 118, 44], len: 3.1, v, pan, rasp: 27, breath: 1.3, mouth: [330, 980, 260], drive: 5, far: .5 }); setTimeout(() => throat({ f: [140, 260, 90], len: 1.9, v: v * .35, pan, rasp: 41, breath: 1.1, mouth: [800, 1500, 600], drive: 4 }), 120); };
export const growl = (v = .25, pan = 0) => throat({ f: [34, 41, 30], len: 2.8, v, pan, rasp: 17, breath: .35, mouth: [170, 240, 150], drive: 3, far: .2 });
export const snort = (pan = 0) => { if (!live()) return; const t = ac.currentTime, g = gain(0, place(pan, out)), s = src(white(), false, filt('bandpass', 520, .6, g)); env(g.gain, t, [0, 0], [.05, .22], [.5, 0]); s.start(t, 1, .6); };
export const call = (v = .1, pan = 0) => throat({ f: [96, 150 + R() * 30, 104], len: 1.9 + R(), v, pan, rasp: 7, breath: .1, mouth: [330, 520, 300], drive: 1.4, far: 1.5 }); // a duck-billed herd
export const moan = (v = .12, pan = 0) => throat({ f: [44, 58, 38], len: 4, v, pan, rasp: 4, breath: .12, mouth: [150, 210, 130], drive: 1.5, far: 1.8 }); // the long-necks
export const whoosh = (len = 1.1) => { if (!live()) return; const t = ac.currentTime, g = gain(0), f = filt('bandpass', 200, 1.2, g), s = src(white(), true, f); env(g.gain, t, [0, 0], [len * .7, .5], [len, 0]); f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(2600, t + len); s.start(t); s.stop(t + len); };
