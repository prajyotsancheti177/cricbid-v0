import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { Avatar, Button, Card, Empty, Loading, s, SearchBox } from "../components/ui";
import { post } from "../lib/api";
import { formatPoints } from "../lib/format";
import { ScreenProps } from "../navigation";
import { colors } from "../theme";
import { Team } from "../types";

export default function TeamsScreen({ route, navigation }: ScreenProps<"Teams">) {
  const { tournamentId } = route.params;
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await post<Array<{ teams: Team[] }>>("/team/all", { touranmentId: tournamentId });
      setTeams(data?.[0]?.teams || []);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [tournamentId]);

  useEffect(() => { load(); }, [load]);

  if (!teams && !error) return <Loading />;
  if (error && !teams) return <Empty icon="cloud-offline-outline" title="Couldn't load teams" subtitle={error} action={<Button title="Retry" onPress={load} />} />;

  const visible = (teams || []).filter(t => t.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      data={visible}
      keyExtractor={t => t._id}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      ListHeaderComponent={<SearchBox placeholder={`Search ${teams?.length ?? 0} teams`} value={query} onChangeText={setQuery} />}
      ListEmptyComponent={<Empty icon="shield-outline" title="No teams yet" />}
      renderItem={({ item: t }) => {
        const slotsLeft = (t.maxPlayersPerTeam ?? 0) - (t.playersCount ?? 0);
        return (
          <Card onPress={() => navigation.navigate("TeamDetail", { teamId: t._id, name: t.name })}>
            <View style={[s.row, { gap: 12 }]}>
              <Avatar uri={t.logo} name={t.name} size={50} />
              <View style={{ flex: 1 }}>
                <Text style={s.h2} numberOfLines={1}>{t.name}</Text>
                {t.owner?.name ? <Text style={s.muted} numberOfLines={1}>Owner: {t.owner.name}</Text> : null}
              </View>
            </View>
            <View style={[s.row, { gap: 8, marginTop: 12 }]}>
              <Pill label="Spent" value={formatPoints(t.totalSpent)} />
              <Pill label="Left" value={formatPoints(t.remainingBudget)} color={colors.accent} />
              <Pill label="Squad" value={`${t.playersCount ?? 0}/${t.maxPlayersPerTeam ?? 0}`} color={slotsLeft <= 0 ? colors.warn : undefined} />
            </View>
          </Card>
        );
      }}
    />
  );
}

const Pill = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <View style={{ flex: 1, backgroundColor: colors.cardAlt, borderRadius: 10, paddingVertical: 8, alignItems: "center" }}>
    <Text style={{ color: color || colors.text, fontWeight: "800", fontSize: 15 }}>{value}</Text>
    <Text style={s.muted}>{label}</Text>
  </View>
);
