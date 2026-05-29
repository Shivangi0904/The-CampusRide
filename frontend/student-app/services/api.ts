import axios from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

const api = axios.create({
  baseURL: Constants.expoConfig?.extra?.apiUrl,
});

export function setAuthToken(token?: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export type AuthPayload = {
  token: string;
  user: {
    _id: string;
    name: string;
    phone: string;
    role: "student" | "driver" | "admin";
    rating: number;
  };
};

export type Ride = {
  _id: string;
  pickup: string;
  drop: string;
  distance: number;
  fare: number;
  etaMinutes?: number | null;
  offerExpiresAt?: string | null;
  offerTimeoutSeconds?: number;
  status: "requested" | "accepted" | "ongoing" | "completed" | "cancelled";
  pickupLocation: { lat: number; lng: number };
  dropLocation: { lat: number; lng: number };
  createdAt: string;
  updatedAt: string;
  studentRating?: number | null;
  driverId?: {
    _id: string;
    vehicleNumber?: string;
    qrCodeUrl?: string;
    upiId?: string;
    userId?: {
      _id: string;
      name: string;
      phone: string;
      rating: number;
    };
  } | null;
};

export const apiService = {
  signup: (payload: Record<string, unknown>) => api.post<AuthPayload>("/users/signup", payload).then((res) => res.data),
  login: (payload: Record<string, unknown>) => api.post<AuthPayload>("/users/login", payload).then((res) => res.data),
  createRide: (payload: Record<string, unknown>) => api.post<Ride>("/rides", payload).then((res) => res.data),
  getMyHistory: () => api.get<Ride[]>("/rides/history/me").then((res) => res.data),
  getRide: (rideId: string) => api.get<Ride>(`/rides/${rideId}`).then((res) => res.data),
  cancelRide: (rideId: string) => api.put<Ride>(`/rides/cancel/${rideId}`).then((res) => res.data),
  acceptRide: (rideId: string) => api.post<Ride>(`/rides/accept/${rideId}`).then((res) => res.data),
  declineRide: (rideId: string) => api.post(`/rides/decline/${rideId}`).then((res) => res.data),
  updateRideStatus: (rideId: string, status: string) =>
    api.put<Ride>(`/rides/status/${rideId}`, { status }).then((res) => res.data),
  rateRide: (rideId: string, rating: number) =>
    api.post(`/rides/rate/${rideId}`, { rating }).then((res) => res.data),
  toggleDriverStatus: (isOnline: boolean) =>
    api.post("/drivers/status", { isOnline }).then((res) => res.data),
  updateDriverLocation: (lat: number, lng: number) =>
    api.post("/drivers/location", { lat, lng }).then((res) => res.data),
  getDriverEarnings: () => api.get("/drivers/earnings/me").then((res) => res.data),
  getDriverProfile: () => api.get("/drivers/me").then((res) => res.data),
  updateDriverQrCode: (qrCodeUrl: string) =>
    api.put("/drivers/qr-code", { qrCodeUrl }).then((res) => res.data),
  updateDriverPaymentDetails: async (payload: { qrCodeUrl: string; upiId: string }) => {
    try {
      return await api.put("/drivers/payment-details", payload).then((res) => res.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return api.put("/drivers/qr-code", payload).then((res) => res.data);
      }
      throw error;
    }
  },
  uploadDriverQrCode: async (imageUri: string) => {
    const filename = imageUri.split("/").pop() || "payment-qr.jpg";
    const extension = filename.split(".").pop()?.toLowerCase();
    const mimeType = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
    const formData = new FormData();

    if (Platform.OS === "web") {
      const imageResponse = await fetch(imageUri);
      const blob = await imageResponse.blob();
      formData.append("qrCode", blob, filename);
    } else {
      formData.append("qrCode", {
        uri: imageUri,
        name: filename,
        type: mimeType,
      } as unknown as Blob);
    }

    return api.post("/drivers/qr-code/upload", formData).then((res) => res.data);
  },
  getAdminOverview: () => api.get("/admin/overview").then((res) => res.data),
};

export default api;
