/* The cake opening on phones. Every picture is put in graphics memory while the page loads, so a scroll
   only has to say how far the cake has turned: nothing is unpacked or copied on the way.
   Like cake-player.ts it draws any angle, by moving the two nearest pictures to the exact spot. */
import { JUMPS, MAX_TURN, MIDDLE, ROUGH_TURN, VERT, readPack, type CakeEvent, type CakePlayer, type Motion } from "./cake-player";
import type { Packed, Unpacked } from "./cake-unpack";

const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D la,ca,lb,cb,f;uniform float t,turn,scale,mixing,smear,zoom,middle;uniform vec2 size;
vec3 at(sampler2D l,sampler2D c,vec2 p){
  float y=texture2D(l,p).r;vec2 q=texture2D(c,p).ra-128./255.;
  return vec3(y+q.y/.713,y-q.x*.344-q.y*.714,y+q.x/.564);
}
void main(){
  vec2 o=vec2(.5,middle),q=o+(v-o)/zoom;
  vec2 way=(texture2D(f,q).ra*255.-128.)/scale/size,m=way*turn;
  float k=clamp((t-.5)*mixing+.5,0.,1.);
  vec3 c=vec3(0.);
  if(smear>0.){
    // Spinning fast: smeared along the turn like a camera would, or the eye sees a row of separate cakes.
    for(int i=-3;i<=3;i++){vec2 p=q+way*smear*float(i)/6.;c+=mix(at(la,ca,p-m*t),at(lb,cb,p+m*(1.-t)),k)/7.;}
  }else c=mix(at(la,ca,q-m*t),at(lb,cb,q+m*(1.-t)),k);
  // Soft edges, so the moving part melts into the still background.
  vec2 e=clamp(v/vec2(.025,.03),0.,1.)*clamp((1.-v)/vec2(.025,.05),0.,1.);
  gl_FragColor=vec4(c,1.)*e.x*e.y;
}`;

const WORKERS = 2;
/** Pictures given to each worker at a time, and unpacked ones that may wait for the graphics card. */
const AT_ONCE = 2;
const WAITING = 6;

/** The cake has weight: it follows the scroll with this delay (seconds) and never spins faster than this
    (units of motion.json a second; the whole turn is about 150). A flick then speeds it up and lets it run
    out evenly, instead of throwing it a third of the way round between two screen refreshes. */
const DELAY = 0.06;
const TOP_SPEED = 220;
/** From this speed on the picture is smeared, for as long as a camera's shutter would be open (seconds). */
const SMEAR_FROM = 45;
const SHUTTER = 0.012;

type Picture = { light: WebGLTexture; colour: WebGLTexture };

export function canTurn() {
  try {
    return !!new OffscreenCanvas(1, 1).getContext("2d");
  } catch {
    return false;
  }
}

/** `lean` makes do with a third of the pictures, for phones short of memory. */
export function turnCake(canvas: HTMLCanvasElement, scene: string, maxWidth: number, lean: boolean, tell: (e: CakeEvent) => void): CakePlayer {
  const gone = new AbortController();
  const { signal } = gone;
  const workers: Worker[] = [];
  let gl: WebGLRenderingContext | null = null;
  let alive = true;
  let raf = 0;
  let share = 0;
  let zoomTo = 1;
  let wake = () => {};

  const run = async () => {
    const dir = `/intro/${scene}`;
    const queue: Packed[] = [];
    let ids: number[] = [];
    let angles: number[] = [];
    /** Places in the turn, by frame number of the video. */
    const place = new Map<number, number>();
    const ready: (Picture | undefined)[] = [];
    const waiting: Exclude<Unpacked, { failed: true }>[] = [];
    let busy = 0;
    let turnOf = 0;

    const feed = () => {
      while (queue.length && busy < WORKERS * AT_ONCE && waiting.length < WAITING) {
        busy++;
        workers[turnOf++ % WORKERS].postMessage(queue.shift());
      }
    };
    for (let i = 0; i < WORKERS; i++) {
      const w = new Worker(new URL("./cake-unpack.ts", import.meta.url), { type: "module" });
      w.onmessage = ({ data }: MessageEvent<Unpacked>) => {
        busy--;
        if (!("failed" in data)) waiting.push(data);
        feed();
        wake();
      };
      w.onerror = () => alive && tell("failed");
      workers.push(w);
    }

    /** Reads one of the two files. Which pictures there are is only known once each has started. */
    const load = (name: string) => {
      let own: number[] = [];
      let listed = () => {};
      const list = new Promise<void>((r) => (listed = r));
      const done = readPack(`${dir}/${name}.bin`, signal, (v) => {
        own = v;
        listed();
      }, (k, pic) => {
        queue.push({ k: own[k], pic });
        feed();
      });
      return { done, list: Promise.race([list, done]).then(() => own) };
    };
    const first = load("turn-1");
    const [motion, some] = await Promise.all([fetch("/intro/motion.json", { signal }).then((r) => r.json() as Promise<Motion>), first.list]);
    if (!alive) return;
    if (!some.length) throw new Error("No pictures");
    // A place for every frame of the video between the first and the last picture; most stay empty.
    ids = motion.angles.map((_, i) => i).filter((i) => i >= some[0] && i <= some[some.length - 1]);
    ids.forEach((id, k) => place.set(id, k));
    angles = ids.map((i) => motion.angles[i] - motion.angles[some[0]]);
    const last = ids.length - 1;
    const total = angles[last];

    // Exactly as many dots as the screen shows
    canvas.width = Math.min(maxWidth, Math.round(canvas.clientWidth * devicePixelRatio) || maxWidth);
    canvas.height = Math.round((canvas.width * canvas.clientHeight) / canvas.clientWidth) || canvas.width;
    gl = canvas.getContext("webgl", { antialias: false, depth: false });
    if (!gl) throw new Error("No WebGL");
    canvas.addEventListener("webglcontextlost", () => alive && tell("lost"), { signal });
    const g = gl;

    const prog = g.createProgram();
    for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = g.createShader(type)!;
      g.shaderSource(sh, src);
      g.compileShader(sh);
      g.attachShader(prog, sh);
    }
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error("No shader");
    g.useProgram(prog);
    g.viewport(0, 0, canvas.width, canvas.height);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const p = g.getAttribLocation(prog, "p");
    g.enableVertexAttribArray(p);
    g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    const texture = (unit: number, format: number, w: number, h: number, data: Uint8Array) => {
      const tex = g.createTexture()!;
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, tex);
      for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
      for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR);
      g.texImage2D(g.TEXTURE_2D, 0, format, w, h, 0, format, g.UNSIGNED_BYTE, data);
      return tex;
    };
    const at = (name: string) => g.getUniformLocation(prog, name);
    ["la", "ca", "lb", "cb", "f"].forEach((name, unit) => g.uniform1i(at(name), unit));
    texture(4, g.LUMINANCE_ALPHA, ...motion.grid, Uint8Array.from(atob(motion.field), (c) => c.charCodeAt(0)));
    g.uniform1f(at("scale"), motion.scale);
    g.uniform2f(at("size"), ...motion.frame);
    g.uniform1f(at("middle"), MIDDLE[scene]);
    const uZoom = at("zoom");
    const uT = at("t");
    const uTurn = at("turn");
    const uMixing = at("mixing");
    const uSmear = at("smear");
    const bind = (unit: number, tex: WebGLTexture) => {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, tex);
    };

    let angle = 0;
    let speed = 0;
    let zoom = 1;
    let before = 0;
    let count = 0;
    let shown = "";
    let drawn = false;
    /** Last picture reachable without a gap too wide to bridge. The cake never turns past it, so it can't jump. */
    let reach = -1;

    const store = () => {
      const u = waiting.shift();
      if (!u) return;
      ready[place.get(u.k)!] = {
        light: texture(5, g.LUMINANCE, u.w, u.h, u.light),
        colour: texture(5, g.LUMINANCE_ALPHA, u.w / 2, u.h / 2, u.colour),
      };
      if (ready[0]) {
        reach = Math.max(reach, 0);
        for (let i = reach + 1; i <= last && angles[i] - angles[reach] <= MAX_TURN; i++) if (ready[i]) reach = i;
      }
      feed();
    };

    const frame = (now: number) => {
      raf = 0;
      const wanted = share * total;
      const target = Math.min(wanted, reach < 0 ? 0 : angles[reach]);
      // It appears where the visitor already is, fading in over the still, instead of racing there.
      if (!drawn) {
        angle = target;
        zoom = zoomTo;
      }
      const moving = Math.abs(target - angle) > 0.002 || Math.abs(speed) > 0.05 || Math.abs(zoomTo - zoom) > 0.00002;
      // While the cake turns the scroll comes first: now and then one picture. Quicker while it stands still.
      count++;
      for (let n = !drawn ? 4 : !moving ? 3 : count % 4 ? 0 : 1; n > 0; n--) store();
      if (reach >= 0 && (drawn || angles[reach] >= wanted)) {
        const dt = before ? Math.min(50, now - before) / 1000 : 0.016;
        before = moving ? now : 0;
        zoom = moving ? zoom + (zoomTo - zoom) * (1 - Math.exp(-dt / DELAY)) : zoomTo;
        if (moving) {
          // A spring that never overshoots, so the uneven steps of a scroll come out as one even movement
          const far = DELAY * TOP_SPEED;
          const off = Math.max(-far, Math.min(far, angle - target));
          const goal = angle - off;
          const x = (2 / DELAY) * dt;
          const fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
          const pull = (speed + (2 / DELAY) * off) * dt;
          speed = (speed - (2 / DELAY) * pull) * fade;
          angle = Math.min(angles[reach], Math.max(0, goal + (off + pull) * fade));
          if (Math.abs(target - angle) <= 0.002 && Math.abs(speed) <= 0.05) speed = 0;
        } else {
          angle = target;
          speed = 0;
        }

        let a = last;
        while (a > 0 && (!ready[a] || angles[a] > angle)) a--;
        let b = Math.min(last, a + 1);
        while (b < last && !ready[b]) b++;
        if (!ready[b]) b = a;
        const smear = Math.max(0, Math.abs(speed) - SMEAR_FROM) * SHUTTER;
        const turn = angles[b] - angles[a];
        const t = turn ? Math.min(1, Math.max(0, (angle - angles[a]) / turn)) : 0;
        const key = `${a} ${b} ${t.toFixed(4)} ${smear.toFixed(2)} ${zoom.toFixed(5)}`;
        if (key !== shown) {
          const A = ready[a]!;
          const B = ready[b]!;
          bind(0, A.light);
          bind(1, A.colour);
          bind(2, B.light);
          bind(3, B.colour);
          g.uniform1f(uZoom, zoom);
          g.uniform1f(uT, t);
          g.uniform1f(uTurn, turn);
          g.uniform1f(uSmear, smear);
          g.uniform1f(uMixing, turn > ROUGH_TURN || JUMPS.has(ids[a]) ? 1 : 2.5);
          g.drawArrays(g.TRIANGLES, 0, 3);
          shown = key;
        }
        if (!drawn) {
          drawn = true;
          tell("drawn");
        }
      }
      if (moving || waiting.length) wake();
    };
    wake = () => {
      if (alive && !raf) raf = requestAnimationFrame(frame);
    };
    wake();
    await first.done;
    if (!lean) await load("turn-2").done;
  };
  run().catch(() => {
    // Half a set of pictures is still a turning cake; without any, the other player gets its chance.
    if (alive && !canvas.classList.contains("is-on")) tell("failed");
  });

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
      workers.forEach((w) => w.terminate());
      // Gives all that memory back now instead of whenever the browser tidies up.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
