import type { CSSProperties, ReactNode } from "react";
import { motion } from "framer-motion";
import type { RegController, RegField, RegForm, RegisterProps, RegPayment, RegSection } from "../../contract";
import { placeOf, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps } from "../../kit";
import { BackLink, CYAN, Chip, Chrome, EASE, F_HEAD, F_MONO, F_NEON, MAG, Reveal, SUN, Scene, Shell, cx, neonText, pad2 } from "./index";

/**
 * SYNTHWAVE — player registration: the "new challenger" screen.
 *
 * The form is a run of stages on the same neon grid, each a dark console
 * panel with terminal-style inputs. The fee is the coin slot; a finished
 * registration lights up the cabinet like a high-score entry. The inputs
 * stay still: the backdrop's rolling floor is frozen while the form is up.
 */

/** The theme's wording for each section. */
const STAGE_TITLE: Record<RegSection, string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "Registration fee",
};

const Req = () => (
  <>
    <span className="sws-req" aria-hidden>
      ✱
    </span>
    <span className="sr-only"> (required)</span>
  </>
);

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p id={regNoteId(field.id)} className={cx("mt-2 text-[14px] leading-snug", err ? "sws-ferr" : "sws-fhint")} style={{ fontFamily: F_MONO }}>
      {err ? (
        <>
          <span aria-hidden>▲ </span>
          {err}
        </>
      ) : (
        field.hint
      )}
    </p>
  );
};

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="sws-flabel mb-2 block">
    {field.label}
    {field.required && <Req />}
  </label>
);

/* ── Controls ─────────────────────────────────────────────────────────── */

const Photo = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = !!reg.errors[field.id];
  return (
    <>
      <input {...regFileProps(field, reg)} className="sr-only" />
      <div className={cx("sws-filebox flex items-center gap-4 p-3", err && "is-err")}>
        <div className="sws-screen relative aspect-[4/5] w-[104px] shrink-0 sm:w-[120px]">
          {picked?.previewUrl ? (
            <img src={picked.previewUrl} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center text-[11px] uppercase tracking-[0.2em]" style={{ fontFamily: F_MONO, color: "rgba(233,251,255,0.8)" }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={CYAN} strokeWidth="1.6" aria-hidden>
                <circle cx="12" cy="8.5" r="4" />
                <path d="M4 21c1.2-4.2 4.3-6.3 8-6.3s6.8 2.1 8 6.3" />
              </svg>
              No signal
            </div>
          )}
          <div className="sws-screen-fx" />
        </div>
        <div className="min-w-0 flex-1">
          {picked && (
            <div className="mb-2 truncate text-[13px] text-white/80" style={{ fontFamily: F_MONO }} title={picked.name}>
              {picked.name}
            </div>
          )}
          <label htmlFor={regDomId(field.id)} className={cx("sws-pick sws-btn", picked ? "sws-btn-line" : "sws-btn-hot", "text-[13px]")} style={{ fontFamily: F_HEAD }}>
            {picked ? "Change photo" : "Add photo"}
          </label>
        </div>
      </div>
    </>
  );
};

const FilePick = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = !!reg.errors[field.id];
  return (
    <>
      <input {...regFileProps(field, reg)} className="sr-only" />
      <div className={cx("sws-filebox flex flex-wrap items-center gap-3 p-3", err && "is-err")}>
        <div className="sws-screen relative h-14 w-14 shrink-0">
          {picked?.previewUrl ? (
            <img src={picked.previewUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={picked ? SUN : CYAN} strokeWidth="1.6">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5" />
              </svg>
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 basis-[120px] text-[14px]" style={{ fontFamily: F_MONO }}>
          <div className={cx("truncate", picked ? "text-white" : "text-white/70")} title={picked?.name}>
            {picked ? picked.name : "No file chosen"}
          </div>
        </div>
        <label htmlFor={regDomId(field.id)} className={cx("sws-pick sws-btn shrink-0 text-[13px]", picked ? "sws-btn-line" : "sws-btn-hot")} style={{ fontFamily: F_HEAD }}>
          {picked ? "Change" : "Add file"}
        </label>
      </div>
    </>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  const wide = field.wide || field.type === "textarea" || field.type === "photo" || field.type === "file" || field.type === "checkbox";
  let control: ReactNode;
  switch (field.type) {
    case "textarea":
      control = <textarea {...regTextProps(field, reg)} rows={3} className="sws-input sws-textarea" />;
      break;
    case "select":
      control = (
        <div className="relative">
          <select {...regSelectProps(field, reg)} className="sws-input sws-select">
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px]" style={{ color: MAG, textShadow: `0 0 8px ${MAG}` }} aria-hidden>
            ▼
          </span>
        </div>
      );
      break;
    case "checkbox":
      return (
        <div className="md:col-span-2">
          <label htmlFor={regDomId(field.id)} className={cx("sws-checkrow flex cursor-pointer items-start gap-3.5 p-3.5", err && "is-err")}>
            <input {...regCheckProps(field, reg)} className="sws-check mt-px" />
            <span className="sws-flabel min-w-0 pt-0.5">
              {field.label}
              {field.required && <Req />}
            </span>
          </label>
          <Note field={field} reg={reg} />
        </div>
      );
    case "photo":
      control = <Photo field={field} reg={reg} />;
      break;
    case "file":
      control = <FilePick field={field} reg={reg} />;
      break;
    default:
      control = <input {...regTextProps(field, reg)} className="sws-input" />;
  }
  return (
    <div className={cx("min-w-0", wide && "md:col-span-2")}>
      <FieldLabel field={field} />
      {control}
      <Note field={field} reg={reg} />
    </div>
  );
};

const FieldGrid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) =>
  fields.length ? (
    <div className="grid gap-x-5 gap-y-6 md:grid-cols-2">
      {fields.map((f) => (
        <Field key={f.id} field={f} reg={reg} />
      ))}
    </div>
  ) : null;

/* ── Stage panel ──────────────────────────────────────────────────────── */

const Stage = ({ n, title, colour, children, i }: { n: number; title: string; colour: string; children: ReactNode; i: number }) => (
  <motion.section
    className="sws-panel p-4 sm:p-6"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, delay: 0.15 + i * 0.07, ease: EASE }}
    aria-labelledby={`sws-reg-stage-${n}`}
  >
    <div className="mb-5 flex items-center gap-3 border-b border-dashed border-white/15 pb-4">
      <span className="sws-stage-no shrink-0 text-[12px] uppercase tracking-[0.2em]" style={{ fontFamily: F_MONO, color: colour, borderColor: colour }}>
        Stage {pad2(n)}
      </span>
      <h2 id={`sws-reg-stage-${n}`} className="min-w-0 text-[17px] font-extrabold uppercase leading-tight tracking-[0.08em] sm:text-[20px]" style={{ fontFamily: F_HEAD, color: "#fff", textShadow: `0 0 12px ${colour}` }}>
        {title}
      </h2>
    </div>
    {children}
  </motion.section>
);

/* ── Payment: the coin slot ───────────────────────────────────────────── */

const Payment = ({ pay, reg }: { pay: RegPayment; reg: RegController }) => (
  <div className="grid gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-8">
    {pay.qrImage && (
      <div className="flex flex-col items-center gap-3 md:items-start">
        <div className="sws-qr">
          <img src={pay.qrImage} alt="UPI QR code for the registration fee" className="block h-[200px] w-[200px] object-contain" />
        </div>
        {pay.qrDownloadHref && (
          <a href={pay.qrDownloadHref} download className="sws-btn sws-btn-line w-[224px] text-[12px]" style={{ fontFamily: F_HEAD }}>
            Download QR
          </a>
        )}
      </div>
    )}
    <div className="min-w-0 space-y-5">
      {pay.fee && (
        <div>
          <div className="text-[12px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)" }}>
            Entry fee · insert coin
          </div>
          <div className="sws-padglow mt-2 inline-block text-[44px] font-black leading-none sm:text-[56px]" style={{ fontFamily: F_HEAD, ...neonText(SUN, 0.7) }}>
            {pay.fee}
          </div>
        </div>
      )}
      {pay.upiId && (
        <div>
          <div className="mb-2 text-[12px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)" }}>
            UPI ID
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="sws-upi min-w-0 flex-1 select-all break-all px-3.5 py-2.5 text-[17px]" style={{ fontFamily: F_MONO }}>
              {pay.upiId}
            </div>
            <button type="button" onClick={reg.copyUpi} className={cx("sws-btn shrink-0 text-[12px]", reg.copied ? "sws-btn-hot" : "sws-btn-line")} style={{ fontFamily: F_HEAD, minWidth: 104 }} aria-live="polite">
              {reg.copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
      {pay.payHref && (
        <a href={pay.payHref} className="sws-btn sws-btn-hot w-full text-[13px] sm:w-auto" style={{ fontFamily: F_HEAD }}>
          Pay with any UPI app <span aria-hidden>▶</span>
        </a>
      )}
      {pay.text && (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-white/85" style={{ fontFamily: F_MONO }}>
          {pay.text}
        </p>
      )}
    </div>
  </div>
);

/* ── Side column: poster, note, profile login ─────────────────────────── */

const Poster = ({ src }: { src: string }) => (
  <div className="sws-sleeve">
    <div className="sws-stripes" />
    <div className="flex items-center justify-center bg-[#05010e] p-2">
      <img src={src} alt="Tournament poster" className="block max-h-[60vh] w-auto max-w-full object-contain lg:max-h-[72vh]" />
    </div>
  </div>
);

const NoteBox = ({ text }: { text: string }) => (
  <section className="sws-panel p-4 sm:p-5" aria-labelledby="sws-reg-note">
    <h2 id="sws-reg-note" className="mb-3 text-[14px] font-extrabold uppercase tracking-[0.16em]" style={{ fontFamily: F_HEAD, color: SUN, textShadow: `0 0 10px rgba(255,211,25,0.6)` }}>
      ◆ Before you register
    </h2>
    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white/90" style={{ fontFamily: F_MONO }}>
      {text}
    </p>
  </section>
);

const LoginBox = ({ reg }: { reg: RegController }) => (
  <div className="sws-login flex flex-wrap items-center justify-between gap-3 p-4">
    <div className="min-w-0 flex-1 basis-[180px]">
      <div className="text-[14px] font-bold uppercase tracking-[0.1em] text-white" style={{ fontFamily: F_HEAD }}>
        Have a CricBid profile?
      </div>
      <div className="mt-1 text-[14px] text-white/75" style={{ fontFamily: F_MONO }}>
        Log in to fill this in
      </div>
    </div>
    <button type="button" onClick={reg.openProfileLogin} className="sws-btn sws-btn-line shrink-0 text-[12px]" style={{ fontFamily: F_HEAD }}>
      Log in <span aria-hidden>▶</span>
    </button>
  </div>
);

/* ── Progress ─────────────────────────────────────────────────────────── */

const Progress = ({ form, reg }: { form: RegForm; reg: RegController }) => {
  const p = regProgress(form, reg);
  if (!p.total) return null;
  return (
    <div className="sws-panel px-4 py-3.5 sm:px-5">
      <div className="mb-2 flex items-center justify-between gap-3 text-[12px] uppercase tracking-[0.22em]" style={{ fontFamily: F_MONO }}>
        <span style={{ color: CYAN }}>{p.done === p.total ? "Ready player one" : "Loading player…"}</span>
        <span className="sws-tnum text-white/80">
          {p.done}/{p.total} required
        </span>
      </div>
      <div className="sws-bar" role="presentation">
        <div className="sws-bar-fill sws-reg-fill" style={{ transform: `scaleX(${p.share})` }} />
      </div>
    </div>
  );
};

/* ── States ───────────────────────────────────────────────────────────── */

const Done = ({ reg, onBack }: { reg: RegController; onBack: () => void }) => {
  const who = reg.registeredAs;
  return (
    <motion.section
      className="sws-mini relative mx-auto max-w-3xl overflow-hidden rounded-[12px] border border-[rgba(255,43,214,0.55)]"
      style={{ boxShadow: "0 0 50px rgba(255,43,214,0.3), 0 30px 60px rgba(0,0,0,0.55)" }}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", damping: 16, stiffness: 170 }}
      aria-labelledby="sws-reg-done"
    >
      <Scene style={{ "--h": "70%", "--sun": "min(70vw, 420px)", "--persp": "220px", "--cell": "30px", "--depth": "224px" }} />
      <div className="sws-burst sws-burst-spin" style={{ width: 900, height: 900, marginLeft: -450, marginTop: -520, "--c-rgb": "255, 211, 25" } as CSSProperties} aria-hidden />
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 70% at 50% 42%, rgba(8,1,24,0.55), rgba(8,1,24,0.86))" }} aria-hidden />
      <div className="sws-scan" aria-hidden />
      <div className="relative flex flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-14">
        <motion.div
          className="leading-none"
          style={{ fontFamily: F_NEON, fontSize: "clamp(26px, 7vw, 52px)", wordSpacing: "0.3em", ...neonText(MAG, 0.8) }}
          initial={{ scale: 1.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 12, stiffness: 160, delay: 0.15 }}
          aria-hidden
        >
          You&rsquo;re in
        </motion.div>
        <h2 id="sws-reg-done" className="sws-legible mt-5 text-[13px] uppercase tracking-[0.3em] sm:text-[14px]" style={{ fontFamily: F_MONO, color: CYAN }}>
          Player registered
        </h2>
        {who && (
          <div className="mt-3 max-w-full">
            <Chrome
              className="uppercase"
              style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: "clamp(26px, 6vw, 52px)", lineHeight: 1.08, letterSpacing: "0.03em", transform: "skewX(-8deg)", paddingInline: "0.08em", overflowWrap: "anywhere" }}
            >
              {who.name}
            </Chrome>
          </div>
        )}
        {who?.serial != null && (
          <div className="sws-window mt-6 inline-flex">
            <span className="text-[12px] uppercase tracking-[0.25em] text-white/75" style={{ fontFamily: F_MONO }}>
              Registration #
            </span>
            <span className="sws-tnum sws-padglow text-[30px] font-black leading-none sm:text-[38px]" style={{ fontFamily: F_HEAD, ...neonText(SUN, 0.6) }}>
              {who.serial}
            </span>
          </div>
        )}
        <p className="sws-legible mt-6 max-w-xl text-[15px] leading-relaxed text-white/90 sm:text-[16px]" style={{ fontFamily: F_MONO }}>
          Please don&rsquo;t submit the form again — your registration is saved. Take a screenshot of this screen for your records.
        </p>
        <button type="button" onClick={onBack} className="sws-btn sws-btn-line mt-7 text-[13px]" style={{ fontFamily: F_HEAD }}>
          <span aria-hidden>◀</span> Back to tournament
        </button>
      </div>
    </motion.section>
  );
};

const Closed = ({ name, onBack }: { name: string; onBack: () => void }) => (
  <Reveal delay={0.1}>
    <section className="sws-mini relative mx-auto max-w-3xl overflow-hidden rounded-[12px] border border-[rgba(185,179,201,0.4)]" style={{ boxShadow: "0 30px 60px rgba(0,0,0,0.55)" }}>
      <Scene className="sws-still" style={{ "--h": "72%", "--sun": "min(60vw, 360px)", "--persp": "220px", "--cell": "30px", "--depth": "224px", filter: "saturate(0.45) brightness(0.8)" }} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 70% at 50% 42%, rgba(8,1,24,0.5), rgba(8,1,24,0.88))" }} aria-hidden />
      <div className="sws-scan" aria-hidden />
      <div className="relative flex flex-col items-center px-5 py-12 text-center sm:px-10 sm:py-16">
        <div className="leading-none" style={{ fontFamily: F_NEON, fontSize: "clamp(30px, 8vw, 60px)", wordSpacing: "0.3em", ...neonText(MAG, 0.7) }} aria-hidden>
          Game over
        </div>
        <h2 className="sws-legible mt-6 max-w-xl text-[18px] font-extrabold uppercase leading-snug tracking-[0.06em] text-white sm:text-[22px]" style={{ fontFamily: F_HEAD, overflowWrap: "anywhere" }}>
          Registration for {name} is closed
        </h2>
        <p className="sws-legible mt-3 text-[14px] uppercase tracking-[0.18em] text-white/75" style={{ fontFamily: F_MONO }}>
          No more players can sign up
        </p>
        <button type="button" onClick={onBack} className="sws-btn sws-btn-hot mt-8 text-[13px]" style={{ fontFamily: F_HEAD }}>
          <span aria-hidden>◀</span> Back to tournament
        </button>
      </div>
    </section>
  </Reveal>
);

/* ── Page ─────────────────────────────────────────────────────────────── */

/** A function, not a constant: ./index is still initialising when this module runs (circular import). */
const stageColour = (i: number) => [MAG, CYAN, "#b18cff", SUN][i % 4];

const Register = (props: RegisterProps) => {
  const { data, helpers, form, reg } = props;
  const t = data.tournament;
  const place = placeOf(t);
  const groups = regSections(form);
  const hasSide = !!form.posterImage || !!form.formNote || form.profileLogin;
  const submitting = reg.status === "submitting";
  const done = reg.status === "done";
  const showForm = form.open && !done;

  return (
    <Shell props={props} active={null}>
      <BackLink onClick={helpers.go.tournament}>Tournament</BackLink>

      {/* title */}
      <div className="mb-6 mt-4 sm:mb-8">
        <Reveal>
          <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.35em] sm:text-[13px]" style={{ fontFamily: F_MONO, color: CYAN }}>
            <span aria-hidden>▶</span> New challenger
            <span className="sws-blink" aria-hidden>
              _
            </span>
          </div>
        </Reveal>
        <motion.h1 className="mt-2 min-w-0" initial={{ opacity: 0, x: 60, skewX: -18 }} animate={{ opacity: 1, x: 0, skewX: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: EASE }}>
          <Chrome
            className="uppercase"
            style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: "clamp(30px, 7.4vw, 76px)", lineHeight: 1.04, letterSpacing: "0.03em", transform: "skewX(-8deg)", paddingInline: "0.08em" }}
          >
            Player registration
          </Chrome>
        </motion.h1>
        <Reveal delay={0.18}>
          <div className="sws-legible mt-3 text-[18px] font-extrabold uppercase leading-snug tracking-[0.06em] text-white sm:text-[24px]" style={{ fontFamily: F_HEAD, overflowWrap: "anywhere" }}>
            {t.name}
          </div>
          {(t.auctionDate || place) && (
            <div className="mt-3 flex flex-wrap gap-2 text-[12px] sm:text-[13px]">
              {t.auctionDate && <Chip colour={SUN}>Auction {helpers.formatDate(t.auctionDate)}</Chip>}
              {place && (
                <Chip colour={CYAN} className="max-w-full">
                  <span style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>{place}</span>
                </Chip>
              )}
            </div>
          )}
        </Reveal>
      </div>

      {!form.open ? (
        <Closed name={t.name} onBack={helpers.go.tournament} />
      ) : done ? (
        <Done reg={reg} onBack={helpers.go.tournament} />
      ) : (
        <div className={cx("grid gap-5 lg:gap-8", hasSide ? "lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]" : "mx-auto max-w-3xl")}>
          {hasSide && (
            <aside className="min-w-0">
              <div className="space-y-5 lg:sticky lg:top-20">
                {form.posterImage && (
                  <Reveal delay={0.1}>
                    <Poster src={form.posterImage} />
                  </Reveal>
                )}
                {form.formNote && (
                  <Reveal delay={0.16}>
                    <NoteBox text={form.formNote} />
                  </Reveal>
                )}
                {form.profileLogin && (
                  <Reveal delay={0.22}>
                    <LoginBox reg={reg} />
                  </Reveal>
                )}
              </div>
            </aside>
          )}

          {showForm && (
            <form
              noValidate
              className="sws-reg-form min-w-0 space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                reg.submit();
              }}
            >
              <Progress form={form} reg={reg} />
              {groups.map((g, i) => (
                <Stage key={g.key} n={i + 1} i={i} title={STAGE_TITLE[g.key] || g.title} colour={stageColour(i)}>
                  {g.key === "payment" && form.payment ? (
                    <>
                      <Payment pay={form.payment} reg={reg} />
                      {g.fields.length > 0 && (
                        <div className="mt-6 border-t border-dashed border-white/15 pt-6">
                          <FieldGrid fields={g.fields} reg={reg} />
                        </div>
                      )}
                    </>
                  ) : (
                    <FieldGrid fields={g.fields} reg={reg} />
                  )}
                </Stage>
              ))}

              {reg.error && (
                <div className="sws-refusal p-4 sm:p-5">
                  <div className="text-[15px] font-extrabold uppercase tracking-[0.12em]" style={{ fontFamily: F_HEAD, color: "#ff8aa3" }}>
                    <span aria-hidden>✖ </span>Couldn&rsquo;t register
                  </div>
                  <p className="mt-2 text-[16px] leading-relaxed text-white" style={{ fontFamily: F_MONO }}>
                    {reg.error}
                  </p>
                  {reg.errorId && (
                    <p className="mt-3 text-[14px] leading-relaxed text-white/80" style={{ fontFamily: F_MONO }}>
                      Error ID: <span className="select-all rounded-[3px] bg-black/50 px-1.5 py-0.5 text-white">{reg.errorId}</span> — share this with the organiser if you need help.
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-[12px] uppercase tracking-[0.3em] text-white/70" style={{ fontFamily: F_MONO }}>
                  <span style={{ color: MAG }}>✱</span> required
                </div>
                <button type="submit" disabled={submitting} aria-busy={submitting || undefined} className="sws-btn sws-btn-hot sws-submit text-[16px]" style={{ fontFamily: F_HEAD }}>
                  {submitting ? (
                    <>
                      <span className="sws-spin" aria-hidden /> Registering…
                    </>
                  ) : (
                    <>
                      Register <span aria-hidden>▶</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </Shell>
  );
};

export default Register;
