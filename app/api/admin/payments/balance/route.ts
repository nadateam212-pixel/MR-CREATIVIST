import { auth } from "@/auth";
import { mobileUserFromRequest } from "@/lib/mobile-auth";
import { getAdminIntouchBalance } from "@/lib/platform-ledger";

export async function GET(request: Request) {
  const mobileUser = request.headers.has("authorization") ? await mobileUserFromRequest(request) : null;
  const session = request.headers.has("authorization") ? (mobileUser ? { user: mobileUser } : null) : await auth();
  if (session?.user?.role !== "admin") {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    return Response.json(await getAdminIntouchBalance());
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "IntouchPay balance check failed." },
      { status: 422 }
    );
  }
}
