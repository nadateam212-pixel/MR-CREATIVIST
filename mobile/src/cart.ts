import { create } from "zustand";
import * as SecureStore from "./storage";

export type CartItem = { productId: string; quantity: number };
const storageKey = "mrcreativist.cart";

type CartState = {
  items: CartItem[];
  loaded: boolean;
  restore: () => Promise<void>;
  add: (productId: string) => void;
  quantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clearPurchased: (items: CartItem[]) => void;
};
const persist = (items: CartItem[]) => void SecureStore.setItemAsync(storageKey, JSON.stringify(items)).catch(() => undefined);

export const useCart = create<CartState>((set, get) => ({
  items: [], loaded: false,
  restore: async () => {
    if (get().loaded) return;
    try {
      const value: unknown = JSON.parse(await SecureStore.getItemAsync(storageKey) || "[]");
      if (Array.isArray(value)) {
        const items = value.filter((item): item is CartItem => Boolean(item && typeof item.productId === "string" && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99)).slice(0, 25);
        set({ items, loaded: true });
      } else set({ loaded: true });
    } catch { set({ loaded: true }); }
  },
  add: (productId) => set((state) => {
    const found = state.items.find((item) => item.productId === productId);
    const items = found ? state.items.map((item) => item.productId === productId ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item) : [...state.items, { productId, quantity: 1 }].slice(0, 25);
    persist(items); return { items };
  }),
  quantity: (productId, quantity) => set((state) => {
    const items = state.items.map((item) => item.productId === productId ? { ...item, quantity: Math.min(99, Math.max(1, Math.round(quantity))) } : item);
    persist(items); return { items };
  }),
  remove: (productId) => set((state) => {
    const items = state.items.filter((item) => item.productId !== productId);
    persist(items); return { items };
  }),
  clearPurchased: (purchased) => set((state) => {
    const items = state.items.map((item) => ({ ...item, quantity: item.quantity - (purchased.find((entry) => entry.productId === item.productId)?.quantity ?? 0) })).filter((item) => item.quantity > 0);
    persist(items); return { items };
  })
}));
