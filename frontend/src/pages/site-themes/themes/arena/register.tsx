import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CalendarDays, Check, ChevronDown, Copy, Download, FileText, ImagePlus, Lock, MapPin, UserRound } from "lucide-react";
import type { RegController, RegField, RegForm, RegisterProps, RegSection } from "../../contract";
import { placeOf, type RegSectionGroup, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps } from "../../kit";
import { ActionButton, BackButton, Chevrons, EASE_OUT, EnergyBar, Frame, GoArrow, HexBadge, LIME, LIME_RGB, ROSE, Shell, cssVars, enter, initialsOf, pad2 } from "./parts";

/* Arena voice for the four sections. */
const STAGE_TITLE: Record<RegSection, string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "Entry fee",
};

/* ── Field pieces ────────────────────────────────────────────────────── */

/** The chamfered control edge: grey at rest, lime on focus, rose on error. */
const Ctl = ({ err, children, className }: { err: boolean; children: ReactNode; className?: string }) => (
  <div className={`a-ctl ${err ? "a-ctl-err" : ""} ${className ?? ""}`}>
    <div className="a-ctl-in">{children}</div>
  </div>
);

const FieldLabel = ({ field, htmlFor }: { field: RegField; htmlFor?: string }) => (
  <label htmlFor={htmlFor ?? regDomId(field.id)} className="a-flabel mb-2 flex items-start gap-2">
    <span className="a-slant mt-[7px] inline-block h-[6px] w-[10px] shrink-0" style={{ background: LIME, ...cssVars({ "--s": "3px" }) }} aria-hidden />
    <span className="min-w-0 break-words">
      {field.label}
      {field.required && (
        <>
          <span className="ml-1 font-bold" style={{ color: LIME }} aria-hidden>
            *
          </span>
          <span className="sr-only"> (required)</span>
        </>
      )}
    </span>
  </label>
);

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  return (
    <div id={regNoteId(field.id)} className="mt-1.5 min-h-[18px] text-[13px] leading-snug">
      {err ? (
        <span className="flex items-start gap-1.5 font-semibold" style={{ color: ROSE }}>
          <AlertTriangle className="mt-[1px] h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">{err}</span>
        </span>
      ) : field.hint ? (
        <span className="block break-words" style={{ color: "var(--dim)" }}>
          {field.hint}
        </span>
      ) : null}
    </div>
  );
};

const TextField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  return (
    <>
      <FieldLabel field={field} />
      <Ctl err={err}>
        {field.type === "textarea" ? <textarea {...regTextProps(field, reg)} rows={4} className="a-input a-textarea" /> : <input {...regTextProps(field, reg)} className="a-input" />}
      </Ctl>
      <Note field={field} reg={reg} />
    </>
  );
};

const SelectField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  return (
    <>
      <FieldLabel field={field} />
      <Ctl err={err}>
        <select {...regSelectProps(field, reg)} className="a-input a-select">
          <option value="">{field.placeholder || "Select"}</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: LIME }} aria-hidden />
      </Ctl>
      <Note field={field} reg={reg} />
    </>
  );
};

const CheckField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  const on = reg.values[field.id] === true;
  return (
    <>
      <Ctl err={err}>
        <label htmlFor={regDomId(field.id)} className="flex min-h-[52px] cursor-pointer items-start gap-3.5 px-4 py-3.5">
          <input {...regCheckProps(field, reg)} className="sr-only" />
          <span className="a-chamfer-r mt-[1px] flex h-6 w-6 shrink-0 items-center justify-center transition-colors" style={{ background: on ? LIME : "rgba(226,232,240,0.5)", ...cssVars({ "--c": "6px" }) }} aria-hidden>
            <span className="a-chamfer-r flex h-[20px] w-[20px] items-center justify-center" style={{ background: on ? LIME : "#0d1014", ...cssVars({ "--c": "5px" }) }}>
              {on && <Check className="h-4 w-4 text-[#07090c]" strokeWidth={3.5} />}
            </span>
          </span>
          <span className="a-flabel min-w-0 break-words">
            {field.label}
            {field.required && (
              <>
                <span className="ml-1 font-bold" style={{ color: LIME }} aria-hidden>
                  *
                </span>
                <span className="sr-only"> (required)</span>
              </>
            )}
          </span>
        </label>
      </Ctl>
      <Note field={field} reg={reg} />
    </>
  );
};

/** Slanted label-button that opens the hidden file input. */
const PickButton = ({ field, children, primary }: { field: RegField; children: ReactNode; primary?: boolean }) => (
  <label
    htmlFor={regDomId(field.id)}
    className="a-pick a-slant a-label inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 px-6 text-[12px]"
    style={{ background: primary ? LIME : "rgba(255,255,255,0.1)", color: primary ? "#07090c" : "#fff", letterSpacing: "0.16em", ...cssVars({ "--s": "11px" }) }}
  >
    {children}
  </label>
);

const PhotoField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  const picked = reg.files[field.id];
  return (
    <>
      <FieldLabel field={field} />
      <div className="a-file flex items-stretch gap-4">
        <input {...regFileProps(field, reg)} className="sr-only" />
        <Frame shape="chamfer" cut={14} bw={2} edge={err ? ROSE : picked ? LIME : "rgba(226,232,240,0.42)"} fill="#0d1014" className="w-[112px] shrink-0 sm:w-[128px]">
          <div className="relative aspect-[4/5] overflow-hidden">
            {picked?.previewUrl ? (
              <img src={picked.previewUrl} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <>
                <div className="a-hexgrid absolute inset-0" />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2" style={{ background: `radial-gradient(80% 60% at 50% 40%, rgba(${LIME_RGB},0.14), transparent 70%)` }}>
                  <UserRound className="h-11 w-11 text-white/35" strokeWidth={1.5} aria-hidden />
                  <span className="a-label text-[9px] text-white/60" style={{ letterSpacing: "0.18em" }}>
                    Card photo
                  </span>
                </div>
              </>
            )}
            <div className="a-scanlines pointer-events-none absolute inset-0 opacity-50" />
          </div>
        </Frame>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5">
          {picked ? (
            <>
              <div className="a-label flex items-center gap-2 text-[11px]" style={{ color: LIME, letterSpacing: "0.16em" }}>
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> Photo locked in
              </div>
              <div className="truncate text-[13px] text-white/75">{picked.name}</div>
              <div>
                <PickButton field={field}>
                  <ImagePlus className="h-4 w-4" aria-hidden /> Change photo
                </PickButton>
              </div>
            </>
          ) : (
            <>
              <p className="text-[14px] leading-snug text-white/80">This is the face on your auction card.</p>
              <div>
                <PickButton field={field} primary>
                  <ImagePlus className="h-4 w-4" aria-hidden /> Add photo
                </PickButton>
              </div>
            </>
          )}
        </div>
      </div>
      <Note field={field} reg={reg} />
    </>
  );
};

const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  const picked = reg.files[field.id];
  return (
    <>
      <FieldLabel field={field} />
      <div className="a-file">
        <input {...regFileProps(field, reg)} className="sr-only" />
        <Ctl err={err}>
          <div className="flex min-h-[72px] flex-wrap items-center gap-3 px-3 py-3 sm:flex-nowrap">
            <div className="a-chamfer-r flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden" style={{ background: picked ? `rgba(${LIME_RGB},0.14)` : "rgba(255,255,255,0.06)", ...cssVars({ "--c": "8px" }) }}>
              {picked?.previewUrl ? <img src={picked.previewUrl} alt="" className="h-full w-full object-cover" /> : <FileText className="h-5 w-5" style={{ color: picked ? LIME : "rgba(255,255,255,0.55)" }} aria-hidden />}
            </div>
            <div className="min-w-0 flex-1 basis-[140px]">
              {picked ? (
                <>
                  <div className="truncate text-[15px] font-semibold text-white">{picked.name}</div>
                  <div className="a-label mt-0.5 text-[10px]" style={{ color: LIME, letterSpacing: "0.16em" }}>
                    Uploaded
                  </div>
                </>
              ) : (
                <div className="text-[14px] leading-snug text-white/75">Image or PDF</div>
              )}
            </div>
            <PickButton field={field} primary={!picked}>
              {picked ? "Change" : (
                <>
                  <Download className="h-4 w-4 rotate-180" aria-hidden /> Upload
                </>
              )}
            </PickButton>
          </div>
        </Ctl>
      </div>
      <Note field={field} reg={reg} />
    </>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const body =
    field.type === "select" ? (
      <SelectField field={field} reg={reg} />
    ) : field.type === "checkbox" ? (
      <CheckField field={field} reg={reg} />
    ) : field.type === "photo" ? (
      <PhotoField field={field} reg={reg} />
    ) : field.type === "file" ? (
      <FileField field={field} reg={reg} />
    ) : (
      <TextField field={field} reg={reg} />
    );
  return <div className={`min-w-0 ${field.wide ? "md:col-span-2" : ""}`}>{body}</div>;
};

const FieldGrid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── Sections ────────────────────────────────────────────────────────── */

const StageHead = ({ n, title }: { n: number; title: string }) => (
  <div className="flex min-w-0 items-center gap-3">
    <span className="a-slant a-label shrink-0 py-1 pl-3 pr-4 text-[10px] text-[#07090c]" style={{ background: LIME, letterSpacing: "0.18em", ...cssVars({ "--s": "8px" }) }}>
      Stage {pad2(n)}
    </span>
    <h2 className="a-display min-w-0 break-words text-[19px] uppercase leading-tight text-white sm:text-[22px]">{title}</h2>
    <span className="hidden h-px min-w-6 flex-1 bg-white/10 sm:block" aria-hidden />
  </div>
);

const SectionPanel = ({ g, n, reg, motionOn, i }: { g: RegSectionGroup; n: number; reg: RegController; motionOn: boolean; i: number }) => (
  <motion.section {...enter(motionOn, i + 2, -24)} aria-label={STAGE_TITLE[g.key]}>
    <Frame shape="chamfer" cut={20} edge="rgba(255,255,255,0.12)" fill="linear-gradient(160deg, rgba(22,26,32,0.96), rgba(12,14,18,0.96))">
      <div className="px-4 pb-3 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
        <StageHead n={n} title={STAGE_TITLE[g.key]} />
        <div className="mt-5">
          <FieldGrid fields={g.fields} reg={reg} />
        </div>
      </div>
    </Frame>
  </motion.section>
);

const PaymentPanel = ({ form, g, n, reg, motionOn, i }: { form: RegForm; g: RegSectionGroup; n: number; reg: RegController; motionOn: boolean; i: number }) => {
  const pay = form.payment!;
  return (
    <motion.section {...enter(motionOn, i + 2, -24)} aria-label={STAGE_TITLE.payment}>
      <Frame shape="chamfer" cut={22} bw={2} edge={`rgba(${LIME_RGB},0.55)`} fill="linear-gradient(150deg, #19210f, #0e1115 45%, #0b0e12)">
        <div className="a-stripes pointer-events-none absolute right-0 top-0 h-24 w-48 opacity-40" style={{ maskImage: "linear-gradient(225deg, #000, transparent 70%)", WebkitMaskImage: "linear-gradient(225deg, #000, transparent 70%)" }} aria-hidden />
        <div className="relative px-4 pb-3 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
          <StageHead n={n} title={STAGE_TITLE.payment} />

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-7">
            {pay.qrImage && (
              <div className="flex flex-col items-center gap-2.5 sm:items-start">
                <div className="a-chamfer bg-white p-3" style={cssVars({ "--c": "14px" })}>
                  <img src={pay.qrImage} alt="Payment QR code" className="block h-[184px] w-[184px] object-contain sm:h-[196px] sm:w-[196px]" />
                </div>
                {pay.qrDownloadHref && (
                  <a href={pay.qrDownloadHref} download className="a-link a-label inline-flex min-h-[44px] items-center gap-2 px-1 text-[11px]" style={{ color: LIME, letterSpacing: "0.16em" }}>
                    <Download className="h-4 w-4" aria-hidden /> Download QR
                  </a>
                )}
              </div>
            )}

            <div className="flex min-w-0 flex-col gap-4">
              {pay.fee && (
                <div>
                  <div className="a-label text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.18em" }}>
                    Registration fee
                  </div>
                  <div className="a-num mt-0.5 text-[52px] leading-none text-white sm:text-[64px]">{pay.fee}</div>
                </div>
              )}

              {pay.upiId && (
                <div>
                  <div className="a-label mb-1.5 text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.18em" }}>
                    UPI ID
                  </div>
                  <div className="a-chamfer-r flex min-w-0 items-stretch" style={{ background: "rgba(255,255,255,0.06)", ...cssVars({ "--c": "10px" }) }}>
                    <code className="min-w-0 flex-1 select-all break-all px-4 py-3 font-mono text-[16px] text-white">{pay.upiId}</code>
                    <button type="button" onClick={reg.copyUpi} className="a-label flex min-h-[48px] min-w-[96px] shrink-0 items-center justify-center gap-1.5 px-4 text-[11px] transition-colors" style={{ background: reg.copied ? LIME : "rgba(255,255,255,0.1)", color: reg.copied ? "#07090c" : "#fff", letterSpacing: "0.16em" }} aria-live="polite">
                      {reg.copied ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                      {reg.copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              {pay.payHref && (
                <a href={pay.payHref} className="a-hover a-paylink group block">
                  <span className="a-lift block">
                    <Frame shape="slant" cut={12} bw={2} edge={LIME} fill="rgba(12,14,18,0.94)">
                      <span className="a-label flex min-h-[44px] items-center justify-center gap-2 px-6 text-[12px] text-white" style={{ letterSpacing: "0.16em" }}>
                        Pay with any UPI app <GoArrow />
                      </span>
                    </Frame>
                  </span>
                </a>
              )}

              {pay.text && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white/85">{pay.text}</p>}
            </div>
          </div>

          {g.fields.length > 0 && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <FieldGrid fields={g.fields} reg={reg} />
            </div>
          )}
        </div>
      </Frame>
    </motion.section>
  );
};

/* ── Heading, poster, note, login ────────────────────────────────────── */

const Heading = ({ props }: { props: RegisterProps }) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const place = placeOf(t);
  return (
    <div className="relative">
      <motion.div className="flex flex-wrap items-center gap-3" {...enter(motionOn, 0, -16)}>
        <span className="a-slant a-label inline-flex items-center gap-2 py-1.5 pl-3 pr-5 text-[12px] text-[#07090c]" style={{ background: LIME, letterSpacing: "0.18em", ...cssVars({ "--s": "9px" }) }}>
          Player registration
        </span>
        <Chevrons className="h-3 w-16" size={12} />
      </motion.div>
      <div className="overflow-hidden">
        <motion.h1
          className="a-display mt-3 break-words uppercase leading-[0.98] text-white"
          style={{ fontSize: "clamp(30px, 5.6vw, 68px)" }}
          initial={motionOn ? { y: "105%" } : false}
          animate={{ y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
        >
          <span className="sr-only">Player registration: </span>
          {t.name}
        </motion.h1>
      </div>
      {(t.auctionDate || place) && (
        <motion.div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[15px]" style={{ color: "var(--dim)" }} {...enter(motionOn, 2, -16)}>
          {t.auctionDate && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 shrink-0" style={{ color: LIME }} aria-hidden />
              Auction · {helpers.formatDate(t.auctionDate)}
            </span>
          )}
          {place && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0" style={{ color: LIME }} aria-hidden />
              <span className="min-w-0 break-words">{place}</span>
            </span>
          )}
        </motion.div>
      )}
    </div>
  );
};

const Poster = ({ src, name, motionOn }: { src: string; name: string; motionOn: boolean }) => (
  <motion.div {...enter(motionOn, 1, 24)}>
    <Frame shape="chamfer" cut={18} edge="rgba(255,255,255,0.14)" fill="#0a0c0f">
      <div className="a-label flex items-center gap-2 px-4 pt-3 text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.18em" }}>
        <span className="inline-block h-[2px] w-3" style={{ background: LIME }} aria-hidden />
        Official poster
      </div>
      <div className="flex justify-center p-3">
        <img src={src} alt={`${name} poster`} className="block max-h-[60vh] w-auto max-w-full object-contain lg:max-h-[72vh]" />
      </div>
    </Frame>
  </motion.div>
);

const BriefNote = ({ text, motionOn }: { text: string; motionOn: boolean }) => (
  <motion.div {...enter(motionOn, 2, 24)}>
    <Frame shape="chamfer-r" cut={16} edge={`rgba(${LIME_RGB},0.4)`} fill="linear-gradient(160deg, rgba(24,28,34,0.96), rgba(12,14,18,0.96))">
      <div className="absolute inset-y-0 left-0 w-[3px]" style={{ background: LIME }} aria-hidden />
      <div className="px-5 py-4">
        <h2 className="a-label text-[11px]" style={{ color: LIME, letterSpacing: "0.2em" }}>
          Before you register
        </h2>
        <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white/90">{text}</p>
      </div>
    </Frame>
  </motion.div>
);

const ProfileLogin = ({ reg, motionOn }: { reg: RegController; motionOn: boolean }) => (
  <motion.div {...enter(motionOn, 1, -24)}>
    <Frame shape="slant-l" cut={18} edge="rgba(56,189,248,0.45)" fill="linear-gradient(100deg, #0f2029, #0c0e12 60%)">
      <div className="flex flex-col gap-3 py-3.5 pl-4 pr-6 sm:flex-row sm:items-center sm:pl-5 sm:pr-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <HexBadge text="CB" size={34} colour="#38bdf8" />
          <p className="min-w-0 text-[15px] font-semibold leading-snug text-white">Have a CricBid profile? Log in to fill this in</p>
        </div>
        <ActionButton onClick={reg.openProfileLogin} className="w-full shrink-0 sm:w-auto">
          Log in
        </ActionButton>
      </div>
    </Frame>
  </motion.div>
);

const ReadyCheck = ({ form, reg, motionOn }: { form: RegForm; reg: RegController; motionOn: boolean }) => {
  const p = regProgress(form, reg);
  if (!p.total) return null;
  const full = p.done === p.total;
  return (
    <div className="flex items-center gap-3" aria-label={`${p.done} of ${p.total} required fields filled`} role="group">
      <span className="a-label shrink-0 text-[10px]" style={{ color: full ? LIME : "var(--dim)", letterSpacing: "0.18em" }}>
        Ready check
      </span>
      <EnergyBar share={p.share} colour={LIME} height={8} motionOn={motionOn} className="min-w-0 flex-1" />
      <span className="a-num shrink-0 text-[20px] leading-none text-white">
        {p.done}
        <span className="text-white/45">/{p.total}</span>
      </span>
    </div>
  );
};

/* ── States: closed, done ────────────────────────────────────────────── */

const Closed = ({ props }: { props: RegisterProps }) => {
  const { data, helpers, motionOn } = props;
  return (
    <motion.div className="mx-auto mt-6 max-w-[760px]" {...enter(motionOn, 0, -24)}>
      <Frame shape="chamfer" cut={26} bw={2} edge="rgba(148,163,184,0.5)" fill="linear-gradient(160deg, rgba(22,26,32,0.96), rgba(10,12,15,0.98))">
        <div className="a-hexgrid absolute inset-0 opacity-80" />
        <div className="a-stripes absolute inset-x-0 top-0 h-2 opacity-60" aria-hidden />
        <div className="relative flex flex-col items-center px-6 py-14 text-center sm:py-16">
          <div className="a-hex flex h-[72px] w-[80px] items-center justify-center" style={{ background: "rgba(148,163,184,0.5)" }} aria-hidden>
            <div className="a-hex flex h-[64px] w-[72px] items-center justify-center bg-[#0b0e12]">
              <Lock className="h-7 w-7 text-slate-200" />
            </div>
          </div>
          <div className="a-label mt-6 text-[11px] text-slate-300" style={{ letterSpacing: "0.22em" }}>
            Sign-ups closed
          </div>
          <h1 className="a-display mt-2 break-words text-[26px] uppercase leading-tight text-white sm:text-[38px]">
            Registration for {data.tournament.name} is closed
          </h1>
          <p className="mt-3 max-w-md text-[15px]" style={{ color: "var(--dim)" }}>
            The player pool is locked. Follow the draft from the tournament page.
          </p>
          <div className="mt-7 w-full sm:w-auto">
            <ActionButton primary onClick={() => helpers.go.tournament()} className="w-full sm:w-auto">
              Back to the tournament <GoArrow />
            </ActionButton>
          </div>
        </div>
      </Frame>
    </motion.div>
  );
};

const Done = ({ props, reg }: { props: RegisterProps; reg: RegController }) => {
  const { data, helpers, motionOn } = props;
  const who = reg.registeredAs;
  const name = who?.name || "Player";
  return (
    <motion.div className="mx-auto mt-6 max-w-[820px]" initial={motionOn ? { opacity: 0, scale: 0.96 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
      <Frame shape="chamfer" cut={28} bw={2} edge={LIME} fill="linear-gradient(150deg, #1f2a12, #0e1115 45%, #0b0e12)">
        <div className="a-hexgrid absolute inset-0" />
        {motionOn && (
          <motion.div
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{ background: `linear-gradient(90deg, transparent, rgba(${LIME_RGB},0.35), transparent)` }}
            initial={{ x: "-120%", skewX: -18, opacity: 1 }}
            animate={{ x: "420%", opacity: [1, 1, 0] }}
            transition={{ duration: 1.1, delay: 0.35, ease: [0.6, 0, 0.3, 1] }}
            aria-hidden
          />
        )}
        <div className="relative px-5 py-9 sm:px-12 sm:py-12">
          <div className="flex items-center gap-3">
            <Chevrons className="h-3 min-w-0 flex-1" style={{ transform: "scaleX(-1)" }} size={12} />
            <span className="a-slant a-label shrink-0 py-1.5 pl-3 pr-5 text-[11px] text-[#07090c]" style={{ background: LIME, letterSpacing: "0.2em", ...cssVars({ "--s": "9px" }) }}>
              Registration confirmed
            </span>
            <Chevrons className="h-3 min-w-0 flex-1" size={12} />
          </div>

          <div className="mt-8 flex flex-col items-center text-center">
            <motion.div initial={motionOn ? { scale: 0, rotate: -90 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 15, delay: 0.2 }}>
              <HexBadge text={initialsOf(name)} size={96} />
            </motion.div>
            <div className="a-display mt-5 text-[34px] uppercase leading-none sm:text-[52px]" style={{ color: LIME }}>
              You're in
            </div>
            <h1 className="a-display mt-3 max-w-full break-words text-[22px] uppercase leading-tight text-white sm:text-[30px]">{name}</h1>
            <div className="mt-1 text-[15px]" style={{ color: "var(--dim)" }}>
              Registered for {data.tournament.name}
            </div>

            {who?.serial != null && (
              <div className="mt-6 inline-flex items-stretch">
                <span className="a-slant-l a-label flex items-center py-2 pl-4 pr-7 text-[11px] text-[#07090c]" style={{ background: LIME, letterSpacing: "0.18em", ...cssVars({ "--s": "12px" }) }}>
                  Registration #
                </span>
                <span className="a-slant-l -ml-3 flex items-center py-1 pl-6 pr-8" style={{ background: "rgba(255,255,255,0.08)", ...cssVars({ "--s": "12px" }) }}>
                  <span className="a-num text-[40px] leading-none text-white">{who.serial}</span>
                </span>
              </div>
            )}

            <div className="mt-8 w-full max-w-[560px] text-left">
              <Frame shape="chamfer-r" cut={14} edge="rgba(255,255,255,0.16)" fill="rgba(10,12,15,0.9)">
                <p className="px-5 py-4 text-[15px] font-semibold leading-relaxed text-white">Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.</p>
              </Frame>
            </div>

            <div className="mt-7 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <ActionButton primary onClick={() => helpers.go.tournament()} className="w-full sm:w-auto">
                Tournament hub <GoArrow />
              </ActionButton>
              <ActionButton onClick={helpers.go.players} className="w-full sm:w-auto">
                Player pool
              </ActionButton>
            </div>
          </div>
        </div>
      </Frame>
    </motion.div>
  );
};

/* ── Page ────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { form, reg, helpers, motionOn, data } = props;
  const page = (body: ReactNode) => (
    <Shell props={{ ...props, selectedPlayer: null }}>
      <BackButton label="Tournament hub" onClick={() => helpers.go.tournament()} />
      <div className="mt-3">{body}</div>
    </Shell>
  );

  if (!form.open) return page(<Closed props={props} />);
  if (reg.status === "done") return page(<Done props={props} reg={reg} />);

  const groups = regSections(form);
  const hasAside = !!form.posterImage || !!form.formNote;
  const submitting = reg.status === "submitting";

  const formCol = (
    <form noValidate onSubmit={(e) => { e.preventDefault(); reg.submit(); }} className="a-form flex min-w-0 flex-col gap-5" aria-label={`Player registration for ${data.tournament.name}`}>
      {form.profileLogin && <ProfileLogin reg={reg} motionOn={motionOn} />}

      <ReadyCheck form={form} reg={reg} motionOn={motionOn} />

      {groups.map((g, i) =>
        g.key === "payment" && form.payment ? (
          <PaymentPanel key={g.key} form={form} g={g} n={i + 1} reg={reg} motionOn={motionOn} i={i} />
        ) : (
          <SectionPanel key={g.key} g={g} n={i + 1} reg={reg} motionOn={motionOn} i={i} />
        ),
      )}

      {reg.error && (
        <Frame shape="chamfer" cut={14} bw={2} edge={ROSE} fill="linear-gradient(150deg, #2a1218, #0e0a0c 60%)">
          <div className="flex items-start gap-3 px-4 py-4 sm:px-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: ROSE }} aria-hidden />
            <div className="min-w-0">
              <div className="a-label text-[10px]" style={{ color: ROSE, letterSpacing: "0.18em" }}>
                Registration refused
              </div>
              <p className="mt-1 break-words text-[15px] font-semibold leading-snug text-white">{reg.error}</p>
              {reg.errorId && (
                <p className="mt-2 break-words text-[13px] leading-snug text-white/75">
                  Error ID: <code className="select-all rounded-sm bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-white">{reg.errorId}</code> — share this with the organiser if you need help.
                </p>
              )}
            </div>
          </div>
        </Frame>
      )}

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-5">
        <button type="submit" disabled={submitting} className="a-hover a-submit group w-full sm:w-auto sm:min-w-[340px]" aria-busy={submitting || undefined}>
          <span className="a-lift block">
            <span className="a-slant a-display relative flex min-h-[58px] items-center justify-center gap-3 overflow-hidden px-8 text-[20px] uppercase text-[#07090c]" style={{ background: LIME, ...cssVars({ "--s": "16px" }) }}>
              {submitting ? (
                <motion.span className="absolute inset-0 origin-left" style={{ background: "rgba(7,9,12,0.22)" }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: motionOn ? 1.1 : 0, ease: "easeInOut" }} aria-hidden />
              ) : (
                <span className="a-sweep absolute inset-y-0 left-0 w-1/3" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)" }} aria-hidden />
              )}
              <span className="relative">{submitting ? "Locking you in…" : "Register"}</span>
              {!submitting && <GoArrow className="relative h-5 w-5" />}
            </span>
          </span>
        </button>
        <p className="text-[13px] leading-snug" style={{ color: "var(--dim)" }}>
          Fields marked <span style={{ color: LIME }}>*</span> are required.
        </p>
      </div>
    </form>
  );

  return page(
    <>
      <Heading props={props} />
      {hasAside ? (
        <div className="mt-7 grid grid-cols-1 gap-5 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-8">
          <aside className="flex min-w-0 flex-col gap-5 lg:col-start-2 lg:row-start-1">
            {form.posterImage && <Poster src={form.posterImage} name={data.tournament.name} motionOn={motionOn} />}
            {form.formNote && <BriefNote text={form.formNote} motionOn={motionOn} />}
          </aside>
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">{formCol}</div>
        </div>
      ) : (
        <div className="mt-7 max-w-[880px] lg:mt-9">{formCol}</div>
      )}
    </>,
  );
};

export default Register;
