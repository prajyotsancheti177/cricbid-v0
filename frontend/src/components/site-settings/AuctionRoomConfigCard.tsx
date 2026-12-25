import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/form/select";
import { Clapperboard, ExternalLink, Loader2, Lock, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import catalogue from "../../../../shared/auction-room-themes.json";
import { useToast } from "@/hooks/use-toast";
import {
  fetchAllRoomConfigs,
  saveRoomConfigs,
  type AllRoomConfigs,
  type AuctionRoomConfigId,
  type BroadcastSettings,
} from "@/lib/auctionRoomConfig";

const CONFIG_LABEL: Record<AuctionRoomConfigId, string> = {
  classic: "Classic",
  broadcast: "Broadcast",
  ...Object.fromEntries(catalogue.themes.map((t) => [t.id, t.name])),
};

/** Every option after "Classic", in catalogue order. */
const themeOptions = (
  <>
    <SelectItem value="broadcast">Broadcast</SelectItem>
    {catalogue.themes.map((t) => (
      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
    ))}
  </>
);

const TOGGLES: Array<{ key: keyof BroadcastSettings; label: string; hint: string }> = [
  { key: "motionForViewers", label: "Motion on for everyone", hint: "Viewers see the animations without a switch. The auctioneer can still turn them off on their own screen." },
  { key: "teamColours", label: "Team colours", hint: "Tint the leading team, the price and the SOLD card in that team's colour." },
  { key: "confetti", label: "Confetti on SOLD", hint: "A confetti burst in the buyer's colours." },
  { key: "screenShake", label: "Impact shake on SOLD", hint: "A short shake when the SOLD stamp lands." },
  { key: "recordSaleCelebration", label: "Bigger moment for a record sale", hint: "A sale above the tournament's highest price so far gets the full treatment." },
  { key: "bidSound", label: "Bid sound", hint: "A short tick on every bid, for anyone with sound on." },
  { key: "timerTicks", label: "Countdown ticks", hint: "When the countdown is on, ticks speed up near zero." },
  { key: "bidFeed", label: "Bid feed", hint: "A running list of this player's bids, visible to everyone." },
];

/**
 * Boss-only editor for auction room configurations. Rendered only for the boss
 * on /site-settings; the API refuses every other role regardless.
 */
export const AuctionRoomConfigCard = () => {
  const { toast } = useToast();
  const [data, setData] = useState<AllRoomConfigs | null>(null);
  const [draft, setDraft] = useState<BroadcastSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetchAllRoomConfigs()
      .then((d) => { setData(d); setDraft(d.broadcast); })
      .catch((e) => setLoadError(e instanceof Error ? e.message : "Could not load"));
  }, []);

  const save = async (patch: Parameters<typeof saveRoomConfigs>[0], message: string) => {
    setSaving(true);
    try {
      const fresh = await saveRoomConfigs(patch);
      setData(fresh);
      if (patch.broadcast) setDraft(fresh.broadcast);
      toast({ title: "Saved", description: message });
    } catch (e) {
      toast({ title: "Could not save", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const dirty = useMemo(
    () => !!data && !!draft && JSON.stringify(data.broadcast) !== JSON.stringify(draft),
    [data, draft],
  );

  const tournaments = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = data?.tournamentList || [];
    return q ? list.filter((t) => t.name.toLowerCase().includes(q)) : list;
  }, [data, filter]);

  if (loadError) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Clapperboard className="h-5 w-5 text-primary" /> Auction room</CardTitle>
          <CardDescription className="text-destructive">{loadError}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!data || !draft) {
    return (
      <Card className="mt-4">
        <CardContent className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin" /></CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clapperboard className="h-5 w-5 text-primary" /> Auction room
          <Badge variant="secondary" className="ml-1 gap-1"><Lock className="h-3 w-3" /> Boss only</Badge>
        </CardTitle>
        <CardDescription>
          Choose which room each tournament's live auction uses. Classic is the original room and
          is never changed here. The fullscreen and bottom-strip OBS overlays follow the same
          choice; camera HUD, split screen and countdown stay classic. An open room or overlay
          picks up a change the next time it loads.
        </CardDescription>
        <Link to="/auction-themes" className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          Review all {catalogue.themes.length + 1} looks with a pretend auction <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Site-wide default */}
        <section className="space-y-2">
          <Label className="text-base">Default for every tournament</Label>
          <p className="text-sm text-muted-foreground">Used by any tournament without its own choice below.</p>
          <Select
            value={data.defaultConfig}
            disabled={saving}
            onValueChange={(v) => save({ defaultConfig: v as AuctionRoomConfigId }, `Default room is now ${CONFIG_LABEL[v as AuctionRoomConfigId]}.`)}
          >
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="classic">Classic (original)</SelectItem>
              {themeOptions}
            </SelectContent>
          </Select>
        </section>

        {/* Per-tournament */}
        <section className="space-y-3">
          <div>
            <Label className="text-base">Per tournament</Label>
            <p className="text-sm text-muted-foreground">Overrides the default for one tournament.</p>
          </div>
          <Input placeholder="Filter tournaments…" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-xs" />
          <div className="max-h-80 overflow-y-auto divide-y rounded-md border">
            {tournaments.map((t) => {
              const own = data.tournaments[t.id];
              const value = own || "default";
              return (
                <div key={t.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{t.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {t.isPrivate ? "Private · " : ""}
                      {own ? `Uses ${CONFIG_LABEL[own]}` : `Follows default (${CONFIG_LABEL[data.defaultConfig]})`}
                    </div>
                  </div>
                  <Select
                    value={value}
                    disabled={saving}
                    onValueChange={(v) =>
                      save(
                        { tournaments: { [t.id]: v === "default" ? null : (v as AuctionRoomConfigId) } },
                        v === "default" ? `${t.name} now follows the default.` : `${t.name} now uses ${CONFIG_LABEL[v as AuctionRoomConfigId]}.`,
                      )
                    }
                  >
                    <SelectTrigger className="w-40 shrink-0"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="classic">Classic</SelectItem>
                      {themeOptions}
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
            {tournaments.length === 0 && <div className="px-3 py-6 text-center text-sm text-muted-foreground">No tournaments match.</div>}
          </div>
        </section>

        {/* Broadcast settings */}
        <section className="space-y-4">
          <div>
            <Label className="text-base">Broadcast and theme settings</Label>
            <p className="text-sm text-muted-foreground">Apply to every tournament using Broadcast or one of the themes.</p>
          </div>
          {TOGGLES.map(({ key, label, hint }) => (
            <div key={key} className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor={`brc-${key}`}>{label}</Label>
                <p className="text-sm text-muted-foreground">{hint}</p>
              </div>
              <Switch
                id={`brc-${key}`}
                checked={draft[key] as boolean}
                onCheckedChange={(v) => setDraft({ ...draft, [key]: v })}
                className="shrink-0"
              />
            </div>
          ))}
          <div className="flex items-start justify-between gap-4">
            <div>
              <Label htmlFor="brc-hold">SOLD / UNSOLD hold (seconds)</Label>
              <p className="text-sm text-muted-foreground">How long the result stays up before the room moves on. 2–8 seconds.</p>
            </div>
            <Input
              id="brc-hold"
              type="number"
              min={2}
              max={8}
              step={0.5}
              value={draft.soldHoldMs / 1000}
              onChange={(e) => {
                const s = Number(e.target.value);
                if (Number.isFinite(s)) setDraft({ ...draft, soldHoldMs: Math.min(8000, Math.max(2000, Math.round(s * 1000))) });
              }}
              className="w-24 shrink-0"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => setDraft(data.broadcastDefaults)}
              className="gap-1"
            >
              <RotateCcw className="h-4 w-4" /> Defaults
            </Button>
            <Button disabled={!dirty || saving} onClick={() => save({ broadcast: draft }, "Room settings saved.")}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save settings"}
            </Button>
          </div>
        </section>
      </CardContent>
    </Card>
  );
};
