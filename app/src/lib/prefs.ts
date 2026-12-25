import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const LANG_KEY = "mt_lang";

const webGet = (k: string) =>
  typeof localStorage !== "undefined" ? localStorage.getItem(k) : null;
const webSet = (k: string, v: string) => localStorage?.setItem(k, v);

export async function getStoredLang(): Promise<string | null> {
  try {
    if (Platform.OS === "web") return webGet(LANG_KEY);
    return await SecureStore.getItemAsync(LANG_KEY);
  } catch {
    return null;
  }
}

export async function setStoredLang(lang: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      webSet(LANG_KEY, lang);
      return;
    }
    await SecureStore.setItemAsync(LANG_KEY, lang);
  } catch {
    // best-effort; ignore
  }
}
