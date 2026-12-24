/**
 * Sound kit for the Broadcast room. Synthesised with Web Audio, no files.
 *
 * Separate from lib/auctionSounds.ts on purpose: the classic room keeps its
 * own sounds untouched. One AudioContext for the page; browsers start it
 * suspended until a user gesture, so the room calls `unlock()` from its first
 * pointer or key event. Until then calls are silently dropped rather than
 * queued — a burst of stale ticks after the first click would be worse.
 */

type Wave = OscillatorType;

class BroadcastSounds {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;

  private context(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Call from a user gesture. Safe to call repeatedly. */
  unlock() {
    const ctx = this.context();
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  private ready(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.context();
    if (!ctx || ctx.state !== "running") return null;
    return ctx;
  }

  private tone(ctx: AudioContext, freq: number, at: number, dur: number, peak: number, type: Wave = "sine", glideTo?: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(this.master!);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  /** Short noise burst — the body of the gavel strike. */
  private thud(ctx: AudioContext, at: number, dur: number, peak: number, cutoff: number) {
    const frames = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 3);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = peak;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(at);
  }

  /** A bid landed. Pitch rises a little with each raise on the same player. */
  bid(step = 0) {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 740 * Math.pow(2, Math.min(step, 12) / 24);
    this.tone(ctx, base, now, 0.09, 0.16, "triangle");
    this.tone(ctx, base * 1.5, now + 0.045, 0.08, 0.08, "sine");
  }

  /** A bid was taken back: the same blip, falling. */
  undo() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 660, now, 0.14, 0.12, "triangle", 440);
  }

  /** Countdown tick; `urgent` in the last few seconds. */
  tick(urgent: boolean) {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, urgent ? 1320 : 990, ctx.currentTime, 0.035, urgent ? 0.12 : 0.07, "square");
  }

  /** A new player is up. */
  reveal() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 220, now, 0.5, 0.08, "sine", 440);
    this.tone(ctx, 880, now + 0.32, 0.22, 0.07, "triangle");
  }

  /** Gavel, then a fanfare. A record sale gets a longer, brighter one. */
  sold(record = false) {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.thud(ctx, now, 0.18, 0.9, 900);
    this.tone(ctx, 90, now, 0.25, 0.35, "sine", 55);
    const notes = record ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(ctx, f, now + 0.16 + i * 0.11, i === notes.length - 1 ? 0.55 : 0.18, 0.14, "triangle"));
    if (record) this.tone(ctx, 2093, now + 0.75, 0.6, 0.05, "sine");
  }

  unsold() {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.thud(ctx, now, 0.12, 0.5, 500);
    [392, 349.23, 293.66].forEach((f, i) => this.tone(ctx, f, now + 0.08 + i * 0.16, 0.28, 0.1, "triangle"));
  }
}

export const broadcastSounds = new BroadcastSounds();
