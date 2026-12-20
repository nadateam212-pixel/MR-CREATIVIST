import bcrypt from "bcryptjs";
import { z } from "zod";
import { createAndSendAuthOtp } from "@/lib/auth-otp";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import { rateLimit } from "@/lib/rate-limit";
import User from "@/models/User";
import ReferralProfile from "@/models/ReferralProfile";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().transform((value) => value.toLowerCase().trim()),
  password: z.string().min(8).max(128),
  referral: z.string().trim().max(100).optional()
});
export async function POST(request: Request) {
  try {
    await requireMongo();
    const body = schema.parse(await readJson(request));
    if (!rateLimit(`mobile-register:${body.email}`, 5, 60 * 60_000).success) return jsonOk({ error: "Too many registration attempts. Try again later." }, 429);
    const existing = await User.findOne({ email: body.email }).select("+passwordHash emailVerifiedAt accountStatus").lean();
    if (existing && (existing.emailVerifiedAt || existing.accountStatus === "suspended" || !existing.passwordHash || !await bcrypt.compare(body.password, existing.passwordHash))) {
      return jsonOk({ error: "An account with this email already exists." }, 409);
    }
    if (!existing) {
      const code = body.referral?.replace(/[^a-z0-9-]/gi, "").toUpperCase();
      const referrer = code ? await ReferralProfile.findOne({ code, status: "active" }).select("userId userEmail code").lean() : null;
      if (code && !referrer) return jsonOk({ error: "Referral code was not found." }, 422);
      await User.create({
        name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12),
        role: "client", validatedRoles: ["client", "student"], accountStatus: "active", emailVerifiedAt: null, authProviders: ["credentials"],
        ...(referrer && referrer.userEmail !== body.email ? { referredByUserId: referrer.userId, referredByEmail: referrer.userEmail, referredByCode: referrer.code, referredAt: new Date() } : {})
      });
    }
    const delivery = await createAndSendAuthOtp(body.email, "register", { name: body.name, source: "mobile" });
    return jsonOk({ pendingVerification: true, message: delivery.delivery.ok ? "Check your email for the verification code." : "Your account was created, but the verification email could not be sent. Request a new code." }, 201);
  } catch (error) { return jsonError(error); }
}
