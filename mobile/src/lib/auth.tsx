import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { loadToken, post, setSessionExpiredHandler, setToken } from "./api";
import { User } from "../types";

const USER_KEY = "cricbid_user";

export const MANAGING_ROLES = ["boss", "super_user", "tournament_host"];
export const ADMIN_ROLES = ["boss", "super_user"];

interface AuthValue {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  canManage: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const clear = useCallback(async () => {
    await setToken(null);
    await AsyncStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => { clear(); });
    (async () => {
      const t = await loadToken();
      const raw = await AsyncStorage.getItem(USER_KEY);
      if (t && raw) {
        setUser(JSON.parse(raw));
        // The stored role is a snapshot; the server is the authority on it.
        try {
          const fresh = await post<User>("/user/detail");
          if (fresh) {
            setUser(fresh);
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(fresh));
          }
        } catch { /* offline: keep the snapshot */ }
      }
      setReady(true);
    })();
  }, [clear]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await post<User & { sessionToken?: string }>("/user/login", { email, password });
    const { sessionToken, ...safe } = data;
    if (!sessionToken) throw new Error("The server did not issue a session.");
    await setToken(sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(safe));
    setUser(safe);
    return safe;
  }, []);

  const logout = useCallback(async () => {
    try { await post("/user/logout"); } catch { /* signing out locally is what matters */ }
    await clear();
  }, [clear]);

  const role = String(user?.role || "");
  return (
    <AuthContext.Provider
      value={{ user, ready, login, logout, canManage: MANAGING_ROLES.includes(role), isAdmin: ADMIN_ROLES.includes(role) }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
};
