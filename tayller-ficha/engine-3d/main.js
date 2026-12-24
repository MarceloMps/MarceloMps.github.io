// Tayller 3D pilot engine: rigged toon characters + lit forest + post FX + game UI (9:16)
import * as THREE from './lib/three.module.js';
import { stateAt, TOTAL } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;

// ---------- helpers ----------
const rng = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = rng(7);
const rr = (a, b) => a + (b - a) * R();
const C = (h) => new THREE.Color(h);
const INK = '#1a0e4a';
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);
const FOGC = C('#86a596');
scene.fog = new THREE.FogExp2(FOGC.clone(), 0.04);

// ---------- lights ----------
const SUN_DIR = new THREE.Vector3(-0.42, 0.52, -0.74).normalize();
const hemi = new THREE.HemisphereLight('#dcefff', '#6b5236', 2.2); scene.add(hemi); scene.add(new THREE.AmbientLight('#fff4e6', 0.35));
const sun = new THREE.DirectionalLight('#ffe2b4', 4.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
scene.add(sun); scene.add(sun.target);
const capLight = new THREE.PointLight('#ff6a3a', 0, 4.5, 1.6); scene.add(capLight);

// ---------- sky ----------
const skyU = { fogc: { value: FOGC.clone() }, sunDir: { value: SUN_DIR.clone() }, glow: { value: C('#fff1c8') }, top: { value: C('#b9d3d0') } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 fogc, sunDir, glow, top; varying vec3 vD; void main(){ vec3 d = normalize(vD);
    float s = max(dot(d, sunDir), 0.); vec3 c = mix(fogc, top, smoothstep(0.0, 0.8, d.y));
    c += glow * (pow(s, 6.)*0.9 + pow(s, 60.)*4.0); gl_FragColor = vec4(c, 1.); }` }));
sky.userData.noDepth = true; scene.add(sky);

// ---------- materials ----------
const grad = (() => { const v = [120, 150, 188, 222, 244, 255]; const d = new Uint8Array(v.length * 4); v.forEach((x, i) => d.set([x, x, x, 255], i * 4)); const t = new THREE.DataTexture(d, v.length, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const RIM = { value: C('#ffe2a8') }, RIMS = { value: 0.55 };
function toon(col, o = {}) {
  const m = new THREE.MeshToonMaterial({ color: col, gradientMap: grad, ...(o.extra || {}) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimCol = RIM; sh.uniforms.rimS = RIMS;
    sh.fragmentShader = 'uniform vec3 rimCol; uniform float rimS;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      'float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0); outgoingLight += rimCol * rimF * rimS * ' + (o.rim ?? 1).toFixed(2) + ';\n#include <opaque_fragment>');
  };
  return m;
}
const OLW = { value: 0.011 };
const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
outlineMat.onBeforeCompile = (sh) => { sh.uniforms.olw = OLW; sh.vertexShader = 'uniform float olw;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * olw;'); };
function part(parent, geo, mat, pos = [0, 0, 0], o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (o.rot) m.rotation.set(...o.rot); if (o.scale) m.scale.set(...o.scale);
  if (o.outline !== false) { const ol = new THREE.Mesh(geo, outlineMat); ol.userData.outline = true; ol.castShadow = false; m.add(ol); }
  parent.add(m); return m;
}
const G = () => new THREE.Group();
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 18);
const sphere = (r, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b);

// ---------- face textures ----------
const faceCache = {};
function drawEye(g, x, y, e, big) {
  const rx = big ? 58 : 44, ry = big ? 64 : 54;
  g.lineWidth = 9; g.strokeStyle = INK; g.lineCap = 'round';
  if (e.eye === 'closed') { g.beginPath(); g.arc(x, y + 6, rx * 0.8, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); return; }
  if (e.eye === 'happy') { g.beginPath(); g.arc(x, y + 18, rx * 0.75, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; }
  if (e.eye === 'spiral') { g.beginPath(); for (let a = 0; a < Math.PI * 6; a += 0.2) { const r = 4 + a * 2.6; g.lineTo(x + Math.cos(a + e.spin) * r, y + Math.sin(a + e.spin) * r); } g.stroke(); return; }
  const k = e.eye === 'wide' ? 1.18 : 1;
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  const pr = (big ? 26 : 21) * (e.eye === 'wide' ? 0.8 : 1);
  const px = x + (e.px || 0) * rx * 0.42, py = y + (e.py || 0) * ry * 0.4 + 4;
  g.fillStyle = '#160d2e'; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.32, 0, Math.PI * 2); g.fill();
  if (e.lid) { // upper lid (half-closed / smug / angry)
    g.fillStyle = e.lidCol || '#e9b88e'; g.save(); g.beginPath(); g.ellipse(x, y, rx * k + 2, ry * k + 2, 0, 0, Math.PI * 2); g.clip();
    g.beginPath(); g.rect(x - rx - 10, y - ry - 10, rx * 2 + 20, (ry * 2 + 20) * e.lid); g.fill(); g.restore();
    g.beginPath(); g.moveTo(x - rx * k, y - ry - 10 + (ry * 2 + 20) * e.lid); g.lineTo(x + rx * k, y - ry - 10 + (ry * 2 + 20) * e.lid); g.stroke();
  }
}
function faceTexture(kind, e) {
  const key = kind + JSON.stringify(e, (k, v) => typeof v === 'number' ? Math.round(v * 20) / 20 : v);
  if (faceCache[key]) return faceCache[key];
  const c = mkCanvas(512, 400), g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const big = kind === 'bicho';
  const ex = big ? 92 : 76, ey = big ? 175 : 190;
  for (const s of [-1, 1]) {
    drawEye(g, 256 + s * ex, ey, { ...e, px: (e.px || 0), lidCol: big ? '#8a4fd6' : '#e9b88e' }, big);
    // brows
    if (e.eye !== 'spiral' && !big) {
      const by = ey - 82 - (e.browY || 0) * 14, a = (e.browA || 0) * s;
      g.lineWidth = 12; g.strokeStyle = '#2a1a14'; g.beginPath();
      g.moveTo(256 + s * (ex - 40), by + a * 16); g.quadraticCurveTo(256 + s * ex, by - 8, 256 + s * (ex + 40), by - a * 16); g.stroke();
    }
    if (big && e.browA) { g.lineWidth = 12; g.strokeStyle = INK; g.beginPath(); g.moveTo(256 + s * (ex - 50), ey - 70 + e.browA * 18 * 1); g.lineTo(256 + s * (ex + 45), ey - 82 - e.browA * 14); g.stroke(); }
  }
  if (e.blush) { g.fillStyle = 'rgba(255,110,120,0.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 150, ey + 70, 34, 20, 0, 0, Math.PI * 2); g.fill(); } }
  // mouth
  const my = big ? 300 : 305; g.lineWidth = 9; g.strokeStyle = INK;
  const m = e.mouth || 'smile';
  if (m === 'smile') { g.beginPath(); g.arc(256, my - 30, 40, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  else if (m === 'flat') { g.beginPath(); g.moveTo(222, my); g.lineTo(290, my - 4); g.stroke(); }
  else if (m === 'worry') { g.beginPath(); g.moveTo(220, my + 8); g.quadraticCurveTo(240, my - 12, 256, my); g.quadraticCurveTo(272, my + 10, 292, my - 6); g.stroke(); }
  else if (m === 'o') { const s = e.oSize || 1; g.fillStyle = '#5a1a2a'; g.beginPath(); g.ellipse(256, my, 22 * s, 30 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  else if (m === 'wavy') { g.beginPath(); for (let x = 210; x <= 302; x += 4) g.lineTo(x, my + Math.sin((x - 210) / 92 * Math.PI * 3) * 9); g.stroke(); }
  else if (m === 'grin' || m === 'smug') {
    const w = big ? 120 : 70, d = m === 'smug' ? 38 : 64;
    g.fillStyle = '#4a1030'; g.beginPath(); g.moveTo(256 - w, my - 18); g.quadraticCurveTo(256, my - (m === 'smug' ? 4 : 30), 256 + w, my - 18); g.quadraticCurveTo(256, my + d * 1.5, 256 - w, my - 18); g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffffff';
    if (big) { for (let i = 0; i < 7; i++) { const x = 256 - w + 14 + i * (w * 2 - 28) / 6; g.beginPath(); g.moveTo(x - 14, my - 30); g.lineTo(x + 14, my - 30); g.lineTo(x, my + 2); g.fill(); } }
    else { g.fillRect(256 - w, my - 40, w * 2, 26); }
    g.fillStyle = '#ff6f8a'; g.beginPath(); g.ellipse(256, my + d * 1.1, w * 0.5, 22, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.beginPath(); g.moveTo(256 - w, my - 18); g.quadraticCurveTo(256, my - (m === 'smug' ? 4 : 30), 256 + w, my - 18); g.quadraticCurveTo(256, my + d * 1.5, 256 - w, my - 18); g.stroke();
  }
  else if (m === 'shout') { g.fillStyle = '#4a1030'; g.beginPath(); g.moveTo(206, my - 20); g.lineTo(306, my - 20); g.quadraticCurveTo(300, my + 50, 256, my + 50); g.quadraticCurveTo(212, my + 50, 206, my - 20); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(212, my - 16, 88, 14); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (faceCache[key] = t);
}
function facePatch(parent, r, y, phiL, th0, thL) {
  const geo = new THREE.SphereGeometry(r * 1.004, 40, 30, Math.PI / 2 - phiL / 2, phiL, th0, thL);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(geo, mat); m.position.y = y; m.renderOrder = 3; m.userData.noDepth = true; parent.add(m); return m;
}

// ---------- star texture (cap logo / fx) ----------
function starPath(g, cx, cy, R1, R2, n = 5, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? R2 : R1; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
const starTex = (() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); starPath(g, 128, 132, 110, 46); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const glowTex = (() => { const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const sparkTex = (() => { const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 20); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 0); g.quadraticCurveTo(68, 60, 128, 64); g.quadraticCurveTo(68, 68, 64, 128); g.quadraticCurveTo(60, 68, 0, 64); g.quadraticCurveTo(60, 60, 64, 0); g.fill(); return new THREE.CanvasTexture(c); })();

// ---------- the cap (separate prop: rock / hand / heads) ----------
function makeCap() {
  const cap = G();
  const red = toon('#e2302c', { rim: 0.8 });
  const crown = part(cap, new THREE.SphereGeometry(0.31, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), red, [0, -0.02, 0], { scale: [1, 0.78, 1.04] });
  part(cap, new THREE.CylinderGeometry(0.17, 0.2, 0.024, 28), red, [0, -0.012, 0.3], { scale: [1.35, 1, 1.05] });
  part(cap, sphere(0.035, 12, 8), red, [0, 0.225, 0]);
  const band = part(cap, new THREE.CylinderGeometry(0.312, 0.318, 0.04, 32, 1, true), toon('#b8231f'), [0, 0.0, 0], { outline: false });
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ map: starTex, transparent: true, alphaTest: 0.3 }));
  st.position.set(0, 0.11, 0.285); st.rotation.x = -0.45; st.userData.noDepth = true; cap.add(st);
  cap.userData.red = red;
  return cap;
}

// ---------- kid rig (Tayller) ----------
function makeKid() {
  const K = { root: G() }; K.root.rotation.order = 'YXZ';
  const skin = toon('#f0b487'), jacket = toon('#2f6fb3'), jacketD = toon('#26599a'), pants = toon('#6f7d45'), shoe = toon('#e2302c'), sole = toon('#f4f1ea'), mitt = toon('#ffffff'), lining = toon('#f08a2c'), tee = toon('#ffcf2e'), hair = toon('#2b1a12');
  K.hips = G(); K.hips.position.y = 0.62; K.root.add(K.hips);
  part(K.hips, capsule(0.16, 0.1), pants, [0, -0.02, 0], { rot: [0, 0, Math.PI / 2] });
  const leg = (s) => {
    const hip = G(); hip.position.set(s * 0.095, -0.03, 0); K.hips.add(hip);
    part(hip, capsule(0.088, 0.24), pants, [0, -0.13, 0]);
    part(hip, new THREE.BoxGeometry(0.05, 0.09, 0.07), toon('#5c6a38'), [s * 0.085, -0.15, 0.0], { outline: false });
    const knee = G(); knee.position.y = -0.27; hip.add(knee);
    part(knee, capsule(0.082, 0.2), pants, [0, -0.12, 0]);
    part(knee, new THREE.CylinderGeometry(0.095, 0.098, 0.06, 18), toon('#7f8d52'), [0, -0.22, 0], { outline: false });
    const ank = G(); ank.position.y = -0.25; knee.add(ank);
    part(ank, capsule(0.075, 0.13), shoe, [0, -0.02, 0.06], { rot: [Math.PI / 2, 0, 0], scale: [1.15, 1, 1] });
    part(ank, capsule(0.08, 0.14), sole, [0, -0.07, 0.06], { rot: [Math.PI / 2, 0, 0], scale: [1.2, 1, 0.5], outline: false });
    return { hip, knee, ank };
  };
  K.L = leg(1); K.R = leg(-1);
  K.spine = G(); K.spine.position.y = 0.05; K.hips.add(K.spine);
  part(K.spine, capsule(0.215, 0.2), jacket, [0, 0.18, 0], { scale: [1.12, 1, 0.92] });
  for (const y of [0.1, 0.2, 0.3]) part(K.spine, new THREE.TorusGeometry(0.235, 0.012, 6, 32), jacketD, [0, y, 0], { rot: [Math.PI / 2, 0, 0], scale: [1.12, 0.92, 1], outline: false });
  part(K.spine, capsule(0.06, 0.16), tee, [0, 0.2, 0.17], { scale: [1.2, 1, 0.55], outline: false });
  part(K.spine, new THREE.TorusGeometry(0.15, 0.055, 10, 24, Math.PI * 1.4), lining, [0, 0.4, -0.02], { rot: [Math.PI / 2 - 0.2, 0, Math.PI * 0.8] });
  part(K.spine, new THREE.TorusGeometry(0.235, 0.03, 8, 32), jacketD, [0, -0.02, 0], { rot: [Math.PI / 2, 0, 0], scale: [1.12, 0.92, 1], outline: false });
  K.neck = G(); K.neck.position.y = 0.42; K.spine.add(K.neck);
  K.head = G(); K.head.position.y = 0.02; K.neck.add(K.head);
  part(K.head, sphere(0.3, 40, 30), skin, [0, 0.27, 0]);
  for (const s of [-1, 1]) part(K.head, sphere(0.06, 12, 10), skin, [s * 0.29, 0.25, -0.01], { scale: [0.6, 1, 0.9] });
  K.face = facePatch(K.head, 0.3, 0.27, 2.0, 0.55, 1.5);
  K.hair = G(); K.head.add(K.hair);
  for (const [x, y, z, r] of [[0, 0.5, -0.04, 0.17], [0.13, 0.47, -0.02, 0.13], [-0.13, 0.47, -0.02, 0.13], [0.06, 0.5, 0.12, 0.12], [-0.08, 0.49, 0.13, 0.11], [0.2, 0.39, -0.08, 0.12], [-0.2, 0.39, -0.08, 0.12], [0, 0.42, -0.2, 0.15], [0.14, 0.34, -0.2, 0.11], [-0.14, 0.34, -0.2, 0.11]])
    part(K.hair, sphere(r, 16, 12), hair, [x, y, z]);
  K.capAnchor = G(); K.capAnchor.position.set(0, 0.36, 0.0); K.head.add(K.capAnchor);
  const arm = (s) => {
    const sh = G(); sh.position.set(s * 0.25, 0.32, 0); K.spine.add(sh);
    part(sh, capsule(0.085, 0.16), jacket, [0, -0.11, 0]);
    const el = G(); el.position.y = -0.23; sh.add(el);
    part(el, capsule(0.075, 0.13), jacket, [0, -0.09, 0]);
    part(el, new THREE.TorusGeometry(0.07, 0.022, 8, 18), jacketD, [0, -0.17, 0], { rot: [Math.PI / 2, 0, 0], outline: false });
    const hand = G(); hand.position.y = -0.22; el.add(hand);
    part(hand, sphere(0.078, 18, 14), mitt, [0, -0.02, 0.0]);
    part(hand, sphere(0.034, 10, 8), mitt, [-s * 0.06, 0.0, 0.03]);
    return { sh, el, hand };
  };
  K.LA = arm(1); K.RA = arm(-1);
  K.root.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  return K;
}

// ---------- bicho rig ----------
function makeBicho() {
  const B = { root: G() }; B.root.rotation.order = 'YXZ';
  const purple = toon('#9b5de5'), belly = toon('#c9a3f2'), dark = toon('#7440bf'), horn = toon('#f3e2b3');
  B.body = G(); B.body.position.y = 0.44; B.root.add(B.body);
  part(B.body, sphere(0.45, 40, 30), purple, [0, 0, 0], { scale: [1, 0.92, 0.95] });
  part(B.body, sphere(0.34, 30, 20), belly, [0, -0.08, 0.2], { scale: [1, 0.95, 0.62], outline: false });
  for (const [x, y, z] of [[0.25, 0.2, -0.3], [-0.2, 0.28, -0.32], [0.05, 0.1, -0.43], [-0.32, -0.02, -0.25]]) part(B.body, sphere(0.06, 12, 8), dark, [x, y, z], { outline: false, scale: [1, 1, 0.5] });
  for (const s of [-1, 1]) part(B.body, new THREE.ConeGeometry(0.075, 0.24, 14), horn, [s * 0.21, 0.42, -0.02], { rot: [0, 0, -s * 0.38] });
  B.face = facePatch(B.body, 0.45, 0, 1.75, 0.75, 1.45); B.face.scale.set(1, 0.92, 0.95);
  B.arms = [-1, 1].map((s) => { const a = G(); a.position.set(s * 0.4, -0.02, 0.05); B.body.add(a); part(a, capsule(0.075, 0.16), purple, [s * 0.04, -0.11, 0]); return a; });
  B.feet = [-1, 1].map((s) => part(B.root, sphere(0.13, 18, 12), dark, [s * 0.19, 0.06, 0.08], { scale: [1, 0.6, 1.3] }));
  B.capAnchor = G(); B.capAnchor.position.set(0, 0.36, 0.02); B.body.add(B.capAnchor);
  B.hand = G(); B.hand.position.set(0.05, -0.24, 0.02); B.arms[1].add(B.hand);
  return B;
}

const kid = makeKid(); scene.add(kid.root);
const bicho = makeBicho(); scene.add(bicho.root);
const cap = makeCap(); scene.add(cap);

// ---------- forest ----------
const leafTex = (() => {
  const c = mkCanvas(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#3b2a1b'; g.fillRect(0, 0, 1024, 1024);
  const pal = ['#8a4a22', '#a35a26', '#6e3b1d', '#b8742e', '#c99a3e', '#5d4a26', '#7a5a2a', '#4f3a1f', '#9a6a30', '#6b6a2e'];
  for (let i = 0; i < 4200; i++) {
    const x = R() * 1024, y = R() * 1024, s = rr(7, 18), a = R() * Math.PI;
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      if (x + ox < -30 || x + ox > 1054 || y + oy < -30 || y + oy > 1054) continue;
      g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = pal[(i * 7) % pal.length]; g.globalAlpha = rr(0.7, 1);
      g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(40,20,10,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
})();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: leafTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const barkTex = (() => {
  const c = mkCanvas(256, 1024), g = c.getContext('2d'); g.fillStyle = '#6a442c'; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 260; i++) { const x = R() * 256, w = rr(2, 9); g.fillStyle = R() < 0.5 ? 'rgba(40,24,14,0.55)' : 'rgba(150,100,70,0.35)'; g.fillRect(x, 0, w, 1024); }
  for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(30,18,10,0.4)'; g.fillRect(R() * 256, R() * 1024, rr(4, 14), rr(20, 90)); }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(90,120,60,0.25)'; g.fillRect(R() * 256, 800 + R() * 224, rr(10, 40), rr(10, 60)); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 5); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 1, color: '#ffffff' });
const canopyMat = new THREE.MeshStandardMaterial({ color: '#2c4a2a', roughness: 1, flatShading: true });
const trees = [];
function addTree(x, z, r) {
  const t = G(); t.position.set(x, 0, z);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, 36, 16, 1, true), barkMat); tr.position.y = 18; tr.castShadow = tr.receiveShadow = true; t.add(tr);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.0, r * 1.55, 1.4, 16, 1, true), barkMat); fl.position.y = 0.7; fl.castShadow = fl.receiveShadow = true; t.add(fl);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + R(); const ro = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, r * 1.6, 8), barkMat); ro.position.set(Math.cos(a) * r * 1.1, 0.15, Math.sin(a) * r * 1.1); ro.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); ro.receiveShadow = true; t.add(ro); }
  for (let i = 0; i < 3; i++) { const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(4, 7), 1), canopyMat); cn.position.set(rr(-3, 3), rr(22, 32), rr(-3, 3)); cn.castShadow = false; t.add(cn); }
  scene.add(t); trees.push({ x, z, r }); return t;
}
// hero tree that Tayller runs into
const heroTree = addTree(0.6, -6.9, 0.72);
const keep = [[0, 0, 3.2], [0, -14, 3.5], [2.4, -11.8, 2.2], [3.2, -2.5, 2.2], [1.6, -9, 1.6], [0, 4, 3], [2.5, -5.6, 1.5]];
const corridor = (x, z) => (Math.abs(x) < 3.7 && z < 3 && z > -16.5);
let tries = 0;
while (trees.length < 85 && tries++ < 6000) {
  const x = rr(-45, 45), z = rr(-60, 22), r = rr(0.45, 1.25);
  if (corridor(x, z)) continue;
  if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + r)) continue;
  if (trees.some((t) => Math.hypot(x - t.x, z - t.z) < 3.2 + r + t.r)) continue;
  addTree(x, z, r);
}
// ferns
const fernTex = (() => {
  const c = mkCanvas(256, 512), g = c.getContext('2d');
  g.strokeStyle = '#3d6b2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 512); g.quadraticCurveTo(120, 250, 128, 10); g.stroke();
  for (let i = 0; i < 26; i++) { const y = 490 - i * 18, len = 110 * Math.sin((i + 2) / 30 * Math.PI) + 10;
    for (const s of [-1, 1]) { g.fillStyle = ['#4f8a33', '#5c9a3a', '#447a2c'][i % 3]; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * len * 0.6, y - 26, 128 + s * len, y - 14); g.quadraticCurveTo(128 + s * len * 0.5, y - 2, 128, y + 6); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function fernGeo() {
  const geos = [];
  for (let i = 0; i < 7; i++) {
    const p = new THREE.PlaneGeometry(0.5, 1.1, 1, 4); const pos = p.attributes.position;
    for (let k = 0; k < pos.count; k++) { const y = pos.getY(k) + 0.55; pos.setY(k, y); pos.setZ(k, -y * y * 0.35); }
    p.rotateX(-0.75 - (i % 2) * 0.25); p.rotateY(i / 7 * Math.PI * 2 + (i % 3) * 0.2); geos.push(p);
  }
  const merged = new THREE.BufferGeometry(); const P = [], N = [], U = [], I = []; let off = 0;
  for (const gm of geos) { const a = gm.attributes; P.push(...a.position.array); N.push(...a.normal.array); U.push(...a.uv.array); I.push(...Array.from(gm.index.array).map((v) => v + off)); off += a.position.count; }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); merged.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); merged.setIndex(I);
  for (let k = 0; k < merged.attributes.normal.count; k++) merged.attributes.normal.setXYZ(k, 0, 1, 0);
  return merged;
}
const fernMat = new THREE.MeshStandardMaterial({ map: fernTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
const FG = fernGeo();
const fernSpots = [];
for (let i = 0; i < 650; i++) {
  const x = rr(-24, 24), z = rr(-40, 10);
  if (Math.abs(x) < 2.3 && z > -15.5 && z < 1.8) continue;
  if (Math.hypot(x, z + 14) < 2.4 || Math.hypot(x, z) < 2) continue;
  if (trees.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 0.3)) continue;
  fernSpots.push([x, z, rr(0.6, 1.5)]);
}
const ferns = new THREE.InstancedMesh(FG, fernMat, fernSpots.length); ferns.castShadow = true; ferns.receiveShadow = true;
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler();
fernSpots.forEach(([x, z, s], i) => { q4.setFromEuler(e4.set(0, R() * 6.28, 0)); m4.compose(new THREE.Vector3(x, 0, z), q4, new THREE.Vector3(s, s * rr(0.8, 1.2), s)); ferns.setMatrixAt(i, m4); ferns.setColorAt(i, C('#ffffff').lerp(C(['#c8e09a', '#9ec27a', '#e0d48a'][i % 3]), R() * 0.6)); });
ferns.userData.alpha = fernTex; scene.add(ferns);
// bush the bicho hides in (separate so it can rustle)
const bush = G(); bush.position.set(2.5, 0, -11.8); scene.add(bush);
for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(FG, fernMat); m.position.set(rr(-0.4, 0.4), 0, rr(-0.4, 0.4)); m.scale.setScalar(rr(1.1, 1.35)); m.rotation.y = R() * 6; m.castShadow = true; m.userData.alpha = fernTex; bush.add(m); }
// loose 3D leaves on the ground near the action
const leafGeo = new THREE.PlaneGeometry(0.11, 0.06); leafGeo.rotateX(-Math.PI / 2);
const looseN = 2600, loose = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), looseN); loose.receiveShadow = true;
for (let i = 0; i < looseN; i++) { const x = rr(-5, 5), z = rr(-16, 3); q4.setFromEuler(e4.set(rr(-0.4, 0.4), R() * 6.3, rr(-0.4, 0.4))); m4.compose(new THREE.Vector3(x, 0.012 + R() * 0.02, z), q4, new THREE.Vector3(1, 1, 1).multiplyScalar(rr(0.7, 1.5))); loose.setMatrixAt(i, m4); loose.setColorAt(i, C(['#a0521f', '#c47a2c', '#7a3e1a', '#d4a03e', '#8c6a2a'][i % 5])); }
scene.add(loose);
// rock with the glowing cap
const rockGeo = new THREE.DodecahedronGeometry(0.9, 1); { const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 5 + v.z * 3) * 0.08); p.setXYZ(i, v.x, v.y, v.z); } rockGeo.computeVertexNormals(); }
const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#8d8f84', roughness: 0.95, flatShading: true })); rock.position.set(0, 0.05, -14); rock.scale.set(1.25, 0.66, 1.1); rock.castShadow = rock.receiveShadow = true; scene.add(rock);
const moss = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: '#5f8a3a', roughness: 1, flatShading: true })); moss.position.set(0.1, 0.18, -14.05); moss.scale.set(1.0, 0.55, 0.9); moss.receiveShadow = true;
// light shafts (camera-facing around their axis)
const shaftTex = (() => { const c = mkCanvas(64, 512), g = c.getContext('2d'); const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gx; g.fillRect(0, 0, 64, 512); g.globalCompositeOperation = 'destination-in'; const gy = g.createLinearGradient(0, 0, 0, 512); gy.addColorStop(0, 'rgba(0,0,0,0.0)'); gy.addColorStop(0.25, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0.15)'); g.fillStyle = gy; g.fillRect(0, 0, 64, 512); return new THREE.CanvasTexture(c); })();
const shafts = [];
function addShaft(x, z, w, op) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 34), new THREE.MeshBasicMaterial({ map: shaftTex, color: '#ffe6b0', transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.userData = { noDepth: true, base: new THREE.Vector3(x, 0, z) }; m.renderOrder = 5; scene.add(m); shafts.push(m);
}
for (let i = 0; i < 26; i++) addShaft(rr(-16, 16), rr(-34, 6), rr(0.6, 2.2), rr(0.05, 0.12));
addShaft(0, -14, 2.2, 0.22); addShaft(0.4, -2.2, 1.6, 0.1); addShaft(-1.8, -6, 1.2, 0.09);
// dust motes
const moteN = 1600, moteGeo = new THREE.BufferGeometry(), moteP = new Float32Array(moteN * 3), moteS = [];
for (let i = 0; i < moteN; i++) { moteS.push([rr(-9, 9), rr(0.1, 6), rr(-20, 5), R() * 6.28]); }
moteGeo.setAttribute('position', new THREE.BufferAttribute(moteP, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ map: glowTex, size: 0.05, color: '#ffe3a0', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); motes.userData.noDepth = true; scene.add(motes);
// falling leaves
const fallN = 90, fall = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), fallN); const fallS = [];
for (let i = 0; i < fallN; i++) { fallS.push([rr(-7, 7), rr(-18, 4), R() * 10, rr(0.35, 0.7), R() * 6]); fall.setColorAt(i, C(['#c46a24', '#e0a03a', '#9a4a1e'][i % 3])); } scene.add(fall);
// sparkles around the cap & fx sprites
const sparks = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: '#fff2c0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.userData = { noDepth: true, ph: R() * 6.28, r: rr(0.25, 0.6), h: rr(-0.1, 0.5) }; scene.add(s); sparks.push(s); }
const capGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9a5a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); capGlow.userData.noDepth = true; scene.add(capGlow);
// dust puff particles (impacts / landings)
const puffs = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#c8a27a', transparent: true, depthWrite: false })); s.userData = { noDepth: true, a: R() * 6.28, v: rr(0.6, 1.4), u: rr(0.2, 0.8) }; s.visible = false; scene.add(s); puffs.push(s); }

// ---------- pose application ----------
const ax = (o, v) => { if (!v) return; o.rotation.x = v[0] || 0; o.rotation.y = v[1] || 0; o.rotation.z = v[2] || 0; };
const wp = new THREE.Vector3();
function applyKid(S) {
  const P = S.pose, r = kid.root;
  r.visible = S.visible !== false;
  r.position.set(S.pos[0], S.pos[1] || 0, S.pos[2]); r.rotation.set(P.rx || 0, S.ry || 0, P.rz || 0);
  kid.hips.position.y = 0.62 + (P.hy || 0); ax(kid.hips, P.hips || [0, 0, 0]); ax(kid.spine, P.spine || [0, 0, 0]); ax(kid.neck, P.neck || [0, 0, 0]); ax(kid.head, P.head || [0, 0, 0]);
  const L = P.legs || {};
  ax(kid.L.hip, L.l || [0, 0, 0]); ax(kid.R.hip, L.r || [0, 0, 0]); kid.L.knee.rotation.x = L.lk || 0; kid.R.knee.rotation.x = L.rk || 0; kid.L.ank.rotation.x = L.la || 0; kid.R.ank.rotation.x = L.ra || 0;
  const A = P.arms || {};
  ax(kid.LA.sh, A.l || [0, 0, 0.12]); ax(kid.RA.sh, A.r || [0, 0, -0.12]); kid.LA.el.rotation.x = -(A.le || 0.15); kid.RA.el.rotation.x = -(A.re || 0.15);
  kid.face.material.map = faceTexture('kid', S.expr || {}); kid.face.material.needsUpdate = true;
  kid.hair.visible = !S.capOn;
  if (P.ground !== false) { // keep the lowest foot on the floor
    r.updateMatrixWorld(true); let lo = 1e9;
    for (const a of [kid.L.ank, kid.R.ank]) { a.getWorldPosition(wp); lo = Math.min(lo, wp.y); }
    r.position.y += (S.pos[1] || 0) + 0.085 - lo;
  }
}
function applyBicho(S) {
  const r = bicho.root; r.visible = S.visible !== false;
  r.position.set(...S.pos); r.rotation.set(0, S.ry || 0, S.rz || 0);
  const sq = S.squash || 0; bicho.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); bicho.body.position.y = 0.44 * (1 - sq);
  bicho.body.rotation.set(S.tilt || 0, 0, S.lean || 0);
  const A = S.arms || [0.3, 0.3]; bicho.arms[0].rotation.set(A[2] || 0, 0, -A[0]); bicho.arms[1].rotation.set(A[3] || 0, 0, A[1]);
  bicho.face.material.map = faceTexture('bicho', S.expr || {}); bicho.face.material.needsUpdate = true;
}
function placeCap(S) {
  const par = S.capAt === 'kid' ? kid.capAnchor : S.capAt === 'bicho' ? bicho.capAnchor : S.capAt === 'hand' ? bicho.hand : scene;
  if (cap.parent !== par) par.add(cap);
  if (S.capAt === 'rock' || S.capAt === 'world') { cap.position.set(...S.capPos); cap.rotation.set(...(S.capRot || [0, 0, 0])); cap.scale.setScalar(1); }
  else if (S.capAt === 'hand') { cap.position.set(0, -0.1, 0.12); cap.rotation.set(0.4, 0, 0.2); cap.scale.setScalar(1 / 1); }
  else { cap.position.set(0, S.capAt === 'bicho' ? 0.0 : 0, S.capAt === 'bicho' ? 0.02 : 0); cap.rotation.set(S.capAt === 'bicho' ? -0.15 : 0, 0, S.capAt === 'bicho' ? 0.18 : 0); cap.scale.setScalar(S.capAt === 'bicho' ? 0.95 : 1); }
  const glow = S.capGlow || 0; cap.userData.red.emissive = C('#ff3a1a'); cap.userData.red.emissiveIntensity = glow * 0.12;
  cap.updateMatrixWorld(true); cap.getWorldPosition(wp);
  capLight.position.copy(wp).add(new THREE.Vector3(0, 0.3, 0.4)); capLight.intensity = glow * 1.2;
  capGlow.position.copy(wp).add(new THREE.Vector3(0, 0.08, 0)); capGlow.scale.setScalar(1.6 + Math.sin(S.t * 5) * 0.15); capGlow.material.opacity = glow * 0.5; capGlow.visible = glow > 0.01;
  sparks.forEach((s, i) => { const a = s.userData.ph + S.t * (0.8 + i * 0.05); s.position.set(wp.x + Math.cos(a) * s.userData.r, wp.y + s.userData.h + Math.sin(S.t * 2 + i) * 0.08, wp.z + Math.sin(a) * s.userData.r);
    const tw = 0.5 + 0.5 * Math.sin(S.t * 7 + i * 2.1); s.scale.setScalar((0.06 + 0.1 * tw) * (S.sparkBoost || 1)); s.material.opacity = glow * tw; s.visible = glow > 0.01; });
}

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtDepth = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const mkRT = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
const rtB1 = mkRT(W / 4, H / 4), rtB2 = mkRT(W / 4, H / 4), rtB3 = mkRT(W / 8, H / 8), rtB4 = mkRT(W / 8, H / 8);
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fsMesh = new THREE.Mesh(fsGeo); const fsScene = new THREE.Scene(); fsScene.add(fsMesh);
const pass = (mat, target) => { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const depthVS = `#include <common>
varying float vD; varying vec2 vUv; void main(){ vUv = uv; vec4 p = vec4(position,1.);
#ifdef USE_INSTANCING
p = instanceMatrix * p;
#endif
vec4 mv = modelViewMatrix * p; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const depthMat = new THREE.ShaderMaterial({ vertexShader: depthVS, fragmentShader: `varying float vD; void main(){ gl_FragColor = vec4(vD,0.,0.,1.); }`, side: THREE.DoubleSide });
const depthMatA = new THREE.ShaderMaterial({ uniforms: { map: { value: fernTex } }, vertexShader: depthVS, fragmentShader: `uniform sampler2D map; varying float vD; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < .5) discard; gl_FragColor = vec4(vD,0.,0.,1.); }`, side: THREE.DoubleSide });
const brightMat = new THREE.ShaderMaterial({ uniforms: { src: { value: null }, th: { value: 1.45 } }, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform float th; varying vec2 vUv; void main(){ vec3 c = texture2D(src, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .8, l), 1.); }` });
const blurMat = new THREE.ShaderMaterial({ uniforms: { src: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(src, vUv).rgb*.227;
  c += (texture2D(src, vUv+dir*1.385).rgb + texture2D(src, vUv-dir*1.385).rgb)*.316; c += (texture2D(src, vUv+dir*3.23).rgb + texture2D(src, vUv-dir*3.23).rgb)*.07; gl_FragColor = vec4(c,1.); }` });
const finU = {
  col: { value: rtColor.texture }, dep: { value: rtDepth.texture }, b1: { value: rtB2.texture }, b2: { value: rtB4.texture }, ui: { value: null }, res: { value: new THREE.Vector2(W, H) },
  focus: { value: 5 }, cinf: { value: 0 }, zoomBlur: { value: 0 }, zc: { value: new THREE.Vector2(0.5, 0.5) }, ca: { value: 0 }, expo: { value: 1 }, sat: { value: 1.1 }, contrast: { value: 1.05 },
  tint: { value: C('#ffffff') }, vig: { value: 0.35 }, seed: { value: 0 }, flash: { value: 0 }, impact: { value: 0 }, impDepth: { value: 3 }, blink: { value: 0 }, bloom: { value: 0.6 }, speed: { value: 0 }, time: { value: 0 }
};
const finMat = new THREE.ShaderMaterial({ uniforms: finU, vertexShader: VS, fragmentShader: `
uniform sampler2D col, dep, b1, b2, ui; uniform vec2 res, zc; uniform float focus, cinf, zoomBlur, ca, expo, sat, contrast, vig, seed, flash, impact, impDepth, blink, bloom, speed, time; uniform vec3 tint; varying vec2 vUv;
float depthAt(vec2 uv){ float d = texture2D(dep, uv).r; return d <= 0. ? 1000. : d; }
float coc(vec2 uv){ float d = depthAt(uv); return min(abs(1. - focus/d) * cinf, 22.); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + seed) * 43758.5453); }
vec3 sampleDof(vec2 uv){
  float c0 = coc(uv); if (c0 < .7) return texture2D(col, uv).rgb;
  vec3 acc = vec3(0.); float ws = 0.;
  for (int i=0;i<36;i++){ float fi = float(i); float r = sqrt((fi+.5)/36.); float a = fi*2.39996; vec2 o = vec2(cos(a), sin(a))*r*c0/res;
    float cs = coc(uv+o); float w = smoothstep(r*c0-2., r*c0+.5, cs+1.); acc += texture2D(col, uv+o).rgb*w; ws += w; }
  return acc/max(ws, 1e-3);
}
void main(){
  vec2 uv = vUv;
  vec3 c;
  if (zoomBlur > 0.001) { vec3 acc = vec3(0.); for (int i=0;i<16;i++){ float k = 1. - zoomBlur*float(i)/16.; acc += sampleDof(zc + (uv-zc)*k); } c = acc/16.; }
  else c = sampleDof(uv);
  if (ca > 0.) { vec2 d = (uv-.5)*ca*.012; c.r = mix(c.r, texture2D(col, uv+d).r, .7); c.b = mix(c.b, texture2D(col, uv-d).b, .7); }
  c += texture2D(b1, uv).rgb*bloom*.6 + texture2D(b2, uv).rgb*bloom*.9;
  c *= expo * tint;
  c = aces(c);
  float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c = (c-.5)*contrast+.5;
  vec2 q = uv-.5; c *= 1. - vig*dot(q*vec2(1.3,.9), q*vec2(1.3,.9))*2.;
  if (speed > 0.) { float a = atan(q.y*1.78, q.x); float n = h21(vec2(floor(a*90.), floor(time*20.))); float rr = length(q*vec2(1.,1.78)); c = mix(c, vec3(1.), step(.86, n) * smoothstep(.35, .7, rr) * speed * .7); }
  if (impact > .5) { float d = depthAt(uv); vec2 px = 2.5/res; float e = 0.;
    for (int i=0;i<8;i++){ float a = float(i)*.785; float ds = depthAt(uv + vec2(cos(a),sin(a))*px); e = max(e, step(.08, abs(ds-d)/d)); }
    float a = atan(q.y*1.78, q.x); float rays = step(.6, h21(vec2(floor(a*60.), 1.)));
    vec3 bg = mix(vec3(1.,.6,.1), vec3(1.,.93,.6), rays*smoothstep(.05,.5,length(q)));
    vec3 fg = mix(vec3(.6,.07,.06), vec3(.93,.27,.1), step(.45, l));
    c = d < impDepth ? fg : bg; c = mix(c, vec3(.1,.04,.15), e*step(d, impDepth*1.4)); }
  c = linearToOutputTexel(vec4(max(c, 0.), 1.)).rgb;
  c += (h21(uv*res) - .5) * .035;
  c = mix(c, vec3(1.), flash);
  if (blink > 0.) { float ey = abs(uv.y-.5) + (uv.x-.5)*(uv.x-.5)*.35; c *= smoothstep(-.02, .03, .5*(1.-blink) - ey); }
  vec4 u = texture2D(ui, vec2(uv.x, uv.y)); c = mix(c, u.rgb, u.a);
  gl_FragColor = vec4(c, 1.); }` });

// ---------- UI canvas ----------
const uiC = mkCanvas(W, H), ug = uiC.getContext('2d');
const uiTex = new THREE.CanvasTexture(uiC); uiTex.colorSpace = THREE.NoColorSpace; finU.ui.value = uiTex;
const proj = (p) => { const v = new THREE.Vector3(...p).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H, v.z < 1]; };
function rrect(x, y, w, h, r) { ug.beginPath(); ug.moveTo(x + r, y); ug.arcTo(x + w, y, x + w, y + h, r); ug.arcTo(x + w, y + h, x, y + h, r); ug.arcTo(x, y + h, x, y, r); ug.arcTo(x, y, x + w, y, r); ug.closePath(); }
const popS = (k) => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
function bar(x, y, w, h, v, col, back = 'rgba(20,10,40,0.75)', flash = 0) {
  rrect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3); ug.fillStyle = '#ffffff'; ug.fill();
  rrect(x, y, w, h, h / 2); ug.fillStyle = back; ug.fill();
  if (flash > 0) { rrect(x, y, w * Math.min(1, v + flash * 0.25), h, h / 2); ug.fillStyle = '#ffffff'; ug.fill(); }
  rrect(x, y, Math.max(h, w * v), h, h / 2); const gr = ug.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); ug.fillStyle = gr; ug.fill();
  ug.fillStyle = 'rgba(255,255,255,0.35)'; rrect(x + 4, y + 3, Math.max(0, w * v - 8), h * 0.3, h * 0.15); ug.fill();
  ug.strokeStyle = 'rgba(0,0,0,0.25)'; ug.lineWidth = 2; for (let i = 1; i < 10; i++) { ug.beginPath(); ug.moveTo(x + w * i / 10, y + 2); ug.lineTo(x + w * i / 10, y + h - 2); ug.stroke(); }
}
function txt(s, x, y, size, o = {}) {
  ug.font = `${o.weight || ''} ${size}px ${o.font || 'Fredoka'}`; ug.textAlign = o.align || 'left'; ug.textBaseline = 'middle';
  if (o.stroke) { ug.lineJoin = 'round'; ug.lineWidth = o.stroke; ug.strokeStyle = o.strokeCol || '#120a24'; ug.strokeText(s, x, y); }
  ug.fillStyle = o.col || '#fff'; ug.fillText(s, x, y);
}
function drawUI(U, t) {
  ug.clearRect(0, 0, W, H);
  // HUD (level badge + hp/mana)
  if (U.hud && U.hud.k > 0) {
    const k = popS(U.hud.k), x = 54, y = 120;
    ug.save(); ug.translate(x + 50, y + 50); ug.scale(k * (U.hud.big || 1), k * (U.hud.big || 1)); ug.translate(-(x + 50), -(y + 50));
    ug.fillStyle = 'rgba(15,8,35,0.6)'; rrect(x - 10, y + 14, 330, 74, 37); ug.fill();
    ug.beginPath(); ug.arc(x + 50, y + 50, 50, 0, 7); const gr = ug.createRadialGradient(x + 40, y + 36, 6, x + 50, y + 50, 52); gr.addColorStop(0, '#ffe28a'); gr.addColorStop(1, '#e09a1a'); ug.fillStyle = gr; ug.fill(); ug.lineWidth = 7; ug.strokeStyle = '#fff'; ug.stroke();
    txt(String(U.hud.level), x + 50, y + 54, 58, { font: 'Anton', align: 'center', stroke: 8 });
    bar(x + 112, y + 28, 196, 22, U.hud.hp, ['#ff6a6a', '#d61f3a'], undefined, U.hud.flash || 0);
    bar(x + 112, y + 60, 150, 14, 0.8, ['#6ad1ff', '#2a7ae0']);
    ug.restore();
  }
  // quest tracker
  if (U.quest && U.quest.k > 0) {
    const k = popS(U.quest.k), w = 430, x = W - w - 40, y = 118;
    ug.save(); ug.translate(x + w, y); ug.scale(k, k); ug.translate(-(x + w), -y);
    ug.fillStyle = 'rgba(15,8,35,0.66)'; rrect(x, y, w, 112, 22); ug.fill(); ug.strokeStyle = U.quest.gold ? '#ffd23f' : 'rgba(255,255,255,0.5)'; ug.lineWidth = 4; ug.stroke();
    ug.save(); ug.translate(x + 44, y + 40); starPath(ug, 0, 0, 22, 10); ug.fillStyle = '#ffd23f'; ug.fill(); ug.restore();
    txt(U.quest.title, x + 80, y + 38, 30, { col: '#ffd23f', weight: 600 });
    txt(U.quest.text, x + 28, y + 80, 34, { weight: 600 });
    ug.restore();
  }
  // world-anchored bars / nameplates
  for (const b of U.world || []) {
    if (b.k <= 0) continue; const [sx, sy, ok] = proj(b.p); if (!ok) continue; const k = popS(b.k);
    ug.save(); ug.translate(sx, sy); ug.scale(k * (b.s || 1), k * (b.s || 1));
    if (b.name) { ug.fillStyle = 'rgba(15,8,35,0.7)'; rrect(-150, -78, 300, 48, 14); ug.fill(); ug.fillStyle = b.lvlCol || '#ff4d4d'; rrect(-150, -78, 82, 48, 14); ug.fill(); txt('Nv.' + b.level, -109, -53, 30, { align: 'center', weight: 600 }); txt(b.name, 18, -53, 30, { align: 'center', weight: 600 }); }
    bar(-110, -18, 220, 22, b.hp, b.col || ['#7dff7a', '#21b84a'], undefined, b.flash || 0);
    ug.restore();
  }
  // damage popups
  for (const d of U.pops || []) {
    if (d.age < 0 || d.age > 1.4) continue; const [sx, sy] = proj(d.p); const k = popS(Math.min(1, d.age * 4));
    ug.save(); ug.globalAlpha = d.age > 1.0 ? 1 - (d.age - 1) / 0.4 : 1; ug.translate(sx, sy - d.age * 90); ug.scale(k * 1.0, k * 1.0); ug.rotate(-0.08);
    txt(d.text, 0, 0, 110, { font: 'Anton', align: 'center', col: d.col || '#ff3b3b', stroke: 14, strokeCol: '#ffffff' }); ug.restore();
  }
  // dizzy stars
  if (U.dizzy) { const [sx, sy] = proj(U.dizzy.p); for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.094; ug.save(); ug.translate(sx + Math.cos(a) * 95, sy + Math.sin(a) * 30); starPath(ug, 0, 0, 26, 11); ug.fillStyle = '#ffd23f'; ug.fill(); ug.lineWidth = 5; ug.strokeStyle = '#120a24'; ug.stroke(); ug.restore(); } }
  // mission card
  if (U.card && U.card.k > 0) {
    const k = popS(U.card.k), cw = 760, ch = 300, x = (W - cw) / 2, y = 900;
    ug.save(); ug.translate(W / 2, y + ch / 2); ug.scale(k, k); ug.rotate((1 - Math.min(1, U.card.k)) * 0.2); ug.translate(-W / 2, -(y + ch / 2));
    ug.shadowColor = 'rgba(255,200,60,0.8)'; ug.shadowBlur = 40; rrect(x, y, cw, ch, 34); const gr = ug.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, '#2a1a5a'); gr.addColorStop(1, '#120a2e'); ug.fillStyle = gr; ug.fill(); ug.shadowBlur = 0;
    ug.lineWidth = 8; ug.strokeStyle = '#ffd23f'; ug.stroke();
    rrect(x + 210, y - 34, cw - 420, 68, 34); ug.fillStyle = '#ffd23f'; ug.fill(); txt(U.card.title, W / 2, y + 2, 44, { font: 'Anton', align: 'center', col: '#2a1a5a' });
    txt(U.card.text, W / 2, y + 140, 70, { weight: 600, align: 'center' });
    ug.save(); ug.translate(W / 2, y + 230); starPath(ug, -120, 0, 24, 10); starPath(ug, 0, 0, 30, 13); starPath(ug, 120, 0, 24, 10); ug.restore();
    ug.save(); for (const sx of [-120, 0, 120]) { ug.save(); ug.translate(W / 2 + sx, y + 232); starPath(ug, 0, 0, sx ? 24 : 30, sx ? 10 : 13); ug.fillStyle = sx ? '#5a4a8a' : '#ffd23f'; ug.fill(); ug.restore(); } ug.restore();
    ug.restore();
  }
  // captions (word by word)
  if (U.cap && U.cap.words.length) {
    const k = popS(Math.min(1, U.cap.age * 7)); const y = H * 0.7;
    ug.save(); ug.translate(W / 2, y); ug.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k);
    ug.font = '96px Anton'; const parts = U.cap.words.map((w) => w.w.toUpperCase()); const sp = 26; const ws = parts.map((p) => ug.measureText(p).width); const tot = ws.reduce((a, b) => a + b, 0) + sp * (parts.length - 1);
    let x = -tot / 2; parts.forEach((p, i) => { txt(p, x, 0, 96, { font: 'Anton', col: U.cap.words[i].hl ? '#ffd23f' : '#ffffff', stroke: 16 }); x += ws[i] + sp; });
    ug.restore();
  }
  // end logo
  if (U.logo && U.logo.k > 0) {
    const k = popS(U.logo.k); ug.save(); ug.translate(W / 2, 470); ug.scale(k, k); ug.rotate(-0.05);
    txt('MUNDO DO', 0, -70, 90, { font: 'Anton', align: 'center', stroke: 18, col: '#ffffff' });
    txt('TAYLLER', 0, 40, 170, { font: 'Anton', align: 'center', stroke: 22, col: '#e2302c' });
    ug.save(); ug.translate(250, -40); starPath(ug, 0, 0, 44, 18); ug.fillStyle = '#ffd23f'; ug.fill(); ug.lineWidth = 8; ug.strokeStyle = '#120a24'; ug.stroke(); ug.restore();
    if (U.logo.sub) txt(U.logo.sub, 0, 160, 54, { align: 'center', weight: 600, stroke: 10 });
    ug.restore();
  }
  uiTex.needsUpdate = true;
}

// ---------- per frame ----------
const tmpV = new THREE.Vector3(), tmpR = new THREE.Vector3(), tmpN = new THREE.Vector3(), basis = new THREE.Matrix4();
function frame(f) {
  const S = stateAt(f), t = S.t;
  // camera
  const c = S.cam; camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(c.roll || 0); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  // light follows the action
  const fc = new THREE.Vector3(...(c.shadowAt || c.look)); sun.position.copy(fc).addScaledVector(SUN_DIR, 60); sun.target.position.copy(fc);
  const sc = sun.shadow.camera, ext = c.shadowExt || 14; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
  const L = S.light || {}; sun.intensity = L.sun ?? 4.6; hemi.intensity = L.hemi ?? 2.2; RIMS.value = (L.rim ?? 0.55) * 0.6;
  scene.fog.density = L.fog ?? 0.04;
  // characters & props
  applyKid(S.kid); applyBicho(S.bicho); placeCap(S); heroTree.visible = S.heroTree !== false;
  bush.children.forEach((m, i) => { m.rotation.z = Math.sin(t * 30 + i) * (S.rustle || 0) * 0.25; m.rotation.x = Math.cos(t * 26 + i * 2) * (S.rustle || 0) * 0.2; });
  // shafts face the camera around their axis
  const d = SUN_DIR.clone().negate();
  for (const s of shafts) { const base = s.userData.base; const center = tmpV.copy(base).addScaledVector(d, -17); s.position.copy(center);
    tmpN.copy(camera.position).sub(center); tmpR.crossVectors(SUN_DIR, tmpN).normalize(); tmpN.crossVectors(tmpR, SUN_DIR).normalize(); basis.makeBasis(tmpR, SUN_DIR, tmpN); s.quaternion.setFromRotationMatrix(basis); }
  // motes, falling leaves
  for (let i = 0; i < moteN; i++) { const m = moteS[i]; moteP[i * 3] = m[0] + Math.sin(t * 0.3 + m[3]) * 0.4; moteP[i * 3 + 1] = m[1] + Math.sin(t * 0.5 + m[3] * 2) * 0.25; moteP[i * 3 + 2] = m[2] + Math.cos(t * 0.27 + m[3]) * 0.4; }
  moteGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < fallN; i++) { const [x, z, ph, sp, rot] = fallS[i]; const y = 7 - ((t * sp + ph) % 7); q4.setFromEuler(e4.set(t * 2 + rot, t * 1.3 + rot, Math.sin(t * 3 + rot))); m4.compose(tmpV.set(x + Math.sin(t + rot) * 0.6, y, z), q4, new THREE.Vector3(1, 1, 1)); fall.setMatrixAt(i, m4); }
  fall.instanceMatrix.needsUpdate = true;
  // dust puffs
  const P = S.puff; puffs.forEach((p) => { p.visible = false; });
  if (P && P.age >= 0 && P.age < 1.2) puffs.forEach((p, i) => { const u = p.userData, a = P.age; p.visible = true; const r = (1 - Math.exp(-a * 4)) * u.v * (P.size || 1);
    p.position.set(P.p[0] + Math.cos(u.a) * r, P.p[1] + u.u * a * 0.8, P.p[2] + Math.sin(u.a) * r); p.scale.setScalar((0.25 + a * 0.7) * (P.size || 1)); p.material.opacity = 0.55 * (1 - a / 1.2); });
  // scene pass
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // depth pass
  const hidden = [];
  scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite) && o.visible) { if (o.userData.noDepth || o.userData.outline || o.isPoints || o.isSprite) { o.visible = false; hidden.push(o); } else { o.userData.m0 = o.material; o.material = o.userData.alpha ? depthMatA : depthMat; } } });
  const fog = scene.fog; scene.fog = null; const se = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(rtDepth); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  scene.traverse((o) => { if (o.userData.m0) { o.material = o.userData.m0; delete o.userData.m0; } }); hidden.forEach((o) => { o.visible = true; });
  scene.fog = fog; renderer.shadowMap.enabled = se;
  // bloom
  brightMat.uniforms.src.value = rtColor.texture; pass(brightMat, rtB1);
  blurMat.uniforms.src.value = rtB1.texture; blurMat.uniforms.dir.value.set(4 / W, 0); pass(blurMat, rtB2);
  blurMat.uniforms.src.value = rtB2.texture; blurMat.uniforms.dir.value.set(0, 4 / H); pass(blurMat, rtB1);
  blurMat.uniforms.src.value = rtB1.texture; blurMat.uniforms.dir.value.set(8 / W, 0); pass(blurMat, rtB3);
  blurMat.uniforms.src.value = rtB3.texture; blurMat.uniforms.dir.value.set(0, 8 / H); pass(blurMat, rtB4);
  blurMat.uniforms.src.value = rtB1.texture; blurMat.uniforms.dir.value.set(0, 0); pass(blurMat, rtB2);
  // ui + final
  drawUI(S.ui, t);
  const fx = S.fx || {};
  Object.assign(finU.focus, { value: S.dof.focus }); finU.cinf.value = window.NODOF ? 0 : S.dof.cinf; finU.zoomBlur.value = fx.zoomBlur || 0; finU.zc.value.set(...(fx.zc || [0.5, 0.5]));
  finU.ca.value = fx.ca || 0; finU.expo.value = (L.expo ?? 1) * 1.02; finU.sat.value = L.sat ?? 1.12; finU.contrast.value = L.contrast ?? 1.06; finU.tint.value.set(L.tint || '#ffffff');
  finU.vig.value = L.vig ?? 0.3; finU.seed.value = (f % 50) * 0.37; finU.flash.value = fx.flash || 0; finU.impact.value = fx.impact ? 1 : 0; finU.impDepth.value = fx.impDepth || 3;
  finU.blink.value = fx.blink || 0; finU.bloom.value = L.bloom ?? 0.6; finU.speed.value = fx.speed || 0; finU.time.value = t;
  pass(finMat, null);
}

window.renderFrame = (f) => { frame(f); return true; };
window.TOTAL = TOTAL;
(async () => {
  for (const [n, file] of [['Anton', 'anton.woff2'], ['Fredoka', 'fredoka.woff2']]) { const buf = await (await fetch(file)).arrayBuffer(); const ff = new FontFace(n, buf, n === 'Fredoka' ? { weight: '600' } : {}); await ff.load(); document.fonts.add(ff); }
  window.ready = true;
})().catch((e) => { window.err = String(e); });
