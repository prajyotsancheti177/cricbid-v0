import { Link } from "react-router-dom";
import { Gavel } from "lucide-react";
import { PREVIEW_PAGE_LABEL, PREVIEW_PAGES } from "./contract";
import { THEMES } from "./registry";

/**
 * /site-themes — every theme's version of the public tournament, player and
 * team pages, on made-up data, for the boss to review. Each theme matches the
 * auction-room theme of the same name.
 */
const SiteThemeGallery = () => (
  <div className="min-h-screen bg-[#07080d] px-5 py-10 text-white" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
    <div className="mx-auto max-w-6xl">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-white/40">CricBid · page looks</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">Dress the whole tournament</h1>
          <p className="mt-3 max-w-2xl text-white/60">
            {THEMES.length} themes for the tournament list, a tournament, its players, its teams, a team's squad and the player registration form. Each
            matches the auction room of the same name, so a tournament can look the same from its listing to its last
            sale. Everything here is made-up data, and the sample registration forms send nothing.
          </p>
        </div>
        <Link to="/auction-themes" className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10">
          Auction room themes →
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {THEMES.map((t, i) => (
          <article key={t.id} className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-30 transition-opacity group-hover:opacity-50"
              style={{ background: `radial-gradient(circle, ${t.accent}, transparent 70%)` }}
            />
            <div className="relative">
              <div className="flex items-center gap-2 text-xs font-bold text-white/40">
                <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="h-2 w-2 rounded-full" style={{ background: t.accent }} />
              </div>
              <h2 className="mt-2 text-2xl font-black" style={{ color: t.accent }}>{t.name}</h2>
              <p className="mt-1 min-h-[2.5rem] text-sm text-white/55">{t.tagline}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {PREVIEW_PAGES.map((p) => (
                  <Link key={p} to={`/site-themes/${t.id}/${p}`} className="rounded-xl bg-white/[0.06] px-3 py-2 text-sm font-semibold hover:bg-white/15">
                    {PREVIEW_PAGE_LABEL[p]}
                  </Link>
                ))}
                <Link to={`/auction-themes/${t.id}/room`} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-white/60 hover:bg-white/10">
                  <Gavel className="h-3.5 w-3.5" /> Auction room
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </div>
);

export default SiteThemeGallery;
