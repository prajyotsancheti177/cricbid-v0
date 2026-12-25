import type { CSSProperties, ReactNode } from "react";
import { motion } from "framer-motion";
import type { Player } from "@/types/auction";
import { rgb, useGoogleFonts } from "../../../auction-themes/kit";
import { Emblem, TIERS, posOf, tierOf, tierVars, type Tier } from "../../../auction-themes/themes/cardpack/Card";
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

/**
 * CARD PACK — player registration as "make your card".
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
const rayVars = (hex: string) => ({ "--cps-ray": rgb(hex) }) as CSSProperties;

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
    <div className={cx("ths-cardpack", !motionOn && "cps-still")}>
      <div className="cps-bg" aria-hidden>
        <div className="cps-curtains" />
        <div className="cps-spot" />
        <div className="cps-vignette" />
      </div>
      <header className="cps-head">
        <div className="cps-wrap cps-head-in">
          <button type="button" className="cps-brand" onClick={helpers.go.tournaments} aria-label="CricBid home: all tournaments">
            <span className="cps-brand-gem" aria-hidden />
            <span className="cps-brand-text">
              <span className="cps-brand-name">CricBid</span>
              <span className="cps-brand-sub">Card collection</span>
            </span>
          </button>
          <nav className="cps-nav" aria-label="Main">
            {NAV.map(([k, label]) => (
              <button key={k} type="button" className="cps-navbtn" onClick={() => helpers.go[k]()}>
                <i className="cps-navgem" aria-hidden />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="cps-wrap cps-main cpr-main">{children}</main>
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
  <div className="cps-card cps-back">
    <div className="cps-card-in cps-back-in">
      <div className="cps-back-lattice" />
      <div className="cps-back-ring" />
      <Emblem className="cps-back-emblem" />
      <div className="cps-back-word">{word}</div>
      <div className="cps-gloss" />
    </div>
  </div>
);

const DraftCard = ({ d, t, sealed }: { d: Draft; t: SiteTournament; sealed?: boolean }) => {
  const tier = draftTier(t, d.category);
  const base = d.category ? t.categoryBasePrices[d.category] : undefined;
  const sub = joinParts([d.skill, d.category && catLabel(d.category)]);
  const name = d.name || "Your name";
  return (
    <div className={cx("cps-card", `cps-t-${tier.id}`, "cpr-card")} style={tierVars(tier)}>
      <div className="cps-card-in">
        <div className="cps-card-burst" />
        <div className="cps-card-pattern" />
        <div className={cx("cps-cphoto", !d.photo && "is-empty")}>
          {d.photo ? <img className="cpr-cimg" src={d.photo} alt="" /> : <Emblem className="cps-cphoto-mark" />}
        </div>
        <div className="cps-ratecol" aria-hidden>
          <b className="cps-rating">?</b>
          <span className="cps-pos">{d.skill ? posOf(d.skill) : "—"}</span>
          <i className="cps-raterule" />
          <i className="cps-gem" />
        </div>
        <span className="cps-serial">{d.serial != null ? `#${d.serial}` : "New"}</span>
        <div className="cps-namebar">
          <div className={cx("cps-cname", !d.name && "cpr-cname-ph")} style={{ fontSize: nameSize(name) }}>
            {name}
          </div>
          <i className="cps-namerule" aria-hidden />
          {(sub || !sealed) && <div className="cps-csub">{sub || "Role · Category"}</div>}
        </div>
        <div className="cps-band is-remaining">
          <span className="cps-band-k">{sealed ? "Registered" : "Draft card"}</span>
          <span className="cps-band-v">{base != null ? <>Base <b>{base.toLocaleString("en-IN")}</b> Pts</> : t.name}</span>
        </div>
        <div className="cps-foil">
          <div className="cps-foil-band" />
        </div>
        <div className="cps-gloss" />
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
      <span className="cps-sr"> (required)</span>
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
                <label htmlFor={regDomId(field.id)} className="cps-btn cps-btn-ghost cpr-filebtn">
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
              <label htmlFor={regDomId(field.id)} className="cps-btn cps-btn-ghost cpr-filebtn">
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
            <a className="cps-link cpr-qrdl" href={p.qrDownloadHref} download>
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
          <a className="cps-btn cps-btn-gold cpr-paybtn" href={p.payHref}>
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
      <div className="cps-cardbox">
        <CardBackFace word="Sealed" />
      </div>
      <span className="cpr-closed-band">Closed</span>
    </div>
    <div className="cpr-closed-info">
      <div className="cps-eyebrow">Player registration</div>
      <h1 className="cpr-closed-h">Registration for {t.name} is closed</h1>
      <p className="cps-sub">This set is sealed — the organiser isn't taking new players. You can still follow the tournament, its players and its teams.</p>
      <div className="cps-ctas">
        <button type="button" className="cps-btn cps-btn-gold" onClick={() => props.helpers.go.tournament()}>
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
      <div className="cps-stage cpr-done-stage">
        <div className="cps-rays" aria-hidden>
          <motion.div
            style={{ position: "absolute", inset: 0 }}
            initial={motionOn ? { scale: 0.3, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8, ease: "easeOut" }}
          >
            <div className="cps-rays-spin" />
          </motion.div>
        </div>
        <div className="cps-floor" aria-hidden />
        <div className="cpr-done-card">
          <div className="cps-cardbox">
            <div className="cps-flip">
              <motion.div
                className="cps-flipper"
                initial={motionOn ? { rotateY: 180, y: 30, scale: 0.9 } : false}
                animate={{ rotateY: 0, y: 0, scale: 1 }}
                transition={{ delay: 0.25, duration: 0.85, ease: EASE_FLIP }}
              >
                <div className="cps-side">
                  <DraftCard d={d} t={t} sealed />
                </div>
                <div className="cps-side cps-side-back" aria-hidden>
                  <CardBackFace />
                </div>
              </motion.div>
            </div>
          </div>
          <motion.div
            className="cps-stamp cpr-stamp"
            initial={motionOn ? { scale: 2, opacity: 0, rotate: -8 } : { rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: -8 }}
            transition={{ delay: 1.05, type: "spring", stiffness: 420, damping: 17 }}
            aria-hidden
          >
            <span className="cps-stamp-word">Registered</span>
          </motion.div>
        </div>
      </div>
      <motion.div
        className="cpr-done-info"
        initial={motionOn ? { opacity: 0, y: 18 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5, ease: EASE_OUT }}
      >
        <div className="cps-eyebrow">Card sealed · {t.name}</div>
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
        <div className="cps-ctas">
          <button type="button" className="cps-btn cps-btn-ghost" onClick={() => helpers.go.tournament()}>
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
      <button type="button" className="cps-back" onClick={() => helpers.go.tournament()}>
        <span aria-hidden>←</span> Tournament
      </button>
      <motion.header className="cpr-hero" {...enter(0)}>
        <div className="cps-eyebrow">Player registration</div>
        <h1 className="cpr-h1">{t.name}</h1>
        <p className="cpr-tag">Fill in your card for the auction pack. It takes about two minutes.</p>
        <div className="cps-chips">
          <span className="cps-chip">Auction {helpers.formatDate(t.auctionDate)}</span>
          {place && <span className="cps-chip cpr-chip-wrap">{place}</span>}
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
              <i className="cps-gem" aria-hidden />
              Your card
              <span>fills in as you type</span>
            </div>
            <div className="cpr-live-card" aria-hidden>
              <div className="cps-cardbox">
                <DraftCard d={draft} t={t} />
              </div>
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
                <i className="cps-gem" aria-hidden />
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
              <button type="button" className="cps-btn cps-btn-ghost cpr-login-btn" onClick={reg.openProfileLogin}>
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
              <button type="submit" className="cps-btn cps-btn-gold cpr-submit" disabled={submitting} aria-busy={submitting || undefined}>
                {submitting ? (
                  <>
                    <i className="cpr-spin" aria-hidden /> Sealing your card…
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
