import { useEffect, useRef, useState } from "react";
import {
  AlarmClock, AtSign, Clapperboard, Clock3, Frame, GalleryHorizontal, Image as ImageIcon, Megaphone, PanelTop,
  RectangleHorizontal, ScrollText, Square, Trophy, Type,
} from "lucide-react";
import { ALIGN_OPTIONS, Placeholder, STYLE_FIELDS, skinField, useTick } from "./common";
import { FONT_OPTIONS, bool, numv, safeUrl, str, youTubeId } from "../lib";
import type { RenderProps, WidgetDef } from "../types";

export interface MediaItem { url: string; name?: string }
const items = (v: unknown): MediaItem[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && safeUrl((x as MediaItem).url)).map((x) => x as MediaItem) : [];
const lines = (v: unknown) => str(v).split("\n").map((s) => s.trim()).filter(Boolean);

/* ── Text ──────────────────────────────────────────────────────────────── */

const Text = ({ p }: RenderProps) => {
  const size = numv(p.size, 0);
  return (
    <div
      className={`ow ow-text ow-skin-${str(p.skin) || "none"} ${bool(p.shadow, true) ? "ow-shadow" : ""}`}
      style={{
        justifyContent: { left: "flex-start", center: "center", right: "flex-end" }[str(p.align) || "left"],
        textAlign: (str(p.align) || "left") as "left",
        fontWeight: Number(p.weight) || 800,
        textTransform: bool(p.uppercase, false) ? "uppercase" : "none",
        fontStyle: bool(p.italic, false) ? "italic" : "normal",
        letterSpacing: `${numv(p.tracking, 0) / 100}em`,
        ...(size ? { fontSize: size } : {}),
      }}
    >
      <span className={bool(p.gradient, false) ? "ow-gradient-text" : ""}>{str(p.text) || "Your text"}</span>
    </div>
  );
};

/* ── Image ─────────────────────────────────────────────────────────────── */

const Img = ({ p, editing }: RenderProps) => {
  const src = safeUrl(p.src);
  if (!src) return editing ? <div className="ow ow-skin-outline"><Placeholder>Upload an image or paste a link</Placeholder></div> : null;
  return (
    <div className={`ow ow-img ${bool(p.float, false) ? "ow-float" : ""}`} style={{ borderRadius: numv(p.radius, 0), borderWidth: numv(p.border, 0) }}>
      <img src={src} alt={str(p.alt)} draggable={false} style={{ objectFit: (str(p.fit) || "contain") as "contain" }} />
    </div>
  );
};

/* ── Sponsors ──────────────────────────────────────────────────────────── */

const Carousel = ({ p, editing }: RenderProps) => {
  const list = items(p.items);
  const every = Math.max(2, numv(p.seconds, 5)) * 1000;
  const now = useTick(500);
  const [start] = useState(() => Date.now());
  if (!list.length) return editing ? <div className="ow ow-skin-glass"><Placeholder>Add sponsor logos in the panel →</Placeholder></div> : null;
  const i = Math.floor((now - start) / every) % list.length;
  const cur = list[i];
  const transition = str(p.transition) || "fade";
  return (
    <div className={`ow ow-sponsor ow-skin-${str(p.skin) || "glass"}`}>
      {str(p.title) ? <div className="ow-sponsor-title">{str(p.title)}</div> : null}
      <div className="ow-sponsor-stage">
        <img key={`${i}-${cur.url}`} className={`ow-tr-${transition}`} src={safeUrl(cur.url)!} alt={cur.name || ""} draggable={false} />
      </div>
      {bool(p.showName, false) && cur.name ? <div className="ow-sponsor-name">{cur.name}</div> : null}
      {bool(p.showDots, true) && list.length > 1 ? <div className="ow-dots">{list.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div> : null}
    </div>
  );
};

const Strip = ({ p, editing }: RenderProps) => {
  const list = items(p.items);
  if (!list.length) return editing ? <div className="ow ow-skin-solid"><Placeholder>Add sponsor logos in the panel →</Placeholder></div> : null;
  const scroll = bool(p.scroll, false);
  const logos = (k: string) => list.map((s, i) => <img key={k + i} src={safeUrl(s.url)!} alt={s.name || ""} draggable={false} />);
  return (
    <div className={`ow ow-strip ow-skin-${str(p.skin) || "solid"}`}>
      {str(p.title) ? <span className="ow-ticker-label">{str(p.title)}</span> : null}
      <div className="ow-strip-track">
        {scroll
          ? <div className="ow-ticker-move" style={{ animationDuration: `${Math.max(10, list.length * (110 - numv(p.speed, 40)) / 6)}s` }}>{logos("a")}{logos("b")}</div>
          : <div className="ow-strip-row">{logos("a")}</div>}
      </div>
    </div>
  );
};

/* ── Video ─────────────────────────────────────────────────────────────── */

const Video = ({ p, editing }: RenderProps) => {
  const yt = youTubeId(p.src);
  const src = safeUrl(p.src);
  const ref = useRef<HTMLVideoElement>(null);
  const muted = bool(p.muted, true);
  useEffect(() => { if (ref.current) ref.current.muted = muted; }, [muted]);
  if (!src) return editing ? <div className="ow ow-skin-outline"><Placeholder>Upload a video or paste an MP4 / YouTube link</Placeholder></div> : null;
  const style = { borderRadius: numv(p.radius, 0) };
  if (yt) {
    const q = new URLSearchParams({ autoplay: "1", mute: muted ? "1" : "0", controls: "0", loop: bool(p.loop, true) ? "1" : "0", playlist: yt, modestbranding: "1", rel: "0", playsinline: "1" });
    return (
      <div className="ow ow-video" style={style}>
        <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?${q}`} title="Video" allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" style={{ pointerEvents: "none" }} />
      </div>
    );
  }
  return (
    <div className="ow ow-video" style={style}>
      <video ref={ref} src={src} autoPlay loop={bool(p.loop, true)} muted={muted} playsInline style={{ objectFit: (str(p.fit) || "cover") as "cover" }} />
    </div>
  );
};

/* ── Tournament title ──────────────────────────────────────────────────── */

const Title = ({ p, data }: RenderProps) => {
  const logo = safeUrl(p.logo);
  return (
    <div className={`ow ow-ttitle ow-skin-${str(p.skin) || "none"}`} style={{ textAlign: (str(p.align) || "left") as "left", justifyContent: { left: "flex-start", center: "center", right: "flex-end" }[str(p.align) || "left"] }}>
      {logo ? <img src={logo} alt="" draggable={false} /> : null}
      <div>
        <div className="ow-ttitle-name">{str(p.text) || data.tournament?.name || "Tournament"}</div>
        {str(p.subtitle) ? <div className="ow-ttitle-sub">{str(p.subtitle)}</div> : null}
      </div>
    </div>
  );
};

/* ── Text ticker ───────────────────────────────────────────────────────── */

const Ticker = ({ p }: RenderProps) => {
  const msgs = lines(p.messages);
  const text = msgs.length ? msgs : ["Add your messages in the panel"];
  const speed = numv(p.speed, 40);
  return (
    <div className={`ow ow-ticker ow-skin-${str(p.skin) || "solid"}`}>
      {str(p.label) ? <span className="ow-ticker-label">{str(p.label)}</span> : null}
      <div className="ow-ticker-track">
        <div className="ow-ticker-move" style={{ animationDuration: `${Math.max(8, (text.join("").length * 18) / speed)}s` }}>
          {[...text, ...text].map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
    </div>
  );
};

/* ── Name strap (generic lower third) ──────────────────────────────────── */

const Strap = ({ p }: RenderProps) => (
  <div className={`ow ow-strap ow-skin-${str(p.skin) || "slab"} ow-enter-up`}>
    <div className="ow-strap-name">{str(p.title) || "Name Surname"}</div>
    <div className="ow-strap-sub">{str(p.subtitle) || "Auctioneer"}</div>
  </div>
);

/* ── Social handles ────────────────────────────────────────────────────── */

const Social = ({ p }: RenderProps) => {
  const rows = lines(p.handles).map((l) => {
    const [a, b] = l.split("|").map((s) => s.trim());
    return b ? { tag: a, handle: b } : { tag: "", handle: a };
  });
  const rotate = bool(p.rotate, true);
  const now = useTick(1000);
  const [start] = useState(() => Date.now());
  const list = rows.length ? rows : [{ tag: "YouTube", handle: "@yourchannel" }];
  const shown = rotate ? [list[Math.floor((now - start) / (numv(p.seconds, 4) * 1000)) % list.length]] : list;
  return (
    <div className={`ow ow-social ow-skin-${str(p.skin) || "glass"}`}>
      {shown.map((r, i) => (
        <span key={r.handle + i} className="ow-social-item ow-enter">
          {r.tag ? <em>{r.tag}</em> : null}<b>{r.handle}</b>
        </span>
      ))}
    </div>
  );
};

/* ── Clock and countdown ───────────────────────────────────────────────── */

const Clock = ({ p }: RenderProps) => {
  const now = useTick(1000);
  const d = new Date(now);
  const s = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: bool(p.seconds, false) ? "2-digit" : undefined, hour12: !bool(p.h24, false) });
  return (
    <div className={`ow ow-clock ow-skin-${str(p.skin) || "glass"}`}>
      {str(p.label) ? <div className="ow-label">{str(p.label)}</div> : null}
      <div className="ow-clock-time">{s}</div>
    </div>
  );
};

const pad = (n: number) => String(Math.max(0, n)).padStart(2, "0");
const Countdown = ({ p }: RenderProps) => {
  const now = useTick(250);
  const target = Date.parse(str(p.target));
  const left = Number.isFinite(target) ? Math.max(0, target - now) : 0;
  const done = !Number.isFinite(target) || left === 0;
  const hh = Math.floor(left / 3600000), mm = Math.floor((left % 3600000) / 60000), ss = Math.floor((left % 60000) / 1000);
  return (
    <div className={`ow ow-countdown ow-skin-${str(p.skin) || "glass"}`}>
      <div className="ow-label">{str(p.label) || "Auction starts in"}</div>
      <div className="ow-countdown-time">
        {done ? <span className="ow-countdown-done">{str(p.doneText) || "Starting now"}</span> : (
          <>{hh > 0 ? <><b>{pad(hh)}</b><i>:</i></> : null}<b>{pad(mm)}</b><i>:</i><b key={ss} className="ow-tickpop">{pad(ss)}</b></>
        )}
      </div>
    </div>
  );
};

/* ── Panel / shape ─────────────────────────────────────────────────────── */

const Box = ({ p }: RenderProps) => {
  const c1 = str(p.fill) || "rgba(10,12,28,0.8)";
  const c2 = str(p.fill2);
  return (
    <div
      className={`ow ow-box ${bool(p.shimmer, false) ? "ow-shimmer" : ""}`}
      style={{
        background: c2 ? `linear-gradient(${numv(p.angle, 135)}deg, ${c1}, ${c2})` : c1,
        borderRadius: str(p.shape) === "pill" ? 9999 : numv(p.radius, 16),
        border: numv(p.border, 0) ? `${numv(p.border, 0)}px solid ${str(p.borderColor) || "rgba(255,255,255,0.3)"}` : undefined,
        backdropFilter: numv(p.blur, 0) ? `blur(${numv(p.blur, 0)}px)` : undefined,
        boxShadow: bool(p.shadow, false) ? "0 24px 60px rgba(0,0,0,0.45)" : undefined,
        clipPath: str(p.shape) === "slant" ? "polygon(4% 0, 100% 0, 96% 100%, 0 100%)" : undefined,
      }}
    />
  );
};

/* ── Camera frame ──────────────────────────────────────────────────────── */

const CameraFrame = ({ p }: RenderProps) => (
  <div className={`ow ow-cam ow-cam-${str(p.style) || "brackets"}`} style={{ ["--bw" as string]: `${numv(p.border, 4)}px` }}>
    {str(p.style) === "brackets" || !str(p.style) ? <><i className="tl" /><i className="tr" /><i className="bl" /><i className="br" /></> : null}
    {str(p.label) ? <span className="ow-cam-label">{bool(p.liveDot, true) ? <em /> : null}{str(p.label)}</span> : null}
  </div>
);

const imageField = (key: string, label: string) => ({ key, label, kind: "image" as const });

export const MEDIA_WIDGETS: WidgetDef[] = [
  {
    type: "text", label: "Text", category: "Text", icon: Type,
    blurb: "Any words, in any font and colour.",
    size: { w: 640, h: 120 },
    props: { text: "Your text here", align: "left", weight: "800", shadow: true, skin: "none" },
    fields: [
      { key: "text", label: "Text", kind: "textarea" },
      { key: "font", label: "Font", kind: "select", options: FONT_OPTIONS },
      { key: "size", label: "Size (0 = fit the box)", kind: "range", min: 0, max: 240 },
      { key: "weight", label: "Weight", kind: "select", options: [{ value: "400", label: "Regular" }, { value: "600", label: "Semibold" }, { value: "800", label: "Bold" }, { value: "900", label: "Black" }] },
      { key: "align", label: "Align", kind: "select", options: ALIGN_OPTIONS },
      { key: "tracking", label: "Letter spacing", kind: "range", min: -10, max: 40 },
      { key: "uppercase", label: "Capitals", kind: "toggle" },
      { key: "italic", label: "Italic", kind: "toggle" },
      { key: "gradient", label: "Gradient fill", kind: "toggle" },
      { key: "shadow", label: "Shadow", kind: "toggle" },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Text,
  },
  {
    type: "tournament-title", label: "Tournament title", category: "Text", icon: Trophy,
    blurb: "Your tournament's name and logo, with a subtitle.",
    size: { w: 900, h: 150 }, props: { subtitle: "Player Auction", align: "left", skin: "none" },
    fields: [
      { key: "text", label: "Title", kind: "text", placeholder: "Defaults to the tournament name" },
      { key: "subtitle", label: "Subtitle", kind: "text" },
      imageField("logo", "Logo"),
      { key: "align", label: "Align", kind: "select", options: ALIGN_OPTIONS },
      { key: "font", label: "Font", kind: "select", options: FONT_OPTIONS },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Title,
  },
  {
    type: "name-strap", label: "Name strap", category: "Text", icon: PanelTop,
    blurb: "A lower-third name and role, for the host or a guest.",
    size: { w: 760, h: 140 }, props: { title: "Name Surname", subtitle: "Auctioneer", skin: "slab" },
    fields: [{ key: "title", label: "Name", kind: "text" }, { key: "subtitle", label: "Role", kind: "text" }, skinField, ...STYLE_FIELDS],
    Render: Strap,
  },
  {
    type: "ticker", label: "Scrolling ticker", category: "Text", icon: ScrollText,
    blurb: "A news-style crawl of your own messages.",
    size: { w: 1920, h: 60 }, props: { label: "LIVE", messages: "Welcome to the player auction\nFollow us for match updates", speed: 40, skin: "solid" },
    fields: [
      { key: "label", label: "Badge", kind: "text" },
      { key: "messages", label: "Messages (one per line)", kind: "textarea" },
      { key: "speed", label: "Speed", kind: "range", min: 10, max: 100 },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Ticker,
  },
  {
    type: "social", label: "Social handles", category: "Text", icon: AtSign,
    blurb: "Your channels, shown together or one at a time.",
    size: { w: 560, h: 80 }, props: { handles: "YouTube | @yourchannel\nInstagram | @yourpage", rotate: true, seconds: 4, skin: "glass" },
    fields: [
      { key: "handles", label: "Handles (Platform | @handle, one per line)", kind: "textarea" },
      { key: "rotate", label: "One at a time", kind: "toggle" },
      { key: "seconds", label: "Seconds each", kind: "range", min: 2, max: 15, when: (p) => p.rotate !== false },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Social,
  },
  {
    type: "image", label: "Image", category: "Branding & media", icon: ImageIcon,
    blurb: "A logo, poster or any picture.",
    size: { w: 400, h: 300 }, props: { fit: "contain", radius: 0, border: 0 },
    fields: [
      imageField("src", "Image"),
      { key: "fit", label: "Fit", kind: "select", options: [{ value: "contain", label: "Fit inside" }, { value: "cover", label: "Fill and crop" }, { value: "fill", label: "Stretch" }] },
      { key: "radius", label: "Corner radius", kind: "range", min: 0, max: 200 },
      { key: "border", label: "Border", kind: "range", min: 0, max: 20 },
      { key: "float", label: "Gentle float", kind: "toggle" },
      { key: "accent", label: "Border colour", kind: "color" },
    ],
    Render: Img,
  },
  {
    type: "sponsor-carousel", label: "Sponsor carousel", category: "Branding & media", icon: Megaphone,
    blurb: "Sponsor logos that rotate, one at a time.",
    size: { w: 420, h: 240 }, props: { title: "Powered by", items: [], seconds: 5, transition: "fade", showDots: true, showName: false, skin: "glass" },
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "items", label: "Sponsors", kind: "images" },
      { key: "seconds", label: "Seconds each", kind: "range", min: 2, max: 30 },
      { key: "transition", label: "Transition", kind: "select", options: [{ value: "fade", label: "Fade" }, { value: "slide", label: "Slide" }, { value: "flip", label: "Flip" }, { value: "zoom", label: "Zoom" }] },
      { key: "showName", label: "Show sponsor name", kind: "toggle" },
      { key: "showDots", label: "Show dots", kind: "toggle" },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Carousel,
  },
  {
    type: "sponsor-strip", label: "Sponsor strip", category: "Branding & media", icon: GalleryHorizontal,
    blurb: "All sponsor logos in a row, still or scrolling.",
    size: { w: 1920, h: 110 }, props: { title: "SPONSORS", items: [], scroll: false, speed: 40, skin: "solid" },
    fields: [
      { key: "title", label: "Badge", kind: "text" },
      { key: "items", label: "Sponsors", kind: "images" },
      { key: "scroll", label: "Scroll", kind: "toggle" },
      { key: "speed", label: "Speed", kind: "range", min: 10, max: 100, when: (p) => !!p.scroll },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Strip,
  },
  {
    type: "video", label: "Video", category: "Branding & media", icon: Clapperboard,
    blurb: "A looping clip or sponsor ad: upload an MP4 or paste a YouTube link.",
    size: { w: 640, h: 360 }, props: { loop: true, muted: true, fit: "cover", radius: 0 },
    fields: [
      { key: "src", label: "Video", kind: "video" },
      { key: "loop", label: "Loop", kind: "toggle" },
      { key: "muted", label: "Muted", kind: "toggle", help: "OBS plays sound from a browser source only if 'Control audio via OBS' allows it." },
      { key: "fit", label: "Fit", kind: "select", options: [{ value: "cover", label: "Fill and crop" }, { value: "contain", label: "Fit inside" }] },
      { key: "radius", label: "Corner radius", kind: "range", min: 0, max: 200 },
    ],
    Render: Video,
  },
  {
    type: "camera-frame", label: "Camera frame", category: "Branding & media", icon: Frame,
    blurb: "A see-through frame to sit around your camera, with a label.",
    size: { w: 640, h: 360 }, props: { style: "brackets", label: "AUCTIONEER", liveDot: true, border: 4 },
    fields: [
      { key: "style", label: "Style", kind: "select", options: [{ value: "brackets", label: "Corner brackets" }, { value: "solid", label: "Solid border" }, { value: "glow", label: "Glowing border" }] },
      { key: "label", label: "Label", kind: "text" },
      { key: "liveDot", label: "Red live dot", kind: "toggle" },
      { key: "border", label: "Thickness", kind: "range", min: 1, max: 16 },
      ...STYLE_FIELDS,
    ],
    Render: CameraFrame,
  },
  {
    type: "box", label: "Panel / shape", category: "Utility", icon: Square,
    blurb: "A coloured or gradient panel to build backgrounds and bars.",
    size: { w: 600, h: 200 }, props: { fill: "rgba(10,12,28,0.8)", radius: 16, angle: 135, shape: "rect" },
    fields: [
      { key: "fill", label: "Colour", kind: "color" },
      { key: "fill2", label: "Gradient to", kind: "color" },
      { key: "angle", label: "Gradient angle", kind: "range", min: 0, max: 360, when: (p) => !!p.fill2 },
      { key: "shape", label: "Shape", kind: "select", options: [{ value: "rect", label: "Rectangle" }, { value: "pill", label: "Pill" }, { value: "slant", label: "Slanted" }] },
      { key: "radius", label: "Corner radius", kind: "range", min: 0, max: 200, when: (p) => p.shape !== "pill" },
      { key: "border", label: "Border", kind: "range", min: 0, max: 20 },
      { key: "borderColor", label: "Border colour", kind: "color", when: (p) => numv(p.border, 0) > 0 },
      { key: "blur", label: "Background blur", kind: "range", min: 0, max: 40 },
      { key: "shadow", label: "Shadow", kind: "toggle" },
      { key: "shimmer", label: "Shimmer", kind: "toggle" },
    ],
    Render: Box,
  },
  {
    type: "clock", label: "Clock", category: "Utility", icon: Clock3,
    blurb: "The current time.",
    size: { w: 280, h: 110 }, props: { label: "", seconds: false, h24: false, skin: "glass" },
    fields: [{ key: "label", label: "Label", kind: "text" }, { key: "seconds", label: "Show seconds", kind: "toggle" }, { key: "h24", label: "24-hour", kind: "toggle" }, skinField, ...STYLE_FIELDS],
    Render: Clock,
  },
  {
    type: "countdown", label: "Countdown", category: "Utility", icon: AlarmClock,
    blurb: "Counts down to the auction start (or any time).",
    size: { w: 560, h: 190 }, props: { label: "Auction starts in", doneText: "Starting now", target: "", skin: "glass" },
    fields: [
      { key: "target", label: "Count down to", kind: "datetime" },
      { key: "label", label: "Label", kind: "text" },
      { key: "doneText", label: "When it reaches zero", kind: "text" },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Countdown,
  },
  {
    type: "divider", label: "Accent bar", category: "Utility", icon: RectangleHorizontal,
    blurb: "A thin animated line in your accent colours.",
    size: { w: 800, h: 10 }, props: { animate: true },
    fields: [{ key: "animate", label: "Animate", kind: "toggle" }, ...STYLE_FIELDS],
    Render: ({ p }: RenderProps) => <div className={`ow ow-divider ${bool(p.animate, true) ? "is-moving" : ""}`} />,
  },
];
