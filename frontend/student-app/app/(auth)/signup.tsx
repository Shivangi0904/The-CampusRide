import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useTheme";

const roles = [
  { label: "Student", value: "student" as const, icon: "school" as const },
  { label: "Driver", value: "driver" as const, icon: "car-sport" as const },
];

export default function SignupScreen() {
  const { colors } = useAppTheme();
  const { signup, showToast } = useAuth();
  const [role, setRole] = useState<"student" | "driver">("student");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");

  function handleSignup() {
    if (!name.trim() || !phone.trim() || !password.trim()) {
      showToast("Please fill in name, phone number, and password");
      return;
    }

    if (role === "driver" && !vehicleNumber.trim()) {
      showToast("Please enter a vehicle number for driver signup");
      return;
    }

    signup({
      name: name.trim(),
      phone: phone.trim(),
      password,
      role,
      vehicleNumber: vehicleNumber.trim(),
    });
  }

  return (
    <LinearGradient colors={[colors.background, colors.surfaceAlt, colors.accent]} style={styles.screen}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Create your CampusRide account</Text>
        <View style={[styles.roleWrap, { backgroundColor: colors.surfaceAlt }]}>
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
              <Text style={[styles.roleText, { color: role === item.value ? "#fff" : colors.text }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput placeholder="Full name" placeholderTextColor={colors.textMuted} value={name} onChangeText={setName} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
        <TextInput placeholder="Phone number" placeholderTextColor={colors.textMuted} value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
        <TextInput placeholder="Password" placeholderTextColor={colors.textMuted} value={password} onChangeText={setPassword} secureTextEntry style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
        {role === "driver" ? (
          <TextInput placeholder="Vehicle number" placeholderTextColor={colors.textMuted} value={vehicleNumber} onChangeText={setVehicleNumber} style={[styles.input, { color: colors.text, borderColor: colors.border }]} />
        ) : null}

        <Pressable style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={handleSignup}>
          <Text style={styles.primaryButtonText}>Sign up</Text>
        </Pressable>

        <Pressable onPress={() => router.push("/login")}>
          <Text style={[styles.link, { color: colors.primary }]}>Already have an account? Log in</Text>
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
  title: { fontSize: 28, fontWeight: "900", marginBottom: 18 },
  roleWrap: { flexDirection: "row", gap: 6, marginBottom: 18, borderRadius: 18, padding: 6 },
  roleButton: { flex: 1, borderRadius: 14, padding: 16, alignItems: "center", gap: 8, borderWidth: 1 },
  roleText: { fontWeight: "800" },
  input: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 14 },
  primaryButton: { paddingVertical: 16, borderRadius: 18, alignItems: "center", marginTop: 4 },
  primaryButtonText: { color: "#fff", fontWeight: "800" },
  link: { marginTop: 18, textAlign: "center", fontWeight: "700" },
});
