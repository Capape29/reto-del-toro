import { Alert, Linking, Pressable, Text, StyleSheet } from "react-native";
import type { Model } from "./db/challengeRepo";
export type Props = { m: Model; update: (fn: () => void) => void };
export const lime = "#D3FA62";
export const s = StyleSheet.create({
  card: { backgroundColor: "#1C211F", borderRadius: 20, padding: 17, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 7 },
  title: { fontSize: 28, fontWeight: "900", color: "#F6F8F2" },
  tag: { fontSize: 12, fontWeight: "800", color: lime, letterSpacing: 1.5 },
  body: { color: "#DFE4DC", fontSize: 16, lineHeight: 23 },
  muted: { color: "#ACB7AE", fontSize: 14, lineHeight: 20 },
  input: {
    borderRadius: 12,
    padding: 12,
    color: "white",
    backgroundColor: "#101312",
    fontSize: 16,
    minHeight: 46,
  },
});
export function Button({
  label,
  on,
  active = false,
  disabled = false,
}: {
  label: string;
  on: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={on}
      style={({ pressed }) => ({
        padding: 13,
        borderRadius: 14,
        backgroundColor: active ? lime : "#303833",
        opacity: disabled ? 0.4 : pressed ? 0.65 : 1,
        minHeight: 46,
        justifyContent: "center",
      })}
    >
      <Text
        style={{
          textAlign: "center",
          fontWeight: "800",
          color: active ? "#151918" : "white",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export const fail = (e: unknown) =>
  Alert.alert("Toro 45", e instanceof Error ? e.message : String(e));
export const video = (q: string) =>
  Linking.openURL(
    "https://www.youtube.com/results?search_query=" + encodeURIComponent(q),
  ).catch(fail);
