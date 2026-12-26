import { Activity, CircleDot, Crown, Eye, Gavel, Hash, Image as ImageIcon, PanelBottom, Sparkles, Swords, TrendingUp, Type, UserSquare2 } from "lucide-react";
import { FONT_OPTIONS, bool, money, numv, str } from "../lib";
import type { RenderProps, WidgetDef } from "../types";
import { ALIGN_OPTIONS, Num, Photo, Placeholder, STYLE_FIELDS, TeamLogo, leadingTeam, skinField, useMoment, usePulse } from "./common";

const waiting = (p: Record<string, unknown>) => str(p.emptyText) || "Waiting for the next player";

/* ── Player card ───────────────────────────────────────────────────────── */

const PlayerCard = ({ p, data, editing }: RenderProps) => {
  const pl = data.live.player;
  if (!pl) return editing || bool(p.showWhenEmpty, false) ? <div className={`ow ow-skin-${str(p.skin) || "glass"}`}><Placeholder>{waiting(p)}</Placeholder></div> : null;
  const layout = str(p.layout) || "portrait";
  return (
    <div key={pl.id} className={`ow ow-pcard ow-pcard-${layout} ow-skin-${str(p.skin) || "glass"} ow-enter`}>
      <div className="ow-pcard-photo"><Photo player={pl} data={data} /></div>
      <div className="ow-pcard-body">
        {bool(p.showSerial, true) && pl.serial ? <span className="ow-chip">#{pl.serial}</span> : null}
        <div className="ow-pcard-name">{pl.name}</div>
        <div className="ow-pcard-meta">
          {bool(p.showSkill, true) && pl.skill ? <span>{pl.skill}</span> : null}
          {bool(p.showCategory, true) && pl.playerCategory ? <span className="ow-chip ow-chip-accent">{pl.playerCategory}</span> : null}
        </div>
        {bool(p.showBase, true) ? <div className="ow-pcard-base"><small>Base price</small><b>{money(pl.basePrice || 0)}</b></div> : null}
      </div>
    </div>
  );
};

/* ── Player photo ──────────────────────────────────────────────────────── */

const PlayerPhotoW = ({ p, data, editing }: RenderProps) => {
  const pl = data.live.player;
  if (!pl) return editing ? <div className="ow ow-skin-outline"><Placeholder>Player photo</Placeholder></div> : null;
  return (
    <div key={pl.id} className={`ow ow-photo ow-photo-${str(p.shape) || "rounded"} ${bool(p.glow, true) ? "ow-glow" : ""} ow-enter`}
      style={{ borderWidth: numv(p.border, 4) }}>
      <Photo player={pl} data={data} />
    </div>
  );
};

/* ── Player name ───────────────────────────────────────────────────────── */

const PlayerName = ({ p, data, editing }: RenderProps) => {
  const pl = data.live.player;
  if (!pl) return editing ? <div className="ow"><Placeholder>Player name</Placeholder></div> : null;
  return (
    <div key={pl.id} className={`ow ow-pname ow-skin-${str(p.skin) || "none"} ow-enter`} style={{ textAlign: (str(p.align) || "left") as "left" }}>
      <div className="ow-pname-main" style={{ textTransform: bool(p.uppercase, true) ? "uppercase" : "none" }}>{pl.name}</div>
      {bool(p.showSkill, true) ? <div className="ow-pname-sub">{[pl.skill, pl.playerCategory && `Category ${pl.playerCategory}`].filter(Boolean).join(" · ")}</div> : null}
    </div>
  );
};

/* ── Current bid ───────────────────────────────────────────────────────── */

const CurrentBid = ({ p, data, editing }: RenderProps) => {
  const { player, bid, lastBidAt } = data.live;
  const pulse = usePulse(lastBidAt);
  const team = leadingTeam(data);
  if (!player && !editing) return null;
  const hasBid = bid > 0;
  return (
    <div className={`ow ow-bid ow-skin-${str(p.skin) || "glass"}`} style={team && hasBid ? { ["--team" as string]: team.color } : undefined}>
      <div className="ow-label">{hasBid ? str(p.label) || "Current bid" : "Base price"}</div>
      <div key={pulse} className="ow-bid-amount ow-bump">
        <Num value={hasBid ? bid : player?.basePrice || 0} />
        <small>{str(p.suffix) || "Pts"}</small>
      </div>
      {bool(p.showTeam, true) ? (
        <div className="ow-bid-team">
          {team && hasBid ? <><TeamLogo team={team} /><span>{team.name}</span></> : <span className="ow-muted">{str(p.noBidText) || "No bids yet"}</span>}
        </div>
      ) : null}
    </div>
  );
};

/* ── Leading team ──────────────────────────────────────────────────────── */

const LeadingTeam = ({ p, data, editing }: RenderProps) => {
  const team = leadingTeam(data);
  if (!team || !data.live.bid) return editing ? <div className={`ow ow-skin-${str(p.skin) || "slab"}`}><Placeholder>Leading team</Placeholder></div> : null;
  return (
    <div key={team.id} className={`ow ow-lead ow-skin-${str(p.skin) || "slab"} ow-enter`} style={{ ["--team" as string]: team.color }}>
      <TeamLogo team={team} />
      <div>
        <div className="ow-label">{str(p.label) || "Leading"}</div>
        <div className="ow-lead-name">{team.name}</div>
      </div>
    </div>
  );
};

/* ── Bid race ──────────────────────────────────────────────────────────── */

const BidRace = ({ p, data, editing }: RenderProps) => {
  const entries = Object.entries(data.live.teamBids)
    .map(([id, amt]) => ({ team: data.teams.find((t) => t.id === id), amt }))
    .filter((e) => e.team)
    .sort((a, b) => b.amt - a.amt)
    .slice(0, numv(p.maxTeams, 5));
  if (!entries.length) return editing ? <div className={`ow ow-skin-${str(p.skin) || "glass"}`}><Placeholder>Bid race — teams appear as they bid</Placeholder></div> : null;
  const top = entries[0].amt || 1;
  return (
    <div className={`ow ow-race ow-skin-${str(p.skin) || "glass"}`}>
      {str(p.title) ? <div className="ow-title">{str(p.title)}</div> : null}
      <div className="ow-race-rows">
        {entries.map(({ team, amt }, i) => (
          <div key={team!.id} className={`ow-race-row ${i === 0 ? "is-top" : ""}`} style={{ ["--team" as string]: team!.color }}>
            <TeamLogo team={team} />
            <div className="ow-race-bar"><i style={{ width: `${Math.max(8, (amt / top) * 100)}%` }} /><span>{team!.name}</span></div>
            <b>{money(amt, "")}</b>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Next bid ──────────────────────────────────────────────────────────── */

const NextBid = ({ p, data, editing }: RenderProps) => {
  const { player, bid, nextIncrement } = data.live;
  if (!player && !editing) return null;
  const next = bid ? bid + (nextIncrement || 0) : player?.basePrice || 0;
  return (
    <div className={`ow ow-stat ow-skin-${str(p.skin) || "glass"}`}>
      <div className="ow-label">{str(p.label) || "Next bid"}</div>
      <div className="ow-stat-value"><Num value={next} /></div>
      {bool(p.showIncrement, true) && nextIncrement ? <div className="ow-muted ow-small">+{money(nextIncrement, "")} increment</div> : null}
    </div>
  );
};

/* ── Sold / unsold moment ──────────────────────────────────────────────── */

const SoldBanner = ({ p, data, editing }: RenderProps) => {
  const seconds = numv(p.seconds, 6);
  const on = useMoment(data.event, seconds);
  let ev = on ? data.event : null;
  if (!ev && editing && bool(p.previewInEditor, true)) {
    const team = data.teams[1] || data.teams[0];
    ev = data.live.player ? { kind: "sold", player: data.live.player, team, amount: data.live.bid || 1400, at: 0 } : null;
  }
  if (!ev) return editing ? <div className="ow ow-skin-outline"><Placeholder>Sold / unsold banner — appears on each result</Placeholder></div> : null;
  if (ev.kind === "unsold" && !bool(p.showUnsold, true)) return null;
  const style = str(p.style) || "banner";
  const color = ev.kind === "sold" ? ev.team?.color || "var(--accent)" : "#6b7280";
  return (
    <div key={ev.at} className={`ow ow-sold ow-sold-${style} ow-sold-${ev.kind} ${ev.record ? "is-record" : ""}`} style={{ ["--team" as string]: color }}>
      <div className="ow-sold-flash" />
      {bool(p.showPhoto, true) ? <div className="ow-sold-photo"><Photo player={ev.player} data={data} /></div> : null}
      <div className="ow-sold-body">
        <div className="ow-sold-word">{ev.kind === "sold" ? (ev.record ? str(p.recordText) || "RECORD BUY" : str(p.soldText) || "SOLD") : str(p.unsoldText) || "UNSOLD"}</div>
        <div className="ow-sold-name">{ev.player.name}</div>
        {ev.kind === "sold" ? (
          <div className="ow-sold-to">
            {ev.team ? <><TeamLogo team={ev.team} /><span>{ev.team.name}</span></> : null}
            <b>{money(ev.amount || 0)}</b>
          </div>
        ) : <div className="ow-sold-to ow-muted">{str(p.unsoldSub) || "Back to the pool"}</div>}
      </div>
    </div>
  );
};

/* ── Lower third: the whole lot in one strip ───────────────────────────── */

const LowerThird = ({ p, data, editing }: RenderProps) => {
  const { player, bid, lastBidAt } = data.live;
  const pulse = usePulse(lastBidAt);
  const team = leadingTeam(data);
  if (!player) return editing || bool(p.showWhenEmpty, false) ? <div className={`ow ow-skin-${str(p.skin) || "slab"}`}><Placeholder>{waiting(p)}</Placeholder></div> : null;
  return (
    <div key={player.id} className={`ow ow-l3 ow-skin-${str(p.skin) || "slab"} ow-enter-up`} style={team && bid ? { ["--team" as string]: team.color } : undefined}>
      <div className="ow-l3-photo"><Photo player={player} data={data} /></div>
      <div className="ow-l3-who">
        <div className="ow-l3-tags">
          {player.serial ? <span className="ow-chip">#{player.serial}</span> : null}
          {player.playerCategory ? <span className="ow-chip ow-chip-accent">{player.playerCategory}</span> : null}
          {player.skill ? <span className="ow-muted">{player.skill}</span> : null}
        </div>
        <div className="ow-l3-name">{player.name}</div>
      </div>
      <div className="ow-l3-bid">
        <div className="ow-label">{bid ? "Current bid" : "Base price"}</div>
        <div key={pulse} className="ow-l3-amount ow-bump"><Num value={bid || player.basePrice || 0} /></div>
      </div>
      <div className="ow-l3-team">
        {team && bid ? <><TeamLogo team={team} /><span>{team.name}</span></> : <span className="ow-muted">Awaiting first bid</span>}
      </div>
    </div>
  );
};

/* ── Status, viewers, counter ──────────────────────────────────────────── */

const Status = ({ p, data }: RenderProps) => {
  const live = data.live.isActive;
  return (
    <div className={`ow ow-status ${live ? "is-live" : ""} ow-skin-${str(p.skin) || "solid"}`}>
      <i />
      <span>{live ? str(p.liveText) || "LIVE AUCTION" : str(p.idleText) || "STARTING SOON"}</span>
      {bool(p.showViewers, false) && data.live.viewers ? <small><Eye size="1em" /> {data.live.viewers.toLocaleString("en-IN")}</small> : null}
    </div>
  );
};

const Viewers = ({ p, data }: RenderProps) => (
  <div className={`ow ow-pill ow-skin-${str(p.skin) || "glass"}`}>
    <Eye size="1.1em" />
    <b><Num value={data.live.viewers} /></b>
    <span>{str(p.label) || "watching"}</span>
  </div>
);

const PlayerCounter = ({ p, data, editing }: RenderProps) => {
  const n = data.live.player?.serial || data.live.playerNumber;
  if (!n && !editing) return null;
  return (
    <div className={`ow ow-stat ow-skin-${str(p.skin) || "glass"}`}>
      <div className="ow-label">{str(p.label) || "Player"}</div>
      <div className="ow-stat-value">#{n || "—"}</div>
    </div>
  );
};


export const AUCTION_WIDGETS: WidgetDef[] = [
  {
    type: "lower-third", label: "Auction lower third", category: "Auction", icon: PanelBottom,
    blurb: "Photo, name, current bid and leading team in one broadcast strip.",
    size: { w: 1560, h: 180 }, props: { skin: "slab" },
    fields: [skinField, { key: "showWhenEmpty", label: "Show between players", kind: "toggle" }, { key: "emptyText", label: "Text between players", kind: "text", when: (p) => !!p.showWhenEmpty }, ...STYLE_FIELDS],
    Render: LowerThird,
  },
  {
    type: "player-card", label: "Player card", category: "Auction", icon: UserSquare2,
    blurb: "The player under the hammer: photo, name, role, category, base price.",
    size: { w: 420, h: 600 }, props: { layout: "portrait", skin: "glass", showSkill: true, showCategory: true, showBase: true, showSerial: true },
    fields: [
      { key: "layout", label: "Layout", kind: "select", options: [{ value: "portrait", label: "Portrait (photo on top)" }, { value: "landscape", label: "Landscape (photo left)" }] },
      skinField,
      { key: "showSkill", label: "Show role", kind: "toggle" },
      { key: "showCategory", label: "Show category", kind: "toggle" },
      { key: "showBase", label: "Show base price", kind: "toggle" },
      { key: "showSerial", label: "Show serial number", kind: "toggle" },
      { key: "showWhenEmpty", label: "Show between players", kind: "toggle" },
      { key: "emptyText", label: "Text between players", kind: "text", when: (p) => !!p.showWhenEmpty },
      ...STYLE_FIELDS,
    ],
    Render: PlayerCard,
  },
  {
    type: "player-photo", label: "Player photo", category: "Auction", icon: ImageIcon,
    blurb: "Just the photo, as a circle, rounded square or hexagon.",
    size: { w: 320, h: 380 }, props: { shape: "rounded", glow: true, border: 4 },
    fields: [
      { key: "shape", label: "Shape", kind: "select", options: [{ value: "rounded", label: "Rounded" }, { value: "circle", label: "Circle" }, { value: "square", label: "Square" }, { value: "hex", label: "Hexagon" }, { value: "shield", label: "Shield" }] },
      { key: "border", label: "Border width", kind: "range", min: 0, max: 16 },
      { key: "glow", label: "Glow", kind: "toggle" },
      { key: "accent", label: "Border colour", kind: "color" },
    ],
    Render: PlayerPhotoW,
  },
  {
    type: "player-name", label: "Player name", category: "Auction", icon: Type,
    blurb: "The player's name in big type, with role and category under it.",
    size: { w: 760, h: 150 }, props: { align: "left", uppercase: true, showSkill: true, skin: "none" },
    fields: [
      { key: "align", label: "Align", kind: "select", options: ALIGN_OPTIONS },
      { key: "uppercase", label: "Capitals", kind: "toggle" },
      { key: "showSkill", label: "Show role and category", kind: "toggle" },
      skinField,
      { key: "font", label: "Font", kind: "select", options: FONT_OPTIONS },
      ...STYLE_FIELDS,
    ],
    Render: PlayerName,
  },
  {
    type: "current-bid", label: "Current bid", category: "Auction", icon: Gavel,
    blurb: "The bid, rolling up as it rises, with the leading team.",
    size: { w: 520, h: 230 }, props: { label: "Current bid", suffix: "Pts", showTeam: true, skin: "glass" },
    fields: [
      { key: "label", label: "Label", kind: "text" },
      { key: "suffix", label: "Currency label", kind: "text", placeholder: "Pts" },
      { key: "showTeam", label: "Show leading team", kind: "toggle" },
      { key: "noBidText", label: "Before the first bid", kind: "text", placeholder: "No bids yet" },
      skinField,
      ...STYLE_FIELDS,
    ],
    Render: CurrentBid,
  },
  {
    type: "leading-team", label: "Leading team", category: "Auction", icon: Crown,
    blurb: "Who holds the bid right now, in their colour.",
    size: { w: 520, h: 130 }, props: { label: "Leading", skin: "slab" },
    fields: [{ key: "label", label: "Label", kind: "text" }, skinField, ...STYLE_FIELDS],
    Render: LeadingTeam,
  },
  {
    type: "bid-race", label: "Bid race", category: "Auction", icon: Swords,
    blurb: "Every team's highest bid on this player, as racing bars.",
    size: { w: 560, h: 340 }, props: { maxTeams: 5, title: "Bid race", skin: "glass" },
    fields: [{ key: "title", label: "Title", kind: "text" }, { key: "maxTeams", label: "Teams shown", kind: "range", min: 2, max: 10 }, skinField, ...STYLE_FIELDS],
    Render: BidRace,
  },
  {
    type: "next-bid", label: "Next bid", category: "Auction", icon: TrendingUp,
    blurb: "What the next raise will be, and the increment.",
    size: { w: 320, h: 160 }, props: { label: "Next bid", showIncrement: true, skin: "glass" },
    fields: [{ key: "label", label: "Label", kind: "text" }, { key: "showIncrement", label: "Show increment", kind: "toggle" }, skinField, ...STYLE_FIELDS],
    Render: NextBid,
  },
  {
    type: "sold-banner", label: "Sold / unsold banner", category: "Auction", icon: Sparkles,
    blurb: "Bursts on screen for a few seconds on every result, in the buyer's colour.",
    size: { w: 1000, h: 260 },
    props: { style: "banner", seconds: 6, showPhoto: true, showUnsold: true, previewInEditor: true, soldText: "SOLD", recordText: "RECORD BUY", unsoldText: "UNSOLD" },
    fields: [
      { key: "style", label: "Style", kind: "select", options: [{ value: "banner", label: "Banner" }, { value: "stamp", label: "Stamp" }, { value: "takeover", label: "Full takeover" }] },
      { key: "seconds", label: "Seconds on screen", kind: "range", min: 2, max: 20 },
      { key: "showPhoto", label: "Show photo", kind: "toggle" },
      { key: "showUnsold", label: "Show unsold too", kind: "toggle" },
      { key: "soldText", label: "Sold word", kind: "text" },
      { key: "recordText", label: "Record sale word", kind: "text" },
      { key: "unsoldText", label: "Unsold word", kind: "text" },
      { key: "previewInEditor", label: "Always show in the builder", kind: "toggle" },
      ...STYLE_FIELDS,
    ],
    Render: SoldBanner,
  },
  {
    type: "auction-status", label: "Live status", category: "Auction", icon: CircleDot,
    blurb: "A pulsing LIVE pill, or 'Starting soon' before the auction.",
    size: { w: 320, h: 70 }, props: { liveText: "LIVE AUCTION", idleText: "STARTING SOON", showViewers: false, skin: "solid" },
    fields: [{ key: "liveText", label: "Live text", kind: "text" }, { key: "idleText", label: "Before it starts", kind: "text" }, { key: "showViewers", label: "Show viewers", kind: "toggle" }, skinField, ...STYLE_FIELDS],
    Render: Status,
  },
  {
    type: "viewer-count", label: "Viewer count", category: "Auction", icon: Activity,
    blurb: "How many people are watching the auction room.",
    size: { w: 280, h: 70 }, props: { label: "watching", skin: "glass" },
    fields: [{ key: "label", label: "Label", kind: "text" }, skinField, ...STYLE_FIELDS],
    Render: Viewers,
  },
  {
    type: "player-counter", label: "Player number", category: "Auction", icon: Hash,
    blurb: "The serial number of the player being auctioned.",
    size: { w: 220, h: 140 }, props: { label: "Player", skin: "glass" },
    fields: [{ key: "label", label: "Label", kind: "text" }, skinField, ...STYLE_FIELDS],
    Render: PlayerCounter,
  },
];
