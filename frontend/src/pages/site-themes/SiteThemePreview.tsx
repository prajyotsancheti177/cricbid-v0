import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MotionConfig, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Grid3x3 } from "lucide-react";
import { PAGE_LABEL, SITE_PAGES, type SitePage, type SitePlayer } from "./contract";
import { SITE_DEMO } from "./demo/siteDemo";
import { SITE_DEMO_BIG, SITE_DEMO_SPARSE } from "./demo/siteDemoVariants";
import { buildHelpers } from "./kit";
import { THEMES, themeMeta, useSiteTheme } from "./registry";

/**
 * /site-themes/:themeId/:page — one theme's version of a public page, on
 * made-up data. Links inside the page stay inside the preview and keep the
 * theme. No API calls.
 *
 *   ?chrome=0   hide the review bar (press H to toggle)
 *   ?motion=0   preview with motion off
 *   ?data=sparse|big   stress data (see demo/siteDemoVariants.ts)
 */
const SiteThemePreview = () => {
  const { themeId = "", page: rawPage = "tournaments" } = useParams();
  const page = (SITE_PAGES.includes(rawPage as SitePage) ? rawPage : "tournaments") as SitePage;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const motionOn = params.get("motion") !== "0" && !reduced;
  const data = params.get("data") === "sparse" ? SITE_DEMO_SPARSE : params.get("data") === "big" ? SITE_DEMO_BIG : SITE_DEMO;
  const [chrome, setChrome] = useState(params.get("chrome") !== "0");
  const [selected, setSelected] = useState<SitePlayer | null>(null);
  const { module, loading } = useSiteTheme(themeId);
  const meta = themeMeta(themeId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "h" || e.key === "H") setChrome((c) => !c);
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A new page starts at the top with no panel open.
  useEffect(() => {
    setSelected(null);
    window.scrollTo(0, 0);
  }, [page, themeId]);

  const to = useCallback(
    (theme: string, p: SitePage) => navigate({ pathname: `/site-themes/${theme}/${p}`, search: params.toString() ? `?${params}` : "" }),
    [navigate, params],
  );

  const helpers = useMemo(
    () =>
      buildHelpers(
        {
          tournaments: () => to(themeId, "tournaments"),
          tournament: () => to(themeId, "tournament"),
          players: () => to(themeId, "players"),
          teams: () => to(themeId, "teams"),
          team: () => to(themeId, "team"),
        },
        setSelected,
      ),
    [to, themeId],
  );

  if (!meta) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        Unknown theme. <Link className="ml-2 underline" to="/site-themes">See all themes</Link>
      </div>
    );
  }

  const i = THEMES.findIndex((t) => t.id === themeId);
  const prev = THEMES[(i - 1 + THEMES.length) % THEMES.length];
  const next = THEMES[(i + 1) % THEMES.length];
  const Page = module
    ? { tournaments: module.Tournaments, tournament: module.Tournament, players: module.Players, teams: module.Teams, team: module.Team }[page]
    : null;

  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      {loading || !Page ? (
        <div className="min-h-screen bg-black" />
      ) : (
        <Page key={`${themeId}-${page}-${params.get("data") ?? ""}`} data={data} helpers={helpers} selectedPlayer={selected} motionOn={motionOn} />
      )}

      {chrome && (
        <div
          className="fixed bottom-3 left-1/2 z-[1000] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/10 bg-black/85 p-1.5 text-xs text-white shadow-2xl"
          style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
        >
          <Link to="/site-themes" className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 hover:bg-white/15" title="All themes">
            <Grid3x3 className="h-3.5 w-3.5" /> All
          </Link>
          <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-xl hover:bg-white/15" onClick={() => to(prev.id, page)} title={prev.name}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1 font-bold" style={{ color: meta.accent }}>{meta.name}</span>
          <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-xl hover:bg-white/15" onClick={() => to(next.id, page)} title={next.name}>
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-white/15" />
          {SITE_PAGES.map((p) => (
            <button key={p} type="button" onClick={() => to(themeId, p)} className={`h-8 rounded-xl px-2.5 ${p === page ? "bg-white text-black" : "hover:bg-white/15"}`}>
              {PAGE_LABEL[p]}
            </button>
          ))}
          <Link to={`/auction-themes/${themeId}/room`} className="h-8 rounded-xl px-2.5 leading-8 text-white/70 hover:bg-white/15">
            Auction room ↗
          </Link>
          <span className="hidden px-1.5 text-white/40 lg:inline">H hides this bar</span>
        </div>
      )}
    </MotionConfig>
  );
};

export default SiteThemePreview;
