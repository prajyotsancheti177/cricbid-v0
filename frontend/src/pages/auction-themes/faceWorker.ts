/// <reference lib="webworker" />
/**
 * Finds the face in a player photo, off the main thread so a theme's
 * animations never stall while it works.
 *
 * BlazeFace looks at a 128-pixel square, so on a full-length photo the face is
 * a few pixels wide and missed. The photo is searched whole first, then in
 * overlapping tiles of half and a third of its short side, stopping at the
 * first size that finds a face.
 *
 * Replies { id, box } with the face as fractions of the photo, box null when
 * there is no face, or { id, error } when the photo cannot be read (a host
 * that does not allow cross-origin reads, a network failure).
 */
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-converter";
import * as blazeface from "@tensorflow-models/blazeface";

type Box = { x: number; y: number; w: number; h: number };
type Hit = Box & { p: number };

const TILE = 256;
const PASSES = [1, 0.5, 0.3];

let modelPromise: Promise<blazeface.BlazeFaceModel> | null = null;
const loadModel = () =>
  (modelPromise ??= (async () => {
    await tf.setBackend("cpu");
    await tf.ready();
    return blazeface.load({
      modelUrl: new URL("/models/blazeface/model.json", self.location.origin).href,
      maxFaces: 1,
      scoreThreshold: 0.75,
    });
  })());

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));

async function detect(src: string): Promise<Box | null> {
  const res = await fetch(src, { mode: "cors", credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob());
  const W = bitmap.width;
  const H = bitmap.height;
  const model = await loadModel();
  const canvas = new OffscreenCanvas(TILE, TILE);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");

  let best: Hit | null = null;
  try {
    for (const frac of PASSES) {
      const side = Math.max(1, Math.round(Math.min(W, H) * frac));
      const stride = Math.max(1, Math.round(side / 2));
      for (let y = 0; y < H; y += stride) {
        const sy = Math.min(y, H - side);
        for (let x = 0; x < W; x += stride) {
          const sx = Math.min(x, W - side);
          ctx.clearRect(0, 0, TILE, TILE);
          ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, TILE, TILE);
          const faces = await model.estimateFaces(ctx.getImageData(0, 0, TILE, TILE), false);
          const k = side / TILE;
          for (const f of faces) {
            const tl = f.topLeft as [number, number];
            const br = f.bottomRight as [number, number];
            const p = num((f.probability as unknown as number[])[0]);
            if (!best || p > best.p) {
              best = { x: sx + tl[0] * k, y: sy + tl[1] * k, w: (br[0] - tl[0]) * k, h: (br[1] - tl[1]) * k, p };
            }
          }
          if (sx === W - side) break;
        }
        if (sy === H - side) break;
      }
      if (best) break;
    }
  } finally {
    bitmap.close();
  }
  if (!best) return null;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { x: clamp(best.x / W), y: clamp(best.y / H), w: clamp(best.w / W), h: clamp(best.h / H) };
}

// Photos are searched one at a time: the CPU backend is single-threaded anyway.
let queue: Promise<unknown> = Promise.resolve();
self.onmessage = (e: MessageEvent<{ id: number; src: string }>) => {
  const { id, src } = e.data;
  queue = queue.then(() =>
    detect(src).then(
      (box) => self.postMessage({ id, box }),
      (err) => self.postMessage({ id, error: String(err) }),
    ),
  );
};
