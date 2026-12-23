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

const LIST = [['ots', 0, 'day'], ['corre', 3.2, 'day']];
export const TOTAL = sec(8.4);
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

const SCH = [61, 0, 1.2], GIANT = [72, 0, -0.5];
const runX = (f) => lerp(60.5, 47, ramp(f, sec(3.2), sec(8.4)));
export const camAt = (f) => {
  const S = shotAt(f), t = (f - S.a) / Math.max(1, S.b - S.a);
  if (S.id === 'ots') { const k = ease(t); return { pos: L3([57.4, 1.25, 3.0], [58.0, 1.2, 2.8], k), look: [GIANT[0], lerp(2.4, 3.0, k), GIANT[2] - 1.6], fov: 44, roll: lerp(0, 2, k), flash: 0 }; }
  const x = runX(f); return { pos: [x + 1.8, 1.3, 6.4], look: [x + 1.9, 1.5, 1.0], fov: 50, roll: Math.sin(f * 0.5) * 0.6, flash: 0 };
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const S = shotAt(f), C = camAt(f); return { focus: S.id === 'ots' ? dist(C.pos, GIANT) : dist(C.pos, [runX(f), 1, 1.2]), cinf: 8 }; };
export const worldAt = () => ({ night: false });
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'ots') {
    out.push({ key: 'back', draw: (p) => T.tayllerBack(p, 'robusto', {}), x: SCH[0], y: 0, z: SCH[2] });
    out.push({ key: 'g' + (f % 24 < 12), draw: (p) => T.bicho(p, { mood: 'grin', bounce: f % 24 < 12 ? 0.25 : 0, look: 0 }), x: GIANT[0], y: 0, z: GIANT[2], s: 8 });
  } else {
    const x = runX(f), ph = Math.round(((f / 30) * 2.4 % 1) * 16) / 16;
    out.push({ key: 'run' + ph, draw: (p) => T.tayllerSide(p, 'robusto', { expr: 'shock', mode: 'march', phase: ph, stride: 1.05, stomp: 1.3 }), x, y: 0, z: 1.2, flip: true });
    const bx = x + lerp(6.5, 4.2, ramp(f, sec(3.2), sec(8.4))), b = Math.round(((f * 0.09) % 1) * 8) / 8;
    out.push({ key: 'gb' + b, draw: (p) => T.bicho(p, { mood: 'angry', bounce: b, look: -0.8 }), x: bx, y: Math.abs(Math.sin(f * 0.28)) * 0.5, z: 0.2, s: 3.2, blob: false });
  }
  return out;
};
export const fxAt = () => [];
