// Mundo do Tayller: pilot test "E se toda mentira virasse um bicho?" (16:9, 30 fps, timed to voice.mp3)
export const FPS = 30;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const ease = (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const L3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const sec = (s) => Math.round(s * FPS);
const pop = (t) => { t = clamp(t); return t <= 0 ? 0 : 1 + Math.sin(t * Math.PI * 1.5) * Math.exp(-4 * t) * 0.6 - Math.exp(-9 * t) * 1.0; }; // overshoot 0->1
const nz = (f, k) => Math.sin(f * 1.7 + k) * 0.6 + Math.sin(f * 3.1 + k * 2.3) * 0.4;

// shot list: [id, start s, light]
const LIST = [
  ['hook', 0, 'day'], ['legal', 4.85, 'day'], ['mae', 6.95, 'day'], ['puf', 9.62, 'day'], ['fofo', 12.5, 'day'],
  ['dia2', 15.8, 'day'], ['dois', 18.9, 'day'], ['crescem', 20.62, 'day'], ['escola', 24.1, 'day'], ['olham', 29.22, 'day'], ['saida', 31.22, 'golden'],
];
export const TOTAL = sec(35.6);
export const SHOTS = LIST.map(([id, s, light], i) => ({ id, a: sec(s), b: (i + 1 < LIST.length ? sec(LIST[i + 1][1]) : TOTAL) - 1, light }));
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

export const LIGHTS = {
  day: { az: 140, el: 44, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.2, sun: '#fff1dc', sunI: 2.4, fog: '#cadcf0', fogNear: 60, fogFar: 700,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.12, waterDeep: '#000', waterShal: '#000', glint: '#000', vig: 0.2, shadowExt: 16 },
  golden: { az: 4, el: 10, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.8, fog: '#f0b88c', fogNear: 60, fogFar: 600,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.004, sat: 1.15, gain: '#fff2e2', waterDeep: '#000', waterShal: '#000', glint: '#000', vig: 0.3, shadowExt: 22 },
};
export const lightFor = (S) => ({ ...LIGHTS[S.light] });

// places
const STREET = [-1.5, 0.16, -5.6];          // Tayller on the sidewalk in front of his yellow house
const DOOR = [-1.5, 0.03, -8.1];            // at the front door
const SCH = [61, 0, 1.2];                    // in front of the school
const GIANT = [74.5, 0, -1.5];
const walkX = (f) => lerp(2.5, 7.2, ramp(f, sec(15.8), sec(20.6)));

export const camAt = (f) => {
  const S = shotAt(f), t = (f - S.a) / Math.max(1, S.b - S.a);
  let pos, look, fov = 38, roll = 0, shake = 0;
  switch (S.id) {
    case 'hook': { // crane down the street and push in to Tayller
      const k = smooth(t);
      pos = L3([14, 7.5, 3.5], [1.2, 1.35, -2.2], k); look = L3([2, 2.5, -7], [-1.5, 1.05, -5.6], k); fov = lerp(42, 30, k); break; }
    case 'legal': { // slow orbit, medium shot
      const a = lerp(-0.35, 0.15, ease(t)), r = 3.0;
      pos = [STREET[0] + Math.sin(a) * r, 1.25, STREET[2] + Math.cos(a) * r]; look = [STREET[0], 1.0, STREET[2]]; fov = 32; break; }
    case 'mae': // 3/4 at the front door, slight push
      pos = L3([1.3, 1.2, -7.05], [0.95, 1.1, -7.3], ease(t)); look = [-1.1, 0.9, -8.25]; fov = 40; break;
    case 'puf': { // snap zoom on the pop
      const k = smooth(ramp(f, S.a + 2, S.a + 9));
      pos = L3([0.95, 1.1, -7.3], [0.8, 1.0, -7.4], k); look = [-0.9, 0.85, -8.1]; fov = lerp(40, 35, k); shake = Math.exp(-(f - S.a - 3) / 6) * (f > S.a + 2 ? 1 : 0); break; }
    case 'fofo': { // three step-ins on the creature, one per word
      const step = f < sec(13.5) ? 0 : f < sec(14.45) ? 1 : 2;
      const d = [2.0, 1.55, 1.15][step] - t * 0.1; const tgt = [-0.35, 0.3, -7.9];
      pos = [tgt[0] + 0.93 * d, 0.5 + 0.05 * step, tgt[2] + 0.36 * d]; look = tgt; fov = 34; roll = [0, -4, 5][step]; break; }
    case 'dia2': case 'dois': { // truck backwards in front of him while he walks
      const x = walkX(f);
      pos = [x + 3.6, 1.2, -3.2]; look = [x + 0.2, 0.95, -5.4]; fov = 36;
      if (S.id === 'dois') { const k = smooth(ramp(f, S.a, S.a + 8)); fov = lerp(36, 29, k); shake = Math.exp(-(f - S.a - 2) / 6) * (f > S.a + 1 ? 1 : 0); }
      break; }
    case 'crescem': { // low angle, push up as they grow
      const x = walkX(f), k = ease(t);
      pos = [x + 2.6, lerp(0.35, 0.25, k), -2.6]; look = [x - 0.4, lerp(1.0, 1.7, k), -5.4]; fov = lerp(40, 46, k); break; }
    case 'escola': { // wide on the school, tilt up when the giant appears
      const k = smooth(ramp(f, sec(26.6), sec(28.4)));
      pos = L3([54.5, 1.3, 3.2], [53.8, 1.1, 3.4], ease(t)); look = [lerp(64, 70, k), lerp(1.4, 5.8, k), lerp(0.8, -0.8, k)]; fov = lerp(34, 44, k);
      shake = f > sec(27.0) ? Math.exp(-(f - sec(27.0)) / 10) * 2.2 : 0; break; }
    case 'olham': { // dolly zoom ("vertigo") on Tayller, giant behind
      const k = ease(t), d = lerp(4.2, 1.9, k), fovv = lerp(24, 52, k);
      pos = [SCH[0] - d * 0.96, 1.05, SCH[2] + d * 0.28]; look = [SCH[0], 1.0 + k * 0.15, SCH[2]]; fov = fovv; break; }
    case 'saida': { // low heroic arc
      const a = lerp(-0.55, 0.35, ease(t)), r = lerp(3.4, 2.8, t);
      pos = [SCH[0] - Math.cos(a) * r, 0.45, SCH[2] + Math.sin(a) * r]; look = [SCH[0] + 1, 1.6, SCH[2] - 0.3]; fov = 40; roll = lerp(3, -2, t); break; }
  }
  if (shake) { pos = pos.map((v, i) => v + nz(f, i * 4.1) * 0.06 * shake); roll += nz(f, 9) * 2.5 * shake; }
  return { pos, look, fov, roll, flash: S.id === 'puf' ? Math.max(0, 0.5 - (f - S.a - 2) * 0.12) * (f >= S.a + 2 ? 1 : 0) : 0 };
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const subj = S.id === 'fofo' ? [-0.35, 0.3, -7.9] : S.id === 'escola' ? [66, 2, 0] : C.look;
  return { focus: dist(C.pos, subj), cinf: S.id === 'hook' ? 4 : S.id === 'escola' ? 3 : 10 };
};
export const worldAt = (f) => ({ night: false });

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], tint = S.light === 'golden' ? '#ffe0c4' : '#ffffff';
  const TAY = (o, pos, extra = {}) => out.push({ key: 'tay' + JSON.stringify(o), draw: (p) => T.tayllerFront(p, 'robusto', o), x: pos[0], y: pos[1], z: pos[2], tint, ...extra });
  const BICHO = (o, pos, s, extra = {}) => out.push({ key: 'b' + JSON.stringify([o, s]), draw: (p) => T.bicho(p, o), x: pos[0], y: pos[1], z: pos[2], s, tint, ...extra });
  const blink = (f % 97) < 4;
  const bnc = (k) => Math.round(((f * 0.06 + k) % 1) * 12) / 12;
  switch (S.id) {
    case 'hook': TAY({ expr: f > sec(3.3) ? 'shock' : 'neutral', look: 0, blink, seed: 5 }, STREET); break;
    case 'legal': TAY({ expr: 'grin', blink, seed: 5 }, STREET); break;
    case 'mae': TAY({ expr: 'smile', look: -0.6, blink, seed: 5, wave: 0.4 }, DOOR); break;
    case 'puf': {
      TAY({ expr: f < S.a + 3 ? 'smile' : 'shock', look: 0.5, seed: 5 }, DOOR);
      const k = pop((f - S.a - 3) / 12); if (k > 0.02) BICHO({ mood: 'happy', bounce: 0, look: -0.5 }, [-0.35, 0.03, -7.9], 0.5 * k);
      break; }
    case 'fofo': TAY({ expr: 'nervous', look: 0.5, seed: 5 }, DOOR); BICHO({ mood: 'happy', bounce: bnc(0), look: 0 }, [-0.35, 0.03, -7.9], 0.5); break;
    case 'dia2': case 'dois': case 'crescem': {
      const x = walkX(f), walking = f < sec(20.4);
      TAY({ expr: S.id === 'crescem' ? 'shock' : 'nervous', seed: 5, mode: walking ? 'stroll' : 'stand', phase: walking ? Math.round(((f / 30) * 1.7 % 1) * 16) / 16 : 0, look: S.id === 'crescem' ? -0.4 : 0 }, [x, 0.16, -5.3]);
      const g = S.id === 'crescem' ? 0.5 + 0.75 * smooth(ramp(f, sec(21.0), sec(23.8))) : 0.5;
      const gq = Math.round(g * 40) / 40;
      BICHO({ mood: S.id === 'crescem' ? 'grin' : 'happy', bounce: bnc(0.3), look: 0.6 }, [x - 1.5, 0.16, -5.7], gq);
      if (S.id !== 'dia2') { const k = S.id === 'dois' ? pop((f - S.a - 2) / 12) : 1; if (k > 0.02) BICHO({ mood: S.id === 'crescem' ? 'grin' : 'happy', bounce: bnc(0.7), look: 0.4, seed: 8, col: '#7b6cf0' }, [x - 1.0, 0.16, -4.75], gq * k); }
      break; }
    case 'escola': case 'olham': case 'saida': {
      const o = S.id === 'escola' ? { expr: 'neutral', seed: 5, blink } : S.id === 'olham' ? { expr: 'nervous', look: 0.3, seed: 5 } : { expr: 'stern', seed: 5, blink };
      TAY(o, SCH);
      const k = S.id === 'escola' ? pop((f - sec(26.9)) / 18) : 1;
      if (k > 0.02) BICHO({ mood: S.id === 'saida' ? 'angry' : 'grin', bounce: bnc(0.1) * 0.5, look: -0.5 }, GIANT, 10 * k, { shadow: true });
      break; }
  }
  return out;
};
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  const puff = (f0, pos, s) => { const t = (f - f0) / 14; if (t >= 0 && t < 1) { const q = Math.round(t * 20) / 20; out.push(FX('pf' + q + s, (p) => { p.g.translate(75, 520); p.g.scale(1.5, 1.5); T.fxPuff(p, q); }, pos, s)); out.push(FX('bu' + q + s, (p) => { p.g.translate(50, 380); T.fxBurst(p, q, '#fff3b0', 12, 40, 240); }, [pos[0], pos[1] + 0.1, pos[2] + 0.05], s)); } };
  if (S.id === 'puf') puff(S.a + 2, [-0.35, 0.03, -7.85], 0.7);
  if (S.id === 'dois') puff(S.a + 1, [walkX(f) - 1.0, 0.16, -4.7], 0.7);
  if (S.id === 'escola') puff(sec(26.85), [GIANT[0], 0, GIANT[2] + 1], 6);
  return out;
};
