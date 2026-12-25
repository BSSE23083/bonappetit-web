/**
 * Packs the phone version of the cake opening into public/intro/tall/:
 *   node scripts/intro-turn.mjs      (after intro-frames.mjs, intro-motion.py and intro-soft.mjs)
 * turn-1.bin  about every third picture, enough to turn the whole cake; loaded right with the page
 * turn-2.bin  the ones in between
 * start.webp  the whole scene as it looks at the first of them, shown until the cake can turn
 * Phones keep every picture in graphics memory (src/lib/cake-turn.ts), so they are close to the size
 * a phone shows and there is one set only. Same layout as lite.bin (see intro-lite.mjs).
 */
import fs from "node:fs";
import sharp from "sharp";

const SIZE = [960, 788];
/** Before this frame the cake in the video sinks a little without turning, which looks like a hop. */
const FIRST = 28;
/** Where the frames sit in the scene (.intro-cake in globals.css). */
const AT = { left: 82, top: 992 };
const dir = "public/intro/tall";
const file = (i) => `${dir}/${String(i).padStart(3, "0")}.webp`;

const { angles } = JSON.parse(fs.readFileSync("public/intro/motion.json", "utf8"));
// Pictures closer together than this add nothing: drawing in between covers it.
const ids = [];
angles.forEach((a, i) => {
  if (i >= FIRST && (!ids.length || a - angles[ids.at(-1)] >= 0.8)) ids.push(i);
});
// About every third, but never further apart than the player can bridge (MAX_TURN in cake-player.ts).
const firstSet = new Set([0, ids.length - 1]);
let prev = 0;
for (let k = 1; k < ids.length - 1; k++) {
  if (k - prev < 3 && angles[ids[k + 1]] - angles[ids[prev]] <= 4.2) continue;
  firstSet.add(k);
  prev = k;
}
const early = (k) => firstSet.has(k);

for (const [name, list] of [["turn-1", ids.filter((_, k) => early(k))], ["turn-2", ids.filter((_, k) => !early(k))]]) {
  const pics = await Promise.all(list.map((i) => sharp(file(i)).resize(...SIZE, { fit: "fill" }).webp({ quality: 82, effort: 6, smartSubsample: true }).toBuffer()));
  const head = Buffer.from(JSON.stringify(list.map((id, k) => [id, pics[k].length])));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  const out = Buffer.concat([size, head, ...pics]);
  fs.writeFileSync(`${dir}/${name}.bin`, out);
  console.log(name, list.length, "frames", (out.length / 1e6).toFixed(2) + " MB");
}
const start = await sharp(`${dir}/bg.webp`)
  .composite([{ input: file(FIRST), ...AT }])
  .webp({ quality: 92, smartSubsample: true })
  .toFile(`${dir}/start.webp`);
console.log("start", `${start.width}x${start.height}`, (start.size / 1024).toFixed(0) + " KB");
