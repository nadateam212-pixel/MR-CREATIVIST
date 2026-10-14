import JobPost from "@/models/JobPost";
import { jobPostSchema } from "@/lib/mongo-validations";
import { jsonError, jsonOk, parsePagination, readJson, requireAuthenticated, requireMongo, requireRole, uniqueSlugFor } from "@/lib/mongo-api";
import { normalizeJobPost, slugify } from "@/lib/platform-db";
import { revalidatePublicContent } from "@/lib/public-revalidation";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const { limit, skip, q } = parsePagination(request);
    const { searchParams } = new URL(request.url);
    const includeDrafts = searchParams.get("all") === "1";
    const mine = searchParams.get("mine") === "1";
    let ownerId = "";

    if (includeDrafts) {
      await requireRole(request, ["admin"]);
    } else if (mine) {
      const session = await requireAuthenticated(request);
      ownerId = String(session.user.id ?? "");
    }

    const filter: Record<string, unknown> = includeDrafts
      ? { status: { $ne: "archived" } }
      : mine
        ? { status: { $ne: "archived" }, postedById: ownerId }
        : { status: "published" };

    if (q) {
      const term = new RegExp(q, "i");
      filter.$or = [{ title: term }, { companyName: term }, { category: term }, { location: term }, { skills: term }];
    }

    const [items, total] = await Promise.all([
      JobPost.find(filter).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      JobPost.countDocuments(filter)
    ]);

    return jsonOk({ items: items.map(normalizeJobPost), total });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireMongo();
    const session = await requireAuthenticated(request);
    const body = jobPostSchema.parse(await readJson(request));
    if (body.status === "published" && !body.applicationDeadline) {
      return jsonOk({ error: "Final application date is required before publishing." }, 422);
    }
    if (body.status === "published" && !body.howToApply?.trim() && !body.applyUrl && !body.contactEmail) {
      return jsonOk({ error: "Application instructions, an application URL, or a contact email are required before publishing." }, 422);
    }
    const slug = await uniqueSlugFor(JobPost, body.slug ?? slugify(body.title));
    const job = await JobPost.create({
      ...body,
      slug,
      postedById: session.user.id,
      postedByName: session.user.name ?? session.user.email,
      isFeatured: session.user.role === "admin" ? Boolean(body.isFeatured) : false
    });
    revalidatePublicContent("job", job.slug);

    return jsonOk(normalizeJobPost(job), 201);
  } catch (error) {
    return jsonError(error);
  }
}
