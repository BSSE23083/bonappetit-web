/**
 * Packs small copies of the cake's frames into one file per scene, public/intro/{wide,tall}/lite.bin:
 *   node scripts/intro-lite.mjs      (after intro-frames.mjs and intro-motion.py)
 * The player shows them while the cake turns quickly and until the sharp frames have arrived.
 * Layout: header length (uint32, little endian), header [[frame, bytes], …] as JSON, then the pictures in order.
 */
import fs from "node:fs";
import sharp from "sharp";

const { angles } = JSON.parse(fs.readFileSync("public/intro/motion.json", "utf8"));
// The video holds still at the start: frames that add no movement are left out.
const ids = [];
angles.forEach((a, i) => {
  if (!ids.length || a - angles[ids.at(-1)] >= 0.08) ids.push(i);
});

for (const scene of ["wide", "tall"]) {
  const dir = `public/intro/${scene}`;
  const pics = await Promise.all(
    ids.map((i) => sharp(`${dir}/${String(i).padStart(3, "0")}.webp`).resize(640, 526, { fit: "fill" }).webp({ quality: 78, effort: 6, smartSubsample: true }).toBuffer()),
  );
  const head = Buffer.from(JSON.stringify(ids.map((id, k) => [id, pics[k].length])));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  const out = Buffer.concat([size, head, ...pics]);
  fs.writeFileSync(`${dir}/lite.bin`, out);
  console.log(scene, ids.length, "frames", (out.length / 1e6).toFixed(2) + " MB");
}
