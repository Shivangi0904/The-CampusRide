import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useEffect, useState } from "react";
import { useAuth, shouldShowWelcomeModal } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useTheme";

const roles = [
  { label: "Student", value: "student" as const, icon: "school-outline" as const },
  { label: "Driver", value: "driver" as const, icon: "car-outline" as const },
  { label: "Admin", value: "admin" as const, icon: "grid-outline" as const },
];

export default function LoginScreen() {
  const { login } = useAuth();
  const { colors } = useAppTheme();
  const [role, setRole] = useState<"student" | "driver" | "admin">("student");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [welcomeVisible, setWelcomeVisible] = useState(false);

  useEffect(() => {
    shouldShowWelcomeModal().then(setWelcomeVisible);
  }, []);

  return (
    <LinearGradient colors={[colors.background, colors.surfaceAlt, colors.accent]} style={styles.screen}>
      <Modal transparent visible={welcomeVisible} animationType="fade">
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Welcome to CampusRide</Text>
            <Text style={[styles.modalText, { color: colors.textMuted }]}>
              Your campus-only ride network for IISER Bhopal. Fast pickups, trusted drivers, smooth routes.
            </Text>
            <Pressable style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={() => setWelcomeVisible(false)}>
              <Text style={styles.primaryButtonText}>Enter CampusRide</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.brand, { color: colors.primary }]}>CampusRide</Text>
        <Text style={[styles.title, { color: colors.text }]}>Login to continue</Text>

        <View style={[styles.roleBar, { backgroundColor: colors.surfaceAlt }]}>
          {roles.map((item) => (
            <Pressable
              key={item.value}
              style={[
                styles.roleButton,
                {
                  backgroundColor: role === item.value ? colors.primary : "transparent",
                  borderColor: role === item.value ? colors.primary : "transparent",
                },
              ]}
              onPress={() => setRole(item.value)}
            >
              <Ionicons name={item.icon} size={18} color={role === item.value ? "#fff" : colors.textMuted} />
              <Text style={[styles.roleLabel, { color: role === item.value ? "#fff" : colors.textMuted }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          placeholder="Phone number"
          placeholderTextColor={colors.textMuted}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          style={[styles.input, { borderColor: colors.border, color: colors.text }]}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={[styles.input, { borderColor: colors.border, color: colors.text }]}
        />

        <Pressable style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={() => login({ phone, password, role })}>
          <Text style={styles.primaryButtonText}>Login</Text>
        </Pressable>

        <Pressable onPress={() => router.push("/signup")}>
          <Text style={[styles.link, { color: colors.primary }]}>New here? Create an account</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", padding: 24 },
  card: {
    borderRadius: 30,
    padding: 24,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
  },
  brand: { fontSize: 32, fontWeight: "900" },
  title: { marginTop: 8, marginBottom: 22, fontSize: 18, fontWeight: "700" },
  roleBar: { flexDirection: "row", borderRadius: 18, padding: 6, marginBottom: 18, gap: 6 },
  roleButton: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  roleLabel: { fontWeight: "800", fontSize: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 14,
    fontSize: 15,
  },
  primaryButton: { marginTop: 8, paddingVertical: 16, borderRadius: 18, alignItems: "center" },
  primaryButtonText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  link: { textAlign: "center", marginTop: 18, fontWeight: "700" },
  modalBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  modalCard: { width: "100%", maxWidth: 420, borderRadius: 28, padding: 24 },
  modalTitle: { fontSize: 24, fontWeight: "900" },
  modalText: { marginTop: 12, fontSize: 15, lineHeight: 22 },
});
