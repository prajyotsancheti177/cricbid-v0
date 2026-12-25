import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type {
  RegController,
  RegField,
  RegForm,
  RegPayment,
  RegisterProps,
} from "../../contract";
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
import {
  EASE,
  Gavel,
  Hairframe,
  Masthead,
  Ornament,
  ROMAN,
  Shell,
  Sheen,
  rise,
} from "./parts";

/*
 * GALA — the entry form. A player putting their name down for the evening
 * sale fills in the house's entry card: numbered chapters in Bodoni, labels
 * in Cormorant, ink-dark fields with a gold hairline. The poster hangs beside
 * it in a gilt frame; the fee is a framed card with the QR on a white tile.
 * Once entered, the gavel falls once and the entry number is engraved.
 */

const SECTION_TITLE: Record<RegSectionGroup["key"], string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "The registration fee",
};

/* ── A field's label and note ─────────────────────────────────────────── */

const FieldLabel = ({ field }: { field: RegField }) => (
  <label
    htmlFor={regDomId(field.id)}
    className="g-reg-label mb-2 block"
    style={{ overflowWrap: "anywhere" }}
  >
    {field.label}
    {field.required && (
      <>
        <span aria-hidden className="g-reg-req">
          {" "}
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
    <p
      id={regNoteId(field.id)}
      className={err ? "g-reg-err mt-2" : "g-reg-hint mt-2"}
    >
      {err ? (
        <>
          <span aria-hidden className="g-diamond mr-2 !h-[5px] !w-[5px] !bg-[#f0a58f] align-middle" />
          {err}
        </>
      ) : (
        field.hint
      )}
    </p>
  );
};

/* ── Controls ─────────────────────────────────────────────────────────── */

const Chevron = () => (
  <svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    aria-hidden
    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#d4af37]"
  >
    <path
      d="M3.5 6 L8 10.5 L12.5 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Photo or file: a hidden input behind a gilt label-button. */
const Upload = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const isPhoto = field.type === "photo";
  const id = regDomId(field.id);
  const btn = (text: string) => (
    <label
      htmlFor={id}
      className="g-btn-ghost g-sc g-reg-pick cursor-pointer text-[11px]"
    >
      {text}
    </label>
  );

  if (isPhoto) {
    return (
      <div className="flex items-end gap-5">
        <input {...regFileProps(field, reg)} className="peer sr-only" />
        <div
          className={`g-reg-frame relative aspect-[3/4] w-[128px] shrink-0 overflow-hidden sm:w-[148px] ${reg.errors[field.id] ? "g-reg-frame-err" : ""}`}
        >
          {picked?.previewUrl ? (
            <img
              src={picked.previewUrl}
              alt="Your chosen photo"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="g-monogram flex h-full w-full items-end justify-center" aria-hidden>
              <svg viewBox="0 0 60 80" className="h-[78%] w-[78%] opacity-60">
                <circle cx="30" cy="27" r="13" fill="none" stroke="#d4af37" strokeWidth="0.9" />
                <path
                  d="M6 80 C6 58 17 48 30 48 C43 48 54 58 54 80"
                  fill="none"
                  stroke="#d4af37"
                  strokeWidth="0.9"
                />
              </svg>
            </div>
          )}
          <div className="g-beam pointer-events-none absolute inset-0" />
        </div>
        <div className="min-w-0 pb-1 peer-focus-visible:[&_label]:outline peer-focus-visible:[&_label]:outline-1 peer-focus-visible:[&_label]:outline-offset-[3px] peer-focus-visible:[&_label]:outline-[#d4af37]">
          {picked && (
            <p className="g-gara mb-3 truncate text-[16px] italic g-mute">
              {picked.name}
            </p>
          )}
          {btn(picked ? "Change photo" : "Add photo")}
        </div>
      </div>
    );
  }

  return (
    <div>
      <input {...regFileProps(field, reg)} className="peer sr-only" />
      <div
        className={`g-reg-filebox flex min-h-[72px] items-center gap-4 p-3 peer-focus-visible:[&_label]:outline peer-focus-visible:[&_label]:outline-1 peer-focus-visible:[&_label]:outline-offset-[3px] peer-focus-visible:[&_label]:outline-[#d4af37] ${reg.errors[field.id] ? "g-reg-frame-err" : ""}`}
      >
        {picked?.previewUrl ? (
          <img
            src={picked.previewUrl}
            alt=""
            className="h-14 w-14 shrink-0 border border-[rgba(212,175,55,0.4)] object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="flex h-14 w-11 shrink-0 items-center justify-center border border-[rgba(212,175,55,0.4)] text-[#d4af37]"
          >
            <svg viewBox="0 0 20 24" width="18" height="22">
              <path d="M3 1.5 H12.5 L17 6 V22.5 H3 Z M12.5 1.5 V6 H17" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
          </span>
        )}
        <p
          className={`g-gara min-w-0 flex-1 truncate text-[17px] ${picked ? "text-[#f3ead8]" : "italic g-mute"}`}
        >
          {picked ? picked.name : "No file chosen yet"}
        </p>
        <div className="shrink-0">{btn(picked ? "Change" : "Upload")}</div>
      </div>
    </div>
  );
};

const Control = ({ field, reg }: { field: RegField; reg: RegController }) => {
  switch (field.type) {
    case "textarea":
      return (
        <textarea
          {...regTextProps(field, reg)}
          rows={4}
          className="g-reg-input g-reg-area"
        />
      );
    case "select":
      return (
        <div className="relative">
          <select {...regSelectProps(field, reg)} className="g-reg-input g-reg-select">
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
    case "file":
      return <Upload field={field} reg={reg} />;
    default:
      return <input {...regTextProps(field, reg)} className="g-reg-input" />;
  }
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  if (field.type === "checkbox") {
    return (
      <div className={field.wide ? "md:col-span-2" : ""}>
        <label
          htmlFor={regDomId(field.id)}
          className={`g-reg-checkrow flex min-h-[56px] cursor-pointer items-start gap-4 px-4 py-3.5 ${reg.errors[field.id] ? "g-reg-frame-err" : ""}`}
        >
          <input {...regCheckProps(field, reg)} className="g-reg-check mt-[3px]" />
          <span className="g-reg-label min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>
            {field.label}
            {field.required && (
              <>
                <span aria-hidden className="g-reg-req"> *</span>
                <span className="sr-only"> (required)</span>
              </>
            )}
          </span>
        </label>
        <FieldNote field={field} reg={reg} />
      </div>
    );
  }
  return (
    <div className={`min-w-0 ${field.wide ? "md:col-span-2" : ""}`}>
      <FieldLabel field={field} />
      <Control field={field} reg={reg} />
      <FieldNote field={field} reg={reg} />
    </div>
  );
};

const Fields = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid grid-cols-1 gap-x-6 gap-y-7 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── A chapter of the form ────────────────────────────────────────────── */

const Chapter = ({
  n,
  title,
  mo,
  i,
  children,
}: {
  n: number;
  title: string;
  mo: boolean;
  i: number;
  children: ReactNode;
}) => (
  <motion.section
    initial={mo ? { opacity: 0, y: 18 } : false}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.7, ease: EASE, delay: 0.35 + Math.min(i, 3) * 0.08 }}
    className="pt-2"
    aria-labelledby={`g-reg-ch-${n}`}
  >
    <div className="mb-6 flex items-baseline gap-4">
      <span className="g-serif g-goldtext text-[28px] leading-none" style={{ fontWeight: 500 }} aria-hidden>
        {ROMAN[n - 1] ?? n}
      </span>
      <h2
        id={`g-reg-ch-${n}`}
        className="g-serif min-w-0 text-[clamp(1.45rem,2.6vw,1.9rem)] italic leading-tight"
        style={{ fontWeight: 400 }}
      >
        {title}
      </h2>
      <span className="g-rule-left min-w-[24px] flex-1 translate-y-[-0.35em]" aria-hidden />
    </div>
    {children}
  </motion.section>
);

/* ── The fee, framed ──────────────────────────────────────────────────── */

const PaymentCard = ({
  payment,
  fields,
  reg,
  mo,
}: {
  payment: RegPayment;
  fields: RegField[];
  reg: RegController;
  mo: boolean;
}) => (
  <div className="g-card g-feature relative p-5 sm:p-7">
    <Hairframe motionOn={mo} gap={5} corners={false} colour="rgba(212,175,55,0.55)" />
    <div className="relative grid gap-7 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
      {payment.qrImage && (
        <div className="flex flex-col items-center gap-3">
          <div className="bg-white p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)]">
            <img
              src={payment.qrImage}
              alt="Payment QR code"
              className="block h-[200px] w-[200px] object-contain"
            />
          </div>
          {payment.qrDownloadHref && (
            <a
              href={payment.qrDownloadHref}
              download
              className="g-back g-sc text-[10.5px] !text-[#e6cd84] hover:!text-[#f1dc9c]"
            >
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                <path d="M8 2 V10.5 M4.5 7 L8 10.5 L11.5 7 M3 13.5 H13" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Download QR
            </a>
          )}
        </div>
      )}
      <div className="min-w-0">
        {payment.fee && (
          <div>
            <p className="g-sc text-[10.5px] g-mute">Entry fee</p>
            <p
              className="g-serif g-price g-num mt-1 text-[clamp(2.6rem,6vw,3.6rem)] leading-none"
              style={{ fontWeight: 500 }}
            >
              {payment.fee}
            </p>
          </div>
        )}
        {payment.upiId && (
          <div className={payment.fee ? "mt-6" : ""}>
            <p className="g-sc text-[10.5px] g-mute">UPI ID</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <code className="g-reg-mono min-w-0 select-all break-all text-[16px] text-[#f3ead8]">
                {payment.upiId}
              </code>
              <button
                type="button"
                onClick={reg.copyUpi}
                className="g-btn-ghost g-sc !min-h-[44px] !px-4 text-[10.5px]"
                aria-live="polite"
              >
                {reg.copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {payment.payHref && (
          <a href={payment.payHref} className="g-btn g-sc mt-6 w-full text-[11px] sm:w-auto">
            Pay with any UPI app <span aria-hidden>→</span>
          </a>
        )}
        {payment.text && (
          <p className="g-gara mt-6 whitespace-pre-wrap text-[18px] leading-snug text-[rgba(243,234,216,0.86)]">
            {payment.text}
          </p>
        )}
      </div>
    </div>
    {fields.length > 0 && (
      <div className="relative mt-8 border-t border-[rgba(212,175,55,0.22)] pt-7">
        <Fields fields={fields} reg={reg} />
      </div>
    )}
  </div>
);

/* ── Poster, note, profile login ──────────────────────────────────────── */

const Poster = ({ src, mo }: { src: string; mo: boolean }) => (
  <motion.figure {...rise(mo, 0.25)} className="relative w-full p-3">
    <Hairframe draw motionOn={mo} gap={5} delay={0.3} />
    <img
      src={src}
      alt="Tournament poster"
      className="block h-auto max-h-[60vh] w-full object-contain lg:max-h-[72vh]"
    />
  </motion.figure>
);

const Note = ({ text }: { text: string }) => (
  <div className="g-reg-note relative px-5 py-5">
    <p className="g-sc flex items-center gap-3 text-[10.5px] g-gold">
      <span className="g-diamond !h-[5px] !w-[5px]" aria-hidden />
      Before you register
    </p>
    <p className="g-gara mt-3 whitespace-pre-wrap text-[18px] leading-snug text-[rgba(243,234,216,0.88)]">
      {text}
    </p>
  </div>
);

const ProfileLogin = ({ reg }: { reg: RegController }) => (
  <div className="g-reg-note flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="g-gara text-[18px] leading-snug text-[#f3ead8]">
      Have a CricBid profile?{" "}
      <span className="italic g-mute">Log in to fill this in.</span>
    </p>
    <button
      type="button"
      onClick={reg.openProfileLogin}
      className="g-btn-ghost g-sc shrink-0 text-[10.5px]"
    >
      Log in with profile
    </button>
  </div>
);

/* ── States: entered, closed ──────────────────────────────────────────── */

const Entered = ({
  reg,
  tournamentName,
  mo,
  onBack,
}: {
  reg: RegController;
  tournamentName: string;
  mo: boolean;
  onBack: () => void;
}) => {
  const who = reg.registeredAs;
  return (
    <motion.section
      initial={mo ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
      className="relative mx-auto max-w-[680px]"
      aria-live="polite"
    >
      <div className="g-card g-feature relative overflow-hidden px-6 pb-10 pt-8 text-center sm:px-12">
        <Hairframe draw motionOn={mo} gap={7} delay={0.15} />
        <Sheen motionOn={mo} delay={1.4} />
        <div className="relative flex flex-col items-center">
          <div className="-mb-2">
            <Gavel motionOn={mo} scale={0.5} delay={0.35} />
          </div>
          <p className="g-sc text-[11px] g-gold">Entry received</p>
          <p className="g-gara mt-2 text-[18px] italic g-mute" style={{ overflowWrap: "anywhere" }}>
            {tournamentName}
          </p>
          <Ornament width={120} className="my-5" />
          <h1
            className="g-serif text-[clamp(2.1rem,6vw,3.4rem)] leading-[1.05]"
            style={{ fontWeight: 500, overflowWrap: "anywhere" }}
          >
            {who?.name}
          </h1>
          {who?.serial != null && (
            <motion.p
              initial={mo ? { opacity: 0, scale: 0.94 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.9 }}
              className="mt-4 flex flex-wrap items-baseline justify-center gap-x-3"
            >
              <span aria-hidden className="g-sc text-[11px] g-mute">Registration #</span>
              <span
                aria-hidden
                className="g-serif g-num g-goldtext text-[clamp(2.6rem,7vw,4rem)] leading-none"
                style={{ fontWeight: 500 }}
              >
                {who.serial}
              </span>
              <span className="sr-only">Registration #{who.serial}</span>
            </motion.p>
          )}
          <p className="g-gara mx-auto mt-7 max-w-[44ch] text-[19px] leading-snug text-[rgba(243,234,216,0.9)]">
            Please don't submit the form again — your registration is saved.
            Take a screenshot of this screen for your records.
          </p>
          <button type="button" onClick={onBack} className="g-btn-ghost g-sc mt-8 text-[11px]">
            <span aria-hidden>←</span> Back to the tournament
          </button>
        </div>
      </div>
    </motion.section>
  );
};

const Closed = ({ name, onBack, mo }: { name: string; onBack: () => void; mo: boolean }) => (
  <motion.section
    {...rise(mo, 0.1)}
    className="relative mx-auto max-w-[680px] px-6 py-14 text-center sm:px-12"
  >
    <Hairframe draw motionOn={mo} gap={7} delay={0.1} />
    <p className="g-sc text-[11px] g-gold">The book is closed</p>
    <Ornament width={120} className="mx-auto my-5" />
    <h1
      className="g-serif text-[clamp(1.9rem,4.6vw,3rem)] leading-[1.1]"
      style={{ fontWeight: 400, overflowWrap: "anywhere" }}
    >
      Registration for <span className="italic">{name}</span> is closed
    </h1>
    <p className="g-gara mx-auto mt-4 max-w-[40ch] text-[19px] italic g-mute">
      No further entries are being taken for this sale. The catalogue and the
      bidders remain open to view.
    </p>
    <button type="button" onClick={onBack} className="g-btn g-sc mt-8 text-[11px]">
      <span aria-hidden>←</span> Back to the tournament
    </button>
  </motion.section>
);

/* ── The page ─────────────────────────────────────────────────────────── */

const RegForm_ = ({
  form,
  reg,
  mo,
}: {
  form: RegForm;
  reg: RegController;
  mo: boolean;
}) => {
  const groups = regSections(form);
  const progress = regProgress(form, reg);
  const busy = reg.status === "submitting";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        reg.submit();
      }}
      className="g-reg-form flex flex-col gap-12"
      aria-busy={busy || undefined}
    >
      {groups.map((g, i) => (
        <Chapter key={g.key} n={i + 1} i={i} title={SECTION_TITLE[g.key] ?? g.title} mo={mo}>
          {g.key === "payment" && form.payment ? (
            <PaymentCard payment={form.payment} fields={g.fields} reg={reg} mo={mo} />
          ) : (
            <Fields fields={g.fields} reg={reg} />
          )}
        </Chapter>
      ))}

      <div className="flex flex-col gap-6">
        {progress.total === 0 && <div className="g-rule" aria-hidden />}
        {progress.total > 0 && (
          <div className="flex items-center gap-4">
            <div className="g-bar flex-1" aria-hidden>
              <motion.span
                initial={false}
                animate={{ scaleX: progress.share }}
                transition={{ duration: mo ? 0.5 : 0, ease: EASE }}
                style={{ scaleX: progress.share }}
              />
            </div>
            <p className="g-sc g-num shrink-0 text-[10.5px] g-mute">
              {progress.done} of {progress.total} required
            </p>
          </div>
        )}

        {reg.error && (
          <div className="g-reg-refusal relative px-5 py-4">
            <p className="g-sc text-[10.5px] text-[#f0a58f]">The house could not accept this entry</p>
            <p className="g-gara mt-2 text-[19px] leading-snug text-[#f3ead8]">{reg.error}</p>
            {reg.errorId && (
              <p className="g-gara mt-3 text-[16px] text-[rgba(243,234,216,0.8)]">
                Error ID:{" "}
                <code className="g-reg-mono select-all text-[15px] text-[#f3ead8]">{reg.errorId}</code>{" "}
                — share this with the organiser if you need help.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={busy}
            className="g-btn g-reg-submit g-sc relative w-full overflow-hidden text-[12px] sm:w-auto sm:min-w-[320px]"
          >
            {busy ? "Registering…" : "Register my entry"}
            {!busy && <span aria-hidden>→</span>}
          </button>
          <p className="g-gara text-[16px] italic g-mute sm:max-w-[36ch]">
            <span className="g-reg-req not-italic">*</span> marks a required entry.
          </p>
        </div>
      </div>
    </form>
  );
};

const Register = (props: RegisterProps) => {
  const { data, helpers, motionOn: mo, form, reg } = props;
  const t = data.tournament;
  const line = joinParts([t.auctionDate && `Auction on ${helpers.formatDate(t.auctionDate)}`, placeOf(t)]);
  const back = () => helpers.go.tournament();

  if (!form.open) {
    return (
      <Shell props={{ ...props, selectedPlayer: null }} active={null}>
        <Closed name={t.name} onBack={back} mo={mo} />
      </Shell>
    );
  }

  if (reg.status === "done") {
    return (
      <Shell props={{ ...props, selectedPlayer: null }} active={null}>
        <Entered reg={reg} tournamentName={t.name} mo={mo} onBack={back} />
      </Shell>
    );
  }

  const hasAside = !!form.posterImage || !!form.formNote;

  return (
    <Shell props={{ ...props, selectedPlayer: null }} active={null}>
      <button type="button" onClick={back} className="g-back g-sc mb-6 text-[10.5px]">
        <span aria-hidden className="text-[14px] normal-case tracking-normal">
          ←
        </span>
        The tournament
      </button>

      <Masthead
        mo={mo}
        kicker={
          <>
            <span className="g-diamond !h-[5px] !w-[5px]" />
            Player registration
          </>
        }
        title={t.name}
        line={line || "Enter your name for the evening's catalogue."}
      />

      <div
        className={`mt-10 grid gap-10 md:mt-14 ${hasAside ? "lg:grid-cols-[minmax(0,1fr)_minmax(300px,400px)] lg:gap-14" : "max-w-[860px]"}`}
      >
        {hasAside && (
          <aside className="flex min-w-0 flex-col gap-8 lg:order-2 lg:sticky lg:top-8 lg:self-start">
            {form.posterImage && <Poster src={form.posterImage} mo={mo} />}
            {form.formNote && (
              <motion.div {...rise(mo, 0.4)}>
                <Note text={form.formNote} />
              </motion.div>
            )}
          </aside>
        )}

        <div className="flex min-w-0 flex-col gap-10 lg:order-1">
          {form.profileLogin && (
            <motion.div {...rise(mo, 0.3)}>
              <ProfileLogin reg={reg} />
            </motion.div>
          )}
          <RegForm_ form={form} reg={reg} mo={mo} />
        </div>
      </div>
    </Shell>
  );
};

export default Register;
