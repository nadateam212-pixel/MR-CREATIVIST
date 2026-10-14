import { z } from "zod";
import { rotateMobileSession } from "@/lib/mobile-auth";
import { jsonError, jsonOk, readJson } from "@/lib/mongo-api";
const schema = z.object({ refreshToken: z.string().min(20), deviceLabel: z.string().max(120).optional() });
export async function POST(request: Request) { try { const body = schema.parse(await readJson(request)); const session = await rotateMobileSession(body.refreshToken, body.deviceLabel); return session ? jsonOk(session) : jsonOk({ error: "Session expired. Sign in again." }, 401); } catch (error) { return jsonError(error); } }
