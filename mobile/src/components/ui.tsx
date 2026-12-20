import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { ReactNode } from "react";
import {
  ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from "react-native";
import { colors, radius } from "../theme";
import { imageUrl } from "../lib/format";

export const Card = ({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) =>
  onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.8 }]}>{children}</Pressable>
  ) : (
    <View style={[s.card, style]}>{children}</View>
  );

type Variant = "primary" | "secondary" | "outline" | "danger" | "success";

export const Button = ({
  title, onPress, variant = "primary", disabled, loading, icon, style, compact,
}: {
  title: string; onPress?: () => void; variant?: Variant; disabled?: boolean; loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle>; compact?: boolean;
}) => {
  const bg = { primary: colors.primary, secondary: colors.cardAlt, outline: "transparent", danger: colors.danger, success: colors.accent }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.button,
        compact && { paddingVertical: 9, paddingHorizontal: 12 },
        { backgroundColor: bg, borderColor: variant === "outline" ? colors.border : bg },
        (disabled || loading) && { opacity: 0.45 },
        pressed && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color="#fff" /> : (
        <>
          {icon && <Ionicons name={icon} size={compact ? 16 : 18} color={colors.text} />}
          <Text style={[s.buttonText, compact && { fontSize: 14 }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

export const Avatar = ({ uri, name, size = 44 }: { uri?: string | null; name: string; size?: number }) => {
  const src = imageUrl(uri, size * 3);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join("");
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primarySoft, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: colors.primary, fontWeight: "700", fontSize: size * 0.36 }}>{initials}</Text>
      {src && <Image source={{ uri: src }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
    </View>
  );
};

export const Chip = ({ label, active, onPress, tone }: { label: string; active?: boolean; onPress?: () => void; tone?: "success" | "danger" | "warn" }) => {
  const toneColor = tone === "success" ? colors.accent : tone === "danger" ? colors.danger : tone === "warn" ? colors.warn : null;
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }, toneColor && { borderColor: toneColor }]}
    >
      <Text style={[s.chipText, active && { color: "#fff" }, toneColor && { color: toneColor }]}>{label}</Text>
    </Pressable>
  );
};

export const Stat = ({ label, value, icon }: { label: string; value: string; icon?: keyof typeof Ionicons.glyphMap }) => (
  <View style={s.stat}>
    {icon && <Ionicons name={icon} size={18} color={colors.primary} />}
    <Text style={s.statValue} numberOfLines={1}>{value}</Text>
    <Text style={s.statLabel}>{label}</Text>
  </View>
);

export const Loading = ({ label }: { label?: string }) => (
  <View style={s.center}>
    <ActivityIndicator size="large" color={colors.primary} />
    {label && <Text style={[s.muted, { marginTop: 12 }]}>{label}</Text>}
  </View>
);

export const Empty = ({ icon, title, subtitle, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; action?: ReactNode }) => (
  <View style={s.center}>
    <Ionicons name={icon} size={48} color={colors.muted} />
    <Text style={[s.h2, { marginTop: 12, textAlign: "center" }]}>{title}</Text>
    {subtitle && <Text style={[s.muted, { textAlign: "center", marginTop: 6 }]}>{subtitle}</Text>}
    {action && <View style={{ marginTop: 16 }}>{action}</View>}
  </View>
);

export const SearchBox = (props: TextInputProps) => (
  <View style={s.search}>
    <Ionicons name="search" size={18} color={colors.muted} />
    <TextInput placeholderTextColor={colors.muted} style={s.searchInput} {...props} />
  </View>
);

export const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  button: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 13, paddingHorizontal: 18, borderRadius: radius.md, borderWidth: 1 },
  buttonText: { color: colors.text, fontWeight: "700", fontSize: 15 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chipText: { color: colors.muted, fontWeight: "600", fontSize: 13 },
  stat: { flex: 1, backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 10, alignItems: "center", gap: 2 },
  statValue: { color: colors.text, fontSize: 18, fontWeight: "800" },
  statLabel: { color: colors.muted, fontSize: 11 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  h1: { color: colors.text, fontSize: 24, fontWeight: "800" },
  h2: { color: colors.text, fontSize: 18, fontWeight: "700" },
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 13 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12 },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 10, fontSize: 15 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 15 },
  row: { flexDirection: "row", alignItems: "center" },
});
