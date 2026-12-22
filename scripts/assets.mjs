// Turns the original screenshots and certificates into web-sized files.
// Usage: node scripts/assets.mjs <path to the old portfolio's public folder>
import sharp from "sharp";
import fs from "node:fs";
const src = process.argv[2];
if (!src) throw new Error("Pass the path to the source public folder");
const out = "public";
const shots = [
  // the 1366 px captures include the browser scrollbar and a loading bar: crop both
  ["projects/solera.png", "projects/solera.webp", { left: 0, top: 2, width: 1350, height: 764 }],
  ["projects/solearn.png", "projects/solearn.webp", { left: 0, top: 2, width: 1350, height: 762 }],
  ["projects/giunco.png", "projects/giunco.webp", { left: 0, top: 2, width: 1362, height: 766 }],
  ["projects/Astrocheck.png", "projects/astrocheck.webp", null],
];
await Promise.all([
  ...shots.map(([a, b, crop]) => {
    let s = sharp(`${src}/${a}`).flatten({ background: "#fff" });
    if (crop) s = s.extract(crop);
    return s.resize(1360, 765, { fit: "cover", position: "top" }).webp({ quality: 86 }).toFile(`${out}/${b}`);
  }),
  // this scan is stored sideways
  sharp(`${src}/certificates/bnsp-uiux.png`).rotate(90).webp({ quality: 84 }).toFile(`${out}/certificates/bnsp-multimedia.webp`),
  sharp(`${src}/certificates/idn.jpeg`).webp({ quality: 84 }).toFile(`${out}/certificates/idn-programmer.webp`),
  sharp(`${src}/certificates/alustech.png`).webp({ quality: 84 }).toFile(`${out}/certificates/alus-internship.webp`),
  sharp(`${src}/certificates/ketos.png`).webp({ quality: 80 }).toFile(`${out}/certificates/osis-president.webp`),
]);
fs.copyFileSync(`${src}/docs/CV-EZWAN.pdf`, `${out}/docs/CV-Ezwan-Ibnu-Yassar.pdf`);
for (const d of ["projects", "certificates", "docs"]) for (const f of fs.readdirSync(`${out}/${d}`)) {
  const p = `${out}/${d}/${f}`; const kb = (fs.statSync(p).size / 1024).toFixed(0);
  console.log(p, kb + " KB", f.endsWith("webp") ? (({ width, height }) => `${width}x${height}`)(await sharp(p).metadata()) : "");
}
