import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type {
  RegController,
  RegField,
  RegForm,
  RegisterProps,
} from "../../contract";
import {
  type RegSectionGroup,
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
import { Empty, Power, Scan, Segs, Shell } from "./index";
import { DotMatrix } from "./led";

/**
 * FLOODLIGHTS — the player registration form.
 *
 * Signing up is filling in the team sheet before a night match: each section
 * is a numbered steel-housed scoreboard, the controls are dark consoles set
 * into it with ice-blue edges, and the head board counts the required fields
 * filled as LED segments. Registering lights the board: REGISTERED in dot
 * matrix and the registration number on an amber panel, with one floodlight
 * flash. Nothing moves near the inputs after the boards power on.
 */

const ICE = "#7dd3fc";
const AMBER = "#fbbf24";
const cls = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");
const pad2 = (n: number) => String(n).padStart(2, "0");
/** Characters the dot-matrix glyph set can draw. */
const LED_OK = /^[A-Za-z0-9 ,.:\-+/₹]+$/;

/* ── Field pieces ──────────────────────────────────────────────────────── */

const Req = ({ on }: { on: boolean }) =>
  on ? (
    <>
      <span className="sfl-req" aria-hidden />
      <span className="sr-only"> (required)</span>
    </>
  ) : null;

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="sfl-flabel">
    {field.label}
    <Req on={field.required} />
  </label>
);

const Note = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const err = reg.errors[field.id];
  if (!err && !field.hint) return null;
  return (
    <p id={regNoteId(field.id)} className={cls("sfl-note", err && "is-err")}>
      {err && (
        <span className="sfl-err-mark" aria-hidden>
          !
        </span>
      )}
      {err || field.hint}
    </p>
  );
};

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
    <path
      d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="13.2" r="3.3" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const DocIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
    <path
      d="M6 3.5h8l4 4v13H6z M14 3.5v4h4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M9 13h6M9 16.5h6" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

/** The empty portrait slot: a dim silhouette on an unlit LED board. */
const Silhouette = () => (
  <span className="sfl-slot" aria-hidden>
    <svg viewBox="0 0 60 80" width="100%" height="100%">
      <circle cx="30" cy="30" r="12" fill="rgba(125,211,252,0.22)" />
      <path d="M8 80c2-18 11-26 22-26s20 8 22 26z" fill="rgba(125,211,252,0.22)" />
    </svg>
  </span>
);

const PhotoField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  const input = <input {...regFileProps(field, reg)} className="sr-only sfl-file-in" />;
  return (
    <>
      <FieldLabel field={field} />
      {picked ? (
        <div className="flex items-end gap-4">
          <div className="sfl-portrait">
            {picked.previewUrl ? (
              <img
                src={picked.previewUrl}
                alt="Your photo"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="grid h-full w-full place-items-center p-2 text-center text-[13px] sfl-mute">
                No preview
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <span className="sfl-label" style={{ color: "#86efac" }}>
              Photo added
            </span>
            <span className="truncate text-[15px] sfl-mute">{picked.name}</span>
            <div className="relative">
              {input}
              <label
                htmlFor={regDomId(field.id)}
                className="sfl-btn sfl-btn--ghost sfl-small-btn cursor-pointer"
              >
                Change photo
              </label>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative">
          {input}
          <label htmlFor={regDomId(field.id)} className="sfl-pick">
            <Silhouette />
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="flex items-center gap-2 text-[19px] font-extrabold uppercase tracking-[0.12em] text-white">
                <span style={{ color: ICE }}>
                  <CameraIcon />
                </span>
                Add photo
              </span>
              <span className="text-[15px] leading-snug sfl-mute">
                Choose from your gallery or take one now
              </span>
            </span>
          </label>
        </div>
      )}
      <Note field={field} reg={reg} />
    </>
  );
};

const FileField = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const picked = reg.files[field.id];
  return (
    <>
      <FieldLabel field={field} />
      <div className="relative">
        <input {...regFileProps(field, reg)} className="sr-only sfl-file-in" />
        <label
          htmlFor={regDomId(field.id)}
          className={cls("sfl-pick", picked && "is-picked")}
        >
          {picked ? (
            picked.previewUrl ? (
              <img
                src={picked.previewUrl}
                alt=""
                className="h-14 w-14 shrink-0 rounded-[2px] object-cover"
              />
            ) : (
              <span className="sfl-doc">
                <DocIcon />
              </span>
            )
          ) : (
            <span className="sfl-doc">
              <DocIcon />
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            {picked ? (
              <>
                <span className="truncate text-[17px] font-bold text-white">
                  {picked.name}
                </span>
                <span className="sfl-label" style={{ color: "#86efac" }}>
                  Uploaded
                </span>
              </>
            ) : (
              <>
                <span className="text-[19px] font-extrabold uppercase tracking-[0.12em] text-white">
                  Upload file
                </span>
                <span className="text-[15px] leading-snug sfl-mute">
                  Image or PDF
                </span>
              </>
            )}
          </span>
          {picked && (
            <span className="sfl-change" aria-hidden>
              Change
            </span>
          )}
        </label>
      </div>
      <Note field={field} reg={reg} />
    </>
  );
};

const Field = ({ field, reg }: { field: RegField; reg: RegController }) => {
  const wrap = cls("min-w-0", field.wide && "md:col-span-2");
  switch (field.type) {
    case "checkbox":
      return (
        <div className={wrap}>
          <label htmlFor={regDomId(field.id)} className="sfl-check">
            <input {...regCheckProps(field, reg)} className="sr-only" />
            <span className="sfl-box" aria-hidden>
              <svg viewBox="0 0 16 16" width="16" height="16">
                <path
                  d="M3 8.5l3.2 3.2L13 4.8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="square"
                />
              </svg>
            </span>
            <span className="min-w-0 text-[17px] font-semibold leading-snug text-white">
              {field.label}
              <Req on={field.required} />
            </span>
          </label>
          <Note field={field} reg={reg} />
        </div>
      );
    case "select": {
      const empty = String(reg.values[field.id] ?? "") === "";
      return (
        <div className={wrap}>
          <FieldLabel field={field} />
          <select
            {...regSelectProps(field, reg)}
            className={cls("sfl-ctl sfl-ctl-select", empty && "is-empty")}
          >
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
    }
    case "photo":
      return (
        <div className={wrap}>
          <PhotoField field={field} reg={reg} />
        </div>
      );
    case "file":
      return (
        <div className={wrap}>
          <FileField field={field} reg={reg} />
        </div>
      );
    case "textarea":
      return (
        <div className={wrap}>
          <FieldLabel field={field} />
          <textarea {...regTextProps(field, reg)} rows={3} className="sfl-ctl" />
          <Note field={field} reg={reg} />
        </div>
      );
    default:
      return (
        <div className={wrap}>
          <FieldLabel field={field} />
          <input {...regTextProps(field, reg)} className="sfl-ctl" />
          <Note field={field} reg={reg} />
        </div>
      );
  }
};

const Fields = ({ fields, reg }: { fields: RegField[]; reg: RegController }) => (
  <div className="grid gap-x-5 gap-y-6 md:grid-cols-2">
    {fields.map((f) => (
      <Field key={f.id} field={f} reg={reg} />
    ))}
  </div>
);

/* ── Boards ────────────────────────────────────────────────────────────── */

/** A numbered scoreboard holding one section of the form. */
const Board = ({
  n,
  title,
  id,
  children,
  right,
}: {
  n: number;
  title: string;
  id: string;
  children: ReactNode;
  right?: ReactNode;
}) => (
  <Power>
    <section aria-labelledby={id} className="sfl-frame">
      <div className="sfl-screen">
        <div className="sfl-board-head">
          <div className="sfl-mesh shrink-0">
            <DotMatrix
              text={pad2(n)}
              color="#f3fbff"
              glow={ICE}
              dense={false}
              style={{ height: 26, width: "auto" }}
            />
          </div>
          <h2
            id={id}
            className="sfl-name min-w-0 text-[24px] sm:text-[28px]"
            style={{ textShadow: "0 0 0.3em rgba(125,211,252,0.35)" }}
          >
            {title}
          </h2>
          {right && <div className="ml-auto shrink-0">{right}</div>}
        </div>
        <div className="relative z-[6] px-4 pb-6 pt-5 sm:px-6 sm:pb-7">
          {children}
        </div>
      </div>
    </section>
  </Power>
);

const Fee = ({ fee }: { fee: string }) =>
  LED_OK.test(fee) ? (
    <div className="sfl-mesh">
      <DotMatrix
        text={fee}
        color="#fff7db"
        glow={AMBER}
        dense={false}
        style={{ height: 46, width: "auto", maxWidth: "100%" }}
      />
    </div>
  ) : (
    <span
      className="sfl-title block"
      style={{ fontSize: 46, color: "#fff7db", textShadow: `0 0 0.3em ${AMBER}` }}
    >
      {fee}
    </span>
  );

const PaymentBoard = ({
  n,
  group,
  form,
  reg,
}: {
  n: number;
  group: RegSectionGroup;
  form: RegForm;
  reg: RegController;
}) => {
  const pay = form.payment!;
  return (
    <Board n={n} title={group.title} id="reg-sec-payment">
      <div
        className={cls(
          "grid gap-5",
          pay.qrImage && "md:grid-cols-[auto_minmax(0,1fr)] md:gap-7",
        )}
      >
        {pay.qrImage && (
          <div className="flex flex-col items-center gap-3 md:items-start">
            <div className="sfl-qr">
              <img
                src={pay.qrImage}
                alt="Payment QR code"
                className="block h-[200px] w-[200px]"
              />
            </div>
            {pay.qrDownloadHref && (
              <a
                href={pay.qrDownloadHref}
                download
                className="sfl-btn sfl-btn--ghost sfl-small-btn w-[224px]"
              >
                Download QR
              </a>
            )}
          </div>
        )}
        <div className="grid min-w-0 content-start gap-5">
          {pay.fee && (
            <div className="sfl-panel sfl-stat">
              <span className="sfl-label">Registration fee</span>
              <Fee fee={pay.fee} />
            </div>
          )}
          {pay.upiId && (
            <div className="min-w-0">
              <span className="sfl-label">UPI ID</span>
              <div className="mt-2 flex items-stretch gap-2">
                <code className="sfl-upi">{pay.upiId}</code>
                <button
                  type="button"
                  onClick={reg.copyUpi}
                  className={cls(
                    "sfl-btn sfl-small-btn shrink-0",
                    reg.copied ? "sfl-btn--lit" : "sfl-btn--ghost",
                  )}
                >
                  <span aria-live="polite">{reg.copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
          )}
          {pay.payHref && (
            <a href={pay.payHref} className="sfl-btn sfl-btn--lit sfl-pay">
              Pay with any UPI app <span aria-hidden>→</span>
            </a>
          )}
          {pay.text && (
            <p className="whitespace-pre-wrap text-[17px] font-medium leading-relaxed text-[#dbeafe]">
              {pay.text}
            </p>
          )}
        </div>
      </div>
      {group.fields.length > 0 && (
        <div className="mt-6 border-t border-[rgba(125,211,252,0.16)] pt-6">
          <Fields fields={group.fields} reg={reg} />
        </div>
      )}
    </Board>
  );
};

/* ── Page states ───────────────────────────────────────────────────────── */

const Head = ({ props }: { props: RegisterProps }) => {
  const { data, helpers, form, reg, motionOn } = props;
  const t = data.tournament;
  const place = placeOf(t);
  const prog = regProgress(form, reg);
  return (
    <Power className="mt-3">
      <div className="sfl-frame">
        <div className="sfl-screen grid gap-2 p-2">
          <div
            className="sfl-panel flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3"
            style={{
              background:
                "linear-gradient(90deg, rgba(125,211,252,0.1), rgba(125,211,252,0.02) 60%)",
            }}
          >
            {form.open ? (
              <span className="sfl-label inline-flex items-center gap-2" style={{ color: "#bbf7d0" }}>
                <i className="sfl-open-dot" aria-hidden />
                Registration open
              </span>
            ) : (
              <span className="sfl-label inline-flex items-center gap-2" style={{ color: "#fecdd3" }}>
                <i className="sfl-open-dot is-off" aria-hidden />
                Registration closed
              </span>
            )}
            {t.auctionDate && (
              <span className="sfl-label" style={{ color: "#f3fbff" }}>
                Auction {helpers.formatDate(t.auctionDate)}
              </span>
            )}
            {place && (
              <span className="sfl-label min-w-0" style={{ color: "rgba(186,230,253,0.85)", letterSpacing: "0.14em" }}>
                {place}
              </span>
            )}
          </div>
          <div className="sfl-panel px-4 py-6 sm:px-7 sm:py-8">
            <h1>
              <span className="sfl-kicker">Player registration</span>
              <span
                className="sfl-title mt-3 block"
                style={{ fontSize: "clamp(38px, 6.6vw, 88px)" }}
              >
                {t.name}
              </span>
            </h1>
          </div>
          {form.open && prog.total > 0 && (
            <div className="sfl-panel flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
              <span className="sfl-label shrink-0">Team sheet</span>
              <div className="min-w-[120px] flex-1">
                <Segs n={prog.total} share={prog.share} />
              </div>
              <span className="shrink-0 text-[15px] font-bold tracking-wide text-white">
                <span className="sfl-tnum">
                  {prog.done}/{prog.total}
                </span>{" "}
                <span className="sfl-mute">required filled</span>
              </span>
            </div>
          )}
        </div>
        <Scan on={motionOn} />
      </div>
    </Power>
  );
};

const Done = ({ props }: { props: RegisterProps }) => {
  const { data, helpers, reg, motionOn } = props;
  const who = reg.registeredAs;
  return (
    <motion.div
      className="mx-auto mt-3 max-w-[900px]"
      initial={motionOn ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <div className="sfl-frame">
        <div className="sfl-screen px-5 py-9 text-center sm:px-10 sm:py-12">
          {motionOn && (
            <motion.div
              className="sfl-flash"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.95, 0.35, 0.8, 0] }}
              transition={{ duration: 1.6, times: [0, 0.08, 0.2, 0.3, 1] }}
            />
          )}
          <div className="relative z-[6]">
            <div className="sfl-kicker justify-center">
              Player registration · {data.tournament.name}
            </div>
            <div className="sfl-mesh mx-auto mt-6 max-w-[620px]">
              <DotMatrix
                text="REGISTERED"
                color="#f3fbff"
                glow={ICE}
                align="center"
                dense={false}
                style={{ height: "clamp(34px, 8.4vw, 70px)", width: "100%" }}
              />
            </div>
            {who && (
              <>
                <p
                  className="sfl-title mx-auto mt-8 max-w-[760px]"
                  style={{ fontSize: "clamp(32px, 5.6vw, 60px)" }}
                >
                  {who.name}
                </p>
                {who.serial !== null && (
                  <div className="sfl-panel mx-auto mt-7 inline-flex items-center gap-4 px-5 py-4">
                    <span className="sfl-label" style={{ color: "#fde68a" }}>
                      Registration #<span className="sr-only">{who.serial}</span>
                    </span>
                    <div className="sfl-mesh" aria-hidden="true">
                      <DotMatrix
                        text={String(who.serial)}
                        color="#fff7db"
                        glow={AMBER}
                        dense={false}
                        style={{ height: 44, width: "auto" }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
            <p className="mx-auto mt-8 max-w-[560px] text-[18px] font-semibold leading-relaxed text-white">
              Please don't submit the form again — your registration is saved.
              Take a screenshot of this screen for your records.
            </p>
            <button
              type="button"
              onClick={() => helpers.go.tournament()}
              className="sfl-btn sfl-btn--ghost mt-8 w-full sm:w-auto"
            >
              Tournament page <span aria-hidden>→</span>
            </button>
          </div>
        </div>
        <Scan on={motionOn} />
      </div>
    </motion.div>
  );
};

const FormView = ({ props }: { props: RegisterProps }) => {
  const { form, reg } = props;
  const groups = regSections(form);
  const submitting = reg.status === "submitting";
  const hasAside = !!form.posterImage || form.formNote !== "";
  return (
    <div
      className={cls(
        "mt-8 grid gap-6",
        hasAside
          ? "lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start lg:gap-8"
          : "mx-auto max-w-[880px]",
      )}
    >
      {hasAside && (
        <aside className="grid min-w-0 gap-6">
          {form.posterImage && (
            <Power>
              <div className="sfl-frame">
                <div className="sfl-screen">
                  <img
                    src={form.posterImage}
                    alt="Tournament poster"
                    className="relative z-[6] mx-auto block max-h-[60vh] w-full object-contain lg:max-h-[78vh]"
                  />
                </div>
              </div>
            </Power>
          )}
          {form.formNote && (
            <Power>
              <div className="sfl-frame">
                <div className="sfl-screen px-5 py-5">
                  <div className="sfl-label" style={{ color: AMBER }}>
                    Before you register
                  </div>
                  <p className="relative z-[6] mt-3 whitespace-pre-wrap text-[17px] font-medium leading-relaxed text-[#e0f2fe]">
                    {form.formNote}
                  </p>
                </div>
              </div>
            </Power>
          )}
        </aside>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          reg.submit();
        }}
        className="sfl-form grid min-w-0 gap-6"
        aria-label="Player registration"
      >
        {form.profileLogin && (
          <Power>
            <div className="sfl-login">
              <div className="min-w-0">
                <p className="text-[18px] font-bold text-white">
                  Have a CricBid profile?
                </p>
                <p className="text-[15px] sfl-mute">
                  Log in to fill this in with your saved details.
                </p>
              </div>
              <button
                type="button"
                onClick={reg.openProfileLogin}
                className="sfl-btn sfl-btn--ghost sfl-small-btn w-full shrink-0 sm:w-auto"
              >
                Log in
              </button>
            </div>
          </Power>
        )}

        <Power>
          <p className="flex items-center gap-2 text-[15px] sfl-mute">
            <span className="sfl-req !ml-0" aria-hidden /> marks a required field
          </p>
        </Power>

        {groups.map((g, i) =>
          g.key === "payment" && form.payment ? (
            <PaymentBoard key={g.key} n={i + 1} group={g} form={form} reg={reg} />
          ) : (
            <Board key={g.key} n={i + 1} title={g.title} id={`reg-sec-${g.key}`}>
              <Fields fields={g.fields} reg={reg} />
            </Board>
          ),
        )}

        {reg.error && (
          <div className="sfl-refuse" role="alert">
            <span className="sfl-refuse-mark" aria-hidden>
              !
            </span>
            <div className="min-w-0">
              <p className="sfl-label" style={{ color: "#fecdd3" }}>
                Registration not accepted
              </p>
              <p className="mt-2 text-[17px] font-semibold leading-snug text-white">
                {reg.error}
              </p>
              {reg.errorId && (
                <p className="mt-3 select-text text-[15px] leading-snug text-[#fecdd3]">
                  Error ID:{" "}
                  <code className="select-all font-mono text-[15px] font-bold text-white">
                    {reg.errorId}
                  </code>{" "}
                  — share this with the organiser if you need help.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting || undefined}
            className="sfl-btn sfl-btn--lit sfl-submit w-full sm:w-auto sm:min-w-[300px]"
          >
            {submitting ? (
              <>
                Registering
                <span className="sfl-dots" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
              </>
            ) : (
              <>
                Register <span aria-hidden>→</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ── Page ──────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, form, reg } = props;
  const shellProps = { ...props, selectedPlayer: null };
  const done = form.open && reg.status === "done";
  return (
    <Shell props={shellProps} active="tournaments">
      <Power>
        <button
          type="button"
          onClick={() => helpers.go.tournament()}
          className="sfl-back"
        >
          <span aria-hidden>←</span> Tournament
        </button>
      </Power>
      {done ? (
        <Done props={props} />
      ) : (
        <>
          <Head props={props} />
          {form.open ? (
            <FormView props={props} />
          ) : (
            <Power>
              <Empty
                word="CLOSED"
                line={`Registration for ${data.tournament.name} is closed`}
                action={
                  <button
                    type="button"
                    onClick={() => helpers.go.tournament()}
                    className="sfl-btn sfl-btn--lit w-full sm:w-auto"
                  >
                    Back to the tournament
                  </button>
                }
              />
            </Power>
          )}
        </>
      )}
    </Shell>
  );
};

export default Register;
