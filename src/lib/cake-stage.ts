import { playCake, type CakeEvent, type CakePlayer } from "./cake-player";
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

/** Puts a canvas in `host` and plays the cake on it: in a worker where possible, else on the page itself.
    The canvas stays invisible until its first picture is drawn, so an empty box never shows. */
export function mountCake(host: HTMLElement, scene: string, size: { w: number; h: number }, saveData: boolean): CakePlayer {
  let share = 0;
  let worker: Worker | undefined;
  let player: CakePlayer | undefined;
  let restarts = 0;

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
  const start = (inWorker: boolean) => {
    halt();
    const el = canvas();
    const on = (e: CakeEvent) => {
      if (e === "drawn") el.classList.add("is-on");
      else if (restarts++ < 3) start(inWorker);
      // The still picture takes over.
      else el.remove();
    };
    if (inWorker) {
      try {
        worker = new Worker(new URL("./cake-worker.ts", import.meta.url), { type: "module" });
        worker.onerror = () => start(false);
        worker.onmessage = ({ data }: MessageEvent<CakeEvent>) => on(data);
        const off = el.transferControlToOffscreen();
        const msg: CakeStart = { canvas: off, scene, size, saveData, origin: location.origin };
        worker.postMessage(share);
        worker.postMessage(msg, [off]);
      } catch {
        start(false);
      }
    } else {
      player = playCake(el, scene, size, saveData, location.origin, on);
      player.seek(share);
    }
  };
  start(canUseWorker());

  return {
    seek(s) {
      if (s === share) return;
      share = s;
      if (worker) worker.postMessage(s);
      else player?.seek(s);
    },
    stop() {
      halt();
      host.replaceChildren();
    },
  };
}
