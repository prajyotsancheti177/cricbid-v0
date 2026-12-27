import { useMemo, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, BookOpen, Frame, GalleryHorizontalEnd, History, Layers, MessageSquareText, Package, PanelBottom, RectangleHorizontal, Shield, Sparkles, Wallet, Zap } from "lucide-react";
import { useGoogleFonts } from "../../../auction-themes/kit";
import type { Moment, StageHelpers, StageModel } from "../../../auction-themes/contract";
import { bool, numv, str } from "../../lib";
import type { Field, OPlayer, OTeam, OverlayData, RenderProps, WidgetDef } from "../../types";
import { leadingTeam, Placeholder } from "../common";
import { EDITION_FIELD_OPTIONS, editionFor, type Edition } from "./editions";
import { cardSettings, toPlayer, toTeam, useCardHelpers, useCardModel } from "./stage";
import "./cards.css";

/*
 * Card theme widgets: the real Card Pack / Foil Rush pieces (cards, packs, the
 * stream lower third, purse strip, corner bug, foil frame, shockwave), driven
 * by overlay data through the stage adapter. Each piece is laid out at its own
 * design size and scaled to the widget box, so it looks exactly like the theme
 * at any size the host drags it to.
 */

const editionField: Field = { key: "edition", label: "Card edition", kind: "select", options: EDITION_FIELD_OPTIONS };
const holdField: Field = { key: "hold", label: "Result shows for", kind: "range", min: 3, max: 15, help: "Seconds a SOLD / UNSOLD result stays up." };
const teamField: Field = { key: "team", label: "Team", kind: "team", help: "Leading team follows whoever holds the bid." };

const fmt = (n: number) => Math.round(n || 0).toLocaleString("en-IN");

const pickTeam = (data: OverlayData, which: unknown): OTeam | null => {
  const id = str(which);
  if (!id || id === "__leading") return leadingTeam(data) || data.teams[0] || null;
  return data.teams.find((t) => t.id === id) || (data.demo ? data.teams[0] || null : null);
};

/* ── Host: an edition's root, the piece drawn at design size and scaled in ── */

const Host = ({
  ed,
  w,
  h,
  dw,
  dh,
  ax = 0.5,
  ay = 0.5,
  className,
  children,
}: {
  ed: Edition;
  w: number;
  h: number;
  /** Design size of the piece; it is scaled uniformly to fit the box. */
  dw: number;
  dh: number;
  /** Where the scaled piece sits in the box (0 = left/top, 1 = right/bottom), and inside its design area. */
  ax?: number;
  ay?: number;
  className?: string;
  children: ReactNode;
}) => {
  useGoogleFonts(ed.shared.FONTS);
  const s = Math.max(0.02, Math.min(w / dw, h / dh));
  const flex = (a: number) => (a <= 0.01 ? "flex-start" : a >= 0.99 ? "flex-end" : "center");
  return (
    <div className={`${ed.root} ob-cp${className ? ` ${className}` : ""}`}>
      <div
        className="ob-cp-fit"
        style={{ left: (w - dw * s) * ax, top: (h - dh * s) * ay, width: dw, height: dh, transform: `scale(${s})`, justifyContent: flex(ax), alignItems: flex(ay) }}
      >
        {children}
      </div>
    </div>
  );
};

/** Shared plumbing for the stream pieces. */
const useStage = (p: Record<string, unknown>, data: OverlayData) => {
  const helpers = useCardHelpers(data);
  const model = useCardModel(data, numv(p.hold, 6));
  const shake = bool(p.shake, true);
  const feed = bool(p.feed, true);
  const settings = useMemo(() => cardSettings({ shake, feed }), [shake, feed]);
  return { helpers, model, settings };
};

/** The card for a player in the card components' own shape. */
const cardOf = (ed: Edition, player: OPlayer, tournament: string, legendary = false) =>
  ed.Card.buildCard(toPlayer(player), {
    serial: player.serial ?? null,
    lot: 0,
    cricHeroes: null,
    tournament,
    fmt,
    tier: legendary ? ed.Card.TIERS.legendary : undefined,
  });

const Stamp = ({ word, colour, delay = 0.28 }: { word: string; colour: string; delay?: number }) => (
  <div className="ob-cp-stamp-pos">
    <motion.div
      className="ob-cp-stamp"
      style={{ "--stamp": colour } as CSSProperties}
      initial={{ scale: 2.4, opacity: 0, rotate: -24 }}
      animate={{ scale: 1, opacity: 1, rotate: -11 }}
      transition={{ delay, type: "spring", stiffness: 540, damping: 22 }}
    >
      {word}
    </motion.div>
  </div>
);

/** The sold card: face, stamp in the buyer's colour, rays behind (gold on a record). */
const SoldFace = ({ ed, m, model, helpers, rays }: { ed: Edition; m: Moment; model: StageModel; helpers: StageHelpers; rays: boolean }) => {
  const card = ed.shared.momentCard(m, model, helpers);
  const sold = m.kind === "sold";
  const colour = sold ? (m.record ? ed.shared.GOLD : helpers.teamColour(m.team)) : "#8b8b96";
  return (
    <motion.div
      key={`m${m.key}`}
      className={`${ed.px}-mcard-wrap ob-cp-cardslot`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={sold ? { opacity: 1, scale: [0.9, 1.08, 1], rotate: [0, 0, -2.5] } : { opacity: 1, scale: 1, y: [0, 0, 12], rotate: [0, 0, 2] }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.25 } }}
      transition={sold ? { duration: 0.55, times: [0, 0.4, 1] } : { duration: 1.4, times: [0, 0.4, 1] }}
    >
      {sold && rays && (
        <motion.div className={`${ed.px}-rays ${ed.px}-rays-reveal${m.record ? ` ${ed.px}-rays-record` : ""}`} style={{ "--cp-ray": hexRgb(colour) } as CSSProperties} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.25, duration: 0.6 }}>
          <div className={`${ed.px}-rays-spin`} />
          {m.record && <div className={`${ed.px}-rays-counter`} />}
        </motion.div>
      )}
      <ed.Card.CardFace card={card} photo={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} grey={!sold} />
      <Stamp word={sold ? "Sold" : "Unsold"} colour={colour} />
    </motion.div>
  );
};

const hexRgb = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  return Number.isFinite(n) ? `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}` : "245, 196, 81";
};

/* ── Stream pieces ───────────────────────────────────────────────────────── */

const LowerThird = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { helpers, model, settings } = useStage(p, data);
  const S = ed.stream;
  const side = str(p.side) === "right" ? "right" : "left";
  const m = model.moment;
  let key: string;
  let node: ReactNode;
  if (m) {
    key = `p:${m.player._id}`;
    node = <S.Unit mode={m.kind === "sold" ? { kind: "sold", moment: m } : { kind: "unsold", moment: m }} model={model} helpers={helpers} settings={settings} card={ed.shared.momentCard(m, model, helpers)} side={side} />;
  } else if (model.player) {
    const card = ed.shared.cardFor(model, helpers);
    if (!card) return null;
    key = `p:${model.playerKey}`;
    node = <S.Unit mode={{ kind: "lot" }} model={model} helpers={helpers} settings={settings} card={card} side={side} />;
  } else if (bool(p.between, true) || editing) {
    key = "between";
    node = <S.Between model={model} side={side} />;
  } else return null;
  return (
    <Host ed={ed} w={w} h={h} dw={900} dh={300} ax={side === "right" ? 1 : 0} ay={1}>
      <AnimatePresence mode="wait">
        <motion.div key={key} className={`${ed.px}-st-unitkey`}>
          {node}
        </motion.div>
      </AnimatePresence>
    </Host>
  );
};

const Bug = ({ p, data, theme, w, h }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { model } = useStage(p, data);
  const align = str(p.align) || "right";
  return (
    <Host ed={ed} w={w} h={h} dw={(70 * w) / Math.max(1, h)} dh={70} ax={align === "left" ? 0 : align === "center" ? 0.5 : 1} ay={0.5}>
      <ed.stream.Bug model={{ ...model, viewerCount: bool(p.viewers, true) ? model.viewerCount : null, lot: bool(p.lot, true) ? model.lot : 0 }} />
    </Host>
  );
};

const sortTeams = (teams: OTeam[], sort: string) =>
  [...teams].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "spent" ? b.totalSpent - a.totalSpent : sort === "none" ? 0 : b.remainingBudget - a.remainingBudget));

const PurseStrip = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { helpers, model, settings } = useStage(p, data);
  const teams = useMemo(() => sortTeams(data.teams, str(p.sort) || "purse").map(toTeam), [data.teams, p.sort]);
  if (!teams.length) return editing ? <div className="ow ow-skin-outline"><Placeholder>Team purses appear here</Placeholder></div> : null;
  return (
    <Host ed={ed} w={w} h={h} dw={(84 * w) / Math.max(1, h)} dh={84} ax={0} ay={0.5} className="ob-cp-stretch">
      <ed.stream.TeamStrip model={{ ...model, teams }} helpers={helpers} settings={settings} perPage={Math.max(1, Math.min(8, numv(p.perPage, 3)))} />
    </Host>
  );
};

const TeamSleeve = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { helpers, model, settings } = useStage(p, data);
  const t = pickTeam(data, p.team);
  if (!t) return editing ? <div className="ow ow-skin-outline"><Placeholder>A team's purse appears here</Placeholder></div> : null;
  return (
    <Host ed={ed} w={w} h={h} dw={(84 * w) / Math.max(1, h)} dh={84} ax={0} ay={0.5} className="ob-cp-stretch">
      <ed.stream.TeamStrip key={t.id} model={{ ...model, teams: [toTeam(t)] }} helpers={helpers} settings={settings} perPage={1} />
    </Host>
  );
};

const BidChips = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { helpers, model } = useStage(p, data);
  if (!model.feed.length && !editing) return null;
  const preview = model.feed.length ? model : { ...model, feed: [{ key: 1, teamId: data.teams[0]?.id || "", teamName: data.teams[0]?.name || "Team", amount: 500 }] };
  return (
    <Host ed={ed} w={w} h={h} dw={(44 * w) / Math.max(1, h)} dh={44} ax={str(p.align) === "right" ? 1 : 0} ay={0.5}>
      <motion.div className={`${ed.px}-st-side-${str(p.align) === "right" ? "right" : "left"}`} initial="hidden" animate="show">
        <ed.stream.Feed model={preview} helpers={helpers} />
      </motion.div>
    </Host>
  );
};

/* ── Cards ───────────────────────────────────────────────────────────────── */

/** The player on the block as a full card: pack-rip reveal, tilt toward the bidder, stamp on the result. */
const PlayerCard = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { helpers, model, settings } = useStage(p, data);
  const m = model.moment;
  const card = ed.shared.cardFor(model, helpers);
  const rays = (str(p.rays) || "persist") as "persist" | "burst" | "none";
  const heat = model.currentBid > 0 && model.openingBid > 0 ? Math.max(0, Math.min(1, (model.currentBid / model.openingBid - 1) / 3)) : 0;
  let body: ReactNode = null;
  if (m && bool(p.result, true)) body = <SoldFace key={`m${m.key}`} ed={ed} m={m} model={model} helpers={helpers} rays={rays !== "none"} />;
  else if (model.player && card)
    body = (
      <ed.Card.FlipCard
        key={model.playerKey ?? "p"}
        card={card}
        photo={helpers.photoUrl(model.player)}
        masked={helpers.masked(model.player)}
        motionOn={settings.motionOn}
        side={model.leadingTeam ? numv(p.lean, 0.5) : null}
        pulse={model.pulse}
        rays={rays}
        leadColour={model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null}
        heat={heat}
      />
    );
  else if (bool(p.pack, true) || editing) body = <motion.div key="pack" className="ob-cp-cardslot" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><ed.Card.SealedPack tournament={model.tournamentName} /></motion.div>;
  return (
    <Host ed={ed} w={w} h={h} dw={380} dh={520}>
      <div className={`${ed.px}-card-slot ob-cp-slot`}>
        <AnimatePresence mode="wait">{body}</AnimatePresence>
      </div>
    </Host>
  );
};

/** The sold moment as its own graphic: legendary title, the stamped card, who bought it and for how much. */
const SoldReveal = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { helpers, model, settings } = useStage(p, data);
  let m = model.moment;
  // In the builder with nothing happening, preview it with the latest sale.
  if (!m && editing) {
    const last = data.recentSales[0];
    const team = data.teams.find((t) => t.id === last?.teamId) || null;
    if (last) m = { key: 0, kind: "sold", player: toPlayer(last), team: team ? toTeam(team) : null, amount: last.amtSold || 0, record: false };
  }
  if (!m || (m.kind === "unsold" && !bool(p.unsold, true))) return editing ? <div className="ow ow-skin-outline"><Placeholder>The SOLD card appears here when a player is sold</Placeholder></div> : null;
  const sold = m.kind === "sold" ? m : null;
  const colour = sold ? (sold.record ? ed.shared.GOLD : helpers.teamColour(sold.team)) : "#8b8b96";
  return (
    <Host ed={ed} w={w} h={h} dw={460} dh={720}>
      <AnimatePresence mode="wait">
        <motion.div key={`r${m.key}`} className="ob-cp-reveal" style={{ "--rv": colour, "--rv-rgb": hexRgb(colour) } as CSSProperties} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
          <div className="ob-cp-reveal-top">
            {sold?.record ? (
              <div className={`${ed.px}-legend ob-cp-legend`}>
                <ed.shared.LegendWord motionOn={settings.motionOn} />
              </div>
            ) : (
              <motion.div className="ob-cp-reveal-kicker" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
                {sold ? "Pulled" : "Back in the deck"}
              </motion.div>
            )}
          </div>
          <div className={`${ed.px}-card-slot ob-cp-slot`}>
            <SoldFace ed={ed} m={m} model={model} helpers={helpers} rays={bool(p.rays, true)} />
          </div>
          <motion.div className="ob-cp-plate" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 22 }}>
            {sold?.team ? <img src={helpers.teamLogo(sold.team)} alt="" /> : null}
            <div className="ob-cp-plate-txt">
              <span>{sold ? (sold.team ? `Signed to ${sold.team.name}` : "Sold") : "Unsold"}</span>
              <b>
                {fmt(sold ? sold.amount : m.player.basePrice || 0)}
                <em>Pts</em>
              </b>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </Host>
  );
};

const Pack = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const between = !data.live.player && !data.event;
  if (str(p.when) === "between" && !between && !editing) return null;
  const title = str(p.title) || data.tournament?.name || "";
  return (
    <Host ed={ed} w={w} h={h} dw={340} dh={480}>
      <div className="ob-cp-packslot" style={{ ...(ed.Card.tierVars(ed.Card.TIERS.epic) as CSSProperties) }}>
        <ed.Card.SealedPack tournament={title} />
      </div>
    </Host>
  );
};

/** A static card face for any player (binders, pulls), with a price plate under it. */
const MiniCard = ({ ed, player, helpers, tournament, plate, style, rank }: { ed: Edition; player: OPlayer; helpers: StageHelpers; tournament: string; plate?: ReactNode; style?: CSSProperties; rank?: number }) => {
  const card = cardOf(ed, player, tournament);
  const pl = toPlayer(player);
  return (
    <div className="ob-cp-mini" style={style}>
      <div className="ob-cp-mini-card">
        <ed.Card.CardFace card={card} photo={helpers.photoUrl(pl)} masked={helpers.masked(pl)} compact />
        {rank ? <div className="ob-cp-rank">#{rank}</div> : null}
      </div>
      {plate}
    </div>
  );
};

const Plate = ({ top, price, colour }: { top: string; price: number; colour: string }) => (
  <div className="ob-cp-miniplate" style={{ "--rv": colour } as CSSProperties}>
    <span>{top}</span>
    <b>
      {fmt(price)}
      <em>Pts</em>
    </b>
  </div>
);

/** Fit n cards of 20 × 31.5 em (card + plate) into a box, in `cols` columns. */
const gridFont = (w: number, h: number, n: number, cols: number, head: number) => {
  const c = Math.max(1, Math.min(cols, n || 1));
  const rows = Math.max(1, Math.ceil((n || 1) / c));
  const gap = 0.06;
  const fw = w / (c * 20 + (c - 1) * 20 * gap);
  const fh = (h - head) / (rows * 31.5 + (rows - 1) * 31.5 * gap);
  return { f: Math.max(2, Math.min(fw, fh)), c };
};

const Binder = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  useGoogleFonts(ed.shared.FONTS);
  const helpers = useCardHelpers(data);
  const t = pickTeam(data, p.team);
  if (!t) return editing ? <div className="ow ow-skin-outline"><Placeholder>A team's binder of cards appears here</Placeholder></div> : null;
  const squad = [...t.squad].sort((a, b) => (b.amtSold || 0) - (a.amtSold || 0)).slice(0, Math.max(1, numv(p.max, 8)));
  const head = bool(p.header, true) ? Math.min(90, h * 0.16) : 0;
  const { f, c } = gridFont(w, h, squad.length, numv(p.columns, 4), head);
  const colour = helpers.teamColour(toTeam(t));
  return (
    <div className={`${ed.root} ob-cp ob-cp-flow`} style={{ "--rv": colour, "--rv-rgb": hexRgb(colour) } as CSSProperties}>
      {head ? (
        <div className="ob-cp-binderhead" style={{ height: head, fontSize: head * 0.42 }}>
          <img src={helpers.teamLogo(toTeam(t))} alt="" />
          <b>{t.name}</b>
          <span>
            {t.playersCount} cards · {fmt(t.remainingBudget)} Pts left
          </span>
        </div>
      ) : null}
      {squad.length ? (
        <div className="ob-cp-grid" style={{ fontSize: f, gridTemplateColumns: `repeat(${c}, 20em)` }}>
          {squad.map((pl) => (
            <MiniCard key={pl.id} ed={ed} player={pl} helpers={helpers} tournament={data.tournament?.name || ""} plate={<Plate top={pl.skill || "Player"} price={pl.amtSold || 0} colour={colour} />} />
          ))}
        </div>
      ) : (
        <div className="ob-cp-empty">No cards in this binder yet</div>
      )}
    </div>
  );
};

const Pulls = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  useGoogleFonts(ed.shared.FONTS);
  const helpers = useCardHelpers(data);
  const recent = str(p.source) === "recent";
  const list = (recent ? data.recentSales : data.topBuys).slice(0, Math.max(1, numv(p.max, 5)));
  if (!list.length) return editing ? <div className="ow ow-skin-outline"><Placeholder>{recent ? "Latest sales appear here as cards" : "The top buys appear here as cards"}</Placeholder></div> : null;
  const head = str(p.title) ? Math.min(80, h * 0.14) : 0;
  const colourOf = (pl: OPlayer) => helpers.teamColour({ _id: pl.teamId || undefined, name: pl.teamName || undefined });
  const plate = (pl: OPlayer) => <Plate top={pl.teamName || "Sold"} price={pl.amtSold || 0} colour={colourOf(pl)} />;
  const fan = str(p.layout) === "fan";
  const title = head ? (
    <div className="ob-cp-binderhead ob-cp-pullhead" style={{ height: head, fontSize: head * 0.46 }}>
      <i className={`${ed.px}-st-gem ob-cp-gem`} />
      <b>{str(p.title)}</b>
    </div>
  ) : null;
  if (fan) {
    const n = list.length;
    const step = 0.56;
    const f = Math.max(2, Math.min(w / (20 + (n - 1) * 20 * step), ((h - head) * 0.86) / 31.5));
    const total = (20 + (n - 1) * 20 * step) * f;
    const mid = (n - 1) / 2;
    return (
      <div className={`${ed.root} ob-cp ob-cp-flow`}>
        {title}
        <div className="ob-cp-fan" style={{ fontSize: f, width: total, height: 31.5 * f }}>
          {list.map((pl, i) => (
            <MiniCard
              key={pl.id + i}
              ed={ed}
              player={pl}
              helpers={helpers}
              tournament={data.tournament?.name || ""}
              rank={recent ? undefined : i + 1}
              plate={plate(pl)}
              style={{ position: "absolute", left: `${i * 20 * step}em`, top: 0, zIndex: recent ? n - i : n - Math.abs(Math.round(i - mid)), transform: `rotate(${(i - mid) * 5}deg) translateY(${Math.abs(i - mid) * 0.9}em)` }}
            />
          ))}
        </div>
      </div>
    );
  }
  const { f, c } = gridFont(w, h, list.length, numv(p.columns, list.length), head);
  return (
    <div className={`${ed.root} ob-cp ob-cp-flow`}>
      {title}
      <div className="ob-cp-grid" style={{ fontSize: f, gridTemplateColumns: `repeat(${c}, 20em)` }}>
        {list.map((pl, i) => (
          <MiniCard key={pl.id + i} ed={ed} player={pl} helpers={helpers} tournament={data.tournament?.name || ""} rank={recent ? undefined : i + 1} plate={plate(pl)} />
        ))}
      </div>
    </div>
  );
};

const Legendary = ({ p, data, theme, w, h, editing }: RenderProps) => {
  const ed = editionFor(p, theme);
  const { model, settings } = useStage(p, data);
  const m = model.moment;
  const on = m?.kind === "sold" && (m.record || str(p.when) === "every");
  if (!on && !editing) return null;
  return (
    <Host ed={ed} w={w} h={h} dw={(120 * w) / Math.max(1, h)} dh={120} ax={0.5} ay={0.5}>
      <AnimatePresence>
        <motion.div key={m?.key ?? "preview"} className={`${ed.px}-legend ob-cp-legend ob-cp-legend-big`} initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: on || editing ? 1 : 0, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
          <ed.shared.LegendWord motionOn={settings.motionOn} />
        </motion.div>
      </AnimatePresence>
    </Host>
  );
};

/* ── Foil Rush only ──────────────────────────────────────────────────────── */

const FoilBorder = ({ p, data, theme }: RenderProps) => {
  const ed = editionFor({ ...p, edition: "foilrush" }, theme);
  const { helpers, model } = useStage(p, data);
  const F = ed.FoilFrame;
  if (!F) return null;
  return (
    <div className={`${ed.root} ob-cp ob-cp-full`}>
      <F model={model} helpers={helpers} />
    </div>
  );
};

const Shock = ({ p, data, theme, editing }: RenderProps) => {
  const ed = editionFor({ ...p, edition: "foilrush" }, theme);
  const { helpers, model, settings } = useStage(p, data);
  const S = ed.Shockwave;
  const m = model.moment;
  if (!S) return null;
  if (!m || m.kind !== "sold" || !m.team) return editing ? <div className="ow ow-skin-outline"><Placeholder>A SOLD shockwave fills this area when a player is sold</Placeholder></div> : null;
  return (
    <div className={`${ed.root} ob-cp ob-cp-full ob-cp-clip`}>
      {settings.motionOn && <S key={`k${m.key}`} moment={m} helpers={helpers} portrait={false} />}
    </div>
  );
};

/* ── Definitions ─────────────────────────────────────────────────────────── */

const C = "Card theme" as const;

export const CARD_WIDGETS: WidgetDef[] = [
  {
    type: "card-lower-third", label: "Card lower third", category: C, icon: PanelBottom,
    blurb: "The Card theme's stream lower third: the player's card, name, leading team and price; it stamps SOLD and flies the card off.",
    size: { w: 900, h: 300 }, props: { edition: "auto", side: "left", feed: true, shake: true, between: true, hold: 6 },
    fields: [
      editionField,
      { key: "side", label: "Card on the", kind: "select", options: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }] },
      { key: "feed", label: "Show recent bids", kind: "toggle" },
      { key: "shake", label: "Jolt on SOLD", kind: "toggle" },
      { key: "between", label: "Show the sealed pack between players", kind: "toggle" },
      holdField,
    ],
    Render: LowerThird,
  },
  {
    type: "card-player", label: "Player card", category: C, icon: RectangleHorizontal,
    blurb: "The full trading card. A new player is a pack pull: it shakes, rips and flips; bids punch it toward the bidder.",
    size: { w: 380, h: 520 }, props: { edition: "auto", rays: "persist", lean: 0.5, result: true, pack: true, hold: 6 },
    fields: [
      editionField,
      { key: "rays", label: "Light rays", kind: "select", options: [{ value: "persist", label: "Always" }, { value: "burst", label: "Burst on reveal" }, { value: "none", label: "None" }] },
      { key: "lean", label: "Lean toward the bidder", kind: "range", min: 0, max: 1, step: 0.1 },
      { key: "result", label: "Stamp SOLD / UNSOLD on the card", kind: "toggle" },
      { key: "pack", label: "Sealed pack between players", kind: "toggle" },
      holdField,
    ],
    Render: PlayerCard,
  },
  {
    type: "card-sold-reveal", label: "Sold card reveal", category: C, icon: Sparkles,
    blurb: "On a sale: the stamped card, who bought it and the price. A record sale becomes a Legendary pull.",
    size: { w: 460, h: 720 }, props: { edition: "auto", rays: true, unsold: true, hold: 7 },
    fields: [editionField, { key: "rays", label: "Light rays", kind: "toggle" }, { key: "unsold", label: "Also show unsold cards", kind: "toggle" }, holdField],
    Render: SoldReveal,
  },
  {
    type: "card-bug", label: "Card corner bug", category: C, icon: Award,
    blurb: "Tournament name, pack number and viewers in the theme's corner badge.",
    size: { w: 640, h: 70 }, props: { edition: "auto", align: "right", lot: true, viewers: true },
    fields: [
      editionField,
      { key: "align", label: "Align", kind: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Centre" }, { value: "right", label: "Right" }] },
      { key: "lot", label: "Show pack number", kind: "toggle" },
      { key: "viewers", label: "Show viewers", kind: "toggle" },
    ],
    Render: Bug,
  },
  {
    type: "card-purse-strip", label: "Card purse strip", category: C, icon: Wallet,
    blurb: "Teams' purses in the theme's strip; pages through every team and jumps to the buyer on a sale.",
    size: { w: 820, h: 84 }, props: { edition: "auto", perPage: 3, sort: "purse" },
    fields: [
      editionField,
      { key: "perPage", label: "Teams at a time", kind: "range", min: 1, max: 8 },
      { key: "sort", label: "Order", kind: "select", options: [{ value: "purse", label: "Purse left" }, { value: "spent", label: "Spent" }, { value: "name", label: "Name" }, { value: "none", label: "As registered" }] },
    ],
    Render: PurseStrip,
  },
  {
    type: "card-team-sleeve", label: "Team sleeve", category: C, icon: Shield,
    blurb: "One team's purse and open slots in the theme's sleeve.",
    size: { w: 360, h: 84 }, props: { edition: "auto", team: "__leading" },
    fields: [editionField, teamField],
    Render: TeamSleeve,
  },
  {
    type: "card-binder", label: "Team binder", category: C, icon: BookOpen,
    blurb: "A team's squad as a binder of player cards, most expensive first.",
    size: { w: 900, h: 620 }, props: { edition: "auto", team: "__leading", columns: 4, max: 8, header: true },
    fields: [
      editionField,
      teamField,
      { key: "columns", label: "Cards per row", kind: "range", min: 1, max: 8 },
      { key: "max", label: "Cards shown", kind: "range", min: 1, max: 24 },
      { key: "header", label: "Team header", kind: "toggle" },
    ],
    Render: Binder,
  },
  {
    type: "card-top-pulls", label: "Top pulls", category: C, icon: GalleryHorizontalEnd,
    blurb: "The most expensive players so far as ranked cards, in a row or a fanned hand.",
    size: { w: 1000, h: 440 }, props: { edition: "auto", source: "top", layout: "fan", max: 5, title: "Top pulls" },
    fields: [
      editionField,
      { key: "layout", label: "Layout", kind: "select", options: [{ value: "fan", label: "Fanned hand" }, { value: "grid", label: "Row / grid" }] },
      { key: "columns", label: "Cards per row", kind: "range", min: 1, max: 10, when: (p) => str(p.layout) === "grid" },
      { key: "max", label: "Cards shown", kind: "range", min: 1, max: 10 },
      { key: "title", label: "Title", kind: "text" },
    ],
    Render: Pulls,
  },
  {
    type: "card-recent-pulls", label: "Latest pulls", category: C, icon: History,
    blurb: "The latest players sold as cards, newest first.",
    size: { w: 1000, h: 380 }, props: { edition: "auto", source: "recent", layout: "grid", columns: 5, max: 5, title: "Just pulled" },
    fields: [
      editionField,
      { key: "layout", label: "Layout", kind: "select", options: [{ value: "grid", label: "Row / grid" }, { value: "fan", label: "Fanned hand" }] },
      { key: "columns", label: "Cards per row", kind: "range", min: 1, max: 10, when: (p) => str(p.layout) !== "fan" },
      { key: "max", label: "Cards shown", kind: "range", min: 1, max: 10 },
      { key: "title", label: "Title", kind: "text" },
    ],
    Render: Pulls,
  },
  {
    type: "card-pack", label: "Sealed pack", category: C, icon: Package,
    blurb: "The floating sealed player pack. Good for starting soon and breaks.",
    size: { w: 340, h: 480 }, props: { edition: "auto", when: "always", title: "" },
    fields: [
      editionField,
      { key: "when", label: "Show", kind: "select", options: [{ value: "always", label: "Always" }, { value: "between", label: "Only between players" }] },
      { key: "title", label: "Name on the pack", kind: "text", placeholder: "Tournament name" },
    ],
    Render: Pack,
  },
  {
    type: "card-bid-chips", label: "Bid chips", category: C, icon: MessageSquareText,
    blurb: "The last three bids as team chips, newest last.",
    size: { w: 420, h: 44 }, props: { edition: "auto", align: "left" },
    fields: [editionField, { key: "align", label: "Align", kind: "select", options: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }] }],
    Render: BidChips,
  },
  {
    type: "card-legendary", label: "Legendary pull title", category: C, icon: Layers,
    blurb: "Gold foil “Legendary pull” with a glint, on a record sale (or every sale).",
    size: { w: 820, h: 120 }, props: { edition: "auto", when: "record", hold: 7 },
    fields: [editionField, { key: "when", label: "Show on", kind: "select", options: [{ value: "record", label: "Record sales" }, { value: "every", label: "Every sale" }] }, holdField],
    Render: Legendary,
  },
  {
    type: "card-foil-frame", label: "Foil frame", category: C, icon: Frame,
    blurb: "Foil Rush: a holographic border around the whole screen that pulses on bids and flares in the buyer's colour.",
    size: { w: 1920, h: 1080 }, props: { hold: 6 },
    fields: [holdField],
    Render: FoilBorder,
  },
  {
    type: "card-shockwave", label: "SOLD shockwave", category: C, icon: Zap,
    blurb: "Foil Rush: a full-width SOLD banner and shock rings in the buyer's colour.",
    size: { w: 1920, h: 1080 }, props: { hold: 6 },
    fields: [holdField],
    Render: Shock,
  },
];
