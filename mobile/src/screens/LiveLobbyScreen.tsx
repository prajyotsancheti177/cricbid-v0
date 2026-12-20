import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { Alert, FlatList, Modal, Pressable, RefreshControl, Text, View } from "react-native";
import { Button, Card, Empty, s } from "../components/ui";
import { post } from "../lib/api";
import { useAuth } from "../lib/auth";
import { hostIdOf } from "../lib/format";
import { getSocket } from "../lib/socket";
import { RootStackParamList } from "../navigation";
import { colors } from "../theme";
import { ActiveAuction, Tournament } from "../types";

export default function LiveLobbyScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, isAdmin, canManage } = useAuth();
  const [auctions, setAuctions] = useState<ActiveAuction[] | null>(null);
  const [connected, setConnected] = useState(false);
  const [picker, setPicker] = useState<Tournament[] | null>(null);

  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => { setConnected(true); socket.emit("auction:list"); };
    const onDisconnect = () => setConnected(false);
    const onList = (list: ActiveAuction[]) => setAuctions(list);
    const onError = (msg: unknown) => Alert.alert("Auction", typeof msg === "string" ? msg : "Something went wrong");

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("auction:list", onList);
    socket.on("auction:error", onError);
    if (socket.connected) onConnect(); else socket.connect();
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("auction:list", onList);
      socket.off("auction:error", onError);
    };
  }, []);

  const openPicker = async () => {
    try {
      const all = await post<Tournament[]>("/tournament/all");
      setPicker((all || []).filter(t => isAdmin || hostIdOf(t.tournamentHostId) === user?._id));
    } catch (e) {
      Alert.alert("Couldn't load tournaments", (e as Error).message);
    }
  };

  const closeRoom = (a: ActiveAuction) =>
    Alert.alert("Close auction room?", `This ends the live room for ${a.tournamentName}.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Close room", style: "destructive", onPress: () => getSocket().emit("auction:delete", { tournamentId: a.tournamentId, userId: user?._id }) },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
        data={auctions || []}
        keyExtractor={a => a.tournamentId}
        refreshControl={<RefreshControl refreshing={false} colors={[colors.primary]} onRefresh={() => getSocket().emit("auction:list")} />}
        ListHeaderComponent={
          <View style={[s.row, { justifyContent: "space-between", marginBottom: 4 }]}>
            <View style={[s.row, { gap: 6 }]}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: connected ? colors.accent : colors.danger }} />
              <Text style={s.muted}>{connected ? "Connected" : "Connecting…"}</Text>
            </View>
            {canManage && <Button compact title="Host an auction" icon="add" onPress={openPicker} />}
          </View>
        }
        ListEmptyComponent={auctions ? (
          <Empty icon="radio-outline" title="No live auctions right now" subtitle="Pull to refresh, or open a tournament to see its room." />
        ) : null}
        renderItem={({ item: a }) => {
          const isOwner = !!user && (isAdmin || a.hostId === user._id);
          return (
            <Card onPress={() => nav.navigate("AuctionRoom", { tournamentId: a.tournamentId, name: a.tournamentName })}>
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <View style={{ backgroundColor: a.hasAuctioneer ? colors.accentSoft : colors.cardAlt, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }}>
                  <Text style={{ color: a.hasAuctioneer ? colors.accent : colors.muted, fontWeight: "700", fontSize: 12 }}>
                    {a.hasAuctioneer ? "● LIVE" : "Waiting for host"}
                  </Text>
                </View>
                <View style={[s.row, { gap: 12 }]}>
                  <View style={[s.row, { gap: 4 }]}>
                    <Ionicons name="eye" size={14} color={colors.muted} />
                    <Text style={s.muted}>{a.viewerCount}</Text>
                  </View>
                  {isOwner && (
                    <Pressable hitSlop={10} onPress={() => closeRoom(a)}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  )}
                </View>
              </View>
              <Text style={[s.h2, { marginTop: 10 }]} numberOfLines={2}>{a.tournamentName}</Text>
              <View style={[s.row, { gap: 6, marginTop: 6 }]}>
                <Ionicons name="hammer-outline" size={15} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: "600" }}>Tap to join</Text>
              </View>
            </Card>
          );
        }}
      />

      <Modal visible={!!picker} transparent animationType="fade" onRequestClose={() => setPicker(null)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 24 }} onPress={() => setPicker(null)}>
          <Pressable style={{ backgroundColor: colors.card, borderRadius: 18, padding: 18, gap: 10, maxHeight: "75%" }}>
            <Text style={s.h2}>Which tournament?</Text>
            <FlatList
              data={picker || []}
              keyExtractor={t => t._id}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              ListEmptyComponent={<Text style={s.muted}>You don't host any tournaments.</Text>}
              renderItem={({ item: t }) => (
                <Card style={{ backgroundColor: colors.cardAlt }} onPress={() => { setPicker(null); nav.navigate("AuctionRoom", { tournamentId: t._id, name: t.name }); }}>
                  <Text style={s.text}>{t.name.trim()}</Text>
                </Card>
              )}
            />
            <Button title="Cancel" variant="outline" onPress={() => setPicker(null)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
