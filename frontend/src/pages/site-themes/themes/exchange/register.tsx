import { motion } from "framer-motion";
import type { RegField, RegisterProps, RegPayment } from "../../contract";
import { placeOf, regCheckProps, regDomId, regFileProps, regNoteId, regProgress, regSections, regSelectProps, regTextProps } from "../../kit";
import { PH, Shell, enter, itemV, tSym } from "./parts";

/**
 * EXCHANGE — the player registration form as a listing application. Each
 * section is a numbered terminal panel, the fee is a settlement panel with
 * the QR on a white tile, and the submit button sits on an order ticket that
 * counts the required fields filled. A confirmed registration comes back as a
 * filled trade confirmation; a closed form is a trading halt.
 */

const SECTION_CODE: Record<string, string> = { about: "KYC", cricket: "PROFILE", extra: "TERMS", payment: "SETTLEMENT" };

/* ── One field ───────────────────────────────────────────────────────── */

const Note = ({ field, reg }: { field: RegField; reg: RegisterProps["reg"] }) => {
  const err = reg.errors[field.id];
  if (err) return <div id={regNoteId(field.id)} className="rg-note is-err">{err}</div>;
  if (field.hint) return <div id={regNoteId(field.id)} className="rg-note">{field.hint}</div>;
  return null;
};

const FieldLabel = ({ field }: { field: RegField }) => (
  <label htmlFor={regDomId(field.id)} className="rg-lab">
    <span>{field.label}</span>
    {field.required && (
      <span className="rg-req">
        <span aria-hidden="true">REQ</span>
        <span className="sr-only">(required)</span>
      </span>
    )}
  </label>
);

const Field = ({ field, reg }: { field: RegField; reg: RegisterProps["reg"] }) => {
  const err = !!reg.errors[field.id];
  const cls = `rg-f ${field.wide ? "wide" : ""} ${err ? "has-err" : ""}`;

  if (field.type === "checkbox") {
    const on = reg.values[field.id] === true;
    return (
      <div className={cls}>
        <label htmlFor={regDomId(field.id)} className={`rg-chk ${on ? "on" : ""}`}>
          <input {...regCheckProps(field, reg)} className="rg-chk-in" />
          <span className="rg-box" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
            </svg>
          </span>
          <span className="rg-chk-t">
            {field.label}
            {field.required && (
              <span className="rg-req">
                <span aria-hidden="true">REQ</span>
                <span className="sr-only">(required)</span>
              </span>
            )}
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
      <div className={cls}>
        <FieldLabel field={field} />
        <input {...regFileProps(field, reg)} className="sr-only" />
        {picked ? (
          photo ? (
            <div className="rg-photo-set">
              <div className="rg-portrait scan brk">{picked.previewUrl ? <img src={picked.previewUrl} alt="Your photo" /> : <span className="rg-noprev">IMG</span>}</div>
              <div style={{ display: "grid", gap: 10, minWidth: 0, alignContent: "center" }}>
                <span className="rg-ok">
                  <span className="sq" /> PHOTO ATTACHED
                </span>
                <span className="rg-fname">{picked.name}</span>
                <label htmlFor={regDomId(field.id)} className="btn ghost rg-pick">
                  Change photo
                </label>
              </div>
            </div>
          ) : (
            <div className="rg-file-set">
              <span className="rg-thumb">{picked.previewUrl ? <img src={picked.previewUrl} alt="" /> : <span aria-hidden="true">DOC</span>}</span>
              <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                <span className="rg-ok">
                  <span className="sq" /> ATTACHED
                </span>
                <span className="rg-fname">{picked.name}</span>
              </span>
              <label htmlFor={regDomId(field.id)} className="btn ghost rg-pick">
                Change
              </label>
            </div>
          )
        ) : (
          <label htmlFor={regDomId(field.id)} className={`rg-drop ${photo ? "is-photo" : ""}`}>
            <span className="rg-drop-ic" aria-hidden="true">
              {photo ? (
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="12" cy="10" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M5.5 20c1.2-3.4 3.6-5 6.5-5s5.3 1.6 6.5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d="M6 3h8l4 4v14H6z M14 3v4h4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M12 17v-6m-3 3l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              )}
            </span>
            <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
              <span className="rg-drop-t">{photo ? "Add photo" : "Upload file"}</span>
              <span className="rg-drop-s">{photo ? "JPG or PNG · from camera or gallery" : "Image or PDF"}</span>
            </span>
            <span className="rg-drop-go" aria-hidden="true">
              +
            </span>
          </label>
        )}
        <Note field={field} reg={reg} />
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div className={cls}>
        <FieldLabel field={field} />
        <div className="rg-sel">
          <select {...regSelectProps(field, reg)} className="rg-in">
            <option value="">{field.placeholder || "Select"}</option>
            {(field.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <span className="rg-chev" aria-hidden="true">
            <svg viewBox="0 0 12 12">
              <path d="M2 4.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </span>
        </div>
        <Note field={field} reg={reg} />
      </div>
    );
  }

  return (
    <div className={cls}>
      <FieldLabel field={field} />
      {field.type === "textarea" ? <textarea {...regTextProps(field, reg)} rows={3} className="rg-in rg-ta" /> : <input {...regTextProps(field, reg)} className="rg-in" />}
      <Note field={field} reg={reg} />
    </div>
  );
};

/* ── Payment panel ───────────────────────────────────────────────────── */

const Payment = ({ pay, reg }: { pay: RegPayment; reg: RegisterProps["reg"] }) => (
  <div className="rg-pay">
    <div className="rg-pay-qr">
      {pay.qrImage ? (
        <div className="rg-qr">
          <img src={pay.qrImage} alt="UPI QR code for the registration fee" />
        </div>
      ) : null}
      {pay.qrImage && pay.qrDownloadHref && (
        <a href={pay.qrDownloadHref} download className="btn ghost rg-qr-dl">
          <span aria-hidden="true">&darr;</span> Download QR
        </a>
      )}
    </div>
    <div className="rg-pay-info">
      {pay.fee && (
        <div className="quote">
          <span className="lbl">
            <b>FEE</b> &middot; registration
          </span>
          <span className="px">{pay.fee}</span>
          <span className="chg">
            <span className="amb">SETTLE BEFORE YOU SUBMIT</span>
          </span>
        </div>
      )}
      {pay.upiId && (
        <div className="rg-upi">
          <span className="k">UPI ID</span>
          <span className="v">{pay.upiId}</span>
          <button type="button" className={`rg-copy ${reg.copied ? "on" : ""}`} onClick={() => reg.copyUpi()}>
            {reg.copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {pay.payHref && (
        <a href={pay.payHref} className="btn rg-payapp">
          Pay with any UPI app <span aria-hidden="true">&rarr;</span>
        </a>
      )}
      {pay.text && <p className="rg-paytext">{pay.text}</p>}
    </div>
  </div>
);

/* ── Page ────────────────────────────────────────────────────────────── */

const Register = (props: RegisterProps) => {
  const { data, helpers, motionOn, form, reg } = props;
  const t = data.tournament;
  const sym = tSym(t.name);
  const place = placeOf(t);
  const shellProps = { ...props, selectedPlayer: null };

  const head = (
    <motion.div variants={itemV} style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <button type="button" className="back" onClick={() => helpers.go.tournament()}>
          <kbd>&larr;</kbd> Tournament
        </button>
        <div className="crumb">
          <b>{sym}</b> &lt;IPO&gt; &middot; new listing &middot; player registration
        </div>
      </div>
      <h1 className="h1" style={{ marginTop: 6 }}>
        Player registration<span className="cur" aria-hidden="true" />
      </h1>
      <div className="rg-tn">
        <span className="tk">{sym}</span>
        <span className="n">{t.name}</span>
      </div>
      <div className="feat-meta" style={{ marginTop: 0 }}>
        <span>
          Auction <b>{helpers.formatDate(t.auctionDate)}</b>
        </span>
        {place && (
          <span>
            {t.venue ? "Venue" : "City"} <b>{place}</b>
          </span>
        )}
        {t.hostName && (
          <span>
            Host <b>{t.hostName}</b>
          </span>
        )}
      </div>
    </motion.div>
  );

  /* Closed: a trading halt. */
  if (!form.open) {
    return (
      <Shell props={shellProps}>
        <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 18 }}>
          {head}
          <motion.section variants={itemV} className="pn rg-halt">
            <PH n={1} right={<span className="dn">HALTED</span>}>
              Trading halt &middot; {sym}
            </PH>
            <div className="rg-halt-b">
              <span className="rg-halt-ic" aria-hidden="true">
                <i />
                <i />
              </span>
              <div style={{ minWidth: 0, display: "grid", gap: 10 }}>
                <span className="st completed" style={{ justifySelf: "start" }}>
                  <span className="sq" /> Registration closed
                </span>
                <h2 className="rg-halt-t">Registration for {t.name} is closed</h2>
                <p className="rg-halt-s">The organiser is not taking new players for this tournament. You can still follow the market on the tournament page.</p>
                <div>
                  <button type="button" className="btn" onClick={() => helpers.go.tournament()}>
                    <span aria-hidden="true">&larr;</span> Back to the tournament
                  </button>
                </div>
              </div>
            </div>
          </motion.section>
        </motion.div>
      </Shell>
    );
  }

  /* Done: a filled trade confirmation. */
  if (reg.status === "done" && reg.registeredAs) {
    const who = reg.registeredAs;
    return (
      <Shell props={shellProps}>
        <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 18 }} className="rg-done-wrap">
          {head}
          <motion.div variants={itemV} className="ticket rg-done">
            <div className="ticket-h" style={{ background: "var(--g)", color: "#03140a" }}>
              <span className="sq" />
              ORDER FILLED &middot; REGISTERED
            </div>
            <div className="ticket-b" style={{ gap: 14 }}>
              <div className="ticket-row" style={{ alignItems: "center" }}>
                <span style={{ display: "grid", gap: 6, minWidth: 0 }}>
                  <span className="k">Registered as</span>
                  <span className="rg-done-name">{who.name}</span>
                </span>
                <motion.span
                  className="stamp"
                  style={{ color: "var(--g)" }}
                  initial={motionOn ? { scale: 2.2, opacity: 0, rotate: -18 } : false}
                  animate={{ scale: 1, opacity: 1, rotate: -8 }}
                  transition={{ delay: 0.5, type: "spring", damping: 13, stiffness: 260 }}
                >
                  LISTED
                </motion.span>
              </div>
              {who.serial !== null && (
                <div className="ticket-row">
                  <span className="k">Registration #</span>
                  <span className="big">#{who.serial}</span>
                </div>
              )}
              <div className="ticket-row">
                <span className="k">Market</span>
                <span className="v">
                  {sym} &middot; {t.name}
                </span>
              </div>
              <div className="ticket-row">
                <span className="k">Auction</span>
                <span className="v">{helpers.formatDate(t.auctionDate)}</span>
              </div>
              <p className="rg-done-msg">
                Please don&rsquo;t submit the form again &mdash; your registration is saved. Take a screenshot of this screen for your records.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button type="button" className="btn" onClick={() => helpers.go.tournament()}>
                  Tournament home <span aria-hidden="true">&rarr;</span>
                </button>
                <button type="button" className="btn ghost" onClick={() => helpers.go.players()}>
                  <kbd>F2</kbd> Players
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </Shell>
    );
  }

  const groups = regSections(form);
  const prog = regProgress(form, reg);
  const busy = reg.status === "submitting";
  const hasAside = !!form.posterImage || !!form.formNote;
  let n = 0;

  return (
    <Shell props={shellProps}>
      <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 18 }}>
        {head}
        <div className={`rg-grid ${hasAside ? "has-aside" : ""}`}>
          {hasAside && (
            <motion.aside variants={itemV} className="rg-aside">
              {form.posterImage && (
                <div className="pn">
                  <PH right={<>HOST FLYER</>}>Prospectus</PH>
                  <div className="rg-poster">
                    <img src={form.posterImage} alt={`${t.name} poster`} />
                  </div>
                </div>
              )}
              {form.formNote && (
                <div className="pn rg-notice">
                  <PH right={<span className="amb">READ FIRST</span>}>Before you register</PH>
                  <p>{form.formNote}</p>
                </div>
              )}
            </motion.aside>
          )}

          <form
            noValidate
            className="rg-form"
            onSubmit={(e) => {
              e.preventDefault();
              reg.submit();
            }}
          >
            {form.profileLogin && (
              <motion.div variants={itemV} className="rg-login">
                <span className="rg-login-ic" aria-hidden="true">
                  ID
                </span>
                <span className="rg-login-t">
                  Have a CricBid profile? <b>Log in to fill this in</b> &mdash; your details are copied across.
                </span>
                <button type="button" className="btn ghost" onClick={() => reg.openProfileLogin()}>
                  Log in
                </button>
              </motion.div>
            )}

            {groups.map((g) => {
              n += 1;
              const isPay = g.key === "payment" && !!form.payment;
              return (
                <motion.section key={g.key} variants={itemV} className={`pn rg-sec ${isPay ? "rg-sec-pay" : ""}`} aria-labelledby={`rg-sec-${g.key}`}>
                  <div className="ph">
                    <b>{n})</b>
                    <h2 className="t" id={`rg-sec-${g.key}`}>
                      {g.title}
                    </h2>
                    <span className="r">
                      <span className="rg-code">{SECTION_CODE[g.key] ?? "FORM"} &middot; </span>
                      <b>{g.fields.length}</b> {g.fields.length === 1 ? "FIELD" : "FIELDS"}
                    </span>
                  </div>
                  {isPay && form.payment && <Payment pay={form.payment} reg={reg} />}
                  {g.fields.length > 0 && (
                    <div className={`rg-fields ${isPay ? "in-pay" : ""}`}>
                      {g.fields.map((f) => (
                        <Field key={f.id} field={f} reg={reg} />
                      ))}
                    </div>
                  )}
                </motion.section>
              );
            })}

            <motion.div variants={itemV} className="ticket rg-order">
              <div className="ticket-h" style={{ background: prog.done === prog.total ? "var(--g)" : "var(--a)", color: prog.done === prog.total ? "#03140a" : "#1d1202" }}>
                <span className="sq" />
                ORDER TICKET &middot; {prog.done === prog.total ? "READY TO SUBMIT" : `${prog.total - prog.done} REQUIRED LEFT`}
              </div>
              <div className="ticket-b">
                <div className="ticket-row" style={{ alignItems: "center" }}>
                  <span className="k">Required filled</span>
                  <span className="v mono">
                    {prog.done} / {prog.total}
                  </span>
                </div>
                <div className="rg-prog" aria-hidden="true">
                  {Array.from({ length: Math.max(1, prog.total) }, (_, i) => (
                    <i key={i} className={i < prog.done ? "on" : ""} />
                  ))}
                </div>
                {reg.error && (
                  <div className="rg-reject">
                    <div className="rg-reject-h">
                      <span className="sq" /> ORDER REJECTED
                    </div>
                    <p className="rg-reject-m">{reg.error}</p>
                    {reg.errorId && (
                      <p className="rg-reject-id">
                        Error ID: <span className="mono">{reg.errorId}</span> &mdash; share this with the organiser if you need help.
                      </p>
                    )}
                  </div>
                )}
                <button type="submit" className="btn rg-submit" disabled={busy} aria-busy={busy || undefined}>
                  {busy ? (
                    <>
                      <span className="rg-spin" aria-hidden="true" /> Processing order&hellip;
                    </>
                  ) : (
                    <>
                      <kbd aria-hidden="true">&crarr;</kbd> Register
                    </>
                  )}
                </button>
                <p className="rg-fine">Your details go only to the organiser of {t.name}.</p>
              </div>
            </motion.div>
          </form>
        </div>
      </motion.div>
    </Shell>
  );
};

export default Register;
