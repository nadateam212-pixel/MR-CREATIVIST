import { z } from "zod";
import { resetPasswordWithToken } from "@/lib/password-reset";
import { rateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk, readJson } from "@/lib/mongo-api";
import User from "@/models/User";
import MobileSession from "@/models/MobileSession";

const schema = z.object({ token: z.string().min(20).max(200), password: z.string().min(8).max(128).regex(/[A-Z]/).regex(/[0-9]/) });

export async function POST(request: Request) {
  try {
    const { token, password } = schema.parse(await readJson(request));
    if (!rateLimit(`mobile-reset:${token}`, 5, 60 * 60_000).success) return jsonOk({ error: "Too many reset attempts. Try again later." }, 429);
    const result = await resetPasswordWithToken(token, password);
    if (!result.ok) return jsonOk({ error: result.message ?? "Password reset failed." }, 400);
    const user = await User.findOne({ email: result.email }).select("_id").lean();
    if (user) await MobileSession.updateMany({ userId: String(user._id) }, { $set: { revokedAt: new Date() } });
    return jsonOk({ message: "Password updated. Sign in again." });
  } catch (error) {
    return jsonError(error);
  }
}
