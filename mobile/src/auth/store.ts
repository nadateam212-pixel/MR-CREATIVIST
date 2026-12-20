import { create } from "zustand";
import { apiFetch, ApiError, setSessionExpiredHandler, clearTokens, getAccessToken, login, logout, type MobileUser } from "../api/client";

type AuthState = {
  user: MobileUser | null; ready: boolean; busy: boolean; error: string | null;
  restore: () => Promise<void>; signIn: (email: string, password: string) => Promise<"signed-in" | "otp" | "failed">;
  setUser: (user: MobileUser) => void; signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null, ready: false, busy: false, error: null,
  restore: async () => {
    try {
      if (!await getAccessToken()) return set({ ready: true });
      const payload = await apiFetch<{ user: MobileUser }>("/api/mobile/auth/me", {}, true);
      set({ user: payload.user, ready: true });
    } catch (error) { if (error instanceof ApiError && error.status === 401) await clearTokens(); set({ user: null, ready: true, error: error instanceof Error ? error.message : null }); }
  },
  signIn: async (email, password) => {
    set({ busy: true, error: null });
    try { const user = await login(email, password); if (!user) { set({ busy: false }); return "otp"; } set({ user, busy: false }); return "signed-in"; }
    catch (error) { set({ busy: false, error: error instanceof Error ? error.message : "Sign-in failed." }); return "failed"; }
  },
  setUser: (user) => set({ user, error: null }),
  signOut: async () => { set({ busy: true }); try { await logout(); } finally { set({ user: null, busy: false }); } }
}));

setSessionExpiredHandler(() => useAuthStore.setState({ user: null, error: "Your session expired. Sign in again." }));
