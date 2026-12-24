/* Draws the turntable cake at any angle, not only at the video's frames: the two
   nearest frames are each moved along the cake's turn to the exact spot and blended.
   Data from scripts/intro-motion.py. */

type Motion = { grid: [number, number]; scale: number; frame: [number, number]; angles: number[]; field: string };

type Surface<T> = {
  upload: (img: ImageBitmap) => T;
  free: (t: T) => void;
  /** Between a and b: t is how far (0–1), turn the angle from a to b. Rough pairs are mixed all the way across. */
  draw: (a: T, b: T, t: number, turn: number, rough: boolean) => void;
};

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x+1.,1.-p.y)*.5;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D a,b,f;uniform float t,turn,scale,mixing;uniform vec2 size;
void main(){
  vec2 m=(texture2D(f,v).ra*255.-128.)/scale*turn/size;
  // Both frames are moved to the same spot, so one alone will do; mixing is kept short because it softens the picture.
  float k=clamp((t-.5)*mixing+.5,0.,1.);
  gl_FragColor=vec4(mix(texture2D(a,v-m*t).rgb,texture2D(b,v+m*(1.-t)).rgb,k),1.);
}`;

function glSurface(gl: WebGLRenderingContext, motion: Motion): Surface<WebGLTexture> | null {
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const at = (name: string) => gl.getUniformLocation(prog, name);
  const texture = (unit: number) => {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    return tex;
  };
  texture(2);
  const field = Uint8Array.from(atob(motion.field), (c) => c.charCodeAt(0));
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, ...motion.grid, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, field);
  gl.uniform1i(at("a"), 0);
  gl.uniform1i(at("b"), 1);
  gl.uniform1i(at("f"), 2);
  gl.uniform1f(at("scale"), motion.scale);
  gl.uniform2f(at("size"), ...motion.frame);
  const uT = at("t");
  const uTurn = at("turn");
  const uMixing = at("mixing");

  /** Used textures are kept for the next frames: asking for new memory each time is slow. */
  const spare: WebGLTexture[] = [];
  return {
    upload(img) {
      let tex = spare.pop();
      if (tex) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } else {
        tex = texture(3);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      }
      img.close();
      return tex;
    },
    free: (tex) => void spare.push(tex),
    draw(a, b, t, turn, rough) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b);
      gl.uniform1f(uT, t);
      gl.uniform1f(uTurn, turn);
      gl.uniform1f(uMixing, rough ? 1 : 2.5);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Without WebGL: a plain cross-fade. */
function flatSurface(ctx: CanvasRenderingContext2D): Surface<ImageBitmap> {
  return {
    upload: (img) => img,
    free: (img) => img.close(),
    draw(a, b, t) {
      ctx.globalAlpha = 1;
      ctx.drawImage(a, 0, 0);
      ctx.globalAlpha = t;
      ctx.drawImage(b, 0, 0);
    },
  };
}

/** Frames kept ready around the current one, and evenly spread ones kept for fast scrolling.
    Each takes 4 MB of graphics memory, so not too many. */
const NEAR = 5;
const ANCHOR = 16;
/** Largest turn that can be bridged cleanly; beyond it the nearest frame is shown. */
const MAX_TURN = 4.5;

/** Neighbouring frames further apart than this no longer line up exactly. */
const ROUGH_TURN = 1.3;
/** Video frames followed by a small jump in the video itself. */
const JUMPS = new Set([127]);

export type CakePlayer = { seek: (share: number) => void; stop: () => void };

/** Plays public/intro/<scene> on the canvas. seek(0–1) sets how far the cake has turned.
    Works on the page and in a worker (see cake-stage.ts), so nothing here may touch the document. */
export function playCake(
  target: HTMLCanvasElement | OffscreenCanvas,
  scene: string,
  size: { w: number; h: number },
  saveData: boolean,
  origin: string,
): CakePlayer {
  const canvas = target as HTMLCanvasElement;
  let alive = true;
  let raf = 0;
  let share = 0;
  let wake = () => {};
  let clear = () => {};

  const run = async () => {
    const motion: Motion = await (await fetch(`${origin}/intro/motion.json`)).json();
    if (!alive) return;
    canvas.width = size.w;
    canvas.height = size.h;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
    const ctx = gl ? null : canvas.getContext("2d");
    const surface = (gl ? glSurface(gl, motion) : ctx && flatSurface(ctx)) as Surface<unknown> | null;
    if (!surface) return;

    // The video holds still at the start: frames that add no movement are never loaded.
    const min = saveData ? 3 : 0.08;
    const ids: number[] = [];
    motion.angles.forEach((a, i) => {
      if (!ids.length || a - motion.angles[ids[ids.length - 1]] >= min) ids.push(i);
    });
    const angles = ids.map((i) => motion.angles[i]);
    const last = ids.length - 1;
    const total = angles[last];

    const blobs: (Blob | undefined)[] = new Array(ids.length);
    const ready = new Map<number, unknown>();
    const decoding = new Set<number>();
    /** Decoded, waiting to go to the graphics card. */
    const waiting = new Map<number, ImageBitmap>();
    clear = () => {
      for (const img of waiting.values()) img.close();
      waiting.clear();
      for (const t of ready.values()) surface.free(t);
      ready.clear();
    };
    let angle = share * total;
    let before = 0;
    let shown = "";

    const indexAt = (a: number) => {
      let lo = 0;
      let hi = last;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (angles[mid] <= a) lo = mid;
        else hi = mid;
      }
      return lo;
    };

    /** Frames per second going by. The faster, the fewer are used: in-between drawing bridges the rest. */
    let speed = 0;
    let seen = 0;
    const prepare = (k: number, dt: number) => {
      speed += ((Math.abs(k - seen) * 1000) / dt - speed) * 0.15;
      seen = k;
      const step = speed > 70 ? 4 : speed > 30 ? 2 : 1;
      const keep = step > 1 ? step * 3 + 1 : NEAR + 2;
      for (const i of ready.keys()) {
        if (Math.abs(i - k) > keep && i % ANCHOR) {
          surface.free(ready.get(i));
          ready.delete(i);
        }
      }
      for (const [i, img] of waiting) {
        if (Math.abs(i - k) > keep && i % ANCHOR) {
          img.close();
          waiting.delete(i);
        }
      }
      const want: number[] = [];
      const base = k - (k % step);
      for (let d = 0; d <= (step > 1 ? 1 : NEAR); d++) want.push(base + step * (1 + d), base - step * d);
      for (let i = 0; i <= last; i += ANCHOR) want.push(i);
      for (const i of want) {
        if (decoding.size >= 4) return;
        const blob = blobs[i];
        if (!blob || ready.has(i) || waiting.has(i) || decoding.has(i)) continue;
        decoding.add(i);
        createImageBitmap(blob)
          .then((img) => {
            if (alive) waiting.set(i, img);
            else img.close();
          })
          .catch(() => {
            blobs[i] = undefined;
          })
          .finally(() => {
            decoding.delete(i);
            wake();
          });
      }
    };

    /** One picture per screen refresh, nearest first: several at once would hold up the scroll. */
    const uploadNext = (k: number) => {
      let best = -1;
      for (const i of waiting.keys()) if (best < 0 || Math.abs(i - k) < Math.abs(best - k)) best = i;
      if (best < 0) return;
      ready.set(best, surface.upload(waiting.get(best)!));
      waiting.delete(best);
    };

    const frame = (now: number) => {
      raf = 0;
      const target = share * total;
      // Ease towards the scroll position, which itself moves in small steps.
      const dt = before ? Math.min(50, now - before) : 16;
      angle += (target - angle) * (1 - Math.exp(-dt / 70));
      const moving = Math.abs(target - angle) > 0.002 || speed > 1;
      if (Math.abs(target - angle) <= 0.002) angle = target;
      before = moving ? now : 0;

      const k = indexAt(angle);
      uploadNext(k);
      prepare(k, dt);
      let a = k;
      let b = k + 1;
      while (a >= 0 && !ready.has(a)) a--;
      while (b <= last && !ready.has(b)) b++;
      if (a >= 0 || b <= last) {
        if (a < 0) a = b;
        if (b > last) b = a;
        const turn = angles[b] - angles[a];
        let t = turn ? Math.min(1, Math.max(0, (angle - angles[a]) / turn)) : 0;
        if (turn > MAX_TURN) t = Math.round(t);
        const key = `${a} ${b} ${t.toFixed(4)}`;
        const rough = turn > ROUGH_TURN || JUMPS.has(ids[a]);
        if (key !== shown) surface.draw(ready.get(a), ready.get(b), t, turn, rough);
        shown = key;
      }
      if (moving || waiting.size) wake();
    };
    wake = () => {
      if (alive && !raf) raf = requestAnimationFrame(frame);
    };

    // Coarse frames first, so scrolling works early and gets smoother as the rest arrive.
    const order = new Set<number>();
    for (let step = 16; step >= 1; step /= 2) for (let i = 0; i <= last; i += step) order.add(i);
    const queue = [...order];
    const next = async (): Promise<void> => {
      const i = queue.shift();
      if (i === undefined || !alive) return;
      try {
        const res = await fetch(`${origin}/intro/${scene}/${String(ids[i]).padStart(3, "0")}.webp`);
        if (res.ok) blobs[i] = await res.blob();
        wake();
      } catch {
        // A missing frame is skipped; its neighbours cover for it.
      }
      return next();
    };
    for (let n = 0; n < 8; n++) void next();
  };
  // If anything fails, the still picture behind the canvas stays.
  run().catch(() => {});

  return {
    seek(s) {
      share = s;
      wake();
    },
    stop() {
      alive = false;
      cancelAnimationFrame(raf);
      clear();
    },
  };
}
