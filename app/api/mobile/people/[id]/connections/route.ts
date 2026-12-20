import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import User from "@/models/User";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMongo();
    const { id } = await params;
    const search = new URL(request.url).searchParams;
    const kind = search.get("kind") === "following" ? "following" : "followers";
    const page = Math.max(1, Math.min(1000, Number.parseInt(search.get("page") ?? "1", 10) || 1));
    const target = await User.findOne({ _id: id, accountStatus: { $ne: "suspended" } }).select("followers following").lean();
    if (!target) return jsonOk({ error: "Profile not found." }, 404);
    const ids = Array.isArray(target[kind]) ? target[kind] : [];
    if (!ids.length) return jsonOk({ items: [], total: 0 });
    const filter = { _id: { $in: ids }, accountStatus: { $ne: "suspended" } };
    const [items, total] = await Promise.all([
      User.find(filter).select("name role profileImage isVerified").sort({ name: 1 }).skip((page - 1) * 24).limit(24).lean(),
      User.countDocuments(filter)
    ]);
    return jsonOk({ items: items.map((item) => ({ id: String(item._id), name: item.name, role: item.role, image: item.profileImage, isVerified: Boolean(item.isVerified) })), total });
  } catch (error) { return jsonError(error); }
}
