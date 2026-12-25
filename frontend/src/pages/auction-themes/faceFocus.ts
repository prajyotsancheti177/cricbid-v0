import { useEffect, useState, type CSSProperties } from "react";

/**
 * Face-aware framing for player photos.
 *
 * A full-length phone shot puts the player's face at a tenth of the picture,
 * so a small circle or thumbnail shows sky and shirt. Here the face is found
 * once per photo (in a worker, see faceWorker.ts), remembered on this device,
 * and `frameFace` zooms a frame in on it only when the face would otherwise
 * be small. Photos that are already portraits, photos with no face, and
 * photos whose host does not allow the pixels to be read keep the plain
 * centred cover crop.
 */

/** The face, as fractions of the photo's width and height. */
export type FaceBox = { x: number; y: number; w: number; h: number };

const STORE_KEY = "cricbid.face.v1:";

const memory = new Map<string, FaceBox | null>();
const inflight = new Map<string, Promise<FaceBox | null>>();

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, (r: { box?: FaceBox | null; error?: string }) => void>();

const getWorker = () => {
  if (!worker) {
    worker = new Worker(new URL("./faceWorker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; box?: FaceBox | null; error?: string }>) => {
      const done = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      done?.(e.data);
    };
  }
  return worker;
};

const readStore = (src: string): FaceBox | null | undefined => {
  try {
    const raw = localStorage.getItem(STORE_KEY + src);
    if (raw === null) return undefined;
    return raw === "0" ? null : (JSON.parse(raw) as FaceBox);
  } catch {
    return undefined;
  }
};

const writeStore = (src: string, box: FaceBox | null) => {
  try {
    localStorage.setItem(STORE_KEY + src, box ? JSON.stringify(box) : "0");
  } catch {
    /* storage full or blocked: the in-memory copy still serves this visit */
  }
};

/** The face in a photo, or null. Resolves null (unremembered) when the photo cannot be read. */
export const findFace = (src: string): Promise<FaceBox | null> => {
  if (memory.has(src)) return Promise.resolve(memory.get(src) ?? null);
  const stored = readStore(src);
  if (stored !== undefined) {
    memory.set(src, stored);
    return Promise.resolve(stored);
  }
  const running = inflight.get(src);
  if (running) return running;
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return Promise.resolve(null);

  const job = new Promise<FaceBox | null>((resolve) => {
    const id = nextId++;
    waiting.set(id, (r) => {
      inflight.delete(src);
      if (r.error) return resolve(null); // a read failure may be temporary: do not remember it
      const box = r.box ?? null;
      memory.set(src, box);
      writeStore(src, box);
      resolve(box);
    });
    try {
      getWorker().postMessage({ id, src: new URL(src, location.href).href });
    } catch {
      waiting.delete(id);
      inflight.delete(src);
      resolve(null);
    }
  });
  inflight.set(src, job);
  return job;
};

/** The face in `src` once known; null while looking, without a face, or unreadable. */
export const useFaceBox = (src: string | null): FaceBox | null => {
  const [box, setBox] = useState<FaceBox | null>(() => (src ? memory.get(src) ?? null : null));
  useEffect(() => {
    if (!src) {
      setBox(null);
      return;
    }
    let live = true;
    setBox(memory.get(src) ?? null);
    findFace(src).then((b) => live && setBox(b));
    return () => {
      live = false;
    };
  }, [src]);
  return box;
};

/**
 * Where to draw a photo so its face is big enough in a frame of `frameW` ×
 * `frameH`. Returns null when the plain cover crop already shows the face at
 * a good size, so portraits are left exactly as they were.
 *
 * The face box (eyes to chin) is made at least 30% of the frame's
 * height, capped at 100px so a big poster frame keeps the body in view,
 * and placed a little above centre with room for the hair. The zoom never
 * leaves an empty edge and never goes past three times the cover crop.
 */
export const frameFace = (
  frameW: number,
  frameH: number,
  imgW: number,
  imgH: number,
  face: FaceBox,
): CSSProperties | null => {
  if (frameW < 4 || frameH < 4 || imgW < 4 || imgH < 4) return null;
  const cover = Math.max(frameW / imgW, frameH / imgH);
  const faceH = face.h * imgH;
  if (faceH <= 0) return null;
  const target = Math.min(frameH * 0.3, 100);
  if (faceH * cover >= target * 0.92) return null;

  const scale = Math.min(target / faceH, cover * 3);
  const w = imgW * scale;
  const h = imgH * scale;
  const cx = (face.x + face.w / 2) * w;
  const cy = (face.y + face.h / 2) * h;
  const left = Math.min(0, Math.max(frameW - w, frameW / 2 - cx));
  const top = Math.min(0, Math.max(frameH - h, frameH * 0.46 - cy));
  return { position: "absolute", left, top, width: w, height: h, maxWidth: "none", maxHeight: "none" };
};
