import { createHash } from "node:crypto";
import { z } from "zod";
import MobileSession from "@/models/MobileSession";
import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import { envBoolean } from "@/lib/env";

function accessHash(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  return createHash("sha256").update(token).digest("hex");
}

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const hash = accessHash(request);
    const now = Date.now();
    const sessions = await MobileSession.find({ userId: user.id }).select("accessTokenHash deviceLabel lastUsedAt refreshExpiresAt revokedAt").sort({ lastUsedAt: -1 }).limit(100).lean();
    return jsonOk({ emailOtpRequired: user.role !== "admin" && envBoolean("AUTH_REQUIRE_LOGIN_OTP", true), items: sessions.filter((session) => !session.revokedAt && new Date(String(session.refreshExpiresAt)).getTime() > now).map((session) => ({
      id: String(session._id), deviceLabel: session.deviceLabel, lastUsedAt: session.lastUsedAt, current: session.accessTokenHash === hash
    })) });
  } catch (error) { return jsonError(error); }
}
export async function DELETE(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const { id } = z.object({ id: z.string().min(1) }).parse(await readJson(request));
    const session = await MobileSession.findOne({ _id: id, userId: user.id }).lean();
    if (!session) return jsonOk({ error: "Session not found." }, 404);
    if (session.accessTokenHash === accessHash(request)) return jsonOk({ error: "Use sign out for this device." }, 422);
    await MobileSession.updateOne({ _id: id, userId: user.id }, { $set: { revokedAt: new Date() } });
    return jsonOk({ ok: true });
  } catch (error) { return jsonError(error); }
}
