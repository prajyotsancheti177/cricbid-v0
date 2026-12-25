import type { CSSProperties, ReactNode } from "react";
import { motion } from "framer-motion";
import type { RegController, RegField, RegForm, RegisterProps, RegPayment } from "../../contract";
import { placeOf, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps, regCheckProps } from "../../kit";
import {
  BackButton,
  BigChevron,
  Chevrons,
  DIM,
  EASE,
  GOLD,
  GOLD_DIM,
  GOLD_HI,
  Meter,
  MetaLine,
  NAVY,
  Shell,
  SlabButton,
  Tag,
  fadeUp,
  grow,
  nameScale,
  rise,
} from "./ui";

/* Prime Time — player registration: the "draft entry" desk of the broadcast. */

const SECTION_VOICE: Record<string, string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "Entry fee",
};

/* ── Field pieces ─────────────────────────────────────────────────────── */

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="mb-2 flex items-start gap-2 text-[17px] font-bold leading-[1.2] text-white" style={{ overflowWrap: "anywhere" }}>
    <span className="mt-[5px] shrink-0">
      <Chevrons n={1} size={12} />
    </span>
    <span className="min-w-0">
      {field.label}
      {field.required && (
        <span className="ml-1.5 whitespace-nowrap align-[1px] text-[12px] uppercase tracking-[0.14em]" style={{ color: GOLD }}>
          <span aria-hidden>*</span>
          <span className="sr-only">(required)</span>
        </span>
      )}
    </span>
  </label>
);

const FieldNote = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p id={regNoteId(field.id)} className="mt-2 flex items-start gap-2 text-[16px] font-semibold leading-snug" style={{ color: err ? "#ff9aa8" : DIM }}>
      {err && (
        <svg viewBox="0 0 20 20" className="mt-[2px] h-4 w-4 shrink-0" aria-hidden>
          <path d="M10 1 L19 18 H1 Z" fill="#ff4d63" />
          <path d="M10 7 V12 M10 14.5 V15" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <span className="min-w-0">{err || field.hint}</span>
    </p>
  );
};

const PickButton = ({ htmlFor, children, gold }: { htmlFor: string; children: ReactNode; gold?: boolean }) => (
  <label htmlFor={htmlFor} className="pts-pick group relative inline-flex h-12 cursor-pointer items-center gap-3 pl-5 pr-8" style={{ color: gold ? NAVY : "#fff" }}>
    <span className={`${gold ? "pts-gold-metal" : "pts-navy-slab"} pts-cr-s absolute inset-0`} />
    {!gold && <span className="pts-edge-solid absolute inset-x-0 top-0 h-[2px]" />}
    <svg viewBox="0 0 24 24" className="relative h-5 w-5 shrink-0" fill="none" stroke={gold ? NAVY : GOLD} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 8 H7.5 L9.5 5 H14.5 L16.5 8 H20 V19 H4 Z" />
      <circle cx="12" cy="13" r="3.4" />
    </svg>
    <span className="pts-display relative whitespace-nowrap text-[19px] leading-none">{children}</span>
  </label>
);

const PhotoField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = !!reg.errors[field.id];
  return (
    <div className={`pts-filebox relative flex flex-wrap items-center gap-5 p-4 ${err ? "pts-filebox-err" : ""}`}>
      <div className="relative aspect-[3/4] w-[112px] shrink-0 overflow-hidden sm:w-[132px]">
        <span className="pts-gold-metal pts-card-clip absolute inset-0" style={picked ? undefined : { opacity: 0.35 }} />
        <div className="pts-card-clip absolute overflow-hidden" style={{ inset: 3, background: "linear-gradient(170deg, #17337f 0%, #0a1a46 60%, #050d26 100%)" }}>
          {picked?.previewUrl ? (
            <img src={picked.previewUrl} alt="Your photo" className="h-full w-full object-cover" />
          ) : (
            <svg viewBox="0 0 100 130" className="absolute inset-0 h-full w-full" style={{ opacity: 0.22 }} aria-hidden>
              <circle cx="50" cy="48" r="20" fill="#9db4ff" />
              <path d="M8 130 C12 92 30 80 50 80 C70 80 88 92 92 130 Z" fill="#9db4ff" />
            </svg>
          )}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="pts-label text-[12px]" style={{ color: GOLD_DIM }}>{picked ? "On your auction card" : "Auction card photo"}</div>
        {picked && <div className="mt-1 truncate text-[16px] font-semibold" style={{ color: DIM }}>{picked.name}</div>}
        <div className="relative mt-3">
          <input {...regFileProps(field, reg)} className="pts-file sr-only" />
          <PickButton htmlFor={regDomId(field.id)} gold={!picked}>{picked ? "Change photo" : "Add photo"}</PickButton>
        </div>
      </div>
    </div>
  );
};

const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const err = !!reg.errors[field.id];
  return (
    <div className={`pts-filebox relative flex min-w-0 flex-wrap items-center gap-4 p-4 ${err ? "pts-filebox-err" : ""}`}>
      {picked ? (
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden border border-[#f5b301]/60" style={{ background: "#0a1a46" }}>
            {picked.previewUrl ? (
              <img src={picked.previewUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <svg viewBox="0 0 24 24" className="absolute inset-0 m-auto h-7 w-7" fill="none" stroke={GOLD} strokeWidth="2" aria-hidden>
                <path d="M6 2 H14 L19 7 V22 H6 Z M14 2 V7 H19" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div className="min-w-0">
            <div className="pts-label text-[12px]" style={{ color: GOLD_DIM }}>Attached</div>
            <div className="truncate text-[17px] font-semibold">{picked.name}</div>
          </div>
        </div>
      ) : (
        <div className="min-w-0 flex-1 text-[16px] font-semibold" style={{ color: DIM }}>Image or PDF</div>
      )}
      <div className="relative">
        <input {...regFileProps(field, reg)} className="pts-file sr-only" />
        <PickButton htmlFor={regDomId(field.id)} gold={!picked}>{picked ? "Change" : "Upload file"}</PickButton>
      </div>
    </div>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const wide = field.wide ? "md:col-span-2" : "";
  if (field.type === "checkbox") {
    const err = !!reg.errors[field.id];
    return (
      <div className={`min-w-0 ${wide}`}>
        <label htmlFor={regDomId(field.id)} className={`pts-checkrow flex cursor-pointer items-start gap-4 px-4 py-3.5 ${err ? "pts-filebox-err" : ""}`}>
          <input {...regCheckProps(field, reg)} className="pts-check mt-[1px]" />
          <span className="min-w-0 text-[18px] font-bold leading-[1.3]" style={{ overflowWrap: "anywhere" }}>
            {field.label}
            {field.required && (
              <span className="ml-1.5 text-[12px] uppercase" style={{ color: GOLD }}>
                <span aria-hidden>*</span>
                <span className="sr-only">(required)</span>
              </span>
            )}
          </span>
        </label>
        <FieldNote field={field} reg={reg} />
      </div>
    );
  }
  return (
    <div className={`min-w-0 ${wide}`}>
      <FieldLabel field={field} />
      {field.type === "select" ? (
        <select {...regSelectProps(field, reg)} className="pts-in pts-select">
          <option value="">{field.placeholder || "Select"}</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...regTextProps(field, reg)} rows={3} className="pts-in pts-textarea" />
      ) : field.type === "photo" ? (
        <PhotoField field={field} reg={reg} />
      ) : field.type === "file" ? (
        <FileField field={field} reg={reg} />
      ) : (
        <input {...regTextProps(field, reg)} className="pts-in" />
      )}
      <FieldNote field={field} reg={reg} />
    </div>
  );
};

const Fields = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
    {fields.map((f) => <Field key={f.id} field={f} reg={reg} />)}
  </div>
);

/* ── Section chrome ───────────────────────────────────────────────────── */

const SectionBar = ({ n, title }: { n: number; title: string }) => (
  <div className="mb-6 flex items-center gap-3">
    <div className="relative flex h-11 shrink-0 items-center pl-3 pr-6" style={{ color: NAVY }}>
      <span className="pts-gold-metal pts-cr-s absolute inset-0" />
      <span className="pts-display pts-num relative text-[24px] leading-none">{String(n).padStart(2, "0")}</span>
    </div>
    <h2 className="pts-display min-w-0 text-[26px] leading-none sm:text-[30px]">{title}</h2>
    <span className="h-px min-w-[24px] flex-1" style={{ background: "linear-gradient(90deg, rgba(245,179,1,0.55), rgba(245,179,1,0))" }} />
  </div>
);

const Panel = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`relative ${className}`}>
    <span className="pts-navy-slab absolute inset-0 opacity-90" />
    <span className="pts-pinstripe absolute inset-0" />
    <span className="pts-edge absolute inset-x-0 top-0 h-[2px]" />
    <div className="relative px-4 py-6 sm:px-7 sm:py-8">{children}</div>
  </div>
);

/* ── Payment panel ────────────────────────────────────────────────────── */

const PaymentPanel = ({ pay, reg, fields }: { pay: RegPayment; reg: RegController; fields: RegField[] }) => (
  <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
    <div className="flex flex-col items-start gap-4">
      {pay.fee && (
        <div className="relative overflow-hidden py-3 pl-5 pr-12" style={{ color: NAVY }}>
          <span className="pts-gold-metal pts-cr-m absolute inset-0" />
          <div className="pts-label relative text-[12px]">Registration fee</div>
          <div className="pts-display pts-num relative text-[54px] leading-[0.95] sm:text-[64px]">{pay.fee}</div>
        </div>
      )}
      {pay.qrImage && (
        <div className="flex flex-col items-start gap-3">
          <div className="relative bg-white p-3" style={{ boxShadow: "0 0 0 3px #f5b301, 0 14px 30px rgba(0,0,0,0.45)" }}>
            <img src={pay.qrImage} alt="UPI QR code for the registration fee" className="block h-[200px] w-[200px] object-contain sm:h-[216px] sm:w-[216px]" />
          </div>
          {pay.qrDownloadHref && (
            <a href={pay.qrDownloadHref} download className="pts-link inline-flex h-11 items-center gap-2 text-[16px] font-bold uppercase tracking-[0.12em]" style={{ color: GOLD_HI }}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3 V15 M6.5 9.5 L12 15 L17.5 9.5 M4 20 H20" />
              </svg>
              Download QR
            </a>
          )}
        </div>
      )}
    </div>

    <div className="min-w-0">
      {pay.upiId && (
        <div>
          <div className="pts-label text-[12px]" style={{ color: GOLD_DIM }}>UPI ID</div>
          <div className="mt-1.5 flex min-w-0 flex-wrap items-stretch gap-2">
            <span className="flex min-h-[48px] min-w-0 flex-1 items-center border border-white/30 bg-[#06122f] px-4 font-mono text-[17px] text-white" style={{ overflowWrap: "anywhere" }}>
              {pay.upiId}
            </span>
            <button type="button" onClick={reg.copyUpi} className="relative inline-flex h-12 min-w-[104px] items-center justify-center px-5" style={{ color: reg.copied ? NAVY : "#fff" }}>
              <span className={`${reg.copied ? "pts-gold-metal" : "pts-royal-slab"} pts-par-s absolute inset-0`} />
              <span className="pts-display relative text-[18px] leading-none" aria-live="polite">{reg.copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>
      )}
      {pay.payHref && (
        <a href={pay.payHref} className="pts-hover-x relative mt-4 flex h-14 w-full items-center justify-center gap-3 overflow-hidden px-6 sm:inline-flex sm:w-auto sm:pr-10" style={{ color: NAVY }}>
          <span className="pts-gold-metal pts-cr-m absolute inset-0" />
          <span className="pts-display relative text-[21px] leading-none">Pay with any UPI app</span>
          <Chevrons n={2} size={16} colour={NAVY} className="pts-arrow relative" />
        </a>
      )}
      {pay.text && (
        <p className="mt-4 border-l-4 border-[#f5b301] pl-4 text-[17px] font-semibold leading-snug" style={{ whiteSpace: "pre-wrap", color: "rgba(255,255,255,0.86)" }}>
          {pay.text}
        </p>
      )}
      {fields.length > 0 && (
        <div className="mt-6">
          <Fields fields={fields} reg={reg} />
        </div>
      )}
    </div>
  </div>
);

/* ── Side column: poster, note, profile login ─────────────────────────── */

const Poster = ({ src }: { src: string }) => (
  <div className="relative p-[3px]">
    <span className="pts-gold-metal absolute inset-0" />
    <div className="relative flex items-center justify-center bg-[#030918]">
      <img src={src} alt="Tournament poster" className="block max-h-[58vh] w-full object-contain lg:max-h-[72vh]" />
    </div>
  </div>
);

const Note = ({ text }: { text: string }) => (
  <div className="relative overflow-hidden">
    <span className="pts-navy-slab absolute inset-0" />
    <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: GOLD }} />
    <div className="relative py-5 pl-6 pr-5">
      <div className="pts-label text-[13px]" style={{ color: GOLD_HI }}>Before you register</div>
      <p className="mt-2 text-[17px] font-semibold leading-snug text-white" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</p>
    </div>
  </div>
);

const ProfileLogin = ({ reg }: { reg: RegController }) => (
  <div className="relative flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden py-4 pl-5 pr-4">
    <span className="pts-royal-slab absolute inset-0 opacity-80" />
    <span className="pts-edge absolute inset-x-0 bottom-0 h-px" />
    <div className="relative min-w-0 flex-1 basis-[200px]">
      <div className="pts-display text-[20px] leading-tight">Have a CricBid profile?</div>
      <div className="text-[16px] font-semibold" style={{ color: "rgba(255,255,255,0.82)" }}>Log in to fill this in</div>
    </div>
    <button type="button" onClick={reg.openProfileLogin} className="relative inline-flex h-11 shrink-0 items-center gap-2 pl-5 pr-7" style={{ color: NAVY }}>
      <span className="pts-gold-metal pts-cr-s absolute inset-0" />
      <span className="pts-display relative text-[18px] leading-none">Log in</span>
    </button>
  </div>
);

/* ── States: done, closed ─────────────────────────────────────────────── */

const Done = ({ reg, tName, motionOn, onBack }: { reg: RegController; tName: string; motionOn: boolean; onBack: () => void }) => {
  const who = reg.registeredAs;
  return (
    <motion.section initial="hidden" animate="show" className="relative mx-auto max-w-[920px]" aria-live="polite">
      <div className="relative overflow-hidden" style={{ filter: "drop-shadow(0 24px 50px rgba(0,0,0,0.55))" }}>
        <span className="pts-navy-slab pts-cr-l absolute inset-0" />
        <span className="pts-pinstripe absolute inset-0" />
        <span className="pts-edge-solid absolute inset-x-0 top-0 h-1" />
        {motionOn && <div className="pts-sunburst pointer-events-none absolute left-1/2 top-[-60%] h-[900px] w-[900px] -translate-x-1/2" aria-hidden />}
        <BigChevron className="pointer-events-none absolute -right-16 top-0 h-full" style={{ opacity: 0.05 }} />
        {motionOn && <span className="pts-sweep pts-sweep-loop" style={{ ["--pts-delay" as string]: "0.8s" } as CSSProperties} />}

        <div className="relative px-5 pb-10 pt-8 sm:px-12 sm:pb-14 sm:pt-12">
          <motion.div variants={fadeUp(0.05)} className="flex flex-wrap items-center gap-2">
            <Chevrons n={3} size={20} run={motionOn} />
            <Tag tone="gold">Registration confirmed</Tag>
          </motion.div>
          <div className="mt-4 overflow-hidden pb-1">
            <motion.div variants={rise(0.12)} className="pts-display text-[54px] sm:text-[96px]" style={{ color: GOLD_HI, textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
              You&rsquo;re in
            </motion.div>
          </div>
          <div className="overflow-hidden pb-1">
            <motion.h1 variants={rise(0.2)} className={`pts-display break-words ${nameScale(who?.name ?? "", ["text-[38px] sm:text-[60px]", "text-[32px] sm:text-[48px]", "text-[26px] sm:text-[38px]"])}`} style={{ overflowWrap: "anywhere" }}>
              {who?.name}
            </motion.h1>
          </div>
          <motion.div variants={grow(0.35)} className="pts-edge-solid mt-2 h-[5px] w-2/3 max-w-[480px] origin-left" />
          <motion.p variants={fadeUp(0.4)} className="mt-4 text-[18px] font-semibold" style={{ color: DIM }}>
            Registered for <span className="text-white">{tName}</span>
          </motion.p>

          {who?.serial != null && (
            <motion.div variants={fadeUp(0.5)} className="mt-7 inline-flex items-stretch">
              <div className="relative flex items-center py-3 pl-5 pr-8" style={{ color: NAVY }}>
                <span className="pts-gold-metal pts-cr-m absolute inset-0" />
                <span className="pts-label relative text-[13px]">Registration #</span>
              </div>
              <div className="relative -ml-3 flex items-center py-2 pl-7 pr-10">
                <span className="pts-royal-slab pts-par-m absolute inset-0" />
                <span className="pts-display pts-num relative text-[48px] leading-none sm:text-[60px]">{who.serial}</span>
              </div>
            </motion.div>
          )}

          <motion.p variants={fadeUp(0.6)} className="mt-7 max-w-[640px] border-l-4 border-[#f5b301] pl-4 text-[18px] font-semibold leading-snug text-white">
            Please don&rsquo;t submit the form again — your registration is saved. Take a screenshot of this screen for your records.
          </motion.p>
          <motion.div variants={fadeUp(0.7)} className="mt-8">
            <SlabButton onClick={onBack}>Back to tournament</SlabButton>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
};

const Closed = ({ tName, onBack }: { tName: string; onBack: () => void }) => (
  <motion.section initial="hidden" animate="show" className="relative mx-auto max-w-[860px] overflow-hidden px-6 py-14 text-center sm:py-20">
    <span className="pts-slate-slab pts-cr-l absolute inset-0 opacity-90" />
    <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: "#94a3b8" }} />
    <BigChevron className="absolute left-1/2 top-1/2 h-[140%] -translate-x-1/2 -translate-y-1/2" style={{ opacity: 0.05 }} colour="#cbd5e1" />
    <div className="relative">
      <motion.div variants={fadeUp(0)} className="flex justify-center">
        <Tag tone="navy">Off air</Tag>
      </motion.div>
      <motion.h1 variants={fadeUp(0.08)} className="pts-display mt-5 text-[40px] sm:text-[64px]">Registration closed</motion.h1>
      <motion.p variants={fadeUp(0.16)} className="mx-auto mt-3 max-w-lg text-[19px] font-semibold" style={{ color: "rgba(255,255,255,0.82)", overflowWrap: "anywhere" }}>
        Registration for {tName} is closed
      </motion.p>
      <motion.div variants={fadeUp(0.24)} className="mt-8 flex justify-center">
        <SlabButton gold onClick={onBack}>Back to tournament</SlabButton>
      </motion.div>
    </div>
  </motion.section>
);

/* ── The form ─────────────────────────────────────────────────────────── */

const RegFormBody = ({ form, reg, motionOn }: { form: RegForm; reg: RegController; motionOn: boolean }) => {
  const groups = regSections(form);
  const prog = regProgress(form, reg);
  const busy = reg.status === "submitting";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        reg.submit();
      }}
      className="pts-reg min-w-0"
    >
      {prog.total > 0 && (
        <div className="mb-6 flex items-center gap-4">
          <span className="pts-label shrink-0 text-[12px]" style={{ color: GOLD_DIM }}>Required</span>
          <span className="min-w-0 flex-1"><Meter value={prog.share} h={8} /></span>
          <span className="pts-display pts-num shrink-0 text-[20px]">
            {prog.done}<span style={{ color: DIM }}>/{prog.total}</span>
          </span>
        </div>
      )}

      <div className="space-y-6">
        {groups.map((g, i) => (
          <motion.section key={g.key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 + i * 0.08, ease: EASE }} aria-labelledby={`pts-sec-${g.key}`}>
            <Panel>
              <div id={`pts-sec-${g.key}`}>
                <SectionBar n={i + 1} title={SECTION_VOICE[g.key] ?? g.title} />
              </div>
              {g.key === "payment" && form.payment ? (
                <PaymentPanel pay={form.payment} reg={reg} fields={g.fields} />
              ) : (
                <Fields fields={g.fields} reg={reg} />
              )}
            </Panel>
          </motion.section>
        ))}
      </div>

      {reg.error && (
        <div className="relative mt-6 overflow-hidden" role="alert">
          <span className="absolute inset-0" style={{ background: "linear-gradient(180deg, #4a0d1f 0%, #2a0716 100%)" }} />
          <span className="absolute inset-y-0 left-0 w-1.5 bg-[#ff4d63]" />
          <span className="absolute inset-x-0 top-0 h-[2px] bg-[#ff4d63]" />
          <div className="relative py-4 pl-6 pr-5">
            <div className="pts-label text-[13px]" style={{ color: "#ffb3bf" }}>Registration not accepted</div>
            <p className="mt-1 text-[18px] font-bold leading-snug text-white" style={{ overflowWrap: "anywhere" }}>{reg.error}</p>
            {reg.errorId && (
              <p className="mt-2 text-[16px] font-semibold" style={{ color: "rgba(255,255,255,0.84)" }}>
                Error ID: <span className="select-all font-mono text-white">{reg.errorId}</span> — share this with the organiser if you need help.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={busy} aria-busy={busy || undefined} className="pts-submit group relative flex h-16 w-full items-center justify-center gap-4 overflow-hidden px-10 sm:w-auto sm:min-w-[340px]" style={{ color: NAVY }}>
          <span className="pts-gold-metal pts-cr-m absolute inset-0" />
          {motionOn && !busy && <span className="pts-sweep pts-sweep-hover" />}
          <span className="pts-display relative text-[28px] leading-none">{busy ? "Registering…" : "Register"}</span>
          <Chevrons n={3} size={20} colour={NAVY} run={busy && motionOn} className="relative" />
        </button>
        <span className="text-[15px] font-semibold" style={{ color: DIM }}>
          <span style={{ color: GOLD }}>*</span> required
        </span>
      </div>
    </form>
  );
};

const Register = (props: RegisterProps) => {
  const { data, helpers, motionOn, form, reg } = props;
  const t = data.tournament;
  const back = () => helpers.go.tournament();
  const side = !!form.posterImage || !!form.formNote;
  return (
    <Shell active={null} props={{ ...props, selectedPlayer: null }}>
      <BackButton onClick={back}>Tournament</BackButton>

      {!form.open ? (
        <div className="mt-8">
          <Closed tName={t.name} onBack={back} />
        </div>
      ) : reg.status === "done" ? (
        <div className="mt-8">
          <Done reg={reg} tName={t.name} motionOn={motionOn} onBack={back} />
        </div>
      ) : (
        <>
          <motion.section initial="hidden" animate="show" className="mt-6">
            <motion.div variants={fadeUp(0.05)} className="flex flex-wrap items-center gap-2">
              <Chevrons n={3} size={18} />
              <Tag tone="gold">Player registration</Tag>
              <Tag tone="navy">Entries open</Tag>
            </motion.div>
            <div className="mt-3 overflow-hidden pb-1">
              <motion.h1 variants={rise(0.1)} className={`pts-display ${nameScale(t.name, ["text-[44px] sm:text-[72px] xl:text-[92px]", "text-[38px] sm:text-[58px] xl:text-[74px]", "text-[32px] sm:text-[48px] xl:text-[60px]"])}`} style={{ overflowWrap: "anywhere", textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
                <span className="sr-only">Player registration: </span>
                {t.name}
              </motion.h1>
            </div>
            <motion.div variants={grow(0.3)} className="pts-edge-solid mt-2 h-[5px] w-2/3 max-w-[520px] origin-left" />
            <motion.div variants={fadeUp(0.3)}>
              <MetaLine parts={[t.auctionDate && `Auction ${helpers.formatDate(t.auctionDate)}`, placeOf(t)]} className="mt-4 text-[18px] font-semibold sm:text-[20px]" style={{ color: DIM }} />
            </motion.div>
          </motion.section>

          <div className={`mt-8 grid gap-6 ${side ? "lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]" : "max-w-[860px]"}`}>
            {side && (
              <motion.aside initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1, ease: EASE }} className="min-w-0 space-y-5">
                {form.posterImage && <Poster src={form.posterImage} />}
                {form.formNote && <Note text={form.formNote} />}
              </motion.aside>
            )}
            <div className="min-w-0">
              {form.profileLogin && (
                <div className="mb-6">
                  <ProfileLogin reg={reg} />
                </div>
              )}
              <RegFormBody form={form} reg={reg} motionOn={motionOn} />
            </div>
          </div>
        </>
      )}
    </Shell>
  );
};

export default Register;
