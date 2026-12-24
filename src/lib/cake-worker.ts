/* Runs the cake player off the page's main thread, so loading and drawing never hold up scrolling. */
import { playCake, type CakePlayer } from "./cake-player";

export type CakeStart = { canvas: OffscreenCanvas; scene: string; size: { w: number; h: number }; saveData: boolean; origin: string };

let player: CakePlayer | undefined;
let share = 0;

self.onmessage = ({ data }: MessageEvent<CakeStart | number>) => {
  if (typeof data === "number") {
    share = data;
    player?.seek(data);
  } else {
    player = playCake(data.canvas, data.scene, data.size, data.saveData, data.origin, (e) => self.postMessage(e));
    player.seek(share);
  }
};
