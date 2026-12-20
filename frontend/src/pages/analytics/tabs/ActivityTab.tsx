import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    AlertTriangle,
    BadgeCheck,
    Gavel,
    Loader2,
    RefreshCw,
    Trophy,
    UserPlus,
    Users,
    Wallet,
} from "lucide-react";
import { StatCard, EmptyState } from "../components/StatCard";
import { useActivityData, type ActivityItem } from "../useActivityData";

/** Points, in the Indian short form the auction UI and PDF exports already use. */
const pts = (n?: number | null) => {
    const v = Number(n || 0);
    if (Math.abs(v) >= 10000000) return `${(v / 10000000).toFixed(2)}Cr`;
    if (Math.abs(v) >= 100000) return `${(v / 100000).toFixed(2)}L`;
    return new Intl.NumberFormat("en-IN").format(v);
};

const ago = (iso: string) => {
    const secs = Math.max(Math.floor((Date.now() - new Date(iso).getTime()) / 1000), 0);
    if (secs < 60) return "just now";
    if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
    if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
    return `${Math.floor(secs / 86400)}d ago`;
};

const ICONS: Record<string, JSX.Element> = {
    tournament_created: <Trophy className="h-4 w-4 text-amber-500" />,
    tournament_deleted: <AlertTriangle className="h-4 w-4 text-rose-500" />,
    team_created: <Users className="h-4 w-4 text-sky-500" />,
    player_created: <UserPlus className="h-4 w-4 text-emerald-500" />,
    auction_started: <Gavel className="h-4 w-4 text-purple-500" />,
    auction_ended: <Gavel className="h-4 w-4 text-muted-foreground" />,
    auction_player_sold: <Wallet className="h-4 w-4 text-emerald-500" />,
    players_payment_verified: <BadgeCheck className="h-4 w-4 text-teal-500" />,
};

const FeedRow = ({ item }: { item: ActivityItem }) => (
    <li className="flex items-start gap-3 border-b border-border/60 py-3 last:border-0">
        <span className="mt-0.5 shrink-0">{ICONS[item.type] ?? <Users className="h-4 w-4 text-muted-foreground" />}</span>
        <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{item.title}</span>
                {item.amount ? <span className="font-semibold text-emerald-500">{pts(item.amount)} Pts</span> : null}
                {item.severity === "milestone" && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                        milestone
                    </Badge>
                )}
            </div>
            {item.detail && <p className="truncate text-sm text-muted-foreground">{item.detail}</p>}
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">{ago(item.at)}</span>
    </li>
);

const ActivityTab = () => {
    const { items, stats, isLoading, error, live, refresh } = useActivityData();

    if (isLoading && !stats) {
        return (
            <div className="flex h-[400px] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (error && !stats) return <EmptyState message={error} height="h-[400px]" />;

    const anomalies = stats?.purse.anomalies ?? [];

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-emerald-500" : "bg-muted-foreground/40"}`} />
                    {live ? "Live" : "Not live — showing last fetch"}
                    {stats?.scope === "recent" && <span>· no auction running, showing the 3 most recent tournaments</span>}
                </div>
                <Button variant="outline" size="sm" onClick={refresh}>
                    <RefreshCw className="mr-2 h-3.5 w-3.5" />
                    Refresh
                </Button>
            </div>

            {/* The auction enforces neither the bid cap nor the squad limit, so a
                breach only ever shows up in the figures. Put it at the top. */}
            {anomalies.length > 0 && (
                <Card className="border-amber-500/40 bg-amber-500/5">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                            {anomalies.length} limit {anomalies.length === 1 ? "breach" : "breaches"} found
                        </CardTitle>
                        <CardDescription>
                            The auction does not enforce the purse cap or squad size — these went through anyway.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-1.5 text-sm">
                        {anomalies.map((a) => (
                            <div key={`${a.kind}-${a.teamId}`} className="flex items-center gap-2">
                                <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                                    {a.kind === "over_budget" ? "over purse" : "over squad"}
                                </Badge>
                                <span className="font-medium">{a.team || "Unnamed team"}</span>
                                <span className="text-muted-foreground">
                                    {a.kind === "over_budget"
                                        ? `spent ${pts(a.by)} Pts more than its budget`
                                        : `has ${a.by} player${a.by === 1 ? "" : "s"} over the limit of ${a.limit}`}
                                </span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Money spent"
                    value={`${pts(stats?.auction.totalSpend)} Pts`}
                    icon={<Wallet className="h-5 w-5 text-emerald-500" />}
                    accent="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border-emerald-500/20"
                    valueClass="text-emerald-500"
                    hint={`${stats?.auction.soldCount ?? 0} sold · ${stats?.auction.unsoldCount ?? 0} unsold`}
                />
                <StatCard
                    title="Top sale"
                    value={`${pts(stats?.auction.topSale?.price)} Pts`}
                    icon={<Trophy className="h-5 w-5 text-amber-500" />}
                    accent="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20"
                    valueClass="text-amber-500"
                    hint={
                        stats?.auction.topSale
                            ? `${stats.auction.topSale.player} → ${stats.auction.topSale.team}`
                            : "No sales yet"
                    }
                />
                <StatCard
                    title="Average price"
                    value={`${pts(stats?.auction.avgPrice)} Pts`}
                    icon={<Gavel className="h-5 w-5 text-purple-500" />}
                    accent="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20"
                    valueClass="text-purple-500"
                    hint="Per player sold"
                />
                <StatCard
                    title="Registered today"
                    value={stats?.registrations.today ?? 0}
                    icon={<UserPlus className="h-5 w-5 text-sky-500" />}
                    accent="bg-gradient-to-br from-sky-500/10 to-sky-600/5 border-sky-500/20"
                    valueClass="text-sky-500"
                    hint={`${stats?.registrations.publicFormToday ?? 0} via public form · ${stats?.registrations.last7Days ?? 0} in 7 days`}
                />
            </div>

            {stats?.live && stats.live.length > 0 && (
                <Card className="border-purple-500/40 bg-purple-500/5">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">On the block now</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        {stats.live.map((l) => (
                            <div key={l.tournamentId} className="flex flex-wrap items-center gap-x-2">
                                <span className="font-medium">{l.tournamentName || l.tournamentId}</span>
                                {l.currentPlayer ? (
                                    <span className="text-muted-foreground">
                                        · {l.currentPlayer}
                                        {l.currentBid ? ` at ${pts(l.currentBid)} Pts` : ""}
                                        {l.currentBidTeam ? ` (${l.currentBidTeam})` : ""}
                                    </span>
                                ) : (
                                    <span className="text-muted-foreground">· between lots</span>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Activity</CardTitle>
                        <CardDescription>
                            Registrations, teams, tournaments and sales. Individual bids are left out on purpose.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {items.length === 0 ? (
                            <EmptyState message="Nothing yet." height="h-[200px]" />
                        ) : (
                            <ul className="max-h-[520px] overflow-y-auto pr-1">
                                {items.map((item) => (
                                    <FeedRow key={item.id} item={item} />
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Team purses</CardTitle>
                        <CardDescription>
                            Cash left, not the maximum legal bid — that formula reserves a base price per unfilled slot.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!stats?.purse.teams.length ? (
                            <EmptyState message="No teams." height="h-[200px]" />
                        ) : (
                            <div className="max-h-[520px] overflow-y-auto">
                                <table className="w-full text-sm">
                                    <thead className="sticky top-0 bg-background">
                                        <tr className="border-b border-border text-left text-muted-foreground">
                                            <th className="pb-2 font-medium">Team</th>
                                            <th className="pb-2 text-right font-medium">Spent</th>
                                            <th className="pb-2 text-right font-medium">Left</th>
                                            <th className="pb-2 text-right font-medium">Squad</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stats.purse.teams.map((t) => (
                                            <tr key={t.teamId} className="border-b border-border/50 last:border-0">
                                                <td className="py-2 pr-2">{t.team || "Unnamed"}</td>
                                                <td className="py-2 text-right tabular-nums">{pts(t.spent)}</td>
                                                <td
                                                    className={`py-2 text-right tabular-nums ${
                                                        t.remaining < 0 ? "font-semibold text-rose-500" : ""
                                                    }`}
                                                >
                                                    {pts(t.remaining)}
                                                </td>
                                                <td className="py-2 text-right tabular-nums text-muted-foreground">
                                                    {t.bought}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default ActivityTab;
