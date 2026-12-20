import { requireAuthenticated } from "@/lib/mongo-api";
import { friendlyMongoError, isMongoConnectionError } from "@/lib/mongodb";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import {
  getWalletSnapshot,
  handleWalletAction,
  refreshPendingIntouchTransactions
} from "@/lib/platform-ledger";
import { parseJson } from "@/lib/resource-api";

export async function GET(request: Request) {
  try {
    const session = await requireAuthenticated(request);
    const shouldSync =
      new URL(request.url).searchParams.get("sync") === "intouch";
    const syncResult = shouldSync
      ? await refreshPendingIntouchTransactions(session.user)
      : undefined;
    const snapshot = await getWalletSnapshot(session.user);

    return Response.json({ ...snapshot, syncResult });
  } catch (error) {
    return Response.json(
      { error: publicPaymentErrorMessage(error, friendlyMongoError(error)), degraded: true },
      { status: (error as { status?: number })?.status === 401 ? 401 : 503 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuthenticated(request);
    const body = await parseJson(request);
    return Response.json(await handleWalletAction(session.user, body), { status: 201 });
  } catch (error) {
    return Response.json(
      {
        error: publicPaymentErrorMessage(error, friendlyMongoError(error)),
        degraded: isMongoConnectionError(error)
      },
      { status: (error as { status?: number })?.status === 401 ? 401 : 422 }
    );
  }
}
