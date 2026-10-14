import bcrypt from "bcryptjs";
import { z } from "zod";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import { issueMobileSession } from "@/lib/mobile-auth";
import User from "@/models/User";

const schema = z.object({ email: z.string().email().transform((v) => v.toLowerCase().trim()), password: z.string().min(8), deviceLabel: z.string().max(120).optional() });
export async function POST(request: Request) {
  try { await requireMongo(); const body = schema.parse(await readJson(request)); const user = await User.findOne({ email: body.email }).select("+passwordHash name email profileImage role validatedRoles accountStatus").lean(); if (!user?.passwordHash || user.accountStatus === "suspended" || !await bcrypt.compare(body.password, user.passwordHash)) return jsonOk({ error: "Incorrect email or password." }, 401); await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() }, $addToSet: { authProviders: "credentials" } }); return jsonOk(await issueMobileSession(user, body.deviceLabel)); } catch (error) { return jsonError(error); }
}
