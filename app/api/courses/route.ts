import Course from "@/models/Course";
import User from "@/models/User";
import { jsonError, jsonOk, parsePagination, readJson, requireMongo, requireRole, uniqueSlugFor } from "@/lib/mongo-api";
import { normalizeCourse, slugify } from "@/lib/platform-db";
import { courseSchema } from "@/lib/mongo-validations";
import { studioTrackId } from "@/lib/studio-identity";
import { compileCoursePublicationPatch, coursePublicationValidationIssues } from "@/lib/course-publication";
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
      const session = await requireRole(request, ["admin", "instructor"]);
      ownerId = String(session.user.id ?? "");
    }

    const filter: Record<string, unknown> = includeDrafts
      ? { status: { $ne: "archived" } }
      : mine
        ? { status: { $ne: "archived" }, instructorId: ownerId }
        : { status: "published" };

    const category = new URL(request.url).searchParams.get("category");
    if (category) {
      const parts = slugify(category).split("-").filter(Boolean);
      if (parts.length) filter.category = new RegExp("^" + parts.join("[^a-z0-9]+") + "$", "i");
    }

    if (q) {
      const term = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: term }, { category: term }, { instructorName: term }];
    }

    const [items, total] = await Promise.all([
      Course.find(filter)
        .select("title slug level category image price compareAtPrice currency rating enrolledCount likes shareCount commentCount replyCount pricingType duration lessonsCount instructorId instructorName certificate outcomes chapters modules.title tools status isFeatured createdAt updatedAt")
        .populate({ path: "instructorId", select: "name email profileImage isVerified", model: User })
        .sort(searchParams.get("sort") === "popular" ? { isFeatured: -1, enrolledCount: -1, rating: -1, createdAt: -1 } : { isFeatured: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Course.countDocuments(filter)
    ]);

    return jsonOk({ items: items.map((item) => normalizeCourse(item, { includeImage: true })), total });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireMongo();
    const session = await requireRole(request, ["admin", "instructor"]);

    const body = courseSchema.parse(await readJson(request));
    const slug = await uniqueSlugFor(Course, body.slug ?? slugify(body.title));
    const status =
      session.user.role === "admin"
        ? body.status
        : ["draft", "submitted", "published", "unlisted"].includes(body.status)
          ? body.status
          : "submitted";
    const baseCourse = {
      ...body,
      slug,
      studioId: studioTrackId(session.user),
      instructorId: session.user.id,
      instructorName: body.instructorName || session.user.name || session.user.email,
      status
    };
    if (status === "published") {
      const issues = coursePublicationValidationIssues(baseCourse);
      if (issues.length)
        return jsonOk({ error: issues[0], issues }, 422);
    }
    const publicationPatch = compileCoursePublicationPatch(baseCourse, status);
    const course = await Course.create({
      ...baseCourse,
      ...publicationPatch
    });
    revalidatePublicContent("course", course.slug);

    return jsonOk(normalizeCourse(course), 201);
  } catch (error) {
    return jsonError(error);
  }
}
