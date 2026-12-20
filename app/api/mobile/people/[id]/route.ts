import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import { requireMobileUser } from "@/lib/mobile-auth";
import User from "@/models/User";
import Course from "@/models/Course";
import Product from "@/models/Product";
import Gig from "@/models/Gig";
import { databaseMediaUrl } from "@/lib/database-media";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMongo();
    const { id } = await params;
    const viewer = request.headers.has("authorization") ? await requireMobileUser(request) : null;
    const [target, current, courses, products, gigs] = await Promise.all([
      User.findOne({ _id: id, accountStatus: { $ne: "suspended" } }).select("name role profileImage bio location isVerified followers following").lean(),
      viewer ? User.findById(viewer.id).select("following").lean() : null,
      Course.find({ instructorId: id, status: "published" }).select("title slug image").limit(20).lean(),
      Product.find({ sellerId: id, status: "published" }).select("name slug image").limit(20).lean(),
      Gig.find({ ownerId: id, status: "published" }).select("title slug image").limit(20).lean()
    ]);
    if (!target) return jsonOk({ error: "Profile not found." }, 404);
    return jsonOk({
      id: String(target._id), name: target.name, role: target.role, image: target.profileImage, bio: target.bio, location: target.location,
      isVerified: Boolean(target.isVerified),
      followerCount: Array.isArray(target.followers) ? target.followers.length : 0,
      followingCount: Array.isArray(target.following) ? target.following.length : 0,
      isFollowing: (current?.following ?? []).some((id: unknown) => String(id) === String(target._id)),
      posts: [
        ...courses.map((item) => ({ id: String(item._id), title: item.title, slug: item.slug, kind: "course", image: databaseMediaUrl("courses", item) })),
        ...products.map((item) => ({ id: String(item._id), title: item.name, slug: item.slug, kind: "product", image: databaseMediaUrl("products", item) })),
        ...gigs.map((item) => ({ id: String(item._id), title: item.title, slug: item.slug, kind: "gig", image: databaseMediaUrl("gigs", item) }))
      ]
    });
  } catch (error) { return jsonError(error); }
}
