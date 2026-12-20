import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import WorkspaceRecord from "@/models/WorkspaceRecord";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    if (user.role !== "freelancer" && !user.validatedRoles.includes("freelancer")) return jsonOk({ error: "Freelancer role required." }, 403);
    const records = await WorkspaceRecord.find({ userEmail: user.email.toLowerCase(), pathname: /^\/freelancer\/contracts/ }).sort({ updatedAt: -1 }).limit(50).lean();
    return jsonOk({ items: records.map((record) => ({ id: String(record._id), title: record.title, description: record.description, status: record.status, amount: record.amount, currency: record.currency, tags: record.tags ?? [], updatedAt: record.updatedAt })) });
  } catch (error) {
    return jsonError(error);
  }
}
