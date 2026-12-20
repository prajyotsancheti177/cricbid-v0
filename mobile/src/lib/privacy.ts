import { useCallback, useEffect, useState } from "react";
import { post } from "./api";
import { Player, Tournament } from "../types";

/**
 * Mirrors frontend/src/lib/privacyUtils.ts: when the site-wide
 * `maskFemalePlayers` setting is on, female players' photos are hidden for
 * tournaments created a week ago or earlier.
 */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

let settingsPromise: Promise<boolean> | null = null;
const maskSetting = () =>
  (settingsPromise ??= post<{ maskFemalePlayers?: boolean }>("/site-settings/get")
    .then(d => Boolean(d?.maskFemalePlayers))
    .catch(() => false));

export const useMasking = (tournamentId: string) => {
  const [eligible, setEligible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([maskSetting(), post<Tournament>("/tournament/detail", { tournamentId }).catch(() => null)])
      .then(([on, t]) => {
        const old = t?.createdAt ? Date.now() - new Date(t.createdAt).getTime() >= WEEK_MS : false;
        if (!cancelled) setEligible(on && old);
      });
    return () => { cancelled = true; };
  }, [tournamentId]);

  return useCallback(
    (p: Pick<Player, "gender"> | null | undefined) => eligible && (p?.gender || "").trim().toLowerCase() === "female",
    [eligible]
  );
};
