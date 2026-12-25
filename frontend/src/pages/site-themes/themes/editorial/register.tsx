import { motion, type Variants } from "framer-motion";
import type { RegController, RegField, RegForm, RegisterProps, SiteHelpers } from "../../contract";
import { placeOf, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps, type RegSectionGroup } from "../../kit";
import { ACCENT, BackLink, Caption, DrawRule, EASE, FitLines, INK, MaskText, PAPER, Page, Rise, SectionHead, pad2 } from "./parts";

/**
 * EDITORIAL — the player registration form, set as the publication's entry
 * form: numbered sections under thick rules, square-cornered fields with a
 * full ink boundary, a layout-placeholder frame (the crossed box) for the
 * photo, and the fee printed in the display cut on an ink band. Motion is
 * entrance only: the title rises, rules draw; nothing moves near the fields.
 */

const SECTION_TITLE: Record<RegSectionGroup["key"], string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "Registration fee",
};

const blockV: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay: 0.35 + i * 0.06 } }),
};

/* ── Field pieces ─────────────────────────────────────────────────────── */

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="rg-label">
    {field.label}
    {field.required && (
      <>
        <span aria-hidden className="rg-req">
          *
        </span>
        <span className="sr-only"> (required)</span>
      </>
    )}
  </label>
);

const FieldNote = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (err) {
    return (
      <p id={regNoteId(field.id)} className="rg-note rg-note-err">
        <i aria-hidden className="rg-err-mark" />
        {err}
      </p>
    );
  }
  if (field.hint) {
    return (
      <p id={regNoteId(field.id)} className="rg-note st-mute">
        {field.hint}
      </p>
    );
  }
  return null;
};

/** A layout placeholder: the crossed box a designer draws where a picture will go. */
const Placeholder = () => (
  <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden>
    <line x1="0" y1="0" x2="100" y2="125" stroke={INK} strokeOpacity="0.22" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
    <line x1="100" y1="0" x2="0" y2="125" stroke={INK} strokeOpacity="0.22" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
  </svg>
);

const PhotoField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = Boolean(reg.errors[field.id]);
  return (
    <div className="flex flex-wrap items-end gap-4 sm:gap-5">
      <div className={`rg-photo relative aspect-[4/5] w-[132px] shrink-0 overflow-hidden sm:w-[160px] ${err ? "is-err" : ""}`}>
        {picked?.previewUrl ? (
          <img src={picked.previewUrl} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <>
            <Placeholder />
            <span className="ed-mono st-mute absolute bottom-1.5 left-2 text-[10px]">4 : 5</span>
          </>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {picked && <p className="ed-mono st-mute mb-2 truncate text-[11px]">{picked.name}</p>}
        <input {...regFileProps(field, reg)} className="sr-only" />
        <label htmlFor={regDomId(field.id)} className="rg-filebtn st-fillable">
          <span className="st-fill" />
          <span aria-hidden className="text-[18px] leading-none">
            {picked ? "↺" : "+"}
          </span>
          {picked ? "Change photo" : "Add photo"}
        </label>
      </div>
    </div>
  );
};

const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = Boolean(reg.errors[field.id]);
  return (
    <div className={`rg-filebox ${err ? "is-err" : ""}`}>
      {picked ? (
        <div className="flex min-w-0 items-center gap-3">
          {picked.previewUrl ? (
            <img src={picked.previewUrl} alt="" className="h-14 w-14 shrink-0 object-cover" style={{ boxShadow: `0 0 0 2px ${INK}` }} />
          ) : (
            <span className="ed-mono flex h-14 w-14 shrink-0 items-center justify-center text-[11px]" style={{ background: INK, color: PAPER }} aria-hidden>
              File
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="ed-mono st-mute block text-[10px]">Attached</span>
            <span className="block truncate text-[16px] font-semibold">{picked.name}</span>
          </span>
        </div>
      ) : (
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative h-14 w-14 shrink-0 overflow-hidden" style={{ boxShadow: `inset 0 0 0 2px ${INK}` }} aria-hidden>
            <Placeholder />
          </span>
          <span className="ed-mono st-mute min-w-0 text-[11px]">Image or PDF</span>
        </div>
      )}
      <input {...regFileProps(field, reg)} className="sr-only" />
      <label htmlFor={regDomId(field.id)} className="rg-filebtn st-fillable shrink-0">
        <span className="st-fill" />
        {picked ? "Change" : "Upload file"}
      </label>
    </div>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = Boolean(reg.errors[field.id]);
  const span = field.wide ? "md:col-span-2" : "";

  if (field.type === "checkbox") {
    return (
      <div className={`min-w-0 ${span}`}>
        <label htmlFor={regDomId(field.id)} className={`rg-check ${err ? "is-err" : ""}`}>
          <input {...regCheckProps(field, reg)} className="rg-checkbox" />
          <span className="min-w-0">
            {field.label}
            {field.required && (
              <>
                <span aria-hidden className="rg-req">
                  *
                </span>
                <span className="sr-only"> (required)</span>
              </>
            )}
          </span>
        </label>
        <FieldNote field={field} reg={reg} />
      </div>
    );
  }

  let control;
  if (field.type === "select") {
    control = (
      <select {...regSelectProps(field, reg)} className={`rg-control rg-select ${err ? "is-err" : ""}`}>
        <option value="">{field.placeholder || "Select"}</option>
        {(field.options ?? []).map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "textarea") {
    control = <textarea {...regTextProps(field, reg)} rows={3} className={`rg-control rg-textarea ${err ? "is-err" : ""}`} />;
  } else if (field.type === "photo") {
    control = <PhotoField field={field} reg={reg} />;
  } else if (field.type === "file") {
    control = <FileField field={field} reg={reg} />;
  } else {
    control = <input {...regTextProps(field, reg)} className={`rg-control ${err ? "is-err" : ""}`} />;
  }

  return (
    <div className={`min-w-0 ${span}`}>
      <FieldLabel field={field} />
      <div className="mt-2">{control}</div>
      <FieldNote field={field} reg={reg} />
    </div>
  );
};

const Fields = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── Payment ──────────────────────────────────────────────────────────── */

const PaymentPanel = ({ form, fields, reg, n }: { form: RegForm; fields: RegField[]; reg: RegController; n: string }) => {
  const p = form.payment!;
  return (
    <div className="rg-pay">
      <div className="px-4 pb-4 pt-3 sm:px-6 sm:pb-5" style={{ background: INK, color: PAPER }}>
        <div className="flex items-baseline justify-between gap-3 text-[11px]">
          <Caption n={n} label="Registration fee" />
          <span className="ed-mono hidden sm:inline" style={{ color: "rgba(242,239,233,.72)" }}>
            Pay, then upload proof
          </span>
        </div>
        {p.fee ? (
          <div className="ed-display ed-num mt-3 break-words text-[72px] sm:text-[104px]" style={{ lineHeight: 0.82, color: ACCENT }}>
            {p.fee}
          </div>
        ) : (
          <div className="ed-sub mt-3 text-[24px] sm:text-[30px]">Pay the fee the organiser has set.</div>
        )}
      </div>

      <div className="grid gap-6 px-4 py-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-7 sm:px-6 sm:py-6">
        {p.qrImage && (
          <figure className="m-0">
            <div className="rg-qr">
              <img src={p.qrImage} alt="UPI QR code for the registration fee" className="block h-full w-full object-contain" />
            </div>
            <figcaption className="ed-mono st-mute mt-2 text-[10px]">Fig. — Scan to pay</figcaption>
            {p.qrDownloadHref && (
              <a href={p.qrDownloadHref} download="registration-qr" className="rg-link st-hover relative mt-1">
                Download QR <span className="st-arrow" aria-hidden>↓</span>
                <span className="st-hoverbar" style={{ height: 3 }} />
              </a>
            )}
          </figure>
        )}
        <div className="min-w-0">
          {p.upiId && (
            <div>
              <div className="ed-mono st-mute text-[10px]">UPI ID</div>
              <div className="mt-1.5 flex min-w-0 items-stretch" style={{ boxShadow: `inset 0 0 0 2px ${INK}` }}>
                <span className="rg-upi min-w-0 flex-1 select-all truncate px-3">{p.upiId}</span>
                <button type="button" onClick={reg.copyUpi} className="st-fillable ed-mono min-h-[48px] shrink-0 px-4 text-[11px]" style={{ background: INK, color: PAPER }} aria-live="polite">
                  {reg.copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}
          {p.payHref && (
            <a href={p.payHref} className="rg-paybtn st-fillable st-hover mt-4">
              <span className="st-fill" />
              <span>Pay with any UPI app</span>
              <span className="st-arrow" aria-hidden>
                →
              </span>
            </a>
          )}
          {p.text && <p className="rg-pre mt-4 text-[15px] leading-[1.5]">{p.text}</p>}
        </div>
      </div>

      {fields.length > 0 && (
        <div className="px-4 pb-6 sm:px-6">
          <div className="ed-hairline mb-5" />
          <Fields fields={fields} reg={reg} />
        </div>
      )}
    </div>
  );
};

/* ── Head + aside ─────────────────────────────────────────────────────── */

const Head = ({ props }: { props: RegisterProps }) => {
  const { data, helpers } = props;
  const t = data.tournament;
  return (
    <>
      <div className="pt-3 lg:pt-5">
        <BackLink label="Tournament" onClick={() => helpers.go.tournament()} />
      </div>
      <section className="pt-4 lg:pt-8">
        <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
          <Rise>
            <Caption n="Form" label="Player entry" />
          </Rise>
          <Rise delay={0.05}>
            <span className="ed-mono ed-num">Auction {helpers.formatDate(t.auctionDate)}</span>
          </Rise>
        </div>
        <FitLines text="Player registration" as="h1" max={220} delay={0.1} stagger={0.02} maxLines={2} className="mt-4 lg:mt-6" />
        <DrawRule className="ed-rule mt-5 lg:mt-7" delay={0.45} />
        <p className="ed-sub mt-4 max-w-[30ch] break-words text-[24px] lg:text-[38px]">
          <Rise delay={0.5}>{t.name}</Rise>
        </p>
      </section>
    </>
  );
};

const Particulars = ({ props }: { props: RegisterProps }) => {
  const t = props.data.tournament;
  const place = placeOf(t);
  return (
    <dl className="border-t-[3px] text-[14px]" style={{ borderColor: INK }}>
      {[
        ["Auction", props.helpers.formatDate(t.auctionDate)],
        ["Place", place],
      ]
        .filter((row) => Boolean(row[1]))
        .map(([k, v]) => (
          <div key={k} className="grid grid-cols-[96px_minmax(0,1fr)] items-baseline gap-3 border-b py-2.5" style={{ borderColor: "var(--ed-hair)" }}>
            <dt className="ed-mono st-mute text-[10px]">{k}</dt>
            <dd className="m-0 min-w-0 break-words font-semibold">{v}</dd>
          </div>
        ))}
    </dl>
  );
};

const Aside = ({ props }: { props: RegisterProps }) => {
  const { form, reg } = props;
  let i = 0;
  return (
    <div className="flex min-w-0 flex-col gap-8 lg:sticky lg:top-[112px]">
      <motion.div variants={blockV} custom={i++}>
        <Particulars props={props} />
      </motion.div>

      {form.posterImage && (
        <motion.figure className="m-0" variants={blockV} custom={i++}>
          <div className="rg-poster">
            <img src={form.posterImage} alt={`${props.data.tournament.name} poster`} className="mx-auto block h-auto max-h-[56vh] w-full object-contain lg:max-h-[64vh]" />
          </div>
          <figcaption className="ed-mono st-mute mt-2 text-[10px]">Fig. 1 — The organiser's poster</figcaption>
        </motion.figure>
      )}

      {form.formNote && (
        <motion.div variants={blockV} custom={i++}>
          <SectionHead n="!" label="Before you register" delay={0.5} />
          <p className="rg-pre mt-3 text-[15px] leading-[1.55]">{form.formNote}</p>
        </motion.div>
      )}

      {form.profileLogin && (
        <motion.div variants={blockV} custom={i++} className="p-4 sm:p-5" style={{ boxShadow: `inset 0 0 0 3px ${INK}` }}>
          <div className="ed-sub text-[22px]">Have a CricBid profile?</div>
          <p className="st-mute mt-1.5 text-[14px] leading-[1.45]">Log in to fill this in from your profile. You can still change anything before you send it.</p>
          <button type="button" onClick={reg.openProfileLogin} className="rg-filebtn st-fillable mt-4 w-full justify-between sm:w-auto">
            <span className="st-fill" />
            Log in to fill this in
            <span aria-hidden>→</span>
          </button>
        </motion.div>
      )}
    </div>
  );
};

/* ── States ───────────────────────────────────────────────────────────── */

const Done = ({ reg, helpers, motionOn }: { reg: RegController; helpers: SiteHelpers; motionOn: boolean }) => {
  const who = reg.registeredAs;
  return (
    <motion.section className="pt-2" initial={motionOn ? "hidden" : false} animate="show" aria-live="polite">
      <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
        <Rise>
          <Caption n="✓" label="Entry received" />
        </Rise>
        {who?.serial != null && (
          <Rise delay={0.05}>
            <span className="ed-mono ed-num">Registration #{who.serial}</span>
          </Rise>
        )}
      </div>
      <div className="ed-display mt-4" style={{ fontSize: "clamp(56px, 14vw, 200px)" }}>
        <MaskText text="REGISTERED" by="letter" delay={0.1} stagger={0.035} />
        <Rise delay={0.5}>
          <span style={{ color: ACCENT }}>.</span>
        </Rise>
      </div>
      <DrawRule className="ed-rule mt-4" delay={0.45} />

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-x-6">
        <div className="min-w-0 lg:col-span-7">
          <div className="ed-mono st-mute text-[10px] lg:text-[11px]">Player</div>
          <p className="ed-sub mt-2 break-words text-[30px] lg:text-[48px]">
            <Rise delay={0.55}>{who?.name ?? ""}</Rise>
          </p>
          <div className="mt-6 p-4 sm:p-5" style={{ boxShadow: `inset 0 0 0 3px ${INK}` }}>
            <p className="text-[17px] font-semibold leading-[1.45]">
              Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
            </p>
          </div>
          <div className="mt-6">
            <BackLink label="Back to the tournament" onClick={() => helpers.go.tournament()} />
          </div>
        </div>
        {who?.serial != null && (
          <div className="relative min-w-0 overflow-hidden lg:col-span-5" style={{ color: INK }}>
            <motion.div
              className="absolute inset-0"
              style={{ background: ACCENT, transformOrigin: "0% 100%" }}
              variants={{ hidden: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 0.7, ease: EASE, delay: 0.6 } } }}
            />
            <div className="relative p-4 sm:p-6">
              <Caption n="No." label="Registration" nColour={INK} className="text-[11px]" />
              <div className="ed-display ed-num mt-3 break-words" style={{ fontSize: "clamp(96px, 26vw, 220px)", lineHeight: 0.8 }}>
                <Rise delay={0.8}>{pad2(who.serial)}</Rise>
              </div>
              <div className="mt-4 border-t-[3px] pt-2 ed-mono text-[10px]" style={{ borderColor: INK }}>
                Quote this number to the organiser
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
};

const Closed = ({ props }: { props: RegisterProps }) => {
  const { data, helpers, motionOn } = props;
  return (
    <motion.section className="pt-2" initial={motionOn ? "hidden" : false} animate="show">
      <div className="relative inline-block max-w-full">
        <div className="ed-display" style={{ fontSize: "clamp(64px, 16vw, 220px)", color: "rgba(13,13,13,.45)" }}>
          <MaskText text="CLOSED" by="letter" delay={0.1} stagger={0.04} />
        </div>
        <DrawRule className="st-strike" delay={0.5} />
      </div>
      <p className="ed-sub mt-5 max-w-[30ch] break-words text-[24px] lg:text-[36px]">Registration for {data.tournament.name} is closed.</p>
      <p className="st-mute mt-3 max-w-[52ch] text-[15px] leading-[1.5]">The organiser is no longer taking entries. The tournament page has the teams, the players and the auction.</p>
      <button
        type="button"
        onClick={() => helpers.go.tournament()}
        className="st-fillable st-fill-accent st-hover mt-8 flex min-h-[72px] w-full items-center justify-between gap-4 px-4 text-left sm:w-auto sm:min-w-[420px] lg:px-6"
        style={{ background: INK, color: PAPER }}
      >
        <span className="st-fill" />
        <span className="ed-display text-[34px] lg:text-[44px]" style={{ lineHeight: 0.9 }}>
          Back to the tournament
        </span>
        <span className="st-arrow ed-display text-[34px] lg:text-[44px]" aria-hidden>
          →
        </span>
      </button>
    </motion.section>
  );
};

/* ── Page ─────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { form, reg, helpers, motionOn } = props;

  if (!form.open) {
    return (
      <Page props={props} active="tournaments">
        <div className="pt-3 lg:pt-5">
          <BackLink label="Tournament" onClick={() => helpers.go.tournament()} />
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-4 text-[11px] lg:mt-8 lg:text-[12px]">
          <h1 className="m-0 text-[inherit] font-[inherit]">
            <Caption n="Form" label="Player registration" />
          </h1>
          <span className="ed-mono ed-num">Auction {helpers.formatDate(props.data.tournament.auctionDate)}</span>
        </div>
        <DrawRule className="ed-rule mt-2" delay={0.05} />
        <div className="mt-8 lg:mt-12">
          <Closed props={props} />
        </div>
      </Page>
    );
  }

  if (reg.status === "done") {
    return (
      <Page props={props} active="tournaments">
        <div className="pt-6 lg:pt-10">
          <Done reg={reg} helpers={helpers} motionOn={motionOn} />
        </div>
      </Page>
    );
  }

  const groups = regSections(form);
  const progress = regProgress(form, reg);
  const busy = reg.status === "submitting";

  return (
    <Page props={props} active="tournaments">
      <Head props={props} />

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-x-6">
        <aside className="min-w-0 lg:col-span-4" aria-label="About this tournament">
          <Aside props={props} />
        </aside>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            reg.submit();
          }}
          className="rg-form min-w-0 lg:col-span-7 lg:col-start-6"
          aria-label="Player registration form"
        >
          <motion.p variants={blockV} custom={0} className="ed-mono st-mute mb-8 text-[11px]">
            Fields marked <span style={{ color: INK }}>*</span> are required
          </motion.p>

          {groups.map((g, gi) => {
            const n = pad2(gi + 1);
            return (
              <motion.section key={g.key} variants={blockV} custom={gi + 1} className="mb-12 lg:mb-14" aria-labelledby={`rg-sec-${g.key}`}>
                {g.key === "payment" && form.payment ? (
                  <>
                    <h2 id={`rg-sec-${g.key}`} className="sr-only">
                      {SECTION_TITLE[g.key]}
                    </h2>
                    <PaymentPanel form={form} fields={g.fields} reg={reg} n={n} />
                  </>
                ) : (
                  <>
                    <h2 id={`rg-sec-${g.key}`} className="sr-only">
                      {SECTION_TITLE[g.key] ?? g.title}
                    </h2>
                    <SectionHead n={n} label={SECTION_TITLE[g.key] ?? g.title} note={`${g.fields.length} ${g.fields.length === 1 ? "field" : "fields"}`} delay={0.4} />
                    <div className="mt-6">
                      <Fields fields={g.fields} reg={reg} />
                    </div>
                  </>
                )}
              </motion.section>
            );
          })}

          <motion.div variants={blockV} custom={groups.length + 1}>
            {reg.error && (
              <div className="rg-refusal mb-6">
                <div className="ed-mono text-[11px]" style={{ color: "var(--rg-err)" }}>
                  Not registered
                </div>
                <p className="mt-1.5 text-[17px] font-semibold leading-[1.4]">{reg.error}</p>
                {reg.errorId && (
                  <p className="st-mute mt-3 text-[14px] leading-[1.5]">
                    Error ID: <span className="rg-errid">{reg.errorId}</span> — share this with the organiser if you need help.
                  </p>
                )}
              </div>
            )}

            <div className="mb-3 flex items-baseline justify-between gap-4 text-[11px]">
              <Caption n={pad2(groups.length + 1)} label="Send" />
              <span className="ed-mono ed-num st-mute">
                Required {progress.done}/{progress.total}
              </span>
            </div>
            <div className="st-bar mb-4 h-[6px]">
              <i style={{ background: INK, transform: `scaleX(${progress.share})`, transition: "transform .5s cubic-bezier(.16,1,.3,1)" }} />
            </div>

            <button
              type="submit"
              disabled={busy}
              aria-busy={busy || undefined}
              className="rg-submit st-fillable st-fill-accent st-hover"
            >
              <span className="st-fill" />
              <span className="ed-display text-[48px] sm:text-[64px] lg:text-[80px]" style={{ lineHeight: 0.84 }}>
                {busy ? "Sending…" : "Register"}
              </span>
              <span className="st-arrow ed-display text-[44px] sm:text-[60px] lg:text-[72px]" style={{ lineHeight: 0.84 }} aria-hidden>
                →
              </span>
              {busy && <span className={`rg-busy ${motionOn ? "is-moving" : ""}`} aria-hidden />}
            </button>
            <p className="st-mute mt-3 text-[13px] leading-[1.45]">Check your details once before you send. The organiser sees exactly what you enter here.</p>
          </motion.div>
        </form>
      </div>
    </Page>
  );
};

export default Register;
