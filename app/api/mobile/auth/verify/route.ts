import { z } from "zod";
import { verifyAuthOtp } from "@/lib/auth-otp";
import { issueMobileSession } from "@/lib/mobile-auth";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import User from "@/models/User";

const schema = z.object({ email: z.string().email().transform((v) => v.toLowerCase().trim()), code: z.string().trim().min(4).max(12), purpose: z.enum(["register", "login"]), deviceLabel: z.string().max(120).optional() });
export async function POST(request: Request) { try { await requireMongo(); const body = schema.parse(await readJson(request)); const verified = await verifyAuthOtp(body.email, body.purpose, body.code); if (!verified.ok) return jsonOk({ error: verified.message ?? "Invalid or expired verification code." }, 400); const user = await User.findOneAndUpdate({ email: body.email }, { $set: { emailVerifiedAt: new Date(), lastLoginAt: new Date() } }, { returnDocument: "after" }).lean(); if (!user || user.accountStatus === "suspended") return jsonOk({ error: "Account unavailable." }, 403); return jsonOk(await issueMobileSession(user, body.deviceLabel)); } catch (error) { return jsonError(error); } }
