import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router } from "expo-router";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { apiService, AuthPayload, Ride, setAuthToken } from "@/services/api";
import { getSocket } from "@/services/socket";

type User = AuthPayload["user"];

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  toast: string | null;
  activeRide: Ride | null;
  setActiveRide: (ride: Ride | null) => void;
  dismissToast: () => void;
  login: (payload: { phone: string; password: string; role: "student" | "driver" | "admin" }) => Promise<void>;
  signup: (payload: { name: string; phone: string; password: string; role: "student" | "driver"; vehicleNumber?: string }) => Promise<void>;
  logout: () => Promise<void>;
  showToast: (message: string) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STORAGE_KEY = "campusride_session";
const WELCOME_KEY = "campusride_welcome_seen";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);

  useEffect(() => {
    (async () => {
      const session = await AsyncStorage.getItem(STORAGE_KEY);
      if (session) {
        const parsed = JSON.parse(session) as { token: string; user: User };
        setUser(parsed.user);
        setToken(parsed.token);
        setAuthToken(parsed.token);
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!user) {
      socket.disconnect();
      return;
    }

    socket.connect();
    if (user.role === "student") {
      socket.emit("joinStudent", user._id);
    }
    if (user.role === "driver") {
      socket.emit("joinDriver", user._id);
    }

    socket.on("rideAccepted", (ride: Ride) => {
      setActiveRide(ride);
      setToast(`Ride accepted by ${ride.driverId?.userId?.name || "driver"}`);
    });
    socket.on("rideStatusUpdated", ({ status }: { status: Ride["status"] }) => {
      setActiveRide((current) => (current ? { ...current, status } : current));
      setToast(`Ride status updated: ${status}`);
    });

    return () => {
      socket.off("rideAccepted");
      socket.off("rideStatusUpdated");
    };
  }, [user]);

  async function persistSession(payload: AuthPayload) {
    setUser(payload.user);
    setToken(payload.token);
    setAuthToken(payload.token);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }

  async function login(payload: { phone: string; password: string; role: "student" | "driver" | "admin" }) {
    try {
      const data = await apiService.login(payload);
      await persistSession(data);
      showToast(`Welcome back, ${data.user.name}`);
      routeToRole(data.user.role);
    } catch (error) {
      showToast(getErrorMessage(error));
    }
  }

  async function signup(payload: { name: string; phone: string; password: string; role: "student" | "driver"; vehicleNumber?: string }) {
    try {
      const data = await apiService.signup(payload);
      await persistSession(data);
      showToast(`Welcome to CampusRide, ${data.user.name}`);
      routeToRole(data.user.role);
    } catch (error) {
      showToast(getErrorMessage(error));
    }
  }

  async function logout() {
    const socket = getSocket();
    if (user?.role === "driver") {
      socket.emit("goOffline", user._id);
    }
    socket.disconnect();
    setUser(null);
    setToken(null);
    setActiveRide(null);
    setAuthToken(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
    router.replace("/login");
  }

  function routeToRole(role: User["role"]) {
    if (role === "student") {
      router.replace("/student/home" as never);
    } else if (role === "driver") {
      router.replace("/driver/home" as never);
    } else {
      router.replace("/admin/dashboard" as never);
    }
  }

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2800);
  }

  function dismissToast() {
    setToast(null);
  }

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      toast,
      activeRide,
      setActiveRide,
      dismissToast,
      login,
      signup,
      logout,
      showToast,
    }),
    [user, token, loading, toast, activeRide]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as { message?: string } | undefined)?.message || "Request failed. Please try again.";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export async function shouldShowWelcomeModal() {
  const seen = await AsyncStorage.getItem(WELCOME_KEY);
  if (seen) {
    return false;
  }
  await AsyncStorage.setItem(WELCOME_KEY, "true");
  return true;
}
