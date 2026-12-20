import { Platform } from "react-native";
import * as NativeStore from "expo-secure-store";

// Browser preview keeps session credentials in tab-scoped storage.
function browserStorage(key: string) {
  return key.includes("token") ? window.sessionStorage : window.localStorage;
}
export async function getItemAsync(key: string): Promise<string | null> {
  return Platform.OS === "web" ? browserStorage(key).getItem(key) : NativeStore.getItemAsync(key);
}
export async function setItemAsync(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") browserStorage(key).setItem(key, value);
  else await NativeStore.setItemAsync(key, value);
}
export async function deleteItemAsync(key: string): Promise<void> {
  if (Platform.OS === "web") browserStorage(key).removeItem(key);
  else await NativeStore.deleteItemAsync(key);
}
