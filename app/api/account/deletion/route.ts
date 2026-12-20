import crypto from "node:crypto";
import { z } from "zod";
import { jsonError, jsonOk, readJson, requireAuthenticated, requireMongo, requireRole } from "@/lib/mongo-api";
import AccountDeletionRequest from "@/models/AccountDeletionRequest";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const { user } = await requireAuthenticated(request);
    const admin = new URL(request.url).searchParams.get("manage") === "1";
    if (admin) await requireRole(request, ["admin"]);
    const items = await AccountDeletionRequest.find(admin ? {} : { userId: String(user.id) }).sort({ createdAt: -1 }).lean();
    return jsonOk({ items });
  } catch (error) { return jsonError(error); }
}
export async function POST(request: Request) {
  try {
    await requireMongo();
    const { user } = await requireAuthenticated(request);
    const body = z.object({ confirmed: z.literal(true), reason: z.string().max(2000).optional() }).parse(await readJson(request));
    const id = crypto.createHash("sha256").update(String(user.id) + ":deletion").digest("hex").slice(0, 24);
    const existing = await AccountDeletionRequest.findById(id).lean();
    if (existing && existing.status === "pending") return jsonOk({ id, status: "pending" });
    await AccountDeletionRequest.create({ _id: id, userId: String(user.id), email: user.email, reason: body.reason ?? "", status: "pending", requestedAt: new Date().toISOString() });
    return jsonOk({ id, status: "pending" }, 201);
  } catch (error) { return jsonError(error); }
}
