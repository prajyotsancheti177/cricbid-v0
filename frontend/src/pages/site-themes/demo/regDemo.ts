import { useCallback, useEffect, useRef, useState } from "react";
import type { RegController, RegField, RegForm, RegPicked, RegValue, SiteTournament } from "../contract";
import { regDomId } from "../kit";

/**
 * Made-up registration forms for the /site-themes gallery, and a controller
 * that behaves like the real form — required fields, mobile and email checks,
 * a short "submitting" pause, then a registration number — without sending
 * anything anywhere.
 *
 *   ?data=sparse   a two-field form with no fee, note or poster
 *   ?data=big      every field type, long labels and options, a poster
 *   ?state=done | error | closed   open straight on that state
 */

/* --------------------------- sample images --------------------------- */

/** A QR-looking pattern with "SAMPLE" across it. Not a real code: nothing to scan. */
const sampleQr = (() => {
  const n = 25;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const finder = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#111"/>`;
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  let cells = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1" fill="#111"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/>${cells}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}<rect x="5.5" y="10.5" width="14" height="4" rx="0.6" fill="#fff" stroke="#111" stroke-width="0.25"/><text x="12.5" y="13.6" font-family="Arial,sans-serif" font-weight="700" font-size="2.6" text-anchor="middle" fill="#111">SAMPLE</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
})();

/** A flyer-style poster, the kind hosts upload: portrait, busy, all caps. */
const samplePoster = (() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3d2e"/><stop offset="1" stop-color="#06140f"/></linearGradient>
<radialGradient id="s" cx="0.5" cy="0.35" r="0.6"><stop offset="0" stop-color="#ffd76a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="1000" fill="url(#g)"/><rect width="800" height="1000" fill="url(#s)"/>
<ellipse cx="400" cy="980" rx="520" ry="160" fill="#14532d"/>
<g font-family="Impact,Arial Black,sans-serif" text-anchor="middle">
<text x="400" y="150" font-size="44" fill="#ffd76a" letter-spacing="8">SEASON 2026</text>
<text x="400" y="260" font-size="108" fill="#fff">MAHARASHTRA</text>
<text x="400" y="360" font-size="84" fill="#fff">PREMIER LEAGUE</text>
<rect x="170" y="410" width="460" height="74" rx="10" fill="#ffd76a"/>
<text x="400" y="467" font-size="50" fill="#06140f">PLAYER REGISTRATION</text>
<text x="400" y="580" font-size="40" fill="#fff">AUCTION · 18 JAN 2027</text>
<text x="400" y="640" font-size="34" fill="#a7f3d0">8 TEAMS · NAGPUR · ₹500</text>
</g>
<circle cx="400" cy="790" r="70" fill="#b91c1c" stroke="#fff" stroke-width="6"/>
<path d="M345 760 Q400 790 455 760 M345 820 Q400 790 455 820" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="8 6"/>
<text x="400" y="955" font-family="Arial,sans-serif" font-size="22" fill="#fff" fill-opacity="0.7" text-anchor="middle">Sample poster — made-up tournament</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
})();

/* ------------------------------ fields ------------------------------- */

const f = (field: Partial<RegField> & Pick<RegField, "id" | "label" | "type" | "section">): RegField => ({
  required: false,
  wide: field.type === "textarea" || field.type === "photo" || field.type === "file" || field.type === "checkbox",
  hint: "",
  ...field,
});

const SKILLS = ["Batsman", "Bowler", "All-rounder", "Wicket-keeper"];

const builtIns = (t: SiteTournament): RegField[] => [
  f({ id: "name", label: "Full Name", type: "text", section: "about", required: true, placeholder: "As on your Aadhaar card" }),
  f({ id: "age", label: "Age", type: "number", section: "about", required: true, placeholder: "e.g. 24" }),
  f({ id: "gender", label: "Gender", type: "select", section: "about", options: ["Male", "Female", "Other"], placeholder: "Select gender" }),
  f({ id: "mobile", label: "Mobile Number", type: "tel", section: "about", required: true, placeholder: "10-digit mobile", hint: "Auction updates come on WhatsApp to this number." }),
  f({ id: "email", label: "Email Address", type: "email", section: "about", placeholder: "you@example.com" }),
  f({ id: "address", label: "Address", type: "textarea", section: "about", placeholder: "Area and city", wide: true }),
  f({ id: "skill", label: "Playing Role", type: "select", section: "cricket", required: true, options: SKILLS, placeholder: "Select role" }),
  f({ id: "playerCategory", label: "Player Category", type: "select", section: "cricket", required: true, options: t.playerCategories, placeholder: "Select category" }),
  f({ id: "photo", label: "Photo", type: "photo", section: "cricket", required: true, hint: "A clear face photo. It goes on your auction card." }),
];

const paymentProof = f({ id: "cf-payment-proof", label: "Payment screenshot", type: "file", section: "payment", required: true, hint: "The confirmation screen from your UPI app." });

const PAYMENT = {
  fee: "₹500",
  qrImage: sampleQr,
  qrDownloadHref: sampleQr,
  upiId: "sample-league@upi",
  payHref: "#sample-payment",
  text: "The fee covers your kit and match balls.\nPay first, then upload the screenshot below.",
};

export const regDemoForm = (t: SiteTournament): RegForm => ({
  open: true,
  posterImage: samplePoster,
  formNote: "Open to players living in Vidarbha.\nTrials are on 10 Jan at VCA Civil Lines, Nagpur: bring your own whites.",
  profileLogin: true,
  payment: PAYMENT,
  fields: [
    ...builtIns(t),
    f({ id: "cf-jersey-name", label: "Name on jersey", type: "text", section: "extra", placeholder: "Max 12 letters" }),
    f({ id: "cf-jersey-size", label: "Jersey size", type: "select", section: "extra", required: true, options: ["S", "M", "L", "XL", "XXL"], placeholder: "Select size" }),
    f({ id: "cf-jersey-number", label: "Jersey number", type: "number", section: "extra", placeholder: "1–99" }),
    f({ id: "cf-cricheroes", label: "CricHeroes profile link", type: "text", section: "extra", placeholder: "Paste your profile link" }),
    f({ id: "cf-last-season", label: "I played in last season's league", type: "checkbox", section: "extra" }),
    f({ id: "cf-notes", label: "Anything the organiser should know?", type: "textarea", section: "extra", placeholder: "Injuries, availability, anything else" }),
    paymentProof,
  ],
});

/** Just a name and a number: no fee, note, poster or profile login. */
export const regDemoSparse = (): RegForm => ({
  open: true,
  posterImage: null,
  formNote: "",
  profileLogin: false,
  payment: null,
  fields: [
    f({ id: "name", label: "Full Name", type: "text", section: "about", required: true }),
    f({ id: "mobile", label: "Mobile Number", type: "tel", section: "about", required: true }),
  ],
});

/** Every field type, long labels and options, an awkward poster and a long note. */
export const regDemoBig = (t: SiteTournament): RegForm => {
  const base = regDemoForm(t);
  return {
    ...base,
    formNote:
      "Please read before registering.\n\n1. Players must be 16 or older on the auction date.\n2. Each player may register for one tournament only this season; duplicate registrations across leagues will be cancelled without refund.\n3. Registration closes 48 hours before the auction or when 240 players have registered, whichever comes first.\n4. The organiser's decision on categories is final.",
    fields: [
      ...base.fields.filter((x) => x.section !== "payment"),
      f({ id: "cf-district", label: "Which district do you currently live in, as per your address proof?", type: "select", section: "extra", required: true, options: ["Nagpur", "Wardha", "Bhandara", "Gondia", "Chandrapur", "Gadchiroli", "Amravati", "Akola", "Washim", "Buldhana", "Yavatmal", "Somewhere else in Maharashtra (please mention it in the notes)"], placeholder: "Select one" }),
      f({ id: "cf-batting-hand", label: "Batting hand", type: "select", section: "extra", options: ["Right-hand bat", "Left-hand bat"], placeholder: "Select" }),
      f({ id: "cf-bowling-style", label: "Bowling style (leave blank if you do not bowl in matches)", type: "select", section: "extra", options: ["Right-arm fast", "Right-arm medium", "Left-arm fast", "Left-arm medium", "Right-arm off-break", "Right-arm leg-break", "Left-arm orthodox", "Left-arm wrist spin"], placeholder: "Select" }),
      f({ id: "cf-highest", label: "Highest score in a leather-ball match", type: "number", section: "extra" }),
      f({ id: "cf-club", label: "Current club or academy, with the coach's name if you train with one", type: "text", section: "extra", wide: true }),
      f({ id: "cf-aadhaar", label: "Aadhaar card (front side)", type: "file", section: "extra", required: true, hint: "Used only to check your age. Not shared with team owners." }),
      f({ id: "cf-rules", label: "I have read the rules above and agree that the organiser's decision on categories and disputes is final", type: "checkbox", section: "extra", required: true }),
      paymentProof,
    ],
  };
};

/* ---------------------------- controller ----------------------------- */

const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RegDemoState = "done" | "error" | null;

/**
 * The gallery's stand-in for the real form's logic. It checks what the real
 * form checks and pretends to register; nothing leaves the page.
 */
export const useDemoRegistration = (form: RegForm, start: RegDemoState): RegController => {
  const [values, setValues] = useState<Record<string, RegValue>>({});
  const [files, setFiles] = useState<Record<string, RegPicked | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<RegController["status"]>(start === "done" ? "done" : "editing");
  const [error, setError] = useState(start === "error" ? "This mobile number is already registered for Maharashtra Premier League 2026." : "");
  const [errorId, setErrorId] = useState(start === "error" ? "RE-7Q2M4K" : "");
  const [copied, setCopied] = useState(false);
  const urls = useRef<string[]>([]);
  const timer = useRef<number>();

  useEffect(() => () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    window.clearTimeout(timer.current);
  }, []);

  const setValue = useCallback((id: string, value: RegValue) => {
    setValues((v) => ({ ...v, [id]: value }));
    setErrors((e) => (e[id] ? { ...e, [id]: "" } : e));
    setError("");
  }, []);

  const pickFile = useCallback((id: string, file: File | null) => {
    let picked: RegPicked | null = null;
    if (file) {
      const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      if (previewUrl) urls.current.push(previewUrl);
      picked = { name: file.name, previewUrl };
    }
    setFiles((fs) => ({ ...fs, [id]: picked }));
    setErrors((e) => (e[id] ? { ...e, [id]: "" } : e));
  }, []);

  const submit = useCallback(() => {
    if (status !== "editing") return;
    const next: Record<string, string> = {};
    for (const field of form.fields) {
      const v = values[field.id];
      const text = typeof v === "string" ? v.trim() : "";
      const empty = field.type === "photo" || field.type === "file" ? !files[field.id] : field.type === "checkbox" ? v !== true : text === "";
      if (field.required && empty) {
        next[field.id] = field.type === "photo" ? "Add a photo." : field.type === "file" ? "Upload this file." : field.type === "checkbox" ? "Tick this to continue." : field.type === "select" ? "Pick one." : "This is required.";
        continue;
      }
      if (!text) continue;
      if (field.id === "mobile" && !MOBILE.test(text.replace(/\D/g, "").slice(-10))) next[field.id] = "Enter a 10-digit mobile number.";
      if (field.type === "email" && !EMAIL.test(text)) next[field.id] = "That email doesn't look right.";
      if (field.id === "age") {
        const n = Number(text);
        if (!Number.isFinite(n) || n < 8 || n > 80) next[field.id] = "Enter an age between 8 and 80.";
      }
    }
    setErrors(next);
    setError("");
    setErrorId("");
    const first = form.fields.find((x) => next[x.id]);
    if (first) {
      const el = document.getElementById(regDomId(first.id));
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
      return;
    }
    setStatus("submitting");
    timer.current = window.setTimeout(() => {
      setStatus("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 1100);
  }, [files, form.fields, status, values]);

  const copyUpi = useCallback(() => {
    navigator.clipboard?.writeText(form.payment?.upiId ?? "").catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }, [form.payment?.upiId]);

  const openProfileLogin = useCallback(() => {
    // The real form opens the CricBid profile sign-in; the preview fills in a sample player instead.
    setValues((v) => ({ ...v, name: "Pushkar Sancheti", age: "27", gender: "Male", mobile: "9876543210", email: "pushkar@example.com", skill: "All-rounder" }));
    setErrors({});
  }, []);

  const name = String(values.name ?? "").trim();
  return {
    values,
    files,
    errors,
    status,
    error,
    errorId,
    registeredAs: status === "done" ? { name: name || "Pushkar Sancheti", serial: 129 } : null,
    copied,
    setValue,
    pickFile,
    submit,
    copyUpi,
    openProfileLogin,
  };
};
