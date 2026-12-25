import { Link } from "react-router-dom";
import { MonitorPlay, Presentation, Tv, UserCog } from "lucide-react";
import { THEMES } from "./registry";

/**
 * /auction-themes — every cinematic theme, for the boss to review and pick.
 *
 * Each opens on a pretend auction (no tournament, no server); the arrows in
 * the review bar flip through themes without coming back here. Choosing one
 * for a real tournament happens on Site Settings → Auction room.
 */
const ThemeGallery = () => (
  <div className="min-h-screen bg-[#07080d] px-5 py-10 text-white" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
    <div className="mx-auto max-w-6xl">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-white/40">CricBid · auction looks</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">Pick the room your auction deserves</h1>
          <p className="mt-3 max-w-2xl text-white/60">
            {THEMES.length} themes, each with an auction room, a fullscreen screen for the hall or a stream, and a
            transparent YouTube / OBS overlay for over the camera. Every one plays a made-up auction so you can watch
            bids, a SOLD and an UNSOLD. The original Classic room is unchanged and stays available.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/site-themes" className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10">
            Page themes →
          </Link>
          <Link to="/site-settings" className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10">
            Assign on Site Settings →
          </Link>
        </div>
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
              <p className="mt-1 min-h-[3rem] text-sm text-white/60">{t.tagline}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-semibold">
                <Link to={`/auction-themes/${t.id}/room`} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 hover:bg-white/20">
                  <Presentation className="h-4 w-4" /> Room
                </Link>
                <Link to={`/auction-themes/${t.id}/room?as=host`} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 hover:bg-white/20">
                  <UserCog className="h-4 w-4" /> Auctioneer
                </Link>
                <Link to={`/auction-themes/${t.id}/fullscreen`} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 hover:bg-white/20">
                  <Tv className="h-4 w-4" /> Fullscreen
                </Link>
                <Link to={`/auction-themes/${t.id}/stream`} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 hover:bg-white/20">
                  <MonitorPlay className="h-4 w-4" /> YouTube / OBS
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </div>
);

export default ThemeGallery;
