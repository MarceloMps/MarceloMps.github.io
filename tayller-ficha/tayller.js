
// ---------------- Tayller (Mundo do Tayller): kid build, red cap with a white star is his fixed signature ----------------
const TAY_SKIN = "#f5c9a0", CAP_RED = "#e2302c", TEE = "#ffcf2e";
export const TAY_OUTFITS = {
  jovem: { jacket: "#3e7cb1", pants: "#7d8a4a", boots: "#f4f1ea", logo: "open", cargo: true, sneaker: "#e2302c" },
  classico: { jacket: TEE, pants: "#3f63c4", boots: "#e2453c", logo: "star" },
  escola: { jacket: "#2c3e75", pants: "#6b6f7a", boots: "#2b2230", logo: "tie" },
  inverno: { jacket: "#1fa58f", pants: "#3b3f52", boots: "#7a4a2a", logo: "scarf" },
  pijama: { jacket: "#8fc8ff", pants: "#8fc8ff", boots: "#f4f1ea", logo: "moon" },
};
const starPts = (cx, cy, r, rot = 0) => {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
};
const LIMB = 1.75;

/** Tayller front view. key = outfit name; opts are bodyFront opts (expr, blink, look, facing, wave, mode, phase) */
export const tayllerFront = (p, key, opts = {}) => {
  const base = TAY_OUTFITS[key] || TAY_OUTFITS.jovem;
  const o = { ...base, hat: "cap", cap: CAP_RED, build: "kid", skin: TAY_SKIN, belt: null, nobuttons: true, limb: LIMB, capCut: 0.25, brimLite: true };
  const seed = opts.seed ?? 5, facing = opts.facing ?? 0, light = opts.light ?? DEF_LIGHT;
  bodyFront(p, o, { mode: "stand", ...opts, seed, facing, tilt: 0, headTilt: 0 });
  // geometry, same formulas as bodyFront (stand mode, no tilt)
  const H = headBlob(seed, 112, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const torsoBot = sole - 1.0 * HH, chin = torsoBot - 0.85 * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const Ta = ((0.72 / 2) * W) / 1.06, tcx = 300 + 3 * u * facing, ow = 5 * u, thick = thickAngle(light);
  const T = { a: Ta, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tp = blobPts(tcx, torsoBot - T.b, T);
  p.rot = null;
  // cargo pockets on the thighs + sneaker stripes
  if (base.cargo) {
    for (const side of [-1, 1]) {
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, y = torsoBot + 0.36 * HH, x = hx + (fx - hx) * 0.45 + side * 5.5 * u;
      const pw = 4.6 * u, ph = 0.24 * HH;
      p.poly([[x - pw, y - ph / 2], [x + pw, y - ph / 2], [x + pw, y + ph / 2], [x - pw, y + ph / 2]], mix(base.pants, INK, 0.35), 1.5 * u);
      p.poly([[x - pw - u, y - ph / 2 - 1.5 * u], [x + pw + u, y - ph / 2 - 1.5 * u], [x + pw + u, y - ph / 2 + 4 * u], [x - pw - u, y - ph / 2 + 4 * u]], mix(base.pants, INK, 0.25), 1.5 * u);
      p.dot(x, y - ph / 2 + 1.2 * u, 1.3 * u, "#2a2a22");
      const fy = sole - 4 * u;
      p.stroke([[fx + side * 1 * u, fy], [fx + side * 9 * u, fy + 0.3 * u]], 3 * u, base.sneaker);
    }
  }
  // chest detail
  if (base.logo === "open") { // open jacket over the yellow star tee
    const top = chin + 0.06 * HH, bot = torsoBot + 0.1 * HH, w0 = 0.4 * Ta, w1 = 0.46 * Ta;
    const strip = [[tcx - w0, top], [tcx + w0, top], [tcx + w1, bot], [tcx - w1, bot]];
    p.clip(tp, () => {
      p.gradFill(strip, TEE, mul(TEE, SH_CLOTH), light);
      p.poly(starPts(tcx, chin + 0.4 * HH, 0.105 * HH), "#e2302c", 2 * u);
      for (const s of [-1, 1]) { // lining edge + zipper teeth
        p.band([[tcx + s * w0, top], [tcx + s * w1, bot]], "#f08a2c", 3.2 * u, 1.3 * u);
        for (let k = 0; k < 7; k++) { const t = (k + 0.5) / 7, x = tcx + s * (w0 + (w1 - w0) * t + 3 * u), y = top + (bot - top) * t; p.stroke([[x, y], [x + s * 2 * u, y]], 1.1 * u, "#d8dde4"); }
      }
      p.band([[tcx - 1.4 * Ta, torsoBot - 0.05 * HH], [tcx + 1.4 * Ta, torsoBot - 0.05 * HH]], mix(base.jacket, INK, 0.3), 0.09 * HH, 1.4 * u);
      p.stroke([[tcx - 0.9 * Ta, chin + 0.42 * HH], [tcx - 0.62 * Ta, chin + 0.47 * HH]], 1.6 * u); // pocket seams
      p.stroke([[tcx + 0.9 * Ta, chin + 0.42 * HH], [tcx + 0.62 * Ta, chin + 0.47 * HH]], 1.6 * u);
    });
    const below = [[0, chin + 0.12 * HH], [600, chin + 0.12 * HH], [600, 1000], [0, 1000]];
    p.clip(below, () => p.inkRing(tp, ow, thick)); // re-ink the torso edge, but never over the head
  } else if (base.logo === "star") {
    p.poly(starPts(tcx, chin + 0.42 * HH, 0.17 * HH), "#e2302c", 2.4 * u);
  } else if (base.logo === "tie") {
    p.poly([[tcx - 0.42 * Ta, chin - 0.02 * HH], [tcx, chin + 0.2 * HH], [tcx + 0.42 * Ta, chin - 0.02 * HH]], "#f4f1ea", 2 * u);
    p.poly([[tcx - 5 * u, chin + 0.06 * HH], [tcx + 5 * u, chin + 0.06 * HH], [tcx + 7 * u, chin + 0.6 * HH], [tcx, chin + 0.7 * HH], [tcx - 7 * u, chin + 0.6 * HH]], "#d6332f", 2 * u);
  } else if (base.logo === "scarf") {
    p.band([[tcx - 0.95 * Ta, chin + 0.05 * HH], [tcx + 0.95 * Ta, chin + 0.05 * HH]], "#e2302c", 0.14 * HH, 1.8 * u, "round");
    p.poly([[tcx + 0.25 * Ta, chin + 0.08 * HH], [tcx + 0.6 * Ta, chin + 0.1 * HH], [tcx + 0.55 * Ta, chin + 0.55 * HH], [tcx + 0.3 * Ta, chin + 0.52 * HH]], "#e2302c", 2 * u);
  } else if (base.logo === "moon") {
    const mx = tcx - 0.25 * Ta, my = chin + 0.4 * HH, r = 0.13 * HH;
    p.ell(mx, my, r, r, "#ffd84a", 2 * u);
    p.ell(mx + 0.45 * r, my - 0.2 * r, r * 0.85, r * 0.85, base.jacket, 0);
  }
  // cap star (rotates with the head tilt like the cap itself)
  const sp = rotPts(starPts(300 + 2 * u * facing, crown + 0.14 * HH, 0.07 * HH), H.rot, 300, hc);
  p.poly(sp, "#ffffff", 1.6 * u);
};
