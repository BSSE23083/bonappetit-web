/* Draws the turntable cake at any angle, not only at the video's frames: the two
   nearest frames are each moved along the cake's turn to the exact spot and blended.
   Data from scripts/intro-motion.py. */

export type Motion = { grid: [number, number]; scale: number; frame: [number, number]; angles: number[]; field: string };

type Surface<T> = {
  upload: (img: ImageBitmap) => T;
  free: (t: T) => void;
  /** Between a and b: t is how far (0–1), turn the angle from a to b. Rough pairs are mixed all the way across. */
  draw: (a: T, b: T, t: number, turn: number, rough: boolean, zoom: number) => void;
};

/** The zoom is drawn inside the canvas, whose box stands still: browsers place a scaled canvas on whole
    pixels, so it would hop. This is the middle of the screen, as a share of the canvas's height (.intro-cake). */
export const MIDDLE: Record<string, number> = { wide: 0.41737, tall: 0.43369 };

export const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x+1.,1.-p.y)*.5;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D a,b,f;uniform float t,turn,scale,mixing,zoom,middle;uniform vec2 size;
void main(){
  vec2 o=vec2(.5,middle),q=o+(v-o)/zoom;
  vec2 m=(texture2D(f,q).ra*255.-128.)/scale*turn/size;
  // Both frames are moved to the same spot, so one alone will do; mixing is kept short because it softens the picture.
  float k=clamp((t-.5)*mixing+.5,0.,1.);
  vec3 c=mix(texture2D(a,q-m*t).rgb,texture2D(b,q+m*(1.-t)).rgb,k);
  // Soft edges, so the moving part melts into the still background.
  vec2 e=clamp(v/vec2(.025,.03),0.,1.)*clamp((1.-v)/vec2(.025,.05),0.,1.);
  gl_FragColor=vec4(c,1.)*e.x*e.y;
}`;

function glSurface(gl: WebGLRenderingContext, motion: Motion, middle: number): Surface<WebGLTexture> | null {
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
  gl.uniform1f(at("middle"), middle);
  const uZoom = at("zoom");
  const uT = at("t");
  const uTurn = at("turn");
  const uMixing = at("mixing");

  /** Used textures are kept for the next frames: asking for new memory each time is slow. */
  const spare = new Map<number, WebGLTexture[]>();
  const width = new Map<WebGLTexture, number>();
  return {
    upload(img) {
      let tex = spare.get(img.width)?.pop();
      if (tex) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } else {
        tex = texture(3);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        width.set(tex, img.width);
      }
      img.close();
      return tex;
    },
    free(tex) {
      const w = width.get(tex)!;
      if (!spare.has(w)) spare.set(w, []);
      spare.get(w)!.push(tex);
    },
    draw(a, b, t, turn, rough, zoom) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b);
      gl.uniform1f(uZoom, zoom);
      gl.uniform1f(uT, t);
      gl.uniform1f(uTurn, turn);
      gl.uniform1f(uMixing, rough ? 1 : 2.5);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Without WebGL: a plain cross-fade. */
function flatSurface(ctx: CanvasRenderingContext2D, middle: number): Surface<ImageBitmap> {
  return {
    upload: (img) => img,
    free: (img) => img.close(),
    draw(a, b, t, _turn, _rough, zoom) {
      const { width: w, height: h } = ctx.canvas;
      const box = [w * 0.5 * (1 - zoom), h * middle * (1 - zoom), w * zoom, h * zoom] as const;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(a, ...box);
      ctx.globalAlpha = t;
      ctx.drawImage(b, ...box);
      // The same soft edges as with WebGL
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-in";
      for (const [x, y, from, to] of [[w, 0, 0.025, 0.975], [0, h, 0.03, 0.95]]) {
        const edge = ctx.createLinearGradient(0, 0, x, y);
        edge.addColorStop(0, "transparent");
        edge.addColorStop(from, "#000");
        edge.addColorStop(to, "#000");
        edge.addColorStop(1, "transparent");
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, w, h);
      }
    },
  };
}

/** Frames kept ready around the current one, and evenly spread ones for sudden long scrolls. */
const NEAR = 5;
const ANCHOR = 8;
/** Up to this many frames a second go by, the sharp pictures are used; faster than that nobody sees
    the difference, and preparing them (three times the work) would make the cake stutter.
    On the page itself that work also holds up the scroll, so there they wait until the cake is almost still. */
const SHARP_SPEED = { worker: 40, page: 8 };
/** Largest turn that can be bridged cleanly; beyond it the nearest frame is shown. */
export const MAX_TURN = 4.5;

/** Neighbouring frames further apart than this no longer line up exactly. */
export const ROUGH_TURN = 1.3;
/** Video frames followed by a small jump in the video itself. */
export const JUMPS = new Set([127]);

/** seek: how far the cake has turned (0–1) and how far the camera has moved in (1 = not at all). */
export type CakePlayer = { seek: (share: number, zoom: number) => void; stop: () => void };
/** "drawn": the first picture is on the canvas. "lost": the browser took the graphics memory back.
    "failed": this player can't work here (cake-turn.ts only). */
export type CakeEvent = "drawn" | "lost" | "failed";

/** Reads lite.bin or turn-1.bin (see scripts/intro-lite.mjs) and hands over each picture as soon as it has arrived. */
export async function readPack(url: string, signal: AbortSignal, list: (ids: number[]) => void, add: (k: number, pic: Blob) => void) {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error("No small frames");
  const reader = res.body.getReader();
  let buf = new Uint8Array(1 << 20);
  let have = 0;
  let pos = 0;
  let head: [number, number][] | undefined;
  let k = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (have + value.length > buf.length) {
      const more = new Uint8Array(Math.max(buf.length * 2, have + value.length));
      more.set(buf.subarray(0, have));
      buf = more;
    }
    buf.set(value, have);
    have += value.length;
    if (!head && have >= 4) {
      const n = new DataView(buf.buffer).getUint32(0, true);
      if (have < 4 + n) continue;
      head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))) as [number, number][];
      pos = 4 + n;
      list(head.map(([id]) => id));
    }
    while (head && k < head.length && have >= pos + head[k][1]) {
      add(k, new Blob([buf.slice(pos, pos + head[k][1])], { type: "image/webp" }));
      pos += head[k++][1];
    }
  }
}

/** Plays public/intro/<scene> on the canvas. Works on the page and in a worker (see cake-stage.ts), so nothing here may touch the document. */
export function playCake(
  target: HTMLCanvasElement | OffscreenCanvas,
  scene: string,
  size: { w: number; h: number },
  saveData: boolean,
  origin: string,
  tell: (e: CakeEvent) => void,
): CakePlayer {
  const canvas = target as HTMLCanvasElement;
  const sharpSpeed = typeof document === "undefined" ? SHARP_SPEED.worker : SHARP_SPEED.page;
  const gone = new AbortController();
  const { signal } = gone;
  let alive = true;
  let raf = 0;
  let share = 0;
  let zoomTo = 1;
  let wake = () => {};
  let clear = () => {};

  const run = async () => {
    const dir = `${origin}/intro/${scene}`;
    let ids: number[] = [];
    const small: (Blob | undefined)[] = [];
    const sharp: (Blob | undefined)[] = [];
    let listed = () => {};
    const list = new Promise<void>((r) => (listed = r));
    const lite = readPack(`${dir}/lite.bin`, signal, (v) => {
      ids = v;
      listed();
    }, (k, pic) => {
      small[k] = pic;
      wake();
    });
    const [motion] = await Promise.all([
      fetch(`${origin}/intro/motion.json`, { signal }).then((r) => r.json() as Promise<Motion>),
      Promise.race([list, lite]),
    ]);
    if (!alive || !ids.length) return;

    canvas.width = size.w;
    canvas.height = size.h;
    const gl = canvas.getContext("webgl", { antialias: false, depth: false });
    const ctx = gl ? null : canvas.getContext("2d");
    const surface = (gl ? glSurface(gl, motion, MIDDLE[scene]) : ctx && flatSurface(ctx, MIDDLE[scene])) as Surface<unknown> | null;
    if (!surface) return;
    canvas.addEventListener("webglcontextlost", () => alive && tell("lost"), { signal });

    const angles = ids.map((i) => motion.angles[i]);
    const last = ids.length - 1;
    const total = angles[last];

    const ready = new Map<number, { tex: unknown; sharp: boolean }>();
    const decoding = new Set<number>();
    /** Decoded, waiting to go to the graphics card. */
    const waiting = new Map<number, { img: ImageBitmap; sharp: boolean }>();
    clear = () => {
      for (const { img } of waiting.values()) img.close();
      waiting.clear();
      for (const { tex } of ready.values()) surface.free(tex);
      ready.clear();
    };
    /** Where the visitor already was when the page opened: the cake appears there instead of racing to it. */
    const from = share * total;
    let angle = from;
    let zoom = zoomTo;
    let before = 0;
    let shown = "";
    let drawn = false;
    /** Frames up to here have arrived without a gap. The cake never turns past it, so it can't jump. */
    let arrived = -1;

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
    let seen = indexAt(angle);
    const prepare = (k: number, dt: number) => {
      speed += ((Math.abs(k - seen) * 1000) / dt - speed) * 0.15;
      seen = k;
      const step = speed > 140 ? 4 : speed > 70 ? 2 : 1;
      const keep = step > 1 ? step * 3 + 1 : NEAR + 2;
      for (const [i, r] of ready) {
        if (Math.abs(i - k) > keep && (r.sharp || i % ANCHOR)) {
          surface.free(r.tex);
          ready.delete(i);
        }
      }
      for (const [i, w] of waiting) {
        if (Math.abs(i - k) > keep && (w.sharp || i % ANCHOR)) {
          w.img.close();
          waiting.delete(i);
        }
      }
      const fetchPic = (i: number, best: boolean) => {
        if (decoding.size >= 4 || decoding.has(i) || waiting.has(i)) return;
        const pic = (best && sharp[i]) || small[i] || sharp[i];
        if (!pic) return;
        const isSharp = pic === sharp[i];
        const now = ready.get(i);
        if (now && (now.sharp || !isSharp)) return;
        decoding.add(i);
        createImageBitmap(pic)
          .then((img) => {
            if (alive) waiting.set(i, { img, sharp: isSharp });
            else img.close();
          })
          .catch(() => {
            if (isSharp) sharp[i] = undefined;
            else small[i] = undefined;
          })
          .finally(() => {
            decoding.delete(i);
            wake();
          });
      };
      const near: number[] = [];
      const base = k - (k % step);
      for (let d = 0; d <= (step > 1 ? 1 : NEAR); d++) near.push(base + step * (1 + d), base - step * d);
      for (const i of near) fetchPic(i, speed < sharpSpeed);
      for (let i = 0; i <= last; i += ANCHOR) fetchPic(i, false);
    };

    /** One picture per screen refresh, nearest first: several at once would hold up the scroll. */
    const uploadNext = (k: number) => {
      let best = -1;
      for (const i of waiting.keys()) if (best < 0 || Math.abs(i - k) < Math.abs(best - k)) best = i;
      if (best < 0) return;
      const { img, sharp } = waiting.get(best)!;
      const old = ready.get(best);
      if (old) surface.free(old.tex);
      ready.set(best, { tex: surface.upload(img), sharp });
      waiting.delete(best);
    };

    const frame = (now: number) => {
      raf = 0;
      while (arrived < last && (small[arrived + 1] || sharp[arrived + 1])) arrived++;
      if (arrived < 0 || (!drawn && angles[arrived] < from)) return;
      const target = Math.min(share * total, angles[arrived]);
      // Ease towards the scroll position, which itself moves in small steps.
      const dt = before ? Math.min(50, now - before) : 16;
      angle += (target - angle) * (1 - Math.exp(-dt / 55));
      zoom = drawn && Math.abs(zoomTo - zoom) > 0.00002 ? zoom + (zoomTo - zoom) * (1 - Math.exp(-dt / 55)) : zoomTo;
      const moving = Math.abs(target - angle) > 0.002 || speed > 1 || zoom !== zoomTo;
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
        const A = ready.get(a)!;
        const B = ready.get(b)!;
        const key = `${a} ${b} ${t.toFixed(4)} ${A.sharp} ${B.sharp} ${zoom.toFixed(5)}`;
        const rough = turn > ROUGH_TURN || JUMPS.has(ids[a]);
        if (key !== shown) surface.draw(A.tex, B.tex, t, turn, rough, zoom);
        shown = key;
        if (!drawn && Math.abs(angles[t < 0.5 ? a : b] - angle) < MAX_TURN) {
          drawn = true;
          tell("drawn");
        }
      }
      if (moving || waiting.size) wake();
    };
    wake = () => {
      if (alive && !raf) raf = requestAnimationFrame(frame);
    };
    wake();

    await lite.catch(() => {});
    // Data saver: the small frames are enough, unless they could not be loaded.
    if (saveData && arrived >= last) return;
    // Then the sharp ones, those nearest to what is on screen first.
    const left = new Set(ids.keys());
    const next = async (): Promise<void> => {
      let i = -1;
      for (const j of left) if (i < 0 || Math.abs(j - seen) < Math.abs(i - seen)) i = j;
      if (i < 0 || !alive) return;
      left.delete(i);
      try {
        const res = await fetch(`${dir}/${String(ids[i]).padStart(3, "0")}.webp`, { signal });
        if (res.ok) sharp[i] = await res.blob();
        wake();
      } catch {
        // A missing sharp frame is skipped; the small one stays.
      }
      return next();
    };
    for (let n = 0; n < 6; n++) void next();
  };
  // If anything fails, the still picture behind the canvas stays.
  run().catch(() => {});

  return {
    seek(s, z) {
      share = s;
      zoomTo = z;
      wake();
    },
    stop() {
      alive = false;
      gone.abort();
      cancelAnimationFrame(raf);
      clear();
    },
  };
}
