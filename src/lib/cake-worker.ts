/* Runs the cake player off the page's main thread, so loading and drawing never hold up scrolling. */
import { playCake, type CakePlayer } from "./cake-player";

export type CakeStart = { canvas: OffscreenCanvas; scene: string; size: { w: number; h: number }; saveData: boolean; origin: string };

let player: CakePlayer | undefined;

self.onmessage = ({ data }: MessageEvent<CakeStart | number>) => {
  if (typeof data === "number") player?.seek(data);
  else player = playCake(data.canvas, data.scene, data.size, data.saveData, data.origin);
};
