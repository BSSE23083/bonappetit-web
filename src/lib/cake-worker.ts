/* Runs the cake player off the page's main thread, so loading and drawing never hold up scrolling. */
import { playCake, type CakePlayer } from "./cake-player";

export type CakeStart = { canvas: OffscreenCanvas; scene: string; size: { w: number; h: number }; saveData: boolean; origin: string };

let player: CakePlayer | undefined;
let at: [number, number] = [0, 1];

self.onmessage = ({ data }: MessageEvent<CakeStart | [number, number]>) => {
  if (Array.isArray(data)) {
    at = data;
    player?.seek(...at);
  } else {
    player = playCake(data.canvas, data.scene, data.size, data.saveData, data.origin, (e) => self.postMessage(e));
    player.seek(...at);
  }
};
