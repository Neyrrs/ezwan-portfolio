// The plain photo at the end of the page: takes the pale fringe of the old
// background off the cut-out's edge and saves it as WebP with transparency.
import sharp from "sharp";

const { data, info } = await sharp("scripts/src/front-cut.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const n = w * h;

const blur = (src, r) => {
  // Three box passes are close enough to a Gaussian.
  let a = src;
  for (let pass = 0; pass < 3; pass++) {
    for (const [len, count, step, jump] of [[w, h, 1, w], [h, w, w, 1]]) {
      const b = new Float32Array(n);
      for (let k = 0; k < count; k++) {
        const o = k * jump;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += a[o + Math.min(len - 1, Math.max(0, i)) * step];
        for (let i = 0; i < len; i++) {
          b[o + i * step] = sum / (2 * r + 1);
          sum += a[o + Math.min(len - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step];
        }
      }
      a = b;
    }
  }
  return a;
};
const clamp = (v) => Math.min(1, Math.max(0, v));

const alpha = Float32Array.from({ length: n }, (_, i) => data[i * 4 + 3] / 255);
// The bottom edge is the edge of the photo, not of the person: leave it be.
const near = blur(alpha, 3);
const inner = near.map((v) => (v > 0.985 ? 1 : 0));
const weight = blur(inner, 3);
const keep = blur(inner, 1);
// Between strands of hair the old background shines through further in. Near the
// edge, anything much paler than the person right beside it is background too.
const band = blur(alpha, 9).map((v) => clamp((0.999 - v) / 0.02));
const deep = blur(alpha, 8).map((v) => (v > 0.97 ? 1 : 0));
const deepWeight = blur(deep, 9);
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const beside = [0, 1, 2].map((c) => blur(Float32Array.from({ length: n }, (_, i) => data[i * 4 + c] * deep[i]), 9).map((v, i) => (deepWeight[i] > 0.002 ? v / deepWeight[i] : -1)));
const pale = Float32Array.from({ length: n }, (_, i) => {
  if (beside[0][i] < 0) return 0;
  const here = lum(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const there = lum(beside[0][i], beside[1][i], beside[2][i]);
  // Only where the person is dark: hair and suit. Skin and shirt are meant to be light.
  return band[i] * clamp((here - there - 22) / 30) * clamp((95 - there) / 30);
});
const thin = blur(pale, 1);
const out = Buffer.alloc(n * 4);
for (let c = 0; c < 3; c++) {
  // Colour from safely inside the person, carried out to the edge.
  const carried = blur(Float32Array.from({ length: n }, (_, i) => data[i * 4 + c] * inner[i]), 3);
  for (let i = 0; i < n; i++) {
    const inside = weight[i] > 0.002 ? carried[i] / weight[i] : data[i * 4 + c];
    const base = data[i * 4 + c] * keep[i] + inside * (1 - keep[i]);
    out[i * 4 + c] = Math.round(beside[c][i] < 0 ? base : base * (1 - thin[i]) + beside[c][i] * thin[i]);
  }
}
const soft = blur(alpha, 1);
for (let i = 0; i < n; i++) out[i * 4 + 3] = Math.round(255 * clamp((soft[i] - 0.5) / 0.42));

const res = await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile("public/ezwan-ibnu-yassar.webp");
console.log(res.width, res.height, Math.round(res.size / 1024) + " KB");
