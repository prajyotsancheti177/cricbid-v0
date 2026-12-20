import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { FlatList, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card, Empty, Loading, Stat, s } from "../components/ui";
import { useActivity } from "../hooks/useActivity";
import { useAuth } from "../lib/auth";
import { formatPoints } from "../lib/format";
import { notificationStatus, setupNotifications } from "../lib/notifications";
import type { FeedItem } from "../lib/notifications";
import { colors, radius } from "../theme";

const ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
    tournament_created: "trophy",
    tournament_deleted: "trash",
    team_created: "people",
    player_created: "person-add",
    auction_started: "hammer",
    auction_ended: "hammer-outline",
    auction_player_sold: "cash",
    players_payment_verified: "checkmark-circle",
};

const TINT: Record<string, string> = {
    tournament_created: colors.warn,
    tournament_deleted: colors.danger,
    team_created: colors.primary,
    player_created: colors.accent,
    auction_started: colors.primary,
    auction_ended: colors.muted,
    auction_player_sold: colors.accent,
    players_payment_verified: colors.accent,
};

const ago = (iso: string) => {
    const secs = Math.max(Math.floor((Date.now() - new Date(iso).getTime()) / 1000), 0);
    if (secs < 60) return "now";
    if (secs < 3600) return `${Math.floor(secs / 60)}m`;
    if (secs < 86400) return `${Math.floor(secs / 3600)}h`;
    return `${Math.floor(secs / 86400)}d`;
};

const Row = ({ item }: { item: FeedItem }) => (
    <View style={{ flexDirection: "row", gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Ionicons name={ICON[item.type] || "ellipse"} size={18} color={TINT[item.type] || colors.muted} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                <Text style={[s.text, { fontWeight: "700" }]}>{item.title}</Text>
                {item.amount ? (
                    <Text style={{ color: colors.accent, fontWeight: "800", fontSize: 15 }}>{formatPoints(item.amount)} Pts</Text>
                ) : null}
            </View>
            {!!item.detail && (
                <Text style={[s.muted, { marginTop: 2 }]} numberOfLines={2}>
                    {item.detail}
                </Text>
            )}
        </View>
        <Text style={[s.muted, { fontSize: 12 }]}>{ago(item.at)}</Text>
    </View>
);

const ActivityScreen = () => {
    const insets = useSafeAreaInsets();
    const { isAdmin } = useAuth();
    const { data, isLoading, refreshing, error, live, refresh } = useActivity();
    const [notif, setNotif] = useState<{ granted: boolean; backgroundRegistered: boolean } | null>(null);

    useEffect(() => {
        if (!isAdmin) return;
        (async () => {
            await setupNotifications();
            setNotif(await notificationStatus());
        })();
    }, [isAdmin]);

    // The feed spans every tournament, so the server restricts it to
    // boss/super_user. Say so rather than showing an empty screen.
    if (!isAdmin) {
        return (
            <Empty
                icon="lock-closed"
                title="Admins only"
                subtitle="The activity feed covers every tournament on the site, so it needs a boss or super-user account."
            />
        );
    }

    if (isLoading && !data) return <Loading label="Loading activity" />;
    if (error && !data) return <Empty icon="cloud-offline" title="Could not load activity" subtitle={error} />;

    const anomalies = data?.purse.anomalies ?? [];

    const header = (
        <View style={{ gap: 14, paddingBottom: 6 }}>
            <View style={[s.row, { gap: 8 }]}>
                <View
                    style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: live ? colors.accent : colors.muted,
                    }}
                />
                <Text style={s.muted}>
                    {live ? "Live" : "Reconnecting"}
                    {data?.scope === "recent" ? " · no auction running" : ""}
                </Text>
                {notif && !notif.granted && (
                    <Text style={[s.muted, { color: colors.warn, marginLeft: "auto" }]}>Notifications off</Text>
                )}
            </View>

            {anomalies.length > 0 && (
                <Card style={{ borderColor: colors.warn, backgroundColor: "rgba(245,158,11,0.08)" }}>
                    <View style={[s.row, { gap: 8, marginBottom: 8 }]}>
                        <Ionicons name="warning" size={16} color={colors.warn} />
                        <Text style={[s.text, { fontWeight: "700" }]}>
                            {anomalies.length} limit {anomalies.length === 1 ? "breach" : "breaches"}
                        </Text>
                    </View>
                    {anomalies.map((a) => (
                        <Text key={`${a.kind}-${a.teamId}`} style={[s.muted, { marginBottom: 3 }]}>
                            <Text style={{ color: colors.text, fontWeight: "600" }}>{a.team || "Unnamed"}</Text>
                            {a.kind === "over_budget"
                                ? ` is ${formatPoints(a.by)} Pts over its purse`
                                : ` has ${a.by} player${a.by === 1 ? "" : "s"} over the limit of ${a.limit}`}
                        </Text>
                    ))}
                </Card>
            )}

            <View style={[s.row, { gap: 8 }]}>
                <Stat label="Spent" value={`${formatPoints(data?.auction.totalSpend)}`} icon="cash" />
                <Stat label="Top sale" value={`${formatPoints(data?.auction.topSale?.price)}`} icon="trophy" />
                <Stat label="Avg" value={`${formatPoints(data?.auction.avgPrice)}`} icon="stats-chart" />
            </View>

            <View style={[s.row, { gap: 8 }]}>
                <Stat label="Registered today" value={String(data?.registrations.today ?? 0)} icon="person-add" />
                <Stat label="Via form" value={String(data?.registrations.publicFormToday ?? 0)} icon="document-text" />
                <Stat label="Unverified" value={String(data?.registrations.awaitingPaymentVerification ?? 0)} icon="time" />
            </View>

            {!!data?.auction.topSale && (
                <Card>
                    <Text style={s.muted}>Record sale</Text>
                    <Text style={[s.h2, { marginTop: 2 }]}>
                        {data.auction.topSale.player} · {formatPoints(data.auction.topSale.price)} Pts
                    </Text>
                    <Text style={s.muted}>
                        {[data.auction.topSale.team, data.auction.topSale.tournament].filter(Boolean).join(" · ")}
                    </Text>
                </Card>
            )}

            {!!data?.live.length && (
                <Card style={{ borderColor: colors.primary, backgroundColor: colors.primarySoft }}>
                    <Text style={[s.muted, { marginBottom: 6 }]}>On the block now</Text>
                    {data.live.map((l) => (
                        <View key={l.tournamentId} style={{ marginBottom: 4 }}>
                            <Text style={[s.text, { fontWeight: "700" }]}>{l.tournamentName || "Tournament"}</Text>
                            <Text style={s.muted}>
                                {l.currentPlayer
                                    ? `${l.currentPlayer}${l.currentBid ? ` — ${formatPoints(l.currentBid)} Pts` : ""}${
                                          l.currentBidTeam ? ` (${l.currentBidTeam})` : ""
                                      }`
                                    : "Between lots"}
                            </Text>
                        </View>
                    ))}
                </Card>
            )}

            {!!data?.purse.biggestSpender && (
                <Card>
                    <Text style={s.muted}>Biggest spender</Text>
                    <Text style={[s.h2, { marginTop: 2 }]}>{data.purse.biggestSpender.team || "Unnamed"}</Text>
                    <Text style={s.muted}>
                        {formatPoints(data.purse.biggestSpender.spent)} Pts spent ·{" "}
                        {formatPoints(data.purse.biggestSpender.remaining)} left · {data.purse.biggestSpender.bought} players
                    </Text>
                </Card>
            )}

            <Text style={[s.h2, { marginTop: 4 }]}>Activity</Text>
        </View>
    );

    return (
        <FlatList
            data={data?.items ?? []}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => <Row item={item} />}
            ListHeaderComponent={header}
            ListEmptyComponent={<Text style={[s.muted, { paddingVertical: 24, textAlign: "center" }]}>Nothing yet.</Text>}
            contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
            style={{ backgroundColor: colors.bg }}
        />
    );
};

export default ActivityScreen;
