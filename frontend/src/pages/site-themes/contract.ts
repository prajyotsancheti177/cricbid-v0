import type { FC } from "react";
import type { Player, Team } from "@/types/auction";

/**
 * The contract between the site-page previews and a theme.
 *
 * A site theme draws five public pages: the tournament list, one tournament,
 * the player registry, the team list and one team. It gets ready data and
 * helpers and owns everything visual: header, layout, cards, motion. It never
 * fetches and never touches the router: links go through `helpers.go`, a
 * player's details through `helpers.openPlayer`.
 *
 * Each site theme shares its id, name and look with the auction-room theme of
 * the same id (src/pages/auction-themes/themes/<id>/), so one pick can carry
 * a tournament from its listing to its auction room.
 */

export type SitePage = "tournaments" | "tournament" | "players" | "teams" | "team";
export const SITE_PAGES: SitePage[] = ["tournaments", "tournament", "players", "teams", "team"];
export const PAGE_LABEL: Record<SitePage, string> = {
  tournaments: "Tournaments",
  tournament: "Tournament",
  players: "Players",
  teams: "Teams",
  team: "Team",
};

export type TournamentStatus = "upcoming" | "live" | "completed";

export interface SiteTournament {
  _id: string;
  name: string;
  /** ISO date of the auction, or "" when not set: print through helpers.formatDate (gives "Date TBA"). */
  auctionDate: string;
  createdAt: string;
  status: TournamentStatus;
  /** May be "" on real tournaments: print through placeOf() from ../kit. */
  venue: string;
  /** May be "" on real tournaments. */
  city: string;
  /** "" on real tournaments (host names are not published): hide it, with its label, when empty. */
  hostName: string;
  totalBudget: number;
  noOfTeams: number;
  minPlayersPerTeam: number;
  maxPlayersPerTeam: number;
  playerCategories: string[];
  /** Base price per category, in Pts. */
  categoryBasePrices: Record<string, number>;
  playerCount: number;
  soldCount: number;
  /** Total Pts spent so far (0 before the auction). */
  totalSpent: number;
}

/** Where a player stands: bought, passed over, or not yet called. */
export type PlayerState = "sold" | "unsold" | "remaining";

export interface SitePlayer extends Player {
  _id: string;
  name: string;
  state: PlayerState;
  /** May be "" on real players. Same for playerCategory. */
  skill: string;
  playerCategory: string;
  basePrice: number;
  auctionSerialNumber: number;
  /** Missing on many real players. */
  age?: number;
  /** "" on real players (only the demo has it). Same for the two styles. */
  city: string;
  battingStyle: string;
  bowlingStyle: string;
  /** Set when sold. */
  teamId?: string;
  teamName?: string;
  amtSold?: number;
  /** A short line of form, for detail panels ("412 runs · SR 148"). "" when unknown. */
  form: string;
}

export interface SiteTeam extends Team {
  _id: string;
  name: string;
  /** Two- or three-letter code ("NK"). */
  short: string;
  /** email and mobile are "" unless the viewer manages the tournament: hide them when empty. */
  owner: { name: string; email: string; mobile: string };
  players: SitePlayer[];
  totalSpent: number;
  remainingBudget: number;
  maxPlayersPerTeam: number;
  /** The biggest purchase, or null with an empty squad. */
  topBuy: SitePlayer | null;
}

export interface SiteData {
  /** Every tournament, for the list page. */
  tournaments: SiteTournament[];
  /** The tournament the other four pages belong to. */
  tournament: SiteTournament;
  players: SitePlayer[];
  teams: SiteTeam[];
  /** The team the team page shows. */
  team: SiteTeam;
}

export interface SiteHelpers {
  formatPts: (n: number) => string;
  /** "14 Feb 2027", or "Date TBA" for "". */
  formatDate: (iso: string) => string;
  /** The team's colour (hex), from its name. */
  teamColour: (team: { name: string } | string | null | undefined) => string;
  /** The photo URL, or null to draw initials. */
  photoUrl: (p: Player) => string | null;
  initials: (name: string) => string;
  /** In-preview navigation. Use these for every link and button. */
  go: {
    tournaments: () => void;
    tournament: (id?: string) => void;
    players: () => void;
    teams: () => void;
    team: (id?: string) => void;
  };
  /** Open (or, with null, close) a player's detail panel. */
  openPlayer: (p: SitePlayer | null) => void;
  /**
   * The tournament's auction room. Optional: a theme that draws no auction
   * button can ignore it. `canHost` is true only for a viewer who manages
   * that tournament (its host, a granted host, or an admin), so a theme shows
   * "Start auction" to them alone; anyone may `open` the room to watch.
   */
  auction?: {
    open: (tournamentId: string) => void;
    canHost: (tournamentId: string) => boolean;
  };
}

export interface PageProps {
  data: SiteData;
  helpers: SiteHelpers;
  /** The player whose detail panel is open, or null. Every page must render it. */
  selectedPlayer: SitePlayer | null;
  /** False when the viewer prefers reduced motion or ?motion=0. */
  motionOn: boolean;
}

/* ------------------------------------------------------------------ */
/* Player registration                                                 */
/* ------------------------------------------------------------------ */

/**
 * The registration form is a sixth page, reviewed in the /site-themes gallery
 * beside the other five. A theme only draws it: the fields, their order,
 * labels and rules come from the tournament's form config (`RegForm`), and
 * every value, check and submission goes through `RegController`. A theme
 * never validates, uploads or posts anything itself, so the same component
 * can later sit on the real /register page with a controller that does.
 */

/** The gallery's pages: the five public pages plus the registration form. */
export type PreviewPage = SitePage | "register";
export const PREVIEW_PAGES: PreviewPage[] = [...SITE_PAGES, "register"];
export const PREVIEW_PAGE_LABEL: Record<PreviewPage, string> = { ...PAGE_LABEL, register: "Register" };

export type RegFieldType = "text" | "number" | "tel" | "email" | "textarea" | "select" | "checkbox" | "photo" | "file";

/**
 * Where a field sits. "about": who the player is; "cricket": skill, category,
 * photo; "extra": the host's own questions; "payment": proof-of-payment
 * uploads, drawn inside the payment panel when there is one.
 */
export type RegSection = "about" | "cricket" | "extra" | "payment";

export interface RegField {
  /**
   * "name", "age", "gender", "mobile", "email", "address", "skill",
   * "playerCategory", "photo", or a host's custom field id. Give the control
   * the DOM id `regDomId(field.id)` (from ../kit) so labels, errors and the
   * controller's focus-on-error all line up.
   */
  id: string;
  /** The host's own wording; can be long. */
  label: string;
  type: RegFieldType;
  required: boolean;
  /** For "select": the choices, in order. */
  options?: string[];
  placeholder?: string;
  section: RegSection;
  /** Wants a full row (textarea, photo, file, checkbox, address). */
  wide: boolean;
  /** A short hint under the field, or "". */
  hint: string;
}

export interface RegPayment {
  /** "₹500", or "" when the host set no amount. */
  fee: string;
  /** The host's QR image, or null. */
  qrImage: string | null;
  /** A link that downloads the QR, or null when the host turned it off. */
  qrDownloadHref: string | null;
  /** May be "". When set, show it as text with a Copy button (reg.copyUpi). */
  upiId: string;
  /** Opens a UPI app on a phone, or null. Draw it as a plain <a href>. */
  payHref: string | null;
  /** The host's own payment instructions, or "". Keep its line breaks (white-space: pre-wrap). */
  text: string;
}

export interface RegForm {
  /** False when registration is closed: draw a closed notice, no form. */
  open: boolean;
  /** The host's poster (any aspect ratio, often a phone photo of a flyer), or null. Show it whole (object-fit: contain). */
  posterImage: string | null;
  /** "Before you register" note from the host, or "". Keep its line breaks. */
  formNote: string;
  /** Every field the player sees, in order. "name" is always first and required. */
  fields: RegField[];
  /** The payment panel, or null when the host has none. */
  payment: RegPayment | null;
  /** Offer "Have a CricBid profile? Log in to fill this in" (reg.openProfileLogin). */
  profileLogin: boolean;
}

export type RegValue = string | boolean;

/** A picked file: its name, and an object URL to preview it when it is an image. */
export interface RegPicked {
  name: string;
  previewUrl: string | null;
}

export interface RegController {
  /** Text, number, select and textarea values are strings; checkboxes are booleans. */
  values: Record<string, RegValue>;
  /** Photo and file fields. */
  files: Record<string, RegPicked | null>;
  /** After a refused submit: a message per field id. Show it under that field. */
  errors: Record<string, string>;
  status: "editing" | "submitting" | "done";
  /** A refusal from the organiser's side ("" when none), shown above the submit button. */
  error: string;
  /** Quote-able id for that refusal, or "". */
  errorId: string;
  /** Set once registered. serial may be null. */
  registeredAs: { name: string; serial: number | null } | null;
  /** True for a moment after the UPI id was copied. */
  copied: boolean;
  setValue: (id: string, value: RegValue) => void;
  /** Pass the first picked file, or null to clear. */
  pickFile: (id: string, file: File | null) => void;
  /** Call from the form's onSubmit (after preventDefault) — never validate yourself. */
  submit: () => void;
  copyUpi: () => void;
  openProfileLogin: () => void;
}

export interface RegisterProps extends PageProps {
  form: RegForm;
  reg: RegController;
}

export interface SiteThemeModule {
  Tournaments: FC<PageProps>;
  Tournament: FC<PageProps>;
  Players: FC<PageProps>;
  Teams: FC<PageProps>;
  Team: FC<PageProps>;
  /** The player registration form. Optional only while themes are being built. */
  Register?: FC<RegisterProps>;
}
