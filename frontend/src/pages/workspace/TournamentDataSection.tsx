import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileDown, Upload, Loader2, LockKeyhole, Trophy, IdCard, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { exportTeamsPdf } from "@/lib/exportTeamsPdf";
import { exportAuctionReport } from "@/lib/exportAuctionReport";
import {
  exportPlayerCardsPdf,
  renderPlayerSheetPreview,
  getTemplateMeta,
  type CardsGrouping,
  type PlayerSheetTemplate,
  suggestIncludeUnsold,
} from "@/lib/exportPlayerCardsPdf";
import { COMPACT_DENSITY, type CompactDensity } from "@/lib/playerSheetCompact";
import PlayerSheetTemplatePicker from "@/components/export/PlayerSheetTemplatePicker";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/form/select";
import { useWorkspace, isFeatureOn } from "./TournamentWorkspace";
import apiConfig from "@/config/apiConfig";
import { jsonAuthHeaders } from "@/lib/auth";

const getUser = () => {
  try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
};

const downloadCSV = (content: string, filename: string) => {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const FeatureDisabled = ({ label, navigate }: { label: string; navigate: ReturnType<typeof useNavigate> }) => (
  <div className="flex items-center gap-2 text-sm text-muted-foreground">
    <LockKeyhole className="h-4 w-4 shrink-0" />
    <span>{label} is disabled for this tournament.</span>
    <Button variant="link" size="sm" className="h-auto p-0 text-sm" onClick={() => navigate("../settings")}>Enable in Settings</Button>
  </div>
);

const TournamentDataSection = () => {
  const { tournament } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();
  const user = getUser();

  const [csvBusy, setCsvBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [cardsBusy, setCardsBusy] = useState(false);
  // Player-cards layout options. Per-page matters for team sections (a squad
  // split across two pages is the thing to avoid); top-N for the ranked ones.
  const [cardsGrouping, setCardsGrouping] = useState<CardsGrouping>("team");
  // Which layout is printed. "showcase" is the original design; "compact" is
  // the print-first sheet that fits ~4x the players on a page.
  const [cardsTemplate, setCardsTemplate] = useState<PlayerSheetTemplate>("showcase");
  // Compact-template only: how tightly the rows pack.
  const [cardsDensity, setCardsDensity] = useState<CompactDensity>("dense");
  const [cardsPerPage, setCardsPerPage] = useState("12");
  const [sheetPreview, setSheetPreview] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [cardsTopN, setCardsTopN] = useState("5");
  // Ticked while the squads are still short of players — then the leftovers are
  // who is left to buy. Once every team is full it starts unticked. The host can
  // always override it.
  const [includeUnsold, setIncludeUnsold] = useState(true);
  const [unsoldDefaultKnown, setUnsoldDefaultKnown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!tournament?._id) return;
    suggestIncludeUnsold(tournament._id)
      .then((suggested) => {
        if (cancelled) return;
        setIncludeUnsold(suggested);
        setUnsoldDefaultKnown(true);
      })
      .catch(() => { if (!cancelled) setUnsoldDefaultKnown(true); });
    return () => { cancelled = true; };
  }, [tournament?._id]);
  const [reportBusy, setReportBusy] = useState(false);
  const [syncingToSheet, setSyncingToSheet] = useState(false);

  const handleDownloadCSV = async () => {
    setCsvBusy(true);
    try {
      const res = await fetch(`${apiConfig.baseUrl}/api/tournament/export`, {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({ tournamentId: tournament._id, userId: user._id }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Failed to export data");

      const data = result.data;
      const safe = (tournament.name || "tournament").replace(/[^a-zA-Z0-9]/g, "_");

      const teamsCSV = [
        "Team Name,Team Logo URL,Owner Name,Owner Contact Number",
        ...(data.teams || []).map((t: { name: string; logo: string; ownerName: string; ownerMobile: string }) =>
          `"${t.name || ''}","${t.logo || ''}","${t.ownerName || ''}","${t.ownerMobile || ''}"`
        ),
      ].join("\n");

      const playersCSV = [
        "Serial Number,Player Name,Age,Photo URL,Category,Skill,Phone Number,Team (Sold To),Sold,Amount Sold",
        ...(data.players || []).map((p: { auctionSerialNumber: number | string; name: string; age: string; photo: string; playerCategory: string; skill: string; mobile: string; teamName: string; sold: string; amtSold: number }) =>
          `"${p.auctionSerialNumber ?? ''}","${p.name || ''}","${p.age || ''}","${p.photo || ''}","${p.playerCategory || ''}","${p.skill || ''}","${p.mobile || ''}","${p.teamName || ''}","${p.sold || ''}","${p.amtSold || 0}"`
        ),
      ].join("\n");

      downloadCSV(teamsCSV, `${safe}_teams.csv`);
      setTimeout(() => {
        downloadCSV(playersCSV, `${safe}_players.csv`);
        toast({ title: "Downloaded", description: `${data.teams?.length || 0} teams and ${data.players?.length || 0} players exported` });
      }, 300);
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Export failed", variant: "destructive" });
    } finally {
      setCsvBusy(false);
    }
  };

  const handleExportPdf = async () => {
    setPdfBusy(true);
    try {
      await exportTeamsPdf(tournament.name || "Tournament", tournament._id);
      toast({ title: "Downloaded", description: "PDF exported successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to export PDF", variant: "destructive" });
    } finally {
      setPdfBusy(false);
    }
  };

  /**
   * Switching template resets players-per-page to that layout's default.
   *
   * The two numbers are not comparable — 12 fills an A4 page of showcase cards
   * and 48 fills one of compact rows — so carrying the old value across would
   * silently produce a quarter-full page.
   */
  const handleTemplateChange = (next: PlayerSheetTemplate) => {
    setCardsTemplate(next);
    setCardsPerPage(String(
      next === "compact" ? COMPACT_DENSITY[cardsDensity].perPage : getTemplateMeta(next).defaultPerPage
    ));
  };

  const handleDensityChange = (next: CompactDensity) => {
    setCardsDensity(next);
    setCardsPerPage(String(COMPACT_DENSITY[next].perPage));
  };

  /** Options shared by the export and the preview, so the two cannot diverge. */
  const cardsOptions = () => {
    const meta = getTemplateMeta(cardsTemplate);
    const fallbackPerPage = cardsTemplate === "compact"
      ? COMPACT_DENSITY[cardsDensity].perPage
      : meta.defaultPerPage;
    const perPage = Math.min(
      Math.max(parseInt(cardsPerPage, 10) || fallbackPerPage, 1),
      meta.maxPerPage
    );
    const topN = Math.min(Math.max(parseInt(cardsTopN, 10) || 5, 1), 500);
    // In the ranked groupings the section length is topN, not the per-page box,
    // so the page cap is the template's own ceiling for those modes. 15 for the
    // showcase cards is the long-standing value and is deliberately unchanged.
    const topModeCap = cardsTemplate === "compact" ? perPage : 15;
    return {
      template: cardsTemplate,
      density: cardsDensity,
      // The tournament's own logo for the compact template's header. Stored in
      // features.brandLogo (set on the countdown-overlay card), not a column.
      brandLogo: (tournament?.features as { brandLogo?: string } | undefined)?.brandLogo || null,
      grouping: cardsGrouping,
      cardsPerPage: cardsGrouping === "team" ? perPage : Math.min(topN, topModeCap),
      topN,
      includeUnsold,
    };
  };

  const handlePreviewPlayerCards = async () => {
    setPreviewBusy(true);
    try {
      const url = await renderPlayerSheetPreview(
        tournament.name || "Tournament",
        tournament._id,
        cardsOptions()
      );
      setSheetPreview(url);
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Could not build the preview", variant: "destructive" });
    } finally {
      setPreviewBusy(false);
    }
  };

  const handleExportPlayerCards = async () => {
    setCardsBusy(true);
    try {
      await exportPlayerCardsPdf(tournament.name || "Tournament", tournament._id, cardsOptions());
      toast({ title: "Downloaded", description: "Player sheet PDF exported successfully" });
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Failed to export player cards", variant: "destructive" });
    } finally {
      setCardsBusy(false);
    }
  };

  const handleExportAuctionReport = async () => {
    setReportBusy(true);
    try {
      await exportAuctionReport(tournament.name || "Tournament", tournament._id);
      toast({ title: "Downloaded", description: "Auction report PDF exported successfully" });
    } catch {
      toast({ title: "Error", description: "Failed to export auction report", variant: "destructive" });
    } finally {
      setReportBusy(false);
    }
  };

  const handleSyncToSheet = async () => {
    setSyncingToSheet(true);
    try {
      const res = await fetch(`${apiConfig.baseUrl}/api/player/sync-to-sheet`, {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({ touranmentId: tournament._id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Sync failed");
      toast({ title: "Sync complete", description: "Database exported to Google Sheet" });
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Sync failed", variant: "destructive" });
    } finally {
      setSyncingToSheet(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Data &amp; Export</h1>
        <p className="text-muted-foreground text-sm mt-1">Download data and sync with Google Sheets</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">CSV export</CardTitle>
          <CardDescription>Download teams and players as CSV files. Columns match the bulk-upload import format.</CardDescription>
        </CardHeader>
        <CardContent>
          {isFeatureOn(tournament, "dataExport") ? (
            <Button onClick={handleDownloadCSV} disabled={csvBusy} className="gap-2">
              {csvBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Download CSV
            </Button>
          ) : <FeatureDisabled label="Data export" navigate={navigate} />}
        </CardContent>
      </Card>

      {/* Teams-roster PDF export — hidden on request (2026-09-07): nobody was
          using it, and the player-cards export below covers the same ground.
          Left in place rather than deleted so it can be switched back on by
          removing this comment wrapper; handleExportPdf, the pdfBusy state and
          the exportTeamsPdf import are all still wired up.
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">PDF export</CardTitle>
          <CardDescription>Export all teams with their player rosters as a printable PDF.</CardDescription>
        </CardHeader>
        <CardContent>
          {isFeatureOn(tournament, "dataExport") ? (
            <Button onClick={handleExportPdf} disabled={pdfBusy} variant="outline" className="gap-2">
              {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
              Export teams PDF
            </Button>
          ) : <FeatureDisabled label="Data export" navigate={navigate} />}
        </CardContent>
      </Card>
      */}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Player sheet PDF</CardTitle>
          <CardDescription>Export players as a printable sheet — by team, or as the top N in each category or across the tournament. Unsold players appear under "Available Players", so it works before the auction too.</CardDescription>
        </CardHeader>
        <CardContent>
          {isFeatureOn(tournament, "dataExport") ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Template</Label>
                <PlayerSheetTemplatePicker
                  value={cardsTemplate}
                  onChange={handleTemplateChange}
                  disabled={cardsBusy || previewBusy}
                />
              </div>

              {cardsTemplate === "compact" && (
                <div className="space-y-2 sm:max-w-xl">
                  <Label>Rows per line</Label>
                  <Select value={cardsDensity} onValueChange={(v) => handleDensityChange(v as CompactDensity)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(COMPACT_DENSITY) as CompactDensity[]).map((k) => (
                        <SelectItem key={k} value={k}>{COMPACT_DENSITY[k].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Dense fits a 76-player list on one sheet; comfortable gives each row more
                    room. Both carry the same five fields.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:max-w-xl">
                <div className="space-y-2">
                  <Label>Group players by</Label>
                  <Select value={cardsGrouping} onValueChange={(v) => setCardsGrouping(v as CardsGrouping)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="team">Team-wise — one section per team</SelectItem>
                      <SelectItem value="category">Category-wise — top players in each category</SelectItem>
                      <SelectItem value="overall">Overall — top players in the tournament</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {cardsGrouping === "team" ? (
                  <div className="space-y-2">
                    <Label htmlFor="cardsPerPage">Players per page</Label>
                    <Input
                      id="cardsPerPage"
                      type="number"
                      min={1}
                      max={getTemplateMeta(cardsTemplate).maxPerPage}
                      value={cardsPerPage}
                      onChange={(e) => setCardsPerPage(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      {cardsTemplate === "compact"
                        ? `Set this to your largest squad size so no team is split across two pages — ${COMPACT_DENSITY[cardsDensity].perPage} fills an A4 page exactly, higher makes it taller.`
                        : "Cards sit 3 to a row. Set this to your largest squad size so no team is split across two pages — 12 fills an A4 page exactly, higher makes it taller."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="cardsTopN">
                      {cardsGrouping === "category" ? "Top players per category" : "Top players overall"}
                    </Label>
                    <Input
                      id="cardsTopN"
                      type="number"
                      min={1}
                      max={500}
                      value={cardsTopN}
                      onChange={(e) => setCardsTopN(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Ranked by sold amount, then base price, then serial number — so before the
                      auction this is simply the first N in serial order. Set it above the size of
                      your biggest category to include everyone; a few hundred photo cards make a
                      large PDF that takes a while to build.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border p-3 sm:max-w-xl">
                <Checkbox
                  id="includeUnsold"
                  checked={includeUnsold}
                  onCheckedChange={(v) => setIncludeUnsold(v === true)}
                  className="mt-0.5"
                />
                <div className="space-y-1">
                  <Label htmlFor="includeUnsold" className="cursor-pointer">Include unsold players</Label>
                  <p className="text-xs text-muted-foreground">
                    {unsoldDefaultKnown
                      ? includeUnsold
                        ? "Some teams still have fewer than 6 players, so the unsold players are included under \"Available Players\"."
                        : "Every team already has 6 or more players, so only sold players are included."
                      : "Checking how full the squads are…"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={handleExportPlayerCards} disabled={cardsBusy || previewBusy} className="gap-2">
                  {cardsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <IdCard className="h-4 w-4" />}
                  Export player sheet
                </Button>
                <Button onClick={handlePreviewPlayerCards} disabled={cardsBusy || previewBusy} variant="outline" className="gap-2">
                  {previewBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                  Preview first page
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                The preview is page 1 of the real file, built by the same code — so what you see is
                what prints.
              </p>
            </div>
          ) : <FeatureDisabled label="Data export" navigate={navigate} />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Auction report PDF</CardTitle>
          <CardDescription>
            Generate a full auction results report — cover page with summary stats, per-team player lists with amounts paid, and an unsold players page. Ready to share with team owners.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isFeatureOn(tournament, "dataExport") ? (
            <Button onClick={handleExportAuctionReport} disabled={reportBusy} className="gap-2">
              {reportBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
              Export auction report
            </Button>
          ) : <FeatureDisabled label="Data export" navigate={navigate} />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Google Sheets sync</CardTitle>
          <CardDescription>Push the database out to your Google Sheet. Editing players happens in the player sheet, not in Google Sheets.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {isFeatureOn(tournament, "googleSheetsSync") ? (
            <>
              <Button onClick={handleSyncToSheet} disabled={syncingToSheet} variant="outline" className="gap-2">
                {syncingToSheet ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Sync database → sheet
              </Button>
            </>
          ) : <FeatureDisabled label="Google Sheets sync" navigate={navigate} />}
        </CardContent>
      </Card>

      {/* First page of the real export, rendered by the export's own code. */}
      <Dialog open={!!sheetPreview} onOpenChange={(open) => { if (!open) setSheetPreview(null); }}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden">
          <DialogTitle className="sr-only">
            {getTemplateMeta(cardsTemplate).name} — first page preview
          </DialogTitle>
          {sheetPreview && (
            <img
              src={sheetPreview}
              alt={`First page of the ${getTemplateMeta(cardsTemplate).name} export`}
              className="max-h-[80vh] w-full object-contain bg-muted"
            />
          )}
          <div className="flex items-center justify-between gap-3 border-t border-border p-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{getTemplateMeta(cardsTemplate).name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Page 1 of the file. Export to get every page.
              </p>
            </div>
            <Button
              size="sm"
              className="gap-2 shrink-0"
              disabled={cardsBusy}
              onClick={() => { setSheetPreview(null); handleExportPlayerCards(); }}
            >
              {cardsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <IdCard className="h-4 w-4" />}
              Export this
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TournamentDataSection;
