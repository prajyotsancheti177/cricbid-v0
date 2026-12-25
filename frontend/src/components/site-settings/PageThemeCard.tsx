import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/form/select";
import { ExternalLink, Loader2, Lock, Palette } from "lucide-react";
import { Link } from "react-router-dom";
import catalogue from "../../../../shared/auction-room-themes.json";
import { useToast } from "@/hooks/use-toast";
import { fetchAllRoomConfigs, saveRoomConfigs, type AllRoomConfigs } from "@/lib/auctionRoomConfig";
import { clearPageThemeCache } from "@/lib/siteTheme";

const THEME_NAME: Record<string, string> = Object.fromEntries(catalogue.themes.map((t) => [t.id, t.name]));

const label = (id: string, data: AllRoomConfigs, tournamentId?: string): string => {
  if (id === "classic") return "Classic";
  if (id !== "match") return THEME_NAME[id] || id;
  const room = (tournamentId && data.tournaments[tournamentId]) || data.defaultConfig;
  return THEME_NAME[room] ? `Same as auction room (${THEME_NAME[room]})` : "Same as auction room (Classic)";
};

const themeOptions = (
  <>
    <SelectItem value="match">Same as auction room</SelectItem>
    {catalogue.themes.map((t) => (
      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
    ))}
  </>
);

/**
 * Boss-only editor for the look of the public tournament pages:
 * /tournaments, /tournament/:id, /players, /teams and /team/:id.
 * Stored beside the auction room choice; the API refuses every other role.
 */
export const PageThemeCard = () => {
  const { toast } = useToast();
  const [data, setData] = useState<AllRoomConfigs | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetchAllRoomConfigs()
      .then(setData)
      .catch((e) => setLoadError(e instanceof Error ? e.message : "Could not load"));
  }, []);

  const save = async (pages: { defaultTheme?: string; tournaments?: Record<string, string | null> }, message: string) => {
    setSaving(true);
    try {
      setData(await saveRoomConfigs({ pages }));
      clearPageThemeCache();
      toast({ title: "Saved", description: message });
    } catch (e) {
      toast({ title: "Could not save", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const tournaments = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = data?.tournamentList || [];
    return q ? list.filter((t) => t.name.toLowerCase().includes(q)) : list;
  }, [data, filter]);

  const title = (
    <CardTitle className="flex items-center gap-2">
      <Palette className="h-5 w-5 text-primary" /> Tournament pages
      <Badge variant="secondary" className="ml-1 gap-1"><Lock className="h-3 w-3" /> Boss only</Badge>
    </CardTitle>
  );

  if (loadError) {
    return (
      <Card className="mt-4">
        <CardHeader>{title}<CardDescription className="text-destructive">{loadError}</CardDescription></CardHeader>
      </Card>
    );
  }
  if (!data) {
    return (
      <Card className="mt-4">
        <CardContent className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin" /></CardContent>
      </Card>
    );
  }

  const pages = data.pages || { defaultTheme: "classic", tournaments: {} };

  return (
    <Card className="mt-4">
      <CardHeader>
        {title}
        <CardDescription>
          Choose how the public pages look: the tournament list, a tournament, its players, its teams
          and a team. Classic is the pages as they are today and is never changed here. Hosts can
          switch a themed page back to classic for their tools. "Same as auction room" follows the
          room chosen above, when that room is one of the themes.
        </CardDescription>
        <Link to="/site-themes" className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          Review all {catalogue.themes.length} page themes with sample data <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="space-y-8">
        <section className="space-y-2">
          <Label className="text-base">Default for every tournament</Label>
          <p className="text-sm text-muted-foreground">
            Also the look of the tournament list itself, which belongs to no single tournament.
          </p>
          <Select
            value={pages.defaultTheme}
            disabled={saving}
            onValueChange={(v) => save({ defaultTheme: v }, `Tournament pages now default to ${label(v, data)}.`)}
          >
            <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="classic">Classic (original)</SelectItem>
              {themeOptions}
            </SelectContent>
          </Select>
        </section>

        <section className="space-y-3">
          <div>
            <Label className="text-base">Per tournament</Label>
            <p className="text-sm text-muted-foreground">Overrides the default for one tournament's pages.</p>
          </div>
          <Input placeholder="Filter tournaments…" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-xs" />
          <div className="max-h-80 overflow-y-auto divide-y rounded-md border">
            {tournaments.map((t) => {
              const own = pages.tournaments[t.id];
              return (
                <div key={t.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{t.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {t.isPrivate ? "Private · " : ""}
                      {own ? `Uses ${label(own, data, t.id)}` : `Follows default (${label(pages.defaultTheme, data, t.id)})`}
                    </div>
                  </div>
                  <Select
                    value={own || "default"}
                    disabled={saving}
                    onValueChange={(v) =>
                      save(
                        { tournaments: { [t.id]: v === "default" ? null : v } },
                        v === "default" ? `${t.name}'s pages now follow the default.` : `${t.name}'s pages now use ${label(v, data, t.id)}.`,
                      )
                    }
                  >
                    <SelectTrigger className="w-44 shrink-0"><SelectValue /></SelectTrigger>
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
      </CardContent>
    </Card>
  );
};
