import type { CSSProperties, ReactNode } from "react";
import { motion } from "framer-motion";
import type { RegController, RegField, RegForm, RegisterProps } from "../../contract";
import { type RegSectionGroup, placeOf, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps } from "../../kit";
import { BackLink, Bar, EASE_OUT, Halo, ICON, Icon, Ring, Rise, Shell, Wash, pad2, useMotionOn } from "./ui";

/**
 * AURORA — the player registration form. The same night sky and frosted
 * glass as the other pages, but quieter: every section is a calm glass
 * plate, controls are dark wells with a bright, readable edge, and the only
 * motion is a single gentle rise on arrival (nothing moves near the inputs).
 * A completed registration draws the aurora ring closed around a tick.
 */

const I = {
  ...ICON,
  check: "M5 12.5l4.5 4.5L19 7",
  chevron: "M6 9l6 6 6-6",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  file: "M14 3H6v18h12V7zM14 3v4h4",
  upload: "M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4",
  copy: "M9 9h11v11H9zM15 9V4H4v11h5",
  download: "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14",
  alert: "M12 8.5v4.5M12 16.4v.1M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  lock: "M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.6v.1",
};

/* ── Field pieces ─────────────────────────────────────────────────────── */

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="aur-reg-label">
    {field.label}
    {field.required && (
      <>
        <span className="aur-reg-req" aria-hidden>
          *
        </span>
        <span className="sr-only"> (required)</span>
      </>
    )}
  </label>
);

const FieldNote = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p id={regNoteId(field.id)} className={`aur-reg-note ${err ? "is-error" : ""}`}>
      {err ? (
        <>
          <Icon d={I.alert} size={15} className="mt-[2px] shrink-0" />
          <span>{err}</span>
        </>
      ) : (
        field.hint
      )}
    </p>
  );
};

const PhotoControl = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const bad = !!reg.errors[field.id];
  return (
    <div className="flex items-center gap-4 sm:gap-5">
      <div className={`aur-reg-portrait ${bad ? "is-error" : ""}`}>
        {picked?.previewUrl ? (
          <img src={picked.previewUrl} alt="Your chosen photo" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <div className="absolute inset-0" style={{ background: "radial-gradient(70% 55% at 25% 20%, rgba(94,234,212,0.22), transparent 70%), radial-gradient(70% 60% at 85% 85%, rgba(139,92,246,0.3), transparent 70%)" }} />
            <div className="absolute rounded-full border border-white/15" style={{ width: "64%", aspectRatio: "1" }} />
            <Icon d={ICON.user} size={34} className="relative text-white/55" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <input {...regFileProps(field, reg)} className="sr-only aur-reg-file-input" />
        <label htmlFor={regDomId(field.id)} className={`aur-reg-pick ${picked ? "" : "is-primary"}`}>
          <Icon d={I.camera} size={18} />
          {picked ? "Change photo" : "Add photo"}
        </label>
        {picked ? (
          <p className="aus-ink3 mt-2 truncate text-[13px]" title={picked.name}>
            {picked.name}
          </p>
        ) : (
          <p className="aus-ink3 mt-2 text-[13px] leading-snug">JPG or PNG from your phone</p>
        )}
      </div>
    </div>
  );
};

const FileControl = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const bad = !!reg.errors[field.id];
  if (!picked)
    return (
      <>
        <input {...regFileProps(field, reg)} className="sr-only aur-reg-file-input" />
        <label htmlFor={regDomId(field.id)} className={`aur-reg-drop ${bad ? "is-error" : ""}`}>
          <span className="aur-reg-drop-icon">
            <Icon d={I.upload} size={20} />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold text-white">Choose a file</span>
            <span className="aus-ink3 block text-[13px]">Image or PDF</span>
          </span>
        </label>
      </>
    );
  return (
    <div className={`aur-reg-picked ${bad ? "is-error" : ""}`}>
      <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-white/15 bg-white/[0.06]">
        {picked.previewUrl ? <img src={picked.previewUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Icon d={I.file} size={22} className="text-white/70" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-white" title={picked.name}>
          {picked.name}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#99f6e4]">
          <Icon d={I.check} size={14} /> Attached
        </span>
      </span>
      <input {...regFileProps(field, reg)} className="sr-only aur-reg-file-input" />
      <label htmlFor={regDomId(field.id)} className="aur-reg-pick shrink-0">
        Change
      </label>
    </div>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const bad = !!reg.errors[field.id];
  const span = field.wide ? "md:col-span-2" : "";

  if (field.type === "checkbox") {
    return (
      <div className={`min-w-0 ${span}`}>
        <label htmlFor={regDomId(field.id)} className={`aur-reg-check ${bad ? "is-error" : ""}`}>
          <input {...regCheckProps(field, reg)} className="aur-reg-box" />
          <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-white">
            {field.label}
            {field.required && (
              <>
                <span className="aur-reg-req" aria-hidden>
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

  let control: ReactNode;
  if (field.type === "select") {
    control = (
      <div className="relative">
        <select {...regSelectProps(field, reg)} className={`aur-reg-input aur-reg-select ${String(reg.values[field.id] ?? "") === "" ? "is-empty" : ""}`}>
          <option value="">{field.placeholder || "Select"}</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <Icon d={I.chevron} size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/70" />
      </div>
    );
  } else if (field.type === "textarea") {
    control = <textarea {...regTextProps(field, reg)} rows={3} className="aur-reg-input aur-reg-area" />;
  } else if (field.type === "photo") {
    control = <PhotoControl field={field} reg={reg} />;
  } else if (field.type === "file") {
    control = <FileControl field={field} reg={reg} />;
  } else {
    control = <input {...regTextProps(field, reg)} className="aur-reg-input" />;
  }

  return (
    <div className={`min-w-0 ${span}`}>
      <FieldLabel field={field} />
      <div className="mt-2">{control}</div>
      <FieldNote field={field} reg={reg} />
    </div>
  );
};

const FieldGrid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid grid-cols-1 gap-x-4 gap-y-6 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── Sections ─────────────────────────────────────────────────────────── */

const SectionTitle = ({ n, title, aside }: { n: number; title: string; aside?: ReactNode }) => (
  <div className="mb-6 flex items-center gap-3 sm:gap-4">
    <span className="aur-reg-num">{pad2(n)}</span>
    <h2 className="aur-display min-w-0 text-[21px] font-light leading-tight tracking-[-0.02em] sm:text-[24px]">{title}</h2>
    <div className="aur-hairline min-w-[16px] flex-1" />
    {aside}
  </div>
);

const Plate = ({ children, i, className = "", style }: { children: ReactNode; i: number; className?: string; style?: CSSProperties }) => (
  <Rise i={i}>
    <section className={`aur-reg-plate relative overflow-hidden p-5 sm:p-7 ${className}`} style={style}>
      {children}
    </section>
  </Rise>
);

const PaymentPanel = ({ n, form, fields, reg, i }: { n: number; form: RegForm; fields: RegField[]; reg: RegController; i: number }) => {
  const pay = form.payment!;
  return (
    <Plate i={i} className="aur-reg-pay">
      <Wash />
      <div className="relative">
        <SectionTitle n={n} title="Registration fee" />
        <div className={`grid gap-6 ${pay.qrImage ? "md:grid-cols-[auto_minmax(0,1fr)] md:gap-8" : ""}`}>
          {pay.qrImage && (
            <div className="flex flex-col items-center gap-3 md:items-start">
              <div className="aur-reg-qr">
                <img src={pay.qrImage} alt="UPI QR code for the registration fee" className="h-full w-full object-contain" />
              </div>
              {pay.qrDownloadHref && (
                <a href={pay.qrDownloadHref} download className="aus-link aur-reg-a">
                  <Icon d={I.download} size={16} /> Download QR
                </a>
              )}
            </div>
          )}
          <div className="min-w-0">
            {pay.fee && (
              <div>
                <div className="aur-eyebrow">Fee</div>
                <div className="aur-num mt-1 text-[48px] font-light leading-none tracking-[-0.04em] sm:text-[60px]">{pay.fee}</div>
              </div>
            )}
            {pay.upiId && (
              <div className={pay.fee ? "mt-6" : ""}>
                <div className="aur-eyebrow">UPI ID</div>
                <div className="mt-2 flex min-w-0 items-center gap-2">
                  <code className="aur-reg-upi min-w-0 flex-1 truncate" title={pay.upiId}>
                    {pay.upiId}
                  </code>
                  <button type="button" onClick={reg.copyUpi} className={`aur-reg-copy ${reg.copied ? "is-done" : ""}`} aria-live="polite">
                    <Icon d={reg.copied ? I.check : I.copy} size={16} />
                    {reg.copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            )}
            {pay.payHref && (
              <a href={pay.payHref} className="aus-btn aus-btn-ghost aur-reg-a aur-reg-paybtn mt-5 w-full sm:w-auto">
                Pay with any UPI app <Icon d={ICON.arrowR} className="aus-arrow" />
              </a>
            )}
            {pay.text && <p className="aus-ink2 mt-5 whitespace-pre-wrap text-[15px] leading-relaxed">{pay.text}</p>}
          </div>
        </div>
        {fields.length > 0 && (
          <>
            <div className="aur-hairline my-7" />
            <FieldGrid fields={fields} reg={reg} />
          </>
        )}
      </div>
    </Plate>
  );
};

/* ── States ───────────────────────────────────────────────────────────── */

const Sparks = () => {
  const on = useMotionOn();
  if (!on) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        const d = 120 + (k % 3) * 26;
        const c = ["#5eead4", "#a78bfa", "#f9a8d4"][k % 3];
        return (
          <motion.span
            key={k}
            className="absolute h-1.5 w-1.5 rounded-full"
            style={{ background: c, boxShadow: `0 0 10px ${c}`, left: -3, top: -3 }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: [0, 1, 0], scale: 1 }}
            transition={{ duration: 1.8, delay: 1.1 + (k % 4) * 0.05, ease: EASE_OUT }}
          />
        );
      })}
    </div>
  );
};

const Done = ({ props }: { props: RegisterProps }) => {
  const { reg, data, helpers } = props;
  const who = reg.registeredAs;
  return (
    <Rise>
      <section className="aur-glass relative mx-auto max-w-[760px] overflow-hidden px-5 py-12 text-center sm:px-12 sm:py-16" style={{ borderRadius: 34 }}>
        <Wash tint="#5eead4" strength={0.18} />
        <div className="relative flex flex-col items-center">
          <div className="relative">
            <Halo className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: 360, height: 360 }} />
            <Sparks />
            <Ring value={1} size={156} stroke={5}>
              <Icon d={I.check} size={54} className="text-[#ccfbf1] drop-shadow-[0_0_14px_rgba(94,234,212,0.8)]" />
            </Ring>
          </div>
          <div className="aur-eyebrow mt-8" style={{ color: "#99f6e4" }}>
            You're registered
          </div>
          <h1 className="aur-display mt-3 max-w-full break-words text-[clamp(32px,7vw,56px)] font-extralight leading-[1.02] tracking-[-0.04em]">{who?.name ?? "Registered"}</h1>
          <p className="aus-ink2 mt-3 max-w-full break-words text-[15px]">for {data.tournament.name}</p>
          {who?.serial != null && (
            <div className="mt-7 inline-flex items-baseline gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5">
              <span className="aur-eyebrow" style={{ letterSpacing: "0.18em" }}>
                Registration #
              </span>
              <span className="aur-num text-[26px] font-semibold leading-none tracking-[-0.02em] text-white">{who.serial}</span>
            </div>
          )}
          <p className="mx-auto mt-8 max-w-[46ch] text-[15.5px] leading-relaxed text-white/85">
            Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
          </p>
          <button type="button" onClick={() => helpers.go.tournament(data.tournament._id)} className="aus-btn aus-btn-ghost mt-9">
            <Icon d={ICON.arrowL} className="aus-arrow" /> Back to the tournament
          </button>
        </div>
      </section>
    </Rise>
  );
};

const Closed = ({ props }: { props: RegisterProps }) => {
  const { data, helpers } = props;
  return (
    <Rise>
      <section className="aur-glass relative mx-auto flex min-h-[420px] max-w-[760px] flex-col items-center justify-center overflow-hidden px-6 py-16 text-center" style={{ borderRadius: 34 }}>
        <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
          <Halo className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: 150, height: 150 }} />
          <Icon d={I.lock} size={24} className="relative text-white/80" />
        </span>
        <div className="aur-eyebrow relative mt-6">Registration closed</div>
        <h1 className="aur-display relative mt-3 max-w-full break-words text-[clamp(28px,5vw,44px)] font-extralight leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
          Registration for {data.tournament.name} is closed
        </h1>
        <p className="aus-ink2 relative mt-4 max-w-[42ch] text-[15px] leading-relaxed">The organiser is no longer taking new players. You can still follow the tournament and its auction.</p>
        <button type="button" onClick={() => helpers.go.tournament(data.tournament._id)} className="aus-btn aus-btn-primary relative mt-8">
          Back to the tournament <Icon d={ICON.arrowR} className="aus-arrow" />
        </button>
      </section>
    </Rise>
  );
};

/* ── Page ─────────────────────────────────────────────────────────────── */

const Heading = ({ props }: { props: RegisterProps }) => {
  const { data, helpers } = props;
  const t = data.tournament;
  const place = placeOf(t);
  return (
    <div className="min-w-0">
      <Rise>
        <div className="aur-eyebrow">Player registration</div>
      </Rise>
      <Rise i={1}>
        <h1 className="aur-display mt-3 break-words text-[clamp(34px,6vw,76px)] font-extralight leading-[1] tracking-[-0.04em] [text-wrap:balance] sm:mt-4">{t.name}</h1>
      </Rise>
      {(t.auctionDate || place) && (
        <Rise i={2}>
          <div className="mt-5 flex flex-wrap gap-2">
            {t.auctionDate && (
              <span className="aur-chip">
                <Icon d={ICON.cal} size={13} /> Auction {helpers.formatDate(t.auctionDate)}
              </span>
            )}
            {place && (
              <span className="aur-chip max-w-full">
                <Icon d={ICON.pin} size={13} className="shrink-0" /> <span className="truncate">{place}</span>
              </span>
            )}
          </div>
        </Rise>
      )}
    </div>
  );
};

const Register = (props: RegisterProps) => {
  const { form, reg, helpers, data } = props;
  const shellProps = { ...props, selectedPlayer: null };
  const done = reg.status === "done";

  if (!form.open || done) {
    return (
      <Shell props={shellProps} active={null} tint={done ? "#5eead4" : null}>
        <BackLink label="Back to tournament" onClick={() => helpers.go.tournament(data.tournament._id)} />
        {done ? <Done props={props} /> : <Closed props={props} />}
      </Shell>
    );
  }

  const groups = regSections(form);
  const hasAside = !!form.posterImage || !!form.formNote;
  const prog = regProgress(form, reg);
  const submitting = reg.status === "submitting";
  let k = 2;

  const sections = groups.map((g: RegSectionGroup, idx) => {
    const n = idx + 1;
    if (g.key === "payment" && form.payment) return <PaymentPanel key={g.key} n={n} form={form} fields={g.fields} reg={reg} i={k++} />;
    return (
      <Plate key={g.key} i={k++}>
        <SectionTitle n={n} title={g.title} />
        <FieldGrid fields={g.fields} reg={reg} />
      </Plate>
    );
  });

  return (
    <Shell props={shellProps} active={null}>
      <div className={`mx-auto w-full ${hasAside ? "max-w-[1180px]" : "max-w-[820px]"}`}>
        <BackLink label="Back to tournament" onClick={() => helpers.go.tournament(data.tournament._id)} />
        <Heading props={props} />

        <div className={`mt-8 grid gap-6 sm:mt-10 lg:gap-10 ${hasAside ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : ""}`}>
          {hasAside && (
            <aside className="flex min-w-0 flex-col gap-4">
              {form.posterImage && (
                <Rise i={2}>
                  <div className="aur-reg-poster">
                    <img src={form.posterImage} alt={`Poster for ${data.tournament.name}`} className="mx-auto block h-auto max-h-[60vh] w-auto max-w-full object-contain lg:max-h-[72vh]" />
                  </div>
                </Rise>
              )}
              {form.formNote && (
                <Rise i={3}>
                  <div className="aur-reg-plate relative overflow-hidden p-5 sm:p-6">
                    <div className="flex items-center gap-2.5">
                      <Icon d={I.info} size={18} className="text-[#99f6e4]" />
                      <h2 className="aur-display text-[17px] font-semibold tracking-[-0.01em]">Before you register</h2>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white/85">{form.formNote}</p>
                  </div>
                </Rise>
              )}
            </aside>
          )}

          <form noValidate onSubmit={(e) => { e.preventDefault(); reg.submit(); }} className={`aur-reg-form flex min-w-0 flex-col gap-4 sm:gap-5 ${hasAside ? "" : "w-full"}`}>
            {form.profileLogin && (
              <Rise i={2}>
                <div className="aur-reg-login">
                  <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] sm:inline-flex">
                    <Icon d={ICON.user} size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold text-white">Have a CricBid profile?</div>
                    <div className="aus-ink2 text-[13.5px]">Log in to fill this in</div>
                  </div>
                  <button type="button" onClick={reg.openProfileLogin} className="aus-btn aus-btn-ghost shrink-0" style={{ minHeight: 44, padding: "0 18px" }}>
                    Log in
                  </button>
                </div>
              </Rise>
            )}

            <Rise i={2}>
              <div className="flex items-center gap-4 px-1">
                <div className="min-w-0 flex-1">
                  <Bar value={prog.share} delay={0.2} />
                </div>
                <span className="aus-ink2 shrink-0 text-[13px] font-semibold">
                  <span className="aur-num text-white">{prog.done}</span> of <span className="aur-num">{prog.total}</span> required
                </span>
              </div>
            </Rise>

            {sections}

            <Rise i={k++}>
              <div className="flex flex-col gap-4 pt-2">
                {reg.error && (
                  <div className="aur-reg-refusal">
                    <Icon d={I.alert} size={20} className="mt-0.5 shrink-0 text-[#fda4af]" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold leading-snug text-white">{reg.error}</p>
                      {reg.errorId && (
                        <p className="mt-2 text-[13.5px] leading-relaxed text-white/80">
                          Error ID: <code className="aur-reg-errid">{reg.errorId}</code> — share this with the organiser if you need help.
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="aus-ink3 text-[13px] sm:order-1">
                    <span className="aur-reg-req ml-0 mr-1" aria-hidden>
                      *
                    </span>
                    marks a required field
                  </p>
                  <button type="submit" disabled={submitting} className="aus-btn aus-btn-primary aur-reg-submit sm:order-2" aria-busy={submitting || undefined}>
                    {submitting ? (
                      <>
                        <span className="aur-reg-spin" aria-hidden /> Registering…
                      </>
                    ) : (
                      <>
                        Register <Icon d={ICON.arrowR} className="aus-arrow" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </Rise>
          </form>
        </div>
      </div>
    </Shell>
  );
};

export default Register;
