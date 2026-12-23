
// ---------------- Tayller (Mundo do Tayller): kid build, red cap with a white star is his fixed signature ----------------
const TAY_SKIN = "#f5c9a0", CAP_RED = "#e2302c", TEE = "#ffcf2e";
// robust street look: puffer jacket over the star tee, wide cargo pants, chunky sneakers
const ROBUSTO = { tw: 0.9, limb: 2.15, legLimb: 2.7, foot: 1.75, armMix: 0.22, legMix: 0.18 };
export const TAY_OUTFITS = {
  robusto: { jacket: "#2f6fb3", pants: "#6f7d45", boots: "#f4f1ea", logo: "puffer", cargo: true, sneaker: "#e2302c", lining: "#f08a2c", ...ROBUSTO },
  robustoNoite: { jacket: "#25324f", pants: "#4f5a3a", boots: "#f4f1ea", logo: "puffer", cargo: true, sneaker: "#ffcf2e", lining: "#e2302c", ...ROBUSTO },
  classico: { jacket: TEE, pants: "#3f63c4", boots: "#e2453c", logo: "star" },
  escola: { jacket: "#2c3e75", pants: "#6b6f7a", boots: "#2b2230", logo: "tie" },
  pijama: { jacket: "#8fc8ff", pants: "#8fc8ff", boots: "#f4f1ea", logo: "moon" },
};
const starPts = (cx, cy, r, rot = 0) => {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
};
// clip to everything outside a polygon (used to keep collars / hoods behind the head)
const clipOutside = (p, pts, fn) => {
  const g = p.g; g.save(); g.beginPath(); g.rect(-200, -200, 1000, 1400);
  pts.forEach(([x, y], i) => { const [X, Y] = p.P(x, y); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath();
  g.clip("evenodd"); fn(); g.restore();
};

/** Tayller front view. key = outfit name; opts are bodyFront opts (expr, blink, look, facing, wave, mode, phase) */
export const tayllerFront = (p, key, opts = {}) => {
  const base = TAY_OUTFITS[key] || TAY_OUTFITS.robusto;
  const o = { limb: 1.75, ...base, hat: "cap", cap: CAP_RED, build: "kid", skin: TAY_SKIN, belt: null, nobuttons: true, capCut: 0.25, brimLite: true };
  const seed = opts.seed ?? 5, facing = opts.facing ?? 0, light = opts.light ?? DEF_LIGHT, mode = opts.mode ?? "stand", phase = opts.phase ?? 0;
  bodyFront(p, o, { mode, ...opts, seed, facing, tilt: 0, headTilt: 0 });
  // geometry, same formulas as bodyFront (no tilt)
  const two = Math.PI * 2, H = headBlob(seed, 112, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, tall = 2.85 * HH;
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = sole - 1.0 * HH + bob, chin = torsoBot - 0.85 * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const Ta = (((o.tw ?? 0.72) / 2) * W) / 1.06, tcx = 300 + 3 * u * facing, ow = 5 * u, thick = thickAngle(light);
  const T = { a: Ta, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tp = blobPts(tcx, torsoBot - T.b, T);
  const headPts = blobPts(300, hc, { ...H, a: H.a * 1.04, b: H.b * 1.04 });
  // cargo pockets + sneaker soles/stripes (legs are not rotated by bodyFront)
  p.rot = null;
  if (base.cargo) {
    const L = mode === "march" ? 60 * 1.25 : mode === "stroll" ? 60 * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]]) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const t = 0.48, x = hx + (fx - hx) * t + side * 6 * u, y = hipY + (fy - hipY) * t;
      const pw = 7.6 * u, ph2 = 0.2 * HH, pc = mix(base.pants, INK, 0.12);
      p.poly([[x - pw, y - ph2 / 2], [x + pw, y - ph2 / 2], [x + pw * 0.92, y + ph2 / 2], [x - pw * 0.92, y + ph2 / 2]], pc, 1.6 * u);
      p.poly([[x - pw - u, y - ph2 / 2 - 2 * u], [x + pw + u, y - ph2 / 2 - 2 * u], [x + pw + u, y - ph2 / 2 + 4.5 * u], [x - pw - u, y - ph2 / 2 + 4.5 * u]], mix(base.pants, INK, 0.25), 1.6 * u);
      p.dot(x, y - ph2 / 2 + 1.3 * u, 1.4 * u, "#2a2a22");
      // knee seam + rolled cuff above the sneaker
      p.stroke([[x - 6 * u - side * 2 * u, y + ph2 / 2 + 0.12 * HH], [x + 4 * u - side * 2 * u, y + ph2 / 2 + 0.13 * HH]], 1.3 * u, mix(base.pants, INK, 0.4));
      p.band([[fx - 9 * u, fy - 7 * u], [fx + 9 * u, fy - 7 * u]], mix(base.pants, INK, 0.3), 4.5 * u, 1.4 * u);
      // chunky sole + stripe
      p.stroke([[fx - side * 4 * u, fy + 3.8 * u], [fx + side * 14.5 * u, fy + 4.2 * u]], 3.4 * u, "#d9d4c8");
      p.stroke([[fx + side * 1 * u, fy - 0.5 * u], [fx + side * 10 * u, fy]], 3.2 * u, base.sneaker);
    }
  }
  p.rot = sway ? [sway * Math.PI / 180, 300, hipY] : null;
  if (base.logo === "puffer") { // open puffer jacket over the yellow star tee, quilted, puffy hood collar
    const top = chin + 0.06 * HH, bot = torsoBot + 0.12 * HH, w0 = 0.3 * Ta, w1 = 0.36 * Ta;
    const strip = [[tcx - w0, top], [tcx + w0, top], [tcx + w1, bot], [tcx - w1, bot]];
    const dark = mix(base.jacket, INK, 0.35);
    p.clip(tp, () => {
      // quilting: curved channels across the jacket body
      for (let k = 1; k <= 4; k++) {
        const y = chin + (0.12 + k * 0.2) * HH;
        p.stroke([[tcx - 1.2 * Ta, y - 0.05 * HH], [tcx - 0.6 * Ta, y + 0.03 * HH], [tcx, y + 0.05 * HH], [tcx + 0.6 * Ta, y + 0.03 * HH], [tcx + 1.2 * Ta, y - 0.05 * HH]], 1.7 * u, dark);
        p.stroke([[tcx - 1.1 * Ta, y - 0.08 * HH], [tcx - 0.55 * Ta, y - 0.015 * HH]], 2.4 * u, "#ffffff30"); // puff highlight
      }
      p.gradFill(strip, TEE, mul(TEE, SH_CLOTH), light);
      p.poly(starPts(tcx, chin + 0.42 * HH, 0.1 * HH), "#e2302c", 2 * u);
      for (const s of [-1, 1]) { // thick zip edges with orange lining
        p.band([[tcx + s * (w0 + 1.5 * u), top], [tcx + s * (w1 + 1.5 * u), bot]], base.lining, 4.2 * u, 1.4 * u);
        for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, x = tcx + s * (w0 + (w1 - w0) * t + 5 * u), y = top + (bot - top) * t; p.stroke([[x, y], [x + s * 2.2 * u, y]], 1.2 * u, "#d8dde4"); }
      }
      p.band([[tcx - 1.4 * Ta, torsoBot - 0.03 * HH], [tcx + 1.4 * Ta, torsoBot - 0.03 * HH]], mix(base.jacket, INK, 0.28), 0.11 * HH, 1.4 * u); // ribbed hem
      for (const s of [-1, 1]) p.poly([[tcx + s * 0.55 * Ta, chin + 0.5 * HH], [tcx + s * 0.88 * Ta, chin + 0.47 * HH], [tcx + s * 0.9 * Ta, chin + 0.52 * HH], [tcx + s * 0.57 * Ta, chin + 0.55 * HH]], dark, 1.2 * u); // pocket flaps
    });
    const below = [[0, chin + 0.1 * HH], [600, chin + 0.1 * HH], [600, 1000], [0, 1000]];
    p.clip(below, () => p.inkRing(tp, ow, thick));
    // puffy hood/collar around the neck, kept behind the head
    clipOutside(p, headPts, () => {
      for (const s of [-1, 1]) {
        const pts = blobPts(tcx + s * 0.52 * Ta, chin + 0.04 * HH, { a: 0.5 * Ta, b: 0.13 * HH, nTop: 2.2, nBot: 2.2, egg: 0, asym: 0, rot: s * 0.22, noise: 0.01, seed: 40 + s });
        p.gradFill(pts, base.jacket, mul(base.jacket, SH_CLOTH), light); p.inkRing(pts, ow * 0.8, thick);
      }
      const hood = blobPts(tcx, chin - 0.06 * HH, { a: 1.02 * Ta, b: 0.13 * HH, nTop: 2.4, nBot: 2.4, egg: 0, asym: 0, rot: 0, noise: 0.01, seed: 44 });
      p.gradFill(hood, base.jacket, mul(base.jacket, SH_CLOTH), light); p.inkRing(hood, ow * 0.8, thick);
    });
  } else if (base.logo === "star") {
    p.poly(starPts(tcx, chin + 0.42 * HH, 0.17 * HH), "#e2302c", 2.4 * u);
  } else if (base.logo === "tie") {
    p.poly([[tcx - 0.42 * Ta, chin - 0.02 * HH], [tcx, chin + 0.2 * HH], [tcx + 0.42 * Ta, chin - 0.02 * HH]], "#f4f1ea", 2 * u);
    p.poly([[tcx - 5 * u, chin + 0.06 * HH], [tcx + 5 * u, chin + 0.06 * HH], [tcx + 7 * u, chin + 0.6 * HH], [tcx, chin + 0.7 * HH], [tcx - 7 * u, chin + 0.6 * HH]], "#d6332f", 2 * u);
  } else if (base.logo === "moon") {
    const mx = tcx - 0.25 * Ta, my = chin + 0.4 * HH, r = 0.13 * HH;
    p.ell(mx, my, r, r, "#ffd84a", 2 * u);
    p.ell(mx + 0.45 * r, my - 0.2 * r, r * 0.85, r * 0.85, base.jacket, 0);
  }
  // cap star (rotates with the head tilt like the cap itself)
  const sp = rotPts(starPts(300 + 2 * u * facing, crown + 0.14 * HH, 0.07 * HH), H.rot, 300, hc);
  p.poly(sp, "#ffffff", 1.6 * u);
  p.rot = null;
};

/** Lie creature ("bicho da mentira"): purple blob with big eyes, horns and tiny feet. mood: happy | grin | angry; bounce 0..1 */
export const bicho = (p, opts = {}) => {
  const { mood = "happy", seed = 3, bounce = 0, col = "#9b5de5", look = 0 } = opts;
  const u = 3, sole = 975, sq = 1 - 0.08 * Math.sin(bounce * Math.PI * 2), ow = 4.5 * u, light = DEF_LIGHT, thick = thickAngle(light);
  const B = { a: 150 / sq, b: 175 * sq, nTop: 2.0, nBot: 2.8, egg: -0.08, asym: 0, rot: 0, noise: 0.012, seed };
  const cy = sole - 30 - B.b, pts = blobPts(300, cy, B);
  for (const s of [-1, 1]) { // feet
    p.ell(300 + s * 70, sole - 18, 42, 20, mix(col, INK, 0.25), ow * 0.8);
  }
  for (const s of [-1, 1]) { // horns
    const hx = 300 + s * 80, hy = cy - B.b * 0.82;
    p.poly([[hx - 22, hy + 14], [hx + s * 30, hy - 70], [hx + 24, hy + 6]], "#ffe8a8", 2.4 * u);
  }
  p.gradFill(pts, col, mul(col, SH_CLOTH), light);
  p.clip(pts, () => { // belly + spots
    p.ell(300, cy + B.b * 0.45, B.a * 0.62, B.b * 0.5, mix(col, "#ffffff", 0.35), 0);
    const r = [[-95, -60, 16], [105, -20, 12], [-110, 50, 10], [80, -95, 9]];
    for (const [x, y, rr] of r) p.ell(300 + x, cy + y, rr, rr * 0.8, mix(col, INK, 0.2), 0);
  });
  p.inkRing(pts, ow, thick);
  for (const s of [-1, 1]) { // arms
    p.stroke([[300 + s * B.a * 0.92, cy + 30], [300 + s * (B.a + 38), cy + (mood === "angry" ? -40 : 60)]], 13 * u, INK);
    p.stroke([[300 + s * B.a * 0.92, cy + 30], [300 + s * (B.a + 38), cy + (mood === "angry" ? -40 : 60)]], 9 * u, mix(col, INK, 0.15));
  }
  const ey = cy - B.b * 0.25;
  for (const s of [-1, 1]) { // eyes
    const ex = 300 + s * 58;
    p.ell(ex, ey, 44, 50, "#ffffff", 2.4 * u);
    p.ell(ex + look * 14 + s * (mood === "angry" ? -6 : 2), ey + 8, 20, 24, INK, 0);
    p.ell(ex + look * 14 + 7, ey - 2, 7, 7, "#ffffff", 0);
    if (mood === "angry") p.stroke([[ex - s * 46, ey - 60], [ex + s * 40, ey - 34]], 5 * u, INK);
  }
  const my = cy + B.b * 0.22;
  if (mood === "happy") p.stroke([[250, my], [275, my + 22], [325, my + 22], [350, my]], 3 * u, INK);
  else { // grin with teeth
    const w = mood === "angry" ? 85 : 70, h = mood === "angry" ? 52 : 38;
    const m = [[300 - w, my - 8], [300 + w, my - 8], [300 + w * 0.6, my + h], [300 - w * 0.6, my + h]];
    p.poly(m, "#5a1830", 2.6 * u);
    for (let k = -3; k <= 3; k++) p.poly([[300 + k * w / 3.6 - 9, my - 6], [300 + k * w / 3.6 + 9, my - 6], [300 + k * w / 3.6, my + 14]], "#ffffff", 1.2 * u);
  }
};
