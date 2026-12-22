// Packs each cut-out photo into one greyscale image of three stacked planes:
// where the dots go (density), which dots are maple (tint), how far forward they sit (depth).
import sharp from "sharp";
const preview = process.argv[2]; // optional folder for dithered previews

const poly = (w, h, pts, blur) => {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><polygon points="${pts.map(([x, y]) => `${x * w},${y * h}`).join(" ")}" fill="#fff"/></svg>`;
  return sharp(Buffer.from(s)).greyscale().blur(blur).extractChannel(0).raw().toBuffer();
};
const V = (a, sx, sy) => a.map(([x, y]) => [x / sx, y / sy]);

const jobs = {
  bass: {
    w: 720, h: 855, erode: 1.2, lo: 0.06, hi: 0.94, mixLocal: 0.62, pow: 1.9, fade: [0.86, 0.975],
    maple: V([[355,565],[395,552],[420,590],[390,640],[395,690],[365,745],[380,770],[408,805],[640,420],[600,345],[660,338],[704,390],[694,475],[640,470],[400,815],[420,850],[485,870],[485,900],[118,900],[118,790],[150,728],[210,703],[290,690],[340,650],[350,610]], 757, 900),
    layers: [
      { z: 0.3, blur: 10, pts: V([[355,565],[395,552],[420,590],[390,640],[365,745],[600,420],[600,335],[704,338],[704,475],[400,815],[485,870],[485,900],[118,900],[118,790],[150,728],[290,690],[340,650]], 757, 900) },
      { z: 0.24, blur: 9, pts: V([[178,565],[275,535],[298,370],[266,235],[312,182],[386,250],[358,350],[360,560],[348,645],[290,652]], 757, 900) },
      { z: 0.1, blur: 8, pts: V([[230,70],[355,30],[368,70],[345,130],[290,140]], 757, 900) },
    ],
  },
};

for (const [name, j] of Object.entries(jobs)) {
  const { w, h } = j, n = w * h;
  const base = sharp(`scripts/src/${name}-cut.png`).resize(w, h, { fit: "fill" });
  const rgba = await base.clone().ensureAlpha().raw().toBuffer();
  const alpha = await sharp(await base.clone().extractChannel(3).raw().toBuffer(), { raw: { width: w, height: h, channels: 1 } }).blur(j.erode).extractChannel(0).raw().toBuffer();
  const lum = await base.clone().flatten({ background: "#000" }).greyscale().extractChannel(0).raw().toBuffer();
  const g = (b) => sharp(b, { raw: { width: w, height: h, channels: 1 } });
  const local = await g(lum).clahe({ width: 90, height: 90, maxSlope: 5 }).extractChannel(0).raw().toBuffer();
  const soft = await g(lum).blur(1.1).extractChannel(0).raw().toBuffer();
  const wide = await g(alpha).blur(34).extractChannel(0).raw().toBuffer();
  const near = await g(alpha).blur(3.2).extractChannel(0).raw().toBuffer();
  const mapleMask = j.maple ? await poly(w, h, j.maple, 1.2) : null;
  const layers = await Promise.all(j.layers.map((l) => poly(w, h, l.pts, l.blur)));

  const dens = Buffer.alloc(n), tint = Buffer.alloc(n), depth = Buffer.alloc(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const m = Math.min(1, Math.max(0, (alpha[i] / 255 - 0.55) / 0.4));
    const L = lum[i] / 255, C = local[i] / 255;
    const r = rgba[i * 4], gg = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    const sat = Math.max(r, gg, b) ? (Math.max(r, gg, b) - Math.min(r, gg, b)) / Math.max(r, gg, b) : 0;
    const xm = Math.max(0, x - 1), xp = Math.min(w - 1, x + 1), ym = Math.max(0, y - 1), yp = Math.min(h - 1, y + 1);
    const edge = Math.min(1, Math.hypot(soft[y * w + xp] - soft[y * w + xm], soft[yp * w + x] - soft[ym * w + x]) / 70);
    const rim = Math.max(0, 1 - near[i] / 255) * 2; // outline, so black cloth still reads on a dark ground
    const f = y / h, fade = 1 - Math.min(1, Math.max(0, (f - j.fade[0]) / (j.fade[1] - j.fade[0])));
    const lv = Math.min(1, Math.max(0, (L - j.lo) / (j.hi - j.lo)));
    const tone = Math.pow((1 - j.mixLocal) * lv + j.mixLocal * C, j.pow);
    let d = m * (0.028 + 0.92 * tone + 0.38 * edge + 0.5 * rim * (1 - L));
    dens[i] = Math.round(255 * Math.min(1, d) * fade * fade);
    tint[i] = mapleMask ? Math.round(255 * m * (mapleMask[i] / 255) * Math.min(1, Math.max(0, (sat - 0.3) / 0.25))) : 0;
    let z = 0.5 * Math.pow(Math.max(0, wide[i] / 255 - 0.35) / 0.65, 0.6) + 0.06 * L;
    j.layers.forEach((l, k) => (z += l.z * (layers[k][i] / 255)));
    depth[i] = Math.round(255 * Math.min(1, z));
  }
  const packed = Buffer.concat([dens, tint, depth]);
  const info = await sharp(packed, { raw: { width: w, height: h * 3, channels: 1 } }).webp({ quality: 82, effort: 6 }).toFile(`public/field/${name}.webp`);
  let sum = 0; for (const v of dens) sum += v / 255;
  console.log(name, `${w}x${h}`, (info.size / 1024).toFixed(0) + " KB", "ink", Math.round(sum));

  if (preview) {
    const N = 90000, k = N / sum, S = 1.5, out = Buffer.alloc(Math.round(w * S) * Math.round(h * S) * 3), W = Math.round(w * S), H = Math.round(h * S);
    for (let i = 0; i < W * H; i++) { out[i * 3] = 42; out[i * 3 + 1] = 18; out[i * 3 + 2] = 16; }
    const e = new Float32Array(n + w + 1); let c = 0;
    for (let y = 0; y < h; y++) { const dir = y % 2 ? -1 : 1; for (let q = 0; q < w; q++) { const x = dir > 0 ? q : w - 1 - q, i = y * w + x;
      const v = Math.min(1, (dens[i] / 255) * k) + e[i], on = v > 0.5 ? 1 : 0, er = v - on;
      if (x + dir >= 0 && x + dir < w) e[i + dir] += er * 7 / 16; if (y + 1 < h) { e[i + w] += er * 5 / 16; if (x - dir >= 0 && x - dir < w) e[i + w - dir] += er * 3 / 16; if (x + dir >= 0 && x + dir < w) e[i + w + dir] += er / 16; }
      if (on) { c++; const X = Math.min(W - 1, Math.round((x + Math.random() * 0.7 - 0.35) * S)), Y = Math.min(H - 1, Math.round((y + Math.random() * 0.7 - 0.35) * S)), o = (Y * W + X) * 3, t = tint[i] / 255; out[o] = 213 + 25 * t; out[o + 1] = 218 - 52 * t; out[o + 2] = 224 - 140 * t; } } }
    await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${preview}/${name}-dots.png`);
    await g(depth).png().toFile(`${preview}/${name}-depth.png`);
    console.log("  preview dots", c);
  }
}
