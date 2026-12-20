import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { PlayerRow } from "../components/PlayerRow";
import { Avatar, Button, Card, Empty, Loading, s, Stat } from "../components/ui";
import { post } from "../lib/api";
import { formatPoints } from "../lib/format";
import { ScreenProps } from "../navigation";
import { colors } from "../theme";
import { Team } from "../types";

export default function TeamDetailScreen({ route }: ScreenProps<"TeamDetail">) {
  const { teamId } = route.params;
  const [team, setTeam] = useState<Team | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await post<Team[]>("/team/detail", { teamId });
      if (!data?.[0]) throw new Error("Team not found");
      setTeam(data[0]);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [teamId]);

  useEffect(() => { load(); }, [load]);

  if (!team && !error) return <Loading />;
  if (!team) return <Empty icon="alert-circle-outline" title="Couldn't load team" subtitle={error || ""} action={<Button title="Retry" onPress={load} />} />;

  const players = team.players || [];
  const budget = team.tournament?.totalBudget ?? 0;
  const usedPct = budget ? Math.min(100, ((team.totalSpent ?? 0) / budget) * 100) : 0;

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 8 }}
      data={players}
      keyExtractor={p => p._id}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      ListHeaderComponent={
        <Card style={{ marginBottom: 8, gap: 14 }}>
          <View style={[s.row, { gap: 14 }]}>
            <Avatar uri={team.logo} name={team.name} size={64} />
            <View style={{ flex: 1 }}>
              <Text style={s.h1} numberOfLines={2}>{team.name}</Text>
              {team.owner?.name ? <Text style={s.muted}>Owner: {team.owner.name}</Text> : null}
              {team.tournament?.name ? <Text style={s.muted} numberOfLines={1}>{team.tournament.name}</Text> : null}
            </View>
          </View>
          <View style={[s.row, { gap: 8 }]}>
            <Stat label="Budget" value={formatPoints(budget)} />
            <Stat label="Spent" value={formatPoints(team.totalSpent)} />
            <Stat label="Remaining" value={formatPoints(team.remainingBudget)} />
          </View>
          <View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.cardAlt, overflow: "hidden" }}>
              <View style={{ width: `${usedPct}%`, height: "100%", backgroundColor: colors.primary }} />
            </View>
            <Text style={[s.muted, { marginTop: 6 }]}>{usedPct.toFixed(0)}% of budget used</Text>
          </View>
          <Text style={s.h2}>Squad ({players.length})</Text>
        </Card>
      }
      ListEmptyComponent={<Empty icon="people-outline" title="No players bought yet" />}
      renderItem={({ item }) => <PlayerRow player={item} />}
    />
  );
}
