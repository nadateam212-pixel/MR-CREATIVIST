import { jsonError, jsonOk, parsePagination, requireMongo } from "@/lib/mongo-api";
import User from "@/models/User";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const { limit, skip, q } = parsePagination(request);
    const role = new URL(request.url).searchParams.get("role");
    if (role !== "seller" && role !== "instructor" && role !== "freelancer" && role !== "consultant") return jsonOk({ error: "Choose a supported creator role." }, 422);
    const filter: Record<string, unknown> = {
      accountStatus: { $ne: "suspended" },
      $or: [{ role }, { validatedRoles: role }]
    };
    if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const [users, total] = await Promise.all([
      User.find(filter).select("name role profileImage bio isVerified").sort({ isVerified: -1, name: 1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter)
    ]);
    return jsonOk({ items: users.map((user) => ({ id: String(user._id), name: user.name, role: user.role, image: user.profileImage, bio: user.bio, isVerified: Boolean(user.isVerified) })), total });
  } catch (error) { return jsonError(error); }
}
