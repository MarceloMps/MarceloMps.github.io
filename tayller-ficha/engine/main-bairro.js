import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const WIDE = location.hash.includes("wide"); const W = WIDE ? 1920 : 1080, H = WIDE ? 1080 : 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([120, 120, 120, 255, 175, 175, 175, 255, 225, 225, 225, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: Bairro do Tayller (street along X, z=0) ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, glint: { value: new THREE.Color() } };
const cvs = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), P.rng(w * 7 + h)); return c; };
const TX = {
  asphalt: cvs(512, 512, (g, r) => { g.fillStyle = '#5b5f6a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < .5 ? '30,32,40' : '150,154,165'},${.15 + r() * .25})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(30,30,36,.35)'; g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += r() * 40 - 20; y += r() * 40 - 20; g.lineTo(x, y); } g.stroke(); } }),
  walk: cvs(256, 256, (g, r) => { g.fillStyle = '#d9d4ca'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,110,100,${r() * .18})`; g.fillRect(r() * 256, r() * 256, 3, 3); }
    g.strokeStyle = '#a9a39a'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 252); }),
  siding: cvs(64, 256, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, y + 26, 64, 6); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y, 64, 3); } }),
  brick: cvs(256, 256, (g, r) => { g.fillStyle = '#e8ded0'; g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 5; col++) { const x = col * 56 + (row % 2) * 28 - 28, y = row * 32; g.fillStyle = `hsl(${8 + r() * 10},${45 + r() * 15}%,${46 + r() * 10}%)`; g.fillRect(x + 3, y + 3, 50, 26); } }),
  shingle: cvs(256, 256, (g, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 9; col++) { const x = col * 32 + (row % 2) * 16 - 16, y = row * 32; g.fillStyle = `rgba(0,0,0,${.05 + r() * .12})`; g.fillRect(x + 2, y + 2, 28, 28); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + 28, 32, 4); } }),
};
const tm = (c, color, rx = 1, ry = 1) => toon({ map: P.tex(c, rx, ry), color });
const MT = {
  asphalt: tm(TX.asphalt, '#ffffff', 20, 2), walk: tm(TX.walk, '#ffffff', 60, 1), curb: toon({ color: '#c9c4ba' }),
  line: toon({ color: '#ffd23f' }), white: toon({ color: '#f6f4ee' }), glass: toon({ color: '#9fd3f0' }), glassN: toon({ color: '#ffd77a', emissive: '#ffb84a', emissiveIntensity: 0 }),
  door: toon({ color: '#c8392f' }), knob: toon({ color: '#f2c94c' }), trunk: toon({ color: '#7a5234' }),
  leaf: toon({ color: '#5fae4a' }), leaf2: toon({ color: '#78c15a' }), leaf3: toon({ color: '#4c9a46' }), hedge: toon({ color: '#4e9a40' }),
  pole: toon({ color: '#3d4452' }), lamp: toon({ color: '#fff4c8', emissive: '#ffe08a', emissiveIntensity: 0.3 }), mail: toon({ color: '#2f6fb3' }),
  car1: toon({ color: '#ff6b5a' }), car2: toon({ color: '#58c4c6' }), tire: toon({ color: '#2a2a30' }), hub: toon({ color: '#d8d8d8' }),
  brick: tm(TX.brick, '#ffffff', 1, 1), flag: toon({ color: '#3aa0ff', side: THREE.DoubleSide }), clock: toon({ color: '#ffffff' }),
  gravel: toon({ color: '#cbb89a' }), hydrant: toon({ color: '#e2302c' }), sign: toon({ color: '#ffd23f' }),
};
const walls = ['#ff9f80', '#9ee0c8', '#ffd86b', '#c6b3f0', '#8ec9ff', '#ffb3c7', '#b7e07a'];
const roofs = ['#5a4b7a', '#3f5f8a', '#a8473a', '#4f7a4a', '#7a4a6a', '#365a6e', '#8a5a3a'];
const sideM = walls.map((c) => tm(TX.siding, c, 2, 2)), roofM = roofs.map((c) => tm(TX.shingle, c, 3, 3));
// ground
const grassG = M.grass.clone(); grassG.map = M.grass.map.clone(); grassG.map.repeat.set(90, 90); grassG.map.needsUpdate = true;
add(new THREE.PlaneGeometry(900, 900), grassG, 0, -0.02, 0, world, { cast: false }).rotation.x = -Math.PI / 2;
const street = add(new THREE.PlaneGeometry(140, 8), MT.asphalt, 0, 0, 0, world, { cast: false }); street.rotation.x = -Math.PI / 2;
for (let x = -68; x < 70; x += 4) { const d = add(box(2, 0.02, 0.18), MT.line, x, 0.01, 0, world, { cast: false }); }
for (const s of [-1, 1]) {
  const w = add(box(140, 0.16, 2.6), MT.walk, 0, 0.08, s * 5.3, world, { cast: false });
  add(box(140, 0.2, 0.25), MT.curb, 0, 0.1, s * 4.0, world, { cast: false });
}
// houses
const gable = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.5, 0); s.lineTo(w / 2 + 0.5, 0); s.lineTo(0, h); s.closePath(); return s; };
const win = (g, x, y, z, w = 1.3, h = 1.4, rot = 0) => {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = rot; g.add(q);
  add(box(w + 0.24, h + 0.24, 0.12), MT.white, 0, 0, 0, q, { cast: false });
  const gl = add(box(w, h, 0.14), MT.glass, 0, 0, 0.02, q, { cast: false }); gl.userData.win = true;
  add(box(0.08, h, 0.17), MT.white, 0, 0, 0.03, q, { cast: false }); add(box(w, 0.08, 0.17), MT.white, 0, 0, 0.03, q, { cast: false });
  add(box(w + 0.5, 0.14, 0.32), MT.white, 0, -h / 2 - 0.15, 0.1, q, { cast: false });
  return q;
};
const windows = [];
const house = (x, side, i, opts = {}) => {
  const w = opts.w ?? 7 + (i % 3), d = 6.5, h = opts.h ?? 3.4 + (i % 2) * 2.6, rh = 2.6;
  const g = new THREE.Group(); g.position.set(x, 0, side * (opts.z ?? 12.5)); g.rotation.y = side < 0 ? 0 : Math.PI; world.add(g);
  add(box(w + 0.4, 0.5, d + 0.4), MT.curb, 0, 0.25, 0, g);
  add(box(w, h, d), opts.wall ?? sideM[i % sideM.length], 0, 0.5 + h / 2, 0, g);
  const r = add(new THREE.ExtrudeGeometry(gable(w, rh), { depth: d + 1, bevelEnabled: false }), opts.roof ?? roofM[i % roofM.length], 0, 0.5 + h, -(d + 1) / 2, g);
  add(box(0.8, 1.8, 0.8), M.stone, w * 0.3, 0.5 + h + rh * 0.6, -1, g); // chimney
  const door = add(box(1.1, 2.1, 0.14), opts.door ?? MT.door, -w * 0.18, 0.5 + 1.05, d / 2 + 0.05, g, { cast: false });
  add(new THREE.SphereGeometry(0.07, 8, 6), MT.knob, -w * 0.18 + 0.38, 1.5, d / 2 + 0.16, g, { cast: false });
  add(box(1.6, 0.12, 1.0), MT.curb, -w * 0.18, 0.56, d / 2 + 0.5, g, { cast: false }); // step
  windows.push(win(g, w * 0.22, 0.5 + 1.6, d / 2 + 0.06));
  if (h > 5) { windows.push(win(g, -w * 0.2, 0.5 + h - 1.3, d / 2 + 0.06)); windows.push(win(g, w * 0.22, 0.5 + h - 1.3, d / 2 + 0.06)); }
  // path to the sidewalk + mailbox + hedge
  const pz = d / 2 + 0.5 + ((opts.z ?? 12.5) - 6.6 - d / 2 - 0.5) / 2, pl = (opts.z ?? 12.5) - 6.6 - d / 2 - 0.5;
  add(box(1.3, 0.04, pl), MT.walk, -w * 0.18, 0.02, pz, g, { cast: false });
  const mb = new THREE.Group(); mb.position.set(opts.mailX ?? (-w * 0.18 + 1.3), 0, (opts.z ?? 12.5) - 6.9); g.add(mb);
  add(box(0.1, 1.1, 0.1), MT.trunk, 0, 0.55, 0, mb); add(box(0.4, 0.35, 0.6), opts.mail ?? MT.mail, 0, 1.2, 0, mb);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.55, 10, 8), MT.hedge, s * (w / 2 - 0.4), 0.9, d / 2 + 0.6, g).scale.set(1.3, 0.85, 1);
  // picket fence along the front
  for (let fx = -w / 2 - 1.5; fx <= w / 2 + 1.5; fx += 0.45) if (Math.abs(fx + w * 0.18) > 0.9) add(box(0.12, 0.8, 0.06), MT.white, fx, 0.4, (opts.z ?? 12.5) - 6.85, g, { cast: false });
  return g;
};
// Tayller's house: yellow, red door, big star on the gable (north side, centre)
const TAYHOUSE = house(0, -1, 2, { w: 8.5, h: 6, wall: tm(TX.siding, '#ffd23f', 2, 2), roof: tm(TX.shingle, '#d6332f', 3, 3), door: toon({ color: '#2f6fb3' }), mail: MT.hydrant, mailX: -3.9 });
{ const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.28 : 0.62; const px = Math.cos(a) * r, py = -Math.sin(a) * r; i ? s.lineTo(px, py) : s.moveTo(px, py); } s.closePath();
  add(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), toon({ color: '#ffffff' }), 0, 6.5 + 1.1, 3.82, TAYHOUSE, { cast: false }); }
[-38, -26, -13, 13, 26, 38, 50].forEach((x, i) => house(x, -1, i + 3));
[-44, -31, -18, -5, 8, 21, 34, 47].forEach((x, i) => house(x, 1, i));
// trees, lamps, cars, hydrant
const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(new THREE.CylinderGeometry(0.18, 0.26, 2.6, 8), MT.trunk, 0, 1.3, 0, g);
  const r = P.rng(Math.abs(x * 13 + z * 7) | 0); [[0, 3.4, 0, 1.6, MT.leaf], [0.9, 2.9, 0.3, 1.1, MT.leaf2], [-0.8, 3.0, -0.2, 1.2, MT.leaf3], [0.1, 4.3, -0.1, 1.1, MT.leaf2]].forEach(([a, b, c, rr, m]) => add(new THREE.SphereGeometry(rr * (0.9 + r() * 0.2), 14, 10), m, a, b, c, g));
  return g; };
for (let x = -60; x <= 60; x += 9) for (const s of [-1, 1]) if (Math.abs(x + s * 3) > 3) tree(x + s * 2.2, s * 7.4, 0.95 + ((x * 7) % 3) * 0.08);
const lamps = [];
for (let x = -55; x <= 55; x += 18) { const s = (x / 18) % 2 ? 1 : -1; const g = new THREE.Group(); g.position.set(x + 4.5, 0, s * 4.6); world.add(g);
  add(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), MT.pole, 0, 2.3, 0, g); const arm = add(box(1.0, 0.08, 0.08), MT.pole, 0, 4.55, -s * 0.45, g); arm.rotation.y = Math.PI / 2;
  lamps.push(add(new THREE.SphereGeometry(0.24, 12, 8), MT.lamp, 0, 4.4, -s * 0.9, g)); }
const car = (x, z, m, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
  add(new THREE.CapsuleGeometry(0.75, 2.6, 6, 12), m, 0, 0.85, 0, g).rotation.z = Math.PI / 2;
  const cab = add(new THREE.CapsuleGeometry(0.6, 1.2, 6, 12), MT.glass, -0.2, 1.45, 0, g); cab.rotation.z = Math.PI / 2; cab.scale.set(1, 1, 1.15);
  for (const [a, b] of [[-1.25, 0.8], [1.25, 0.8], [-1.25, -0.8], [1.25, -0.8]]) { const t = add(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14), MT.tire, a, 0.38, b, g); t.rotation.x = Math.PI / 2; const hb = add(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 10), MT.hub, a, 0.38, b, g); hb.rotation.x = Math.PI / 2; }
  return g; };
car(-21, 2.6, MT.car1); car(17, -2.6, MT.car2, Math.PI); car(31, 2.6, toon({ color: '#ffd23f' }));
const hyd = new THREE.Group(); hyd.position.set(-9.5, 0.16, -4.6); world.add(hyd); add(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 10), MT.hydrant, 0, 0.35, 0, hyd); add(new THREE.SphereGeometry(0.17, 10, 6), MT.hydrant, 0, 0.72, 0, hyd);
// school at the east end, facing -x
const SCHOOL = new THREE.Group(); SCHOOL.position.set(84, 0, 0); SCHOOL.rotation.y = -Math.PI / 2; world.add(SCHOOL);
add(box(30, 9, 10), MT.brick, 0, 4.5, 0, SCHOOL);
add(box(31, 0.6, 11), MT.white, 0, 9.2, 0, SCHOOL);
add(box(9, 13, 10.4), MT.brick, 0, 6.5, 0.2, SCHOOL);
add(new THREE.ExtrudeGeometry(gable(9, 3.2), { depth: 11, bevelEnabled: false }), roofM[2], 0, 13, -5.3, SCHOOL);
const clk = add(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 24), MT.clock, 0, 11, 5.5, SCHOOL); clk.rotation.x = Math.PI / 2;
add(box(0.12, 0.8, 0.1), MT.pole, 0, 11.3, 5.65, SCHOOL); add(box(0.6, 0.12, 0.1), MT.pole, 0.25, 11, 5.65, SCHOOL);
for (let k = -3; k <= 3; k++) if (k) for (const y of [2.6, 6.2]) windows.push(win(SCHOOL, k * 3.8 + (k > 0 ? 1.2 : -1.2), y, 5.06, 2, 1.8));
add(box(3.4, 3.2, 0.2), toon({ color: '#2f6fb3' }), 0, 1.6, 5.12, SCHOOL, { cast: false });
add(box(6, 1.1, 0.25), MT.sign, 0, 4.4, 5.3, SCHOOL, { cast: false });
const fpole = add(new THREE.CylinderGeometry(0.08, 0.08, 10, 8), MT.pole, -12, 5, 9, SCHOOL);
const flag = add(new THREE.PlaneGeometry(2.4, 1.5, 8, 4), MT.flag, -10.75, 9, 9, SCHOOL); flag.userData.cloth = flag.geometry.attributes.position.array.slice();
add(new THREE.PlaneGeometry(26, 14), MT.gravel, 0, 0.02, 12, SCHOOL, { cast: false }).rotation.x = -Math.PI / 2;
// distance: hills + mountains + bushes
const rt = P.rng(44);
for (let i = 0; i < 18; i++) { const a = rt() * Math.PI * 2, d = 170 + rt() * 160; const hh = add(new THREE.SphereGeometry(40 + rt() * 40, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -12, Math.sin(a) * d, world, { cast: false }); hh.scale.y = 0.5 + rt() * 0.3; }
for (let i = 0; i < 14; i++) { const a = rt() * Math.PI * 2, d = 520 + rt() * 200, hh = 120 + rt() * 120, r_ = 110 + rt() * 70; const g = new THREE.Group(); g.position.set(Math.cos(a) * d, -5, Math.sin(a) * d); world.add(g); add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false }); add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }
for (let i = 0; i < 40; i++) { const x = (rt() - 0.5) * 160, z = (rt() < 0.5 ? -1 : 1) * (22 + rt() * 40); tree(x, z, 1 + rt() * 0.6); }

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }
// ---------- helmet prop (3D) ----------
const helmet = new THREE.Group(); scene.add(helmet); helmet.visible = false;
{
  const inGeo = new THREE.SphereGeometry(0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const uv = inGeo.attributes.uv, pos = inGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - pos.getX(i) / 2.1, 0.5 - pos.getZ(i) / 2.1);
  add(inGeo, M.helmIn, 0, 0, 0, helmet);
  add(new THREE.SphereGeometry(1.0, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.helmOut, 0, 0, 0, helmet);
  const band = add(new THREE.TorusGeometry(1.0, 0.07, 8, 48), toon({ color: '#a88a4a' }), 0, 0.02, 0, helmet); band.rotation.x = Math.PI / 2;
  const crest = add(new THREE.CylinderGeometry(1.3, 1.3, 0.22, 32, 1, false, 0, Math.PI), toon({ color: '#8d4b3f' }), 0, 0.95, 0, helmet);
  crest.rotation.z = Math.PI / 2; crest.rotation.y = Math.PI / 2; crest.scale.set(1, 1, 0.6);
}

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, c * vec3(.55,.5,.75), e * .5);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  const pa = flag.geometry.attributes.position, base = flag.userData.cloth;
  for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.setZ(i, Math.sin(f * 0.2 + x * 2.4) * 0.12 * (x + 1.2)); }
  pa.needsUpdate = true;
  const n = S.night ? 1 : 0;
  for (const q of windows) q.children[1].material = n ? MT.glassN : MT.glass;
  MT.glassN.emissiveIntensity = 0.9; MT.lamp.emissiveIntensity = n ? 1.4 : 0.3;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const helmetState = (h) => {
  helmet.visible = !!h; if (!h) return;
  helmet.position.set(h.x, h.y, h.z); helmet.rotation.set(h.rx || 0, h.ry || 0, h.rz || 0); helmet.scale.setScalar(h.s || 0.17);
};

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  helmetState(W_.helmet);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
