import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useEffect, useRef, useState } from "react";
import DriverMapWrapper from "@/components/DriverMapWrapper";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme } from "@/hooks/useTheme";
import { apiService, Ride } from "@/services/api";
import { getSocket } from "@/services/socket";
import { formatCurrency } from "@/utils/format";

type EarningsData = {
  todayEarnings: number;
  totalRides: number;
  qrCodeUrl?: string;
  upiId?: string;
};

export default function DriverHomeScreen() {
  const { user, logout, showToast } = useAuth();
  const { colors } = useAppTheme();
  const [isOnline, setIsOnline] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [incomingRide, setIncomingRide] = useState<Ride | null>(null);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [countdown, setCountdown] = useState(20);
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [upiId, setUpiId] = useState("");
  const pulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    apiService
      .getDriverEarnings()
      .then((data) => {
        setEarnings(data);
        setQrCodeUrl(data.qrCodeUrl || "");
        setUpiId(data.upiId || "");
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0.5, duration: 900, useNativeDriver: false }),
      ])
    ).start();
  }, [pulse]);

  useEffect(() => {
    let watcher: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        return;
      }

      watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 5 },
        async ({ coords }) => {
          const next = { lat: coords.latitude, lng: coords.longitude };
          setLocation(next);
          if (isOnline) {
            await apiService.updateDriverLocation(next.lat, next.lng);
            if (activeRide) {
              getSocket().emit("updateLocation", {
                driverId: user?._id,
                rideId: activeRide._id,
                lat: next.lat,
                lng: next.lng,
              });
            }
          }
        }
      );
    })();

    return () => watcher?.remove();
  }, [activeRide, isOnline, user?._id]);

  useEffect(() => {
    const socket = getSocket();

    function onNewRide(ride: Ride) {
      console.log("NEW RIDE RECEIVED", ride);
      if (!isOnline || activeRide) {
        return;
      }
      setIncomingRide(ride);
      setCountdown(getSecondsLeft(ride.offerExpiresAt, ride.offerTimeoutSeconds || 20));
      showToast("New ride request nearby");
    }

    function onRideTaken({ rideId }: { rideId: string }) {
      if (incomingRide?._id === rideId) {
        setIncomingRide(null);
      }
    }

    function onRideExpired({ rideId }: { rideId: string }) {
      if (incomingRide?._id === rideId) {
        setIncomingRide(null);
      }
    }

    function onRideCancelled({ rideId }: { rideId: string }) {
      if (incomingRide?._id === rideId) {
        setIncomingRide(null);
      }
    }

    socket.on("newRide", onNewRide);
    socket.on("rideTaken", onRideTaken);
    socket.on("rideExpired", onRideExpired);
    socket.on("rideCancelled", onRideCancelled);
    return () => {
      socket.off("newRide", onNewRide);
      socket.off("rideTaken", onRideTaken);
      socket.off("rideExpired", onRideExpired);
      socket.off("rideCancelled", onRideCancelled);
    };
  }, [activeRide, incomingRide?._id, isOnline, showToast]);

  useEffect(() => {
    if (!incomingRide) {
      return;
    }

    const updateCountdown = () => {
      setCountdown(getSecondsLeft(incomingRide.offerExpiresAt, incomingRide.offerTimeoutSeconds || 20));
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [incomingRide]);

  async function toggleOnline() {
    const next = !isOnline;
    try {
      await apiService.toggleDriverStatus(next);
      setIsOnline(next);
      showToast(next ? "You are now online" : "You are offline");
    } catch (error) {
      const message = getPaymentErrorMessage(error);
      showToast(message || "Unable to update online status");
    }
  }

  async function acceptRide() {
    if (!incomingRide) {
      return;
    }
    const ride = await apiService.acceptRide(incomingRide._id);
    setActiveRide(ride);
    setIncomingRide(null);
  }

  async function declineRide() {
    if (!incomingRide) {
      return;
    }

    try {
      await apiService.declineRide(incomingRide._id);
      setIncomingRide(null);
      showToast("Ride moved to the next nearest driver");
    } catch (error) {
      const message = getPaymentErrorMessage(error);
      showToast(message || "Unable to decline this ride right now");
    }
  }

  async function updateStatus(status: "ongoing" | "completed") {
    if (!activeRide) {
      return;
    }
    const ride = await apiService.updateRideStatus(activeRide._id, status);
    if (status === "completed") {
      setActiveRide(null);
      apiService
        .getDriverEarnings()
        .then((data) => {
          setEarnings(data);
          setQrCodeUrl(data.qrCodeUrl || "");
          setUpiId(data.upiId || "");
        })
        .catch(() => undefined);
      showToast("Ride completed successfully");
      return;
    }
    setActiveRide(ride);
  }

  async function saveQrCode() {
    const trimmedUpiId = upiId.trim();
    if (trimmedUpiId && !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(trimmedUpiId)) {
      showToast("Enter a valid UPI ID like name@bank");
      return;
    }

    try {
      const updated = await apiService.updateDriverPaymentDetails({
        qrCodeUrl: qrCodeUrl.trim(),
        upiId: trimmedUpiId,
      });
      setQrCodeUrl(updated.qrCodeUrl || "");
      setUpiId(updated.upiId || "");
      setEarnings((current) => (current ? { ...current, qrCodeUrl: updated.qrCodeUrl || "", upiId: updated.upiId || "" } : current));
      showToast(updated.qrCodeUrl || updated.upiId ? "Payment details saved" : "Payment details removed");
    } catch (error) {
      const message = getPaymentErrorMessage(error);
      console.log("Payment details save failed", error);
      showToast(message || "Unable to save payment details right now");
    }
  }

  async function pickAndUploadQrCode() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast("Please allow photo access to upload your QR");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]?.uri) {
      return;
    }

    try {
      const updated = await apiService.uploadDriverQrCode(result.assets[0].uri);
      setQrCodeUrl(updated.qrCodeUrl || "");
      setEarnings((current) => (current ? { ...current, qrCodeUrl: updated.qrCodeUrl || "" } : current));
      showToast("Payment QR image uploaded");
    } catch {
      showToast("Unable to upload payment QR right now");
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <DriverMapWrapper location={location} />
      <View style={styles.overlay}>
        <View style={[styles.headerCard, { backgroundColor: colors.surface }]}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{user?.name}</Text>
            <Text style={[styles.headerText, { color: colors.textMuted }]}>Campus driver dashboard</Text>
          </View>
          <Pressable onPress={logout}>
            <Ionicons name="log-out-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>

        <View
          style={[
            styles.bottomSheet,
            {
              backgroundColor: isOnline ? colors.surface : colors.surfaceAlt,
              borderColor: isOnline ? colors.primary : colors.border,
            },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <Pressable
              style={[
                styles.onlineToggle,
                {
                  backgroundColor: isOnline ? colors.primary : colors.border,
                },
              ]}
              onPress={toggleOnline}
            >
              <Animated.View style={[styles.toggleThumb, { transform: [{ translateX: isOnline ? 42 : 0 }, { scale: pulse }] }]} />
              <Text style={styles.toggleText}>{isOnline ? "ONLINE" : "OFFLINE"}</Text>
            </Pressable>

            <View style={[styles.statusCard, { backgroundColor: isOnline ? "rgba(26,122,60,0.12)" : colors.surface }]}>
              <Ionicons name={isOnline ? "car-sport" : "moon"} size={24} color={isOnline ? colors.primary : colors.textMuted} />
              <Text style={[styles.statusTitle, { color: colors.text }]}>{isOnline ? "Waiting for rides..." : "Go online to receive rides"}</Text>
              <Text style={[styles.statusText, { color: colors.textMuted }]}>
                {isOnline ? "Stay visible to nearby students around IISER Bhopal." : "Switch on when you are ready to accept campus bookings."}
              </Text>
            </View>

            {earnings ? (
              <View style={[styles.earningsCard, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.earningsTitle, { color: colors.text }]}>Earnings dashboard</Text>
                <Text style={[styles.earningsValue, { color: colors.primary }]}>{formatCurrency(earnings.todayEarnings)}</Text>
                <Text style={[styles.statusText, { color: colors.textMuted }]}>Today • {earnings.totalRides} completed rides total</Text>
              </View>
            ) : null}

            <View style={[styles.qrCard, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={[styles.rideTitle, { color: colors.text }]}>Payment QR</Text>
              <Text style={[styles.statusText, { color: colors.textMuted }]}>
                Add your UPI ID for one-tap payments and upload your QR image as a fallback.
              </Text>
              <TextInput
                value={upiId}
                onChangeText={setUpiId}
                placeholder="yourname@upi"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                style={[styles.qrInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface }]}
              />
              <Pressable style={[styles.pillButton, { backgroundColor: colors.primary }]} onPress={saveQrCode}>
                <Text style={styles.actionText}>Save UPI ID</Text>
              </Pressable>
              <Pressable style={[styles.pillButton, { backgroundColor: colors.primary }]} onPress={pickAndUploadQrCode}>
                <Text style={styles.actionText}>Upload QR Image</Text>
              </Pressable>
              <Text style={[styles.statusText, { color: colors.textMuted }]}>Optional: paste an existing hosted QR image URL below.</Text>
              <TextInput
                value={qrCodeUrl}
                onChangeText={setQrCodeUrl}
                placeholder="https://example.com/my-payment-qr.png"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                style={[styles.qrInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface }]}
              />
              <Pressable style={[styles.pillButton, { backgroundColor: colors.primary }]} onPress={saveQrCode}>
                <Text style={styles.actionText}>Save QR URL</Text>
              </Pressable>
              {qrCodeUrl ? <Image source={{ uri: qrCodeUrl }} style={styles.qrPreview} resizeMode="contain" /> : null}
            </View>

            {incomingRide ? (
              <View style={[styles.rideCard, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.rideTitle, { color: colors.text }]}>Incoming ride</Text>
                <Text style={[styles.route, { color: colors.text }]}>{incomingRide.pickup} to {incomingRide.drop}</Text>
                <Text style={[styles.statusText, { color: colors.textMuted }]}>
                  {formatCurrency(incomingRide.fare)} • {incomingRide.distance} km • {countdown}s left to accept
                </Text>
                <View style={styles.actionRow}>
                  <Pressable style={[styles.acceptButton, { backgroundColor: colors.primary }]} onPress={acceptRide}>
                    <Text style={styles.actionText}>Accept</Text>
                  </Pressable>
                  <Pressable style={[styles.declineButton, { backgroundColor: colors.danger }]} onPress={declineRide}>
                    <Text style={styles.actionText}>Decline</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {activeRide ? (
              <View style={[styles.rideCard, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.rideTitle, { color: colors.text }]}>Active ride</Text>
                <Text style={[styles.route, { color: colors.text }]}>{activeRide.pickup} to {activeRide.drop}</Text>
                <View style={styles.actionRow}>
                  <Pressable style={[styles.pillButton, { backgroundColor: colors.primary }]} onPress={() => updateStatus("ongoing")}>
                    <Text style={styles.actionText}>Start Ride</Text>
                  </Pressable>
                  <Pressable style={[styles.pillButton, { backgroundColor: colors.primaryDark }]} onPress={() => updateStatus("completed")}>
                    <Text style={styles.actionText}>Complete Ride</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}

function getSecondsLeft(offerExpiresAt?: string | null, fallbackSeconds = 20) {
  if (!offerExpiresAt) {
    return fallbackSeconds;
  }

  const remainingMs = new Date(offerExpiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

function getPaymentErrorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) {
    return undefined;
  }

  const data = error.response?.data;
  if (data && typeof data === "object" && "message" in data) {
    return String((data as { message?: string }).message);
  }

  if (typeof data === "string" && data.trim()) {
    const cleaned = data.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return cleaned.slice(0, 120);
  }

  if (error.response?.status) {
    return `Payment save failed with HTTP ${error.response.status}`;
  }

  return error.message;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, padding: 16, justifyContent: "space-between" },
  headerCard: {
    marginTop: 32,
    padding: 18,
    borderRadius: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 24, fontWeight: "900" },
  headerText: { marginTop: 4 },
  bottomSheet: { minHeight: "48%", maxHeight: "64%", borderRadius: 30, padding: 18, borderWidth: 1 },
  onlineToggle: { width: 110, height: 54, borderRadius: 999, justifyContent: "center", paddingHorizontal: 6, marginBottom: 18 },
  toggleThumb: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#fff" },
  toggleText: { position: "absolute", right: 14, color: "#fff", fontWeight: "900", fontSize: 12 },
  statusCard: { padding: 18, borderRadius: 24, marginBottom: 16 },
  statusTitle: { marginTop: 10, fontWeight: "900", fontSize: 18 },
  statusText: { marginTop: 6, lineHeight: 20 },
  earningsCard: { borderRadius: 24, padding: 18, marginBottom: 16 },
  earningsTitle: { fontWeight: "800" },
  earningsValue: { marginTop: 8, fontSize: 30, fontWeight: "900" },
  qrCard: { borderRadius: 24, padding: 18, marginBottom: 16 },
  qrInput: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  qrPreview: {
    marginTop: 14,
    width: "100%",
    height: 180,
    borderRadius: 18,
    backgroundColor: "#fff",
  },
  rideCard: { borderRadius: 24, padding: 18, marginBottom: 16 },
  rideTitle: { fontWeight: "900", fontSize: 20 },
  route: { marginTop: 8, fontWeight: "800", fontSize: 16 },
  actionRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  acceptButton: { flex: 1, paddingVertical: 16, borderRadius: 20, alignItems: "center" },
  declineButton: { flex: 1, paddingVertical: 16, borderRadius: 20, alignItems: "center" },
  pillButton: { flex: 1, paddingVertical: 16, borderRadius: 999, alignItems: "center", marginTop: 12 },
  actionText: { color: "#fff", fontWeight: "900" },
});
