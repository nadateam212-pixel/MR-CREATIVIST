import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk } from "@/lib/mongo-api";
export async function GET(request: Request) { try { return jsonOk({ user: await requireMobileUser(request) }); } catch (error) { return jsonError(error); } }
