import { create } from "zustand";
import { apiFetch, clearTokens, getAccessToken, login, logout, type MobileUser } from "../api/client";

type AuthState = {
  user: MobileUser | null; ready: boolean; busy: boolean; error: string | null;
  restore: () => Promise<void>; signIn: (email: string, password: string) => Promise<boolean>;
  setUser: (user: MobileUser) => void; signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null, ready: false, busy: false, error: null,
  restore: async () => {
    try {
      if (!await getAccessToken()) return set({ ready: true });
      const payload = await apiFetch<{ user: MobileUser }>("/api/mobile/auth/me", {}, true);
      set({ user: payload.user, ready: true });
    } catch { await clearTokens(); set({ user: null, ready: true }); }
  },
  signIn: async (email, password) => {
    set({ busy: true, error: null });
    try { const user = await login(email, password); set({ user, busy: false }); return true; }
    catch (error) { set({ busy: false, error: error instanceof Error ? error.message : "Sign-in failed." }); return false; }
  },
  setUser: (user) => set({ user, error: null }),
  signOut: async () => { set({ busy: true }); await logout(); set({ user: null, busy: false }); }
}));
