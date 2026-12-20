import { Text, View } from "react-native";
import { Player } from "../types";
import { colors } from "../theme";
import { Avatar, Card, s } from "./ui";

export const playerStatus = (p: Player): { label: string; color: string } =>
  p.sold ? { label: "Sold", color: colors.accent }
    : p.auctionStatus ? { label: "Unsold", color: colors.danger }
      : { label: "Upcoming", color: colors.muted };

export function PlayerRow({ player: p, onPress, teamName }: { player: Player; onPress?: () => void; teamName?: string }) {
  const status = playerStatus(p);
  return (
    <Card onPress={onPress} style={{ padding: 12 }}>
      <View style={[s.row, { gap: 12 }]}>
        <Avatar uri={p.photo} name={p.name} size={48} />
        <View style={{ flex: 1 }}>
          <Text style={[s.text, { fontWeight: "700" }]} numberOfLines={1}>
            {p.auctionSerialNumber != null ? `#${p.auctionSerialNumber}  ` : ""}{p.name}
          </Text>
          <Text style={s.muted} numberOfLines={1}>
            {[p.skill, p.playerCategory, p.age ? `${p.age} yrs` : null].filter(Boolean).join(" · ") || "Player"}
          </Text>
          {teamName ? <Text style={[s.muted, { color: colors.primary }]} numberOfLines={1}>{teamName}</Text> : null}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ color: status.color, fontWeight: "700", fontSize: 12 }}>{status.label}</Text>
          <Text style={[s.text, { fontWeight: "800" }]}>
            {p.sold ? `${p.amtSold ?? 0}` : `${p.basePrice ?? 0}`}
            <Text style={s.muted}> pts</Text>
          </Text>
        </View>
      </View>
    </Card>
  );
}
