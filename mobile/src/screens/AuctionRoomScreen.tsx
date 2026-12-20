import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useKeepAwake } from "expo-keep-awake";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated, FlatList, Modal, Pressable, ScrollView, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar, Button, Card, Empty, Loading, s, SearchBox } from "../components/ui";
import { AuctionResult, useAuctionSocket } from "../hooks/useAuctionSocket";
import { post } from "../lib/api";
import { useAuth } from "../lib/auth";
import { imageUrl } from "../lib/format";
import { useMasking } from "../lib/privacy";
import { ScreenProps } from "../navigation";
import { colors, radius } from "../theme";
import { BidSlab, Player, Team, Tournament } from "../types";

const DEFAULT_SLABS: BidSlab[] = [
  { minBid: 0, maxBid: 499, increment: 50 },
  { minBid: 500, maxBid: null, increment: 100 },
];

export default function AuctionRoomScreen({ route, navigation }: ScreenProps<"AuctionRoom">) {
  useKeepAwake();
  const { tournamentId } = route.params;
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const room = useAuctionSocket(tournamentId, user?._id);
  const { state, isAuctioneer, actions } = room;
  const masked = useMasking(tournamentId);

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryPicker, setCategoryPicker] = useState<"random" | "serial" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [slabsOpen, setSlabsOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    post<Tournament>("/tournament/detail", { tournamentId }).then(setTournament).catch(() => {});
  }, [tournamentId]);

  useEffect(() => {
    if (!isAuctioneer) return;
    post<string[]>("/auction/player-categories", { touranmentId: tournamentId })
      .then(c => setCategories(Array.isArray(c) ? c : []))
      .catch(() => setCategories(tournament?.playerCategories || []));
  }, [isAuctioneer, tournamentId, tournament]);

  const currentPlayer = state?.currentPlayer || null;
  const teams = state?.teams || [];
  const leadingTeam = teams.find(t => t._id === state?.leadingTeam);

  // Countdown resets whenever a new player comes up.
  const countdown = tournament?.features?.countdownEnabled ? tournament.features.countdownSeconds : undefined;
  useEffect(() => { setSecondsLeft(countdown && currentPlayer ? countdown : null); }, [currentPlayer?._id, countdown]);
  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft(v => (v !== null && v > 0 ? v - 1 : v)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  useEffect(() => {
    if (room.error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const t = setTimeout(room.clearError, 4000);
      return () => clearTimeout(t);
    }
  }, [room.error]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={[s.row, { gap: 12 }]}>
          <View style={[s.row, { gap: 4 }]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: room.isConnected ? colors.accent : colors.danger }} />
            <Ionicons name="eye" size={15} color={colors.muted} />
            <Text style={s.muted}>{state?.viewerCount ?? 0}</Text>
          </View>
          {isAuctioneer && (
            <Pressable hitSlop={10} onPress={() => setSlabsOpen(true)}>
              <Ionicons name="settings-outline" size={22} color={colors.text} />
            </Pressable>
          )}
        </View>
      ),
    });
  }, [navigation, room.isConnected, state?.viewerCount, isAuctioneer]);

  const next = () => {
    if (state?.selectedCategory) {
      actions.selectPlayer(undefined, state.selectedCategory, state.auctionMode === "serial" ? "serial" : "random");
    } else {
      setCategoryPicker("random");
    }
  };

  if (room.ended) {
    return <Empty icon="flag-outline" title="Auction room closed" subtitle={room.ended} action={<Button title="Back" onPress={() => navigation.goBack()} />} />;
  }
  if (!state) return <Loading label={room.isConnected ? "Joining room…" : "Connecting to live auction…"} />;

  const waiting = (!state.isActive || !state.auctionMode) && !currentPlayer;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {room.error && (
        <Pressable onPress={room.clearError} style={{ backgroundColor: colors.danger, padding: 10, flexDirection: "row", gap: 8, alignItems: "center" }}>
          <Ionicons name="alert-circle" size={18} color="#fff" />
          <Text style={{ color: "#fff", flex: 1, fontWeight: "600" }}>{room.error}</Text>
        </Pressable>
      )}
      {!room.isConnected && (
        <View style={{ backgroundColor: colors.warn, padding: 6 }}>
          <Text style={{ color: "#000", textAlign: "center", fontWeight: "600" }}>Reconnecting…</Text>
        </View>
      )}

      {waiting ? (
        <ScrollView contentContainerStyle={{ padding: 20, flexGrow: 1, justifyContent: "center" }}>
          <Card style={{ alignItems: "center", gap: 12, paddingVertical: 28 }}>
            <Ionicons name="hammer" size={56} color={colors.primary} />
            <Text style={s.h1}>Live auction</Text>
            <Text style={[s.muted, { textAlign: "center" }]}>
              {isAuctioneer ? "You're the auctioneer. Pick how players come up." : state.hasAuctioneer ? "The host is choosing the next player…" : "Waiting for the auctioneer to start."}
            </Text>
            {room.info && <Text style={{ color: colors.warn, textAlign: "center", fontWeight: "600" }}>{room.info}</Text>}
            {isAuctioneer ? (
              <View style={{ alignSelf: "stretch", gap: 10, marginTop: 8 }}>
                <Button title="Next player · random order" icon="shuffle" onPress={() => setCategoryPicker("random")} />
                <Button title="Next player · serial order" icon="list" variant="secondary" onPress={() => setCategoryPicker("serial")} />
                <Button title="Pick a player manually" icon="search" variant="outline" onPress={() => setSearchOpen(true)} />
              </View>
            ) : user ? (
              <Button title="Start auction as host" icon="play" style={{ alignSelf: "stretch", marginTop: 8 }} onPress={actions.start} />
            ) : (
              <Text style={[s.muted, { color: colors.warn }]}>You're watching. Sign in to host.</Text>
            )}
          </Card>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: isAuctioneer ? 12 : insets.bottom + 12 }}>
          <View style={[s.row, { gap: 6, flexWrap: "wrap" }]}>
            {!isAuctioneer && user && (
              <Button compact variant="outline" title="Resume hosting" onPress={actions.start} />
            )}
            <Tag text={`Player #${currentPlayer?.auctionSerialNumber ?? state.playerNumber}`} />
            {state.selectedCategory && state.selectedCategory !== "All" && <Tag text={state.selectedCategory} />}
            {state.auctionMode === "serial" && <Tag text="Serial order" />}
            {!isAuctioneer && <Tag text="Watching" muted />}
          </View>

          {secondsLeft !== null && (
            <View style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 34, fontWeight: "900", color: secondsLeft <= 10 ? colors.danger : colors.text, fontVariant: ["tabular-nums"] }}>
                {secondsLeft <= 0 ? "TIME'S UP" : secondsLeft >= 60 ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}` : String(secondsLeft).padStart(2, "0")}
              </Text>
            </View>
          )}

          {room.info && !currentPlayer ? (
            <Card style={{ alignItems: "center", gap: 8, paddingVertical: 32, borderColor: colors.warn }}>
              <Ionicons name="information-circle" size={40} color={colors.warn} />
              <Text style={[s.h2, { textAlign: "center" }]}>{room.info}</Text>
              <Text style={s.muted}>Pick another category or search for a player.</Text>
            </Card>
          ) : (
            <PlayerStage player={currentPlayer} hidePhoto={masked(currentPlayer)} bid={state.currentBid} increment={state.bidPrice} leading={leadingTeam} />
          )}

          {isAuctioneer ? (
            <TeamBidGrid teams={teams} currentBid={state.currentBid} bidPrice={state.bidPrice} leadingTeam={state.leadingTeam} teamBids={state.teamBids} onBid={id => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); actions.bid(id); }} />
          ) : (
            <TeamBudgets teams={teams} leadingTeam={state.leadingTeam} />
          )}
        </ScrollView>
      )}

      {isAuctioneer && !waiting && (
        <View style={{ padding: 10, paddingBottom: insets.bottom + 10, gap: 8, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border }}>
          <View style={[s.row, { gap: 8 }]}>
            <Button compact style={{ flex: 1 }} variant="outline" title="Mode" icon="arrow-back" onPress={actions.resetMode} />
            <Button compact style={{ flex: 1 }} variant="secondary" title="Search" icon="search" onPress={() => setSearchOpen(true)} />
            <Button compact style={{ flex: 1 }} variant="secondary" title="Undo" icon="arrow-undo" disabled={!currentPlayer || state.currentBid === 0} onPress={actions.undoBid} />
            <Button compact style={{ flex: 1 }} title="Next" icon="play-forward" onPress={next} />
          </View>
          <View style={[s.row, { gap: 8 }]}>
            <Button style={{ flex: 1 }} variant="danger" title="Unsold" disabled={!currentPlayer} onPress={actions.unsold} />
            <Button style={{ flex: 2 }} variant="success" title={leadingTeam ? `SOLD to ${leadingTeam.name}` : "Sold"} disabled={!currentPlayer || !state.leadingTeam} onPress={actions.sold} />
          </View>
        </View>
      )}

      <CategoryPicker
        mode={categoryPicker}
        categories={categories}
        onClose={() => setCategoryPicker(null)}
        onPick={c => { const m = categoryPicker!; setCategoryPicker(null); room.clearInfo(); actions.selectPlayer(undefined, c, m); }}
      />
      {searchOpen && (
        <PlayerSearch tournamentId={tournamentId} categories={categories} masked={masked}
          onClose={() => setSearchOpen(false)}
          onPick={p => { setSearchOpen(false); room.clearInfo(); actions.selectPlayer(p._id); }} />
      )}
      {slabsOpen && (
        <SlabEditor initial={tournament?.bidIncrementSlabs?.length ? tournament.bidIncrementSlabs : DEFAULT_SLABS}
          onClose={() => setSlabsOpen(false)}
          onSave={slabs => { actions.updateSlabs(slabs); setTournament(t => (t ? { ...t, bidIncrementSlabs: slabs } : t)); setSlabsOpen(false); }} />
      )}
      <ResultOverlay result={room.result} onDone={room.clearResult} />
    </View>
  );
}

const Tag = ({ text, muted }: { text: string; muted?: boolean }) => (
  <View style={{ backgroundColor: muted ? colors.cardAlt : colors.primarySoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
    <Text style={{ color: muted ? colors.muted : colors.primary, fontWeight: "700", fontSize: 12 }}>{text}</Text>
  </View>
);

function PlayerStage({ player, hidePhoto, bid, increment, leading }: { player: Player | null; hidePhoto: boolean; bid: number; increment: number; leading?: Team }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!bid) return;
    pulse.setValue(1.15);
    Animated.spring(pulse, { toValue: 1, useNativeDriver: true, friction: 4 }).start();
  }, [bid, leading?._id, pulse]);

  if (!player) {
    return (
      <Card style={{ alignItems: "center", paddingVertical: 40, gap: 8 }}>
        <Ionicons name="hourglass-outline" size={40} color={colors.muted} />
        <Text style={s.h2}>Next player coming up…</Text>
      </Card>
    );
  }
  const photo = hidePhoto ? undefined : imageUrl(player.photo, 900);
  return (
    <View style={{ borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
      <View style={{ height: 300, backgroundColor: colors.cardAlt, alignItems: "center", justifyContent: "center" }}>
        {photo ? (
          <Image source={{ uri: photo }} style={{ position: "absolute", width: "100%", height: "100%" }} contentFit="cover" contentPosition="top" transition={200} />
        ) : (
          <Avatar name={player.name} size={130} />
        )}
        <LinearGradient colors={["transparent", "rgba(11,16,32,0.95)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150 }} />
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 12 }}>
          <Text style={{ color: "#fff", fontSize: 28, fontWeight: "900" }} numberOfLines={2}>{player.name}</Text>
          <Text style={{ color: "rgba(255,255,255,0.8)" }}>
            {[player.skill, player.playerCategory, player.age ? `${player.age} yrs` : null].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </View>
      <View style={[s.row, { padding: 14, gap: 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.muted}>{bid ? "Current bid" : "Base price"}</Text>
          <Animated.Text style={{ color: colors.accent, fontSize: 36, fontWeight: "900", transform: [{ scale: pulse }] }}>
            {bid || player.basePrice || 0}<Text style={{ fontSize: 16, color: colors.muted }}> pts</Text>
          </Animated.Text>
          <Text style={s.muted}>Next increment +{increment}</Text>
        </View>
        {leading ? (
          <View style={{ alignItems: "center", maxWidth: 130, gap: 4 }}>
            <Avatar uri={leading.logo} name={leading.name} size={52} />
            <Text style={[s.text, { fontWeight: "700", textAlign: "center" }]} numberOfLines={2}>{leading.name}</Text>
          </View>
        ) : (
          <Text style={s.muted}>No bids yet</Text>
        )}
      </View>
    </View>
  );
}

const TeamBidGrid = memo(({ teams, currentBid, bidPrice, leadingTeam, teamBids, onBid }: {
  teams: Team[]; currentBid: number; bidPrice: number; leadingTeam: string | null; teamBids: Record<string, number>; onBid: (id: string) => void;
}) => (
  <View>
    <Text style={[s.h2, { marginBottom: 8 }]}>Tap a team to bid</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {teams.map(team => {
        const nextBid = leadingTeam === null ? currentBid : currentBid + bidPrice;
        const slots = (team.maxPlayersPerTeam ?? 0) - (team.playersCount ?? 0);
        const warn = slots <= 0 || (team.remainingBudget ?? 0) < nextBid || (team.maxBiddableAmount ?? 0) < nextBid;
        const lead = leadingTeam === team._id;
        return (
          <Pressable key={team._id} onPress={() => onBid(team._id)}
            style={({ pressed }) => [{
              width: "48.8%", padding: 10, borderRadius: radius.md, borderWidth: 2, gap: 4, alignItems: "center",
              borderColor: warn ? colors.danger : lead ? colors.primary : colors.border,
              backgroundColor: warn ? colors.dangerSoft : lead ? colors.primarySoft : colors.card,
            }, pressed && { transform: [{ scale: 0.95 }] }]}>
            <Avatar uri={team.logo} name={team.name} size={40} />
            <Text style={[s.text, { fontWeight: "700", fontSize: 13 }]} numberOfLines={1}>{team.name}</Text>
            <Text style={[s.muted, { fontSize: 11 }]}>{team.remainingBudget} pts · {Math.max(0, slots)} slots</Text>
            <Text style={[s.muted, { fontSize: 11 }]}>Max bid {team.maxBiddableAmount ?? 0}</Text>
            {teamBids[team._id] ? <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 12 }}>{teamBids[team._id]} pts</Text> : null}
          </Pressable>
        );
      })}
    </View>
  </View>
));

function TeamBudgets({ teams, leadingTeam }: { teams: Team[]; leadingTeam: string | null }) {
  const sorted = useMemo(() => [...teams].sort((a, b) => (b.remainingBudget ?? 0) - (a.remainingBudget ?? 0)), [teams]);
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.h2}>Teams</Text>
      {sorted.map(t => (
        <View key={t._id} style={[s.row, s.card, { gap: 10, padding: 10, borderColor: leadingTeam === t._id ? colors.primary : colors.border }]}>
          <Avatar uri={t.logo} name={t.name} size={36} />
          <Text style={[s.text, { flex: 1, fontWeight: "600" }]} numberOfLines={1}>{t.name}</Text>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: colors.accent, fontWeight: "800" }}>{t.remainingBudget} pts</Text>
            <Text style={s.muted}>{t.playersCount ?? 0}/{t.maxPlayersPerTeam ?? 0} players</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function CategoryPicker({ mode, categories, onPick, onClose }: { mode: "random" | "serial" | null; categories: string[]; onPick: (c: string) => void; onClose: () => void }) {
  return (
    <Modal visible={!!mode} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 24 }} onPress={onClose}>
        <Pressable style={{ backgroundColor: colors.card, borderRadius: 18, padding: 18, gap: 10 }}>
          <Text style={s.h2}>Select category</Text>
          <Text style={s.muted}>{mode === "serial" ? "Players come up in ascending serial number order." : "Players come up in random order."}</Text>
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ gap: 8 }}>
            {["All", ...categories].map(c => (
              <Button key={c} variant="secondary" title={c === "All" ? "All categories" : c} onPress={() => onPick(c)} />
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PlayerSearch({ tournamentId, categories, masked, onPick, onClose }: {
  tournamentId: string; categories: string[]; masked: (p: Player) => boolean; onPick: (p: Player) => void; onClose: () => void;
}) {
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    post<Player[]>("/player/all", { touranmentId: tournamentId })
      .then(list => setPlayers((list || []).filter(p => !p.sold && !p.auctionStatus && p.paymentVerified !== false)))
      .catch(() => setPlayers([]));
  }, [tournamentId]);

  const visible = (players || []).filter(p =>
    (category === "All" || p.playerCategory === category) &&
    (p.name.toLowerCase().includes(query.toLowerCase()) || String(p.auctionSerialNumber ?? "") === query.trim()));

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 16 }}>
        <View style={[s.row, { paddingHorizontal: 16, justifyContent: "space-between", marginBottom: 10 }]}>
          <Text style={s.h1}>Pick a player</Text>
          <Pressable hitSlop={10} onPress={onClose}><Ionicons name="close" size={28} color={colors.text} /></Pressable>
        </View>
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <SearchBox placeholder="Name or serial #" value={query} onChangeText={setQuery} autoFocus />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
            {["All", ...categories].map(c => (
              <Pressable key={c} onPress={() => setCategory(c)} style={[s.chip, category === c && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                <Text style={[s.chipText, category === c && { color: "#fff" }]}>{c === "All" ? "All" : c}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        {!players ? <Loading /> : (
          <FlatList
            data={visible}
            keyExtractor={p => p._id}
            contentContainerStyle={{ padding: 16, gap: 8 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Empty icon="person-outline" title="No players available" subtitle="Only verified players not yet auctioned appear here." />}
            renderItem={({ item: p }) => (
              <Card onPress={() => onPick(p)} style={{ padding: 10 }}>
                <View style={[s.row, { gap: 12 }]}>
                  <Avatar uri={masked(p) ? null : p.photo} name={p.name} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.text, { fontWeight: "700" }]}>{p.auctionSerialNumber != null ? `#${p.auctionSerialNumber} ` : ""}{p.name}</Text>
                    <Text style={s.muted}>{[p.playerCategory, `Base ${p.basePrice ?? 0} pts`].filter(Boolean).join(" · ")}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </View>
              </Card>
            )}
          />
        )}
      </View>
    </Modal>
  );
}

function SlabEditor({ initial, onSave, onClose }: { initial: BidSlab[]; onSave: (s: BidSlab[]) => void; onClose: () => void }) {
  const [rows, setRows] = useState(initial.map(r => ({ min: String(r.minBid), max: r.maxBid == null ? "" : String(r.maxBid), inc: String(r.increment) })));
  const [error, setError] = useState<string | null>(null);
  const set = (i: number, key: "min" | "max" | "inc", v: string) => setRows(rs => rs.map((r, j) => (j === i ? { ...r, [key]: v.replace(/[^0-9]/g, "") } : r)));

  const save = () => {
    const slabs = rows.map(r => ({ minBid: Number(r.min || 0), maxBid: r.max === "" ? null : Number(r.max), increment: Number(r.inc || 0) }));
    if (!slabs.length || slabs.some(sl => sl.increment <= 0 || (sl.maxBid !== null && sl.maxBid < sl.minBid))) {
      setError("Each slab needs an increment above 0, and max must not be below min.");
      return;
    }
    onSave(slabs);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 16 }}>
        <View style={{ backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 10 }}>
          <Text style={s.h2}>Bid increments</Text>
          <Text style={s.muted}>Applies immediately. Leave max blank for "and above".</Text>
          <View style={[s.row, { gap: 8 }]}>
            {["Min", "Max", "Increment", ""].map((h, i) => <Text key={i} style={[s.muted, { flex: i === 3 ? 0 : 1, width: i === 3 ? 24 : undefined }]}>{h}</Text>)}
          </View>
          {rows.map((r, i) => (
            <View key={i} style={[s.row, { gap: 8 }]}>
              {(["min", "max", "inc"] as const).map(k => (
                <TextInput key={k} style={[s.input, { flex: 1, paddingVertical: 8 }]} keyboardType="number-pad" value={r[k]}
                  placeholder={k === "max" ? "∞" : "0"} placeholderTextColor={colors.muted} onChangeText={v => set(i, k, v)} />
              ))}
              <Pressable hitSlop={8} onPress={() => setRows(rs => rs.filter((_, j) => j !== i))}>
                <Ionicons name="remove-circle-outline" size={24} color={colors.danger} />
              </Pressable>
            </View>
          ))}
          <Button compact variant="outline" icon="add" title="Add slab" onPress={() => setRows(rs => [...rs, { min: "", max: "", inc: "" }])} />
          {error && <Text style={{ color: colors.danger }}>{error}</Text>}
          <View style={[s.row, { gap: 8 }]}>
            <Button style={{ flex: 1 }} variant="secondary" title="Cancel" onPress={onClose} />
            <Button style={{ flex: 1 }} title="Save & apply" onPress={save} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ResultOverlay({ result, onDone }: { result: AuctionResult | null; onDone: () => void }) {
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!result) return;
    Haptics.notificationAsync(result.kind === "sold" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
    scale.setValue(0.6);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!result) return null;
  const sold = result.kind === "sold";
  return (
    <Modal visible transparent animationType="none" onRequestClose={onDone}>
      <Pressable onPress={onDone} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.75)", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Animated.View style={{ opacity, transform: [{ scale }], alignItems: "center", gap: 10 }}>
          <Ionicons name={sold ? "trophy" : "close-circle"} size={96} color={sold ? colors.warn : colors.danger} />
          <Text style={{ color: sold ? colors.accent : colors.danger, fontSize: 52, fontWeight: "900", letterSpacing: 2 }}>{sold ? "SOLD!" : "UNSOLD"}</Text>
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800", textAlign: "center" }}>{result.playerName}</Text>
          {sold && (
            <>
              <Text style={{ color: colors.muted, fontSize: 16 }}>to</Text>
              <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", textAlign: "center" }}>{result.teamName}</Text>
              <Text style={{ color: colors.accent, fontSize: 34, fontWeight: "900" }}>{result.amount} pts</Text>
            </>
          )}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
