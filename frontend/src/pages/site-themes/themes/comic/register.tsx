import { motion, type Variants } from "framer-motion";
import type { RegController, RegField, RegPayment, RegSection, RegisterProps } from "../../contract";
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
  type RegSectionGroup,
} from "../../kit";
import { CYAN, INK, InkBar, LIME, PINK, RED, Shell, YELLOW, pageStagger, spring, tapSink } from "./components";
import { ActionLines, Burst, Rays, Speech, nameScale } from "./parts";

/**
 * COMIC — the player registration form as the mail-in coupon at the back of a comic book:
 * numbered panels with a coloured title strip, ink-boxed fields with hard shadows, a big red
 * "Sign me up!" button and a KA-CHING splash when it lands. The decoration stays in the
 * strips, the heading and the done/closed splashes; the fields themselves are plain, high
 * contrast and never move once the page has popped in.
 */

const ERR = "#b3130a";

/** Panels slide up rather than the 0.6 pop used elsewhere: a form should land, not bounce. */
const formPop: Variants = {
  hidden: { opacity: 0, y: 26, rotate: -0.6 },
  show: { opacity: 1, y: 0, rotate: 0, transition: { type: "spring", stiffness: 380, damping: 26 } },
};

const SECTION_VOICE: Record<RegSection, { title: string; fill: string }> = {
  about: { title: "Your origin story", fill: YELLOW },
  cricket: { title: "Your superpowers", fill: CYAN },
  extra: { title: "Bonus round", fill: PINK },
  payment: { title: "The entry fee", fill: LIME },
};

/* ── Field pieces ─────────────────────────────────────────────────────── */

const Req = ({ on }: { on: boolean }) =>
  on ? (
    <>
      <span aria-hidden className="cm-sfx ml-1 text-[20px] leading-none" style={{ color: ERR }}>
        *
      </span>
      <span className="sr-only"> (required)</span>
    </>
  ) : null;

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="cm-cap mb-2 block text-[16px] leading-snug" style={{ overflowWrap: "anywhere" }}>
    {field.label}
    <Req on={field.required} />
  </label>
);

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id] || "";
  if (!err && !field.hint) return null;
  return err ? (
    <p id={regNoteId(field.id)} className="cm-cap mt-2 flex items-start gap-2 text-[15px] leading-snug" style={{ color: ERR }}>
      <span aria-hidden className="cm-sfx mt-px inline-flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-2 border-[#111] text-[14px] leading-none text-white" style={{ background: RED }}>
        !
      </span>
      <span className="min-w-0" style={{ overflowWrap: "anywhere" }}>
        {err}
      </span>
    </p>
  ) : (
    <p id={regNoteId(field.id)} className="mt-2 text-[14px] font-normal italic leading-snug text-[#3a3a3a]" style={{ overflowWrap: "anywhere" }}>
      {field.hint}
    </p>
  );
};

const Chevron = () => (
  <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-3 top-1/2 h-6 w-6 -translate-y-1/2" aria-hidden>
    <path d="M5 8 L12 16 L19 8" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** An empty portrait frame: halftone, a "?" where the face goes. */
const EmptyFrame = ({ label }: { label: string }) => (
  <div className="cm-photo relative flex h-[150px] w-[120px] shrink-0 items-center justify-center" style={{ background: CYAN, boxShadow: `4px 4px 0 ${INK}` }} aria-hidden>
    <div className="cm-dots absolute inset-0" />
    <svg viewBox="0 0 60 75" className="absolute bottom-0 h-[78%] w-auto opacity-35">
      <circle cx="30" cy="24" r="13" fill={INK} />
      <path d="M4 75 C6 50 18 42 30 42 C42 42 54 50 56 75 Z" fill={INK} />
    </svg>
    <span className="cm-sfx cm-stroke-sm relative text-[38px] leading-none text-white">?</span>
    <span className="sr-only">{label}</span>
  </div>
);

const FileIcon = ({ name }: { name: string }) => {
  const ext = (name.split(".").pop() || "file").slice(0, 4).toUpperCase();
  return (
    <div className="cm-panel-sm flex h-[64px] w-[54px] shrink-0 items-end justify-center bg-white pb-1.5" aria-hidden>
      <div className="cm-hatch absolute inset-x-0 top-0 h-3 border-b-2 border-[#111]" />
      <span className="cm-sfx relative text-[15px] leading-none">{ext}</span>
    </div>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  const wide = field.wide ? "md:col-span-2" : "";
  const id = regDomId(field.id);

  if (field.type === "checkbox") {
    return (
      <div className={`min-w-0 ${wide}`}>
        <label
          htmlFor={id}
          className={`cm-check flex min-h-[56px] cursor-pointer items-start gap-3 border-[3px] p-3 ${err ? "is-err" : ""}`}
        >
          <input {...regCheckProps(field, reg)} className="cm-check-input sr-only" />
          <span className="cm-check-box mt-0.5" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-5 w-5">
              <path d="M4 12.5 L10 18 L20 5.5" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="cm-cap min-w-0 text-[16px] leading-snug" style={{ overflowWrap: "anywhere" }}>
            {field.label}
            <Req on={field.required} />
          </span>
        </label>
        <Note field={field} reg={reg} />
      </div>
    );
  }

  if (field.type === "photo" || field.type === "file") {
    const picked = reg.files[field.id];
    const photo = field.type === "photo";
    return (
      <div className={`min-w-0 ${wide}`}>
        <FieldLabel field={field} />
        <div className={`cm-drop flex min-w-0 items-center gap-4 border-[3px] border-dashed p-3 sm:p-4 ${err ? "is-err" : ""}`}>
          {photo ? (
            picked?.previewUrl ? (
              <div className="cm-photo h-[150px] w-[120px] shrink-0" style={{ boxShadow: `4px 4px 0 ${INK}` }}>
                <img src={picked.previewUrl} alt="Your chosen photo" className="h-full w-full object-cover" />
              </div>
            ) : (
              <EmptyFrame label="No photo yet" />
            )
          ) : picked ? (
            picked.previewUrl ? (
              <div className="cm-panel-sm h-[64px] w-[64px] shrink-0 bg-white">
                <img src={picked.previewUrl} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <FileIcon name={picked.name} />
            )
          ) : null}
          <div className="min-w-0 flex-1">
            <input {...regFileProps(field, reg)} className="sr-only" />
            <label htmlFor={id} className="cm-filebtn cm-sfx inline-flex min-h-[48px] items-center gap-2 px-4 text-[20px] leading-none">
              <span aria-hidden className="text-[22px]">{picked ? "↺" : "+"}</span>
              {picked ? (photo ? "Change photo" : "Change") : photo ? "Add photo" : "Upload file"}
            </label>
            {picked ? (
              <div className="cm-cap mt-2 truncate text-[14px] text-[#333]" title={picked.name}>
                {picked.name}
              </div>
            ) : (
              <div className="mt-2 text-[14px] italic text-[#3a3a3a]">{photo ? "From your gallery or camera." : "A photo or a PDF."}</div>
            )}
          </div>
        </div>
        <Note field={field} reg={reg} />
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div className={`min-w-0 ${wide}`}>
        <FieldLabel field={field} />
        <div className="relative">
          <select {...regSelectProps(field, reg)} className="cm-ctl cm-ctl-select">
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <Chevron />
        </div>
        <Note field={field} reg={reg} />
      </div>
    );
  }

  return (
    <div className={`min-w-0 ${wide}`}>
      <FieldLabel field={field} />
      {field.type === "textarea" ? <textarea {...regTextProps(field, reg)} rows={3} className="cm-ctl" /> : <input {...regTextProps(field, reg)} className="cm-ctl" />}
      <Note field={field} reg={reg} />
    </div>
  );
};

/* ── Sections ─────────────────────────────────────────────────────────── */

const SectionHead = ({ g, n }: { g: RegSectionGroup; n: number }) => {
  const v = SECTION_VOICE[g.key];
  return (
    <div className="relative flex items-center gap-3 border-b-4 border-[#111] px-3 py-2.5 sm:px-5" style={{ background: v.fill }}>
      <div className="cm-dots cm-fade-br absolute inset-0" />
      <Burst fill="#fff" spikes={10} seed={n * 13 + 5} inner={0.72} strokeWidth={3} shadow={INK} className="h-[46px] w-[46px] shrink-0" style={{ transform: "rotate(-8deg)" }}>
        <span className="cm-sfx text-[22px] leading-none">{n}</span>
      </Burst>
      <div className="relative min-w-0">
        <h2 id={`reg-sec-${g.key}`} className="cm-sfx text-[26px] leading-none sm:text-[32px]">
          {v.title}
        </h2>
        <div className="cm-cap text-[13px] uppercase tracking-wide">{g.title}</div>
      </div>
    </div>
  );
};

const FieldGrid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid gap-x-6 gap-y-6 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

const PaymentBody = ({ pay, reg }: { pay: RegPayment; reg: RegController }) => (
  <div className="grid gap-6">
    {pay.fee && (
      <div className="cm-panel-sm max-w-full justify-self-start px-4 py-2" style={{ background: YELLOW, transform: "rotate(-1.5deg)" }}>
        <div className="cm-dots-soft cm-fade-br absolute inset-0" />
        <div className="cm-cap relative text-[12px] uppercase tracking-wider">Entry fee</div>
        <div className="cm-sfx relative text-[48px] leading-none" style={{ overflowWrap: "anywhere" }}>
          {pay.fee}
        </div>
      </div>
    )}
    <div className={`grid gap-6 ${pay.qrImage ? "sm:grid-cols-[auto_minmax(0,1fr)]" : ""}`}>
      {pay.qrImage && (
        <div className="flex flex-col items-center gap-3 sm:items-start">
          <div className="cm-panel-sm bg-white p-2.5">
            <img src={pay.qrImage} alt="UPI QR code for the registration fee" className="block h-[200px] w-[200px] object-contain" style={{ imageRendering: "pixelated" }} />
          </div>
          {pay.qrDownloadHref && (
            <a href={pay.qrDownloadHref} download className="cm-chip cm-cap inline-flex min-h-[44px] items-center gap-2 bg-white px-3 text-[15px] uppercase">
              <span aria-hidden className="cm-sfx text-[20px] leading-none">↓</span>
              Download QR
            </a>
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-4">
        {pay.upiId && (
          <div>
            <div className="cm-cap mb-1.5 text-[13px] uppercase tracking-wide">UPI ID</div>
            <div className="flex flex-wrap items-stretch gap-2">
              <code className="min-h-[48px] min-w-0 select-all break-all border-[3px] border-[#111] bg-white px-3 py-2.5 font-mono text-[16px] font-bold leading-snug">
                {pay.upiId}
              </code>
              <button type="button" onClick={reg.copyUpi} className="cm-chip cm-sfx min-h-[48px] px-4 text-[20px] leading-none" style={{ background: reg.copied ? LIME : "#fff" }} aria-live="polite">
                {reg.copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {pay.payHref && (
          <a href={pay.payHref} className="cm-chip cm-sfx cm-stroke-sm inline-flex min-h-[52px] items-center justify-center self-start px-5 text-center text-[22px] leading-none text-white" style={{ background: "#1d4ed8" }}>
            Pay with any UPI app ▶
          </a>
        )}
        {pay.text && (
          <p className="border-l-4 border-[#111] pl-3 text-[16px] leading-relaxed" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {pay.text}
          </p>
        )}
      </div>
    </div>
  </div>
);

const Section = ({ g, n, payment, reg }: { g: RegSectionGroup; n: number; payment: RegPayment | null; reg: RegController }) => (
  <motion.section variants={formPop} className="cm-panel bg-white" aria-labelledby={`reg-sec-${g.key}`}>
    <SectionHead g={g} n={n} />
    <div className="grid gap-6 p-4 sm:p-6">
      {g.key === "payment" && payment && <PaymentBody pay={payment} reg={reg} />}
      {g.fields.length > 0 && (
        <div className={g.key === "payment" && payment ? "border-t-[3px] border-dashed border-[#111] pt-5" : ""}>
          <FieldGrid fields={g.fields} reg={reg} />
        </div>
      )}
    </div>
  </motion.section>
);

/* ── Side column: poster, note, profile login ────────────────────────── */

const SideColumn = ({ form, reg }: Pick<RegisterProps, "form" | "reg">) => (
  <motion.aside variants={pageStagger} className="grid min-w-0 content-start gap-6">
    {form.posterImage && (
      <motion.figure variants={formPop} className="cm-panel" style={{ background: INK }}>
        <img src={form.posterImage} alt="Tournament poster" className="mx-auto block max-h-[60vh] w-full object-contain lg:max-h-[72vh]" />
        <figcaption className="cm-caption absolute left-2 top-2 text-[11px]" style={{ transform: "rotate(-2deg)" }}>
          The poster
        </figcaption>
      </motion.figure>
    )}
    {form.formNote && (
      <motion.div variants={formPop} className="cm-panel-sm bg-white">
        <div className="relative border-b-[3px] border-[#111] px-4 py-2" style={{ background: YELLOW }}>
          <h2 className="cm-sfx text-[24px] leading-none">Before you register</h2>
        </div>
        <p className="px-4 py-3 text-[16px] leading-relaxed" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {form.formNote}
        </p>
      </motion.div>
    )}
    {form.profileLogin && (
      <motion.div variants={formPop} className="cm-panel-sm flex flex-wrap items-center gap-3 px-4 py-3" style={{ background: CYAN }}>
        <div className="cm-dots-soft cm-fade-br absolute inset-0" />
        <div className="relative min-w-0 flex-1 basis-[180px]">
          <div className="cm-sfx text-[22px] leading-none">Have a CricBid profile?</div>
          <div className="cm-cap mt-1 text-[15px]">Log in to fill this in for you.</div>
        </div>
        <motion.button type="button" whileTap={tapSink} onClick={reg.openProfileLogin} className="cm-chip cm-sfx relative min-h-[48px] bg-white px-4 text-[20px] leading-none">
          Log in
        </motion.button>
      </motion.div>
    )}
  </motion.aside>
);

/* ── Done / closed splashes ───────────────────────────────────────────── */

const Done = ({ props }: { props: RegisterProps }) => {
  const { data, helpers, motionOn, reg } = props;
  const who = reg.registeredAs;
  const name = who?.name || "Player";
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.6, rotate: -4 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
      className="cm-panel mx-auto max-w-[980px]"
      style={{ background: RED }}
      aria-live="polite"
    >
      <Rays a={RED} b="#f6612e" cx="80%" cy="45%" n={26} spin={motionOn} />
      <ActionLines colour="rgba(255,255,255,0.16)" count={50} seed={9} inner={[34, 46]} />
      <div className="cm-dots-big cm-fade-br absolute inset-0" />
      <div className="relative grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_280px] md:items-center">
        <div className="min-w-0">
          <span className="cm-caption text-[12px] sm:text-sm" style={{ transform: "rotate(-1.5deg)" }}>
            Meanwhile, at registration HQ...
          </span>
          <h1 className="cm-sfx cm-stroke mt-3 text-[46px] leading-[0.92] text-white sm:text-[76px]">You're on the roster!</h1>
          <div className="mt-5 pb-7">
            <Speech tail="left" className="inline-block max-w-full text-[16px] sm:text-[18px]">
              <span style={{ overflowWrap: "anywhere" }}>
                <b>{name}</b> is registered for <b>{data.tournament.name}</b>.
              </span>
            </Speech>
          </div>
          <div className="cm-panel-sm bg-white px-4 py-3 text-[16px] font-bold leading-snug">
            Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
          </div>
          <motion.button
            type="button"
            whileTap={tapSink}
            onClick={() => helpers.go.tournament()}
            className="cm-chip cm-sfx mt-5 inline-flex min-h-[48px] items-center gap-2 bg-white px-4 text-[20px] leading-none"
          >
            <span aria-hidden>◀</span> Back to the tournament
          </motion.button>
        </div>
        <div className="relative order-first mx-auto h-[180px] w-full max-w-[260px] sm:h-[250px] sm:max-w-[280px] md:order-none">
          <div className={motionOn ? "cm-wobble h-full w-full" : "h-full w-full"} style={motionOn ? undefined : { transform: "rotate(-6deg)" }}>
            <Burst fill={YELLOW} spikes={20} seed={77} inner={0.76} jitter={0.12} shadow={INK} strokeWidth={4} className="h-full w-full">
              <span className="cm-sfx cm-stroke-sm text-[40px] leading-none text-white sm:text-[46px]">Ka-ching!</span>
              {who?.serial != null ? (
                <>
                  <span className="cm-cap mt-1 text-[13px] uppercase">Registration #</span>
                  <span className="cm-sfx text-[52px] leading-none" style={{ color: RED }}>
                    {who.serial}
                  </span>
                </>
              ) : (
                <span className="cm-sfx mt-1 text-[24px] leading-none" style={{ color: RED }}>
                  Signed up!
                </span>
              )}
            </Burst>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

const Closed = ({ props }: { props: RegisterProps }) => {
  const { data, helpers } = props;
  return (
    <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="cm-panel mx-auto max-w-[900px] bg-[#e5e5e5]">
      <div className="cm-hatch absolute inset-0" />
      <div className="relative grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
        <div className="min-w-0">
          <span className="cm-caption text-[12px] sm:text-sm" style={{ background: "#fff", transform: "rotate(-1.5deg)" }}>
            Player registration
          </span>
          <h1
            className="cm-sfx mt-3 leading-[0.95]"
            style={{ fontSize: `calc(clamp(2.2rem, 5.5vw, 4.2rem) * ${nameScale(data.tournament.name, 14)})`, overflowWrap: "anywhere" }}
          >
            Registration for {data.tournament.name} is closed
          </h1>
          <div className="mt-5 pb-7">
            <Speech tail="left" className="inline-block max-w-full text-[16px]">
              The roster's locked. Catch the action at the auction instead!
            </Speech>
          </div>
          <motion.button
            type="button"
            whileTap={tapSink}
            onClick={() => helpers.go.tournament()}
            className="cm-chip cm-sfx inline-flex min-h-[52px] items-center gap-2 px-5 text-[22px] leading-none"
            style={{ background: YELLOW }}
          >
            <span aria-hidden>◀</span> Back to the tournament
          </motion.button>
        </div>
        <div className="relative mx-auto h-[150px] w-full max-w-[220px] sm:h-[180px]">
          <Burst fill={RED} spikes={16} seed={31} inner={0.74} shadow={INK} className="h-full w-full" style={{ transform: "rotate(-10deg)" }}>
            <span className="cm-sfx cm-stroke-sm text-[42px] leading-none text-white">Closed!</span>
          </Burst>
        </div>
      </div>
    </motion.section>
  );
};

/* ── Page ─────────────────────────────────────────────────────────────── */

const Heading = ({ props }: { props: RegisterProps }) => {
  const { data, helpers } = props;
  const t = data.tournament;
  const date = t.auctionDate ? `Auction ${helpers.formatDate(t.auctionDate)}` : "";
  return (
    <motion.header variants={formPop} className="relative grid gap-4 md:grid-cols-[minmax(0,1fr)_200px] md:items-center">
      <div className="min-w-0">
        <span className="cm-caption text-[12px] sm:text-sm" style={{ transform: "rotate(-1.5deg)" }}>
          Player registration · Wanted: cricketers!
        </span>
        <h1
          className="cm-sfx cm-stroke mt-2"
          style={{ color: YELLOW, fontSize: `calc(clamp(2.4rem, 6vw, 4.8rem) * ${nameScale(t.name, 12)})`, lineHeight: 0.95, overflowWrap: "anywhere" }}
        >
          {t.name}
        </h1>
        {joinParts([date, placeOf(t)]) && <div className="cm-cap mt-2 text-[16px] sm:text-[18px]">{joinParts([date, placeOf(t)])}</div>}
      </div>
      <Burst fill={RED} spikes={16} seed={12} inner={0.72} shadow={INK} className="hidden h-[150px] w-full md:flex" style={{ transform: "rotate(6deg)" }}>
        <span className="cm-sfx cm-stroke-sm text-[34px] leading-none text-white">Sign up!</span>
        <span className="cm-cap text-[12px] uppercase text-white">Join the roster</span>
      </Burst>
    </motion.header>
  );
};

const RegisterForm = ({ props }: { props: RegisterProps }) => {
  const { form, reg } = props;
  const groups = regSections(form);
  const busy = reg.status === "submitting";
  const prog = regProgress(form, reg);
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); reg.submit(); }} className="cm-form grid min-w-0 content-start gap-7 sm:gap-8">
      {groups.map((g, i) => (
        <Section key={g.key} g={g} n={i + 1} payment={form.payment} reg={reg} />
      ))}

      <motion.div variants={formPop} className="grid gap-5">
        {reg.error && (
          <div className="cm-panel bg-white" style={{ borderColor: ERR, boxShadow: `6px 6px 0 ${ERR}` }}>
            <div className="flex items-start gap-3 p-4 sm:p-5">
              <Burst fill={RED} spikes={12} seed={4} inner={0.7} strokeWidth={3} className="h-[58px] w-[58px] shrink-0" style={{ transform: "rotate(-8deg)" }}>
                <span className="cm-sfx cm-stroke-sm text-[26px] leading-none text-white">!</span>
              </Burst>
              <div className="min-w-0">
                <div className="cm-sfx text-[28px] leading-none" style={{ color: ERR }}>
                  Uh-oh!
                </div>
                <p className="cm-cap mt-1.5 text-[16px] leading-snug" style={{ overflowWrap: "anywhere" }}>
                  {reg.error}
                </p>
                {reg.errorId && (
                  <p className="mt-2 text-[15px] leading-snug">
                    Error ID: <code className="select-all border-2 border-[#111] bg-[#fff6c2] px-1.5 py-0.5 font-mono text-[15px] font-bold">{reg.errorId}</code> — share this with the organiser if you need help.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {prog.total > 0 && (
            <div className="min-w-0 sm:w-[260px]">
              <div className="cm-cap mb-1 text-[13px] uppercase tracking-wide">
                {prog.done} of {prog.total} required boxes inked
              </div>
              <InkBar value={prog.share} colour={prog.share >= 1 ? LIME : YELLOW} h="h-3" />
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            aria-busy={busy || undefined}
            className="cm-chip cm-submit cm-sfx cm-stroke-sm relative min-h-[64px] w-full overflow-hidden px-8 text-[32px] leading-none text-white sm:ml-auto sm:w-auto sm:min-w-[300px]"
            style={{ background: busy ? "#6b7280" : RED }}
          >
            <span className="cm-dots-light cm-fade-br absolute inset-0" aria-hidden />
            <span className="relative">{busy ? "Inking it in..." : "Sign me up!"}</span>
          </button>
        </div>
      </motion.div>
    </form>
  );
};

const Register = (props: RegisterProps) => {
  const { form, reg, data } = props;
  const hasSide = !!(form.posterImage || form.formNote || form.profileLogin);
  return (
    <Shell props={props} active={null} issue={`Sign-up issue · ${data.tournament.city || "Special"}`}>
      {!form.open ? (
        <Closed props={props} />
      ) : reg.status === "done" ? (
        <Done props={props} />
      ) : (
        <motion.div variants={pageStagger} initial="hidden" animate="show" className="grid gap-7 sm:gap-9">
          <Heading props={props} />
          <div className={hasSide ? "grid gap-7 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-9" : "mx-auto grid w-full max-w-[780px]"}>
            {hasSide && <SideColumn form={form} reg={reg} />}
            <RegisterForm props={props} />
          </div>
        </motion.div>
      )}
    </Shell>
  );
};

export default Register;
