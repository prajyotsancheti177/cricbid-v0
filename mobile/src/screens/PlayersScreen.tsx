import { Image } from "expo-image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { playerStatus, PlayerRow } from "../components/PlayerRow";
import { Avatar, Button, Card, Chip, Empty, Loading, s, SearchBox } from "../components/ui";
import { post } from "../lib/api";
import { imageUrl } from "../lib/format";
import { useMasking } from "../lib/privacy";
import { ScreenProps } from "../navigation";
import { colors } from "../theme";
import { Player, Team, Tournament } from "../types";

type Filter = "All" | "Sold" | "Unsold" | "Remaining";

export default function PlayersScreen({ route }: ScreenProps<"Players">) {
  const { tournamentId } = route.params;
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [teamNames, setTeamNames] = useState<Record<string, string>>({});
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Player | null>(null);
  const masked = useMasking(tournamentId);

  const load = useCallback(async () => {
    try {
      setError(null);
      const t = await post<Tournament>("/tournament/detail", { tournamentId }).catch(() => null);
      // Hosts can hide the registered-player list from the public.
      if (t?.features?.showRegisteredPlayers === false) { setHidden(true); setPlayers([]); return; }
      const [list, teams] = await Promise.all([
        post<Player[]>("/player/all", { touranmentId: tournamentId }),
        post<Array<{ teams: Team[] }>>("/team/all", { touranmentId: tournamentId }).catch(() => []),
      ]);
      setPlayers(Array.isArray(list) ? list : []);
      setTeamNames(Object.fromEntries((teams?.[0]?.teams || []).map(tm => [tm._id, tm.name])));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [tournamentId]);

  useEffect(() => { load(); }, [load]);

  const categories = useMemo(
    () => Array.from(new Set((players || []).map(p => p.playerCategory).filter(Boolean))) as string[],
    [players]
  );

  const inCategory = (players || []).filter(p => category === "All" || p.playerCategory === category);
  const counts = {
    All: inCategory.length,
    Sold: inCategory.filter(p => p.sold).length,
    Unsold: inCategory.filter(p => p.auctionStatus && !p.sold).length,
    Remaining: inCategory.filter(p => !p.auctionStatus).length,
  };
  const visible = inCategory
    .filter(p => filter === "All" || (filter === "Sold" ? p.sold : filter === "Unsold" ? p.auctionStatus && !p.sold : !p.auctionStatus))
    .filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || String(p.auctionSerialNumber ?? "") === query.trim());

  if (!players && !error) return <Loading />;
  if (error && !players) return <Empty icon="cloud-offline-outline" title="Couldn't load players" subtitle={error} action={<Button title="Retry" onPress={load} />} />;
  if (hidden) return <Empty icon="eye-off-outline" title="Player list is private" subtitle="The host has chosen not to show registered players." />;

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        data={visible}
        keyExtractor={p => p._id}
        initialNumToRender={15}
        refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]}
          onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            <SearchBox placeholder="Search by name or serial #" value={query} onChangeText={setQuery} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {(["All", "Sold", "Unsold", "Remaining"] as Filter[]).map(f => (
                <Chip key={f} label={`${f} ${counts[f]}`} active={filter === f} onPress={() => setFilter(f)} />
              ))}
            </ScrollView>
            {categories.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {["All", ...categories].map(c => (
                  <Chip key={c} label={c === "All" ? "All categories" : c} active={category === c} onPress={() => setCategory(c)} />
                ))}
              </ScrollView>
            )}
          </View>
        }
        ListEmptyComponent={<Empty icon="person-outline" title="No players match" />}
        renderItem={({ item }) => (
          <PlayerRow player={masked(item) ? { ...item, photo: null } : item} teamName={item.teamId ? teamNames[item.teamId] : undefined} onPress={() => setSelected(item)} />
        )}
      />
      <PlayerSheet player={selected} teamName={selected?.teamId ? teamNames[selected.teamId] : undefined} masked={!!selected && masked(selected)} onClose={() => setSelected(null)} />
    </>
  );
}

function PlayerSheet({ player: p, teamName, masked, onClose }: { player: Player | null; teamName?: string; masked: boolean; onClose: () => void }) {
  if (!p) return null;
  const status = playerStatus(p);
  const photo = imageUrl(p.photo, 900);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)" }} onPress={onClose} />
      <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, gap: 14 }}>
        <View style={{ alignItems: "center", gap: 10 }}>
          {photo && !masked ? (
            <Image source={{ uri: photo }} style={{ width: 160, height: 160, borderRadius: 20 }} contentFit="cover" />
          ) : (
            <Avatar name={p.name} size={120} />
          )}
          <Text style={s.h1}>{p.name}</Text>
          <Text style={{ color: status.color, fontWeight: "700" }}>{status.label}{teamName ? ` · ${teamName}` : ""}</Text>
        </View>
        <Card style={{ backgroundColor: colors.cardAlt, gap: 8 }}>
          <Row k="Serial #" v={p.auctionSerialNumber} />
          <Row k="Skill" v={p.skill} />
          <Row k="Category" v={p.playerCategory} />
          <Row k="Age" v={p.age} />
          <Row k="Base price" v={p.basePrice != null ? `${p.basePrice} pts` : null} />
          {p.sold && <Row k="Sold for" v={`${p.amtSold ?? 0} pts`} />}
        </Card>
        <Button title="Close" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}

const Row = ({ k, v }: { k: string; v: unknown }) =>
  v === null || v === undefined || v === "" ? null : (
    <View style={[s.row, { justifyContent: "space-between" }]}>
      <Text style={s.muted}>{k}</Text>
      <Text style={[s.text, { fontWeight: "600" }]}>{String(v)}</Text>
    </View>
  );
