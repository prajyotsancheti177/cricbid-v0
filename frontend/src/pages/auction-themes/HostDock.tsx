import type { ReactNode } from "react";
import { Search, Undo2 } from "lucide-react";

/**
 * The auctioneer's controls, the same under every theme: a fixed bar along
 * the bottom of the screen. Themes keep `HOST_DOCK_HEIGHT` clear at the bottom
 * when they are the host's screen, so the dock never covers the stage.
 *
 * Deliberately plain and theme-independent: during a live auction the host's
 * buttons must be exactly where they were last time.
 */

export const HOST_DOCK_HEIGHT = 76;

interface Props {
  leaderColour: string | null;
  canSold: boolean;
  canUnsold: boolean;
  canUndo: boolean;
  onChangeMode: () => void;
  onNext: () => void;
  onSearch: () => void;
  onUndo: () => void;
  onUnsold: () => void;
  onSold: () => void;
  extra?: ReactNode;
}

const btn =
  "inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35";

export const HostDock = ({ leaderColour, canSold, canUnsold, canUndo, onChangeMode, onNext, onSearch, onUndo, onUnsold, onSold, extra }: Props) => (
  <div
    className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center border-t border-white/10 bg-[#0b0d14]/95 px-3 text-white"
    style={{ height: HOST_DOCK_HEIGHT, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
  >
    <div className="flex max-w-full items-center gap-2 overflow-x-auto">
      <button type="button" className={`${btn} text-white/60 hover:bg-white/10 hover:text-white`} onClick={onChangeMode}>
        ← Mode
      </button>
      <button type="button" className={`${btn} bg-white/10 hover:bg-white/20`} onClick={onNext} title="N">
        Next player
      </button>
      <button type="button" className={`${btn} bg-white/10 hover:bg-white/20`} onClick={onSearch}>
        <Search className="h-4 w-4" /> Search
      </button>
      <button type="button" className={`${btn} bg-white/10 hover:bg-white/20`} onClick={onUndo} disabled={!canUndo} title="Z">
        <Undo2 className="h-4 w-4" /> Undo
      </button>
      <button type="button" className={`${btn} border border-white/25 hover:bg-white/10`} onClick={onUnsold} disabled={!canUnsold} title="U">
        Unsold
      </button>
      <button
        type="button"
        className={`${btn} px-8 text-base font-black text-slate-950`}
        style={{ background: canSold && leaderColour ? leaderColour : "#64748b" }}
        onClick={onSold}
        disabled={!canSold}
        title="S"
      >
        SOLD
      </button>
      {extra}
      <span className="ml-2 hidden whitespace-nowrap text-[11px] text-white/40 xl:inline">S sold · U unsold · Z undo · N next</span>
    </div>
  </div>
);
