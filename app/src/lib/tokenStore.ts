import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { TokenStore } from "@meditrack/api-client";

const ACCESS = "mt_access";
const REFRESH = "mt_refresh";

// SecureStore is unavailable on web — fall back to localStorage there.
const webStore = {
  getItem: (k: string) => (typeof localStorage !== "undefined" ? localStorage.getItem(k) : null),
  setItem: (k: string, v: string) => localStorage?.setItem(k, v),
  removeItem: (k: string) => localStorage?.removeItem(k),
};

async function get(key: string): Promise<string | null> {
  if (Platform.OS === "web") return webStore.getItem(key);
  return SecureStore.getItemAsync(key);
}
async function set(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") return void webStore.setItem(key, value);
  await SecureStore.setItemAsync(key, value);
}
async function del(key: string): Promise<void> {
  if (Platform.OS === "web") return void webStore.removeItem(key);
  await SecureStore.deleteItemAsync(key);
}

export const tokenStore: TokenStore = {
  getAccess: () => get(ACCESS),
  getRefresh: () => get(REFRESH),
  set: async ({ accessToken, refreshToken }) => {
    await set(ACCESS, accessToken);
    await set(REFRESH, refreshToken);
  },
  clear: async () => {
    await del(ACCESS);
    await del(REFRESH);
  },
};
