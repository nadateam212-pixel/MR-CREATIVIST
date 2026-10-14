import bcrypt from "bcryptjs";
import { z } from "zod";
import { createAndSendAuthOtp } from "@/lib/auth-otp";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import User from "@/models/User";

const schema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().transform((v) => v.toLowerCase().trim()), password: z.string().min(8).max(128) });
export async function POST(request: Request) {
  try { await requireMongo(); const body = schema.parse(await readJson(request)); const existing = await User.findOne({ email: body.email }).lean(); if (existing) return jsonOk({ error: "An account with this email already exists." }, 409); await User.create({ name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12), role: "client", validatedRoles: ["client", "student"], accountStatus: "active", emailVerifiedAt: null, authProviders: ["credentials"] }); const delivery = await createAndSendAuthOtp(body.email, "register", { name: body.name, source: "mobile" }); return jsonOk({ pendingVerification: true, message: delivery.delivery.ok ? "Check your email for the verification code." : "Your account was created, but the verification email could not be sent. Request a new code." }, 201); } catch (error) { return jsonError(error); }
}
