/**
 * Pre-blurred stills of the cake's last frame, so phones never have to blur a
 * full screen live. Run after scripts/intro-frames.mjs:
 *   node scripts/intro-soft.mjs
 * Writes public/intro/{wide,tall}/soft.webp (light) and blur.webp (heavy).
 */
import sharp from "sharp";

// x,y: where the frames sit in the scene (.intro-cake in globals.css). k: scene pixels per screen pixel.
const SCENES = { wide: { x: 840, y: 404, k: 1.75 }, tall: { x: 82, y: 992, k: 3.3 } };
const LEVELS = { soft: { blur: 8, shrink: 2.5 }, blur: { blur: 32, shrink: 5 } };

for (const [name, sc] of Object.entries(SCENES)) {
  const dir = `public/intro/${name}`;
  const scene = await sharp(`${dir}/bg.webp`)
    .composite([{ input: `${dir}/191.webp`, left: sc.x, top: sc.y }])
    .removeAlpha()
    .png()
    .toBuffer();
  const { width } = await sharp(scene).metadata();
  for (const [file, l] of Object.entries(LEVELS)) {
    const soft = await sharp(scene).blur(l.blur * sc.k).png().toBuffer();
    const info = await sharp(soft)
      .resize({ width: Math.round(width / l.shrink) })
      .webp({ quality: 94, smartSubsample: true })
      .toFile(`${dir}/${file}.webp`);
    console.log(name, file, `${info.width}x${info.height}`, (info.size / 1024).toFixed(0) + " KB");
  }
}
