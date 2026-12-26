import apiConfig from "@/config/apiConfig";
import { authHeaders, jsonAuthHeaders } from "@/lib/auth";
import type { Layout } from "./types";

const base = `${apiConfig.baseUrl}/api/overlay-layout`;

const call = async <T,>(path: string, body: Record<string, unknown>): Promise<T> => {
  const res = await fetch(`${base}/${path}`, { method: "POST", headers: jsonAuthHeaders(), body: JSON.stringify(body) });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message || `Request failed (${res.status})`);
  return json.data as T;
};

export const overlayApi = {
  list: (tournamentId: string) => call<Layout[]>("list", { tournamentId }),
  get: (tournamentId: string, layoutId: string) => call<Layout>("get", { tournamentId, layoutId }),
  create: (tournamentId: string, body: Partial<Layout>) => call<Layout>("create", { tournamentId, ...body }),
  update: (tournamentId: string, layoutId: string, patch: Partial<Layout>) => call<Layout>("update", { tournamentId, layoutId, ...patch }),
  duplicate: (tournamentId: string, layoutId: string) => call<Layout>("duplicate", { tournamentId, layoutId }),
  remove: (tournamentId: string, layoutId: string) => call<null>("delete", { tournamentId, layoutId }),
  rotateKey: (tournamentId: string, layoutId: string) => call<Layout>("rotate-key", { tournamentId, layoutId }),
  upload: async (tournamentId: string, file: File): Promise<{ url: string; kind: "image" | "video"; name: string }> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${base}/upload?tournamentId=${encodeURIComponent(tournamentId)}`, { method: "POST", headers: authHeaders(), body: form });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) throw new Error(json?.message || `Upload failed (${res.status})`);
    const url: string = json.data.url;
    // Local-disk uploads come back as a path on the API host.
    return { ...json.data, url: url.startsWith("/") ? `${apiConfig.baseUrl}${url}` : url };
  },
};

export const obsUrl = (publicKey: string) => `${window.location.origin}/overlay/custom/${publicKey}`;
