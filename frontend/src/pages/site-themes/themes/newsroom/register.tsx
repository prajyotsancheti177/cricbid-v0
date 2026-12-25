import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { RegField, RegPayment, RegisterProps, RegController, SiteTournament, SiteHelpers } from "../../contract";
import { placeOf, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps } from "../../kit";
import { BackTab, EASE_OUT, FillBar, Logo, NoSignal, Shell, rise } from "./parts";

/**
 * NEWSROOM — the sign-up desk. The registration form is CricBid 24's call-in
 * line: the page title is a lower third, every section is a numbered segment
 * of the rundown, the poster sits in a studio monitor and the fee is a
 * broadcast price graphic. The fields themselves are plain paper slips with
 * ink text: readable first, on-brand second.
 */

const SEGMENT_TITLE: Record<string, string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "Registration fee",
};

const dateTime = (iso: string) => {
  const d = new Date(iso || "");
  if (!iso || Number.isNaN(+d)) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();
};

/* ── Heading: a lower third ───────────────────────────────────────────── */

const Heading = ({ t, helpers, tab }: { t: SiteTournament; helpers: SiteHelpers; tab: string }) => {
  const time = dateTime(t.auctionDate);
  const place = placeOf(t);
  return (
    <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
      <div className="flex flex-wrap items-end gap-1.5">
        <span className="sn-tab sn-tab--red h-9 text-[19px]">{tab}</span>
        <span className="sn-tab sn-tab--dark sn-tnum h-7 text-[14px] not-italic tracking-[0.1em] ring-1 ring-white/15">
          {t.auctionDate ? `Auction ${helpers.formatDate(t.auctionDate)}${time ? ` · ${time}` : ""}` : "Auction date TBA"}
        </span>
      </div>
      <div className="flex items-stretch">
        <h1 className="sn-headbar min-w-0 flex-1 break-words px-3 pb-1.5 pt-3 sm:px-4">
          <span className="block text-[clamp(1rem,2.4vw,1.25rem)] tracking-[0.12em] text-[var(--sn-red-deep)]">Player registration</span>
          <span className="block text-[clamp(2rem,5.6vw,4rem)]">{t.name}</span>
          <span className="sn-wipe" />
        </h1>
        <Logo className="hidden w-20 shrink-0 flex-col text-[22px] sm:flex" />
      </div>
      {place && (
        <div className="sn-subbar flex items-center gap-3 px-3 py-2.5 text-[15px] sm:px-4 sm:text-[16px]">
          <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--sn-red)]" aria-hidden />
          <span className="min-w-0 break-words">{place}</span>
        </div>
      )}
    </motion.div>
  );
};

/* ── Field pieces ─────────────────────────────────────────────────────── */

const Req = () => (
  <>
    <span className="ml-1 text-[var(--sn-red-soft)]" aria-hidden>
      *
    </span>
    <span className="sr-only"> (required)</span>
  </>
);

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return <span id={regNoteId(field.id)} hidden />;
  return (
    <p id={regNoteId(field.id)} className={`mt-1.5 flex items-start gap-1.5 text-[15px] leading-snug ${err ? "font-semibold text-[var(--sn-red-soft)]" : "text-white/70"}`}>
      {err && (
        <span className="sn-cond mt-[1px] shrink-0 bg-[var(--sn-red)] px-1.5 text-[12px] font-extrabold uppercase italic tracking-[0.08em] text-white" aria-hidden>
          Fix
        </span>
      )}
      <span className="min-w-0 break-words">{err || field.hint}</span>
    </p>
  );
};

const Label = ({ field, children }: { field: RegField; children?: ReactNode }) => (
  <label htmlFor={regDomId(field.id)} className="sn-reg-label mb-2 block">
    {children ?? field.label}
    {field.required && <Req />}
  </label>
);

/** A photo: a portrait studio monitor with the picked image on screen. */
const PhotoField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const bad = !!reg.errors[field.id];
  return (
    <div>
      <Label field={field}>{field.label}</Label>
      <input {...regFileProps(field, reg)} className="sr-only sn-reg-file" />
      <div className="flex flex-wrap items-end gap-4">
        <div className={`sn-monitor aspect-[4/5] w-[132px] shrink-0 sm:w-[150px] ${bad ? "ring-2 ring-[var(--sn-red)]" : ""}`}>
          {picked?.previewUrl ? (
            <img src={picked.previewUrl} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="sn-stripes absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/70" aria-hidden>
              <svg viewBox="0 0 40 40" className="h-12 w-12" fill="currentColor">
                <circle cx="20" cy="14" r="7.5" />
                <path d="M5 38c1.5-8.5 7.6-13 15-13s13.5 4.5 15 13z" />
              </svg>
              <span className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em]">No signal</span>
            </div>
          )}
          <span className="sn-bracket tl" />
          <span className="sn-bracket br" />
          {picked && (
            <span className="sn-tab sn-tab--red absolute bottom-0 left-0 z-[5] h-6 text-[13px]">
              <span className="sr-only">Photo </span>On air
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          {picked && <span className="sn-cond max-w-full truncate text-[14px] font-semibold uppercase tracking-[0.08em] text-white/70">{picked.name}</span>}
          <label htmlFor={regDomId(field.id)} className={`sn-reg-btn ${picked ? "sn-reg-btn--ghost" : "sn-reg-btn--red"}`}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
              <path d="M7 3h6l1.5 2H18v12H2V5h3.5zM10 7.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" />
            </svg>
            {picked ? "Change photo" : "Add photo"}
          </label>
        </div>
      </div>
      <Note field={field} reg={reg} />
    </div>
  );
};

/** Any other upload: a slip with a thumbnail (or a document mark) and the file name. */
const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const bad = !!reg.errors[field.id];
  return (
    <div>
      <Label field={field}>{field.label}</Label>
      <input {...regFileProps(field, reg)} className="sr-only sn-reg-file" />
      <div className={`sn-reg-drop flex min-w-0 items-center gap-3 p-3 ${bad ? "is-bad" : ""}`}>
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden bg-black/40 ring-1 ring-inset ring-white/15">
          {picked?.previewUrl ? (
            <img src={picked.previewUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-7 w-7 text-white/70" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M6 2h8l5 5v15H6z" />
              <path d="M14 2v5h5" />
              {!picked && <path d="M12.5 11v7M9.5 14l3-3 3 3" />}
            </svg>
          )}
        </div>
        <div className="min-w-0 flex-1">
          {picked ? (
            <>
              <div className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--sn-red-soft)]">Received</div>
              <div className="truncate text-[16px] font-semibold text-white">{picked.name}</div>
            </>
          ) : (
            <div className="text-[15px] leading-snug text-white/75">Image or PDF</div>
          )}
        </div>
        <label htmlFor={regDomId(field.id)} className={`sn-reg-btn shrink-0 ${picked ? "sn-reg-btn--ghost" : "sn-reg-btn--paper"}`}>
          {picked ? "Change" : "Upload"}
        </label>
      </div>
      <Note field={field} reg={reg} />
    </div>
  );
};

const CheckField = ({ field, reg }: { field: RegField; reg: RegController }) => (
  <div>
    <label htmlFor={regDomId(field.id)} className={`sn-reg-checkrow flex min-h-[56px] cursor-pointer items-start gap-3 px-3.5 py-3.5 ${reg.errors[field.id] ? "is-bad" : ""}`}>
      <input {...regCheckProps(field, reg)} className="sn-reg-check" />
      <span className="min-w-0 break-words pt-0.5 text-[17px] font-semibold leading-snug text-white">
        {field.label}
        {field.required && <Req />}
      </span>
    </label>
    <Note field={field} reg={reg} />
  </div>
);

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const span = field.wide ? "md:col-span-2" : "";
  let body: ReactNode;
  switch (field.type) {
    case "photo":
      body = <PhotoField field={field} reg={reg} />;
      break;
    case "file":
      body = <FileField field={field} reg={reg} />;
      break;
    case "checkbox":
      body = <CheckField field={field} reg={reg} />;
      break;
    case "select": {
      const empty = String(reg.values[field.id] ?? "") === "";
      body = (
        <div>
          <Label field={field} />
          <select {...regSelectProps(field, reg)} className={`sn-reg-field ${empty ? "is-empty" : ""}`}>
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <Note field={field} reg={reg} />
        </div>
      );
      break;
    }
    case "textarea":
      body = (
        <div>
          <Label field={field} />
          <textarea {...regTextProps(field, reg)} rows={3} className="sn-reg-field" />
          <Note field={field} reg={reg} />
        </div>
      );
      break;
    default:
      body = (
        <div>
          <Label field={field} />
          <input {...regTextProps(field, reg)} className="sn-reg-field" />
          <Note field={field} reg={reg} />
        </div>
      );
  }
  return <div className={`min-w-0 ${span}`}>{body}</div>;
};

const FieldGrid = ({ fields, reg }: { fields: RegField[]; reg: RegController }) =>
  fields.length ? (
    <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
      {fields.map((f) => (
        <Field key={f.id} field={f} reg={reg} />
      ))}
    </div>
  ) : null;

/** A rundown segment: number tab, title tab, hairline. */
const SegmentHead = ({ n, title, id, meta }: { n: number; title: string; id: string; meta?: ReactNode }) => (
  <div className="mb-0 flex items-end gap-0">
    <span className="sn-tab sn-tab--paper sn-tnum h-9 pl-2.5 text-[18px] not-italic" aria-hidden>
      {String(n).padStart(2, "0")}
    </span>
    <h2 id={id} className="sn-tab sn-tab--red -ml-2 h-9 min-w-0 text-[18px] sm:text-[19px]">
      <span className="truncate">{title}</span>
    </h2>
    <span className="mb-[5px] h-px min-w-4 flex-1 bg-white/15" />
    {meta && <span className="sn-cond mb-1 ml-3 shrink-0 text-[13px] font-bold uppercase tracking-[0.14em] text-white/60">{meta}</span>}
  </div>
);

/* ── Payment: the price graphic ───────────────────────────────────────── */

const PaymentPanel = ({ pay, reg }: { pay: RegPayment; reg: RegController }) => (
  <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6">
    {pay.qrImage && (
      <div className="flex flex-col items-center gap-2 sm:items-start">
        <div className="bg-white p-3 shadow-[0_0_0_4px_var(--sn-red)]">
          <img src={pay.qrImage} alt="UPI QR code for the registration fee" className="block h-[200px] w-[200px] object-contain" />
        </div>
        {pay.qrDownloadHref && (
          <a href={pay.qrDownloadHref} download="registration-qr" className="sn-reg-btn sn-reg-btn--ghost sn-focus w-full !min-h-[44px] text-[15px] sm:w-[224px]">
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
              <path d="M9 2h2v9l3-3 1.4 1.4L10 14.8 4.6 9.4 6 8l3 3zM3 16h14v2H3z" />
            </svg>
            Download QR
          </a>
        )}
      </div>
    )}
    <div className="flex min-w-0 flex-col gap-4">
      {pay.fee && (
        <div className="flex items-stretch self-start">
          <span className="sn-cond flex items-center bg-[var(--sn-paper)] px-3 text-[15px] font-extrabold uppercase tracking-[0.12em] text-[var(--sn-ink)]">Fee</span>
          <span className="sn-cond sn-tnum bg-[var(--sn-red)] px-4 py-1 text-[clamp(2.4rem,8vw,3.4rem)] font-black italic leading-none text-white">{pay.fee}</span>
        </div>
      )}
      {pay.upiId && (
        <div>
          <div className="sn-cond mb-1.5 text-[14px] font-bold uppercase tracking-[0.14em] text-white/70">UPI ID</div>
          <div className="flex min-w-0 items-stretch">
            <span className="sn-reg-mono flex min-h-[48px] min-w-0 flex-1 select-all items-center break-all bg-black/40 px-3 text-[16px] text-white ring-1 ring-inset ring-white/20">{pay.upiId}</span>
            <button type="button" onClick={reg.copyUpi} className="sn-reg-btn sn-reg-btn--paper sn-focus shrink-0 !min-h-[48px] min-w-[96px]" aria-live="polite">
              {reg.copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
      {pay.payHref && (
        <a href={pay.payHref} className="sn-reg-btn sn-reg-btn--red sn-focus w-full !min-h-[52px] text-[18px] sm:w-auto sm:self-start">
          Pay with any UPI app
          <svg viewBox="0 0 10 10" className="h-3 w-3" fill="currentColor" aria-hidden>
            <path d="M3 0l5 5-5 5V0z" />
          </svg>
        </a>
      )}
      {pay.text && <p className="sn-reg-pre border-l-4 border-[var(--sn-red)] bg-white/[0.04] px-3 py-2 text-[16px] leading-relaxed text-white/85">{pay.text}</p>}
    </div>
  </div>
);

/* ── Done: the breaking-news confirmation ─────────────────────────────── */

const Confirmed = ({ reg, t, motionOn }: { reg: RegController; t: SiteTournament; motionOn: boolean }) => {
  const who = reg.registeredAs;
  const name = who?.name ?? "";
  const photo = Object.values(reg.files).find((f) => f?.previewUrl)?.previewUrl ?? null;
  const ini = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <motion.section
      initial={motionOn ? { opacity: 0, y: 18 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="mx-auto max-w-[980px]"
      aria-labelledby="sn-reg-done"
    >
      <div className="grid gap-0 overflow-hidden bg-[rgba(17,19,24,0.94)] ring-1 ring-inset ring-white/10 md:grid-cols-[260px_minmax(0,1fr)]">
        <div className="sn-monitor aspect-[4/5] w-full max-md:mx-auto max-md:mt-5 max-md:max-w-[168px] md:aspect-auto md:h-full md:min-h-[340px]">
          {photo ? (
            <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="sn-initials absolute inset-0 flex items-center justify-center text-[clamp(3.5rem,12vw,5rem)]" aria-hidden>
              {ini || "CB"}
            </div>
          )}
          <div className="sn-scan absolute inset-0 opacity-30" />
          <span className="sn-bracket tl" />
          <span className="sn-bracket tr" />
          <span className="sn-bracket bl" />
          <span className="sn-bracket br" />
          <span className="sn-tab sn-tab--red absolute left-0 top-3 z-[5] h-7 text-[15px]">Confirmed</span>
        </div>
        <div className="flex min-w-0 flex-col justify-center p-4 sm:p-7">
          <span className="sn-tab sn-tab--red h-9 self-start text-[19px]">Breaking</span>
          <h1 id="sn-reg-done" className="sn-headbar break-words px-3 pb-1.5 pt-3 text-[clamp(2rem,5.4vw,3.6rem)]">
            {name} is in
            <span className="sn-wipe" />
          </h1>
          <div className="sn-subbar flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-[16px]">
            <span className="min-w-0 break-words">Registered for {t.name}</span>
          </div>
          {who?.serial != null && (
            <div className="mt-5 flex items-stretch self-start">
              <span className="sn-cond flex items-center bg-[var(--sn-paper)] px-3 text-[15px] font-extrabold uppercase tracking-[0.12em] text-[var(--sn-ink)]">Registration #</span>
              <span className="sn-cond sn-tnum bg-[var(--sn-red)] px-4 py-1 text-[clamp(2.6rem,8vw,3.8rem)] font-black italic leading-none text-white">
                {who.serial}
              </span>
            </div>
          )}
          <p className="mt-5 border-l-4 border-[var(--sn-red)] bg-white/[0.05] px-3 py-2.5 text-[17px] leading-relaxed text-white/90">
            Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your records.
          </p>
        </div>
      </div>
    </motion.section>
  );
};

/* ── The page ─────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, motionOn, form, reg } = props;
  const t = data.tournament;

  if (!form.open) {
    return (
      <Shell props={props} active="tournaments">
        <div className="sn-reg">
          <BackTab label="Tournament" onClick={() => helpers.go.tournament()} />
          <div className="mx-auto max-w-[880px]">
            <NoSignal
              headline={`Registration for ${t.name} is closed`}
              sub="The organiser has stopped taking new players."
              action={
                <button type="button" onClick={() => helpers.go.tournament()} className="sn-reg-btn sn-reg-btn--red sn-focus">
                  Back to the tournament
                </button>
              }
            />
          </div>
        </div>
      </Shell>
    );
  }

  if (reg.status === "done" && reg.registeredAs) {
    return (
      <Shell props={props} active="tournaments">
        <div className="sn-reg">
          <BackTab label="Tournament" onClick={() => helpers.go.tournament()} />
          <Confirmed reg={reg} t={t} motionOn={motionOn} />
        </div>
      </Shell>
    );
  }

  const groups = regSections(form);
  const progress = regProgress(form, reg);
  const busy = reg.status === "submitting";
  const side = !!form.posterImage || !!form.formNote;

  const briefing = side && (
    <motion.aside {...rise(1)} className="flex min-w-0 flex-col gap-5" aria-label="About this tournament's registration">
      {form.posterImage && (
        <figure className="sn-monitor p-2 sm:p-3">
          <span className="sn-bracket tl" />
          <span className="sn-bracket tr" />
          <span className="sn-bracket bl" />
          <span className="sn-bracket br" />
          <img src={form.posterImage} alt={`${t.name} poster`} className="relative z-[1] mx-auto block max-h-[60vh] w-auto max-w-full object-contain lg:max-h-[72vh]" />
          <figcaption className="sr-only">Tournament poster</figcaption>
        </figure>
      )}
      {form.formNote && (
        <div className="sn-reg-panel px-4 pb-4 pt-3">
          <h2 className="sn-tab sn-tab--dark -ml-4 -mt-3 mb-3 h-8 text-[17px] ring-1 ring-white/10">Before you register</h2>
          <p className="sn-reg-pre text-[16px] leading-relaxed text-white/90">{form.formNote}</p>
        </div>
      )}
    </motion.aside>
  );

  return (
    <Shell props={props} active="tournaments">
      <div className="sn-reg">
        <BackTab label="Tournament" onClick={() => helpers.go.tournament()} />
        <div className={side ? "" : "mx-auto max-w-[860px]"}>
          <Heading t={t} helpers={helpers} tab="Sign-up desk" />
        </div>

        <div className={`mt-6 grid gap-6 md:mt-8 ${side ? "lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-8" : "mx-auto max-w-[860px]"}`}>
          {briefing}

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              reg.submit();
            }}
            className="sn-reg-form flex min-w-0 flex-col gap-7"
            aria-label={`Player registration for ${t.name}`}
          >
            {form.profileLogin && (
              <motion.div {...rise(2)} className="flex flex-wrap items-center gap-3 bg-[var(--sn-paper)] p-3 pl-4 text-[var(--sn-ink)] shadow-[inset_4px_0_0_var(--sn-red)]">
                <p className="min-w-0 flex-1 basis-[14rem] text-[16px] font-semibold leading-snug">
                  Have a CricBid profile? <span className="font-medium text-[#41454d]">Log in to fill this in.</span>
                </p>
                <button type="button" onClick={reg.openProfileLogin} className="sn-reg-btn sn-reg-btn--red sn-focus shrink-0">
                  <Logo className="h-5 w-8 text-[10px] ring-1 ring-white/60" />
                  Log in
                </button>
              </motion.div>
            )}

            {groups.map((g, i) => {
              const id = `sn-reg-seg-${g.key}`;
              const title = SEGMENT_TITLE[g.key] ?? g.title;
              const required = g.fields.filter((f) => f.required).length;
              return (
                <motion.section key={g.key} {...rise(i + 3)} aria-labelledby={id}>
                  <SegmentHead n={i + 1} title={title} id={id} meta={g.key !== "payment" && required ? `${required} required` : undefined} />
                  <div className="sn-reg-panel p-4 sm:p-6">
                    {g.key === "payment" && form.payment ? (
                      <div className="flex flex-col gap-6">
                        <PaymentPanel pay={form.payment} reg={reg} />
                        {g.fields.length > 0 && (
                          <div className="border-t border-dashed border-white/20 pt-5">
                            <FieldGrid fields={g.fields} reg={reg} />
                          </div>
                        )}
                      </div>
                    ) : (
                      <FieldGrid fields={g.fields} reg={reg} />
                    )}
                  </div>
                </motion.section>
              );
            })}

            {/* the send desk */}
            <div className="flex flex-col gap-3">
              {reg.error && (
                <div className="bg-[var(--sn-paper)] text-[var(--sn-ink)] shadow-[inset_6px_0_0_var(--sn-red)]">
                  <div className="sn-cond flex items-center gap-2 bg-[var(--sn-red)] px-3 py-1.5 text-[16px] font-extrabold uppercase italic tracking-[0.08em] text-white">
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
                      <path d="M10 1l9.5 17H.5zM9 7v5h2V7zm0 6.5V16h2v-2.5z" />
                    </svg>
                    Not registered
                  </div>
                  <div className="px-4 py-3 pl-5">
                    <p className="text-[17px] font-semibold leading-snug">{reg.error}</p>
                    {reg.errorId && (
                      <p className="mt-2 text-[15px] leading-snug text-[#3a3e47]">
                        Error ID: <span className="sn-reg-mono select-all bg-[#e6e3da] px-1.5 py-0.5 font-semibold text-[var(--sn-ink)]">{reg.errorId}</span> — share this with the organiser if you
                        need help.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="submit" disabled={busy} aria-busy={busy || undefined} className="sn-reg-submit sn-focus flex h-16 w-full items-center justify-center gap-3 bg-[var(--sn-red)] pl-6 pr-9 text-[24px] text-white sm:w-auto sm:min-w-[300px]">
                  {busy ? (
                    <>
                      <span className="flex gap-1" aria-hidden>
                        <span className="sn-reg-busy h-3 w-3 bg-white" />
                        <span className="sn-reg-busy h-3 w-3 bg-white [animation-delay:0.15s]" />
                        <span className="sn-reg-busy h-3 w-3 bg-white [animation-delay:0.3s]" />
                      </span>
                      Registering…
                    </>
                  ) : (
                    <>
                      Register
                      <svg viewBox="0 0 10 10" className="h-4 w-4" fill="currentColor" aria-hidden>
                        <path d="M3 0l5 5-5 5V0z" />
                      </svg>
                    </>
                  )}
                </button>
                {progress.total > 0 && (
                  <div className="flex min-w-0 flex-1 items-center gap-3 sm:pl-2">
                    <span className="sn-cond sn-tnum shrink-0 text-[15px] font-bold uppercase tracking-[0.1em] text-white/75">
                      {progress.done}/{progress.total} required
                    </span>
                    <FillBar share={progress.share} colour="var(--sn-red)" className="h-1.5 min-w-[60px] flex-1" />
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </Shell>
  );
};

export default Register;
