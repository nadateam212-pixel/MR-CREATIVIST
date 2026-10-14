import { timingSafeEqual } from "node:crypto";
import { reconcileCommerce } from "@/lib/commerce-reconciliation";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const expected = env("DEPLOY_RECONCILE_TOKEN");
  const supplied = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  if (!expected || !supplied) return false;

  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  return (
    expectedBuffer.length === suppliedBuffer.length &&
    timingSafeEqual(expectedBuffer, suppliedBuffer)
  );
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const result = await reconcileCommerce();
  return Response.json(result, { status: result.ok ? 200 : 409 });
}
