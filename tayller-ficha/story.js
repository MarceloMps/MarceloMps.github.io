// Character test sheet v2 for Tayller: one frame = one panel (stills only). Render 9-10 with HASH=#wide (16:9).
export const FPS = 30, DECK = 6;
const POS = [-21.5, DECK, 0];
const EXPR = ['neutral', 'grin', 'shock', 'nervous', 'laugh', 'stern'];
export const SHOTS = [
  { id: 'out', a: 0, b: 0, light: 'day', outfit: 'classico', expr: 'grin' },
  { id: 'out', a: 1, b: 1, light: 'day', outfit: 'jovem', expr: 'grin' },
  { id: 'face', a: 2, b: 2, light: 'day', outfit: 'jovem', expr: 'smile' },
  ...EXPR.map((e, i) => ({ id: 'face', a: 3 + i, b: 3 + i, light: 'day', outfit: 'jovem', expr: e })),
  { id: 'wide', a: 9, b: 9, light: 'day', outfit: 'jovem', expr: 'grin', wave: true },
  { id: 'low', a: 10, b: 10, light: 'golden', outfit: 'jovem', expr: 'smile' },
];
export const TOTAL = SHOTS.length;
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[0];

export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 12 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 12 },
};
export const lightFor = (S) => ({ ...LIGHTS[S.light] });

export const camAt = (f) => {
  const S = shotAt(f);
  if (S.id === 'face') return { pos: [-19.3, 7.0, 0.2], look: [-21.5, 6.92, 0], fov: 31, roll: 0, flash: 0 };
  if (S.id === 'wide') return { pos: [-15.2, 7.5, 2.4], look: [-21.5, 6.9, -0.3], fov: 32, roll: 0, flash: 0 };
  if (S.id === 'low') return { pos: [-19.4, 6.25, 1.0], look: [-21.5, 7.0, 0], fov: 36, roll: -4, flash: 0 };
  return { pos: [-18.85, 6.8, 0.12], look: [-21.5, 6.62, 0], fov: 34, roll: 0, flash: 0 };
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const C = camAt(f), S = shotAt(f); return { focus: dist(C.pos, [-21.5, 6.9, 0]), cinf: S.id === 'face' ? 12 : S.id === 'wide' ? 5 : 9 }; };

export const worldAt = () => ({ collapse: 0, banner: 'fall', bannerFall: -1, old: false, braceFall: 0, helmet: null });

export const actorsAt = (f, T) => {
  const S = shotAt(f), tint = S.light === 'golden' ? '#ffe2c8' : '#ffffff';
  const o = { expr: S.expr, look: 0, seed: 5 };
  if (S.wave) o.wave = 0.5;
  return [{ key: 'tay' + JSON.stringify([S.outfit, o]), draw: (p) => T.tayllerFront(p, S.outfit, o), x: POS[0], y: POS[1], z: POS[2], tint }];
};
export const fxAt = () => [];
