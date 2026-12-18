import { io } from "socket.io-client";
import apiClient from "@/lib/api-client";

const API_BASE_URL =
  apiClient.defaults.baseURL || "http://localhost:5000/api";

export function createRequestSocket() {
  return io(new URL(API_BASE_URL, window.location.origin).origin, {
    autoConnect: false,
    withCredentials: true,
  });
}
