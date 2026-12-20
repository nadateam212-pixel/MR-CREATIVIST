import { create } from "zustand";
import * as storage from "./storage";

export type Currency = "FRW" | "USD";
export const useCurrency = create<{ currency: Currency; rate: number; setCurrency: (currency: Currency) => void }>((set) => ({
  currency: "FRW", rate: 1463,
  setCurrency: (currency) => { set({ currency }); void storage.setItemAsync("mrc.currency", currency).catch(() => undefined); }
}));
export async function restoreCurrency() {
  const currency = await storage.getItemAsync("mrc.currency");
  if (currency === "FRW" || currency === "USD") useCurrency.setState({ currency });
}
