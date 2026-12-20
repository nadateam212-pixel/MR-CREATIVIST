import { auth } from "@/auth";
import { requireMobileUser } from "@/lib/mobile-auth";
import Enrollment from "@/models/Enrollment";
import { saveCourseEnrollment } from "@/lib/enrollment-service";
import { enrollmentSchema } from "@/lib/mongo-validations";
import {
  jsonError,
  jsonOk,
  parsePagination,
  readJson,
  requireMongo
} from "@/lib/mongo-api";
import Course from "@/models/Course";
import { mongoIdOrSlug } from "@/lib/mongo-api";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const session = request.headers.has("authorization") ? { user: await requireMobileUser(request) } : await auth();
    if (!session?.user?.email) {
      return jsonOk({ error: "Authentication required." }, 401);
    }
    const { limit, skip } = parsePagination(request);
    const courseId = new URL(request.url).searchParams.get("courseId");
    const course = courseId
      ? await Course.findOne(mongoIdOrSlug(courseId)).select("_id").lean()
      : null;
    const filter = {
      learnerEmail: session.user.email.toLowerCase(),
      status: { $in: ["active", "completed"] },
      ...(course?._id ? { courseId: course._id } : {})
    };
    const [items, total] = await Promise.all([
      Enrollment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Enrollment.countDocuments(filter)
    ]);

    return jsonOk({
      items,
      total,
      item: courseId ? (items[0] ?? null) : undefined
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireMongo();
    const session = request.headers.has("authorization") ? { user: await requireMobileUser(request) } : await auth();
    if (!session?.user?.email) {
      return jsonOk({ error: "Authentication required." }, 401);
    }
    const rawBody = await readJson(request);
    const body = enrollmentSchema.parse({
      learnerName: session?.user?.name ?? rawBody.learnerName,
      learnerEmail: session?.user?.email ?? rawBody.learnerEmail,
      ...rawBody
    });
    const result = await saveCourseEnrollment({
      courseId: body.courseId,
      enrollment: body,
      session
    });

    if (!result.course) return jsonOk({ error: "Course not found." }, 404);

    return jsonOk(
      {
        item: result.enrollment,
        created: result.created,
        message: result.created
          ? "Enrollment saved."
          : "Enrollment already active."
      },
      result.created ? 201 : 200
    );
  } catch (error) {
    return jsonError(error);
  }
}
