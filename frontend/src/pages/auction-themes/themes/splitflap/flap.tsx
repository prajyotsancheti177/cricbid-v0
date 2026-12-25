import { createContext, memo, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * The split-flap engine.
 *
 * A board is made of lines; a line is made of segments; a segment is a run of
 * character cells (or a single colour cell). Every cell is a token: one tone
 * letter followed by its payload, e.g. "wA" (warm white A), "y7" (yellow 7),
 * "i " (blank yellow tile), "c#2563eb" (a colour flap).
 *
 * When a cell's token changes it flips through a few intermediate flaps to the
 * new one: the top leaf folds down over the bottom, then the next flap's
 * bottom leaf drops into place. Only cells whose token changed animate, and the
 * leaves exist only while a flip is running. With motion off a cell just swaps.
 */

export type Tone = "w" | "y" | "d" | "r" | "i" | "c";

export interface Seg {
  text?: string;
  /** A colour flap (one cell) instead of text. Empty string = a blank tile. */
  colour?: string;
  cols: number;
  tone?: Tone;
  align?: "left" | "right" | "center";
}

interface FlapEnv {
  motionOn: boolean;
  /** Changing this makes every cell on the board spin and re-land (record sale cascade). */
  spin: number;
}

export const FlapCtx = createContext<FlapEnv>({ motionOn: true, spin: 0 });

const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const BLANK = "w ";
/** Gap between cells and the extra gap between segments, in cell widths. */
const GAP = 0.1;
const SEG = 0.6;

const cssVars = (v: Record<string, string | number>) => v as unknown as CSSProperties;

/** Intermediate flaps on the way to `to`: the characters just before it on its wheel. */
const intermediates = (to: string, n: number, seed: number): string[] => {
  const tone = to[0];
  const ch = to.slice(1);
  if (tone === "c") return n > 0 ? ["w "] : [];
  if (ch === " " || n <= 0) return [];
  const wheel = /[0-9]/.test(ch) ? DIGITS : LETTERS;
  const at = wheel.indexOf(ch);
  const out: string[] = [];
  for (let k = n; k >= 1; k--) {
    const c = at >= 0 ? wheel[(at - k + wheel.length * 4) % wheel.length] : LETTERS[1 + ((seed * 7 + k * 5) % 26)];
    out.push(tone + c);
  }
  return out;
};

const Half = ({ tok, side, leaf }: { tok: string; side: "t" | "b"; leaf?: boolean }) => {
  const tone = tok[0];
  const payload = tok.slice(1);
  const style: CSSProperties | undefined =
    tone === "c"
      ? {
          background:
            side === "t"
              ? `linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0.03)), ${payload}`
              : `linear-gradient(180deg, rgba(0,0,0,0.16), rgba(0,0,0,0.34)), ${payload}`,
        }
      : undefined;
  return (
    <span className={`sf-h sf-${side} sf-t-${tone}${leaf ? " sf-leaf" : ""}`} style={style}>
      <span className="sf-g">{tone === "c" || payload === " " ? "" : payload}</span>
    </span>
  );
};

interface CellProps {
  tok: string;
  idx: number;
  cls: string;
  delay: number;
  stagger: number;
  stepMs: number;
  steps: number;
  row: number;
  mount: boolean;
}

const FlapCell = memo(function FlapCell({ tok, idx, cls, delay, stagger, stepMs, steps, row, mount }: CellProps) {
  const { motionOn, spin } = useContext(FlapCtx);
  const start = mount && motionOn ? BLANK : tok;
  const [st, setSt] = useState({ from: start, to: start, n: 0, flipping: false });
  const landed = useRef(start);
  const lastSpin = useRef(spin);

  useEffect(() => {
    const spinning = spin !== lastSpin.current;
    lastSpin.current = spin;
    if (!motionOn) {
      landed.current = tok;
      setSt((s) => (s.flipping || s.to !== tok || s.from !== tok ? { from: tok, to: tok, n: s.n, flipping: false } : s));
      return;
    }
    if (!spinning && tok === landed.current) {
      setSt((s) => (s.flipping || s.to !== tok ? { from: tok, to: tok, n: s.n, flipping: false } : s));
      return;
    }
    const count = spinning ? 4 + (idx % 3) : tok.slice(1) === " " ? 0 : steps + ((idx * 7) % 2);
    const seq = [...intermediates(tok, count, idx + row * 3), tok];
    const timers: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const tick = () => {
      const from = landed.current;
      const to = seq[i++];
      landed.current = to;
      setSt((s) => ({ from, to, n: s.n + 1, flipping: true }));
      timers.push(setTimeout(i < seq.length ? tick : () => setSt((s) => ({ ...s, from: s.to, flipping: false })), stepMs));
    };
    timers.push(setTimeout(tick, spinning ? row * 90 + idx * 14 : delay + idx * stagger));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tok, spin, motionOn]);

  return (
    <span className={`sf-cell${cls}`} style={cssVars({ "--sd": `${Math.round(stepMs / 2)}ms` })}>
      <Half tok={st.to} side="t" />
      <Half tok={st.flipping ? st.from : st.to} side="b" />
      {st.flipping && <Half key={`a${st.n}`} tok={st.from} side="t" leaf />}
      {st.flipping && <Half key={`b${st.n}`} tok={st.to} side="b" leaf />}
      <span className="sf-split" />
    </span>
  );
});

/** Fit text into exactly `cols` characters. */
export const fit = (text: string, cols: number, align: Seg["align"] = "left") => {
  const t = (text || "").toUpperCase().slice(0, cols);
  if (align === "right") return t.padStart(cols, " ");
  if (align === "center") {
    const left = Math.floor((cols - t.length) / 2);
    return (" ".repeat(left) + t).padEnd(cols, " ");
  }
  return t.padEnd(cols, " ");
};

/** Shorten a person or team name to fit: initials for leading words, then the surname alone, then a cut. */
export const fitName = (name: string, cols: number) => {
  const n = (name || "").toUpperCase().replace(/\s+/g, " ").trim();
  if (n.length <= cols) return n;
  const words = n.split(" ");
  if (words.length > 1) {
    const last = words[words.length - 1];
    const dotted = `${words.slice(0, -1).map((w) => `${w[0]}.`).join(" ")} ${last}`;
    if (dotted.length <= cols) return dotted;
    const bare = `${words.slice(0, -1).map((w) => w[0]).join(" ")} ${last}`;
    if (bare.length <= cols) return bare;
    const firstTwo = words.slice(0, 2).join(" ");
    if (firstTwo.length <= cols) return firstTwo;
    if (last.length <= cols) return last;
  }
  return n.slice(0, cols);
};

/** Word-wrap into at most `lines` lines of `cols` characters (hyphenated words may break after the hyphen). */
export const wrap = (text: string, cols: number, lines: number): string[] => {
  const tryWrap = (t: string) => {
    const words = t.toUpperCase().split(/\s+/).filter(Boolean).flatMap((w) => (w.length > cols && w.includes("-") ? w.split(/(?<=-)/) : [w]));
    const out: string[] = [];
    let cur = "";
    for (const w of words) {
      const joiner = cur && !cur.endsWith("-") ? " " : "";
      if ((cur + joiner + w).length <= cols) cur = cur + joiner + w;
      else {
        if (cur) out.push(cur);
        cur = w.slice(0, cols);
      }
    }
    if (cur) out.push(cur);
    return out;
  };
  let out = tryWrap(text);
  if (out.length > lines) out = tryWrap(fitName(text, cols * lines));
  if (out.length > lines) out = out.slice(0, lines);
  while (out.length < lines) out.push("");
  return out;
};

interface LineProps {
  segs: Seg[];
  /** Cell width / height. */
  ar?: number;
  stepMs?: number;
  /** Intermediate flaps per change (each cell adds 0 or 1). */
  steps?: number;
  /** ms between neighbouring cells starting. */
  stagger?: number;
  delay?: number;
  /** Row index on the board, for the record cascade. */
  row?: number;
  /** Flip in from blank when first mounted. */
  mount?: boolean;
  className?: string;
}

export const FlapLine = ({ segs, ar = 0.7, stepMs = 70, steps = 2, stagger = 22, delay = 0, row = 0, mount = false, className }: LineProps) => {
  const toks: { tok: string; seg: boolean }[] = [];
  segs.forEach((s, si) => {
    if (s.colour !== undefined) {
      for (let k = 0; k < s.cols; k++) toks.push({ tok: s.colour ? `c${s.colour}` : BLANK, seg: si > 0 && k === 0 });
      return;
    }
    const text = fit(s.text ?? "", s.cols, s.align);
    for (let k = 0; k < s.cols; k++) toks.push({ tok: `${s.tone ?? "w"}${text[k]}`, seg: si > 0 && k === 0 });
  });
  const n = toks.length;
  const u = n + (n - 1) * GAP + (segs.length - 1) * SEG;
  return (
    <div className={`sf-line${className ? ` ${className}` : ""}`} style={cssVars({ "--u": u.toFixed(3), "--ar": ar })}>
      {toks.map((t, i) => (
        <FlapCell
          key={i}
          tok={t.tok}
          idx={i}
          cls={i === 0 ? " sf-first" : t.seg ? " sf-segstart" : ""}
          delay={delay}
          stagger={stagger}
          stepMs={stepMs}
          steps={steps}
          row={row}
          mount={mount}
        />
      ))}
    </div>
  );
};

/** Column captions that line up exactly with the segments of a FlapLine below them. */
export const LabelLine = ({ segs, className }: { segs: { label: string; cols: number; align?: "left" | "right" }[]; className?: string }) => {
  const n = segs.reduce((a, s) => a + s.cols, 0);
  const u = n + (n - 1) * GAP + (segs.length - 1) * SEG;
  return (
    <div className={`sf-line sf-labels${className ? ` ${className}` : ""}`} style={cssVars({ "--u": u.toFixed(3) })}>
      {segs.map((s, i) => (
        <span key={i} className={`sf-lab-cell${i > 0 ? " sf-segstart" : ""}${s.align === "right" ? " sf-lab-r" : ""}`} style={cssVars({ "--c": s.cols })}>
          {s.label}
        </span>
      ))}
    </div>
  );
};

/**
 * One giant flap for a picture: on a new key the old picture's top half folds
 * down and the new picture's bottom half drops into place.
 */
export const PictureFlap = ({ k, children, className }: { k: string; children: ReactNode; className?: string }) => {
  const { motionOn } = useContext(FlapCtx);
  const [flip, setFlip] = useState<{ n: number; prev: ReactNode } | null>(null);
  const shown = useRef<ReactNode>(children);
  const lastKey = useRef(k);
  const count = useRef(0);

  useLayoutEffect(() => {
    if (lastKey.current === k) return;
    lastKey.current = k;
    if (!motionOn) return;
    count.current += 1;
    setFlip({ n: count.current, prev: shown.current });
    const t = setTimeout(() => setFlip(null), 760);
    return () => clearTimeout(t);
  }, [k, motionOn]);

  useEffect(() => {
    shown.current = children;
  });

  const inner = (node: ReactNode) => <div className="sf-pf-inner">{node}</div>;
  return (
    <div className={`sf-pf${className ? ` ${className}` : ""}`}>
      <div className="sf-pf-h sf-t">{inner(children)}</div>
      <div className="sf-pf-h sf-b">{inner(flip ? flip.prev : children)}</div>
      {flip && (
        <div key={`t${flip.n}`} className="sf-pf-h sf-t sf-pf-leaf">
          {inner(flip.prev)}
        </div>
      )}
      {flip && (
        <div key={`b${flip.n}`} className="sf-pf-h sf-b sf-pf-leaf">
          {inner(children)}
        </div>
      )}
      <div className="sf-pf-split" />
    </div>
  );
};
