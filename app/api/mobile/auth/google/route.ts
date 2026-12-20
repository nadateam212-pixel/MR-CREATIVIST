import crypto from "node:crypto";
import { z } from "zod";
import { auth } from "@/auth";
import { issueMobileSession } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo, readJson } from "@/lib/mongo-api";
import { rateLimit } from "@/lib/rate-limit";
import MobileGoogleRequest from "@/models/MobileGoogleRequest";
import User from "@/models/User";

const hash = (value: string) => crypto.createHash("sha256").update(value).digest("hex");
const requestId = z.string().regex(/^[a-f0-9]{24}$/);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("poll"), id: requestId, secret: z.string().length(64) }),
  z.object({ action: z.literal("approve"), id: requestId })
]);

export async function POST(request: Request) {
  try {
    await requireMongo();
    const body = schema.parse(await readJson(request));
    if (body.action === "start") {
      const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
      if (!rateLimit("mobile-google:" + ip, 10, 300_000).success) return jsonOk({ error: "Too many requests." }, 429);
      const id = crypto.randomBytes(12).toString("hex");
      const secret = crypto.randomBytes(32).toString("hex");
      await MobileGoogleRequest.create({ _id: id, secretHash: hash(secret), expiresAt: Date.now() + 300_000 });
      return jsonOk({ id, secret });
    }
    const record = await MobileGoogleRequest.findById(body.id).lean();
    if (!record || Number(record.expiresAt) < Date.now()) return jsonOk({ error: "Sign-in request expired." }, 410);
    if (body.action === "approve") {
      const session = await auth();
      if (!session?.user?.id) return jsonOk({ error: "Sign in first." }, 401);
      if (record.userId) return jsonOk({ error: "Request already approved." }, 409);
      await MobileGoogleRequest.findByIdAndUpdate(body.id, { $set: { userId: session.user.id } });
      return jsonOk({ approved: true });
    }
    if (hash(body.secret) !== record.secretHash) return jsonOk({ error: "Invalid request." }, 401);
    if (!record.userId) return jsonOk({ pending: true });
    const user = await User.findById(record.userId).lean();
    if (!user || user.accountStatus === "suspended") return jsonOk({ error: "Account unavailable." }, 403);
    await MobileGoogleRequest.findByIdAndDelete(body.id);
    return jsonOk(await issueMobileSession(user, "MR Creativist mobile"));
  } catch (error) { return jsonError(error); }
}
