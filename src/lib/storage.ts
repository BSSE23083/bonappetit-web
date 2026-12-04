import { randomUUID } from "node:crypto";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Saves an uploaded image and returns its public URL.
 * - With BLOB_READ_WRITE_TOKEN set (Vercel Blob): stored in the cloud.
 * - Without it (your laptop): saved to public/uploads.
 */
export async function saveImage(file: File, folder: "products" | "requests"): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Only JPG, PNG or WebP images are allowed");
  if (file.size > MAX_BYTES) throw new Error("Each image must be under 8 MB");
  const name = `${folder}/${randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(name, file, { access: "public", contentType: file.type });
    return blob.url;
  }

  if (process.env.VERCEL) throw new Error("Uploads need BLOB_READ_WRITE_TOKEN on Vercel (connect a Blob store).");
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(process.cwd(), "public", "uploads", name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}
