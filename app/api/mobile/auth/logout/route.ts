import { revokeMobileSession } from "@/lib/mobile-auth";
import { jsonError, jsonOk } from "@/lib/mongo-api";
export async function POST(request: Request) { try { await revokeMobileSession(request); return jsonOk({ ok: true }); } catch (error) { return jsonError(error); } }
