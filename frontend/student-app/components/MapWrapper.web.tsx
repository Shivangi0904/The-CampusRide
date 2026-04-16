import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { CampusLocation, campusLocations } from "@/constants/campus";

const campusLayout = require("@/assets/campus-layout.png");

type Props = {
  pickup?: CampusLocation | null;
  drop?: CampusLocation | null;
  activeField?: "pickup" | "drop";
  onSelectLocation: (location: CampusLocation) => void;
};

export default function MapWrapper({ pickup, drop, activeField = "pickup", onSelectLocation }: Props) {
  return (
    <View style={styles.container}>
      <Image source={campusLayout} style={styles.mapImage} resizeMode="contain" />
      <View style={styles.pinLayer}>
        {campusLocations.map((location) => (
          <Pressable
            key={location.id}
            style={[
              styles.pinWrap,
              {
                left: `${location.x}%`,
                top: `${location.y}%`,
              },
            ]}
            onPress={() => onSelectLocation(location)}
          >
            <View
              style={[
                styles.pin,
                pickup?.id === location.id ? styles.pickupPin : null,
                drop?.id === location.id ? styles.dropPin : null,
              ]}
            />
            <View
              style={[
                styles.label,
                pickup?.id === location.id ? styles.pickupLabel : null,
                drop?.id === location.id ? styles.dropLabel : null,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.labelText,
                  pickup?.id === location.id || drop?.id === location.id ? styles.activeLabelText : null,
                ]}
              >
                {location.name}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
      <View style={styles.helper}>
        <Text style={styles.helperText}>Selecting: {activeField === "pickup" ? "Pickup" : "Drop"}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#eef8ee",
  },
  mapImage: {
    width: "100%",
    height: "100%",
  },
  pinLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  pinWrap: {
    position: "absolute",
    transform: [{ translateX: -11 }, { translateY: -26 }],
    alignItems: "center",
    maxWidth: 128,
  },
  pin: {
    width: 18,
    height: 18,
    borderRadius: 999,
    backgroundColor: "#1a7a3c",
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  pickupPin: {
    backgroundColor: "#2563eb",
  },
  dropPin: {
    backgroundColor: "#dc2626",
  },
  label: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(26,122,60,0.18)",
  },
  pickupLabel: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  dropLabel: {
    backgroundColor: "#dc2626",
    borderColor: "#dc2626",
  },
  labelText: {
    color: "#12301d",
    fontWeight: "700",
    fontSize: 10,
  },
  activeLabelText: {
    color: "#fff",
  },
  helper: {
    position: "absolute",
    right: 16,
    bottom: 16,
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  helperText: {
    color: "#12301d",
    fontWeight: "800",
    fontSize: 12,
  },
});
