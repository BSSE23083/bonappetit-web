import { playCake, type CakeEvent, type CakePlayer } from "./cake-player";
import { canTurn, turnCake } from "./cake-turn";
import type { CakeStart } from "./cake-worker";

/** Can a background thread draw with the graphics card? */
function canUseWorker() {
  try {
    if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return false;
    // Safari, and every browser on iPhone, can do it, but doesn't keep such a canvas in step with the page.
    if (/AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent)) return false;
    const gl = new OffscreenCanvas(1, 1).getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

type Way = "turn" | "worker" | "page";

/** Puts a canvas in `host` and plays the cake on it. Phones hold all pictures in graphics memory
    (cake-turn.ts); elsewhere they are prepared on the go, in a worker where possible, else on the page itself.
    The canvas stays invisible until its first picture is drawn, so an empty box never shows. */
export function mountCake(host: HTMLElement, scene: string, size: { w: number; h: number }, saveData: boolean): CakePlayer {
  let share = 0;
  let worker: Worker | undefined;
  let player: CakePlayer | undefined;
  let restarts = 0;
  const gone = new AbortController();

  const canvas = () => {
    const el = document.createElement("canvas");
    // Placed directly in the scene: inside another box it would jump a pixel now and then as the scene zooms.
    el.className = "intro-cake";
    host.replaceChildren(el);
    return el;
  };
  const halt = () => {
    if (worker) worker.onerror = worker.onmessage = null;
    worker?.terminate();
    player?.stop();
    worker = player = undefined;
  };
  const start = (way: Way) => {
    halt();
    const el = canvas();
    const on = (e: CakeEvent) => {
      if (e === "drawn") el.classList.add("is-on");
      else if (e === "failed") start(canUseWorker() ? "worker" : "page");
      // Phones often do this to a page in the background: carry on once it is looked at again.
      else if (document.hidden) document.addEventListener("visibilitychange", () => start(way), { once: true, signal: gone.signal });
      else if (restarts++ < 3) start(way);
      // The still picture takes over.
      else el.remove();
    };
    if (way === "turn") {
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
      player = turnCake(el, scene, size.w, saveData || memory < 4 || restarts > 0, on);
      player.seek(share);
    } else if (way === "worker") {
      try {
        worker = new Worker(new URL("./cake-worker.ts", import.meta.url), { type: "module" });
        worker.onerror = () => start("page");
        worker.onmessage = ({ data }: MessageEvent<CakeEvent>) => on(data);
        const off = el.transferControlToOffscreen();
        const msg: CakeStart = { canvas: off, scene, size, saveData, origin: location.origin };
        worker.postMessage(share);
        worker.postMessage(msg, [off]);
      } catch {
        start("page");
      }
    } else {
      player = playCake(el, scene, size, saveData, location.origin, on);
      player.seek(share);
    }
  };
  start(scene === "tall" && canTurn() ? "turn" : canUseWorker() ? "worker" : "page");

  return {
    seek(s) {
      if (s === share) return;
      share = s;
      if (worker) worker.postMessage(s);
      else player?.seek(s);
    },
    stop() {
      gone.abort();
      halt();
      host.replaceChildren();
    },
  };
}
