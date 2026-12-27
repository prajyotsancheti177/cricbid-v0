import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, ExternalLink, KeyRound, LayoutTemplate, Loader2, MoreHorizontal, Pencil, Plus, Trash2, Files } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useWorkspace, isFeatureOn } from "../workspace/TournamentWorkspace";
import { obsUrl, overlayApi } from "./api";
import { Canvas } from "./Canvas";
import { makeDemoData } from "./data";
import { TEMPLATES, type Template } from "./templates";

import type { Layout } from "./types";
import { WIDGETS } from "./widgets/registry";

const TEMPLATE_GROUPS = [
  { name: "Card theme", blurb: "Built on the Card Pack and Foil Rush graphics: trading cards, pack pulls, SOLD stamps." },
  { name: "Classic", blurb: "Clean panels in your own colours." },
] as const;

/** A layout drawn small, with demo data, fitted into a 16:9 frame. */
const Thumb = ({ layout, tournamentName }: { layout: Pick<Layout, "width" | "height" | "theme" | "widgets">; tournamentName?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const data = useMemo(() => makeDemoData(tournamentName || undefined), [tournamentName]);
  const h = (w * 9) / 16;
  const s = Math.min(w / layout.width, h / layout.height);
  const left = (w - layout.width * s) / 2;
  return (
    <div ref={ref} className="relative w-full overflow-hidden rounded-md bg-[#101216]" style={{ aspectRatio: "16 / 9" }}>
      <div
        className="pointer-events-none absolute top-0 origin-top-left bg-[repeating-conic-gradient(#1a1c22_0_25%,#22252c_0_50%)] bg-[length:48px_48px]"
        style={{ left, width: layout.width, height: layout.height, transform: `scale(${s})` }}
      >
        <Canvas layout={layout} data={data} />
      </div>
    </div>
  );
};

const OverlayBuilderSection = () => {
  const { tournament } = useWorkspace();
  const tid = tournament._id;
  const navigate = useNavigate();
  const { toast } = useToast();
  const [list, setList] = useState<Layout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [template, setTemplate] = useState<Template>(TEMPLATES.find((t) => t.id === "card-broadcast") || TEMPLATES[1]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ kind: "delete" | "rotate"; layout: Layout } | null>(null);
  // Built once: each call makes fresh widget ids, which would remount the previews.
  const previews = useMemo(() => new Map(TEMPLATES.map((t) => [t.id, { width: t.width, height: t.height, theme: t.theme || null, widgets: t.widgets() }])), []);

  const load = () => overlayApi.list(tid).then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [tid]); // eslint-disable-line react-hooks/exhaustive-deps

  const fail = (e: unknown) => toast({ title: "Something went wrong", description: (e as Error).message, variant: "destructive" });

  const create = async () => {
    setBusy(true);
    try {
      const l = await overlayApi.create(tid, {
        name: name.trim() || template.name,
        width: template.width,
        height: template.height,
        theme: template.theme || null,
        widgets: template.widgets(),
      });
      navigate(`/tournament/${tid}/overlay-builder/${l.id}`);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (l: Layout) => {
    try {
      await navigator.clipboard.writeText(obsUrl(l.publicKey));
      toast({ title: "OBS link copied", description: `Add it in OBS as a Browser source, ${l.width} × ${l.height}.` });
    } catch {
      fail(new Error("Couldn't copy the link"));
    }
  };

  const act = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn();
      toast({ title: done });
      await load();
    } catch (e) {
      fail(e);
    }
  };

  const overlaysOff = !isFeatureOn(tournament, "obsOverlays");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Overlay builder</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Design your own stream overlays: drag {WIDGETS.length} live widgets, sponsor logos, images and video anywhere on the screen, then add the link to OBS.
          </p>
        </div>
        <Button onClick={() => { setName(""); setCreating(true); }} className="gap-2"><Plus className="h-4 w-4" /> New overlay</Button>
      </div>

      {overlaysOff ? (
        <p className="text-sm text-muted-foreground border border-border rounded-lg px-3 py-2">
          The built-in OBS overlays are turned off for this tournament in Settings. Custom overlays you build here still work.
        </p>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!list && !error ? <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : null}

      {list && !list.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2"><LayoutTemplate className="h-5 w-5" /> No overlays yet</CardTitle>
            <CardDescription>Start from a template (auction broadcast, camera HUD, starting soon, leaderboard or vertical) or a blank canvas.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setCreating(true)} className="gap-2"><Plus className="h-4 w-4" /> Create your first overlay</Button>
          </CardContent>
        </Card>
      ) : null}

      {list && list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((l) => (
            <Card key={l.id} className="overflow-hidden">
              <button type="button" className="block w-full p-3 pb-0 text-left" onClick={() => navigate(`/tournament/${tid}/overlay-builder/${l.id}`)} aria-label={`Edit ${l.name}`}>
                <Thumb layout={l} tournamentName={tournament.name} />
              </button>
              <CardContent className="p-3 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{l.name}</p>
                  <p className="text-xs text-muted-foreground">{l.width} × {l.height} · {l.widgets.length} widgets</p>
                </div>
                <Button size="sm" variant="secondary" className="gap-1" onClick={() => navigate(`/tournament/${tid}/overlay-builder/${l.id}`)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => copy(l)} aria-label="Copy OBS link"><Copy className="h-4 w-4" /></Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="ghost" aria-label="More"><MoreHorizontal className="h-4 w-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => window.open(obsUrl(l.publicKey), "_blank")}><ExternalLink className="h-4 w-4 mr-2" /> Open overlay</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => act(() => overlayApi.duplicate(tid, l.id), "Overlay duplicated")}><Files className="h-4 w-4 mr-2" /> Duplicate</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setConfirm({ kind: "rotate", layout: l })}><KeyRound className="h-4 w-4 mr-2" /> New OBS link…</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={() => setConfirm({ kind: "delete", layout: l })}><Trash2 className="h-4 w-4 mr-2" /> Delete…</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Adding an overlay to OBS</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1">
          <p>1. In OBS, add a <b>Browser</b> source and paste the overlay's link.</p>
          <p>2. Set width and height to the overlay's size (1920 × 1080 for most).</p>
          <p>3. Put it above your camera. The page is transparent and updates by itself when you save here or when the auction moves.</p>
        </CardContent>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>New overlay</DialogTitle>
            <DialogDescription>Pick a starting point. You can move, restyle or delete everything afterwards.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[55vh] overflow-y-auto pr-1 space-y-4">
            {TEMPLATE_GROUPS.map((g) => (
              <section key={g.name}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{g.name}</h3>
                <p className="text-xs text-muted-foreground -mt-1 mb-2">{g.blurb}</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {TEMPLATES.filter((t) => (t.group || "Classic") === g.name).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTemplate(t)}
                      className={`text-left rounded-lg border p-2 transition ${template.id === t.id ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-muted-foreground"}`}
                    >
                      <Thumb layout={previews.get(t.id)!} tournamentName={tournament.name} />
                      <p className="font-semibold text-sm mt-2">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.blurb}</p>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Name (default: ${template.name})`} maxLength={80} />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={create} disabled={busy} className="gap-2">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Create and edit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.kind === "delete" ? `Delete “${confirm.layout.name}”?` : "Make a new OBS link?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "delete"
                ? "The overlay and its link are removed for good. Any OBS source using it goes blank."
                : "The current link stops working at once, so update it in OBS. Use this if the link was shared somewhere it shouldn't be."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={confirm?.kind === "delete" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}
              onClick={() => {
                const c = confirm;
                setConfirm(null);
                if (!c) return;
                if (c.kind === "delete") act(() => overlayApi.remove(tid, c.layout.id), "Overlay deleted");
                else act(() => overlayApi.rotateKey(tid, c.layout.id), "New OBS link created");
              }}
            >
              {confirm?.kind === "delete" ? "Delete" : "Make new link"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OverlayBuilderSection;
