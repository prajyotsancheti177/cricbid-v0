import { AnimatePresence, motion } from "framer-motion";
import type { OverlayProps, RoomProps, ThemeModule } from "../../contract";
import { useGoogleFonts, useTransparentPage } from "../../kit";
import {
  BidderTile,
  Book,
  Countdown,
  EASE,
  FONTS,
  Gavel,
  Hairframe,
  Ornament,
  Paddle,
  PaddleLine,
  Portrait,
  PriceFigure,
  Sheen,
  Stage1080,
  Takeover,
  describe,
  lotOf,
  lotOfPlayer,
  nameScale,
  paddleOf,
  useGoldLeaf,
  type Ctx,
} from "./parts";
import "./gala.css";

/**
 * GALA — a black-tie evening sale.
 *
 * The player is offered like a lot in an auction-house catalogue: a framed
 * portrait under museum light, a provenance line, the price set in large
 * serif numerals, and the leading bidder named by paddle. Each bid lands with
 * a glint and a quiet chime of hairline rings; the gavel falls on SOLD; a
 * record is gilded; an unsold lot is simply "Passed".
 */

const nextBidOf = (ctx: Ctx) => (ctx.model.currentBid > 0 ? ctx.model.currentBid + ctx.model.bidIncrement : ctx.model.openingBid);

/** The currency board: opening, next bid and the raise, ruled in gold. */
const Board = ({ ctx, labelPx, valuePx, padX }: { ctx: Ctx; labelPx: number; valuePx: number; padX: number }) => {
  const { model, helpers } = ctx;
  const cells: [string, number][] = [
    ["Opening", model.openingBid],
    ["Next bid", nextBidOf(ctx)],
    ["Raise", model.bidIncrement],
  ];
  return (
    <div className="relative inline-flex max-w-full border-y border-[rgba(212,175,55,0.28)]">
      {cells.map(([label, value], i) => (
        <div key={label} className={`min-w-0 py-2 ${i ? "border-l border-[rgba(212,175,55,0.2)]" : ""}`} style={{ paddingLeft: i ? padX : 0, paddingRight: padX }}>
          <div className="g-sc g-mute whitespace-nowrap" style={{ fontSize: labelPx }}>
            {label}
          </div>
          <div className="g-serif g-num whitespace-nowrap text-[#eadcb2]" style={{ fontSize: valuePx, lineHeight: 1.15 }}>
            {helpers.formatPts(value)}
            <span className="g-sc ml-1 g-faint" style={{ fontSize: labelPx }}>
              Pts
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

const Crest = ({ size = 38 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className="shrink-0">
    <circle cx="20" cy="20" r="18.5" fill="none" stroke="#d4af37" strokeWidth="0.8" />
    <circle cx="20" cy="20" r="15" fill="none" stroke="rgba(212,175,55,0.4)" strokeWidth="0.6" />
    <path d="M20 8 L27 20 L20 32 L13 20 Z" fill="none" stroke="#d4af37" strokeWidth="0.9" />
    <path d="M20 13 L24 20 L20 27 L16 20 Z" fill="#d4af37" />
  </svg>
);

const provenance = (ctx: Ctx) => {
  const c = ctx.model.cricHeroes;
  if (!c) return null;
  const parts = [
    c.matches != null ? `${c.matches} matches` : null,
    c.runs != null ? `${c.runs} runs` : null,
    c.wickets != null ? `${c.wickets} wickets` : null,
    c.strikeRate != null ? `strike rate ${Math.round(c.strikeRate)}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
};

/* ══ Room ═════════════════════════════════════════════════════════════ */

const RoomLot = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player!;
  const mo = settings.motionOn;
  const lot = lotOf(model);
  const cat = p.playerCategory || (model.category && model.category !== "All" ? model.category : null);
  const prov = provenance(ctx);
  const rise = (delay: number) => ({
    initial: mo ? { opacity: 0, y: 16 } : false,
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: EASE, delay },
  });
  return (
    <motion.div
      className="grid items-center gap-x-14 gap-y-10 md:grid-cols-[auto_minmax(0,1fr)]"
      exit={{ opacity: 0, y: -12, transition: { duration: 0.35, ease: EASE } }}
    >
      {/* The portrait, hung and lit */}
      <div className="relative mx-auto aspect-[4/5] w-[62vw] max-w-[340px] md:mx-0 md:h-[min(56vh,640px)] md:w-auto md:max-w-none">
        <motion.div
          className="g-houselight pointer-events-none absolute -inset-x-[40%] -top-[38%] h-[90%]"
          initial={mo ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
        />
        <motion.div
          className="absolute inset-[11px]"
          initial={mo ? { opacity: 0, scale: 1.06 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
        >
          <Portrait player={p} helpers={helpers} initialsClass="text-[clamp(4rem,9vw,9rem)]" />
        </motion.div>
        <Hairframe draw motionOn={mo} gap={6} />
        {lot !== null && (
          <motion.div
            {...rise(0.55)}
            className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 items-baseline gap-2 whitespace-nowrap border border-[rgba(212,175,55,0.6)] bg-[#0d0908] px-5 py-1.5"
          >
            <span className="g-sc text-[10px] g-gold">Lot</span>
            <span className="g-serif g-num text-[22px] leading-none">{lot}</span>
          </motion.div>
        )}
      </div>

      {/* The catalogue entry */}
      <div className="min-w-0">
        <motion.div {...rise(0.35)} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {lot !== null && <span className="g-sc g-gold">Lot {lot}</span>}
          {cat && (
            <>
              <span className="g-diamond !h-[5px] !w-[5px]" />
              <span className="g-sc g-mute">Category {cat}</span>
            </>
          )}
          {model.countdown && (
            <span className="ml-auto">
              <Countdown ctx={ctx} />
            </span>
          )}
        </motion.div>
        <div className="mt-2 overflow-hidden pb-[0.1em]">
          <motion.h1
            initial={mo ? { y: "105%" } : false}
            animate={{ y: 0 }}
            transition={{ duration: 0.85, ease: EASE, delay: 0.45 }}
            className="g-serif leading-[1.02]"
            style={{ fontSize: `calc(clamp(2.4rem, 4.5vw, 5.6rem) * ${nameScale(p.name)})`, fontWeight: 500, overflowWrap: "anywhere" }}
          >
            {p.name}
          </motion.h1>
        </div>
        <motion.p {...rise(0.62)} className="g-gara mt-1 text-[clamp(1.15rem,1.5vw,1.6rem)] italic g-mute">
          {describe(p) || "Offered without reserve"}
        </motion.p>
        {prov && (
          <motion.p {...rise(0.7)} className="g-gara mt-1 text-[clamp(1rem,1.2vw,1.3rem)] text-[rgba(243,234,216,0.78)]">
            <span className="g-sc mr-2 text-[10px] g-gold">Provenance</span>
            {prov}
          </motion.p>
        )}
        <motion.div {...rise(0.75)} className="g-rule-left my-[clamp(14px,2.6vh,30px)]" />
        <motion.div {...rise(0.85)}>
          <PriceFigure
            ctx={ctx}
            labelClass="text-[11px] mb-1"
            numClass="text-[clamp(4rem,8.2vw,9.6rem)] leading-[0.92] font-medium -mt-[0.12em]"
            unitClass="ml-3 text-[clamp(0.8rem,1.1vw,1.15rem)]"
          />
        </motion.div>
        <motion.div {...rise(0.95)} className="mt-3 text-[clamp(1.2rem,1.7vw,1.9rem)]">
          <PaddleLine ctx={ctx} size={52} textClass="" emptyClass="text-[clamp(1.1rem,1.5vw,1.6rem)]" />
        </motion.div>
        <motion.div {...rise(1.05)} className="mt-5">
          <Board ctx={ctx} labelPx={9.5} valuePx={20} padX={22} />
        </motion.div>
      </div>
    </motion.div>
  );
};

const RoomBetween = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings } = ctx;
  const mo = settings.motionOn;
  return (
    <motion.div
      className="flex min-h-[46vh] flex-col items-center justify-center py-8 text-center"
      initial={mo ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.8 }}
    >
      <Ornament width={170} />
      <div className="g-sc mt-7 text-[12px] g-gold">The evening sale</div>
      <h1 className="g-serif mt-3 max-w-[18ch] text-[clamp(2.6rem,6vw,6.4rem)] leading-[1.02]" style={{ fontWeight: 500, overflowWrap: "anywhere" }}>
        {model.tournamentName}
      </h1>
      <p className="g-gara mt-5 max-w-[40ch] text-[clamp(1.2rem,1.8vw,1.9rem)] italic g-mute">{model.notice ?? "The next lot will be offered shortly"}</p>
      <Ornament width={170} className="mt-8" />
    </motion.div>
  );
};

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const ctx: Ctx = { model, helpers, settings };
  const lot = lotOf(model);
  const showBook = settings.bidFeed && !!model.player;
  return (
    <div
      className={`th-gala g-room g-bg fixed inset-0 overflow-y-auto overflow-x-hidden ${settings.motionOn ? "" : "g-still"}`}
      style={{ paddingBottom: host.dockHeight }}
    >
      <div className="pointer-events-none fixed inset-0" aria-hidden>
        <div className="g-drape g-drape-l" />
        <div className="g-drape g-drape-r" />
        <div className="g-houselight g-breathe absolute inset-x-[18%] top-0 h-[75%]" />
        <div className="g-grain" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-[1720px] items-center justify-between gap-4 px-5 pb-4 pt-5 md:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <Crest />
          <div className="min-w-0">
            <div className="g-sc truncate text-[11px] g-gold">{model.tournamentName}</div>
            <div className="g-gara truncate text-[16px] italic g-mute">The Evening Sale</div>
          </div>
        </div>
        <Ornament width={150} className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block" />
        <div className="flex shrink-0 items-center gap-5 text-right">
          {lot !== null && model.player && (
            <div className="hidden sm:block">
              <div className="g-sc text-[9.5px] g-mute">Now offering</div>
              <div className="g-serif g-num text-[18px] leading-tight">Lot {lot}</div>
            </div>
          )}
          {model.viewerCount !== null && (
            <div>
              <div className="g-sc text-[9.5px] g-mute">In the room</div>
              <div className="g-serif g-num text-[18px] leading-tight">{model.viewerCount}</div>
            </div>
          )}
        </div>
      </header>
      <div className="g-rule relative z-10 mx-auto max-w-[1720px]" />

      <main
        className={`relative z-10 mx-auto grid max-w-[1720px] gap-10 px-5 pb-6 pt-8 md:px-10 md:pt-10 ${showBook ? "xl:grid-cols-[minmax(0,1fr)_290px]" : ""}`}
      >
        <section className="min-w-0">
          <AnimatePresence mode="wait">
            {model.player ? <RoomLot key={model.playerKey ?? "lot"} ctx={ctx} /> : <RoomBetween key="between" ctx={ctx} />}
          </AnimatePresence>
        </section>
        {showBook && (
          <aside className="min-w-0 xl:pt-1">
            <div className="mb-1 flex items-center gap-3">
              <span className="g-sc text-[11px] g-gold">The book</span>
              <span className="g-rule-left flex-1" />
              <span className="g-sc text-[9.5px] g-faint">
                {model.feed.length} {model.feed.length === 1 ? "bid" : "bids"}
              </span>
            </div>
            <Book ctx={ctx} max={9} />
          </aside>
        )}
      </main>

      <section className="relative z-10 mx-auto max-w-[1720px] px-5 md:px-10">
        <div className="mb-3 flex items-center gap-4">
          <span className="g-sc text-[11px] g-gold">The bidders</span>
          <span className="g-rule-left flex-1" />
          {host.isHost && <span className="g-gara text-[15px] italic g-mute">Raise a paddle to bid</span>}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 2xl:grid-cols-8">
          {model.teams.map((t, i) => (
            <BidderTile key={String(t._id)} ctx={ctx} team={t} index={i} isHost={host.isHost} onBid={() => host.bid(String(t._id))} />
          ))}
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex h-[76px] max-w-[1720px] items-center px-5 md:px-10">
        <span className="g-sc max-w-[60%] text-[9.5px] g-faint">Sale conducted in Pts · the result stands when the gavel falls</span>
      </footer>

      <Takeover ctx={ctx} variant="room" bottomInset={host.dockHeight} />
    </div>
  );
};

/* ══ Fullscreen (1920×1080) ═══════════════════════════════════════════ */

const FsLot = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player!;
  const mo = settings.motionOn;
  const lot = lotOf(model);
  const cat = p.playerCategory || (model.category && model.category !== "All" ? model.category : null);
  const prov = provenance(ctx);
  const rise = (delay: number) => ({
    initial: mo ? { opacity: 0, y: 20 } : false,
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.65, ease: EASE, delay },
  });
  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      {/* Spotlight on the portrait */}
      <motion.div
        className="g-houselight absolute"
        style={{ left: 40, top: -60, width: 720, height: 760 }}
        initial={mo ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
      />
      <div className="absolute" style={{ left: 150, top: 150, width: 500, height: 625 }}>
        <motion.div
          className="absolute"
          style={{ inset: 14 }}
          initial={mo ? { opacity: 0, scale: 1.06 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
        >
          <Portrait player={p} helpers={helpers} initialsClass="text-[10rem]" />
        </motion.div>
        <Hairframe draw motionOn={mo} gap={8} />
      </div>
      <motion.div {...rise(0.55)} className="absolute flex flex-col items-center text-center" style={{ left: 150, top: 800, width: 500 }}>
        <div className="flex items-baseline gap-3">
          <span className="g-sc text-[15px] g-gold">Lot</span>
          <span className="g-serif g-num text-[44px] leading-none">{lot ?? "–"}</span>
        </div>
        {p.skill && <div className="g-sc mt-2 text-[12px] g-mute">{p.skill}</div>}
      </motion.div>

      {/* The catalogue entry */}
      <div className="absolute flex flex-col [&>*]:shrink-0" style={{ left: 760, top: 150, width: 1030 }}>
        <motion.div {...rise(0.35)} className="flex items-center gap-4 text-[15px]">
          {lot !== null && <span className="g-sc g-gold">Lot {lot}</span>}
          {cat && (
            <>
              <span className="g-diamond !h-[6px] !w-[6px]" />
              <span className="g-sc g-mute">Category {cat}</span>
            </>
          )}
          {model.countdown && (
            <span className="ml-auto">
              <Countdown ctx={ctx} />
            </span>
          )}
        </motion.div>
        <div className="mt-3 overflow-hidden pb-2">
          <motion.div
            initial={mo ? { y: "105%" } : false}
            animate={{ y: 0 }}
            transition={{ duration: 0.85, ease: EASE, delay: 0.45 }}
            className="g-serif leading-[1.0]"
            style={{ fontSize: 112 * nameScale(p.name), fontWeight: 500 }}
          >
            {p.name}
          </motion.div>
        </div>
        <motion.div {...rise(0.62)} className="g-gara mt-1 text-[32px] italic g-mute">
          {describe(p) || "Offered without reserve"}
        </motion.div>
        {prov && (
          <motion.div {...rise(0.7)} className="g-gara mt-1 text-[24px] text-[rgba(243,234,216,0.8)]">
            <span className="g-sc mr-3 text-[13px] g-gold">Provenance</span>
            {prov}
          </motion.div>
        )}
        <motion.div {...rise(0.75)} className="g-rule-left my-6" />
        <motion.div {...rise(0.85)}>
          <PriceFigure ctx={ctx} labelClass="text-[15px] mb-1" numClass="text-[190px] leading-[0.9] font-medium -mt-[0.14em]" unitClass="ml-4 text-[24px]" />
        </motion.div>
        <motion.div {...rise(0.95)} className="mt-1 flex items-end justify-between gap-8">
          <div className="min-w-0 flex-1 text-[38px]">
            <PaddleLine ctx={ctx} size={72} textClass="" emptyClass="text-[34px]" />
          </div>
        </motion.div>
        <motion.div {...rise(1.05)} className="mt-6">
          <Board ctx={ctx} labelPx={12} valuePx={28} padX={34} />
        </motion.div>
      </div>
    </motion.div>
  );
};

const FsBetween = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings } = ctx;
  return (
    <motion.div
      className="absolute flex flex-col items-center justify-center text-center"
      style={{ left: 200, right: 200, top: 130, height: 740 }}
      initial={settings.motionOn ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      transition={{ duration: 0.9 }}
    >
      <Crest size={64} />
      <div className="g-sc mt-8 text-[17px] g-gold">The evening sale</div>
      <div className="g-serif mt-4 max-w-[1300px] text-[124px] leading-[1.0]" style={{ fontWeight: 500 }}>
        {model.tournamentName}
      </div>
      <Ornament width={240} className="mt-10" />
      <div className="g-gara mt-8 text-[40px] italic g-mute">{model.notice ?? "The next lot will be offered shortly"}</div>
    </motion.div>
  );
};

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const ctx: Ctx = { model, helpers, settings };
  const lot = lotOf(model);
  return (
    <div className={`th-gala g-bg fixed inset-0 overflow-hidden ${settings.motionOn ? "" : "g-still"}`}>
      <Stage1080>
        <div className="g-drape g-drape-l" />
        <div className="g-drape g-drape-r" />
        <div className="g-houselight g-breathe absolute" style={{ left: 380, right: 380, top: 0, height: 900 }} />
        <div className="g-grain" />

        {/* Masthead */}
        <div className="absolute flex items-center justify-between" style={{ left: 96, right: 96, top: 40, height: 52 }}>
          <div className="flex min-w-0 items-center gap-4">
            <Crest size={46} />
            <div className="min-w-0">
              <div className="g-sc max-w-[620px] truncate text-[15px] g-gold">{model.tournamentName}</div>
              <div className="g-gara text-[21px] italic g-mute">The Evening Sale</div>
            </div>
          </div>
          <Ornament width={200} className="absolute left-1/2 -translate-x-1/2" />
          <div className="flex items-center gap-10 text-right">
            {model.player && lot !== null && (
              <div>
                <div className="g-sc text-[12px] g-mute">Now offering</div>
                <div className="g-serif g-num text-[26px] leading-tight">Lot {lot}</div>
              </div>
            )}
            {model.viewerCount !== null && (
              <div>
                <div className="g-sc text-[12px] g-mute">In the room</div>
                <div className="g-serif g-num text-[26px] leading-tight">{model.viewerCount}</div>
              </div>
            )}
          </div>
        </div>
        <div className="g-rule absolute" style={{ left: 96, right: 96, top: 112 }} />

        <AnimatePresence mode="wait">
          {model.player ? <FsLot key={model.playerKey ?? "lot"} ctx={ctx} /> : <FsBetween key="between" ctx={ctx} />}
        </AnimatePresence>

        {/* The bidders */}
        <div className="absolute" style={{ left: 96, right: 96, top: 892 }}>
          <div className="mb-3 flex items-center gap-4">
            <span className="g-sc text-[13px] g-gold">The bidders</span>
            <span className="g-rule-left flex-1" />
          </div>
          <div className="grid grid-cols-8 gap-3">
            {model.teams.slice(0, 8).map((t, i) => (
              <BidderTile key={String(t._id)} ctx={ctx} team={t} index={i} isHost={false} compact />
            ))}
          </div>
        </div>

        <Takeover ctx={ctx} variant="frame" />
      </Stage1080>
    </div>
  );
};

/* ══ Stream (1920×1080, transparent) ══════════════════════════════════ */

const cardIn = (mo: boolean) => ({
  initial: mo ? { opacity: 0, y: 28 } : false,
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 22, transition: { duration: 0.35, ease: EASE } },
  transition: { duration: 0.6, ease: EASE },
});

const StreamLot = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player!;
  const mo = settings.motionOn;
  const lot = lotOf(model);
  const cat = p.playerCategory || (model.category && model.category !== "All" ? model.category : null);
  const fade = (delay: number) => ({ initial: mo ? { opacity: 0, x: -10 } : false, animate: { opacity: 1, x: 0 }, transition: { duration: 0.5, ease: EASE, delay } });
  return (
    <motion.div {...cardIn(mo)} className="g-card relative flex h-[164px] items-stretch" style={{ width: 1380 }}>
      <Hairframe draw motionOn={mo} gap={5} />
      {/* Cameo */}
      <motion.div {...fade(0.25)} className="relative ml-8 shrink-0" style={{ width: 132, height: 168, marginTop: -26 }}>
        <div className="absolute inset-0 overflow-hidden rounded-[50%] bg-[#120c0a]">
          <Portrait player={p} helpers={helpers} initialsClass="text-[3.4rem]" />
        </div>
        <div className="pointer-events-none absolute inset-0 rounded-[50%] border-2 border-[#d4af37]" />
        <div className="pointer-events-none absolute -inset-[6px] rounded-[50%] border border-[rgba(212,175,55,0.4)]" />
      </motion.div>
      {/* Entry */}
      <div className="flex min-w-0 flex-1 flex-col justify-center pl-8 pr-6">
        <motion.div {...fade(0.35)} className="flex items-center gap-3 text-[13px]">
          {lot !== null && <span className="g-sc g-gold">Lot {lot}</span>}
          {cat && (
            <>
              <span className="g-diamond !h-[5px] !w-[5px]" />
              <span className="g-sc g-mute">Category {cat}</span>
            </>
          )}
        </motion.div>
        <motion.div {...fade(0.42)} className="g-serif truncate leading-[1.1]" style={{ fontSize: 54 * nameScale(p.name), fontWeight: 500 }}>
          {p.name}
        </motion.div>
        <motion.div {...fade(0.5)} className="g-gara truncate text-[23px] italic g-mute">
          {describe(p) || "Offered without reserve"}
        </motion.div>
      </div>
      <div className="my-6 w-px bg-[rgba(212,175,55,0.42)]" />
      {/* Price */}
      <motion.div {...fade(0.55)} className="flex w-[480px] shrink-0 flex-col justify-center px-8">
        <PriceFigure ctx={ctx} stackedUnit labelClass="text-[11px]" numClass="text-[72px] leading-[0.95] font-medium" unitClass="ml-4 text-[13px]" />
        <div className="mt-1.5 text-[21px]">
          <PaddleLine ctx={ctx} size={40} textClass="" emptyClass="text-[20px]" />
        </div>
      </motion.div>
    </motion.div>
  );
};

const StreamResult = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const m = model.moment!;
  const mo = settings.motionOn;
  const impact = 0.1 + 0.55 * 0.62;
  const lot = lotOfPlayer(m.player);
  const after = (delay: number) => ({ initial: mo ? { opacity: 0, y: 10 } : false, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, ease: EASE, delay } });

  if (m.kind === "unsold")
    return (
      <motion.div {...cardIn(mo)} className="g-card relative flex h-[132px] items-center" style={{ width: 1100 }}>
        <Hairframe motionOn={mo} gap={5} colour="#b9ad94" corners={false} />
        <motion.div {...after(0.15)} className="g-serif shrink-0 pl-12 pr-10 italic leading-none text-[rgba(243,234,216,0.8)]" style={{ fontSize: 84, fontWeight: 400 }}>
          Passed
        </motion.div>
        <div className="my-7 w-px self-stretch bg-[rgba(243,234,216,0.25)]" />
        <motion.div {...after(0.35)} className="min-w-0 flex-1 px-10">
          <div className="g-sc text-[13px] g-mute">{lot !== null ? `Lot ${lot}` : "The lot"}</div>
          <div className="g-serif truncate text-[40px] leading-tight" style={{ fontWeight: 500 }}>
            {m.player.name}
          </div>
          <div className="g-gara text-[22px] italic g-mute">Did not sell this round</div>
        </motion.div>
      </motion.div>
    );

  const no = paddleOf(model.teams, m.team?._id);
  const colour = helpers.teamColour(m.team);
  return (
    <motion.div {...cardIn(mo)} className="relative" style={{ width: 1500 }}>
      {m.record && (
        <motion.div
          initial={mo ? { opacity: 0, y: 12 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8, ease: EASE }}
          className="g-card absolute -top-[52px] left-0 flex h-[42px] items-center gap-4 overflow-hidden px-6"
        >
          <Hairframe motionOn={mo} gap={3} corners={false} />
          <span className="g-diamond" />
          <span className="g-sc g-goldtext text-[15px]" style={{ letterSpacing: "0.44em", fontWeight: 600 }}>
            A house record
          </span>
          <span className="g-diamond" />
          <Sheen motionOn={mo} delay={1.2} repeat={2} strength={0.3} />
        </motion.div>
      )}
      <div className="g-card relative flex h-[172px] items-center overflow-visible">
        <Hairframe draw motionOn={mo} gap={5} />
        {m.record && <Sheen motionOn={mo} delay={1.0} repeat={1} strength={0.12} />}
        <div className="relative -mt-14 ml-2 shrink-0">
          <Gavel strikeKey={m.key} motionOn={mo} scale={0.56} ripple={colour} />
        </div>
        <motion.div
          initial={mo ? { opacity: 0, scale: 0.94 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: impact, ease: EASE }}
          className="g-serif g-goldtext shrink-0 pr-8 italic leading-none"
          style={{ fontSize: 108, fontWeight: 500 }}
        >
          Sold
        </motion.div>
        <div className="my-7 w-px self-stretch bg-[rgba(212,175,55,0.42)]" />
        <motion.div {...after(impact + 0.15)} className="min-w-0 flex-1 px-8">
          <div className="g-sc text-[13px] g-gold">{lot !== null ? `Lot ${lot}` : "The lot"}</div>
          <div className="g-serif truncate leading-tight" style={{ fontSize: 42 * nameScale(m.player.name), fontWeight: 500 }}>
            {m.player.name}
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-2.5 text-[23px]">
            <span className="g-gara italic g-mute">to</span>
            <Paddle no={no} colour={colour} size={40} />
            <span className="g-sc g-gold text-[13px]">Paddle {no ?? ""}</span>
            <span className="g-faint">—</span>
            <span className="g-serif truncate">{m.team?.name ?? "the room"}</span>
          </div>
        </motion.div>
        <motion.div {...after(impact + 0.3)} className="flex shrink-0 items-baseline gap-3 pr-12">
          <span className="g-serif g-num g-price text-[80px] leading-none" style={{ fontWeight: 500 }}>
            {helpers.formatPts(m.amount)}
          </span>
          <span className="g-sc text-[17px] g-mute">Pts</span>
        </motion.div>
      </div>
    </motion.div>
  );
};

const StreamBetween = ({ ctx }: { ctx: Ctx }) => (
  <motion.div {...cardIn(ctx.settings.motionOn)} className="g-card relative flex h-[84px] items-center gap-6 px-10" style={{ width: 980 }}>
    <Hairframe motionOn={ctx.settings.motionOn} gap={4} corners={false} />
    <Ornament width={70} />
    <span className="g-serif whitespace-nowrap text-[30px]" style={{ fontWeight: 500 }}>
      The sale resumes shortly
    </span>
    <span className="g-gara min-w-0 truncate text-[22px] italic g-mute">{ctx.model.notice ?? "The next lot is being prepared"}</span>
  </motion.div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const ctx: Ctx = { model, helpers, settings };
  const canvasRef = useGoldLeaf(ctx, 480, { x: 0.22, y: 0.82 });
  const lot = lotOf(model);
  const m = model.moment;
  const p = model.player;
  return (
    <div className={`th-gala fixed inset-0 overflow-hidden ${settings.motionOn ? "" : "g-still"}`}>
      <Stage1080>
        {/* Corner bug */}
        <div className="absolute" style={{ left: 64, top: 52 }}>
          <div className="g-card relative flex items-center gap-4 px-6 py-3">
            <Hairframe motionOn={settings.motionOn} gap={4} corners={false} />
            <Crest size={36} />
            <div>
              <div className="g-sc max-w-[460px] truncate text-[13px] g-gold">{model.tournamentName}</div>
              <div className="g-gara text-[19px] italic text-[rgba(243,234,216,0.85)]">
                The Evening Sale
                {p && lot !== null ? ` · Lot ${lot}` : ""}
                {model.viewerCount !== null ? <span className="g-mute"> · {model.viewerCount} watching</span> : null}
              </div>
            </div>
          </div>
        </div>

        {model.countdown && p && (
          <div className="absolute" style={{ right: 64, top: 52 }}>
            <div className="g-card relative px-6 py-4">
              <Hairframe motionOn={settings.motionOn} gap={4} corners={false} />
              <Countdown ctx={ctx} />
            </div>
          </div>
        )}

        {/* Lower third */}
        <div className="absolute" style={{ left: 96, bottom: 64 }}>
          <AnimatePresence mode="wait">
            {m ? (
              <StreamResult key={`m${m.key}`} ctx={ctx} />
            ) : p ? (
              <StreamLot key={model.playerKey ?? "lot"} ctx={ctx} />
            ) : (
              <StreamBetween key="between" ctx={ctx} />
            )}
          </AnimatePresence>
        </div>
      </Stage1080>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[62] h-full w-full" />
    </div>
  );
};

export default { Room, Fullscreen, Stream } satisfies ThemeModule;
