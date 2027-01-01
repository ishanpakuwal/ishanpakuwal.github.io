// 67,000,000 BC: look around a valley until something in it looks back. It never ends: the T. rex loses interest, the herds return, and the day goes on.
import * as T from './three.min.js'; import { load, Dino } from './dino.js'; import { GAITS } from './gaits.js'; import { valley, height, river, SUN, WATER } from './valley.js'; import * as S from './sound.js';
const $ = s => document.querySelector(s), body = document.body, view = $('#view'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x, y, z) => new T.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HOME = './timemachine.html'; let gone = false;
function leave(ms = 500) { if (gone) return; gone = true; S.whoosh(ms / 1000 + .5); body.style.setProperty('--go', ms / 1000 + 's'); body.classList.add('gone'); setTimeout(() => location.href = HOME, ms + 80); }
$('#back').onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); leave(); };
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

let gl; try { gl = new T.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); } catch { view.remove(); body.classList.add('still', 'here'); }
if (gl) run().catch(e => { console.error(e); view.remove(); body.classList.add('still', 'here'); });

async function run() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 1000), eye = V(0, height(0, 0) + 1.75, 0); cam.position.copy(eye); cam.rotation.order = 'YXZ'; scene.fog = new T.Fog('#000', 1, 2); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const sun = new T.DirectionalLight('#ffd2a0', 5.2); sun.position.copy(SUN).multiplyScalar(60).add(V(2, 0, -8)); sun.target.position.set(2, 0, -8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 16, bottom: -16, near: 10, far: 110 }); sun.shadow.normalBias = .13; sun.shadow.bias = -.001; scene.add(sun, sun.target, new T.HemisphereLight('#b9ccd6', '#6d6248', 2.3));
  const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy()), [land, ...kinds] = await Promise.all([valley(eye, aniso), ...['alamo', 'edmo', 'trike', 'quetz', 'rex'].map(n => load(n, aniso))]); scene.add(land.group); const src = Object.fromEntries(kinds.map(k => [k.name, k]));

  /* ---- who is here ---- */
  const all = [], add = (n, x, z, face, o = {}) => { const d = new Dino(src[n], GAITS[n], { eye: ['#8a5a22', '#2c1607'], ...o }); d.ground = height; d.root.position.set(x, height(x, z), z); d.face = d.want = face; d.home = d.root.position.clone(); d.path = []; d.mood = 0; d.top = GAITS[n].pace * d.size; scene.add(d.root); all.push(d); return Object.assign(d, o.set); };
  const facing = (x, z) => Math.atan2(-z, x), to = (d, x, z) => facing(x - d.root.position.x, z - d.root.position.z);
  const long = [add('alamo', -19, -62, .12, { size: 1 }), add('alamo', -44, -72, .1, { size: .92 }), add('alamo', -33, -58, .14, { size: .48 })]; long.forEach((d, i) => { d.path = [[84, -70 - i * 6]]; d.go = .8 - .0 * i; d.skin.castShadow = false; }); long[2].go = .62;
  const herd = [add('edmo', 6.5, -12.6, 1.75, { set: { mood: 1 } }), add('edmo', 13, -14.2, 2.55, { size: .93 }), add('edmo', 1.2, -12.8, 2.0, { size: .8, set: { mood: 1 } }), add('edmo', 20.5, -19, 2.9, { size: 1.02 })];
  const fam = [add('trike', -7.6, -11.8, -.35, { size: 1 }), add('trike', -13.5, -16.5, .35, { size: .92 }), add('trike', -6.2, -15.2, -.1, { size: .42 })];
  const sky = [0, 1, 2].map(i => { const d = new Dino(src.quetz, GAITS.quetz); d.skin.castShadow = false; d.i = i; scene.add(d.root); return d; });
  const rex = add('rex', 37, 11.5, 0, { eye: ['#ffb02e', '#a84a08'] }); rex.root.visible = false; rex.still = true;
  all.forEach((d, i) => { d.clock = 3 + i * 1.7; d.phase = i * .37 % 1; });

  /* ---- looking around ---- */
  const look = { yaw: .34, pitch: .05, vy: 0, vp: 0, held: null, last: -9, auto: null }; let now = 0, shake = 0, act = 'peace', since = 0, W = 0, H = 0, ratio = Math.min(2, devicePixelRatio || 1);
  const size = () => { W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; cam.fov = W > H ? 46 : clamp(2 * Math.atan(Math.tan(.36) / cam.aspect) * 57.3, 46, 68); cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  view.onpointerdown = e => { view.setPointerCapture(e.pointerId); look.held = { x: e.clientX, y: e.clientY }; look.last = now; }; const sense = () => cam.fov / 57.3 / H;
  view.onpointermove = e => { const h = look.held; if (!h) return; const k = sense() * 1.25, dx = (e.clientX - h.x) * k, dy = (e.clientY - h.y) * k; h.x = e.clientX; h.y = e.clientY; look.yaw += dx; look.pitch = clamp(look.pitch + dy, -.75, 1.1); look.vy = dx * 30; look.vp = dy * 20; look.last = now; };
  view.onpointerup = view.onpointercancel = () => { look.held = null; }; for (const k of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(k, () => S.start(), { passive: true });
  addEventListener('keydown', e => { const k = { ArrowLeft: [1.6, 0], ArrowRight: [-1.6, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (e.key === 'Escape') leave(); if (!k) return; e.preventDefault(); look.vy = k[0]; look.vp = k[1]; look.last = now; });
  const panOf = d => { const p = d.root.position; return Math.sin(wrap(-Math.atan2(-(p.x), -(p.z)) + look.yaw)); };

  /* ---- what they do ---- */
  function wander(d, dt) { // walk a little, stop, eat, look up
    if ((d.clock -= dt) < 0) { const r = Math.random(); d.clock = 5 + Math.random() * 7; d.mood = r < .45 ? 1 : 0; d.glance = r > .8; if (r > .62 && r < .8) { const a = Math.random() * 6.3, h = d.home, q = 1.5 + Math.random() * 4, x = h.x + Math.cos(a) * q, z = h.z + Math.sin(a) * q; if (Math.abs(river(x, z)) > 10 && Math.hypot(x, z) > 9 && all.every(o => o === d || Math.hypot(o.root.position.x - x, o.root.position.z - z) > 4.6 * Math.max(o.size, d.size))) { d.path = [[x, z]]; d.go = .5; d.mood = 0; } } }
  }
  function steer(d, dt) {
    const p = d.root.position; let sp = 0; d.turn = 0; if (d.path.length) { const [x, z] = d.path[0]; if (Math.hypot(x - p.x, z - p.z) < (d.near || .6) * Math.max(1, d.go * 1.2)) d.path.shift(); else { d.want = to(d, x, z); sp = d.top * (d.go ?? .8) * (1 - .55 * Math.min(1, Math.abs(wrap(d.want - d.face)))); } }
    const a = wrap(d.want - d.face), most = (d.twist || .32) * (.35 + Math.min(1, d.speed / d.top)), t = clamp(a * 1.1, -most, most); d.turn = t; d.face += t * dt; const step = Math.abs(t) > .05 && sp < .1 ? .28 * d.top : 0; d.speed += (Math.max(sp, step) - d.speed) * Math.min(1, dt * (d.pep || 1.3));
    const f = sp > .05 ? d.speed : d.speed * .25; p.x += Math.cos(d.face) * f * dt; p.z -= Math.sin(d.face) * f * dt; const g = height(p.x, p.z); p.y += (g - p.y) * Math.min(1, dt * 5); d.root.rotation.y = d.face;
    const k = Math.min(1, dt * .8); d.down += (d.mood - d.down) * k;
  }
  const plans = [], later = (s, f) => plans.push([now + s, f]); // on the valley's own clock, so it waits when the page is hidden
  const alarm = () => { S.call(.16, .5); later(.7, () => S.call(.12, .2)); for (const d of [...herd, ...fam]) { d.path = []; d.mood = 0; d.scared = true; d.quick = 3.5; } };
  const run = (d, path, go, wait) => later(wait, () => Object.assign(d, { path, go, pep: 1.5, twist: 1.2, near: 2, scared: false }));
  const flee = () => { herd.forEach((d, i) => run(d, [[-4 - i * 2, -14.6], [-30 - i * 4, -12 - i * 1.3], [-58 - i * 4, -15]], 2.5, i * .35)); fam.forEach((d, i) => run(d, [[-20 - i * 2, -6], [-40, 10 + i * 3], [-54, 24 + i * 5]], i === 2 ? 2.6 : 1.9, 1.6 + i * .3)); };
  const comeBack = () => [...herd, ...fam].forEach((d, i) => later(i * 1.4, () => Object.assign(d, { path: [[d.home.x - 14, d.home.z + 1], [d.home.x, d.home.z]], go: 1, pep: 1.3, twist: .5, near: .6, quick: 2.2, clock: 4 + i })));
  const stage = n => { act = n; since = 0; };
  const WALK = [[28, 5], [18.5, -1.2], [11, -6.3], [6.0, -9.3]], AWAY = [[-3, -12.5], [-16, -12.5], [-36, -6], [-82, 6]]; let thud = 0, once = {}, visits = 0, next = 12, shy = false;
  const rp = rex.root.position, head = V(0, 0, 0), bone = rex.b.head, far = () => Math.hypot(rp.x - eye.x, rp.z - eye.z), first = k => !once[k] && (once[k] = true);
  const goAway = () => { stage('goes'); Object.assign(rex, { look: null, path: AWAY.map(p => p.slice()), go: 1.1, pep: 1.3, near: 1, twist: .55, quick: 1.6, lean: 0, neckUp: 0, shake: 0 }); body.classList.remove('seen'); };
  function story(dt) {
    since += dt; if (act !== 'roars' && act !== 'runs' && act !== 'face') rex.jaw *= Math.exp(-dt * 3);
    if (act === 'peace') { if (since > next) { stage('steps'); once = {}; shy = visits > 0 && Math.random() < .5; visits++; S.hush(.35, 4); } } // on some later visits it only walks past
    else if (act === 'steps') { if ((thud -= dt) < 0) { thud = 1.15; const k = clamp(since / 6, .15, 1); S.step(.25 + k * .5, .8); shake = Math.max(shake, .12 + k * .3); ring(k * .6); } if (since > 2.6 && first('warned')) alarm(); if (since > 4.4) { stage('comes'); rp.set(37, height(37, 11.5), 11.5); rex.root.visible = true; Object.assign(rex, { still: false, path: WALK.map(p => p.slice()), go: 1.22, near: 1, twist: .5, pep: 1.3, speed: 1.5 }); rex.face = to(rex, ...WALK[0]); } }
    else if (act === 'comes') { if (since > 3.2 && first('fled')) flee(); if (!rex.path.length) { if (shy) goAway(); else { stage('stops'); S.hush(0, 1.5); } } }
    else if (act === 'stops') { rex.look = since < 2.1 ? V(-9, 1.2, -16) : null; if (since > 1 && first('sniffed')) S.snort(.1); if (since > 2.9) { stage('sees'); rex.quick = 1.5; body.classList.add('seen'); S.growl(.34, 0); } }
    else if (act === 'sees') { rex.look = eye; if (since > 2.6) { rex.want = to(rex, eye.x, eye.z); rex.twist = .9; } if (calm) { if (since > 7) goAway(); } else if (since > 5.2 && Math.abs(wrap(rex.want - rex.face)) < .25) stage('roars'); }
    else if (act === 'roars') { rex.look = eye; if (first('roared')) S.roar(.62); const k = clamp(since / .5, 0, 1) * clamp((3.1 - since) / .5, 0, 1); rex.jaw = k * (.93 + .07 * Math.sin(now * 31)); rex.neckUp = -.10 * k; rex.shake = k; rex.lean = .05 * k; shake = Math.max(shake, .75 * k); if (since > 3.5) stage('runs'); }
    else if (act === 'runs') { rex.look = eye; rex.path = [[eye.x, eye.z]]; Object.assign(rex, { near: .1, go: 2.9, pep: 2.2, quick: 7, twist: 2, lean: -.07 }); rex.jaw += (clamp((7.8 - far()) / 2.4, .12, 1) - rex.jaw) * Math.min(1, dt * 9); bone.getWorldPosition(head); if (head.distanceTo(eye) < 3.5 || since > 6) { rex.path = []; rex.pep = 9; rex.want = rex.face; S.roar(.66); stage('face'); } } // it stops with its jaws around your head
    else if (act === 'face') { rex.look = eye; const k = clamp((2.5 - since) / .5, 0, 1); rex.jaw += (k * (.94 + .06 * Math.sin(now * 33)) - rex.jaw) * Math.min(1, dt * 8); rex.shake = k; rex.lean *= Math.exp(-dt * 2); shake = Math.max(shake, 1.1 * k); if (since > 3.6) rex.tilt = .22 * Math.sin(clamp((since - 3.6) / 2, 0, 1) * Math.PI); if (since > 4.2 && first('breath')) S.snort(0); if (since > 6.2) goAway(); }
    else if (act === 'goes') { if (since > 9) S.live() && first('calm') && S.hush(1, 8); if (rp.x < -24 && first('back')) comeBack(); if (!rex.path.length) { rex.root.visible = false; rex.still = true; rex.speed = 0; stage('peace'); next = 45 + Math.random() * 50; } }
    if ((act === 'peace' || act === 'goes') && Math.random() < dt * .07) Math.random() < .5 ? S.moan(.10, -.3) : S.call(.05, .4);
  }
  const rings = land.water.material.uniforms.rings.value; let ringAt = 0; function ring(k) { const r = rings[ringAt = (ringAt + 1) % 3]; const x = (Math.random() - .3) * 16; r.set(x, -27 - x * .22 + 5 * Math.sin(x * .045 + .6) + 3, now); }

  
  function tick(dt) {
    now += dt; for (let i = plans.length; i--;) if (plans[i][0] < now) plans.splice(i, 1)[0][1](); story(dt);
    for (const d of all) {
      if (d.still) continue; const calmly = !d.scared && (act === 'peace' || act === 'steps' || act === 'goes') && !d.path.length && (herd.includes(d) || fam.includes(d)); if (calmly) wander(d, dt); if (d.scared) { d.look = V(30, 3, 7); d.want = clamp(d.want, -9, 9); } else if (d !== rex) d.look = d.glance && calmly ? eye : null;
      if (long.includes(d) && !d.path.length) { d.root.position.set(-84, 0, d.home.z - 4 + Math.random() * 6); d.root.position.y = height(-84, d.root.position.z); d.face = .1; d.path = [[84, d.home.z - 6 + Math.random() * 8]]; }
      steer(d, dt); d.update(dt); const heavy = d === rex ? 1 : 0; if (d.steps.length && heavy) { const k = clamp(16 / (far() + 4), .2, 1.5); S.step(.5 * k, panOf(d)); shake = Math.max(shake, .30 * k); ring(.5); } else if (d.steps.length && d.go > 1.5 && Math.random() < .5) S.step(.07, panOf(d));
    }
    for (const d of sky) { const a = now * (.10 - d.i * .012) + d.i * 2.2 + 3.6, r = 34 + d.i * 9, p = d.root.position; p.set(Math.sin(a) * r + 6, 17 + d.i * 5 + Math.sin(now * .2 + d.i) * 1.5, -Math.cos(a) * r - 26); d.root.rotation.set(0, 0, 0); d.root.rotation.order = 'YXZ'; d.root.rotation.y = -a; d.root.rotation.x = .28; const f = Math.max(0, Math.sin(now * .33 + d.i * 2.1)) ** .5; d.update(dt); const w = Math.sin(now * 3.1 + d.i) * .42 * f + .07, w2 = Math.sin(now * 3.1 + d.i - .9) * .34 * f - .05; for (const [s, q] of [['L', -1], ['R', 1]]) { d.b['wingA' + s].rotation.set(-w * q * -1, 0, 0); d.b['wingB' + s].rotation.set(w2 * q, 0, 0); d.b['wingC' + s].rotation.set(w2 * .7 * q, 0, 0); } }
    /* the camera: yours, until nobody is holding it */
    if (!look.held) { look.yaw += look.vy * dt; look.pitch = clamp(look.pitch + look.vp * dt, -.75, 1.1); const k = Math.exp(-dt * 3.2); look.vy *= k; look.vp *= k; }
    const idle = now - look.last, mine = look.last > 0, hot = act === 'sees' || act === 'roars' || act === 'runs' || act === 'face'; let ay = null, ap = .045, q = .5;
    if (act === 'peace' || (act === 'goes' && since > 12)) { if (!mine || idle > 14) ay = .13 + .47 * Math.cos((now - 1) * .3) * (act === 'peace' && now < 14 ? 1 : .9); }
    else if (!mine || idle > (hot ? .8 : 2.2)) { if (act === 'steps') { if (since > 2.4) { ay = -1.25; q = .9; } } else { bone.getWorldPosition(head); ay = -Math.atan2(head.x - eye.x, -(head.z - eye.z)); ap = Math.atan2(head.y - .55 - eye.y, Math.hypot(head.x - eye.x, head.z - eye.z)); q = act === 'comes' || act === 'goes' ? 1.5 : 3; if (act === 'comes' && since < 1.2) ay = Math.max(ay, -1.45); } }
    if (ay !== null && !look.held) { const k = 1 - Math.exp(-dt * q); look.yaw += wrap(ay - look.yaw) * k; look.pitch += (ap - look.pitch) * k; }
    shake *= Math.exp(-dt * 3.4); const s = calm ? 0 : shake; cam.position.set(eye.x + Math.sin(now * .5) * .03 + Math.sin(now * 47) * .012 * s, eye.y + Math.sin(now * .9) * .018 + Math.sin(now * 53 + 1) * .035 * s, eye.z); cam.rotation.set(look.pitch + Math.sin(now * 61) * .006 * s, look.yaw + Math.sin(now * 43 + 2) * .005 * s, Math.sin(now * 37) * .004 * s);
    land.update(now, H * ratio / 700, act === 'roars' ? .5 * rex.jaw : 0);
  }
  const draw = () => gl.render(scene, cam);
  // If this device can't keep up, draw fewer pixels rather than fewer frames
  let slow = 0, n = 0, prev = 0; const pace = ms => { if (ms > 200) return; slow += ms; if (++n < 45) return; const a = slow / n; slow = n = 0; if (a > 21 && ratio > .85) { ratio = Math.max(.85, ratio * .82); size(); } };
  if (window.timeMachineAudio) S.start(); later(1.5, () => S.moan(.13, .3)); later(5, () => S.call(.08, .5)); later(9, () => S.moan(.11, -.4));
  tick(.016); gl.compile(scene, cam); draw(); requestAnimationFrame(() => body.classList.add('here')); const test = location.hash === '#test';
  if (test) window.valley = { tick, draw, look, rex, all, scene, cam, gl, get act() { return act; }, set now(v) { now = v; }, get now() { return now; }, run(s, dt = .033) { for (let t = 0; t < s; t += dt) tick(dt); } };
  else gl.setAnimationLoop(t => { const ms = t - prev; prev = t; tick(Math.min(.05, Math.max(.001, ms / 1000))); draw(); if (now > 2) pace(ms); });
}
