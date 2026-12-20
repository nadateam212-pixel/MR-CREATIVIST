import { auth } from "@/auth";
import { mobileUserFromRequest } from "@/lib/mobile-auth";
import { friendlyMongoError } from "@/lib/mongodb";
import { sendAdminPayment } from "@/lib/platform-ledger";
import { parseJson } from "@/lib/resource-api";

export async function POST(request: Request) {
  const mobileUser = request.headers.has("authorization") ? await mobileUserFromRequest(request) : null;
  const session = request.headers.has("authorization") ? (mobileUser ? { user: mobileUser } : null) : await auth();
  if (session?.user?.role !== "admin") {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const transaction = await sendAdminPayment(session.user, await parseJson(request));
    return Response.json({ transaction }, { status: 201 });
  } catch (error) {
    return Response.json({ error: friendlyMongoError(error), degraded: true }, { status: 422 });
  }
}
