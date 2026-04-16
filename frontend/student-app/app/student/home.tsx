import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { Link } from "expo-router";
import { Animated, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import MapWrapper from "@/components/MapWrapper";
import { campusLocations, CampusLocation } from "@/constants/campus";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useTheme";
import { apiService } from "@/services/api";
import { getSocket } from "@/services/socket";
import { formatCurrency, statusLabel } from "@/utils/format";

export default function StudentHomeScreen() {
  const { user, logout, activeRide, setActiveRide, showToast } = useAuth();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const [pickup, setPickup] = useState<CampusLocation | null>(null);
  const [drop, setDrop] = useState<CampusLocation | null>(null);
  const [pickupQuery, setPickupQuery] = useState("");
  const [dropQuery, setDropQuery] = useState("");
  const [activeField, setActiveField] = useState<"pickup" | "drop">("pickup");
  const [showPickupSuggestions, setShowPickupSuggestions] = useState(false);
  const [showDropSuggestions, setShowDropSuggestions] = useState(false);
  const [bookingExpanded, setBookingExpanded] = useState(true);
  const [driverPosition, setDriverPosition] = useState<{ lat: number; lng: number } | null>(null);
  const progress = useRef(new Animated.Value(0.25)).current;

  const isCompact = width < 900;
  const mapHeight = isCompact ? 420 : 640;

  useEffect(() => {
    Location.requestForegroundPermissionsAsync().catch(() => undefined);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const handler = (payload: { lat: number; lng: number }) => setDriverPosition(payload);
    socket.on("driverLocation", handler);
    return () => {
      socket.off("driverLocation", handler);
    };
  }, []);

  useEffect(() => {
    const target =
      activeRide?.status === "requested"
        ? 0.33
        : activeRide?.status === "accepted"
        ? 0.66
        : activeRide?.status === "ongoing"
        ? 0.9
        : activeRide?.status === "completed"
        ? 1
        : 0.25;
    Animated.timing(progress, { toValue: target, duration: 500, useNativeDriver: false }).start();
  }, [activeRide?.status, progress]);

  useEffect(() => {
    if (!activeRide?._id || !["accepted", "ongoing"].includes(activeRide.status)) {
      return;
    }

    let mounted = true;
    const refreshRide = async () => {
      try {
        const updatedRide = await apiService.getRide(activeRide._id);
        if (mounted) {
          setActiveRide(updatedRide);
        }
      } catch {
        // Keep the current ride card visible if a refresh fails briefly.
      }
    };

    refreshRide();
    const interval = setInterval(refreshRide, 5000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [activeRide?._id, activeRide?.status, setActiveRide]);

  const farePreview = useMemo(() => {
    if (!pickup || !drop) {
      return null;
    }
    const dx = pickup.lat - drop.lat;
    const dy = pickup.lng - drop.lng;
    const distance = Math.sqrt(dx * dx + dy * dy) * 111;
    return {
      distance: distance.toFixed(2),
      fare: (30 + distance * 10).toFixed(0),
    };
  }, [pickup, drop]);

  const pickupSuggestions = useMemo(() => {
    const query = pickupQuery.trim().toLowerCase();
    if (!query) {
      return campusLocations.slice(0, 8);
    }
    return campusLocations.filter((location) => location.name.toLowerCase().includes(query)).slice(0, 8);
  }, [pickupQuery]);

  const dropSuggestions = useMemo(() => {
    const query = dropQuery.trim().toLowerCase();
    if (!query) {
      return campusLocations.slice(0, 8);
    }
    return campusLocations.filter((location) => location.name.toLowerCase().includes(query)).slice(0, 8);
  }, [dropQuery]);

  function applyLocation(field: "pickup" | "drop", location: CampusLocation) {
    if (field === "pickup") {
      setPickup(location);
      setPickupQuery(location.name);
      setActiveField("drop");
      setShowPickupSuggestions(false);
      setShowDropSuggestions(true);
      return;
    }

    setDrop(location);
    setDropQuery(location.name);
    setShowDropSuggestions(false);
  }

  async function findRide() {
    if (!pickup || !drop) {
      showToast("Select pickup and drop points first");
      return;
    }

    try {
      const ride = await apiService.createRide({
        pickup: pickup.name,
        drop: drop.name,
        pickupLocation: { lat: pickup.lat, lng: pickup.lng },
        dropLocation: { lat: drop.lat, lng: drop.lng },
      });
      setActiveRide(ride);
      showToast("Searching nearby campus drivers");
    } catch {
      showToast("Unable to create ride right now");
    }
  }

  async function cancelRide() {
    if (!activeRide) {
      return;
    }
    const ride = await apiService.cancelRide(activeRide._id);
    setActiveRide(ride);
  }

  async function rateDriver(rating: number) {
    if (!activeRide) {
      return;
    }
    await apiService.rateRide(activeRide._id, rating);
    showToast("Thanks for rating your driver");
    setActiveRide({ ...activeRide, studentRating: rating });
  }

  async function payDriverWithUpi() {
    if (!activeRide?.driverId?.upiId || !activeRide.driverId.userId) {
      showToast("Driver has not added a UPI ID yet");
      return;
    }

    const params = new URLSearchParams({
      pa: activeRide.driverId.upiId,
      pn: activeRide.driverId.userId.name,
      am: String(activeRide.fare),
      cu: "INR",
      tn: `CampusRide fare: ${activeRide.pickup} to ${activeRide.drop}`,
    });

    const upiUrl = `upi://pay?${params.toString()}`;

    try {
      if (Platform.OS === "web") {
        const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "";
        const isMobileBrowser = /Android|iPhone|iPad|iPod/i.test(userAgent);

        if (!isMobileBrowser) {
          showToast("Direct UPI pay works on phone. Use the QR fallback on desktop.");
          return;
        }

        window.location.href = upiUrl;
        return;
      }

      await Linking.openURL(upiUrl);
    } catch {
      showToast("Could not open a UPI app. Use the QR image fallback.");
    }
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.text }]}>Hi {user?.name}</Text>
          <Text style={[styles.subtle, { color: colors.textMuted }]}>Ready for your next campus hop?</Text>
        </View>
        <Pressable onPress={logout}>
          <Ionicons name="log-out-outline" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <View style={[styles.mapCard, { backgroundColor: colors.surface }]}>
        <View style={styles.mapHeader}>
          <View>
            <Text style={[styles.mapTitle, { color: colors.text }]}>Campus Layout Map</Text>
            <Text style={[styles.mapSubtitle, { color: colors.textMuted }]}>
              Tap directly on the IISER Bhopal layout to pick your route.
            </Text>
          </View>
          <View style={[styles.modeBadge, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.modeBadgeText, { color: colors.primary }]}>
              Selecting {activeField === "pickup" ? "Pickup" : "Drop"}
            </Text>
          </View>
        </View>

        <View style={[styles.mapFrame, { height: mapHeight, backgroundColor: colors.surfaceAlt }]}>
          <MapWrapper
            pickup={pickup}
            drop={drop}
            activeField={activeField}
            onSelectLocation={(location) => applyLocation(activeField, location)}
            driverPosition={driverPosition}
          />
        </View>
      </View>

      <View style={[styles.bookingCard, { backgroundColor: colors.surface }]}>
        <Pressable style={styles.bookingHeader} onPress={() => setBookingExpanded((value) => !value)}>
          <Text style={[styles.sheetTitle, { color: colors.text }]}>Book a ride</Text>
          <Ionicons name={bookingExpanded ? "chevron-up" : "chevron-down"} size={24} color={colors.primary} />
        </Pressable>

        {bookingExpanded ? (
          <>
            <View style={[styles.fieldToggleRow, isCompact ? styles.fieldToggleColumn : null]}>
              <Pressable
                style={[styles.fieldToggle, { backgroundColor: activeField === "pickup" ? colors.primary : colors.surfaceAlt }]}
                onPress={() => setActiveField("pickup")}
              >
                <Text style={[styles.fieldToggleText, { color: activeField === "pickup" ? "#fff" : colors.text }]}>Select Pickup</Text>
              </Pressable>
              <Pressable
                style={[styles.fieldToggle, { backgroundColor: activeField === "drop" ? colors.primary : colors.surfaceAlt }]}
                onPress={() => setActiveField("drop")}
              >
                <Text style={[styles.fieldToggleText, { color: activeField === "drop" ? "#fff" : colors.text }]}>Select Drop</Text>
              </Pressable>
            </View>

            <View style={[styles.selectionCard, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={[styles.selectionLabel, { color: colors.textMuted }]}>Pickup</Text>
              <TextInput
                placeholder="Tap on map or type manually"
                placeholderTextColor={colors.textMuted}
                value={pickupQuery}
                onFocus={() => {
                  setActiveField("pickup");
                  setShowPickupSuggestions(true);
                  setShowDropSuggestions(false);
                }}
                onChangeText={setPickupQuery}
                style={[styles.selectionInput, { color: colors.text, borderColor: activeField === "pickup" ? colors.primary : colors.border }]}
              />
              {showPickupSuggestions ? (
                <View style={[styles.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {pickupSuggestions.map((location) => (
                    <Pressable key={location.id} style={styles.dropdownItem} onPress={() => applyLocation("pickup", location)}>
                      <Text style={[styles.dropdownText, { color: colors.text }]}>{location.name}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <Text style={[styles.selectionValue, { color: colors.text }]}>{pickup?.name || "No pickup selected yet"}</Text>

              <Text style={[styles.selectionLabel, { color: colors.textMuted, marginTop: 14 }]}>Drop</Text>
              <TextInput
                placeholder="Choose destination manually if needed"
                placeholderTextColor={colors.textMuted}
                value={dropQuery}
                onFocus={() => {
                  setActiveField("drop");
                  setShowDropSuggestions(true);
                  setShowPickupSuggestions(false);
                }}
                onChangeText={setDropQuery}
                style={[styles.selectionInput, { color: colors.text, borderColor: activeField === "drop" ? colors.primary : colors.border }]}
              />
              {showDropSuggestions ? (
                <View style={[styles.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {dropSuggestions.map((location) => (
                    <Pressable key={location.id} style={styles.dropdownItem} onPress={() => applyLocation("drop", location)}>
                      <Text style={[styles.dropdownText, { color: colors.text }]}>{location.name}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <Text style={[styles.selectionValue, { color: colors.text }]}>{drop?.name || "No drop selected yet"}</Text>
            </View>

            {farePreview ? (
              <View style={[styles.fareCard, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.fareHeading, { color: colors.text }]}>Fare preview</Text>
                <Text style={[styles.fareText, { color: colors.textMuted }]}>
                  {farePreview.distance} km campus trip • {formatCurrency(Number(farePreview.fare))}
                </Text>
              </View>
            ) : null}

            <Pressable onPress={findRide}>
              <LinearGradient colors={[colors.primary, colors.primaryDark]} style={styles.findButton}>
                <Ionicons name="car-sport" size={20} color="#fff" />
                <Text style={styles.findButtonText}>Find Ride</Text>
              </LinearGradient>
            </Pressable>
          </>
        ) : (
          <View style={[styles.collapsedSummary, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.collapsedText, { color: colors.text }]}>
              {pickup?.name || "Pickup not set"} to {drop?.name || "Drop not set"}
            </Text>
            <Text style={[styles.mapSubtitle, { color: colors.textMuted }]}>Expand to edit booking details.</Text>
          </View>
        )}

        {activeRide ? (
          <View style={[styles.activeCard, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.activeTitle, { color: colors.text }]}>
              {activeRide.status === "requested" ? "⏳ " : activeRide.status === "accepted" ? "🚗 " : activeRide.status === "ongoing" ? "🛣️ " : "✅ "}
              {statusLabel(activeRide.status)}
            </Text>
            <Text style={[styles.route, { color: colors.text }]}>{activeRide.pickup} to {activeRide.drop}</Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {formatCurrency(activeRide.fare)} • {activeRide.distance} km
              {activeRide.etaMinutes ? ` • ETA ${activeRide.etaMinutes} min` : ""}
            </Text>

            {activeRide.driverId?.userId ? (
              <View style={[styles.driverInfo, { borderColor: colors.border }]}>
                <Text style={[styles.driverName, { color: colors.text }]}>
                  {activeRide.driverId.userId.name} • {activeRide.driverId.vehicleNumber || "Campus vehicle"}
                </Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>Rating {activeRide.driverId.userId.rating} / 5</Text>
                {activeRide.driverId.upiId ? (
                  <>
                    <Text style={[styles.meta, { color: colors.textMuted }]}>UPI ID: {activeRide.driverId.upiId}</Text>
                    <Pressable style={[styles.payButton, { backgroundColor: colors.primary }]} onPress={payDriverWithUpi}>
                      <Ionicons name="card-outline" size={18} color="#fff" />
                      <Text style={styles.payButtonText}>Pay Driver {formatCurrency(activeRide.fare)}</Text>
                    </Pressable>
                  </>
                ) : null}
                {activeRide.driverId.qrCodeUrl ? (
                  <View style={styles.paymentWrap}>
                    <Text style={[styles.paymentTitle, { color: colors.text }]}>Driver Payment QR</Text>
                    <Image source={{ uri: activeRide.driverId.qrCodeUrl }} style={styles.paymentQr} resizeMode="contain" />
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    backgroundColor: colors.primary,
                    width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) as unknown as number,
                  },
                ]}
              />
            </View>

            {(activeRide.status === "requested" || activeRide.status === "accepted") ? (
              <Pressable style={[styles.cancelButton, { backgroundColor: colors.danger }]} onPress={cancelRide}>
                <Text style={styles.cancelButtonText}>Cancel ride</Text>
              </Pressable>
            ) : null}

            {activeRide.status === "completed" && !activeRide.studentRating ? (
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable key={star} onPress={() => rateDriver(star)}>
                    <Ionicons name="star" size={24} color={colors.warning} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        <Link href={"/student/history" as never} style={[styles.historyLink, { color: colors.primary }]}>
          View Ride History
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingTop: 28,
    paddingBottom: 28,
    gap: 18,
  },
  headerCard: {
    borderRadius: 24,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: { fontSize: 24, fontWeight: "900" },
  subtle: { marginTop: 4 },
  mapCard: {
    borderRadius: 28,
    padding: 18,
  },
  mapHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 14,
  },
  mapTitle: {
    fontSize: 22,
    fontWeight: "900",
  },
  mapSubtitle: {
    marginTop: 4,
  },
  modeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },
  modeBadgeText: {
    fontWeight: "800",
    fontSize: 12,
  },
  mapFrame: {
    borderRadius: 24,
    overflow: "hidden",
  },
  bookingCard: {
    borderRadius: 28,
    padding: 18,
  },
  bookingHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: { fontSize: 20, fontWeight: "900" },
  collapsedSummary: {
    marginTop: 14,
    borderRadius: 22,
    padding: 16,
  },
  collapsedText: {
    fontSize: 16,
    fontWeight: "800",
  },
  fieldToggleRow: { flexDirection: "row", gap: 10, marginTop: 14, marginBottom: 14 },
  fieldToggleColumn: { flexDirection: "column" },
  fieldToggle: { flex: 1, borderRadius: 999, paddingVertical: 12, alignItems: "center" },
  fieldToggleText: { fontWeight: "800" },
  selectionCard: { borderRadius: 22, padding: 16 },
  selectionLabel: { fontSize: 12, textTransform: "uppercase", letterSpacing: 1, fontWeight: "700" },
  selectionInput: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  dropdown: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: "700",
  },
  selectionValue: { marginTop: 6, fontWeight: "800", fontSize: 16 },
  fareCard: { marginTop: 14, borderRadius: 22, padding: 16 },
  fareHeading: { fontSize: 16, fontWeight: "800" },
  fareText: { marginTop: 6 },
  findButton: {
    marginTop: 14,
    paddingVertical: 18,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  findButtonText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  activeCard: { marginTop: 16, padding: 18, borderRadius: 24 },
  activeTitle: { fontSize: 20, fontWeight: "900" },
  route: { marginTop: 8, fontSize: 16, fontWeight: "800" },
  meta: { marginTop: 6, fontWeight: "600" },
  driverInfo: { marginTop: 14, paddingTop: 14, borderTopWidth: 1 },
  driverName: { fontWeight: "800" },
  paymentWrap: { marginTop: 12 },
  paymentTitle: { fontWeight: "800", marginBottom: 8 },
  paymentQr: {
    width: "100%",
    height: 180,
    borderRadius: 18,
    backgroundColor: "#fff",
  },
  payButton: {
    marginTop: 12,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  payButtonText: {
    color: "#fff",
    fontWeight: "900",
  },
  progressTrack: { height: 10, borderRadius: 999, marginTop: 16, overflow: "hidden" },
  progressBar: { height: "100%", borderRadius: 999 },
  cancelButton: { marginTop: 16, paddingVertical: 14, borderRadius: 999, alignItems: "center" },
  cancelButtonText: { color: "#fff", fontWeight: "800" },
  historyLink: { marginTop: 16, textAlign: "center", fontWeight: "800" },
  ratingRow: { marginTop: 16, flexDirection: "row", gap: 10 },
});
