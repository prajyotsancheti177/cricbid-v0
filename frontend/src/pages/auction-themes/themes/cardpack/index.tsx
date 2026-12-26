import type { ThemeModule } from "../../contract";
import { Fullscreen, Room } from "./room";
import { Stream } from "./stream";
// CSS order matters (equal-specificity overrides): keep this order.
import "./base.css";
import "./room-top.css";
import "./card.css";
import "./room.css";
import "./stream.css";

/**
 * CARD PACK — the auction as a trading-card pack opening.
 *
 * A velvet stage under a spotlight. Every player is a premium card with a
 * rarity tier (Icon = Legendary gold, A = Epic purple, B = Rare blue,
 * C = Common silver). A new player is a pack pull: the card back drops in,
 * shakes, light rays burst and it flips to its face. Bids tilt the card
 * toward the leading team's sleeve and shine the price plate. SOLD stamps the
 * card in the buyer's colour and sends it flying into their binder sleeve; a
 * record sale is a LEGENDARY PULL. Unsold cards go grey and back to the deck.
 */

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
