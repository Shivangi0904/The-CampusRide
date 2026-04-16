import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useTheme";
import { apiService } from "@/services/api";
import { formatCurrency } from "@/utils/format";

type AdminOverview = {
  stats: {
    totalRides: number;
    activeDrivers: number;
    revenue: number;
    totalUsers: number;
  };
  users: Array<{ _id: string; name: string; phone: string; role: string; rating?: number }>;
};

export default function AdminDashboardScreen() {
  const { colors } = useAppTheme();
  const { logout } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  useEffect(() => {
    apiService.getAdminOverview().then(setOverview).catch(() => undefined);
  }, []);

  return (
    <ScrollView style={[styles.screen, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]}>Admin dashboard</Text>
        <Pressable onPress={logout}>
          <Text style={[styles.link, { color: colors.primary }]}>Logout</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        {[
          { label: "Total rides", value: overview?.stats.totalRides ?? 0 },
          { label: "Active drivers", value: overview?.stats.activeDrivers ?? 0 },
          { label: "Revenue", value: formatCurrency(overview?.stats.revenue ?? 0) },
          { label: "Users", value: overview?.stats.totalUsers ?? 0 },
        ].map((item) => (
          <View key={item.label} style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>{item.label}</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{item.value}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>All users</Text>
      {overview?.users.map((user) => (
        <View key={user._id} style={[styles.userCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.userName, { color: colors.text }]}>{user.name}</Text>
          <Text style={[styles.userMeta, { color: colors.textMuted }]}>
            {user.phone} • {user.role} • Rating {user.rating || 5}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingTop: 60, paddingHorizontal: 18, paddingBottom: 24 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 30, fontWeight: "900" },
  link: { fontWeight: "800" },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 18 },
  statCard: { width: "47%", borderRadius: 24, padding: 18 },
  statLabel: { fontWeight: "700" },
  statValue: { marginTop: 10, fontSize: 24, fontWeight: "900" },
  sectionTitle: { marginTop: 24, marginBottom: 12, fontSize: 20, fontWeight: "900" },
  userCard: { borderRadius: 22, padding: 16, marginBottom: 12 },
  userName: { fontWeight: "800", fontSize: 16 },
  userMeta: { marginTop: 6 },
});
