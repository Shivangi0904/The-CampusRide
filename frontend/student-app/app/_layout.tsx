import "react-native-reanimated";
import { Stack, router, usePathname } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Toast } from "@/components/Toast";
import { useAppTheme } from "@/hooks/useTheme";

function RouteGuard() {
  const { user, loading, toast } = useAuth();
  const pathname = usePathname();
  const { colors, scheme } = useAppTheme();

  useEffect(() => {
    if (loading) {
      return;
    }

    const inAuth = pathname === "/login" || pathname === "/signup" || pathname.startsWith("/(auth)");
    if (!user && !inAuth) {
      router.replace("/login");
      return;
    }

    if (user && inAuth) {
      if (user.role === "student") {
        router.replace("/student/home" as never);
      } else if (user.role === "driver") {
        router.replace("/driver/home" as never);
      } else {
        router.replace("/admin/dashboard" as never);
      }
      return;
    }

    if (user?.role === "student" && pathname.startsWith("/driver")) {
      router.replace("/student/home" as never);
      return;
    }

    if (user?.role === "driver" && pathname.startsWith("/student")) {
      router.replace("/driver/home" as never);
      return;
    }

    if (user?.role !== "admin" && pathname.startsWith("/admin")) {
      router.replace((user?.role === "driver" ? "/driver/home" : "/student/home") as never);
    }
  }, [loading, pathname, user]);

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {toast ? <Toast message={toast} /> : null}
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RouteGuard />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
