import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { Button, Card, Chip, Empty, Loading, s, SearchBox } from "../components/ui";
import { post } from "../lib/api";
import { useAuth } from "../lib/auth";
import { formatDate, formatPoints, hostIdOf } from "../lib/format";
import { RootStackParamList } from "../navigation";
import { colors } from "../theme";
import { Tournament } from "../types";

export default function TournamentsScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<Tournament[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [mineOnly, setMineOnly] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      setItems((await post<Tournament[]>("/tournament/all")) || []);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => (items || []).filter(t =>
    t.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!mineOnly || isAdmin || hostIdOf(t.tournamentHostId) === user?._id)
  ), [items, query, mineOnly, isAdmin, user]);

  if (!items && !error) return <Loading label="Loading tournaments" />;
  if (error && !items) return <Empty icon="cloud-offline-outline" title="Couldn't load tournaments" subtitle={error} action={<Button title="Retry" onPress={load} />} />;

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      data={visible}
      keyExtractor={t => t._id}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} colors={[colors.primary]}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <SearchBox placeholder="Search tournaments" value={query} onChangeText={setQuery} />
          {user && !isAdmin && (
            <View style={[s.row, { gap: 8 }]}>
              <Chip label="All" active={!mineOnly} onPress={() => setMineOnly(false)} />
              <Chip label="Hosted by me" active={mineOnly} onPress={() => setMineOnly(true)} />
            </View>
          )}
        </View>
      }
      ListEmptyComponent={<Empty icon="trophy-outline" title="No tournaments found" />}
      renderItem={({ item: t }) => (
        <Card onPress={() => nav.navigate("TournamentDetail", { tournamentId: t._id, name: t.name })}>
          <View style={[s.row, { gap: 12 }]}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="trophy" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.h2} numberOfLines={1}>{t.name.trim()}</Text>
              <Text style={s.muted}>Auction: {formatDate(t.auctionDate)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </View>
          <View style={[s.row, { gap: 16, marginTop: 12 }]}>
            <Meta icon="people" text={`${t.noOfTeams ?? 0} teams`} />
            <Meta icon="person" text={`${t.minPlayersPerTeam ?? 0}-${t.maxPlayersPerTeam ?? 0}/team`} />
            <Meta icon="wallet" text={`${formatPoints(t.totalBudget)} pts`} />
          </View>
        </Card>
      )}
    />
  );
}

const Meta = ({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) => (
  <View style={[s.row, { gap: 5 }]}>
    <Ionicons name={icon} size={14} color={colors.muted} />
    <Text style={s.muted}>{text}</Text>
  </View>
);
