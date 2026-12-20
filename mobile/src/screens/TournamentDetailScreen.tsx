import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { Button, Card, Empty, Loading, s, Stat } from "../components/ui";
import { post } from "../lib/api";
import { useAuth } from "../lib/auth";
import { formatDate, formatPoints, hostIdOf } from "../lib/format";
import { ScreenProps } from "../navigation";
import { colors } from "../theme";
import { Tournament } from "../types";

export default function TournamentDetailScreen({ route, navigation }: ScreenProps<"TournamentDetail">) {
  const { tournamentId } = route.params;
  const { user, isAdmin } = useAuth();
  const [t, setT] = useState<Tournament | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await post<Tournament>("/tournament/detail", { tournamentId });
      if (!data) throw new Error("Tournament not found");
      setT(data);
      navigation.setOptions({ title: data.name.trim() });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [tournamentId, navigation]);

  useEffect(() => { load(); }, [load]);

  if (!t && !error) return <Loading />;
  if (!t) return <Empty icon="alert-circle-outline" title="Couldn't load tournament" subtitle={error || ""} action={<Button title="Retry" onPress={load} />} />;

  const host = typeof t.tournamentHostId === "object" ? t.tournamentHostId : null;
  const canHost = isAdmin || (!!user && hostIdOf(t.tournamentHostId) === user._id);
  const params = { tournamentId, name: t.name };

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <Card style={{ gap: 12 }}>
        <Text style={s.h1}>{t.name.trim()}</Text>
        <View style={{ gap: 4 }}>
          <Line icon="calendar-outline" text={`Auction: ${formatDate(t.auctionDate)}`} />
          {host?.name ? <Line icon="shield-outline" text={`Hosted by ${host.name}`} /> : null}
        </View>
        <View style={[s.row, { gap: 8 }]}>
          <Stat icon="people" label="Teams" value={String(t.noOfTeams ?? 0)} />
          <Stat icon="person" label="Per team" value={`${t.minPlayersPerTeam ?? 0}-${t.maxPlayersPerTeam ?? 0}`} />
          <Stat icon="wallet" label="Budget" value={formatPoints(t.totalBudget)} />
        </View>
        {!!t.playerCategories?.length && (
          <View style={[s.row, { flexWrap: "wrap", gap: 6 }]}>
            {t.playerCategories.map(c => (
              <View key={c} style={{ backgroundColor: colors.cardAlt, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text style={s.muted}>{c}</Text>
              </View>
            ))}
          </View>
        )}
        {!!t.bidIncrementSlabs?.length && (
          <View style={{ gap: 2 }}>
            <Text style={[s.muted, { fontWeight: "700" }]}>Bid increments</Text>
            {t.bidIncrementSlabs.map((sl, i) => (
              <Text key={i} style={s.muted}>
                {sl.minBid}{sl.maxBid == null ? "+" : `–${sl.maxBid}`} pts: +{sl.increment}
              </Text>
            ))}
          </View>
        )}
      </Card>

      <Pressable onPress={() => navigation.navigate("AuctionRoom", params)}
        style={({ pressed }) => [{ borderRadius: 16, padding: 18, backgroundColor: colors.primary, flexDirection: "row", alignItems: "center", gap: 14 }, pressed && { opacity: 0.85 }]}>
        <Ionicons name="hammer" size={30} color="#fff" />
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }}>{canHost ? "Open auction room" : "Watch live auction"}</Text>
          <Text style={{ color: "rgba(255,255,255,0.8)" }}>{canHost ? "Host or resume this tournament's auction" : "Follow bids as they happen"}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#fff" />
      </Pressable>

      <View style={[s.row, { gap: 12 }]}>
        <Tile icon="person" label="Players" onPress={() => navigation.navigate("Players", params)} />
        <Tile icon="shield" label="Teams" onPress={() => navigation.navigate("Teams", params)} />
      </View>
    </ScrollView>
  );
}

const Line = ({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) => (
  <View style={[s.row, { gap: 6 }]}>
    <Ionicons name={icon} size={15} color={colors.muted} />
    <Text style={s.muted}>{text}</Text>
  </View>
);

const Tile = ({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
  <Card onPress={onPress} style={{ flex: 1, alignItems: "center", paddingVertical: 22, gap: 8 }}>
    <Ionicons name={icon} size={28} color={colors.primary} />
    <Text style={s.h2}>{label}</Text>
  </Card>
);
