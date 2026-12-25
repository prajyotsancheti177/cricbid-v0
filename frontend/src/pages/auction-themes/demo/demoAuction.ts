import type { Player, Team } from "@/types/auction";
import type { RawRoomState } from "../stage";
import { portrait } from "./portraits";

/**
 * A pretend auction for reviewing themes without a live room.
 *
 * It behaves like the /auction socket as far as a theme can tell: it keeps a
 * room state and emits the same one-off events (bidPlaced, undoBid,
 * playerSelected, sold, unsold) that the director turns into moments. It can
 * run a scripted loop, take a host's clicks, or freeze on one scene so a
 * screenshot is the same every time.
 *
 * Every name, photo and number here is made up.
 */

export type DemoScene = "idle" | "bidding" | "sold" | "record" | "unsold" | "between";
export const DEMO_SCENES: DemoScene[] = ["idle", "bidding", "sold", "record", "unsold", "between"];

/** Highest sale before the demo starts, so a "record" can be called. */
export const DEMO_RECORD_BASELINE = 2200;

type Listener = (...args: unknown[]) => void;

const avatar = (seed: number, jersey: string, backdrop: string) => portrait(seed, jersey, backdrop);

const TEAM_NAMES = [
  "Mumbai Mavericks",
  "Pune Panthers",
  "Nagpur Knights",
  "Delhi Dynamos",
  "Chennai Chargers",
  "Kolkata Kings",
  "Jaipur Jaguars",
  "Hyderabad Hawks",
];

const makeTeams = (): Team[] =>
  TEAM_NAMES.map((name, i) => {
    const spent = [3200, 4100, 2600, 5300, 1900, 4700, 3600, 2200][i];
    const players = [6, 7, 5, 8, 4, 7, 6, 5][i];
    return {
      _id: `demo-team-${i + 1}`,
      name,
      totalSpent: spent,
      remainingBudget: 10000 - spent,
      maxPlayersPerTeam: 15,
      playersCount: players,
      maxBiddableAmount: 10000 - spent - (15 - players - 1) * 300,
    } as Team;
  });

const PLAYERS: Player[] = [
  { _id: "demo-p1", name: "Rohan Deshmukh", skill: "All-rounder", playerCategory: "Icon", basePrice: 1000, auctionSerialNumber: 14, age: 27, photo: avatar(1, "#1d4ed8", "#3b4a6b") },
  { _id: "demo-p2", name: "Aarav Kulkarni", skill: "Batsman", playerCategory: "A", basePrice: 500, auctionSerialNumber: 15, age: 23, photo: avatar(2, "#b91c1c", "#5a3b3b") },
  { _id: "demo-p3", name: "Siddharth Rao", skill: "Fast bowler", playerCategory: "A", basePrice: 500, auctionSerialNumber: 16, age: 25, photo: avatar(3, "#047857", "#2f4f45") },
  { _id: "demo-p4", name: "Kabir Shaikh", skill: "Wicket-keeper", playerCategory: "B", basePrice: 300, auctionSerialNumber: 17, age: 21 },
  { _id: "demo-p5", name: "Vihaan Joshi", skill: "Spin bowler", playerCategory: "B", basePrice: 300, auctionSerialNumber: 18, age: 30, photo: avatar(4, "#7c3aed", "#45396b") },
  { _id: "demo-p6", name: "Arjun Venkataraman-Iyer", skill: "Batsman", playerCategory: "Icon", basePrice: 1000, auctionSerialNumber: 19, age: 29, photo: avatar(5, "#c2410c", "#5f4632") },
  { _id: "demo-p7", name: "Dev Patil", skill: "All-rounder", playerCategory: "C", basePrice: 200, auctionSerialNumber: 20, age: 19, photo: avatar(6, "#0e7490", "#2f5563") },
];

/** Bid ladders for the scripted loop: team indexes and whether it ends sold. */
const SCRIPT: { player: number; bidders: number[]; undoAfter?: number; sold: boolean }[] = [
  { player: 0, bidders: [0, 1, 0, 3, 1, 3, 1, 3, 1, 5, 1, 5, 1], sold: true }, // record: ends at 2,400, past the 2,200 baseline
  { player: 1, bidders: [2, 4, 2, 6], undoAfter: 3, sold: true },
  { player: 3, bidders: [], sold: false },
  { player: 2, bidders: [7, 0, 7, 4, 7], sold: true },
  { player: 5, bidders: [5, 2, 5, 6, 5, 2], sold: true },
  { player: 4, bidders: [3, 6], undoAfter: 2, sold: false },
  { player: 6, bidders: [1, 4, 1], sold: true },
];

const increment = (bid: number) => (bid < 1000 ? 50 : bid < 2000 ? 100 : 200);

export class DemoAuction {
  private listeners = new Map<string, Set<Listener>>();
  private timers: ReturnType<typeof setTimeout>[] = [];
  private onChange: (s: RawRoomState) => void;
  private bidStack: { teamId: string; amount: number }[] = [];
  private scriptIndex = 0;
  private lot = 0;
  state: RawRoomState;
  holdMs: number;

  constructor(onChange: (s: RawRoomState) => void, holdMs: number) {
    this.onChange = onChange;
    this.holdMs = holdMs;
    this.state = {
      currentPlayer: null,
      currentBid: 0,
      leadingTeam: null,
      teams: makeTeams(),
      bidPrice: 50,
      playerNumber: 0,
      selectedCategory: "All",
      viewerCount: 248,
    };
  }

  // ── Socket-shaped surface for the director
  on(event: string, fn: Listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
    return this;
  }
  off(event: string, fn: Listener) {
    this.listeners.get(event)?.delete(fn);
    return this;
  }
  private emit(event: string, payload?: unknown) {
    this.listeners.get(event)?.forEach((fn) => fn(payload));
  }
  private set(patch: Partial<RawRoomState>) {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }
  private later(ms: number, fn: () => void) {
    this.timers.push(setTimeout(fn, ms));
  }

  stop() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  // ── Actions (also what the host buttons call in the preview)
  select(playerIndex: number) {
    const player = PLAYERS[playerIndex % PLAYERS.length];
    this.bidStack = [];
    this.lot += 1;
    this.set({ currentPlayer: player, currentBid: 0, leadingTeam: null, bidPrice: increment(player.basePrice || 0), playerNumber: this.lot });
    this.emit("auction:playerSelected", { player });
  }

  bid(teamId: string) {
    const player = this.state.currentPlayer;
    if (!player) return;
    if (this.state.leadingTeam === teamId) return; // a team cannot outbid itself
    const amount = this.state.leadingTeam ? this.state.currentBid + this.state.bidPrice : Math.max(this.state.currentBid, player.basePrice || 0);
    this.bidStack.push({ teamId, amount });
    const team = this.state.teams.find((t) => t._id === teamId);
    this.set({ currentBid: amount, leadingTeam: teamId, bidPrice: increment(amount) });
    this.emit("auction:bidPlaced", { teamId, amount, teamName: team?.name, nextBidIncrement: increment(amount) });
  }

  undo() {
    if (!this.bidStack.length) return;
    this.bidStack.pop();
    const prev = this.bidStack[this.bidStack.length - 1];
    this.set({ currentBid: prev?.amount ?? 0, leadingTeam: prev?.teamId ?? null, bidPrice: increment(prev?.amount ?? 0) });
    this.emit("auction:undoBid", {});
  }

  sold() {
    const player = this.state.currentPlayer;
    const teamId = this.state.leadingTeam;
    if (!player || !teamId) return;
    const amount = this.state.currentBid;
    const teams = this.state.teams.map((t) =>
      t._id === teamId
        ? { ...t, remainingBudget: (t.remainingBudget ?? 0) - amount, totalSpent: (t.totalSpent ?? 0) + amount, playersCount: (t.playersCount ?? 0) + 1 }
        : t,
    );
    const team = teams.find((t) => t._id === teamId)!;
    // The server clears the lot first, then announces the result.
    this.set({ currentPlayer: null, currentBid: 0, leadingTeam: null, teams });
    this.emit("auction:sold", { player: { ...player, sold: true, amtSold: amount, teamId }, team, amount });
  }

  unsold() {
    const player = this.state.currentPlayer;
    if (!player) return;
    this.set({ currentPlayer: null, currentBid: 0, leadingTeam: null });
    this.emit("auction:unsold", { player });
  }

  next() {
    this.select(this.scriptIndex++);
  }

  // ── The scripted loop
  run() {
    this.stop();
    const step = SCRIPT[this.scriptIndex % SCRIPT.length];
    this.scriptIndex += 1;
    this.select(step.player);
    let t = 2600;
    step.bidders.forEach((ti, i) => {
      this.later(t, () => this.bid(this.state.teams[ti]._id as string));
      t += 950 + ((i * 337) % 700);
      if (step.undoAfter === i + 1) {
        this.later(t, () => this.undo());
        t += 1400;
      }
    });
    t += 1600;
    this.later(t, () => (step.sold && this.state.leadingTeam ? this.sold() : this.unsold()));
    this.later(t + this.holdMs + 1400, () => this.run());
  }

  // ── Frozen scenes, for screenshots and side-by-side review
  scene(name: DemoScene) {
    this.stop();
    if (name === "between") {
      this.set({ currentPlayer: null, currentBid: 0, leadingTeam: null });
      return;
    }
    const ids = this.state.teams.map((t) => t._id as string);
    if (name === "unsold") {
      this.select(3);
      this.unsold();
      return;
    }
    this.select(name === "record" ? 0 : 1);
    if (name === "idle") return;
    const ladder = name === "record" ? [0, 1, 0, 3, 1, 3, 1, 3, 1, 5, 1, 5, 1] : [2, 4, 2, 6, 2];
    ladder.forEach((i) => this.bid(ids[i]));
    if (name === "sold" || name === "record") this.sold();
  }
}
