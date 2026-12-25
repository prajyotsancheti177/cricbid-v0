import { useEffect, useState } from "react";
import { THEMES, themeMeta, type ThemeMeta } from "../auction-themes/registry";
import type { SiteThemeModule } from "./contract";

/**
 * Site themes share ids, names and accents with the auction-room themes
 * (shared/auction-room-themes.json). Each theme's pages live in
 * ./themes/<id>/index.tsx and load only when viewed.
 */

export { THEMES, themeMeta, type ThemeMeta };

const modules = import.meta.glob<{ default: SiteThemeModule }>("./themes/*/index.tsx");

export const useSiteTheme = (id: string | undefined) => {
  const [mod, setMod] = useState<{ id: string; module: SiteThemeModule | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    const load = modules[`./themes/${id}/index.tsx`];
    (load ? load().then((m) => m.default) : Promise.resolve(null))
      .then((m) => { if (!cancelled) setMod({ id, module: m }); })
      .catch(() => { if (!cancelled) setMod({ id, module: null }); });
    return () => { cancelled = true; };
  }, [id]);
  return { module: mod && mod.id === id ? mod.module : null, loading: !mod || mod.id !== id };
};
