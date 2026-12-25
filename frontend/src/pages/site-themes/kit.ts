import { useMemo, useState } from "react";
import { getTeamColor } from "@/lib/overlayUtils";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { initials } from "../auction-themes/kit";
import type { ChangeEvent } from "react";
import type { PlayerState, RegController, RegField, RegForm, RegSection, SiteHelpers, SitePlayer, SiteTeam } from "./contract";

/**
 * Shared logic for site themes, so every theme filters, sorts and formats the
 * same way and only the look differs. Themes may also use, from
 * ../auction-themes/kit: PlayerPhoto (photo with face framing and initials
 * fallback), RollingNumber, useGoogleFonts, rgb.
 */

export const formatPts = (n: number) => Math.round(n || 0).toLocaleString("en-IN");

export const formatDate = (iso: string) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "Date TBA";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export const buildHelpers = (go: SiteHelpers["go"], openPlayer: SiteHelpers["openPlayer"]): SiteHelpers => ({
  formatPts,
  formatDate,
  teamColour: (team) => getTeamColor(typeof team === "string" ? team : team?.name || "Team"),
  photoUrl: (p) => (p.photo ? getDriveThumbnail(p.photo as string) : null),
  initials,
  go,
  openPlayer,
});

/**
 * "Venue, City" from whatever the tournament has; "" when it has neither.
 * Real tournaments often have no venue or city, so themes print this rather
 * than the two fields with a comma between them.
 */
export const placeOf = (t: { venue?: string; city?: string }) => [t.venue, t.city].filter(Boolean).join(", ");

/** Joins the non-empty parts with a separator, so a missing part leaves no stray " · ". */
export const joinParts = (parts: Array<string | false | null | undefined>, sep = " · ") => parts.filter(Boolean).join(sep);

export type StateFilter = "all" | PlayerState;

/**
 * The player registry's search and filters: free text (name, skill, city,
 * team, serial number), category and state. `counts` are for the state tabs
 * and ignore the state filter itself.
 */
export const usePlayerFilters = (players: SitePlayer[]) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [state, setState] = useState<StateFilter>("all");

  const matchesText = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (p: SitePlayer) =>
      !q ||
      [p.name, p.skill, p.city, p.teamName ?? "", String(p.auctionSerialNumber)].some((s) => s.toLowerCase().includes(q));
  }, [query]);

  const base = useMemo(
    () => players.filter((p) => matchesText(p) && (category === "all" || p.playerCategory === category)),
    [players, matchesText, category],
  );
  const filtered = useMemo(() => base.filter((p) => state === "all" || p.state === state), [base, state]);
  const counts = useMemo(
    () => ({
      all: base.length,
      sold: base.filter((p) => p.state === "sold").length,
      unsold: base.filter((p) => p.state === "unsold").length,
      remaining: base.filter((p) => p.state === "remaining").length,
    }),
    [base],
  );

  return { query, setQuery, category, setCategory, state, setState, filtered, counts };
};

/** The team list's search (team name, owner, player names). */
export const useTeamSearch = (teams: SiteTeam[]) => {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.owner.name.toLowerCase().includes(q) ||
        t.players.some((p) => p.name.toLowerCase().includes(q)),
    );
  }, [teams, query]);
  return { query, setQuery, filtered };
};

export const STATE_LABEL: Record<PlayerState, string> = { sold: "Sold", unsold: "Unsold", remaining: "Yet to bid" };

/** Share of the squad filled, 0–1. */
export const squadFill = (t: SiteTeam) => Math.min(1, t.players.length / Math.max(1, t.maxPlayersPerTeam));

/** Share of the purse spent, 0–1. */
export const purseUsed = (t: SiteTeam) => Math.min(1, t.totalSpent / Math.max(1, t.totalSpent + t.remainingBudget));

/* ------------------------------------------------------------------ */
/* Player registration                                                 */
/* ------------------------------------------------------------------ */

/** The DOM id for a registration field's control. Labels use it as htmlFor; the controller focuses it on error. */
export const regDomId = (fieldId: string) => `reg-${fieldId}`;
/** The DOM id for a field's error/hint text, for aria-describedby. */
export const regNoteId = (fieldId: string) => `reg-${fieldId}-note`;

export const REG_SECTION_TITLE: Record<RegSection, string> = {
  about: "About you",
  cricket: "Your cricket",
  extra: "A few more questions",
  payment: "Registration fee",
};

export interface RegSectionGroup {
  key: RegSection;
  title: string;
  fields: RegField[];
}

/**
 * The form's fields grouped into sections, in order, skipping empty ones.
 * "payment" is listed when there is a payment panel or a payment-proof
 * upload; draw its fields inside the panel.
 */
export const regSections = (form: RegForm): RegSectionGroup[] => {
  const order: RegSection[] = ["about", "cricket", "extra", "payment"];
  return order
    .map((key) => ({ key, title: REG_SECTION_TITLE[key], fields: form.fields.filter((f) => f.section === key) }))
    .filter((g) => g.fields.length > 0 || (g.key === "payment" && !!form.payment));
};

const INPUT_TYPE: Partial<Record<RegField["type"], string>> = { text: "text", number: "number", tel: "tel", email: "email" };
const AUTOCOMPLETE: Record<string, string> = { name: "name", mobile: "tel-national", email: "email", address: "street-address", age: "off" };
const INPUT_MODE: Partial<Record<RegField["type"], "numeric" | "tel" | "email" | "text">> = { number: "numeric", tel: "tel", email: "email" };

/**
 * Everything a text, number, tel, email or textarea control needs: spread it
 * on the <input>/<textarea> and style it however the theme likes.
 */
export const regTextProps = (field: RegField, reg: RegController) => ({
  id: regDomId(field.id),
  name: field.id,
  ...(field.type === "textarea" ? {} : { type: INPUT_TYPE[field.type] ?? "text" }),
  value: String(reg.values[field.id] ?? ""),
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => reg.setValue(field.id, e.target.value),
  placeholder: field.placeholder ?? "",
  autoComplete: AUTOCOMPLETE[field.id] ?? "off",
  inputMode: INPUT_MODE[field.type],
  "aria-required": field.required || undefined,
  "aria-invalid": reg.errors[field.id] ? true : undefined,
  "aria-describedby": reg.errors[field.id] || field.hint ? regNoteId(field.id) : undefined,
});

/** For a native <select>. Render a first, empty <option value=""> with field.placeholder. */
export const regSelectProps = (field: RegField, reg: RegController) => ({
  id: regDomId(field.id),
  name: field.id,
  value: String(reg.values[field.id] ?? ""),
  onChange: (e: ChangeEvent<HTMLSelectElement>) => reg.setValue(field.id, e.target.value),
  "aria-required": field.required || undefined,
  "aria-invalid": reg.errors[field.id] ? true : undefined,
  "aria-describedby": reg.errors[field.id] || field.hint ? regNoteId(field.id) : undefined,
});

/** For a checkbox <input>. */
export const regCheckProps = (field: RegField, reg: RegController) => ({
  id: regDomId(field.id),
  name: field.id,
  type: "checkbox" as const,
  checked: reg.values[field.id] === true,
  onChange: (e: ChangeEvent<HTMLInputElement>) => reg.setValue(field.id, e.target.checked),
  "aria-invalid": reg.errors[field.id] ? true : undefined,
  "aria-describedby": reg.errors[field.id] || field.hint ? regNoteId(field.id) : undefined,
});

/**
 * For a photo or file <input type="file">. It is usually visually hidden
 * (className "sr-only") behind a themed <label htmlFor={regDomId(id)}> that
 * acts as the button; the input clears itself so the same file can be picked
 * again.
 */
export const regFileProps = (field: RegField, reg: RegController) => ({
  id: regDomId(field.id),
  name: field.id,
  type: "file" as const,
  accept: field.type === "photo" ? "image/*" : "image/*,application/pdf",
  onChange: (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (f) reg.pickFile(field.id, f);
  },
  "aria-invalid": reg.errors[field.id] ? true : undefined,
  "aria-describedby": reg.errors[field.id] || field.hint ? regNoteId(field.id) : undefined,
});

/** How many required fields are filled, for an optional progress meter. */
export const regProgress = (form: RegForm, reg: RegController) => {
  const req = form.fields.filter((f) => f.required);
  const done = req.filter((f) =>
    f.type === "photo" || f.type === "file" ? !!reg.files[f.id] : f.type === "checkbox" ? reg.values[f.id] === true : String(reg.values[f.id] ?? "").trim() !== "",
  ).length;
  return { done, total: req.length, share: req.length ? done / req.length : 1 };
};
