import { createHash, randomBytes } from "node:crypto";
import connectMongoDB from "@/lib/mongodb";
import { normalizeRoles } from "@/lib/account-roles";
import MobileSession from "@/models/MobileSession";
import User from "@/models/User";

const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function token() { return randomBytes(48).toString("base64url"); }
function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }

export function serializeMobileUser(user: Record<string, unknown>) {
  const role = normalizeRoles([user.role], ["client"])[0] ?? "client";
  return { id: String(user._id ?? user.id), email: String(user.email ?? ""), name: String(user.name ?? "MR Creativist user"), ...(user.profileImage ? { image: String(user.profileImage) } : {}), role, validatedRoles: normalizeRoles(Array.isArray(user.validatedRoles) ? user.validatedRoles.map(String) : [], [role]), accountStatus: String(user.accountStatus ?? "active") };
}

export async function issueMobileSession(user: Record<string, unknown>, deviceLabel = "Mobile device") {
  await connectMongoDB();
  const accessToken = token(); const refreshToken = token(); const now = Date.now();
  await MobileSession.create({ userId: String(user._id ?? user.id), accessTokenHash: digest(accessToken), refreshTokenHash: digest(refreshToken), accessExpiresAt: new Date(now + ACCESS_TTL_MS), refreshExpiresAt: new Date(now + REFRESH_TTL_MS), deviceLabel: String(deviceLabel).slice(0, 120), revokedAt: null, lastUsedAt: new Date() });
  return { accessToken, refreshToken, expiresIn: Math.floor(ACCESS_TTL_MS / 1000), user: serializeMobileUser(user) };
}

async function activeSessionBy(field: "accessTokenHash" | "refreshTokenHash", value: string) {
  await connectMongoDB();
  const session = await MobileSession.findOne({ [field]: digest(value) }).lean();
  if (!session || session.revokedAt) return null;
  const expiry = field === "accessTokenHash" ? session.accessExpiresAt : session.refreshExpiresAt;
  if (!expiry || new Date(String(expiry)).getTime() <= Date.now()) return null;
  return session;
}

export async function mobileUserFromRequest(request: Request) {
  const raw = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!raw) return null;
  const session = await activeSessionBy("accessTokenHash", raw);
  if (!session) return null;
  const user = await User.findById(session.userId).select("name email profileImage role validatedRoles accountStatus").lean();
  if (!user || user.accountStatus === "suspended") return null;
  await MobileSession.updateOne({ _id: session._id }, { $set: { lastUsedAt: new Date() } });
  return serializeMobileUser(user);
}

export async function requireMobileUser(request: Request) {
  const user = await mobileUserFromRequest(request);
  if (!user) { const error = new Error("Authentication required.") as Error & { status?: number }; error.status = 401; throw error; }
  return user;
}

export async function rotateMobileSession(refreshToken: string, deviceLabel = "Mobile device") {
  const session = await activeSessionBy("refreshTokenHash", refreshToken);
  if (!session) return null;
  await MobileSession.updateOne({ _id: session._id }, { $set: { revokedAt: new Date() } });
  const user = await User.findById(session.userId).select("name email profileImage role validatedRoles accountStatus").lean();
  if (!user || user.accountStatus === "suspended") return null;
  return issueMobileSession(user, deviceLabel || String(session.deviceLabel ?? "Mobile device"));
}

export async function revokeMobileSession(request: Request) {
  const raw = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!raw) return;
  await connectMongoDB();
  await MobileSession.updateOne({ accessTokenHash: digest(raw) }, { $set: { revokedAt: new Date() } });
}
