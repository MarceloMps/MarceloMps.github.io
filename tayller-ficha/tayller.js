
// ---------------- Tayller (Mundo do Tayller): kid build, red cap with a white star is his fixed signature ----------------
const TAY_SKIN = "#f5c9a0", CAP_RED = "#e2302c";
export const TAY_OUTFITS = {
  classico: { jacket: "#ffcf2e", pants: "#3f63c4", boots: "#e2453c", logo: "star" },
  escola: { jacket: "#2c3e75", pants: "#6b6f7a", boots: "#2b2230", logo: "tie" },
  inverno: { jacket: "#1fa58f", pants: "#3b3f52", boots: "#7a4a2a", logo: "scarf" },
  pijama: { jacket: "#8fc8ff", pants: "#8fc8ff", boots: "#f4f1ea", logo: "moon" },
};
const starPts = (cx, cy, r, rot = 0) => {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
};

/** Tayller front view. key = outfit name; opts are bodyFront opts (expr, blink, look, facing, wave, mode, phase) */
export const tayllerFront = (p, key, opts = {}) => {
  const base = TAY_OUTFITS[key] || TAY_OUTFITS.classico;
  const o = { ...base, hat: "cap", cap: CAP_RED, build: "kid", skin: TAY_SKIN, belt: null, nobuttons: true };
  const seed = opts.seed ?? 5, facing = opts.facing ?? 0;
  bodyFront(p, o, { mode: "stand", ...opts, seed, facing, tilt: 0, headTilt: 0 });
  // geometry, same formulas as bodyFront (stand mode, no tilt)
  const H = headBlob(seed, 112, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoBot = 975 - 1.0 * HH, chin = torsoBot - 0.85 * HH, hc = chin - H.b, crown = hc - H.b;
  const Ta = ((0.72 / 2) * W) / 1.06, tcx = 300 + 3 * u * facing;
  p.rot = null;
  // chest detail
  if (base.logo === "star") {
    p.poly(starPts(tcx, chin + 0.42 * HH, 0.17 * HH), "#e2302c", 2.4 * u);
  } else if (base.logo === "tie") {
    p.poly([[tcx - 0.42 * Ta, chin - 0.02 * HH], [tcx, chin + 0.2 * HH], [tcx + 0.42 * Ta, chin - 0.02 * HH]], "#f4f1ea", 2 * u);
    p.poly([[tcx - 5 * u, chin + 0.06 * HH], [tcx + 5 * u, chin + 0.06 * HH], [tcx + 7 * u, chin + 0.6 * HH], [tcx, chin + 0.7 * HH], [tcx - 7 * u, chin + 0.6 * HH]], "#d6332f", 2 * u);
    p.poly(starPts(tcx + 0.5 * Ta, chin + 0.3 * HH, 0.06 * HH), "#ffcf2e", 1.4 * u);
  } else if (base.logo === "scarf") {
    p.stroke([[tcx, chin + 0.12 * HH], [tcx, torsoBot - 0.08 * HH]], 1.6 * u, "#0e6b5c");
    p.band([[tcx - 0.95 * Ta, chin + 0.05 * HH], [tcx + 0.95 * Ta, chin + 0.05 * HH]], "#e2302c", 0.14 * HH, 1.8 * u, "round");
    p.poly([[tcx + 0.25 * Ta, chin + 0.08 * HH], [tcx + 0.6 * Ta, chin + 0.1 * HH], [tcx + 0.55 * Ta, chin + 0.55 * HH], [tcx + 0.3 * Ta, chin + 0.52 * HH]], "#e2302c", 2 * u);
    for (const y of [0.25, 0.4]) p.stroke([[tcx + 0.28 * Ta, chin + y * HH], [tcx + 0.58 * Ta, chin + (y + 0.02) * HH]], 1.6 * u, "#ffffff");
  } else if (base.logo === "moon") {
    const mx = tcx - 0.25 * Ta, my = chin + 0.4 * HH, r = 0.13 * HH;
    p.ell(mx, my, r, r, "#ffd84a", 2 * u);
    p.ell(mx + 0.45 * r, my - 0.2 * r, r * 0.85, r * 0.85, base.jacket, 0);
    for (const [dx, dy] of [[0.55, 0.15], [0.35, 0.6], [-0.1, 0.75]]) p.dot(tcx + dx * Ta, chin + dy * HH, 1.8 * u, "#ffffff");
  }
  // cap star (rotates with the head tilt like the cap itself)
  const sp = rotPts(starPts(300 + 2 * u * facing, crown + 0.16 * HH, 0.075 * HH), H.rot, 300, hc);
  p.poly(sp, "#ffffff", 1.6 * u);
};
