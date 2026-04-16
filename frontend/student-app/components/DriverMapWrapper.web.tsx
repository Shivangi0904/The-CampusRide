import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";

type Props = {
  location: { lat: number; lng: number } | null;
};

export default function DriverMapWrapper({ location }: Props) {
  return (
    <View style={styles.container}>
      <Svg viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Rect width="100" height="100" fill="#d9f1df" />
        <Circle cx="50" cy="50" r="4" fill="#1a7a3c" />
      </Svg>
      <View style={styles.card}>
        <Text style={styles.title}>Driver live zone</Text>
        <Text style={styles.text}>{location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : "Awaiting GPS fix"}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 28,
    overflow: "hidden",
  },
  card: {
    margin: 16,
    backgroundColor: "rgba(255,255,255,0.88)",
    padding: 16,
    borderRadius: 18,
    alignSelf: "flex-start",
  },
  title: {
    fontWeight: "800",
    color: "#12301d",
  },
  text: {
    marginTop: 6,
    color: "#5c7b67",
  },
});
