/**
 * The two editions of the Card theme, as the overlay builder uses them: the
 * real card faces, packs and stream pieces of Card Pack and Foil Rush, plus
 * their stylesheets (all scoped under .th-cardpack / .th-foilrush). Both
 * editions share one structure, so a widget picks an edition and renders the
 * same components with that edition's class prefix.
 */
import * as cpCard from "../../../auction-themes/themes/cardpack/Card";
import * as cpShared from "../../../auction-themes/themes/cardpack/shared";
import * as cpStream from "../../../auction-themes/themes/cardpack/stream";
import * as frCard from "../../../auction-themes/themes/foilrush/Card";
import * as frShared from "../../../auction-themes/themes/foilrush/shared";
import * as frStream from "../../../auction-themes/themes/foilrush/stream";
// Same order as each theme's index.tsx: equal-specificity overrides depend on it.
import "../../../auction-themes/themes/cardpack/base.css";
import "../../../auction-themes/themes/cardpack/room-top.css";
import "../../../auction-themes/themes/cardpack/card.css";
import "../../../auction-themes/themes/cardpack/room.css";
import "../../../auction-themes/themes/cardpack/stream.css";
import "../../../auction-themes/themes/foilrush/base.css";
import "../../../auction-themes/themes/foilrush/room-top.css";
import "../../../auction-themes/themes/foilrush/card.css";
import "../../../auction-themes/themes/foilrush/room.css";
import "../../../auction-themes/themes/foilrush/stream.css";
import type { OverlayTheme, Props } from "../../types";
import { str } from "../../lib";

export type EditionId = "cardpack" | "foilrush";

export interface Edition {
  id: EditionId;
  /** Class prefix: cp (Card Pack) or fr (Foil Rush). */
  px: "cp" | "fr";
  /** Root classes for a stream-style host. */
  root: string;
  Card: typeof cpCard;
  shared: typeof cpShared;
  stream: typeof cpStream;
  /** Foil Rush only: the full-frame foil border and the SOLD shockwave. */
  FoilFrame: typeof frStream.FoilFrame | null;
  Shockwave: typeof frStream.Shockwave | null;
}

export const EDITIONS: Record<EditionId, Edition> = {
  cardpack: { id: "cardpack", px: "cp", root: "th-cardpack cp-st", Card: cpCard, shared: cpShared, stream: cpStream, FoilFrame: null, Shockwave: null },
  foilrush: {
    id: "foilrush",
    px: "fr",
    root: "th-foilrush fr-st",
    Card: frCard as unknown as typeof cpCard,
    shared: frShared as unknown as typeof cpShared,
    stream: frStream as unknown as typeof cpStream,
    FoilFrame: frStream.FoilFrame,
    Shockwave: frStream.Shockwave,
  },
};

export const EDITION_FIELD_OPTIONS = [
  { value: "auto", label: "Follow the layout's base" },
  { value: "cardpack", label: "Card Pack" },
  { value: "foilrush", label: "Foil Rush" },
];

/** A widget's edition: its own choice, else the layout base (Card Pack for a classic layout). */
export const editionFor = (p: Props, theme: OverlayTheme): Edition => {
  const own = str(p.edition);
  if (own === "cardpack" || own === "foilrush") return EDITIONS[own];
  return theme.base === "foilrush" ? EDITIONS.foilrush : EDITIONS.cardpack;
};
