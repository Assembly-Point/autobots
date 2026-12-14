// Renders the holiday versions of an app's icon: <out>/<season>-180.png (iOS home screen) and <out>/<season>-32.png (browser tab).
// Each is the app's own icon with that holiday's hat and accents drawn over it (see seasonal-art.mjs); the runtime half is seasonal-icons.js.
//
//   node scripts/make-seasonal-icons.mjs --touch public/apple-touch-icon.png --favicon public/icon.svg --out public/seasonal [--corner tl] [--bg "#0b1220"]
//
// --touch    the icon for the home screen: a PNG or SVG, square, and filled edge to edge (iOS rounds the corners itself).
// --favicon  the icon for the tab (default: --touch). A transparent, rounded SVG is fine here.
// --bg       colour that fills transparent pixels in the home-screen icon (required when --touch has any).
// --corner   tr (default) or tl: which top corner wears the hat. Pick the one the logo leaves empty.
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { overlaySvg, SEASON_IDS } from "./seasonal-art.mjs";

const { values } = parseArgs({ options: { touch: { type: "string" }, favicon: { type: "string" }, out: { type: "string" }, bg: { type: "string" }, corner: { type: "string", default: "tr" } } });
if (!values.touch || !values.out) { console.error("usage: make-seasonal-icons.mjs --touch <icon> --out <dir> [--favicon <icon>] [--bg <colour>] [--corner tr|tl]"); process.exit(2); }
if (!["tr", "tl"].includes(values.corner)) { console.error(`--corner must be tr or tl, not ${values.corner}`); process.exit(2); }

/** The icon at size x size: vectors are drawn at that size, rasters are scaled. */
const base = (file, size) => {
  const path = resolve(file);
  const vector = /\.svg$/i.test(path);
  return (vector ? sharp(readFileSync(path), { density: 72 * (size / 64) * 4 }) : sharp(path)).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } });
};
const overlay = (id, size) => sharp(Buffer.from(overlaySvg(id, values.corner)), { density: 72 * (size / 100) * 4 }).resize(size, size).png().toBuffer();

async function render(file, size, id, background) {
  const out = resolve(values.out, `${id}-${size}.png`);
  let image = base(file, size);
  if (background) image = image.flatten({ background });
  const plain = await image.png().toBuffer();
  await sharp(plain).composite([{ input: await overlay(id, size) }]).png({ compressionLevel: 9 }).toFile(out);
  console.log("wrote", out);
}

mkdirSync(resolve(values.out), { recursive: true });
const touchMeta = await base(values.touch, 180).png().toBuffer().then((b) => sharp(b).stats());
if (!touchMeta.isOpaque && !values.bg) { console.error("--touch has transparent pixels: pass --bg <colour> to fill them (iOS paints transparency black)."); process.exit(2); }
for (const id of SEASON_IDS) {
  await render(values.touch, 180, id, values.bg ?? "#ffffff");
  await render(values.favicon ?? values.touch, 32, id);
}
