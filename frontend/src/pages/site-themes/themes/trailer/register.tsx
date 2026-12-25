import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { RegController, RegField, RegForm, RegisterProps, RegPayment, SiteHelpers, SiteTournament } from "../../contract";
import { placeOf, type RegSectionGroup, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps } from "../../kit";
import { AMBER, BODY, CREAM, EASE, FAINT, GOLD, INK, KICKER, MUTED, TITLE, BackLink, GhostButton, Shell, Streak, Wrap, rise, tracked } from "./index";

/**
 * TRAILER — the player registration form, cut as an open casting call.
 *
 * The host's poster hangs as a one-sheet in a lightbox beside the form; each
 * section is a scene, marked with a clapperboard slate; the fee is the box
 * office, drawn as a perforated ticket; the confirmation is a title card,
 * "You're in the cast", with the registration number as the cast number.
 * Everything that moves plays once on arrival: nothing loops near the fields.
 */

const ERR = "#ff7a6b";
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/* ── Page heading ─────────────────────────────────────────────────────── */

const Heading = ({ t, helpers, mo, compact, kicker }: { t: SiteTournament; helpers: SiteHelpers; mo: boolean; compact?: boolean; kicker: string }) => {
  const date = helpers.formatDate(t.auctionDate);
  const place = placeOf(t);
  return (
    <div className={`relative ${compact ? "pb-6 pt-6 sm:pb-7 sm:pt-8" : "pb-8 pt-8 sm:pb-10 sm:pt-12"}`}>
      <motion.div {...rise(mo, 0.2, 8)} className="flex items-center gap-3 uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(11px, 1.2vw, 14px)", color: KICKER, letterSpacing: "0.42em" }}>
        <span aria-hidden className="ths-clap inline-block h-3 w-9 shrink-0" />
        {kicker}
      </motion.div>
      <motion.h1
        initial={mo ? { opacity: 0, scale: 1.16 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
        className="ths-display ths-name mt-2 uppercase"
        style={{ fontSize: compact ? "clamp(44px, 6vw, 80px)" : "clamp(54px, 9.5vw, 136px)", lineHeight: 0.86, letterSpacing: "0.02em", color: CREAM, textShadow: "0 8px 60px rgba(0,0,0,0.6)", transformOrigin: "0% 60%" }}
      >
        Player registration
      </motion.h1>
      <motion.div {...rise(mo, 0.45, 8)} className="mt-4">
        <div className="ths-name uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: "clamp(17px, 2.2vw, 26px)", lineHeight: 1.25, letterSpacing: "0.1em", color: GOLD }}>
          {t.name}
        </div>
        {(date !== "Date TBA" || place) && (
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 uppercase" style={{ fontFamily: BODY, fontSize: 14, letterSpacing: "0.18em", color: MUTED }}>
            {date !== "Date TBA" && (
              <span>
                In auction <span style={{ color: CREAM }}>{date}</span>
              </span>
            )}
            {date !== "Date TBA" && place && <span aria-hidden className="hidden sm:inline">·</span>}
            {place && <span className="min-w-0" style={{ overflowWrap: "anywhere" }}>{place}</span>}
          </div>
        )}
      </motion.div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0">
        <Streak top={0} motionOn={mo} strength={0.55} at="22%" />
      </div>
    </div>
  );
};

/* ── Side column: poster, note ────────────────────────────────────────── */

/** The host's poster, hung whole as a one-sheet in a lightbox. */
const Poster = ({ src, name }: { src: string; name: string }) => (
  <figure className="relative mx-auto w-full max-w-[440px]">
    <div className="relative p-2.5" style={{ background: "#000", boxShadow: "0 0 0 1px rgba(255,210,122,0.35), 0 30px 80px -30px rgba(255,138,61,0.45)" }}>
      <img src={src} alt={`Poster for ${name}`} className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full object-contain lg:max-h-[78vh]" />
    </div>
    <figcaption className="mt-2 text-center uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.36em", color: FAINT }}>
      The one-sheet
    </figcaption>
  </figure>
);

const Note = ({ text }: { text: string }) => (
  <section aria-labelledby="ths-reg-note" className="relative p-5 sm:p-6" style={{ background: "rgba(3,10,12,0.9)", boxShadow: "inset 0 0 0 1px rgba(255,236,210,0.14)" }}>
    <div aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: AMBER }} />
    <h2 id="ths-reg-note" className="uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 13, letterSpacing: "0.3em", color: KICKER }}>
      Before you register
    </h2>
    <p className="mt-3" style={{ fontFamily: BODY, fontWeight: 300, fontSize: 16.5, lineHeight: 1.6, letterSpacing: "0.02em", color: "rgba(255,255,255,0.88)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      {text}
    </p>
  </section>
);

const ProfileLogin = ({ reg }: { reg: RegController }) => (
  <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5" style={{ background: "rgba(20,70,76,0.28)", boxShadow: "inset 0 0 0 1px rgba(127,184,189,0.4)" }}>
    <div className="min-w-0">
      <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.3em", color: "#a8d4d8" }}>
        Returning cast
      </div>
      <p className="mt-1" style={{ fontFamily: BODY, fontSize: 16, lineHeight: 1.4, color: "rgba(255,255,255,0.9)" }}>
        Have a CricBid profile? Log in to fill this in
      </p>
    </div>
    <button
      type="button"
      onClick={() => reg.openProfileLogin()}
      className="ths-btn inline-flex h-12 shrink-0 items-center justify-center px-5 uppercase hover:bg-white/10"
      style={{ fontFamily: BODY, fontWeight: 500, fontSize: 14, letterSpacing: "0.2em", color: CREAM, boxShadow: "inset 0 0 0 1px rgba(255,236,210,0.6)" }}
    >
      Log in with profile
    </button>
  </div>
);

/* ── Fields ───────────────────────────────────────────────────────────── */

const FieldLabel = ({ field, htmlFor }: { field: RegField; htmlFor?: string }) => (
  <label htmlFor={htmlFor ?? regDomId(field.id)} className="mb-2 block uppercase" style={{ fontFamily: BODY, fontWeight: 500, fontSize: 14, lineHeight: 1.35, letterSpacing: "0.1em", color: "rgba(255,255,255,0.9)", overflowWrap: "anywhere" }}>
    {field.label}
    {field.required && (
      <span style={{ color: AMBER }}>
        <span aria-hidden> *</span>
        <span className="sr-only"> (required)</span>
      </span>
    )}
  </label>
);

const FieldNote = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p id={regNoteId(field.id)} className="mt-2 flex items-start gap-2" style={{ fontFamily: BODY, fontSize: 14.5, lineHeight: 1.45, letterSpacing: "0.02em", color: err ? ERR : FAINT, overflowWrap: "anywhere" }}>
      {err && (
        <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className="mt-[3px] shrink-0">
          <circle cx="7" cy="7" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M7 3.6 V7.8 M7 9.6 V10.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}
      <span>{err || field.hint}</span>
    </p>
  );
};

const Chevron = () => (
  <svg aria-hidden width="14" height="9" viewBox="0 0 14 9" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" style={{ color: GOLD }}>
    <path d="M1 1.5 L7 7.5 L13 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

const PickButton = ({ field, children }: { field: RegField; children: ReactNode }) => (
  <label htmlFor={regDomId(field.id)} className="ths-reg-pick">
    {children}
  </label>
);

const Silhouette = () => (
  <svg aria-hidden viewBox="0 0 60 80" className="h-full w-full">
    <circle cx="30" cy="30" r="12" fill="none" stroke="rgba(255,236,210,0.45)" strokeWidth="1.4" />
    <path d="M8 78 C10 58 20 50 30 50 C40 50 50 58 52 78" fill="none" stroke="rgba(255,236,210,0.45)" strokeWidth="1.4" />
  </svg>
);

const PhotoField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = !!reg.errors[field.id];
  return (
    <div className="flex items-center gap-4 sm:gap-5">
      <div
        className="relative aspect-[3/4] w-[104px] shrink-0 overflow-hidden sm:w-[120px]"
        style={{ background: "#071012", boxShadow: picked ? "0 0 0 1px rgba(255,210,122,0.7), 0 12px 30px -10px rgba(255,138,61,0.5)" : `inset 0 0 0 1px ${err ? ERR : "rgba(255,236,210,0.42)"}` }}
      >
        {picked?.previewUrl ? <img src={picked.previewUrl} alt="Your photo" className="h-full w-full object-cover" /> : <Silhouette />}
        <span aria-hidden className="absolute left-0 top-0 h-3 w-3 border-l border-t" style={{ borderColor: GOLD }} />
        <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 border-b border-r" style={{ borderColor: GOLD }} />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2">
        <input {...regFileProps(field, reg)} className="ths-reg-file sr-only" />
        <PickButton field={field}>
          <svg aria-hidden width="18" height="16" viewBox="0 0 18 16">
            <path d="M1.5 4.5 H5 L6.5 2 H11.5 L13 4.5 H16.5 V14.5 H1.5 Z" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
          {picked ? "Change photo" : "Add photo"}
        </PickButton>
        {picked && (
          <span className="block max-w-full truncate" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.04em", color: FAINT }}>
            {picked.name}
          </span>
        )}
        {!picked && (
          <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.24em", color: FAINT }}>
            Your headshot
          </span>
        )}
      </div>
    </div>
  );
};

const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = !!reg.errors[field.id];
  return (
    <div className="flex min-h-[64px] items-center gap-3 p-2.5 sm:gap-4" style={{ background: "#071012", boxShadow: `inset 0 0 0 1px ${err ? ERR : picked ? "rgba(255,210,122,0.55)" : "rgba(255,236,210,0.42)"}` }}>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
        {picked?.previewUrl ? (
          <img src={picked.previewUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <svg aria-hidden width="20" height="24" viewBox="0 0 20 24" style={{ color: picked ? GOLD : "rgba(255,236,210,0.55)" }}>
            <path d="M2 1 H13 L18 6 V23 H2 Z M13 1 V6 H18" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate" style={{ fontFamily: BODY, fontSize: 15.5, letterSpacing: "0.02em", color: picked ? CREAM : MUTED }}>
          {picked ? picked.name : "No file chosen"}
        </div>
        {!picked && (
          <div className="truncate uppercase" style={{ fontFamily: BODY, fontSize: 11.5, letterSpacing: "0.16em", color: FAINT }}>
            Image or PDF
          </div>
        )}
      </div>
      <input {...regFileProps(field, reg)} className="ths-reg-file sr-only" />
      <PickButton field={field}>{picked ? "Change" : "Upload"}</PickButton>
    </div>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  if (field.type === "checkbox") {
    return (
      <div className="md:col-span-2">
        <label htmlFor={regDomId(field.id)} className="ths-reg-checkrow flex cursor-pointer items-start gap-4 p-4" style={{ boxShadow: `inset 0 0 0 1px ${err ? ERR : "rgba(255,236,210,0.26)"}` }}>
          <input {...regCheckProps(field, reg)} aria-required={field.required || undefined} className="ths-reg-check" />
          <span style={{ fontFamily: BODY, fontSize: 16.5, lineHeight: 1.45, letterSpacing: "0.02em", color: "rgba(255,255,255,0.92)", overflowWrap: "anywhere" }}>
            {field.label}
            {field.required && (
              <span style={{ color: AMBER }}>
                <span aria-hidden> *</span>
                <span className="sr-only"> (required)</span>
              </span>
            )}
          </span>
        </label>
        <FieldNote field={field} reg={reg} />
      </div>
    );
  }
  const wide = field.wide ? "md:col-span-2" : "";
  let control: ReactNode;
  if (field.type === "textarea") {
    control = <textarea {...regTextProps(field, reg)} rows={4} className="ths-reg-control ths-reg-area" />;
  } else if (field.type === "select") {
    control = (
      <div className="relative">
        <select {...regSelectProps(field, reg)} className="ths-reg-control ths-reg-select">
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
  } else if (field.type === "photo") {
    control = <PhotoField field={field} reg={reg} />;
  } else if (field.type === "file") {
    control = <FileField field={field} reg={reg} />;
  } else {
    control = <input {...regTextProps(field, reg)} className="ths-reg-control" />;
  }
  return (
    <div className={`min-w-0 ${wide}`}>
      <FieldLabel field={field} />
      {control}
      <FieldNote field={field} reg={reg} />
    </div>
  );
};

const FieldGrid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── Scenes (sections) ────────────────────────────────────────────────── */

const SceneHead = ({ id, n, title, kicker }: { id: string; n: number; title: string; kicker?: string }) => (
  <div className="mb-6">
    <div className="flex items-center gap-3">
      <span aria-hidden className="ths-clap inline-block h-2.5 w-8 shrink-0" />
      <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 11.5, letterSpacing: "0.36em", color: KICKER }}>
        {kicker ?? `Scene ${String(n).padStart(2, "0")}`}
      </span>
    </div>
    <h2 id={id} className="ths-display mt-1.5 uppercase" style={{ fontSize: "clamp(32px, 4vw, 44px)", lineHeight: 0.95, letterSpacing: "0.03em", color: CREAM }}>
      {/* The kit's titles, in the trailer's voice only where it reads naturally. */}
      {title}
    </h2>
    <div className="mt-3 h-px w-full" style={{ background: "linear-gradient(90deg, rgba(245,158,11,0.7), rgba(245,158,11,0.12) 55%, transparent)" }} />
  </div>
);

/** The box office: the fee as a ticket, the QR on a white tile, UPI and the proof upload. */
const BoxOffice = ({ pay, fields, reg }: { pay: RegPayment; fields: RegField[]; reg: RegController }) => (
  <div className="relative" style={{ background: "linear-gradient(180deg, rgba(36,22,8,0.75), rgba(8,14,15,0.92))", boxShadow: "inset 0 0 0 1px rgba(255,210,122,0.4)" }}>
    {/* Ticket notches */}
    <span aria-hidden className="absolute -left-2.5 top-[86px] h-5 w-5 rounded-full bg-black" style={{ boxShadow: "inset 0 0 0 1px rgba(255,210,122,0.4)" }} />
    <span aria-hidden className="absolute -right-2.5 top-[86px] h-5 w-5 rounded-full bg-black" style={{ boxShadow: "inset 0 0 0 1px rgba(255,210,122,0.4)" }} />
    <div className="flex h-24 items-center justify-between gap-4 px-5 sm:px-7">
      <div className="min-w-0">
        <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.32em", color: KICKER }}>
          Admit one
        </div>
        <div className="uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.18em", color: MUTED }}>
          {pay.fee ? "Registration fee" : "Pay the organiser"}
        </div>
      </div>
      {pay.fee && (
        <div className="ths-display ths-num truncate" style={{ fontSize: "clamp(46px, 7vw, 64px)", lineHeight: 1, color: GOLD, letterSpacing: "0.02em", textShadow: "0 0 28px rgba(255,170,90,0.35)" }}>
          {pay.fee}
        </div>
      )}
    </div>
    <div aria-hidden className="mx-5 border-t border-dashed sm:mx-7" style={{ borderColor: "rgba(255,210,122,0.45)" }} />
    <div className="flex flex-col gap-6 p-5 sm:flex-row sm:p-7">
      {pay.qrImage && (
        <div className="flex shrink-0 flex-col items-center gap-3 sm:items-start">
          <div className="bg-white p-3" style={{ boxShadow: "0 18px 40px -18px rgba(0,0,0,0.8)" }}>
            <img src={pay.qrImage} alt="UPI QR code for the registration fee" className="block h-[184px] w-[184px] object-contain" />
          </div>
          {pay.qrDownloadHref && (
            <a href={pay.qrDownloadHref} download className="ths-link inline-flex h-11 items-center gap-2 uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.2em", color: GOLD }}>
              <svg aria-hidden width="14" height="14" viewBox="0 0 14 14">
                <path d="M7 1 V9.5 M3.5 6 L7 9.5 L10.5 6 M1.5 13 H12.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              Download QR
            </a>
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {pay.upiId && (
          <div>
            <div className="mb-2 uppercase" style={{ fontFamily: BODY, fontWeight: 500, fontSize: 13, letterSpacing: "0.14em", color: MUTED }}>
              UPI ID
            </div>
            <div className="flex min-h-[52px] items-stretch" style={{ background: "#071012", boxShadow: "inset 0 0 0 1px rgba(255,236,210,0.42)" }}>
              <code className="flex min-w-0 flex-1 select-all items-center truncate px-4" style={{ fontFamily: MONO, fontSize: 16, color: CREAM }}>
                {pay.upiId}
              </code>
              <button
                type="button"
                onClick={() => reg.copyUpi()}
                aria-live="polite"
                className="ths-btn ths-inset-focus min-w-[88px] shrink-0 px-4 uppercase hover:bg-white/10"
                style={{ fontFamily: BODY, fontWeight: 500, fontSize: 13, letterSpacing: "0.18em", color: reg.copied ? INK : CREAM, background: reg.copied ? GOLD : "transparent", boxShadow: "inset 1px 0 0 rgba(255,236,210,0.42)" }}
              >
                {reg.copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {pay.payHref && (
          <a
            href={pay.payHref}
            className="ths-btn inline-flex h-12 w-full items-center justify-center gap-3 px-5 uppercase hover:bg-[#fff6e6] sm:w-auto sm:self-start"
            style={{ fontFamily: BODY, fontWeight: 500, fontSize: 14, letterSpacing: "0.2em", background: CREAM, color: INK, boxShadow: "0 0 28px rgba(255,170,90,0.3)" }}
          >
            Pay with any UPI app
          </a>
        )}
        {pay.text && (
          <p style={{ fontFamily: BODY, fontWeight: 300, fontSize: 16, lineHeight: 1.6, letterSpacing: "0.02em", color: "rgba(255,255,255,0.86)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {pay.text}
          </p>
        )}
      </div>
    </div>
    {fields.length > 0 && (
      <>
        <div aria-hidden className="mx-5 border-t border-dashed sm:mx-7" style={{ borderColor: "rgba(255,210,122,0.3)" }} />
        <div className="p-5 sm:p-7">
          <FieldGrid fields={fields} reg={reg} />
        </div>
      </>
    )}
  </div>
);

const Scene = ({ g, n, form, reg, mo }: { g: RegSectionGroup; n: number; form: RegForm; reg: RegController; mo: boolean }) => {
  const id = `ths-reg-scene-${g.key}`;
  const boxOffice = g.key === "payment" && form.payment;
  return (
    <motion.section {...rise(mo, 0.5 + Math.min(n, 4) * 0.08, 14)} aria-labelledby={id}>
      <SceneHead id={id} n={n} title={g.title} kicker={boxOffice ? "Box office" : undefined} />
      {boxOffice ? <BoxOffice pay={form.payment!} fields={g.fields} reg={reg} /> : <FieldGrid fields={g.fields} reg={reg} />}
    </motion.section>
  );
};

/* ── Submit, refusal, progress ────────────────────────────────────────── */

const Refusal = ({ reg }: { reg: RegController }) => (
  <div className="relative p-5" style={{ background: "rgba(120,24,16,0.28)", boxShadow: `inset 0 0 0 1px ${ERR}` }}>
    <div aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: ERR }} />
    <div className="ths-display uppercase" style={{ fontSize: 26, lineHeight: 1, letterSpacing: "0.06em", color: ERR }}>
      Cut — not registered
    </div>
    <p className="mt-2" style={{ fontFamily: BODY, fontSize: 16.5, lineHeight: 1.5, color: "rgba(255,255,255,0.94)", overflowWrap: "anywhere" }}>
      {reg.error}
    </p>
    {reg.errorId && (
      <p className="mt-3" style={{ fontFamily: BODY, fontSize: 14.5, lineHeight: 1.5, color: MUTED, overflowWrap: "anywhere" }}>
        Error ID:{" "}
        <code className="select-all px-1.5 py-0.5" style={{ fontFamily: MONO, fontSize: 14.5, color: CREAM, background: "rgba(0,0,0,0.45)" }}>
          {reg.errorId}
        </code>{" "}
        — share this with the organiser if you need help.
      </p>
    )}
  </div>
);

const Progress = ({ form, reg }: { form: RegForm; reg: RegController }) => {
  const p = regProgress(form, reg);
  if (!p.total) return null;
  return (
    <div className="flex items-center gap-4">
      <div aria-hidden className="relative h-[3px] flex-1 overflow-hidden" style={{ background: "rgba(255,255,255,0.12)" }}>
        <div className="ths-reg-meter absolute inset-0 origin-left" style={{ transform: `scaleX(${p.share})`, background: `linear-gradient(90deg, ${AMBER}, #fff6e6)` }} />
      </div>
      <span className="ths-num shrink-0 uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.16em", color: MUTED }}>
        {p.done} of {p.total} required done
      </span>
    </div>
  );
};

const SubmitButton = ({ reg, mo }: { reg: RegController; mo: boolean }) => {
  const busy = reg.status === "submitting";
  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={busy || undefined}
      className="ths-btn ths-display inline-flex h-16 w-full items-center justify-center gap-4 px-10 uppercase hover:bg-[#fff6e6] disabled:cursor-wait disabled:opacity-80 sm:w-auto sm:min-w-[320px]"
      style={{ fontSize: 28, letterSpacing: "0.12em", paddingLeft: "calc(2.5rem + 0.12em)", background: CREAM, color: INK, boxShadow: "0 0 40px rgba(255,170,90,0.4)" }}
    >
      {busy ? (
        <>
          <svg aria-hidden width="22" height="22" viewBox="0 0 22 22" className={mo ? "ths-reg-spin" : ""}>
            <circle cx="11" cy="11" r="9" fill="none" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
            <path d="M11 2 A9 9 0 0 1 20 11" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          Registering…
        </>
      ) : (
        <>
          Register
          <svg aria-hidden width="22" height="12" viewBox="0 0 22 12">
            <path d="M15 1 L21 6 L15 11 M21 6 H1" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </>
      )}
    </button>
  );
};

/* ── Done and closed: title cards ─────────────────────────────────────── */

const TitleCard = ({ children, mo }: { children: ReactNode; mo: boolean }) => (
  <motion.div
    initial={mo ? { opacity: 0, scale: 1.04 } : false}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.7, ease: EASE }}
    className="relative overflow-hidden"
    style={{ background: "rgba(1,6,7,0.88)", boxShadow: "0 0 0 1px rgba(255,236,210,0.12)" }}
  >
    <div aria-hidden className="absolute inset-x-0 top-0 h-8 bg-black sm:h-12" />
    <div aria-hidden className="absolute inset-x-0 bottom-0 h-8 bg-black sm:h-12" />
    <div className="relative flex flex-col items-center px-5 py-16 text-center sm:px-10 sm:py-20">{children}</div>
  </motion.div>
);

const Done = ({ props }: { props: RegisterProps }) => {
  const { reg, helpers, data, motionOn: mo } = props;
  const who = reg.registeredAs;
  return (
    <TitleCard mo={mo}>
      {mo && (
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 50% at 50% 45%, rgba(255,240,215,0.9), rgba(255,160,80,0.25) 45%, transparent 75%)" }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2, ease: "easeOut" }} />
      )}
      <motion.div {...rise(mo, 0.35, 8)} className="relative flex items-center gap-3 uppercase" style={{ fontFamily: TITLE, fontSize: 12.5, color: KICKER, ...tracked(0.42) }}>
        That's a wrap
      </motion.div>
      <motion.h2
        initial={mo ? { opacity: 0, scale: 1.3 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.25, duration: 0.45, ease: EASE }}
        className="ths-display relative mt-3 uppercase"
        style={{ fontSize: "clamp(52px, 9vw, 120px)", lineHeight: 0.88, letterSpacing: "0.03em", color: CREAM, textShadow: "0 8px 50px rgba(0,0,0,0.7)" }}
      >
        You're in the cast
      </motion.h2>
      <div aria-hidden className="pointer-events-none relative mt-6 h-px w-full">
        <Streak top={0} motionOn={false} strength={0.9} colour="#ffb070" />
      </div>
      {who && (
        <motion.div {...rise(mo, 0.55, 10)} className="relative mt-6 flex flex-col items-center">
          <div className="uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.3em", color: FAINT }}>
            Starring
          </div>
          <div className="ths-name mt-1 max-w-[18ch] uppercase sm:max-w-none" style={{ fontFamily: TITLE, fontWeight: 700, fontSize: "clamp(24px, 3.6vw, 40px)", lineHeight: 1.15, letterSpacing: "0.08em", color: GOLD }}>
            {who.name}
          </div>
          {who.serial !== null && (
            <div className="mt-5 inline-flex items-baseline gap-3 px-5 py-2" style={{ boxShadow: "inset 0 0 0 1px rgba(255,210,122,0.5)" }}>
              <span className="uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.2em", color: MUTED }}>
                Registration
              </span>
              <span className="ths-display ths-num" style={{ fontSize: 40, lineHeight: 1, color: CREAM, letterSpacing: "0.04em" }}>
                #{who.serial}
              </span>
            </div>
          )}
        </motion.div>
      )}
      <motion.p {...rise(mo, 0.7, 8)} className="relative mt-8 max-w-[560px]" style={{ fontFamily: BODY, fontSize: 17, lineHeight: 1.6, letterSpacing: "0.02em", color: "rgba(255,255,255,0.9)" }}>
        Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
      </motion.p>
      <motion.div {...rise(mo, 0.85, 8)} className="relative mt-8 flex flex-wrap justify-center gap-3">
        <GhostButton onClick={() => helpers.go.tournament()}>Back to {data.tournament.name.length > 26 ? "the tournament" : data.tournament.name}</GhostButton>
      </motion.div>
    </TitleCard>
  );
};

const Closed = ({ props }: { props: RegisterProps }) => {
  const { helpers, data, motionOn: mo } = props;
  return (
    <TitleCard mo={mo}>
      <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 12.5, color: KICKER, ...tracked(0.42) }}>
        Casting closed
      </div>
      <h2 className="ths-display ths-name mt-4 max-w-[900px] uppercase" style={{ fontSize: "clamp(38px, 5vw, 68px)", lineHeight: 0.95, letterSpacing: "0.03em", color: CREAM }}>
        Registration for {data.tournament.name} is closed
      </h2>
      <div className="mx-auto mt-6 h-px w-2/3 max-w-md" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)" }} />
      <p className="mt-6 max-w-md uppercase" style={{ fontFamily: BODY, fontSize: 14, lineHeight: 1.7, letterSpacing: "0.18em", color: MUTED }}>
        The cast is set. Follow the auction from the tournament page.
      </p>
      <div className="mt-8">
        <GhostButton primary onClick={() => helpers.go.tournament()}>
          Back to the tournament
        </GhostButton>
      </div>
    </TitleCard>
  );
};

/* ── Page ─────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, form, reg, motionOn: mo } = props;
  const t = data.tournament;
  const groups = regSections(form);
  const hasSide = !!form.posterImage || !!form.formNote;
  const state = !form.open ? "closed" : reg.status === "done" ? "done" : "form";

  return (
    <Shell props={props} active={null}>
      <Wrap className="pt-4">
        <BackLink onClick={() => helpers.go.tournament()}>Tournament page</BackLink>
      </Wrap>
      <Wrap>
        <Heading t={t} helpers={helpers} mo={mo} compact={state !== "form"} kicker={state === "closed" ? "Casting call" : state === "done" ? "Casting call · registered" : "Open casting call"} />
      </Wrap>
      <Wrap className="mt-6 sm:mt-8">
        {state === "closed" && <Closed props={props} />}
        {state === "done" && <Done props={props} />}
        {state === "form" && (
          <div className={hasSide ? "grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-12" : "max-w-[820px]"}>
            {hasSide && (
              <motion.aside {...rise(mo, 0.4, 14)} className="flex min-w-0 flex-col gap-6">
                {form.posterImage && <Poster src={form.posterImage} name={t.name} />}
                {form.formNote && <Note text={form.formNote} />}
              </motion.aside>
            )}
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                reg.submit();
              }}
              className="ths-reg min-w-0"
              aria-label={`Player registration for ${t.name}`}
            >
              <div className="flex flex-col gap-12 p-4 sm:p-8" style={{ background: "rgba(2,8,9,0.9)", boxShadow: "0 0 0 1px rgba(255,236,210,0.1), 0 40px 90px -40px rgba(0,0,0,0.9)" }}>
                {form.profileLogin && <ProfileLogin reg={reg} />}
                {groups.map((g, i) => (
                  <Scene key={g.key} g={g} n={i + 1} form={form} reg={reg} mo={mo} />
                ))}
                <div className="flex flex-col gap-5">
                  <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(255,190,120,0.5), transparent)" }} />
                  <Progress form={form} reg={reg} />
                  {reg.error && <Refusal reg={reg} />}
                  <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <SubmitButton reg={reg} mo={mo} />
                    <span className="text-center uppercase sm:text-right" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.28em", color: FAINT }}>
                      Fields marked <span style={{ color: AMBER }}>*</span> are required
                    </span>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}
      </Wrap>
    </Shell>
  );
};

export default Register;
