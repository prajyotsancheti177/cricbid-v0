import type { ReactNode } from "react";
import type { RegController, RegField, RegForm, RegisterProps } from "../../contract";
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
  type RegSectionGroup,
} from "../../kit";
import {
  AMBER,
  Chevron,
  Corners,
  Rail,
  Rings,
  SectionHead,
  Shell,
  delay,
  pad,
  vars,
} from "./parts";

/**
 * HOLOGRAM — player registration as an "enlistment terminal".
 *
 * The same HUD as the public pages (Orbitron, Rajdhani, Share Tech Mono,
 * cyan line-work, chamfers and corner ticks), but calmer: the panels behind
 * the fields are near-opaque, the backdrop's drifting scanlines and sweep
 * beam are parked on this page, and every control is a plain, high-contrast
 * box with its label above it. Decoration lives in the frame, never in the
 * fields.
 */

/* ── Field pieces ─────────────────────────────────────────────────────── */

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="hs-reg-label">
    {field.label}
    {field.required && (
      <>
        <span className="hs-reg-req" aria-hidden>
          *
        </span>
        <span className="sr-only"> (required)</span>
      </>
    )}
  </label>
);

const FieldNote = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (err)
    return (
      <p id={regNoteId(field.id)} className="hs-reg-note" data-error="true">
        <span aria-hidden className="hs-reg-bang">
          !
        </span>
        {err}
      </p>
    );
  if (field.hint)
    return (
      <p id={regNoteId(field.id)} className="hs-reg-note">
        {field.hint}
      </p>
    );
  return null;
};

const SelectChevron = () => (
  <svg className="hs-reg-chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
    <path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const Reticle = () => (
  <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden className="flex-none">
    <circle cx="17" cy="17" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
    <circle cx="17" cy="17" r="3" fill="currentColor" />
    <path d="M17 1v8M17 25v8M1 17h8M25 17h8" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const FileGlyph = () => (
  <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden className="flex-none">
    <path d="M3 2h16l8 8v22H3z" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d="M19 2v8h8M8 18h14M8 23h14M8 28h9" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
  </svg>
);

/** A photo or file upload: a hidden real input behind a themed label-button. */
const Upload = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const id = regDomId(field.id);
  const photo = field.type === "photo";
  return (
    <div className="hs-reg-upload">
      <input {...regFileProps(field, reg)} className="sr-only" />
      {picked ? (
        photo ? (
          <div className="flex flex-wrap items-end gap-4">
            <div className="hs-reg-portrait">
              {picked.previewUrl ? (
                <img src={picked.previewUrl} alt={`Your photo: ${picked.name}`} />
              ) : (
                <span className="hs-label px-2 text-center">{picked.name}</span>
              )}
              <span className="hs-reg-portrait-lines" aria-hidden />
              <Corners len={14} />
            </div>
            <div className="min-w-0">
              <div className="hs-label">
                Biometric // <b>captured</b>
              </div>
              <div className="hs-reg-filename mt-1">{picked.name}</div>
              <label htmlFor={id} className="hs-btn hs-reg-pickbtn mt-3" data-ghost="true">
                Change photo
              </label>
            </div>
          </div>
        ) : (
          <div className="hs-reg-filerow">
            {picked.previewUrl ? (
              <img className="hs-reg-thumb" src={picked.previewUrl} alt="" />
            ) : (
              <span className="hs-reg-thumb hs-reg-thumb-empty">
                <FileGlyph />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="hs-label">
                File // <b>attached</b>
              </div>
              <div className="hs-reg-filename truncate">{picked.name}</div>
            </div>
            <label htmlFor={id} className="hs-btn hs-reg-pickbtn" data-ghost="true">
              Change
            </label>
          </div>
        )
      ) : (
        <label htmlFor={id} className="hs-reg-drop" data-photo={photo ? "true" : undefined}>
          <span className="hs-reg-drop-icon">{photo ? <Reticle /> : <FileGlyph />}</span>
          <span className="min-w-0">
            <span className="hs-reg-drop-title">{photo ? "Add photo" : "Upload file"}</span>
            <span className="hs-label mt-1 block">
              {photo ? "Tap to choose // camera or gallery" : "Tap to choose // image or PDF"}
            </span>
          </span>
        </label>
      )}
    </div>
  );
};

const Control = ({ field, reg }: { field: RegField; reg: RegController }) => {
  switch (field.type) {
    case "textarea":
      return (
        <div className="hs-reg-ctl">
          <textarea {...regTextProps(field, reg)} rows={4} className="hs-reg-in hs-reg-area" />
        </div>
      );
    case "select":
      return (
        <div className="hs-reg-ctl">
          <select {...regSelectProps(field, reg)} className="hs-reg-in hs-reg-select">
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <SelectChevron />
        </div>
      );
    case "photo":
    case "file":
      return <Upload field={field} reg={reg} />;
    default:
      return (
        <div className="hs-reg-ctl">
          <input {...regTextProps(field, reg)} className="hs-reg-in" />
        </div>
      );
  }
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = Boolean(reg.errors[field.id]);
  if (field.type === "checkbox")
    return (
      <div className="hs-reg-field md:col-span-2" data-error={err ? "true" : undefined}>
        <label className="hs-reg-check" htmlFor={regDomId(field.id)}>
          <input {...regCheckProps(field, reg)} className="hs-reg-box" />
          <span className="hs-reg-check-text">
            {field.label}
            {field.required && (
              <>
                <span className="hs-reg-req" aria-hidden>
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
  return (
    <div
      className={`hs-reg-field min-w-0 ${field.wide ? "md:col-span-2" : ""}`}
      data-error={err ? "true" : undefined}
    >
      <FieldLabel field={field} />
      <Control field={field} reg={reg} />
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

/* ── Sections ─────────────────────────────────────────────────────────── */

const SectionFrame = ({
  n,
  title,
  i,
  children,
}: {
  n: number;
  title: string;
  i: number;
  children: ReactNode;
}) => (
  <section className="hs-reg-sec hs-rise" style={delay(i, 0.25, 0.08)} aria-label={title}>
    <Corners />
    <SectionHead className="mb-5" right={<span className="hs-label">SEC {pad(n, 2)}</span>}>
      <b>{pad(n, 2)}</b> // {title}
    </SectionHead>
    {children}
  </section>
);

const PaymentPanel = ({
  form,
  group,
  reg,
  n,
  i,
}: {
  form: RegForm;
  group: RegSectionGroup;
  reg: RegController;
  n: number;
  i: number;
}) => {
  const pay = form.payment!;
  return (
    <SectionFrame n={n} title={group.title} i={i}>
      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        {pay.qrImage && (
          <div className="flex flex-none flex-col items-center gap-3 md:items-start">
            <div className="hs-reg-qr">
              <img src={pay.qrImage} alt="UPI payment QR code" />
              <Corners colour="#22d3ee" len={16} />
            </div>
            {pay.qrDownloadHref && (
              <a href={pay.qrDownloadHref} download className="hs-btn hs-reg-pickbtn" data-ghost="true">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <path d="M7 1v8M3 6l4 4 4-4M1 13h12" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                Download QR
              </a>
            )}
          </div>
        )}
        <div className="min-w-0 flex-1">
          {pay.fee && (
            <div>
              <div className="hs-label">Entry fee // payable once</div>
              <div className="hs-big-price mt-2" style={{ fontSize: "clamp(2.4rem, 8vw, 3.4rem)" }}>
                {pay.fee}
              </div>
            </div>
          )}
          {pay.upiId && (
            <div className={pay.fee ? "mt-5" : ""}>
              <div className="hs-label">UPI ID</div>
              <div className="hs-reg-upi mt-2">
                <span className="hs-reg-upi-id">{pay.upiId}</span>
                <button type="button" className="hs-x" onClick={reg.copyUpi} aria-live="polite">
                  {reg.copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}
          {pay.payHref && (
            <a href={pay.payHref} className="hs-btn mt-5 w-full sm:w-auto">
              Pay with any UPI app <Chevron dir="right" />
            </a>
          )}
          {pay.text && <p className="hs-reg-paytext mt-5">{pay.text}</p>}
        </div>
      </div>
      {group.fields.length > 0 && (
        <div className="mt-7 border-t pt-6" style={{ borderColor: "rgba(34,211,238,0.18)" }}>
          <Fields fields={group.fields} reg={reg} />
        </div>
      )}
    </SectionFrame>
  );
};

/* ── States ───────────────────────────────────────────────────────────── */

const Done = ({ reg, tournament, go }: { reg: RegController; tournament: string; go: RegisterProps["helpers"]["go"] }) => {
  const who = reg.registeredAs;
  return (
    <section className="hs-reg-done hs-panel hs-rise mx-auto mt-8 max-w-3xl" aria-live="polite">
      <Corners />
      <div className="flex flex-col items-center gap-6 p-6 text-center sm:p-10 md:flex-row md:text-left">
        <div className="w-[min(40vw,200px)] flex-none">
          <Rings tag="ENLISTED">
            <div className="hs-reg-done-mark">
              <svg viewBox="0 0 48 48" width="56%" height="56%" aria-hidden>
                <path d="M10 25l9 9 19-20" fill="none" stroke="currentColor" strokeWidth="4" className="hs-draw" pathLength={1} />
              </svg>
            </div>
          </Rings>
        </div>
        <div className="min-w-0">
          <div className="hs-label">
            Enlistment confirmed // <b>{tournament}</b>
          </div>
          <h2 className="hs-name mt-3" style={{ fontSize: "clamp(2rem, 6vw, 3.2rem)" }}>
            {who?.name || "Registered"}
          </h2>
          {who?.serial != null && (
            <div className="mt-4 flex flex-wrap items-baseline justify-center gap-3 md:justify-start">
              <span className="hs-label">Registration #</span>
              <span className="hs-big-price" style={{ fontSize: "clamp(2rem, 6vw, 2.8rem)" }}>
                {pad(who.serial)}
              </span>
            </div>
          )}
          <p className="hs-reg-paytext mt-5" style={{ color: "#e6fdff" }}>
            Please don't submit the form again — your registration is saved. Take a screenshot of this screen for your
            records.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
            <button type="button" className="hs-btn" onClick={() => go.tournament()}>
              Tournament file <Chevron dir="right" />
            </button>
            <button type="button" className="hs-btn" data-ghost="true" onClick={() => go.players()}>
              Player registry
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const Closed = ({ name, go }: { name: string; go: RegisterProps["helpers"]["go"] }) => (
  <section className="hs-reg-closed hs-panel hs-rise mx-auto mt-8 max-w-2xl" aria-live="polite">
    <Corners colour={AMBER} />
    <div className="flex flex-col items-center px-6 py-10 text-center sm:px-10">
      <div className="w-28">
        <Rings colour={AMBER} thin>
          <div className="flex h-full w-full items-center justify-center">
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden style={{ color: AMBER }}>
              <rect x="9" y="18" width="22" height="16" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M14 18v-5a6 6 0 0 1 12 0v5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
        </Rings>
      </div>
      <div className="hs-label mt-5">Channel locked // enlistment offline</div>
      <h2 className="hs-display mt-3 text-xl font-bold uppercase leading-snug tracking-[0.08em] text-white sm:text-2xl" style={{ overflowWrap: "anywhere" }}>
        Registration for {name} is closed
      </h2>
      <p className="hs-reg-paytext mt-3 max-w-md">The organiser is not taking new players right now.</p>
      <button type="button" className="hs-btn mt-6" onClick={() => go.tournament()}>
        <Chevron /> Back to tournament
      </button>
    </div>
  </section>
);

/* ── Page ─────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, form, reg } = props;
  const t = data.tournament;
  const date = helpers.formatDate(t.auctionDate);
  const place = placeOf(t);
  const idx = data.tournaments.findIndex((x) => x._id === t._id);
  const code = `OP-${pad(idx + 1, 2)}`;
  const groups = regSections(form);
  const progress = regProgress(form, reg);
  const busy = reg.status === "submitting";
  const hasAside = Boolean(form.posterImage || form.formNote || form.profileLogin);

  const aside = hasAside && (
    <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-6">
      {form.posterImage && (
        <figure className="hs-reg-poster hs-fade" style={vars({ "--d": "0.15s" })}>
          <img src={form.posterImage} alt={`${t.name} poster`} />
          <Corners len={16} />
          <figcaption className="hs-label">
            Briefing // <b>poster</b>
          </figcaption>
        </figure>
      )}
      {form.formNote && (
        <div className="hs-reg-sec hs-fade" style={vars({ "--d": "0.2s" })}>
          <Corners colour={AMBER} />
          <div className="hs-label" style={{ color: "#fcd34d" }}>
            Before you register
          </div>
          <p className="hs-reg-paytext mt-3" style={{ color: "#e6fdff" }}>
            {form.formNote}
          </p>
        </div>
      )}
      {form.profileLogin && reg.status !== "done" && (
        <div className="hs-reg-login hs-fade" style={vars({ "--d": "0.25s" })}>
          <div className="min-w-0">
            <div className="hs-label">Profile uplink</div>
            <div className="mt-1 text-[17px] font-semibold leading-snug text-white">
              Have a CricBid profile? Log in to fill this in.
            </div>
          </div>
          <button type="button" className="hs-btn hs-reg-pickbtn" data-ghost="true" onClick={reg.openProfileLogin}>
            Log in
          </button>
        </div>
      )}
    </aside>
  );

  let n = 0;
  const body = (
    <form
      noValidate
      className="flex min-w-0 flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        reg.submit();
      }}
    >
      <div className="hs-reg-meter hs-fade" style={vars({ "--d": "0.2s" })}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="hs-label whitespace-nowrap">
            Required fields // <b>{progress.done}</b> of {progress.total}
          </span>
          <span className="hs-label whitespace-nowrap">
            <span className="hs-reg-req" aria-hidden>
              *
            </span>{" "}
            = required
          </span>
        </div>
        <Rail value={progress.share} className="mt-2" />
      </div>

      {groups.map((g, i) => {
        n += 1;
        if (g.key === "payment" && form.payment)
          return <PaymentPanel key={g.key} form={form} group={g} reg={reg} n={n} i={i} />;
        return (
          <SectionFrame key={g.key} n={n} title={g.title} i={i}>
            <Fields fields={g.fields} reg={reg} />
          </SectionFrame>
        );
      })}

      {reg.error && (
        <div className="hs-reg-refusal" aria-live="polite">
          <div className="hs-display text-[13px] font-bold uppercase tracking-[0.16em]" style={{ color: "#fca5a5" }}>
            Transmission refused
          </div>
          <p className="mt-2 text-[17px] font-semibold leading-snug text-white">{reg.error}</p>
          {reg.errorId && (
            <p className="mt-3 text-[15px] leading-snug" style={{ color: "#fecaca" }}>
              Error ID: <span className="hs-reg-errid">{reg.errorId}</span> — share this with the organiser if you need
              help.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <button type="submit" className="hs-btn hs-reg-submit" disabled={busy} aria-busy={busy || undefined}>
          {busy ? (
            <>
              <span className="hs-reg-spin" aria-hidden />
              Transmitting…
            </>
          ) : (
            <>
              Register <Chevron dir="right" />
            </>
          )}
        </button>
        <span className="hs-label text-center sm:text-left">
          Your details go only to the organiser of <b>{t.name}</b>
        </span>
      </div>
    </form>
  );

  return (
    <Shell props={{ ...props, selectedPlayer: null }} active={null}>
      <div className="hs-reg">
        <button type="button" onClick={() => helpers.go.tournament()} className="hs-back hs-fade">
          <Chevron /> Tournament file
        </button>

        <header className="mt-2">
          <div className="hs-label hs-fade">
            Enlistment terminal // <b>{code}</b>
          </div>
          <h1
            className="hs-h1 hs-glow hs-boot mt-3"
            style={{ fontSize: "clamp(1.7rem, 4.6vw, 3.4rem)", ...vars({ "--d": "0.05s" }) }}
          >
            Player registration
          </h1>
          <div
            className="hs-name hs-fade mt-3"
            style={{ fontSize: "clamp(1.5rem, 3.6vw, 2.5rem)", color: "#a5f3fc", ...vars({ "--d": "0.15s" }) }}
          >
            {t.name}
          </div>
          {(date || place) && (
            <div className="hs-fade mt-4 flex flex-wrap gap-2" style={vars({ "--d": "0.2s" })}>
              {date && (
                <span className="hs-reg-fact">
                  <span className="hs-label">Auction</span> {date}
                </span>
              )}
              {place && (
                <span className="hs-reg-fact">
                  <span className="hs-label">Venue</span> {place}
                </span>
              )}
            </div>
          )}
        </header>

        {!form.open ? (
          <Closed name={t.name} go={helpers.go} />
        ) : reg.status === "done" ? (
          <Done reg={reg} tournament={t.name} go={helpers.go} />
        ) : hasAside ? (
          <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-8">
            {aside}
            {body}
          </div>
        ) : (
          <div className="mt-8 max-w-3xl">{body}</div>
        )}
      </div>
    </Shell>
  );
};

export default Register;
