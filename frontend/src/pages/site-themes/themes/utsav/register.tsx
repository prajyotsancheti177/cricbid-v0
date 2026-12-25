import type { ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArchOutline,
  Diya,
  Divider,
  Finial,
  GOLD,
  GOLD_SOFT,
  MehndiCorner,
  MiniGarland,
  Petal,
  useArchClip,
} from "../../../auction-themes/themes/utsav/ornaments";
import type { RegController, RegField, RegPayment, RegSection, RegisterProps } from "../../contract";
import {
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
import { BackLink, CartButton, Medallion, Shell, rise } from "./parts";

/**
 * Utsav registration: the tournament's invitation (nimantran). The host's
 * poster hangs in a carved frame, each section opens under a numbered
 * rosette, the fee sits in a shagun panel, and a registered player is
 * welcomed with lit diyas and a shower of marigold petals.
 */

const KICKER: Record<RegSection, string> = {
  about: "परिचय",
  cricket: "क्रिकेट",
  extra: "कुछ और",
  payment: "शुल्क",
};

const PETALS = ["#f97316", "#f5b316", "#db2777", "#fb923c", "#e2558a"];

/* ── Field pieces ──────────────────────────────────────────────────────── */

const Label = ({ field, as = "label" }: { field: RegField; as?: "label" | "span" }) => {
  const inner = (
    <>
      {field.label}
      {field.required && (
        <>
          <span aria-hidden="true" className="ml-1 text-[#fbbf24]">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </>
      )}
    </>
  );
  const cls = "uts-break block text-[14.5px] font-semibold leading-snug text-[#fff3dc]";
  return as === "label" ? (
    <label htmlFor={regDomId(field.id)} className={cls}>
      {inner}
    </label>
  ) : (
    <span className={cls}>{inner}</span>
  );
};

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p
      id={regNoteId(field.id)}
      className={`mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug ${err ? "font-medium text-[#fda4af]" : "text-[#f6d58b]/80"}`}
    >
      {err && (
        <svg viewBox="0 0 16 16" className="mt-[2px] h-3.5 w-3.5 flex-none" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 4.2v4.6M8 11.2v.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
      <span className="uts-break">{err || field.hint}</span>
    </p>
  );
};

/** A portrait jharokha frame for the picked photo. */
const PhotoFrame = ({ src }: { src: string }) => {
  const { def, clip } = useArchClip();
  return (
    <div className="relative mt-3 h-[168px] w-[126px] flex-none">
      {def}
      <div className="absolute inset-0 overflow-hidden bg-[#3b0a1c]" style={{ clipPath: clip, WebkitClipPath: clip }}>
        <img src={src} alt="Your photo" className="h-full w-full object-cover" />
      </div>
      <ArchOutline className="absolute inset-0 h-full w-full" color={GOLD_SOFT} width={1.8} />
      <Finial className="absolute left-1/2" style={{ width: "12%", top: "-11%", transform: "translateX(-50%)" }} />
    </div>
  );
};

const EmptyArch = () => (
  <div className="relative h-[120px] w-[90px] flex-none" aria-hidden="true">
    <div className="absolute inset-0 flex items-end justify-center pb-4">
      <svg viewBox="0 0 24 24" className="h-9 w-9 text-[#f6d58b]/70" fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="12" cy="9" r="4" />
        <path d="M4.5 21c1.2-4 4.1-6 7.5-6s6.3 2 7.5 6" strokeLinecap="round" />
      </svg>
    </div>
    <ArchOutline className="absolute inset-0 h-full w-full" color={GOLD} width={1.2} dashed />
  </div>
);

/** A label dressed as a cartouche button, for the hidden file inputs. */
const PickButton = ({ field, children }: { field: RegField; children: ReactNode }) => (
  <label htmlFor={regDomId(field.id)} className="uts-cartbtn uts-pick h-12 min-w-[10rem]">
    <span className="uts-edge ut-cart" style={{ ["--ut-notch" as string]: "1em" }}>
      <span className="uts-fill ut-cart text-[15px]" style={{ ["--ut-notch" as string]: "0.95em" }}>
        {children}
      </span>
    </span>
  </label>
);

const UploadIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
  </svg>
);

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const bad = !!reg.errors[field.id];
  const wide = field.wide ? "md:col-span-2" : "";

  if (field.type === "checkbox") {
    return (
      <div className={`min-w-0 ${wide}`}>
        <label
          htmlFor={regDomId(field.id)}
          className={`uts-checkrow flex min-h-[52px] cursor-pointer items-start gap-3 rounded-[14px] px-4 py-3 ${bad ? "uts-bad" : ""}`}
        >
          <input {...regCheckProps(field, reg)} className="uts-check mt-[1px]" />
          <span className="uts-break text-[15px] leading-snug text-[#fff3dc]">
            {field.label}
            {field.required && (
              <>
                <span aria-hidden="true" className="ml-1 text-[#fbbf24]">
                  *
                </span>
                <span className="sr-only"> (required)</span>
              </>
            )}
          </span>
        </label>
        <Note field={field} reg={reg} />
      </div>
    );
  }

  if (field.type === "photo" || field.type === "file") {
    const picked = reg.files[field.id];
    const isPhoto = field.type === "photo";
    return (
      <div className={`min-w-0 ${wide}`}>
        <Label field={field} />
        <input {...regFileProps(field, reg)} className="sr-only" />
        <div className={`uts-drop mt-2 flex min-w-0 flex-wrap items-center gap-4 rounded-[16px] p-4 ${bad ? "uts-bad" : ""}`}>
          {isPhoto ? (
            picked?.previewUrl ? <PhotoFrame src={picked.previewUrl} /> : <EmptyArch />
          ) : picked ? (
            <div className="flex min-w-0 flex-1 basis-[12rem] items-center gap-3">
              {picked.previewUrl ? (
                <img src={picked.previewUrl} alt="" className="h-14 w-14 flex-none rounded-[10px] border border-[#e8b64c]/60 object-cover" />
              ) : (
                <span className="flex h-14 w-14 flex-none items-center justify-center rounded-[10px] border border-[#e8b64c]/60 bg-[#1e0612] text-[11px] font-semibold tracking-[0.12em] text-[#f6d58b]">
                  FILE
                </span>
              )}
              <span className="min-w-0 truncate text-[15px] text-[#fff3dc]" title={picked.name}>
                {picked.name}
              </span>
            </div>
          ) : (
            <span className="flex-1 basis-[12rem] text-[14px] text-[#fff3dc]/75">An image or PDF.</span>
          )}
          <PickButton field={field}>
            <UploadIcon />
            {isPhoto ? (picked ? "Change photo" : "Add photo") : picked ? "Change" : "Upload file"}
          </PickButton>
        </div>
        <Note field={field} reg={reg} />
      </div>
    );
  }

  return (
    <div className={`min-w-0 ${wide}`}>
      <Label field={field} />
      <div className="mt-2">
        {field.type === "select" ? (
          <select {...regSelectProps(field, reg)} className={`uts-input uts-select ${bad ? "uts-bad" : ""}`}>
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ) : field.type === "textarea" ? (
          <textarea {...regTextProps(field, reg)} rows={3} className={`uts-input uts-area ${bad ? "uts-bad" : ""}`} />
        ) : (
          <input {...regTextProps(field, reg)} className={`uts-input ${bad ? "uts-bad" : ""}`} />
        )}
      </div>
      <Note field={field} reg={reg} />
    </div>
  );
};

/* ── Sections ──────────────────────────────────────────────────────────── */

const SectionHead = ({ n, section, title }: { n: number; section: RegSection; title: string }) => (
  <div className="mb-6 flex items-center gap-3.5">
    <Medallion size={52} petal={["#db2777", "#f97316", "#f5b316", "#c0265f"][(n - 1) % 4]}>
      <span className="ut-display ut-num text-[1.15rem] text-[#fff3dc]">{n}</span>
    </Medallion>
    <div className="min-w-0">
      <div lang="hi" className="uts-kicker text-[0.92rem]">
        {KICKER[section]}
      </div>
      <h2 className="ut-display text-[1.55rem] leading-tight text-[#f6d58b] md:text-[1.8rem]">{title}</h2>
    </div>
    <span className="ml-1 hidden h-px flex-1 self-end bg-gradient-to-r from-[#e8b64c]/50 to-transparent sm:mb-3 sm:block" />
  </div>
);

const Grid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid gap-x-5 gap-y-6 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={`ut-panel relative rounded-[24px] px-4 pb-7 pt-6 sm:px-7 sm:pt-7 ${className ?? ""}`}>
    <MehndiCorner className="pointer-events-none absolute left-2 top-2 h-9 w-9 opacity-45" />
    <MehndiCorner className="pointer-events-none absolute right-2 top-2 h-9 w-9 rotate-90 opacity-45" />
    {children}
  </section>
);

const PaymentPanel = ({ pay, reg, fields, n }: { pay: RegPayment; reg: RegController; fields: RegField[]; n: number }) => (
  <Panel className="uts-shagun">
    <SectionHead n={n} section="payment" title="Registration fee" />
    <div className="grid gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-8">
      {pay.qrImage && (
        <div className="order-last flex flex-col items-center gap-3 md:order-none md:items-start">
          <div className="relative rounded-[18px] bg-white p-3 shadow-[0_0_0_1px_rgba(232,182,76,0.8),0_0_0_6px_rgba(30,6,18,0.6),0_0_0_7px_rgba(232,182,76,0.35)]">
            <img src={pay.qrImage} alt="Payment QR code" className="block h-[196px] w-[196px] object-contain" />
          </div>
          {pay.qrDownloadHref && (
            <a
              href={pay.qrDownloadHref}
              download
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-[14px] font-semibold text-[#fcd34d] underline decoration-[#e8b64c]/50 underline-offset-4 hover:text-[#fff3dc]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M12 4v12M7 11l5 5 5-5M4 20h16" />
              </svg>
              Download QR
            </a>
          )}
        </div>
      )}
      <div className="min-w-0">
        {pay.fee && (
          <div>
            <div className="uts-cap">Fee</div>
            <div className="ut-display ut-num mt-1 text-[3rem] leading-none text-[#ffe3a3] md:text-[3.6rem]">{pay.fee}</div>
          </div>
        )}
        {pay.upiId && (
          <div className={pay.fee ? "mt-5" : ""}>
            <div className="uts-cap">UPI ID</div>
            <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-2">
              <code className="min-w-0 select-all break-all rounded-[10px] border border-[#e8b64c]/45 bg-[#1e0612]/80 px-3 py-2 font-mono text-[15px] text-[#fff3dc]">
                {pay.upiId}
              </code>
              <button type="button" onClick={reg.copyUpi} className="uts-pill min-h-[44px]" aria-live="polite">
                {reg.copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {pay.payHref && (
          <a href={pay.payHref} className="uts-cartbtn uts-primary mt-5 h-12 w-full sm:w-auto">
            <span className="uts-edge ut-cart" style={{ ["--ut-notch" as string]: "1em" }}>
              <span className="uts-fill ut-cart text-[15px]" style={{ ["--ut-notch" as string]: "0.95em" }}>
                Pay with any UPI app
              </span>
            </span>
          </a>
        )}
        {pay.text && <p className="mt-5 whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#fff3dc]/85">{pay.text}</p>}
      </div>
    </div>
    {fields.length > 0 && (
      <div className="mt-7 border-t border-[#e8b64c]/20 pt-6">
        <Grid fields={fields} reg={reg} />
      </div>
    )}
  </Panel>
);

/* ── States ────────────────────────────────────────────────────────────── */

const PetalShower = () => (
  <div className="pointer-events-none absolute inset-x-0 top-0 h-[120%] overflow-hidden" aria-hidden="true">
    {Array.from({ length: 22 }, (_, i) => {
      const x = (i * 37) % 100;
      return (
        <motion.div
          key={i}
          className="absolute top-0"
          style={{ left: `${x}%`, width: 14 + (i % 3) * 4 }}
          initial={{ y: -40, opacity: 0, rotate: i * 40 }}
          animate={{ y: 420 + (i % 5) * 50, opacity: [0, 1, 1, 0], rotate: i * 40 + 220 }}
          transition={{ duration: 2.6 + (i % 4) * 0.4, delay: 0.2 + (i % 7) * 0.12, ease: "easeOut" }}
        >
          <Petal color={PETALS[i % PETALS.length]} className="w-full" />
        </motion.div>
      );
    })}
  </div>
);

const Done = ({ reg, name, motionOn }: { reg: RegController; name: string; motionOn: boolean }) => {
  const who = reg.registeredAs;
  return (
    <motion.section
      {...rise(0.05)}
      className="ut-panel relative mx-auto max-w-2xl overflow-hidden rounded-[28px] px-5 pb-10 pt-12 text-center sm:px-10"
      aria-live="polite"
    >
      {motionOn && <PetalShower />}
      <MiniGarland className="pointer-events-none absolute inset-x-8 top-1 h-5 w-[calc(100%-4rem)]" count={30} />
      <div className="relative flex items-end justify-center gap-5">
        <Diya size={40} />
        <Medallion size={132} petal="#f97316" spin={motionOn}>
          <svg viewBox="0 0 24 24" className="h-12 w-12 text-[#ffe3a3]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </Medallion>
        <Diya size={40} />
      </div>
      <div lang="hi" className="uts-kicker relative mt-6 text-[1.1rem]">
        स्वागत है
      </div>
      <h1 className="ut-display uts-break relative mt-1 text-[clamp(2rem,6vw,3rem)] leading-[1.08] text-[#fff3dc]">
        Welcome, {who?.name ?? "player"}
      </h1>
      <p className="relative mt-2 text-[15px] text-[#f6d58b]/90">
        You are registered for <span className="font-semibold text-[#fff3dc]">{name}</span>.
      </p>
      {who?.serial != null && (
        <div className="relative mt-5 inline-flex items-center gap-2 rounded-full border border-[#e8b64c]/60 bg-[#1e0612]/70 px-5 py-2.5">
          <span className="uts-cap !text-[11px]">Registration #</span>
          <span className="ut-display ut-num text-[1.5rem] leading-none text-[#ffe3a3]">{who.serial}</span>
        </div>
      )}
      <Divider className="relative mx-auto mt-6 h-3 w-44" />
      <p className="relative mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[#fff3dc]/90">
        Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
      </p>
    </motion.section>
  );
};

const Closed = ({ props }: { props: RegisterProps }) => {
  const t = props.data.tournament;
  return (
    <Shell props={props}>
      <motion.section
        {...rise(0.05)}
        className="ut-panel relative mx-auto mt-6 flex max-w-xl flex-col items-center overflow-hidden rounded-[28px] px-6 pb-10 pt-10 text-center"
      >
        <MehndiCorner className="pointer-events-none absolute left-2 top-2 h-10 w-10 opacity-45" />
        <MehndiCorner className="pointer-events-none absolute right-2 top-2 h-10 w-10 rotate-90 opacity-45" />
        <div className="flex items-end gap-4">
          <Diya lit={false} size={52} />
          <Diya lit={false} size={68} />
          <Diya lit={false} size={52} />
        </div>
        <div lang="hi" className="uts-kicker mt-5 text-[1.05rem]">
          पंजीकरण बंद
        </div>
        <h1 className="ut-display ut-balance uts-break mt-1 text-[clamp(1.8rem,5vw,2.5rem)] leading-[1.1] text-[#fff3dc]">
          Registration for {t.name} is closed
        </h1>
        <Divider className="mt-4 h-3 w-40" />
        <p className="mt-4 max-w-sm text-[15px] text-[#fff3dc]/80">
          The organiser is no longer taking new players. The auction and the teams are still on the tournament page.
        </p>
        <CartButton primary onClick={() => props.helpers.go.tournament()} className="mt-7">
          Back to the tournament
        </CartButton>
      </motion.section>
    </Shell>
  );
};

/* ── Page ──────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, form, reg, motionOn } = props;
  const t = data.tournament;
  if (!form.open) return <Closed props={props} />;

  const place = placeOf(t);
  const groups = regSections(form);
  const progress = regProgress(form, reg);
  const hasAside = !!form.posterImage || !!form.formNote || form.profileLogin;
  const submitting = reg.status === "submitting";

  if (reg.status === "done") {
    return (
      <Shell props={props}>
        <Done reg={reg} name={t.name} motionOn={motionOn} />
      </Shell>
    );
  }

  return (
    <Shell props={props}>
      <BackLink onClick={() => helpers.go.tournament()}>{t.name}</BackLink>

      <motion.header {...rise(0.05)} className="min-w-0">
        <div lang="hi" className="uts-kicker text-[1.05rem] md:text-[1.2rem]">
          खिलाड़ी पंजीकरण
        </div>
        <h1
          className="ut-display ut-balance mt-1 text-[clamp(2.2rem,6vw,4rem)] leading-[1.04] text-[#fff3dc]"
          style={{ textShadow: "0 0.05em 0.3em rgba(20,2,10,0.6)" }}
        >
          Player registration
        </h1>
        <div className="ut-display uts-break mt-2 text-[clamp(1.25rem,3vw,1.7rem)] leading-tight text-[#f6d58b]">{t.name}</div>
        <Divider className="mt-3 h-3 w-48" />
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="ut-chip max-w-full text-[12.5px]">Auction {helpers.formatDate(t.auctionDate)}</span>
          {place && (
            <span className="ut-chip uts-break max-w-full !whitespace-normal text-[12.5px]">{place}</span>
          )}
        </div>
      </motion.header>

      <div
        className={`mt-8 grid gap-6 md:mt-10 ${hasAside ? "lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10" : "max-w-3xl"}`}
      >
        {hasAside && (
          <motion.aside {...rise(0.12)} className="flex min-w-0 flex-col gap-5">
            {form.posterImage && (
              <div className="uts-poster relative rounded-[22px] p-2.5">
                <img
                  src={form.posterImage}
                  alt={`${t.name} poster`}
                  className="mx-auto block max-h-[60vh] w-full rounded-[14px] object-contain lg:max-h-[72vh]"
                />
              </div>
            )}
            {form.formNote && (
              <div className="ut-panel relative rounded-[20px] px-5 py-5">
                <MehndiCorner className="pointer-events-none absolute right-2 top-2 h-8 w-8 rotate-90 opacity-45" />
                <h2 className="ut-display text-[1.3rem] leading-tight text-[#f6d58b]">Before you register</h2>
                <p className="uts-break mt-2 whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#fff3dc]/90">{form.formNote}</p>
              </div>
            )}
            {form.profileLogin && (
              <div className="flex flex-col gap-3 rounded-[20px] border border-dashed border-[#e8b64c]/55 bg-[#1e0612]/55 px-5 py-4 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
                <p className="min-w-0 flex-1 text-[14.5px] leading-snug text-[#fff3dc]/90">
                  <span className="font-semibold text-[#fff3dc]">Have a CricBid profile?</span> Log in to fill this in.
                </p>
                <CartButton onClick={reg.openProfileLogin} className="w-full sm:w-auto lg:w-full">
                  Log in to your profile
                </CartButton>
              </div>
            )}
          </motion.aside>
        )}

        <motion.form
          {...rise(0.18)}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            reg.submit();
          }}
          className="uts-form flex min-w-0 flex-col gap-6"
        >
          {groups.map((g, i) =>
            g.key === "payment" && form.payment ? (
              <PaymentPanel key={g.key} pay={form.payment} reg={reg} fields={g.fields} n={i + 1} />
            ) : (
              <Panel key={g.key}>
                <SectionHead n={i + 1} section={g.key} title={g.title} />
                <Grid fields={g.fields} reg={reg} />
              </Panel>
            ),
          )}

          {reg.error && (
            <div className="rounded-[18px] border-2 border-[#fb7185] bg-[#3a0614]/90 px-5 py-4" role="alert">
              <div className="flex items-start gap-3">
                <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 flex-none text-[#fda4af]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 3 2.5 20h19L12 3Z" strokeLinejoin="round" />
                  <path d="M12 10v4.5M12 17.2v.3" strokeLinecap="round" />
                </svg>
                <div className="min-w-0">
                  <p className="uts-break text-[15px] font-semibold leading-snug text-[#ffe4e6]">{reg.error}</p>
                  {reg.errorId && (
                    <p className="mt-2 text-[13.5px] leading-snug text-[#fecdd3]">
                      Error ID: <span className="select-all font-mono text-[#fff3dc]">{reg.errorId}</span> — share this with the organiser if you need help.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="ut-bar w-full sm:w-56">
                <span
                  style={{
                    transform: `scaleX(${progress.share})`,
                    background: `linear-gradient(90deg, ${GOLD}, #f97316, #db2777)`,
                  }}
                />
              </div>
              <div className="mt-1.5 text-[13px] text-[#f6d58b]/85">
                {progress.done} of {progress.total} required filled
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting || undefined}
              className="uts-cartbtn uts-primary uts-submit h-14 w-full sm:w-auto sm:min-w-[16rem]"
            >
              <span className="uts-edge ut-cart" style={{ ["--ut-notch" as string]: "1.1em" }}>
                <span className="uts-fill ut-cart text-[17px]" style={{ ["--ut-notch" as string]: "1.05em" }}>
                  {submitting ? (
                    <>
                      <span className="uts-spinner" aria-hidden="true" />
                      Registering…
                    </>
                  ) : (
                    <>
                      Register to play
                      <span aria-hidden="true" className="uts-cta-arrow inline-block">
                        →
                      </span>
                    </>
                  )}
                </span>
              </span>
            </button>
          </div>
        </motion.form>
      </div>
    </Shell>
  );
};

export default Register;
