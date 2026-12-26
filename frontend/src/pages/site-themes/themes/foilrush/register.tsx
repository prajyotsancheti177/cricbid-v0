import { useRef, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import type { Player } from "@/types/auction";
import { rgb, useGoogleFonts } from "../../../auction-themes/kit";
import { Emblem, TIERS, posOf, tierOf, tierVars, type Tier } from "../../../auction-themes/themes/foilrush/Card";
import type { PageProps, RegController, RegField, RegForm, RegisterProps, RegSection, SiteTournament } from "../../contract";
import {
  joinParts,
  placeOf,
  regCheckProps,
  regDomId,
  regFileProps,
  regNoteId,
  regProgress,
  regSections,
  regSelectProps,
  regTextProps,
} from "../../kit";
import "./register.css";

/**
 * FOIL RUSH — player registration as "make your card".
 *
 * The form is the back office of a card set: each section is a binder page,
 * the photo goes into an empty card pocket, and on desktop a live trading
 * card beside the form fills in (name, role, rarity, photo) as the player
 * types. Registering seals the card: it flips in under the spotlight rays
 * with a REGISTERED stamp and the registration number as its serial.
 */

const FONTS = ["Teko:wght@400;500;600;700", "Barlow+Condensed:wght@500;600;700;800", "Barlow:wght@400;500;600;700"];
const EASE_OUT: [number, number, number, number] = [0.2, 0.8, 0.2, 1];
const EASE_FLIP: [number, number, number, number] = [0.3, 1.35, 0.45, 1];

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const catLabel = (c: string) => (c.length <= 2 ? `Cat ${c}` : c);
const nameSize = (name: string) => {
  const n = name.length;
  return n <= 12 ? "2.3em" : n <= 16 ? "1.95em" : n <= 20 ? "1.7em" : "1.55em";
};
const rayVars = (hex: string) => ({ "--frs-ray": rgb(hex) }) as CSSProperties;

const SECTION_NOTE: Record<RegSection, string> = {
  about: "The front of your card",
  cricket: "Role, rarity and photo",
  extra: "From the organiser",
  payment: "Pay, then upload proof",
};

/* ── Shell (same header as the other pages) ───────────────────────────── */

const NAV: ["tournaments" | "players" | "teams", string][] = [
  ["tournaments", "Tournaments"],
  ["players", "Players"],
  ["teams", "Teams"],
];

const RegShell = ({ props, children }: { props: PageProps; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn } = props;
  return (
    <div className={cx("ths-foilrush", "frs-reg", !motionOn && "frs-still")}>
      <div className="frs-bg" aria-hidden>
        <div className="frs-curtains" />
        <div className="frs-spot" />
        <div className="frs-vignette" />
        <div className="frsr-aurora" />
        <div className="frsr-grain" />
      </div>
      <header className="frs-head">
        <div className="frs-wrap frs-head-in">
          <button type="button" className="frs-brand" onClick={helpers.go.tournaments} aria-label="CricBid home: all tournaments">
            <span className="frs-brand-gem" aria-hidden />
            <span className="frs-brand-text">
              <span className="frs-brand-name">CricBid</span>
              <span className="frs-brand-sub">Card collection</span>
            </span>
          </button>
          <nav className="frs-nav" aria-label="Main">
            {NAV.map(([k, label]) => (
              <button key={k} type="button" className="frs-navbtn" onClick={() => helpers.go[k]()}>
                <i className="frs-navgem" aria-hidden />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="frs-wrap frs-main cpr-main">{children}</main>
    </div>
  );
};

/* ── The player's own card ────────────────────────────────────────────── */

interface Draft {
  name: string;
  skill: string;
  category: string;
  photo: string | null;
  serial: number | null;
}

const draftTier = (t: SiteTournament, cat: string): Tier =>
  cat ? tierOf({ playerCategory: cat, basePrice: t.categoryBasePrices[cat] ?? 0 } as unknown as Player) : TIERS.common;

const CardBackFace = ({ word = "CricBid" }: { word?: string }) => (
  <div className="frs-card frs-back">
    <div className="frs-card-in frs-back-in">
      <div className="frs-back-lattice" />
      <div className="frs-back-ring" />
      <Emblem className="frs-back-emblem" />
      <div className="frs-back-word">{word}</div>
      <div className="frs-gloss" />
    </div>
  </div>
);

const DraftCard = ({ d, t, sealed }: { d: Draft; t: SiteTournament; sealed?: boolean }) => {
  const tier = draftTier(t, d.category);
  const base = d.category ? t.categoryBasePrices[d.category] : undefined;
  const sub = joinParts([d.skill, d.category && catLabel(d.category)]);
  const name = d.name || "Your name";
  return (
    <div className={cx("frs-card", `frs-t-${tier.id}`, "cpr-card")} style={tierVars(tier)}>
      <div className="frs-card-in">
        <div className="frs-card-burst" />
        <div className="frs-card-pattern" />
        <div className={cx("frs-cphoto", !d.photo && "is-empty")}>
          {d.photo ? <img className="cpr-cimg" src={d.photo} alt="" /> : <Emblem className="frs-cphoto-mark" />}
        </div>
        <div className="frs-ratecol" aria-hidden>
          <b className="frs-rating">?</b>
          <span className="frs-pos">{d.skill ? posOf(d.skill) : "—"}</span>
          <i className="frs-raterule" />
          <i className="frs-gem" />
        </div>
        <span className="frs-serial">{d.serial != null ? `#${d.serial}` : "New"}</span>
        <div className="frs-namebar">
          <div className={cx("frs-cname", !d.name && "cpr-cname-ph")} style={{ fontSize: nameSize(name) }}>
            {name}
          </div>
          <i className="frs-namerule" aria-hidden />
          {(sub || !sealed) && <div className="frs-csub">{sub || "Role · Category"}</div>}
        </div>
        <div className="frs-band is-remaining">
          <span className="frs-band-k">{sealed ? "Registered" : "Draft card"}</span>
          <span className="frs-band-v">{base != null ? <>Base <b>{base.toLocaleString("en-IN")}</b> Pts</> : t.name}</span>
        </div>
        <div className="frs-foil">
          <div className="frs-foil-band" />
        </div>
        <div className="frs-gloss" />
      </div>
    </div>
  );
};

const draftOf = (reg: RegController, form: RegForm): Draft => {
  const photoField = form.fields.find((f) => f.type === "photo");
  return {
    name: String(reg.values.name ?? "").trim() || reg.registeredAs?.name || "",
    skill: String(reg.values.skill ?? ""),
    category: String(reg.values.playerCategory ?? ""),
    photo: photoField ? (reg.files[photoField.id]?.previewUrl ?? null) : null,
    serial: reg.registeredAs?.serial ?? null,
  };
};

/* ── Holo tilt: pointer drives CSS vars, no re-render ──────────────────── */

const HoloTilt = ({ on, children, className }: { on: boolean; children: ReactNode; className?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!on || !el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--frsr-rx", `${(0.5 - y) * 22}deg`);
    el.style.setProperty("--frsr-ry", `${(x - 0.5) * 26}deg`);
    el.style.setProperty("--frsr-mx", `${x * 100}%`);
    el.style.setProperty("--frsr-my", `${y * 100}%`);
    el.classList.add("is-tilting");
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--frsr-rx", "0deg");
    el.style.setProperty("--frsr-ry", "0deg");
    el.style.setProperty("--frsr-mx", "50%");
    el.style.setProperty("--frsr-my", "30%");
    el.classList.remove("is-tilting");
  };
  return (
    <div ref={ref} className={cx("frsr-tilt", className)} onPointerMove={move} onPointerLeave={leave}>
      <div className="frsr-tilt-in">
        {children}
        <div className="frsr-holo" aria-hidden />
        <div className="frsr-glare" aria-hidden />
      </div>
    </div>
  );
};

const SHARDS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2 + (i % 3) * 0.17;
  const dist = 180 + ((i * 47) % 160);
  return { x: Math.cos(a) * dist, y: Math.sin(a) * dist, r: (i * 73) % 360, c: ["#ff4fd8", "#3ef3ff", "#f5c451", "#ffffff"][i % 4], d: (i % 7) * 0.025 };
});

/* ── Icons ────────────────────────────────────────────────────────────── */

const Chevron = () => (
  <svg className="cpr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
const Tick = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
const DocIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const AlertIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3 2 20h20L12 3z" />
    <path d="M12 10v4M12 17.5v.01" />
  </svg>
);

/* ── Fields ───────────────────────────────────────────────────────────── */

const Req = ({ on }: { on: boolean }) =>
  on ? (
    <>
      <span className="cpr-req" aria-hidden>
        *
      </span>
      <span className="frs-sr"> (required)</span>
    </>
  ) : null;

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p id={regNoteId(field.id)} className={cx("cpr-note", err && "is-err")}>
      {err && <AlertIcon />}
      <span>{err || field.hint}</span>
    </p>
  );
};

const Label = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="cpr-label">
    {field.label}
    <Req on={field.required} />
  </label>
);

const Control = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id] ?? null;
  switch (field.type) {
    case "textarea":
      return <textarea className="cpr-input cpr-textarea" rows={3} {...regTextProps(field, reg)} />;
    case "select":
      return (
        <div className="cpr-selectwrap">
          <select className="cpr-input cpr-select" {...regSelectProps(field, reg)}>
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <Chevron />
        </div>
      );
    case "photo":
      return (
        <div className="cpr-photo">
          <input {...regFileProps(field, reg)} className="sr-only" />
          {picked ? (
            <div className="cpr-photo-picked">
              <div className="cpr-photo-frame">
                {picked.previewUrl ? <img src={picked.previewUrl} alt="Your chosen photo" /> : <Emblem />}
              </div>
              <div className="cpr-photo-side">
                <span className="cpr-filename">{picked.name}</span>
                <label htmlFor={regDomId(field.id)} className="frs-btn frs-btn-ghost cpr-filebtn">
                  Change photo
                </label>
              </div>
            </div>
          ) : (
            <label htmlFor={regDomId(field.id)} className="cpr-pocket">
              <span className="cpr-pocket-slot" aria-hidden>
                <Emblem />
                <span className="cpr-pocket-plus">
                  <PlusIcon />
                </span>
              </span>
              <span className="cpr-pocket-text">
                <b>Add photo</b>
                <span>Tap to choose one from your phone</span>
              </span>
            </label>
          )}
        </div>
      );
    case "file":
      return (
        <div className="cpr-file">
          <input {...regFileProps(field, reg)} className="sr-only" />
          {picked ? (
            <div className="cpr-file-picked">
              <span className="cpr-file-thumb">{picked.previewUrl ? <img src={picked.previewUrl} alt="" /> : <DocIcon />}</span>
              <span className="cpr-filename">{picked.name}</span>
              <label htmlFor={regDomId(field.id)} className="frs-btn frs-btn-ghost cpr-filebtn">
                Change
              </label>
            </div>
          ) : (
            <label htmlFor={regDomId(field.id)} className="cpr-filedrop">
              <DocIcon />
              <span>
                <b>Upload file</b>
                <small>Image or PDF</small>
              </span>
            </label>
          )}
        </div>
      );
    default:
      return <input className="cpr-input" {...regTextProps(field, reg)} />;
  }
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  if (field.type === "checkbox") {
    return (
      <div className={cx("cpr-field", "is-wide", err && "is-err")}>
        <label htmlFor={regDomId(field.id)} className="cpr-check">
          <input className="cpr-check-input" {...regCheckProps(field, reg)} />
          <span className="cpr-box" aria-hidden>
            <Tick />
          </span>
          <span className="cpr-check-text">
            {field.label}
            <Req on={field.required} />
          </span>
        </label>
        <Note field={field} reg={reg} />
      </div>
    );
  }
  return (
    <div className={cx("cpr-field", field.wide && "is-wide", err && "is-err")}>
      <Label field={field} />
      <Control field={field} reg={reg} />
      <Note field={field} reg={reg} />
    </div>
  );
};

const Fields = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="cpr-grid">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── Pieces of the form ───────────────────────────────────────────────── */

const SecHead = ({ n, title, note }: { n: number; title: string; note: string }) => (
  <div className="cpr-sechead">
    <span className="cpr-secno" aria-hidden>
      <b>{String(n).padStart(2, "0")}</b>
    </span>
    <div className="cpr-sechead-text">
      <h2 className="cpr-h2">{title}</h2>
      <span className="cpr-secnote">{note}</span>
    </div>
  </div>
);

const PaymentPanel = ({ form, reg }: { form: RegForm; reg: RegController }) => {
  const p = form.payment;
  if (!p) return null;
  return (
    <div className="cpr-pay">
      {p.qrImage && (
        <div className="cpr-qrcol">
          <div className="cpr-qr">
            <img src={p.qrImage} alt="UPI QR code for the registration fee" />
          </div>
          {p.qrDownloadHref && (
            <a className="frs-link cpr-qrdl" href={p.qrDownloadHref} download>
              Download QR <span aria-hidden>↓</span>
            </a>
          )}
        </div>
      )}
      <div className="cpr-paydetails">
        {p.fee && (
          <div className="cpr-fee">
            <span className="cpr-fee-k">Entry fee</span>
            <span className="cpr-fee-v">{p.fee}</span>
          </div>
        )}
        {p.upiId && (
          <div className="cpr-upi">
            <span className="cpr-fee-k">UPI ID</span>
            <div className="cpr-upi-row">
              <code className="cpr-upi-id">{p.upiId}</code>
              <button type="button" className={cx("cpr-copy", reg.copied && "is-done")} onClick={reg.copyUpi} aria-live="polite">
                {reg.copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {p.payHref && (
          <a className="frs-btn frs-btn-gold cpr-paybtn" href={p.payHref}>
            Pay with any UPI app <span aria-hidden>→</span>
          </a>
        )}
        {p.text && <p className="cpr-paytext">{p.text}</p>}
      </div>
    </div>
  );
};

const Progress = ({ form, reg }: { form: RegForm; reg: RegController }) => {
  const pr = regProgress(form, reg);
  if (!pr.total) return null;
  return (
    <div className="cpr-meter">
      <div className="cpr-meter-top">
        <span>Card complete</span>
        <span>
          <b>{pr.done}</b> / {pr.total} required
        </span>
      </div>
      <div className="cpr-meter-track" role="img" aria-label={`${pr.done} of ${pr.total} required fields filled`}>
        <i style={{ transform: `scaleX(${pr.share})` }} />
      </div>
    </div>
  );
};

/* ── States ───────────────────────────────────────────────────────────── */

const Closed = ({ t, props }: { t: SiteTournament; props: PageProps }) => (
  <motion.section
    className="cpr-closed"
    initial={props.motionOn ? { opacity: 0, y: 20 } : false}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: EASE_OUT }}
  >
    <div className="cpr-closed-card" aria-hidden>
      <div className="frs-cardbox">
        <CardBackFace word="Sealed" />
      </div>
      <span className="cpr-closed-band">Closed</span>
    </div>
    <div className="cpr-closed-info">
      <div className="frs-eyebrow">Player registration</div>
      <h1 className="cpr-closed-h">Registration for {t.name} is closed</h1>
      <p className="frs-sub">This set is sealed — the organiser isn't taking new players. You can still follow the tournament, its players and its teams.</p>
      <div className="frs-ctas">
        <button type="button" className="frs-btn frs-btn-gold" onClick={() => props.helpers.go.tournament()}>
          <span aria-hidden>←</span> Back to the tournament
        </button>
      </div>
    </div>
  </motion.section>
);

const Done = ({ t, props, form, reg }: { t: SiteTournament; props: PageProps; form: RegForm; reg: RegController }) => {
  const { motionOn, helpers } = props;
  const d = draftOf(reg, form);
  const who = reg.registeredAs;
  return (
    <section className="cpr-done" style={rayVars("#f5c451")} aria-labelledby="cpr-done-h">
      <div className="frs-stage cpr-done-stage">
        <div className="frs-rays" aria-hidden>
          <motion.div
            style={{ position: "absolute", inset: 0 }}
            initial={motionOn ? { scale: 0.3, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8, ease: "easeOut" }}
          >
            <div className="frs-rays-spin" />
          </motion.div>
        </div>
        <div className="frs-floor" aria-hidden />
        {motionOn && (
          <div className="frsr-burst" aria-hidden>
            <motion.i
              className="frsr-flash"
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: [0.2, 1.6, 2.4], opacity: [0, 1, 0] }}
              transition={{ delay: 0.9, duration: 0.9, ease: "easeOut" }}
            />
            <motion.i
              className="frsr-ring"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 2.8], opacity: [0.9, 0] }}
              transition={{ delay: 0.95, duration: 1.1, ease: "easeOut" }}
            />
            {SHARDS.map((s, i) => (
              <motion.i
                key={i}
                className="frsr-shard"
                style={{ background: s.c }}
                initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 0 }}
                animate={{ x: s.x, y: s.y, scale: [0, 1.2, 0.6], rotate: s.r, opacity: [0, 1, 0] }}
                transition={{ delay: 0.95 + s.d, duration: 1.3, ease: EASE_OUT }}
              />
            ))}
          </div>
        )}
        <div className="cpr-done-card">
          <div className="frs-cardbox">
            <div className="frs-flip">
              <motion.div
                className="frs-flipper"
                initial={motionOn ? { rotateY: 180, y: 30, scale: 0.9 } : false}
                animate={{ rotateY: 0, y: 0, scale: 1 }}
                transition={{ delay: 0.25, duration: 0.85, ease: EASE_FLIP }}
              >
                <div className="frs-side">
                  <HoloTilt on={motionOn} className="frsr-minted">
                    <DraftCard d={d} t={t} sealed />
                  </HoloTilt>
                </div>
                <div className="frs-side frs-side-back" aria-hidden>
                  <CardBackFace />
                </div>
              </motion.div>
            </div>
          </div>
          <motion.div
            className="frs-stamp cpr-stamp"
            initial={motionOn ? { scale: 2, opacity: 0, rotate: -8 } : { rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: -8 }}
            transition={{ delay: 1.05, type: "spring", stiffness: 420, damping: 17 }}
            aria-hidden
          >
            <span className="frs-stamp-word">Registered</span>
          </motion.div>
        </div>
      </div>
      <motion.div
        className="cpr-done-info"
        initial={motionOn ? { opacity: 0, y: 18 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5, ease: EASE_OUT }}
      >
        <div className="frs-eyebrow">Card minted · {t.name}</div>
        <h1 id="cpr-done-h" className="cpr-done-name">
          {who?.name || d.name || "You're in"}
        </h1>
        <p className="cpr-done-lead">You're in the pack. Your registration is with the organiser.</p>
        {who?.serial != null && (
          <div className="cpr-done-serial">
            <span className="cpr-fee-k">Registration #</span>
            <span className="cpr-done-num">{who.serial}</span>
          </div>
        )}
        <p className="cpr-done-warn">
          Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
        </p>
        <div className="frs-ctas">
          <button type="button" className="frs-btn frs-btn-ghost" onClick={() => helpers.go.tournament()}>
            <span aria-hidden>←</span> Back to the tournament
          </button>
        </div>
      </motion.div>
    </section>
  );
};

/* ── Page ─────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, motionOn, form, reg } = props;
  const t = data.tournament;
  const place = placeOf(t);

  if (!form.open) {
    return (
      <RegShell props={props}>
        <Closed t={t} props={props} />
      </RegShell>
    );
  }
  if (reg.status === "done") {
    return (
      <RegShell props={props}>
        <Done t={t} props={props} form={form} reg={reg} />
      </RegShell>
    );
  }

  const groups = regSections(form);
  const submitting = reg.status === "submitting";
  const draft = draftOf(reg, form);
  const enter = (i: number) =>
    motionOn ? { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 + i * 0.06, duration: 0.45, ease: EASE_OUT } } : {};

  return (
    <RegShell props={props}>
      <button type="button" className="frs-back" onClick={() => helpers.go.tournament()}>
        <span aria-hidden>←</span> Tournament
      </button>
      <motion.header className="cpr-hero" {...enter(0)}>
        <div className="frs-eyebrow frsr-eyebrow">Player registration · Mint your card</div>
        <h1 className="cpr-h1 frsr-h1" data-text={t.name}>{t.name}</h1>
        <p className="cpr-tag">Fill in your card for the auction pack. It takes about two minutes.</p>
        <div className="frs-chips">
          <span className="frs-chip">Auction {helpers.formatDate(t.auctionDate)}</span>
          {place && <span className="frs-chip cpr-chip-wrap">{place}</span>}
        </div>
      </motion.header>

      <div className={cx("cpr-layout", form.posterImage && "has-poster")}>
        <aside className="cpr-aside">
          {form.posterImage && (
            <motion.figure className="cpr-poster" {...enter(1)}>
              <img src={form.posterImage} alt={`${t.name} poster`} />
            </motion.figure>
          )}
          <div className="cpr-live">
            <div className="cpr-live-head">
              <i className="frs-gem" aria-hidden />
              Your card
              <span>fills in as you type</span>
            </div>
            <div className="cpr-live-card" aria-hidden>
              <HoloTilt on={motionOn}>
                <div className="frs-cardbox">
                  <DraftCard d={draft} t={t} />
                </div>
              </HoloTilt>
            </div>
            <div className="frsr-live-meter" aria-hidden>
              <i style={{ transform: `scaleX(${regProgress(form, reg).share})` }} />
            </div>
          </div>
        </aside>

        <form
          className="cpr-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            reg.submit();
          }}
        >
          {form.formNote && (
            <motion.div className="cpr-notebox" {...enter(2)}>
              <div className="cpr-notebox-h">
                <i className="frs-gem" aria-hidden />
                Before you register
              </div>
              <p>{form.formNote}</p>
            </motion.div>
          )}

          {form.profileLogin && (
            <motion.div className="cpr-login" {...enter(3)}>
              <Emblem className="cpr-login-mark" />
              <p>
                <b>Have a CricBid profile?</b> Log in to fill this in.
              </p>
              <button type="button" className="frs-btn frs-btn-ghost cpr-login-btn" onClick={reg.openProfileLogin}>
                Log in
              </button>
            </motion.div>
          )}

          {groups.map((g, i) => (
            <motion.section key={g.key} className={cx("cpr-sec", g.key === "payment" && form.payment && "is-pay")} aria-label={g.title} {...enter(4 + i)}>
              <SecHead n={i + 1} title={g.title} note={SECTION_NOTE[g.key]} />
              {g.key === "payment" && <PaymentPanel form={form} reg={reg} />}
              {g.fields.length > 0 && <Fields fields={g.fields} reg={reg} />}
            </motion.section>
          ))}

          <div className="cpr-submitbox">
            {reg.error && (
              <div className="cpr-refusal">
                <AlertIcon />
                <div>
                  <p className="cpr-refusal-msg">{reg.error}</p>
                  {reg.errorId && (
                    <p className="cpr-refusal-id">
                      Error ID: <code>{reg.errorId}</code> — share this with the organiser if you need help.
                    </p>
                  )}
                </div>
              </div>
            )}
            <div className="cpr-submitrow">
              <Progress form={form} reg={reg} />
              <button type="submit" className="frs-btn frs-btn-gold cpr-submit" disabled={submitting} aria-busy={submitting || undefined}>
                {submitting ? (
                  <>
                    <i className="cpr-spin" aria-hidden /> Minting your card…
                  </>
                ) : (
                  <>
                    Register <span aria-hidden>→</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </RegShell>
  );
};

export default Register;
