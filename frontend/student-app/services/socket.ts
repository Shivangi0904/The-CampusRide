import Constants from "expo-constants";
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket() {
  if (!socket) {
    socket = io(Constants.expoConfig?.extra?.socketUrl, {
      transports: ["websocket"],
      autoConnect: false,
    });
  }
  return socket;
}
