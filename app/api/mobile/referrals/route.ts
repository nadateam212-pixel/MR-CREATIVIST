import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import { getEarningsReferralView } from "@/lib/earnings-referrals";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    return jsonOk(await getEarningsReferralView({ ...user, accountStatus: user.accountStatus === "active" || user.accountStatus === "suspended" || user.accountStatus === "review" ? user.accountStatus : undefined }));
  } catch (error) { return jsonError(error); }
}
