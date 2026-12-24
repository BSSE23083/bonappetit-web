/**
 * Builds the home-page cake opening from the vertical turntable video:
 *   node scripts/intro-frames.mjs <video.mp4> [wide|tall]
 * Writes public/intro/{wide,tall}/ : bg.webp (whole scene, first frame),
 * empty.webp (the backdrop without the cake) and
 * 000.webp… (only the part of the scene that moves). Needs ffmpeg.
 * Keep SCENES in step with src/components/home/cake-intro.tsx.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const video = process.argv[2];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "intro-"));
// w,h: scene size. s: video scale. cy: where the cake's middle sits (0–1).
const SCENES = {
  // s: 1 keeps the video's own resolution, and below q 80 the white folds turn blotchy.
  wide: { w: 2800, h: 1576, s: 1, cy: 0.545, q: 86 },
  tall: { w: 1284, h: 2782, s: 1, cy: 0.52, q: 86 },
};
// Moving part of the 1080×1920 source, with a little spare background.
const BOX = { x: -20, y: 590, w: 1120, h: 920 };
const even = (n) => Math.round(n / 2) * 2;
const ff = (args) => {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
  if (r.status) process.exit(r.status);
};
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The plate as one calm, even glow: with no cake in front, its streaks would show. */
const calm = (src, w, h) => {
  const C = 30, gw = Math.ceil(w / C), gh = Math.ceil(h / C);
  let g = new Float64Array(gw * gh * 3);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) for (let c = 0; c < 3; c++) {
    let a = 0, n = 0;
    for (let y = j * C; y < Math.min(h, j * C + C); y += 3) for (let x = i * C; x < Math.min(w, i * C + C); x += 3) {
      a += src[(y * w + x) * 3 + c] + src[(y * w + w - 1 - x) * 3 + c]; n += 2; // left and right averaged
    }
    g[(j * gw + i) * 3 + c] = a / n;
  }
  const S = 9, R = S * 3, k = Array.from({ length: R * 2 + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * S * S)));
  const t = k.reduce((a, v) => a + v, 0), lim = (v, m) => Math.max(0, Math.min(m - 1, v));
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const o = new Float64Array(g.length);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) for (let c = 0; c < 3; c++)
      for (let q = -R; q <= R; q++) o[(j * gw + i) * 3 + c] += (k[q + R] / t) * g[(lim(j + q * dy, gh) * gw + lim(i + q * dx, gw)) * 3 + c];
    g = o;
  }
  const out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.max(0, Math.min(gw - 1.001, x / C - 0.5)), v = Math.max(0, Math.min(gh - 1.001, y / C - 0.5));
    const i = u | 0, j = v | 0, a = u - i, b = v - j, noise = (Math.random() + Math.random() - 1) * 1.1;
    for (let c = 0; c < 3; c++) {
      const at = (I, J) => g[(J * gw + I) * 3 + c];
      out[(y * w + x) * 3 + c] = Math.max(0, Math.min(255, Math.round((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b + noise)));
    }
  }
  return out;
};

for (const [name, sc] of Object.entries(SCENES)) {
  if (process.argv[3] && process.argv[3] !== name) continue;
  const vw = even(1080 * sc.s), vh = even(1920 * sc.s);
  const x0 = (sc.w - vw) / 2, y0 = Math.round(sc.h * sc.cy - 1045 * sc.s);
  const scale = `scale=${vw}:${vh}:flags=lanczos:in_color_matrix=bt601`;

  // Average a few frames: the backdrop is still, so this removes its noise.
  const raw = path.join(tmp, name + ".raw");
  ff(["-i", video, "-vf", `fps=2,${scale},format=rgb24`, "-f", "rawvideo", raw]);
  const b = fs.readFileSync(raw), n = b.length / (vw * vh * 3);

  const blur = (e, len, s) => {
    const r = Math.ceil(s * 3), k = []; let t = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp((-i * i) / (2 * s * s)); k.push(v); t += v; }
    const o = new Float64Array(len * 3);
    for (let p = 0; p < len; p++) for (let c = 0; c < 3; c++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += k[i + r] * e[Math.min(len - 1, Math.max(0, p + i)) * 3 + c];
      o[p * 3 + c] = a / t;
    }
    return o;
  };
  const SIG = [5, 12, 25, 50, 90, 150, 220].map((v) => v * sc.s);
  const pick = (pyr, t, i) => { const q = Math.min(SIG.length - 1.001, t * (SIG.length - 1)), k = Math.floor(q), m = q - k; return pyr[k][i] * (1 - m) + pyr[k + 1][i] * m; };
  const line = (len, at) => {
    const e = new Float64Array(len * 3);
    for (let f = 0; f < n; f++) for (let p = 0; p < len; p++) for (let d = 0; d < 8; d++) {
      const i = (f * vw * vh + at(p, d)) * 3;
      for (let c = 0; c < 3; c++) e[p * 3 + c] += b[i + c] / (n * 8);
    }
    return SIG.map((s) => blur(e, len, s));
  };
  const L = line(vh, (y, d) => y * vw + d), R = line(vh, (y, d) => y * vw + vw - 1 - d);

  // 1. extend sideways, for every row of the video
  const W = sc.w, mid = new Float64Array(W * vh * 3);
  for (let y = 0; y < vh; y++) for (let x = 0; x < W; x++) {
    const left = x < W / 2, d = Math.max(0, left ? x0 - x : x - (x0 + vw - 1)), t = Math.min(1, d / (560 * sc.s * 1.4));
    const dark = 1 - 0.55 * ss(0, 1, t);
    for (let c = 0; c < 3; c++) {
      // blend the two sides across the middle so nothing shows behind the cake
      const m = ss(W / 2 - vw / 2, W / 2 + vw / 2, x);
      const v = d > 0 ? pick(left ? L : R, Math.min(1, t * 2.2), y * 3 + c) : pick(L, 0, y * 3 + c) * (1 - m) + pick(R, 0, y * 3 + c) * m;
      mid[(y * W + x) * 3 + c] = v * dark;
    }
  }
  // Inside the video use its own averaged top/bottom rows, which is what the eye compares against
  const plate = Buffer.alloc(W * sc.h * 3);
  const rowOf = (y) => {
    const e = new Float64Array(W * 3);
    for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) e[x * 3 + c] = mid[(y * W + x) * 3 + c];
    return SIG.map((s) => blur(e, W, s));
  };
  const T = rowOf(4), B = rowOf(vh - 5);
  for (let Y = 0; Y < sc.h; Y++) for (let x = 0; x < W; x++) {
    const y = Y - y0, d = y < 0 ? -y : y >= vh ? y - vh + 1 : 0, t = Math.min(1, d / (420 * sc.s * 1.4));
    for (let c = 0; c < 3; c++) {
      const v = d ? pick(y < 0 ? T : B, Math.min(1, t * 2), x * 3 + c) * (1 - 0.35 * ss(0, 1, t)) : mid[(y * W + x) * 3 + c];
      plate[(Y * W + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(v + (Math.random() + Math.random() - 1) * 1.1)));
    }
  }
  // Soft mask: wide fade where there is only backdrop, narrow beside the turntable
  const mask = Buffer.alloc(vw * vh);
  for (let y = 0; y < vh; y++) {
    const Y = y / sc.s, F = (22 + 98 * (1 - ss(960, 1078, Y)) + 230 * ss(1493, 1640, Y)) * sc.s;
    const v = Math.min(ss(0, 260 * sc.s, y), ss(0, 260 * sc.s, vh - 1 - y));
    for (let x = 0; x < vw; x++) mask[y * vw + x] = Math.round(255 * ss(0, F, Math.min(x, vw - 1 - x)) * v);
  }
  const pf = path.join(tmp, name + "-plate.png"), mf = path.join(tmp, name + "-mask.png");
  await sharp(plate, { raw: { width: W, height: sc.h, channels: 3 } }).png().toFile(pf);
  await sharp(mask, { raw: { width: vw, height: vh, channels: 1 } }).toColourspace("b-w").png().toFile(mf);

  const box = { x: even(x0 + BOX.x * sc.s), y: even(y0 + BOX.y * sc.s), w: even(BOX.w * sc.s), h: even(BOX.h * sc.s) };
  const out = path.join("public/intro", name);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const seq = path.join(tmp, name);
  fs.mkdirSync(seq);
  ff(["-loop", "1", "-framerate", "24", "-i", pf, "-i", video, "-loop", "1", "-framerate", "24", "-i", mf, "-filter_complex",
    `[1:v]${scale},format=gbrp[v];[2:v]format=gray[m];[v][m]alphamerge[a];[0:v]format=gbrp[bg];[bg][a]overlay=${x0}:${y0}:format=gbrp,split[p][q];[p]select='eq(n,0)'[full];[q]crop=${box.w}:${box.h}:${box.x}:${box.y}[c]`,
    "-map", "[full]", "-frames:v", "1", path.join(tmp, name + "-full.png"), "-map", "[c]", "-frames:v", "192", path.join(seq, "%03d.png")]);
  await sharp(path.join(tmp, name + "-full.png")).webp({ quality: 92, smartSubsample: true }).toFile(path.join(out, "bg.webp"));
  await sharp(calm(plate, W, sc.h), { raw: { width: W, height: sc.h, channels: 3 } }).webp({ quality: 92, smartSubsample: true }).toFile(path.join(out, "empty.webp"));
  const files = fs.readdirSync(seq).sort();
  await Promise.all(files.map((f, i) => sharp(path.join(seq, f)).webp({ quality: sc.q, effort: 5, smartSubsample: true }).toFile(path.join(out, String(i).padStart(3, "0") + ".webp"))));
  const size = fs.readdirSync(out).reduce((a, f) => a + fs.statSync(path.join(out, f)).size, 0);
  console.log(name, `scene ${sc.w}x${sc.h}`, "box", JSON.stringify(box), files.length, "frames", (size / 1e6).toFixed(2) + " MB");
}
fs.rmSync(tmp, { recursive: true, force: true });
