// Dinosaurs: each one is half a body (the other half is its mirror), a baked skin and a set of bones.
// Nothing is a recorded animation. Feet are planted on the ground and the rest of the leg is worked out from there.
import * as T from './three.min.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const Z = new T.Vector3(0, 0, 1);

/* ---- reading the files written by build.py ---- */
const texture = (url, colour, aniso) => new Promise((ok, no) => new T.TextureLoader().load(url, t => { t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.anisotropy = aniso; ok(t); }, undefined, no));
export async function load(name, aniso = 4) {
  const at = f => new URL(f, import.meta.url).href;
  const [buf, map, normalMap] = await Promise.all([fetch(at(name + '.bin')).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer(); }), texture(at(name + '.webp'), true, aniso), texture(at(name + '-n.webp'), false, aniso)]);
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let p = 4 + n;
  const take = (A, len) => { const a = new A(buf, p, len); p += a.byteLength + (-a.byteLength & 3); return a; }, V = head.verts, s = head.scale;
  const pos = take(Int16Array, V * 3), nor = take(Int8Array, V * 3), uv = take(Uint16Array, V * 2), si = take(Uint8Array, V * 4), sw = take(Uint8Array, V * 4), ix = take(Uint16Array, head.index), [TV, TI] = head.teeth, tp = take(Int16Array, TV * 3), tb = take(Uint8Array, TV), ti = take(Uint16Array, TI);
  // Blender's z is up; here y is. Bones on the left side get a twin on the right
  const bones = head.bones.map(([b, parent, q]) => ({ name: b, parent, at: new T.Vector3(q[0], q[2], -q[1]) })), twin = bones.map((b, i) => i);
  head.bones.forEach(([b, parent], i) => { if (!b.endsWith('L')) return; twin[i] = bones.length; const o = bones[i].at; bones.push({ name: b.slice(0, -1) + 'R', parent: twin[parent], at: new T.Vector3(o.x, o.y, -o.z) }); });
  const mirror = (V, pos, ix, nor, uv, si, sw) => {
    const P = new Float32Array(V * 6), N = new Float32Array(V * 6), U = uv && new Float32Array(V * 4), I = new Uint8Array(V * 8), W = new Uint8Array(V * 8), X = new (V * 2 > 65535 ? Uint32Array : Uint16Array)(ix.length * 2);
    for (let i = 0; i < V; i++) for (const k of [0, 1]) {
      const j = i + k * V, f = k ? 1 : -1; P[j * 3] = pos[i * 3] * s; P[j * 3 + 1] = pos[i * 3 + 2] * s; P[j * 3 + 2] = pos[i * 3 + 1] * s * f;
      if (nor) { const l = 1 / (Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1); N[j * 3] = nor[i * 3] * l; N[j * 3 + 1] = nor[i * 3 + 2] * l; N[j * 3 + 2] = nor[i * 3 + 1] * l * f; }
      if (U) { U[j * 2] = uv[i * 2] / 65535; U[j * 2 + 1] = uv[i * 2 + 1] / 65535; }
      for (let q = 0; q < 4; q++) { I[j * 4 + q] = k ? twin[si[i * 4 + q]] : si[i * 4 + q]; W[j * 4 + q] = sw[i * 4 + q]; }
    }
    for (let i = 0; i < ix.length; i += 3) { X.set([ix[i], ix[i + 1], ix[i + 2]], i); X.set([ix[i] + V, ix[i + 2] + V, ix[i + 1] + V], i + ix.length); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
    g.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); g.setIndex(new T.BufferAttribute(X, 1)); if (!nor) g.computeVertexNormals(); return g;
  };
  let teeth = null; if (TV) { const a = new Uint8Array(TV * 4), w = new Uint8Array(TV * 4); for (let i = 0; i < TV; i++) { a[i * 4] = tb[i]; w[i * 4] = 255; } teeth = mirror(TV, tp, ti, null, null, a, w); }
  return { name, head, bones, body: mirror(V, pos, ix, nor, uv, si, sw), teeth, map, normalMap };
}

/* ---- up close, every scale: a small tile laid over the baked skin, fading out with distance ---- */
let scales; const fine = (m, k) => {
  scales ||= new T.TextureLoader().load(new URL('scales.webp', import.meta.url).href, t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; });
  m.onBeforeCompile = s => { s.uniforms.scales = { value: scales }; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D scales; const float FINE = ${k.toFixed(1)};`)
    .replace('#include <map_fragment>', `#include <map_fragment>\n float near = smoothstep(16., 3., length(vViewPosition)); vec3 tile = vec3(.5, .5, .75); near *= texture2D(normalMap, vMapUv).b; if (near > 0.) { tile = texture2D(scales, vMapUv * FINE).rgb; diffuseColor.rgb *= mix(1., .55 + tile.b * .62, near * .8); }`)
    .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); mapN.xy += (tile.xy * 2. - 1.) * near * .55;')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - near * tile.b * .16;'); }; m.customProgramCacheKey = () => 'fine' + k; return m; };

/* ---- the eye: an iris painted once ---- */
function iris(a, b, slit) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), R = 74; g.fillStyle = '#1a0f08'; g.fillRect(0, 0, 512, 256); g.translate(256, 128);
  const q = g.createRadialGradient(0, 0, 8, 0, 0, R); q.addColorStop(0, a); q.addColorStop(.62, b); q.addColorStop(1, '#160a04'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  for (let i = 0; i < 260; i++) { const t = Math.random() * TAU, r = 18 + Math.random() * 20; g.strokeStyle = i % 2 ? '#ffe9a81c' : '#2a0f0028'; g.lineWidth = 1 + Math.random() * 1.6; g.beginPath(); g.moveTo(Math.cos(t) * r, Math.sin(t) * r); g.lineTo(Math.cos(t + .06) * (R - 6), Math.sin(t + .06) * (R - 6)); g.stroke(); }
  g.fillStyle = '#050302'; g.beginPath(); g.ellipse(0, 0, slit ? 12 : 26, slit ? 40 : 26, 0, 0, TAU); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/* ---- one living animal ---- */
export class Dino {
  constructor(src, gait, { size = 1, eye = ['#ffb429', '#b8560c'], tint } = {}) {
    Object.assign(this, { gait, size, t: Math.random() * 50, phase: Math.random(), speed: 0, turn: 0, jaw: 0, look: null, gaze: 0, lookYaw: 0, lookPitch: 0, breath: 1, down: 0, shake: 0, ground: () => 0 });
    this.root = new T.Group(); this.root.scale.setScalar(size); this.b = {}; const list = src.bones.map(b => { const o = new T.Bone(); o.name = b.name; this.b[b.name] = o; o.rest = b.at; return o; });
    src.bones.forEach((b, i) => { const o = list[i]; if (b.parent < 0) { this.root.add(o); o.position.copy(b.at); } else { list[b.parent].add(o); o.position.copy(b.at).sub(src.bones[b.parent].at); } o.home = o.position.clone(); });
    this.root.updateMatrixWorld(true); const inv = src.bones.map(b => new T.Matrix4().makeTranslation(-b.at.x, -b.at.y, -b.at.z)), sk = new T.Skeleton(list, inv);
    const skin = fine(new T.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: .76, metalness: 0, color: tint || '#ffffff' }), gait.fine || 22);
    const put = (g, m) => { const o = new T.SkinnedMesh(g, m); o.bind(sk, new T.Matrix4()); o.frustumCulled = false; o.castShadow = true; this.root.add(o); return o; };
    this.skin = put(src.body, skin); this.skin.receiveShadow = true; if (src.teeth) { const o = put(src.teeth, new T.MeshStandardMaterial({ color: '#b8a274', roughness: .3 })); o.castShadow = false; }
    if (src.head.eye) { const [p, r] = src.head.eye, g = new T.SphereGeometry(r, 24, 16), m = new T.MeshStandardMaterial({ map: iris(...eye, gait.slit), roughness: .08 }); this.eyes = []; for (const f of [1, -1]) { const e = new T.Mesh(g, m), q = new T.Vector3(p[0], p[2], -p[1] * f); e.position.copy(q).sub(this.b.head.rest); e.rotation.y = f > 0 ? gait.eyeYaw ?? .55 : -(gait.eyeYaw ?? .55); e.rotation.y += f > 0 ? 0 : Math.PI; if (f < 0) e.rotation.y = Math.PI - (gait.eyeYaw ?? .55) + Math.PI; e.userData.side = f; this.b.head.add(e); this.eyes.push(e); } }
    this.legs = gait.legs.flatMap(l => ['L', 'R'].map((s, k) => { const q = l.bones.map(n => this.b[n + s].rest), d = (a, b) => ({ len: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x) }); return { ...l, side: k ? -1 : 1, b: l.bones.map(n => this.b[n + s]), q, up: d(q[0], q[1]), lo: d(q[1], q[2]), ft: d(q[2], q[3]), off: (l.off + k * .5) % 1, air: 0 }; }));
    this.steps = [];
  }
  // dt in seconds; speed in metres a second; turn in radians a second
  update(dt) {
    const G = this.gait, b = this.b, t = this.t += dt, sp = Math.abs(this.speed) / this.size, go = clamp(sp / (G.pace * .5)), period = mix(G.period * 1.35, G.period, clamp(sp / G.pace)); this.phase = (this.phase + dt / period * (sp > .02 ? 1 : 0)) % 1; const ph = this.phase * TAU;
    for (const k in b) { b[k].quaternion.identity(); } this.steps.length = 0;
    const stride = sp * period * G.duty, br = Math.sin(t * G.breath) * this.breath, H = b.hips, drop = this.down * G.stand * .1;
    H.position.copy(H.home); H.position.y += -G.sink * go + Math.cos(ph * 2 + .6) * G.bob * go - drop + br * .006 * G.stand; const sway = Math.sin(ph) * G.sway * go; H.position.z += sway; const pitch = (this.lean || 0) + Math.sin(ph * 2) * .012 * go; H.rotation.set(Math.sin(ph) * G.roll * go, Math.cos(ph) * G.yaw * go, pitch);
    const c = Math.cos(pitch), s = Math.sin(pitch), yawR = this.root.rotation.y, cy = Math.cos(yawR), sy = Math.sin(yawR), R = this.root.position;
    for (const l of this.legs) {
      const f = (this.phase + l.off) % 1, q = l.q, fore = !!l.fore; let x, y = 0, heel, curl, load;
      if (f < G.duty) { const k = f / G.duty; x = mix(stride / 2, -stride / 2, k); heel = Math.max(0, k - .62) / .38; heel = heel * heel * l.heel * go; curl = -heel; load = 1; if (l.air) { this.steps.push(l); l.air = 0; } }
      else { const k = (f - G.duty) / (1 - G.duty), e = ease(k); x = mix(-stride / 2, stride / 2, e); y = Math.sin(Math.PI * Math.pow(k, .8)) * l.lift * go; heel = mix(l.heel, -.12, e) * go + Math.sin(Math.PI * k) * l.fold * go; curl = -heel + (-Math.sin(Math.PI * clamp(k * 1.25)) * .55 + Math.sin(Math.PI * k) * .1) * go; load = 0; if (go > .3) l.air = 1; }
      // where the foot joint must be, in the body's own space
      const tx = q[3].x + x, wx = R.x + (tx * cy + q[3].z * sy) * this.size, wz = R.z + (-tx * sy + q[3].z * cy) * this.size, gy = (this.ground(wx, wz) - R.y) / this.size, ty = q[3].y + y + gy * (load ? 1 : .8) + Math.max(0, heel) * .05;
      const fa = l.ft.ang - heel, ax = tx - Math.cos(fa) * l.ft.len, ay = ty - Math.sin(fa) * l.ft.len; // the ankle
      const L = b[l.bones[0] + (l.side > 0 ? 'L' : 'R')].rest; let hx = L.x - H.home.x, hy = L.y - H.home.y; if (fore) { hx += 0; } const px = H.position.x + hx * c - hy * s, py = H.position.y + hx * s + hy * c + (fore ? (this.foreDip || 0) : 0);
      let dx = ax - px, dy = ay - py, d = Math.hypot(dx, dy); const A = l.up.len, B = l.lo.len, D = clamp(d, Math.abs(A - B) + .01, (A + B) * .998), base = Math.atan2(dy, dx), in1 = Math.acos(clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1)), a1 = base + l.bend * in1, kx = px + Math.cos(a1) * A, ky = py + Math.sin(a1) * A, a2 = Math.atan2(py + Math.sin(base) * D - ky, px + Math.cos(base) * D - kx);
      const w1 = a1 - l.up.ang, w2 = a2 - l.lo.ang, w3 = fa - l.ft.ang, w4 = w3 + curl, up = l.b[0].parent === H ? pitch : pitch + (this.spine || 0); const lat = -sway / Math.max(1, A + B);
      l.b[0].rotation.set(lat * 1, 0, w1 - up); l.b[1].rotation.set(0, 0, w2 - w1); l.b[2].rotation.set(0, 0, w3 - w2); if (l.b[3]) l.b[3].rotation.set(0, 0, w4 - w3 + (load ? Math.max(0, 0) : 0));
    }
    // spine, tail and head follow
    const turn = clamp(this.turn * G.bendy, -.5, .5), T_ = G.tail; G.trunk.forEach((n, i) => b[n].rotation.set(-Math.sin(ph) * G.roll * .5 * go, turn * .5 / G.trunk.length - Math.cos(ph) * G.yaw * .9 * go / G.trunk.length, 0)); if (b.chest) b.chest.scale.setScalar(1 + br * .007);
    T_.forEach((n, i) => { const k = (i + 1) / T_.length; b[n].rotation.set(0, -turn * .9 / T_.length + (Math.sin(ph - i * .55 - .4) * G.wag * (.35 + go * .65) + Math.sin(t * .37 + i * .5) * .05 * (1 - go * .5) + (this.whip || 0) * Math.sin(t * 3 - i * .6)) * (.4 + k * .9), Math.sin(ph * 2 - i * .5) * .012 * go + (G.droop || 0) + Math.sin(t * .6 + i * .4) * .006); });
    let yaw = turn * .9, pit = 0; if (this.look) { const q = this.look.clone(); this.root.worldToLocal(q); const h = b.head.rest; yaw = clamp(-Math.atan2(q.z, q.x - h.x * .4), -G.reach, G.reach); pit = clamp(Math.atan2(q.y - h.y, Math.hypot(q.x - h.x * .4, q.z)), -.7, .5); }
    const sm = 1 - Math.exp(-dt * (this.quick || 2.2)); this.lookYaw += (yaw - this.lookYaw) * sm; this.lookPitch += (pit - this.lookPitch) * sm;
    const N = G.neck, nod = Math.sin(ph * 2 + 1) * G.nod * go, d = this.down;
    N.forEach((n, i) => { const w = 1 / N.length, last = i === N.length - 1; b[n].rotation.set(0, this.lookYaw * w + Math.sin(t * .31 + i) * .012, this.lookPitch * w * (last ? 1.4 : .8) + (last ? -nod * 1.4 : nod) + br * .006 + (this.neckUp || 0) * (last ? -.9 : 1) + (G.graze ? G.graze[i] * d : 0)); });
    b[N[N.length - 1]].rotation.x = (this.tilt || 0) + this.shake * Math.sin(t * 23) * .05;
    if (b.jaw) b.jaw.rotation.z = (G.jawShut ?? 0) * (1 - this.jaw);
    for (const k of G.still || []) b[k] && (b[k].rotation.z += Math.sin(t * 1.3 + (k.endsWith('L') ? 0 : 1)) * .05);
  }
}
