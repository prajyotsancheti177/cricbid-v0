import AsyncStorage from "@react-native-async-storage/async-storage";

export const API_BASE = process.env.EXPO_PUBLIC_API_URL || "https://cric-bid.com";

const TOKEN_KEY = "cricbid_session_token";
let token: string | null = null;
let onExpired: (() => void) | null = null;

export const loadToken = async () => {
  token = await AsyncStorage.getItem(TOKEN_KEY);
  return token;
};

export const setToken = async (value: string | null) => {
  token = value;
  if (value) await AsyncStorage.setItem(TOKEN_KEY, value);
  else await AsyncStorage.removeItem(TOKEN_KEY);
};

export const hasToken = () => Boolean(token);

/** Called when the server says the session is gone, so the app can sign out. */
export const setSessionExpiredHandler = (fn: () => void) => {
  onExpired = fn;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** POST JSON to the CricBid API and return `data` from `{ success, message, data }`. */
export async function post<T>(path: string, body: object = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "x-session-token": token } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Could not reach CricBid. Check your connection.", 0);
  }

  const json = await res.json().catch(() => ({}));

  if (res.status === 401 && token) {
    const code = String(json?.code || "");
    if (code === "SESSION_EXPIRED" || code === "SESSION_INVALID" || code === "NO_SESSION") onExpired?.();
  }
  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status);
  }
  return json.data as T;
}

/** GET from the CricBid API and return `data` from `{ success, message, data }`. */
export async function get<T>(path: string, query: Record<string, string | number | undefined> = {}): Promise<T> {
  const qs = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}${qs ? `?${qs}` : ""}`, {
      headers: { ...(token ? { "x-session-token": token } : {}) },
    });
  } catch {
    throw new ApiError("Could not reach CricBid. Check your connection.", 0);
  }

  const json = await res.json().catch(() => ({}));

  if (res.status === 401 && token) {
    const code = String(json?.code || "");
    if (code === "SESSION_EXPIRED" || code === "SESSION_INVALID" || code === "NO_SESSION") onExpired?.();
  }
  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status);
  }
  return json.data as T;
}
