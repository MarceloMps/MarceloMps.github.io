// Pilot "O boné perdido" — shots, camera, animation and UI, locked to the narration's word timings
export const FPS = 30, TOTAL = 810;
const PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eio = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = (k) => 1 - Math.pow(1 - clamp(k), 3);
const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const add = (a, b) => a.map((v, i) => v + b[i]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const nz = (t, s = 0) => Math.sin(t * 17.3 + s) * 0.5 + Math.sin(t * 31.7 + s * 2.1) * 0.3 + Math.sin(t * 53.1 + s * 3.7) * 0.2;
const shake = (c, t, amp) => { if (amp <= 0.0005) return c; return { ...c, pos: add(c.pos, [nz(t, 1) * amp, nz(t, 2) * amp, nz(t, 3) * amp]), look: add(c.look, [nz(t, 4) * amp * 1.5, nz(t, 5) * amp * 1.5, 0]) }; };
const decay = (t, t0, d) => (t < t0 ? 0 : Math.exp(-(t - t0) / d));

// ---- captions (from the voice's word timestamps) ----
const CAPS = [[0.347, 'Você abre'], [0.72, 'os *olhos...'], [1.8, 'e o seu'], [2.2, 'quarto *sumiu.'], [3.488, 'Em cima da'], [3.88, 'sua *cabeça,'], [4.72, 'uma *barra'], [5.12, 'de *vida.'],
  [5.92, 'Nível *um.'], [6.789, 'E o *pior...'], [7.8, 'cadê o seu'], [8.24, '*boné?'], [8.947, 'Lá no *fundo,'], [9.64, '*brilhando'], [10.16, 'em cima de'], [10.56, 'uma *pedra...'], [11.36, 'ele tá *lá!'],
  [12.32, 'Você *corre...'], [13.08, 'e dá de'], [13.56, 'cara numa'], [14.04, '*árvore.'], [14.6, ''], [15.12, 'Menos *dez'], [15.84, 'de vida.'], [16.697, 'Aí, do meio'], [17.44, 'do *mato,'],
  [17.96, 'sai um'], [18.28, '*bicho *roxo.'], [19.32, 'Nível *três.'], [20.52, 'Ele pega'], [20.84, 'o seu *boné...'], [21.707, 'e coloca'], [22.16, 'na *cabeça'], [22.64, '*dele.'], [23.24, ''],
  [23.4, 'Missão *nova:'], [24.32, '*recuperar'], [24.84, 'o *boné.'], [25.7, '']];
function captionAt(t) {
  let i = -1; for (let k = 0; k < CAPS.length; k++) if (CAPS[k][0] <= t) i = k;
  if (i < 0 || !CAPS[i][1]) return { words: [], age: 0 };
  return { age: t - CAPS[i][0], words: CAPS[i][1].split(' ').map((w) => ({ w: w.replace('*', ''), hl: w.startsWith('*') })) };
}

// ---- poses (radians; arm/leg "forward" = negative x) ----
function blend(a, b, k) {
  if (typeof a === 'number') return lerp(a, b ?? a, k);
  if (Array.isArray(a)) return a.map((v, i) => blend(v, b ? b[i] : v, k));
  if (a && typeof a === 'object') { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b || {})])) o[key] = key in a ? (b && key in b ? blend(a[key], b[key], k) : a[key]) : b[key]; if ('ground' in a || 'ground' in b) o.ground = k < 0.5 ? a.ground !== false : (b || {}).ground !== false; return o; }
  return k < 0.5 ? a : b;
}
const STAND = (t, s = 1) => ({ spine: [0.02 * Math.sin(t * 2.2), 0, 0], neck: [0, 0, 0], head: [0, 0, 0], arms: { l: [0.05, 0, 0.17 + 0.02 * Math.sin(t * 2.2)], r: [0.05, 0, -0.17 - 0.02 * Math.sin(t * 2.2)], le: 0.25, re: 0.25 }, legs: { l: [0, 0, 0.05 * s], r: [0, 0, -0.05 * s], lk: 0.05, rk: 0.05, la: 0, ra: 0 } });
const LIE = (spread = 0, t = 0) => ({ rx: -PI / 2, ground: false, spine: [0, 0, 0], neck: [0, 0, 0], head: [0, 0.35 * spread * Math.sin(t * 3), 0], arms: { l: [0, 0, 0.3 + spread * 1.0], r: [0, 0, -0.3 - spread * 1.0], le: 0.2 + spread * 0.3, re: 0.2 + spread * 0.3 }, legs: { l: [0, 0, 0.06 + spread * 0.25], r: [0, 0, -0.06 - spread * 0.25], lk: 0.1 + spread * 0.3, rk: 0.1, la: 0.4, ra: 0.4 } });
const SIT = () => ({ spine: [0.15, 0, 0], neck: [0, 0, 0], head: [-0.1, 0, 0], arms: { l: [0.55, 0, 0.35], r: [0.55, 0, -0.35], le: 0.1, re: 0.1 }, legs: { l: [-1.5, 0, 0.08], r: [-1.5, 0, -0.08], lk: 0.1, rk: 0.1, la: 0.5, ra: 0.5 } });
const CROUCH = () => ({ spine: [-0.55, 0, 0], neck: [0, 0, 0], head: [-0.4, 0, 0], arms: { l: [-0.5, 0, 0.3], r: [-0.5, 0, -0.3], le: 0.6, re: 0.6 }, legs: { l: [-1.75, 0, 0.18], r: [-1.6, 0, -0.18], lk: 2.1, rk: 1.9, la: -0.35, ra: -0.3 } });
const RUN = (ph) => { const s = Math.sin(ph), c = Math.cos(ph); return { spine: [-0.3, 0.08 * s, 0], neck: [0, 0, 0], head: [0.15, -0.08 * s, 0], arms: { l: [0.95 * s, 0, 0.25], r: [-0.95 * s, 0, -0.25], le: 1.5, re: 1.5 }, legs: { l: [-1.0 * s - 0.2, 0, 0.05], r: [1.0 * s - 0.2, 0, -0.05], lk: 0.25 + 1.5 * Math.max(0, c), rk: 0.25 + 1.5 * Math.max(0, -c), la: 0.3 * s, ra: -0.3 * s } }; };
const TOUCH = (t) => ({ ...STAND(t), head: [-0.05, 0, 0.12], arms: { l: [0.05, 0, 0.2], r: [-2.75, 0.3, -0.35], le: 0.25, re: 1.75 } });
const POINT = (t) => ({ ...STAND(t), spine: [-0.08, 0, 0], arms: { l: [0.1, 0, 0.25], r: [-1.55, 0, -0.1], le: 0.25, re: 0.1 } });
const STERN = (t) => ({ spine: [-0.12 + 0.015 * Math.sin(t * 3), 0, 0], neck: [0, 0, 0], head: [0.12, 0, 0], arms: { l: [-0.3, 0, 0.42], r: [-0.3, 0, -0.42], le: 1.95, re: 1.95 }, legs: { l: [0, 0, 0.14], r: [0, 0, -0.14], lk: 0.12, rk: 0.12, la: 0, ra: 0 } });

const FACE_PI = PI; // facing -z
const RUN_V = 3.15, RUN_T0 = 12.2, HIT = 14.04, Z0 = -0.3;
const runZ = (t) => Z0 - RUN_V * (t - RUN_T0);
function kidAt(t) {
  const S = { ry: FACE_PI, capOn: false, visible: t >= 1.25 };
  // 1) waking up lying on the leaves
  if (t < 3.3) {
    S.pos = [0, 0.24, -0.9]; S.pose = LIE(0, t); S.pose.head = [0, 0.45 * Math.sin((t - 1.3) * 2.6) * sm(1.3, 1.6, t) * (1 - sm(2.45, 2.6, t)), 0];
    S.expr = t < 1.05 ? { eye: 'closed', mouth: 'flat' } : t < 2.56 ? { eye: 'open', px: Math.sin((t - 1.3) * 2.6) * 0.9, mouth: 'flat' } : { eye: 'wide', mouth: 'o', browY: 1 };
    return S;
  }
  // 2) sit up (rotate about the hips), then crouch -> stand
  if (t < 3.86) {
    const k = eio(sm(3.3, 3.86, t)), th = -PI / 2 * (1 - k), hy = lerp(0.24, 0.16, k);
    S.pose = blend(LIE(0), SIT(), k); S.pose.rx = th; S.pose.ground = false;
    S.pos = [0, hy - 0.62 * Math.cos(th), -0.28 + 0.62 * Math.sin(th)];
    S.expr = { eye: 'wide', mouth: 'o', browY: 1, px: 0.5 }; return S;
  }
  if (t < 12.2) {
    S.pos = [0, 0, lerp(-0.28, Z0, sm(3.86, 4.7, t))];
    if (t < 4.28) S.pose = blend(SIT(), CROUCH(), eio(sm(3.86, 4.28, t)));
    else if (t < 4.7) S.pose = blend(CROUCH(), STAND(t), eio(sm(4.28, 4.7, t)));
    else if (t < 7.75) S.pose = STAND(t);
    else if (t < 8.75) S.pose = blend(STAND(t), TOUCH(t), sm(7.75, 8.0, t) * (1 - sm(8.55, 8.75, t)));
    else if (t < 11.6) S.pose = STAND(t);
    else S.pose = blend(STAND(t), POINT(t), sm(11.6, 11.8, t));
    // look up at the life bar, nod at "nível um"
    if (t > 4.88 && t < 5.9) S.pose.head = [-0.38 * sm(4.88, 5.1, t), 0, 0];
    if (t > 5.9 && t < 6.7) S.pose.head = [0.12 * Math.sin((t - 5.9) * 14) * decay(t, 5.9, 0.4), 0, 0];
    if (t > 6.7 && t < 7.75) S.pose.head = [0.05, -0.15 * Math.sin((t - 6.7) * 2.5), 0.08];
    S.expr = t < 4.88 ? { eye: 'wide', mouth: 'o', browY: 0.6 } : t < 5.9 ? { eye: 'open', py: -1, mouth: 'o', oSize: 0.7, browY: 0.8 } : t < 6.7 ? { eye: 'open', mouth: 'grin', blush: true } :
      t < 8.24 ? { eye: 'open', browA: 1, browY: 0.4, mouth: 'worry', px: -0.4 } : t < 8.8 ? { eye: 'wide', browY: 1.2, mouth: 'shout' } : { eye: 'open', mouth: 'grin' };
    return S;
  }
  // 3) run into the tree
  if (t < HIT) {
    const ph = (t - RUN_T0) * 2.7 * 2 * PI; S.pos = [0, 0.07 * Math.abs(Math.cos(ph)), runZ(t)]; S.pose = RUN(ph);
    S.expr = t < 13.6 ? { eye: 'open', browA: -0.8, mouth: 'grin' } : { eye: 'wide', browY: 1.2, mouth: 'o', oSize: 1.2 }; return S;
  }
  // 4) knocked back onto the floor
  if (t < 14.45) {
    const k = eout(sm(HIT, 14.45, t)); const ph = (HIT - RUN_T0) * 2.7 * 2 * PI;
    S.pose = blend(RUN(ph), LIE(1, t), k); S.pose.rx = -PI / 2 * k; S.pose.ground = false;
    S.pos = [0, lerp(0, 0.24, k) + Math.sin(k * PI) * 0.35, lerp(runZ(HIT), -5.8, k)];
    S.expr = { eye: 'wide', mouth: 'shout', browY: 1 }; return S;
  }
  if (t < 23.2) {
    const b = decay(t, 14.45, 0.12) * Math.sin((t - 14.45) * 30) * 0.08;
    S.pos = [0, 0.24 + Math.abs(b), -5.8]; S.pose = LIE(1, t); S.expr = { eye: 'spiral', spin: t * 8, mouth: 'wavy' }; return S;
  }
  // 5) back up, determined
  S.pos = [0, 0, -5.0]; S.pose = STERN(t);
  S.expr = t < 25 ? { eye: 'open', lid: 0.22, browA: -1.1, mouth: 'flat' } : { eye: 'open', browA: -0.8, mouth: 'grin' };
  return S;
}

const ROCK_SPOT = [1.15, 0, -13.3], LAND = [1.3, 0, -10.9], BUSH = [2.5, 0, -11.8];
const ryTo = (from, to) => Math.atan2(to[0] - from[0], to[2] - from[2]);
function bichoAt(t) {
  const S = { visible: true, expr: { eye: 'open', mouth: 'grin' }, arms: [0.35, 0.35, 0, 0], squash: 0 };
  if (t < 17.96) { S.visible = false; S.pos = [BUSH[0], -1, BUSH[2]]; return S; }
  if (t < 18.4) {
    const k = (t - 17.96) / 0.44; S.pos = L3([BUSH[0], 0.2, BUSH[2]], LAND, k); S.pos[1] += Math.sin(k * PI) * 1.35;
    S.ry = ryTo(LAND, [0, 0, -5.0]); S.squash = -0.22 * Math.sin(k * PI); S.arms = [1.5, 1.5, 0, 0]; S.expr = { eye: 'wide', mouth: 'grin' }; return S;
  }
  if (t < 20.4) {
    const lt = t - 18.4; S.pos = [...LAND]; S.ry = ryTo(LAND, [0, 0, -5.0]);
    S.squash = 0.35 * Math.exp(-lt * 7) * Math.cos(lt * 22) + 0.04 * Math.sin(t * 7);
    const up = sm(19.6, 19.8, t); S.arms = [lerp(0.5 + 0.25 * Math.sin(t * 6), 1.9, up), lerp(0.5 + 0.25 * Math.sin(t * 6 + 1), 1.9, up), 0, 0];
    S.expr = up > 0.5 ? { eye: 'wide', mouth: 'grin', browA: 1, px: -0.3 } : { eye: 'open', mouth: 'grin', px: Math.sin(t * 2) * 0.5 }; return S;
  }
  if (t < 20.8) {
    const k = (t - 20.4) / 0.4; S.pos = L3(LAND, ROCK_SPOT, k); S.pos[1] += Math.sin(k * PI) * 0.6; S.squash = -0.15 * Math.sin(k * PI);
    S.ry = lerp(ryTo(LAND, [0, 0, -5.0]), ryTo(ROCK_SPOT, [0, 0, -14]), eio(k)); S.arms = [1.2, 1.2, 0, 0]; return S;
  }
  S.pos = [...ROCK_SPOT];
  const toRock = ryTo(ROCK_SPOT, [0, 0, -14]), toCam = ryTo(ROCK_SPOT, [0.95, 0, -11.55]), toKid = ryTo(ROCK_SPOT, [0, 0, -5.0]);
  if (t < 22.0) {
    S.ry = lerp(toRock, toCam, eio(sm(21.45, 21.95, t))); S.squash = 0.2 * Math.exp(-(t - 20.8) * 8) * Math.cos((t - 20.8) * 20);
    const reach = sm(20.8, 21.04, t), lift = sm(21.1, 21.5, t);
    S.arms = [0.4, 0.3, 0, lerp(lerp(0, -1.9, reach), -2.9, lift)]; S.expr = lift > 0 ? { eye: 'happy', mouth: 'grin' } : { eye: 'open', mouth: 'grin', py: -0.6 }; return S;
  }
  const put = sm(22.0, 22.3, t);
  S.ry = t < 23.2 ? toCam : toKid; S.arms = [lerp(0.4, 0.75, put), lerp(0.3, 0.75, sm(22.35, 22.6, t)), 0, lerp(-2.9, 0, sm(22.3, 22.6, t))];
  S.squash = 0.18 * decay(t, 22.32, 0.15) * Math.cos((t - 22.32) * 25) + 0.035 * Math.sin(t * 6); S.lean = 0.12 * Math.sin(t * 3) * sm(22.4, 22.8, t);
  S.expr = t < 22.32 ? { eye: 'happy', mouth: 'grin' } : { eye: 'open', lid: 0.42, mouth: 'smug', px: 0.3 };
  return S;
}

// ---- shots ----
const KH = (z) => [0, 1.28, z];
const LIGHT0 = {};
const SHOTS = [
  { t0: 0, t1: 1.25, cam: (t) => ({ pos: [0, 0.42, 0.48], look: [lerp(-4, -1.5, t / 1.25), 12, -9], fov: 64, roll: 0.12 - t * 0.08, shadowAt: [0, 0, -3] }), dof: (t) => ({ focus: 25, cinf: lerp(18, 0, sm(0.2, 1.1, t)) }), light: { expo: 1.08, bloom: 0.95 } },
  { t0: 1.25, t1: 3.3, cam: (t) => { const e = eio(sm(1.25, 3.3, t)); return { pos: L3([0.02, 1.08, 0.36], [1.9, 4.6, -3.1], e), look: L3([0, 0.24, 0.5], [0, 0.3, -0.3], e), fov: lerp(42, 52, e), roll: lerp(0.0, -0.35, e) }; }, dof: (t, c) => ({ focus: dist(c.pos, c.look) - 0.28, cinf: 7 }) },
  { t0: 3.3, t1: 5.9, cam: (t) => { const k = sm(3.3, 5.9, t); return { pos: L3([-1.5, 0.75, -2.8], [-0.7, 1.05, -3.25], k), look: [0, lerp(0.45, 1.3, sm(3.4, 4.7, t)) + 0.15 * sm(4.85, 5.1, t), -0.3], fov: 44 }; }, dof: (t, c) => ({ focus: dist(c.pos, c.look) - 0.25, cinf: 9 }) },
  { t0: 5.9, t1: 6.7, cam: (t) => ({ pos: [0.35, 1.3, -1.75], look: KH(-0.3), fov: lerp(58, 36, eout((t - 5.9) / 0.22)) }), dof: () => ({ focus: 1.5, cinf: 10 }), fx: (t) => ({ zoomBlur: 0.3 * (1 - sm(5.9, 6.15, t)), flash: 0.25 * decay(t, 5.9, 0.08) }) },
  { t0: 6.7, t1: 8.8, cam: (t) => ({ pos: [0.95, 1.38, -1.6], look: [0, 1.32, -0.3], fov: lerp(40, 35, sm(6.7, 8.8, t)) - 5 * decay(t, 8.24, 0.12) * (t > 8.24 ? 1 : 0) }), dof: () => ({ focus: 1.65, cinf: 11 }), fx: (t) => ({ zoomBlur: t > 8.24 ? 0.16 * decay(t, 8.24, 0.1) : 0 }), shake: (t) => 0.02 * decay(t, 8.24, 0.2) },
  { t0: 8.8, t1: 10.84, cam: (t) => { const k = sm(8.8, 10.84, t); return { pos: L3([-0.42, 1.62, 0.55], [-0.38, 1.58, 0.22], k), look: [0, 0.8, -14], fov: lerp(50, 38, k), shadowAt: [0, 0, -7], shadowExt: 18 }; }, dof: () => ({ focus: 14.4, cinf: 11 }), light: { bloom: 0.8 } },
  { t0: 10.84, t1: 12.2, cam: (t) => { const a = lerp(0.25, 0.95, sm(10.84, 12.2, t)), CP = [0, 0.74, -14]; return { pos: [CP[0] + Math.sin(a) * 2.3, CP[1] + 0.3, CP[2] + Math.cos(a) * 2.3], look: [CP[0], CP[1] - 0.1, CP[2]], fov: 40 - 8 * (t > 11.68 ? eout((t - 11.68) / 0.15) : 0), shadowAt: CP }; }, dof: () => ({ focus: 2.32, cinf: 13 }), fx: (t) => ({ zoomBlur: t > 11.68 ? 0.2 * decay(t, 11.68, 0.1) : 0, flash: t > 11.68 ? 0.18 * decay(t, 11.68, 0.08) : 0 }), light: { bloom: 1.0 }, spark: (t) => 1 + (t > 11.68 ? 1.5 * decay(t, 11.68, 0.4) : 0) },
  { t0: 12.2, t1: 13.5, cam: (t) => { const z = runZ(t); return { pos: [2.55, 0.95, z + 0.5], look: [0, 0.9, z - 0.35], fov: 42, shadowAt: [0, 0, z] }; }, dof: (t, c) => ({ focus: 2.6, cinf: 8 }), fx: () => ({ speed: 0.35 }) },
  { t0: 13.5, t1: 14.21, cam: (t) => ({ pos: [3.6, 1.1, -5.9], look: [0.3, 1.05, -6.15], fov: 60, shadowAt: [0, 0, -6.3] }), dof: () => ({ focus: 3.4, cinf: 6 }), fx: (t) => (t >= HIT ? { impact: true, impDepth: 4.6 } : { speed: 0.55 }), shake: (t) => (t >= HIT ? 0.06 : 0) },
  { t0: 14.21, t1: 16.6, cam: (t) => { const k = sm(14.21, 16.6, t); return { pos: L3([0.25, 3.3, -6.55], [0.12, 2.7, -6.2], k), look: [0, 0.25, -4.9], fov: 44, roll: lerp(0.12, -0.12, k), shadowAt: [0, 0, -5.5] }; }, dof: (t, c) => ({ focus: dist(c.pos, [0, 0.42, -5.1]), cinf: 4 }), shake: (t) => 0.05 * decay(t, 14.21, 0.18) + 0.025 * decay(t, 14.45, 0.15) * (t > 14.45 ? 1 : 0), fx: (t) => ({ flash: 0.2 * decay(t, 14.21, 0.06) }) },
  { t0: 16.6, t1: 18.0, cam: (t) => { const k = sm(16.6, 18.0, t); return { pos: L3([0.8, 0.45, -8.9], [1.2, 0.48, -9.6], k), look: [2.5, 0.55, -11.8], fov: 38, shadowAt: [1.5, 0, -11] }; }, dof: (t, c) => ({ focus: dist(c.pos, c.look), cinf: 9 }), light: { tint: '#e6ecff', expo: 1.0 } },
  { t0: 18.0, t1: 20.4, cam: (t, B) => { const lk = add(B.pos, [0, 0.55, 0]); return { pos: [0.72, 0.28, -8.9], look: [lerp(1.6, lk[0], sm(18.0, 18.3, t)), Math.max(0.75, lk[1]), lk[2]], fov: 44 - 9 * (t > 19.68 ? eout((t - 19.68) / 0.18) : 0), shadowAt: [1.3, 0, -10.9] }; }, dof: (t, c) => ({ focus: dist(c.pos, c.look) - 0.4, cinf: 8 }), fx: (t) => ({ zoomBlur: (t > 18.4 ? 0.12 * decay(t, 18.4, 0.1) : 0) + (t > 19.68 ? 0.16 * decay(t, 19.68, 0.1) : 0) }), shake: (t) => (t > 18.4 ? 0.04 * decay(t, 18.4, 0.18) : 0), light: { tint: '#e6e9ff', expo: 0.95 } },
  { t0: 20.4, t1: 22.0, cam: (t) => ({ pos: L3([-1.95, 1.25, -11.0], [-1.7, 1.2, -11.35], sm(20.4, 22, t)), look: [0.55, 0.7, -13.45], fov: 40, shadowAt: [0.6, 0, -13.5] }), dof: (t, c) => ({ focus: dist(c.pos, c.look), cinf: 8 }) },
  { t0: 22.0, t1: 23.2, cam: (t) => ({ pos: L3([0.8, 1.0, -10.9], [0.88, 0.98, -11.3], sm(22, 23.2, t)), look: [1.15, 0.62, -13.3], fov: 36, shadowAt: [1.15, 0, -13.3] }), dof: () => ({ focus: 2.45, cinf: 10 }), fx: (t) => ({ flash: t > 22.32 ? 0.2 * decay(t, 22.32, 0.08) : 0, zoomBlur: t > 22.32 ? 0.1 * decay(t, 22.32, 0.1) : 0 }), spark: (t) => 1 + (t > 22.32 ? 2 * decay(t, 22.32, 0.4) : 0) },
  { t0: 23.2, t1: 25.0, cam: (t) => { const k = sm(23.2, 25, t); return { pos: L3([1.8, 0.62, -6.25], [1.62, 0.72, -6.1], k), look: [0, 1.3, -5.0], fov: 40, shadowAt: [0, 0, -5.0] }; }, dof: (t, c) => ({ focus: dist(c.pos, c.look) - 0.25, cinf: 9 }), fx: (t) => ({ zoomBlur: t > 23.4 ? 0.12 * decay(t, 23.4, 0.1) : 0 }), light: { rim: 1.0, contrast: 1.12 } },
  { t0: 25.0, t1: 27.1, cam: (t) => { const k = sm(25, 27, t); return { pos: L3([0.5, 1.55, -2.4], [0.62, 2.15, -2.0], k), look: [0.45, 0.95, -11], fov: 40, shadowAt: [0.5, 0, -9], shadowExt: 18 }; }, dof: () => ({ focus: 3.0, cinf: 5 }), light: { bloom: 0.85 } },
];

export function stateAt(f) {
  const t = f / FPS;
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const kid = kidAt(t), bicho = bichoAt(t);
  let cam = shot.cam(t, bicho); if (shot.shake) cam = shake(cam, t, shot.shake(t));
  const dof = shot.dof(t, cam), fx = shot.fx ? shot.fx(t) : {};
  // opening eyelids
  if (t < 1.25) fx.blink = 1 - sm(0.15, 0.55, t) * 0.75 + 0.55 * Math.max(0, Math.sin(clamp((t - 0.6) / 0.25) * PI)) - 0.25 * sm(0.85, 1.15, t);
  // cap
  let capAt = 'rock', capPos = [0, 0.7, -14], capRot = [-0.1, 0.6, 0.08], capGlow = 1;
  if (t >= 21.04 && t < 22.32) capAt = 'hand';
  if (t >= 22.32) { capAt = 'bicho'; capGlow = lerp(1, 0.35, sm(22.4, 23.0, t)); }
  // ui
  const kidHead = add(kid.pos, [0, 1.98, 0]);
  const bTop = add(bicho.pos, [0, 1.28, 0]);
  const ui = {
    cap: captionAt(t),
    hud: { k: (t - 5.92) / 0.35, big: lerp(1.7, 1, sm(5.92, 6.3, t)), level: 1, hp: t < 15.12 ? 1 : lerp(1, 0.78, sm(15.12, 15.5, t)), flash: t > 15.12 ? decay(t, 15.12, 0.25) : 0 },
    quest: t < 23.25 ? { k: (t - 8.3) / 0.35, title: 'MISSÃO', text: 'Encontre seu boné  0/1' } : { k: (t - 25.1) / 0.35, title: 'MISSÃO NOVA', text: 'Recuperar o boné  0/1', gold: true },
    world: [],
    pops: [{ p: [0, 0.95, -4.5], text: '-10', age: t - 15.12 }],
    card: { k: t < 24.9 ? (t - 23.45) / 0.35 : 1 - (t - 24.9) / 0.15, title: 'MISSÃO NOVA', text: 'Recuperar o boné' },
    logo: { k: (t - 25.25) / 0.4, sub: 'continua no próximo episódio...' },
  };
  if (t >= 3.3 && t < 5.9) ui.world.push({ p: kidHead, k: (t - 4.88) / 0.3, hp: 1, s: 1.1 });
  if (t >= 19.68 && t < 23.2) ui.world.push({ p: bTop, k: (t - 19.68) / 0.3, name: 'Bicho Roxo', level: 3, hp: 1, col: ['#ff7a7a', '#d62a3a'] });
  if (t >= 14.6 && t < 16.6) ui.dizzy = { p: [0, 0.62, -4.45] };
  // dust puffs
  const puff = t >= 18.4 && t < 20 ? { p: [LAND[0], 0.12, LAND[2]], age: t - 18.4, size: 1.2 } : t >= 14.45 && t < 16 ? { p: [0, 0.1, -5.0], age: t - 14.45, size: 1.4 } : t >= 20.8 && t < 22 ? { p: [ROCK_SPOT[0], 0.1, ROCK_SPOT[2]], age: t - 20.8, size: 0.8 } : null;
  return {
    t, cam, dof, fx, kid, bicho, capAt, capPos, capRot, capGlow, sparkBoost: shot.spark ? shot.spark(t) : 1,
    rustle: t > 16.9 && t < 18.1 ? sm(16.9, 17.6, t) * 0.6 + (t > 17.8 ? 0.6 : 0) : 0,
    light: { ...LIGHT0, ...(shot.light || {}) }, ui, puff, heroTree: t < 25,
  };
}
