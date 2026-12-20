import { useCurrency } from "../currency";
import { Platform } from "react-native";
import * as SecureStore from "../storage";
import { z } from "zod";

export const API_URL = Platform.OS === "web" && typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname) ? window.location.origin : (process.env.EXPO_PUBLIC_API_URL ?? "https://mrcreativist.ca").replace(/\/$/, "");
const ACCESS_KEY = "mrcreativist.access-token";
const REFRESH_KEY = "mrcreativist.refresh-token";
let sessionGeneration = 0;
let onSessionExpired: (() => void) | undefined;
export function setSessionExpiredHandler(handler: () => void) { onSessionExpired = handler; }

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

async function writeTokens(accessToken: string, refreshToken: string) {
  await Promise.all([SecureStore.setItemAsync(ACCESS_KEY, accessToken), SecureStore.setItemAsync(REFRESH_KEY, refreshToken)]);
}
export async function saveTokens(accessToken: string, refreshToken: string) {
  sessionGeneration += 1;
  pendingRefresh = null;
  await writeTokens(accessToken, refreshToken);
}
export async function clearTokens() { sessionGeneration += 1; pendingRefresh = null; await Promise.all([SecureStore.deleteItemAsync(ACCESS_KEY), SecureStore.deleteItemAsync(REFRESH_KEY)]); }
export async function getAccessToken() { return SecureStore.getItemAsync(ACCESS_KEY); }

let pendingRefresh: Promise<string | null> | null = null;
async function rotateAccessToken(generation: number) {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!refreshToken) return null;
  const response = await fetch(`${API_URL}/api/mobile/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken }) });
  if (generation !== sessionGeneration) return null;
  if (response.status === 401) return null;
  if (!response.ok) throw new ApiError("Could not renew session. Please try again.", response.status);
  const payload = tokenResponseSchema.parse(await response.json());
  if (generation !== sessionGeneration) return null;
  await writeTokens(payload.accessToken, payload.refreshToken);
  return payload.accessToken;
}

function refreshAccessToken() {
  if (!pendingRefresh) {
    const task = rotateAccessToken(sessionGeneration).finally(() => { if (pendingRefresh === task) pendingRefresh = null; });
    pendingRefresh = task;
  }
  return pendingRefresh;
}
export async function apiFetch<T>(path: string, init: RequestInit = {}, authenticated = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const generation = sessionGeneration;
  let originalToken: string | null = null;
  if (authenticated) {
    const token = await getAccessToken();
    originalToken = token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  let response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (authenticated && response.status === 401 && generation === sessionGeneration) {
    const currentToken = await getAccessToken();
    const token = currentToken && currentToken !== originalToken ? currentToken : await refreshAccessToken();
    if (token && generation === sessionGeneration) { headers.set("Authorization", `Bearer ${token}`); response = await fetch(`${API_URL}${path}`, { ...init, headers }); }
  }
  if (authenticated && response.status === 401 && generation === sessionGeneration) { await clearTokens(); onSessionExpired?.(); }
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new ApiError(payload.error ?? "Request failed. Please try again.", response.status);
  return payload as T;
}

export async function login(email: string, password: string) {
  const response = await apiFetch<unknown>("/api/mobile/auth/login", { method: "POST", body: JSON.stringify({ email, password, requestOtp: true, deviceLabel: "MR Creativist mobile" }) });
  if (typeof response === "object" && response !== null && "pendingVerification" in response && response.pendingVerification) return null;
  const payload = tokenResponseSchema.parse(response);
  await saveTokens(payload.accessToken, payload.refreshToken);
  return payload.user;
}

export async function register(input: { name: string; email: string; password: string; referral?: string }) {
  return apiFetch<{ pendingVerification: boolean; message: string }>("/api/mobile/auth/register", { method: "POST", body: JSON.stringify(input) });
}

export async function verifyRegistration(email: string, code: string, purpose: "login" | "register" = "register") {
  const payload = tokenResponseSchema.parse(await apiFetch<unknown>("/api/mobile/auth/verify", { method: "POST", body: JSON.stringify({ email, code, purpose, deviceLabel: "MR Creativist mobile" }) }));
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
  image?: string; images?: string[]; price?: number | string; priceAmount?: number | string; currency?: string; rating?: number;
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

export function catalogPrice(item: CatalogItem) {
  const amount = Number(item.priceAmount ?? item.price);
  if (!Number.isFinite(amount)) return typeof item.price === "string" ? item.price : "";
  const { currency, rate } = useCurrency.getState();
  const original = item.currency === "USD" ? "USD" : "FRW";
  const converted = original === currency ? amount : currency === "FRW" ? amount * rate : amount / rate;
  return `${currency} ${converted.toLocaleString(undefined, { maximumFractionDigits: currency === "FRW" ? 0 : 2 })}`;
}

export function priceInput(value: unknown) {
  return String(value ?? "").replace(/[^0-9.]/g, "");
}
