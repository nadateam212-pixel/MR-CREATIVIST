import * as SecureStore from "expo-secure-store";
import { z } from "zod";

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "https://mrcreativist.ca").replace(/\/$/, "");
const ACCESS_KEY = "mrcreativist.access-token";
const REFRESH_KEY = "mrcreativist.refresh-token";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export const userSchema = z.object({
  id: z.string(), email: z.string(), name: z.string(), image: z.string().optional(),
  role: z.string().default("client"), validatedRoles: z.array(z.string()).default([]),
  accountStatus: z.string().default("active")
});
export type MobileUser = z.infer<typeof userSchema>;

const tokenResponseSchema = z.object({ accessToken: z.string(), refreshToken: z.string(), user: userSchema });

export async function saveTokens(accessToken: string, refreshToken: string) {
  await Promise.all([SecureStore.setItemAsync(ACCESS_KEY, accessToken), SecureStore.setItemAsync(REFRESH_KEY, refreshToken)]);
}
export async function clearTokens() { await Promise.all([SecureStore.deleteItemAsync(ACCESS_KEY), SecureStore.deleteItemAsync(REFRESH_KEY)]); }
export async function getAccessToken() { return SecureStore.getItemAsync(ACCESS_KEY); }

async function refreshAccessToken() {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!refreshToken) return null;
  const response = await fetch(`${API_URL}/api/mobile/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken }) });
  if (!response.ok) { await clearTokens(); return null; }
  const payload = tokenResponseSchema.parse(await response.json());
  await saveTokens(payload.accessToken, payload.refreshToken);
  return payload.accessToken;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, authenticated = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (authenticated) {
    const token = await getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  let response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (authenticated && response.status === 401) {
    const token = await refreshAccessToken();
    if (token) { headers.set("Authorization", `Bearer ${token}`); response = await fetch(`${API_URL}${path}`, { ...init, headers }); }
  }
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new ApiError(payload.error ?? "Request failed. Please try again.", response.status);
  return payload as T;
}

export async function login(email: string, password: string) {
  const payload = tokenResponseSchema.parse(await apiFetch<unknown>("/api/mobile/auth/login", { method: "POST", body: JSON.stringify({ email, password, deviceLabel: "MR Creativist mobile" }) }));
  await saveTokens(payload.accessToken, payload.refreshToken);
  return payload.user;
}

export async function register(input: { name: string; email: string; password: string }) {
  return apiFetch<{ pendingVerification: boolean; message: string }>("/api/mobile/auth/register", { method: "POST", body: JSON.stringify(input) });
}

export async function verifyRegistration(email: string, code: string) {
  const payload = tokenResponseSchema.parse(await apiFetch<unknown>("/api/mobile/auth/verify", { method: "POST", body: JSON.stringify({ email, code, purpose: "register", deviceLabel: "MR Creativist mobile" }) }));
  await saveTokens(payload.accessToken, payload.refreshToken);
  return payload.user;
}

export async function logout() {
  const token = await getAccessToken();
  try { if (token) await apiFetch("/api/mobile/auth/logout", { method: "POST" }, true); } finally { await clearTokens(); }
}

export type CatalogItem = {
  id?: string; _id?: string; slug?: string; title?: string; name?: string; company?: string;
  category?: string; type?: string; description?: string; shortDescription?: string;
  image?: string; images?: string[]; price?: number | string; currency?: string; rating?: number;
  location?: string; status?: string; salary?: string; delivery?: string; stock?: number;
  instructorName?: string; sellerName?: string; skills?: string[]; hourlyRate?: string;
  modules?: CourseModule[]; lessonsCount?: number; enrolledCount?: number; duration?: string;
  tools?: string[]; tags?: string[]; [key: string]: unknown;
};
export type CourseLesson = { title?: string; summary?: string; videoUrl?: string; durationMinutes?: number; durationSeconds?: number; freePreview?: boolean; isPreview?: boolean; resources?: Array<{ title?: string; label?: string; url?: string; type?: string }> };
export type CourseModule = { title?: string; description?: string; lessons?: CourseLesson[] };

export async function collection(path: string) {
  const result = await apiFetch<{ items?: CatalogItem[]; total?: number } | CatalogItem[]>(path);
  return Array.isArray(result) ? result : result.items ?? [];
}
