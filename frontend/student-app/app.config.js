export default {
  expo: {
    name: "CampusRide",
    slug: "campusride",
    scheme: "campusride",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    plugins: ["expo-router"],
    experiments: { typedRoutes: true },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api",
      socketUrl: process.env.EXPO_PUBLIC_SOCKET_URL || "http://localhost:5000",
      googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || "",
    },
    android: { package: "com.iiserbhopal.campusride" },
    ios: { bundleIdentifier: "com.iiserbhopal.campusride" },
    web: { bundler: "metro" },
  },
};
