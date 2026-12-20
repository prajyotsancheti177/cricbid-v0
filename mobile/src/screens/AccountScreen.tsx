import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Constants from "expo-constants";
import { Alert, Linking, ScrollView, Text, View } from "react-native";
import { Avatar, Button, Card, s } from "../components/ui";
import { API_BASE } from "../lib/api";
import { useAuth } from "../lib/auth";
import { RootStackParamList } from "../navigation";
import { colors } from "../theme";

const ROLE_LABEL: Record<string, string> = { boss: "Boss", super_user: "Admin", tournament_host: "Tournament host", player: "Player" };

export default function AccountScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, logout } = useAuth();

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {user ? (
        <Card style={{ alignItems: "center", gap: 8, paddingVertical: 24 }}>
          <Avatar name={user.name || user.email || "?"} size={72} />
          <Text style={s.h1}>{user.name || "Signed in"}</Text>
          {user.email ? <Text style={s.muted}>{user.email}</Text> : null}
          <View style={{ backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 }}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>{ROLE_LABEL[user.role || ""] || user.role}</Text>
          </View>
          <Button title="Sign out" variant="outline" icon="log-out-outline" style={{ marginTop: 12, alignSelf: "stretch" }}
            onPress={() => Alert.alert("Sign out?", "You can keep watching auctions without an account.", [
              { text: "Cancel", style: "cancel" },
              { text: "Sign out", style: "destructive", onPress: logout },
            ])} />
        </Card>
      ) : (
        <Card style={{ alignItems: "center", gap: 10, paddingVertical: 24 }}>
          <Ionicons name="person-circle-outline" size={64} color={colors.muted} />
          <Text style={s.h2}>You're watching as a guest</Text>
          <Text style={[s.muted, { textAlign: "center" }]}>Sign in to host an auction for your tournament.</Text>
          <Button title="Sign in" icon="log-in-outline" style={{ alignSelf: "stretch", marginTop: 8 }} onPress={() => nav.navigate("Login")} />
        </Card>
      )}

      <Card style={{ gap: 4 }}>
        <Link icon="globe-outline" label="Open cricbid.online" onPress={() => Linking.openURL(API_BASE)} />
        <Link icon="document-text-outline" label="Privacy policy" onPress={() => Linking.openURL(`${API_BASE}/privacy-policy`)} />
        <Link icon="reader-outline" label="Terms" onPress={() => Linking.openURL(`${API_BASE}/terms`)} />
        <Link icon="trash-outline" label="Delete account" onPress={() => Linking.openURL(`${API_BASE}/delete-account`)} />
      </Card>
      <Text style={[s.muted, { textAlign: "center" }]}>CricBid {Constants.expoConfig?.version}</Text>
    </ScrollView>
  );
}

const Link = ({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
  <Card onPress={onPress} style={{ borderWidth: 0, padding: 10, backgroundColor: "transparent" }}>
    <View style={[s.row, { gap: 12 }]}>
      <Ionicons name={icon} size={20} color={colors.muted} />
      <Text style={[s.text, { flex: 1 }]}>{label}</Text>
      <Ionicons name="open-outline" size={16} color={colors.muted} />
    </View>
  </Card>
);
