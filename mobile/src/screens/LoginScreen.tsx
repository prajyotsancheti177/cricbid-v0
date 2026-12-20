import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from "react-native";
import { Button, s } from "../components/ui";
import { useAuth } from "../lib/auth";
import { ScreenProps } from "../navigation";
import { colors } from "../theme";

export default function LoginScreen({ navigation }: ScreenProps<"Login">) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email.trim() || !password) { setError("Enter your email and password."); return; }
    setLoading(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigation.goBack();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="height" style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 14, flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "center", marginBottom: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="shield-checkmark" size={36} color={colors.primary} />
          </View>
          <Text style={[s.h1, { marginTop: 14 }]}>Sign in to CricBid</Text>
          <Text style={[s.muted, { marginTop: 4, textAlign: "center" }]}>Hosts and admins sign in to run auctions. Watching is open to everyone.</Text>
        </View>

        {error && (
          <View style={{ backgroundColor: colors.dangerSoft, borderRadius: 10, padding: 12 }}>
            <Text style={{ color: colors.danger }}>{error}</Text>
          </View>
        )}

        <TextInput style={s.input} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none"
          keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        <TextInput style={s.input} placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry
          autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        <Button title="Sign in" onPress={submit} loading={loading} />
        <Text style={[s.muted, { textAlign: "center" }]}>Contact your administrator for account access.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
