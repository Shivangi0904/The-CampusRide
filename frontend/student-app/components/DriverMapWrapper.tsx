import MapView, { Marker } from "react-native-maps";
import { StyleSheet } from "react-native";

type Props = {
  location: { lat: number; lng: number } | null;
};

export default function DriverMapWrapper({ location }: Props) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={{
        latitude: location?.lat || 23.2847,
        longitude: location?.lng || 77.2766,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      }}
      region={
        location
          ? {
              latitude: location.lat,
              longitude: location.lng,
              latitudeDelta: 0.008,
              longitudeDelta: 0.008,
            }
          : undefined
      }
    >
      {location ? <Marker coordinate={{ latitude: location.lat, longitude: location.lng }} title="You" pinColor="#1a7a3c" /> : null}
    </MapView>
  );
}
