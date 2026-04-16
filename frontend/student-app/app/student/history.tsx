import { Stack, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { useAppTheme } from "@/hooks/useTheme";
import { apiService, Ride } from "@/services/api";
import { formatCurrency, formatDate, statusLabel } from "@/utils/format";

export default function HistoryScreen() {
  const { colors } = useAppTheme();
  const [rides, setRides] = useState<Ride[] | null>(null);
  const router = useRouter();

  useEffect(() => {
    apiService.getMyHistory().then(setRides);
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={[styles.back, { color: colors.primary }]}>Back</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Ride History</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {!rides
          ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} height={120} />)
          : rides.map((ride) => (
              <View key={ride._id} style={[styles.card, { backgroundColor: colors.surface }]}>
                <View style={styles.row}>
                  <Text style={[styles.route, { color: colors.text }]}>{ride.pickup} to {ride.drop}</Text>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor:
                          ride.status === "completed" ? colors.success : ride.status === "cancelled" ? colors.danger : colors.warning,
                      },
                    ]}
                  >
                    <Text style={styles.badgeText}>{statusLabel(ride.status)}</Text>
                  </View>
                </View>
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  {formatCurrency(ride.fare)} • {ride.distance} km
                </Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>{formatDate(ride.createdAt)}</Text>
              </View>
            ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 56, paddingHorizontal: 18 },
  header: { marginBottom: 18 },
  back: { fontWeight: "800", marginBottom: 8 },
  title: { fontSize: 30, fontWeight: "900" },
  list: { gap: 14, paddingBottom: 24 },
  card: { borderRadius: 24, padding: 18 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  route: { flex: 1, fontSize: 16, fontWeight: "800" },
  badge: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999 },
  badgeText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  meta: { marginTop: 8 },
});
