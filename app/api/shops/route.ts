import ShopProfile from "@/models/ShopProfile";
import { shopProfileSchema } from "@/lib/mongo-validations";
import { jsonError, jsonOk, parsePagination, readJson, requireMongo, requireRole, uniqueSlugFor } from "@/lib/mongo-api";
import { normalizeShopProfile, slugify } from "@/lib/platform-db";
import { revalidatePublicContent } from "@/lib/public-revalidation";
import { studioTrackId } from "@/lib/studio-identity";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const { limit, skip, q } = parsePagination(request);
    const { searchParams } = new URL(request.url);
    const mine = searchParams.get("mine") === "1";
    const includeDrafts = searchParams.get("all") === "1" || mine;
    let session: Awaited<ReturnType<typeof requireRole>> | null = null;

    if (includeDrafts) {
      session = await requireRole(request, ["admin", "seller"]);
    }

    const filter: Record<string, unknown> = { status: { $ne: "archived" } };
    if (includeDrafts && (mine || session?.user.role !== "admin")) {
      filter.ownerId = session?.user.id;
    }

    if (q) {
      const term = new RegExp(q, "i");
      filter.$or = [{ name: term }, { category: term }, { city: term }, { country: term }, { tags: term }];
    }

    const [items, total] = await Promise.all([
      ShopProfile.find(filter)
        .populate("ownerId", "name email phone profileImage isVerified")
        .sort({ isFeatured: -1, rating: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ShopProfile.countDocuments(filter)
    ]);

    return jsonOk({ items: items.map(normalizeShopProfile), total });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireMongo();
    const session = await requireRole(request, ["admin", "seller"]);
    const body = shopProfileSchema.parse(await readJson(request));
    const slug = await uniqueSlugFor(ShopProfile, body.slug ?? slugify(body.name));
    const shop = await ShopProfile.create({
      ...body,
      slug,
      studioId: studioTrackId(session.user),
      ownerId: session.user.id,
      ownerName: session.user.name ?? session.user.email,
      status: session.user.role === "admin" ? body.status : body.status === "draft" ? "draft" : "published",
      isVerified: session.user.role === "admin" ? body.isVerified : false
    });
    revalidatePublicContent("shop", shop.slug);

    return jsonOk(normalizeShopProfile(shop), 201);
  } catch (error) {
    return jsonError(error);
  }
}
