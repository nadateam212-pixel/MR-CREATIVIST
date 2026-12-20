import bcrypt from "bcryptjs";
import { z } from "zod";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import { issueMobileSession } from "@/lib/mobile-auth";
import { createAndSendAuthOtp } from "@/lib/auth-otp";
import { envBoolean } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import User from "@/models/User";

const schema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase().trim()),
  password: z.string().min(8),
  deviceLabel: z.string().max(120).optional(),
  requestOtp: z.boolean().optional()
});

export async function POST(request: Request) {
  try {
    await requireMongo();
    const body = schema.parse(await readJson(request));
    if (!rateLimit(`mobile-login:${body.email}`, 8, 15 * 60_000).success) {
      return jsonOk({ error: "Too many sign-in attempts. Try again later." }, 429);
    }
    const user = await User.findOne({ email: body.email }).select("+passwordHash name email profileImage role validatedRoles accountStatus emailVerifiedAt reviewerAccess").lean();
    if (!user?.passwordHash || user.accountStatus === "suspended" || !await bcrypt.compare(body.password, user.passwordHash)) {
      return jsonOk({ error: "Incorrect email or password." }, 401);
    }
    const isPlayReviewer = user.reviewerAccess === true && user.role === "client" && user.email === "play-review-2026@mrcreativist.ca";
    if (body.requestOtp && user.role !== "admin" && !isPlayReviewer && envBoolean("AUTH_REQUIRE_LOGIN_OTP", true)) {
      const delivery = await createAndSendAuthOtp(body.email, "login", { name: user.name, source: "mobile" });
      if (!delivery.delivery.ok) return jsonOk({ error: "The verification email could not be sent. Try again later." }, 503);
      return jsonOk({ pendingVerification: true, message: "Check your email for the sign-in code." });
    }
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() }, $addToSet: { authProviders: "credentials" } });
    return jsonOk(await issueMobileSession(user, body.deviceLabel));
  } catch (error) {
    return jsonError(error);
  }
}
