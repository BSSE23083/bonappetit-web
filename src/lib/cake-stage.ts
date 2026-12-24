import { playCake, type CakePlayer } from "./cake-player";
import type { CakeStart } from "./cake-worker";

/** Can a background thread draw with the graphics card? (Safari 17+, Chrome, Edge, Firefox) */
function canUseWorker() {
  try {
    if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return false;
    const gl = new OffscreenCanvas(1, 1).getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Puts a canvas in `host` and plays the cake on it: in a worker where possible, else on the page itself. */
export function mountCake(host: HTMLElement, scene: string, size: { w: number; h: number }, saveData: boolean): CakePlayer {
  let share = 0;
  let worker: Worker | undefined;
  let player: CakePlayer | undefined;

  const canvas = () => {
    const el = document.createElement("canvas");
    // Placed directly in the scene: inside a masked box it would jump a pixel now and then as the scene zooms.
    el.className = "intro-cake";
    host.replaceChildren(el);
    return el;
  };
  const onPage = () => {
    worker?.terminate();
    worker = undefined;
    player = playCake(canvas(), scene, size, saveData, location.origin);
    player.seek(share);
  };

  if (canUseWorker()) {
    try {
      worker = new Worker(new URL("./cake-worker.ts", import.meta.url), { type: "module" });
      worker.onerror = onPage;
      const off = canvas().transferControlToOffscreen();
      const start: CakeStart = { canvas: off, scene, size, saveData, origin: location.origin };
      worker.postMessage(start, [off]);
    } catch {
      onPage();
    }
  } else onPage();

  return {
    seek(s) {
      if (s === share) return;
      share = s;
      if (worker) worker.postMessage(s);
      else player?.seek(s);
    },
    stop() {
      if (worker) worker.onerror = null;
      worker?.terminate();
      player?.stop();
      host.replaceChildren();
    },
  };
}
