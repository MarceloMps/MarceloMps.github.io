// Character test sheet for Tayller: one frame = one panel (stills only).
export const FPS = 30, DECK = 6;
const POS = [-21.5, DECK, 0];
const OUT = ['classico', 'escola', 'inverno', 'pijama'];
const EXPR = ['neutral', 'grin', 'shock', 'nervous', 'laugh', 'stern'];
// frames 0-3 outfits (full body), 4-9 expressions (close-up), 10 golden-hour wave, 11 night
export const SHOTS = [
  ...OUT.map((o, i) => ({ id: 'out', a: i, b: i, light: 'day', outfit: o, expr: 'grin' })),
  ...EXPR.map((e, i) => ({ id: 'face', a: 4 + i, b: 4 + i, light: 'day', outfit: 'classico', expr: e })),
  { id: 'golden', a: 10, b: 10, light: 'golden', outfit: 'classico', expr: 'smile_closed' },
  { id: 'night', a: 11, b: 11, light: 'night', outfit: 'pijama', expr: 'nervous' },
];
export const TOTAL = SHOTS.length;
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[0];

export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.12, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 10 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 10 },
  night: { az: 220, el: 35, sky: '#4a5f9a', ground: '#232a40', hemi: 0.75, sun: '#a9c4ff', sunI: 1.3, fog: '#22305a', fogNear: 30, fogFar: 400,
    skyTop: '#0d1636', skyHor: '#2c3f78', sunDisc: '#e8f0ff', sunSize: 0.002, sat: 1.05, gain: '#d8e2ff', lift: '#05081a', waterDeep: '#14244a', waterShal: '#2a4680',
    glint: '#c8d8ff', vig: 0.34, shadowExt: 10 },
};
export const lightFor = (S) => ({ ...LIGHTS[S.light] });

export const camAt = (f) => {
  const S = shotAt(f);
  if (S.id === 'face') return { pos: [-19.3, 7.0, 0.2], look: [-21.5, 6.92, 0], fov: 31, roll: 0, flash: 0 };
  if (S.id === 'golden') return { pos: [-18.6, 6.7, 1.6], look: [-21.5, 6.65, 0], fov: 36, roll: -3, flash: 0 };
  if (S.id === 'night') return { pos: [-18.9, 6.45, -0.9], look: [-21.5, 6.75, 0], fov: 38, roll: 4, flash: 0 };
  return { pos: [-18.85, 6.8, 0.12], look: [-21.5, 6.62, 0], fov: 34, roll: 0, flash: 0 };
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const C = camAt(f), S = shotAt(f); return { focus: dist(C.pos, [-21.5, 6.9, 0]), cinf: S.id === 'face' ? 12 : 9 }; };

export const worldAt = () => ({ collapse: 0, banner: 'fall', bannerFall: -1, old: false, braceFall: 0, helmet: null });

export const actorsAt = (f, T) => {
  const S = shotAt(f), tint = S.light === 'golden' ? '#ffe2c8' : S.light === 'night' ? '#c8d4ff' : '#ffffff';
  const o = { expr: S.expr, look: S.id === 'night' ? -0.6 : 0, seed: 5 };
  if (S.id === 'golden') o.wave = 0.6;
  return [{ key: 'tay' + JSON.stringify([S.outfit, o]), draw: (p) => T.tayllerFront(p, S.outfit, o), x: POS[0], y: POS[1], z: POS[2], tint }];
};
export const fxAt = () => [];
