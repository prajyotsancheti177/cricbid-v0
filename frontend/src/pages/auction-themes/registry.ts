import { useEffect, useState } from "react";
import catalogue from "../../../../shared/auction-room-themes.json";
import type { ThemeModule } from "./contract";

/**
 * The theme catalogue. Names and ids come from shared/auction-room-themes.json
 * (the backend reads the same file to know which ids are valid); the code for
 * each lives in ./themes/<id>/index.tsx and is loaded only when used, so a
 * room never downloads the other fourteen.
 */

export interface ThemeMeta {
  id: string;
  name: string;
  accent: string;
  tagline: string;
}

export const THEMES: ThemeMeta[] = catalogue.themes;

export const themeMeta = (id: string): ThemeMeta | undefined => THEMES.find((t) => t.id === id);

const modules = import.meta.glob<{ default: ThemeModule }>("./themes/*/index.tsx");

export const loadTheme = async (id: string): Promise<ThemeModule | null> => {
  const load = modules[`./themes/${id}/index.tsx`];
  if (!load) return null;
  return (await load()).default;
};

/** The theme's components, or null while loading / when the id is unknown. */
export const useThemeModule = (id: string | undefined) => {
  const [mod, setMod] = useState<{ id: string; module: ThemeModule | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    loadTheme(id)
      .then((m) => { if (!cancelled) setMod({ id, module: m }); })
      .catch(() => { if (!cancelled) setMod({ id, module: null }); });
    return () => { cancelled = true; };
  }, [id]);
  return {
    module: mod && mod.id === id ? mod.module : null,
    loading: !mod || mod.id !== id,
  };
};
