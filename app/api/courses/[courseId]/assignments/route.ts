import { z } from "zod";
import { auth } from "@/auth";
import { requireMobileUser } from "@/lib/mobile-auth";
import { buildCourseStructure } from "@/lib/learning-engine";
import {
  jsonError,
  jsonOk,
  mongoIdOrSlug,
  readJson,
  requireMongo
} from "@/lib/mongo-api";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import WorkspaceRecord from "@/models/WorkspaceRecord";

const assignmentSchema = z.object({
  lessonKey: z.string().trim().min(1).max(80),
  submission: z.string().trim().min(20).max(5_000)
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = request.headers.has("authorization") ? { user: await requireMobileUser(request) } : await auth();
    if (!session?.user?.email)
      return jsonOk({ error: "Authentication required." }, 401);

    const { courseId } = await params;
    const course = await Course.findOne(mongoIdOrSlug(courseId))
      .select("_id slug")
      .lean();
    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const lessonKey = new URL(request.url).searchParams.get("lessonKey") ?? "";
    const submission = await WorkspaceRecord.findOne({
      module: "course-assignment",
      userEmail: session.user.email.toLowerCase(),
      "metadata.courseId": String(course._id),
      "metadata.lessonKey": lessonKey
    })
      .sort({ updatedAt: -1 })
      .lean();

    return jsonOk({ submission });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = request.headers.has("authorization") ? { user: await requireMobileUser(request) } : await auth();
    if (!session?.user?.email)
      return jsonOk({ error: "Authentication required." }, 401);

    const { courseId } = await params;
    const body = assignmentSchema.parse(await readJson(request));
    const course = await Course.findOne(mongoIdOrSlug(courseId)).lean();
    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const structure = buildCourseStructure(course);
    const lesson = structure.flatLessons.find(
      (item: { key: string; type: string }) =>
        item.key === body.lessonKey && item.type === "assignment"
    );
    if (!lesson) return jsonOk({ error: "Assignment lesson not found." }, 404);

    const learnerEmail = session.user.email.toLowerCase();
    const isCourseManager =
      ["admin", "instructor"].includes(
        String(session.user.role ?? "").toLowerCase()
      ) ||
      (course.instructorId &&
        session.user.id &&
        String(course.instructorId) === String(session.user.id));
    const enrollment = await Enrollment.findOne({
      courseId: course._id,
      learnerEmail
    })
      .select("_id")
      .lean();
    if (!enrollment && !isCourseManager) {
      return jsonOk(
        { error: "Enroll in this course before submitting assignments." },
        403
      );
    }

    const now = new Date();
    const submission = await WorkspaceRecord.findOneAndUpdate(
      {
        module: "course-assignment",
        userEmail: learnerEmail,
        "metadata.courseId": String(course._id),
        "metadata.lessonKey": body.lessonKey
      },
      {
        userId: session.user.id,
        userEmail: learnerEmail,
        role: session.user.role,
        pathname: `/courses/${course.slug}`,
        module: "course-assignment",
        action: "submitted",
        title: lesson.title,
        description: body.submission,
        status: "submitted",
        submittedAt: now,
        metadata: {
          courseId: String(course._id),
          courseSlug: course.slug,
          courseTitle: course.title,
          lessonKey: body.lessonKey,
          lessonTitle: lesson.title
        }
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    ).lean();

    return jsonOk(
      {
        submission,
        message: "Assignment submitted and saved for instructor review."
      },
      201
    );
  } catch (error) {
    return jsonError(error);
  }
}
