import { type ReactNode } from "react";
import { motion } from "framer-motion";
import type {
  RegController,
  RegField,
  RegForm,
  RegPayment,
  RegisterProps,
  SiteHelpers,
  SiteTournament,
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
} from "../../kit";
import {
  Lamp,
  Plate,
  Shell,
  Tiles,
  timeOf,
  useNarrow,
  wrapWords,
} from "./index";

/**
 * SPLIT-FLAP — player registration as the check-in desk.
 *
 * The board overhead reads CHECK-IN and the tournament's name in flap cells;
 * the form below is the desk itself: engraved plates for each step, dark inset
 * slots for the answers, the fee on its own fare panel. A completed check-in
 * prints a boarding pass whose cells clatter into CONFIRMED. Nothing near the
 * inputs moves while someone types: the only flaps that change after load are
 * the required-fields counter in the side column and the pass on completion.
 */

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const ease = [0.2, 0.8, 0.2, 1] as const;

const SECTION_PLATE: Record<string, string> = {
  about: "Passenger",
  cricket: "Cricket",
  extra: "Questions",
  payment: "Fare",
};

/* ── Heading ──────────────────────────────────────────────────────────── */

const Heading = ({
  t,
  helpers,
  narrow,
  title,
  compact,
}: {
  t: SiteTournament;
  helpers: SiteHelpers;
  narrow: boolean;
  title: string;
  compact?: boolean;
}) => {
  const cols = narrow ? 16 : 26;
  const lines = wrapWords(t.name, cols, 3);
  const time = timeOf(t.auctionDate);
  const place = placeOf(t);
  return (
    <div className="sfs-titleblock sfr-head">
      <button
        type="button"
        className="sfs-back"
        onClick={() => helpers.go.tournament()}
      >
        <span aria-hidden>←</span> Tournament
      </button>
      <div className="sf-plates">
        <Plate tone="y">Player registration</Plate>
      </div>
      <h1 className="sr-only">Player registration — {t.name}</h1>
      {compact ? null : (
        <>
          <Tiles
            segs={[{ text: title, cols: title.length }]}
            scale={narrow ? 1.35 : 1.9}
            ar={0.74}
            mount
            stagger={42}
            steps={3}
            stepMs={62}
          />
          <div className="sfr-headname">
            {lines.map((line, i) => (
              <Tiles
                key={i}
                segs={[{ text: line, cols, tone: "y" }]}
                scale={narrow ? 0.82 : 1}
                ar={0.74}
                mount
                delay={220 + i * 140}
                stagger={20}
                steps={2}
                row={i + 1}
              />
            ))}
          </div>
          {lines[lines.length - 1]?.endsWith("…") && (
            <p className="sfs-sub" style={{ margin: 0 }} aria-hidden>
              <b>{t.name}</b>
            </p>
          )}
          <dl className="sfr-meta">
            <div>
              <dt className="sf-lab">Auction</dt>
              <dd>
                {joinParts([
                  helpers.formatDate(t.auctionDate),
                  time && `${time} IST`,
                ])}
              </dd>
            </div>
            {place && (
              <div>
                <dt className="sf-lab">Gate</dt>
                <dd>{place}</dd>
              </div>
            )}
          </dl>
        </>
      )}
    </div>
  );
};

/* ── Side column: poster, note, profile login, counter ────────────────── */

const Aside = ({
  form,
  reg,
  narrow,
}: {
  form: RegForm;
  reg: RegController;
  narrow: boolean;
}) => {
  const prog = regProgress(form, reg);
  return (
    <aside className="sfr-aside">
      {form.posterImage && (
        <figure className="sf-panel sfr-poster">
          <img src={form.posterImage} alt="Tournament poster" />
        </figure>
      )}
      {form.formNote && (
        <section className="sf-panel sfr-note" aria-labelledby="sfr-note-h">
          <div className="sf-plates">
            <Lamp on />
            <h2 id="sfr-note-h" className="sf-lab">
              Before you register
            </h2>
          </div>
          <p>{form.formNote}</p>
        </section>
      )}
      {form.profileLogin && (
        <section className="sfr-login">
          <p>
            <b>Have a CricBid profile?</b> Log in to fill this in
          </p>
          <button
            type="button"
            className="sfs-cta sfs-ghost"
            onClick={reg.openProfileLogin}
          >
            Log in <span aria-hidden>→</span>
          </button>
        </section>
      )}
      {prog.total > 0 && !narrow && (
        <div className="sfr-counter">
          <span className="sf-lab">Required answers</span>
          <Tiles
            segs={[
              {
                text: `${pad(prog.done)}/${pad(prog.total)}`,
                cols: 5,
                tone: prog.done === prog.total ? "y" : "w",
              },
            ]}
            scale={1.1}
            steps={2}
          />
          <span className="sr-only">
            {prog.done} of {prog.total} required answers filled
          </span>
          <span className="sfr-meter" aria-hidden>
            <i style={{ transform: `scaleX(${prog.share})` }} />
          </span>
        </div>
      )}
    </aside>
  );
};

/* ── Fields ───────────────────────────────────────────────────────────── */

const FieldLabel = ({
  field,
  as = "label",
}: {
  field: RegField;
  as?: "label" | "span";
}) => {
  const inner = (
    <>
      {field.label}
      {field.required && (
        <>
          <span className="sfr-req" aria-hidden>
            {" "}
            *
          </span>
          <span className="sr-only"> (required)</span>
        </>
      )}
    </>
  );
  return as === "label" ? (
    <label className="sfr-label" htmlFor={regDomId(field.id)}>
      {inner}
    </label>
  ) : (
    <span className="sfr-label">{inner}</span>
  );
};

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p
      id={regNoteId(field.id)}
      className={err ? "sfr-hint sfr-hint-err" : "sfr-hint"}
    >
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

const Control = ({ field, reg }: { field: RegField; reg: RegController }) => {
  switch (field.type) {
    case "textarea":
      return (
        <textarea
          className="sfr-input sfr-textarea"
          rows={3}
          {...regTextProps(field, reg)}
        />
      );
    case "select":
      return (
        <span className="sfr-selectwrap">
          <select
            className="sfr-input sfr-select"
            {...regSelectProps(field, reg)}
          >
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </span>
      );
    case "checkbox":
    case "photo":
    case "file":
      return null;
    default:
      return <input className="sfr-input" {...regTextProps(field, reg)} />;
  }
};

const PhotoField = ({
  field,
  reg,
}: {
  field: RegField;
  reg: RegController;
}) => {
  const picked = reg.files[field.id];
  return (
    <div className="sfr-pick">
      <input {...regFileProps(field, reg)} className="sr-only" />
      {picked ? (
        <>
          <span className="sfr-portrait">
            {picked.previewUrl ? (
              <img src={picked.previewUrl} alt="" />
            ) : (
              <span className="sfr-portrait-ph">Photo</span>
            )}
          </span>
          <span className="sfr-pick-side">
            <span className="sfr-filename">{picked.name}</span>
            <label
              htmlFor={regDomId(field.id)}
              className="sfs-cta sfs-ghost sfr-pickbtn"
            >
              Change photo
            </label>
          </span>
        </>
      ) : (
        <>
          <span className="sfr-portrait sfr-portrait-empty" aria-hidden>
            <svg viewBox="0 0 40 48" width="40" height="48">
              <circle
                cx="20"
                cy="17"
                r="8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M5 46c1.5-10 7.5-15 15-15s13.5 5 15 15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </span>
          <span className="sfr-pick-side">
            <label htmlFor={regDomId(field.id)} className="sfs-cta sfr-pickbtn">
              Add photo
            </label>
          </span>
        </>
      )}
    </div>
  );
};

const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  return (
    <div className="sfr-pick sfr-pick-file">
      <input {...regFileProps(field, reg)} className="sr-only" />
      {picked ? (
        <>
          {picked.previewUrl ? (
            <span className="sfr-thumb">
              <img src={picked.previewUrl} alt="" />
            </span>
          ) : (
            <span className="sfr-thumb sfr-thumb-doc" aria-hidden>
              DOC
            </span>
          )}
          <span className="sfr-filename">{picked.name}</span>
          <label
            htmlFor={regDomId(field.id)}
            className="sfs-cta sfs-ghost sfr-pickbtn"
          >
            Change
          </label>
        </>
      ) : (
        <label htmlFor={regDomId(field.id)} className="sfr-drop">
          <span className="sfr-drop-icon" aria-hidden>
            ⇪
          </span>
          <span>
            <b>Choose file</b>
            <small>Image or PDF</small>
          </span>
        </label>
      )}
    </div>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = !!reg.errors[field.id];
  if (field.type === "checkbox") {
    return (
      <div className="sfr-field sfr-wide" data-err={err ? "1" : "0"}>
        <label className="sfr-check" htmlFor={regDomId(field.id)}>
          <input className="sfr-box" {...regCheckProps(field, reg)} />
          <span className="sfr-check-text">
            {field.label}
            {field.required && (
              <>
                <span className="sfr-req" aria-hidden>
                  {" "}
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
  return (
    <div
      className={`sfr-field${field.wide ? " sfr-wide" : ""}`}
      data-err={err ? "1" : "0"}
    >
      <FieldLabel field={field} />
      {field.type === "photo" ? (
        <PhotoField field={field} reg={reg} />
      ) : field.type === "file" ? (
        <FileField field={field} reg={reg} />
      ) : (
        <Control field={field} reg={reg} />
      )}
      <Note field={field} reg={reg} />
    </div>
  );
};

/* ── Payment ──────────────────────────────────────────────────────────── */

const PaymentPanel = ({
  pay,
  reg,
  children,
}: {
  pay: RegPayment;
  reg: RegController;
  children: ReactNode;
}) => (
  <div className="sfr-pay">
    <div className="sfr-pay-grid">
      {pay.qrImage && (
        <div className="sfr-qrcol">
          <span className="sfr-qr">
            <img src={pay.qrImage} alt="UPI QR code for the registration fee" />
          </span>
          {pay.qrDownloadHref && (
            <a className="sfr-link" href={pay.qrDownloadHref} download>
              Download QR <span aria-hidden>↓</span>
            </a>
          )}
        </div>
      )}
      <div className="sfr-paycol">
        {pay.fee && (
          <div className="sfr-fare">
            <span className="sf-lab">Fare</span>
            <span className="sfr-fee">{pay.fee}</span>
          </div>
        )}
        {pay.upiId && (
          <div className="sfr-upi">
            <span className="sf-lab">UPI ID</span>
            <span className="sfr-upi-row">
              <code>{pay.upiId}</code>
              <button
                type="button"
                className="sfs-cta sfs-ghost sfr-copy"
                onClick={reg.copyUpi}
              >
                {reg.copied ? "Copied" : "Copy"}
              </button>
            </span>
          </div>
        )}
        {pay.payHref && (
          <a className="sfs-cta sfr-paybtn" href={pay.payHref}>
            Pay with any UPI app <span aria-hidden>→</span>
          </a>
        )}
        {pay.text && <p className="sfr-paytext">{pay.text}</p>}
      </div>
    </div>
    {children}
  </div>
);

/* ── States ───────────────────────────────────────────────────────────── */

const Done = ({
  t,
  reg,
  narrow,
  helpers,
  motionOn,
}: {
  t: SiteTournament;
  reg: RegController;
  narrow: boolean;
  helpers: SiteHelpers;
  motionOn: boolean;
}) => {
  const who = reg.registeredAs;
  const name = who?.name ?? "";
  const cols = narrow ? 14 : 22;
  const nameLines = wrapWords(name, cols, 2);
  const serial = who?.serial ?? null;
  return (
    <motion.section
      className="sf-panel sfr-pass"
      aria-labelledby="sfr-pass-h"
      initial={motionOn ? { opacity: 0, y: 18 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease }}
    >
      <div className="sfr-pass-main">
        <div className="sf-plates">
          <Lamp on />
          <Plate tone="y">Boarding pass</Plate>
          {!narrow && <Plate tone="w">Check-in complete</Plate>}
        </div>
        <h2 id="sfr-pass-h" className="sr-only">
          Registered: {name}
        </h2>
        <Tiles
          segs={[{ text: "CONFIRMED", cols: 9, tone: "i" }]}
          scale={narrow ? 1.25 : 1.7}
          ar={0.74}
          mount
          delay={120}
          stagger={60}
          steps={5}
          stepMs={60}
        />
        <div className="sfr-pass-field">
          <span className="sf-lab">Passenger</span>
          <div className="sfr-headname">
            {nameLines.map((line, i) => (
              <Tiles
                key={i}
                segs={[{ text: line, cols }]}
                scale={narrow ? 0.85 : 1}
                ar={0.74}
                mount
                delay={500 + i * 160}
                stagger={26}
                steps={3}
                row={i + 1}
              />
            ))}
          </div>
        </div>
        <p className="sfr-pass-line">
          {t.name} · Auction {helpers.formatDate(t.auctionDate)}
        </p>
      </div>
      <div className="sfr-pass-stub">
        {serial !== null ? (
          <>
            <span className="sf-lab">Registration #</span>
            <Tiles
              segs={[
                {
                  text: pad(serial, 3),
                  cols: Math.max(3, String(serial).length),
                  tone: "y",
                },
              ]}
              scale={narrow ? 1.3 : 1.5}
              ar={0.74}
              mount
              delay={800}
              stagger={60}
              steps={4}
            />
            <span className="sr-only">Registration #{serial}</span>
          </>
        ) : (
          <span className="sf-lab">Registered</span>
        )}
        <p className="sfr-pass-keep">
          Please don't submit the form again — your registration is saved. Take
          a screenshot of this screen for your records.
        </p>
      </div>
    </motion.section>
  );
};

const Closed = ({
  t,
  helpers,
  narrow,
}: {
  t: SiteTournament;
  helpers: SiteHelpers;
  narrow: boolean;
}) => (
  <section
    className="sf-panel sfs-empty sfr-closed"
    aria-labelledby="sfr-closed-h"
  >
    <Tiles
      segs={[{ text: "CHECK-IN CLOSED", cols: 15, tone: "r" }]}
      scale={narrow ? 0.85 : 1.4}
      ar={0.74}
      mount
      stagger={34}
      steps={3}
    />
    <h2 id="sfr-closed-h" className="sfr-closed-h">
      Registration for {t.name} is closed
    </h2>
    <button
      type="button"
      className="sfs-cta"
      onClick={() => helpers.go.tournament()}
    >
      Back to the tournament <span aria-hidden>→</span>
    </button>
  </section>
);

/* ── Page ─────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, motionOn, form, reg } = props;
  const t = data.tournament;
  const narrow = useNarrow();
  const shellProps = { ...props, selectedPlayer: null };
  const sections = regSections(form);
  const submitting = reg.status === "submitting";

  if (!form.open) {
    return (
      <Shell props={shellProps}>
        <Heading t={t} helpers={helpers} narrow={narrow} title="CHECK-IN" />
        <Closed t={t} helpers={helpers} narrow={narrow} />
      </Shell>
    );
  }

  if (reg.status === "done") {
    return (
      <Shell props={shellProps}>
        <Heading
          t={t}
          helpers={helpers}
          narrow={narrow}
          title="CHECK-IN"
          compact
        />
        <Done
          t={t}
          reg={reg}
          narrow={narrow}
          helpers={helpers}
          motionOn={motionOn}
        />
      </Shell>
    );
  }

  const hasAside =
    !!form.posterImage ||
    !!form.formNote ||
    form.profileLogin ||
    (!narrow && form.fields.some((f) => f.required));

  return (
    <Shell props={shellProps}>
      <Heading t={t} helpers={helpers} narrow={narrow} title="CHECK-IN" />
      <div className={`sfr-layout${hasAside ? "" : " sfr-solo"}`}>
        {hasAside && <Aside form={form} reg={reg} narrow={narrow} />}
        <form
          className="sfr-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            reg.submit();
          }}
        >
          {sections.map((g, gi) => {
            const isPay = g.key === "payment" && !!form.payment;
            const fields = (
              <div className="sfr-grid">
                {g.fields.map((f) => (
                  <Field key={f.id} field={f} reg={reg} />
                ))}
              </div>
            );
            return (
              <motion.section
                key={g.key}
                className="sf-panel sfr-section"
                aria-labelledby={`sfr-sec-${g.key}`}
                initial={motionOn ? { opacity: 0, y: 14 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08 + gi * 0.07, ease }}
              >
                <div className="sfr-sechead">
                  <span className="sfr-step" aria-hidden>
                    {pad(gi + 1)}
                  </span>
                  <Plate tone={isPay ? "y" : "d"}>
                    {SECTION_PLATE[g.key] ?? "Step"}
                  </Plate>
                  <h2 id={`sfr-sec-${g.key}`} className="sfr-sectitle">
                    {g.title}
                  </h2>
                </div>
                {isPay && form.payment ? (
                  <PaymentPanel pay={form.payment} reg={reg}>
                    {g.fields.length > 0 && fields}
                  </PaymentPanel>
                ) : (
                  fields
                )}
              </motion.section>
            );
          })}

          {reg.error && (
            <div className="sfr-refused">
              <div className="sf-plates">
                <Plate tone="r">Check-in refused</Plate>
              </div>
              <p className="sfr-refused-msg">{reg.error}</p>
              {reg.errorId && (
                <p className="sfr-refused-id">
                  Error ID: <code>{reg.errorId}</code> — share this with the
                  organiser if you need help.
                </p>
              )}
            </div>
          )}

          <div className="sfr-submitrow">
            <button
              type="submit"
              className="sfs-cta sfr-submit"
              disabled={submitting}
              aria-busy={submitting || undefined}
            >
              {submitting ? (
                <>
                  Registering<span aria-hidden>…</span>
                </>
              ) : (
                <>
                  Register <span aria-hidden>→</span>
                </>
              )}
            </button>
            <span className="sfr-submitnote">
              Check your answers, then register. You'll get a registration
              number.
            </span>
          </div>
        </form>
      </div>
    </Shell>
  );
};

export default Register;
