/**
 * Packs the phone version of the cake opening into public/intro/tall/turn.bin:
 *   node scripts/intro-turn.mjs      (after intro-frames.mjs and intro-motion.py)
 * Phones keep every one of these pictures in graphics memory (src/lib/cake-turn.ts), so they are close to
 * the size a phone shows and there is one set only. First every third picture, enough to turn the whole
 * cake early on, then the ones in between. Same layout as lite.bin (see intro-lite.mjs).
 */
import fs from "node:fs";
import sharp from "sharp";

const SIZE = [960, 788];
const { angles } = JSON.parse(fs.readFileSync("public/intro/motion.json", "utf8"));
// Pictures closer together than this add nothing: drawing in between covers it.
const ids = [];
angles.forEach((a, i) => {
  if (!ids.length || a - angles[ids.at(-1)] >= 0.8) ids.push(i);
});
const order = [...ids.filter((_, k) => k % 3 === 0 || k === ids.length - 1), ...ids.filter((_, k) => k % 3 && k !== ids.length - 1)];

const dir = "public/intro/tall";
const pics = await Promise.all(
  order.map((i) => sharp(`${dir}/${String(i).padStart(3, "0")}.webp`).resize(...SIZE, { fit: "fill" }).webp({ quality: 82, effort: 6, smartSubsample: true }).toBuffer()),
);
const head = Buffer.from(JSON.stringify(order.map((id, k) => [id, pics[k].length])));
const size = Buffer.alloc(4);
size.writeUInt32LE(head.length);
const out = Buffer.concat([size, head, ...pics]);
fs.writeFileSync(`${dir}/turn.bin`, out);
console.log(order.length, "frames", (out.length / 1e6).toFixed(2) + " MB");
