import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** Stockage de la session : SecureStore sur téléphone, localStorage (AsyncStorage) sur le web. */
const KEY = "mutuelle.session";

export async function saveSession(value: string): Promise<void> {
  if (Platform.OS === "web") return AsyncStorage.setItem(KEY, value);
  return SecureStore.setItemAsync(KEY, value);
}

export async function loadSession(): Promise<string | null> {
  if (Platform.OS === "web") return AsyncStorage.getItem(KEY);
  return SecureStore.getItemAsync(KEY);
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === "web") return AsyncStorage.removeItem(KEY);
  return SecureStore.deleteItemAsync(KEY);
}
