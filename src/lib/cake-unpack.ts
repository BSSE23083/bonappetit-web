/* Unpacks the cake's pictures away from the page, so it never holds up a scroll. Each is handed back as
   brightness at full size and colour at half size: less than half the memory, and no visible difference
   (the picture files store it the same way). */

/** k: frame number in the video */
export type Packed = { k: number; pic: Blob };
export type Unpacked = { k: number; w: number; h: number; light: Uint8Array<ArrayBuffer>; colour: Uint8Array<ArrayBuffer> } | { k: number; failed: true };

let ctx: OffscreenCanvasRenderingContext2D | null = null;

async function unpack({ k, pic }: Packed): Promise<Unpacked> {
  const img = await createImageBitmap(pic);
  const { width: w, height: h } = img;
  if (!ctx || ctx.canvas.width !== w || ctx.canvas.height !== h) ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No canvas");
  ctx.drawImage(img, 0, 0);
  img.close();
  const { data } = ctx.getImageData(0, 0, w, h);

  const light = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < light.length; i++, p += 4) light[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2] + 0.5;
  const colour = new Uint8Array((w * h) / 2);
  const row = w * 4;
  for (let y = 0, o = 0; y < h; y += 2) {
    for (let p = y * row, end = p + row; p < end; p += 8, o += 2) {
      const r = data[p] + data[p + 4] + data[p + row] + data[p + row + 4];
      const g = data[p + 1] + data[p + 5] + data[p + row + 1] + data[p + row + 5];
      const b = data[p + 2] + data[p + 6] + data[p + row + 2] + data[p + row + 6];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      colour[o] = 128.5 + (b - l) * (0.564 / 4);
      colour[o + 1] = 128.5 + (r - l) * (0.713 / 4);
    }
  }
  return { k, w, h, light, colour };
}

self.onmessage = async ({ data }: MessageEvent<Packed>) => {
  const post = self.postMessage as (msg: Unpacked, move?: Transferable[]) => void;
  try {
    const out = await unpack(data);
    post(out, "failed" in out ? [] : [out.light.buffer, out.colour.buffer]);
  } catch {
    post({ k: data.k, failed: true });
  }
};
