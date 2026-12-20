import { z } from "zod";
import { auth } from "@/auth";
import { requireMobileUser } from "@/lib/mobile-auth";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import LearningProgress from "@/models/LearningProgress";
import User from "@/models/User";
import WorkspaceRecord from "@/models/WorkspaceRecord";
import {
  buildCourseStructure,
  calculateProgressPercent,
  publicLearningProgress
} from "@/lib/learning-engine";
import { hasActiveCourseAccess } from "@/lib/course-access";
import { courseVideoWatchRequirementSeconds } from "@/lib/course-tracking";
import { issueCertificateCredential } from "@/lib/platform-ledger";
import {
  jsonError,
  jsonOk,
  mongoIdOrSlug,
  readJson,
  requireMongo
} from "@/lib/mongo-api";

const progressSchema = z.object({
  learnerEmail: z.email().optional(),
  lessonKey: z.string().trim().max(80).optional(),
  currentLessonKey: z.string().trim().max(80).optional(),
  action: z
    .enum([
      "viewed",
      "position",
      "played",
      "studied",
      "read",
      "watched",
      "completed",
      "quiz_passed",
      "quiz_failed",
      "assignment_submitted",
      "downloaded"
    ])
    .default("completed"),
  seconds: z.coerce.number().min(0).max(86400).optional(),
  position: z.coerce.number().min(0).max(86400).optional(),
  watchedSeconds: z.coerce.number().min(0).max(86400).optional(),
  duration: z.coerce.number().min(0).max(86400).optional(),
  score: z.coerce.number().min(0).max(100).optional(),
  progressPercent: z.coerce.number().min(0).max(100).optional()
});

const completionActions = new Set([
  "read",
  "watched",
  "completed",
  "quiz_passed",
  "assignment_submitted",
  "downloaded"
]);

function progressNumberMap(value: unknown) {
  if (!value) return {} as Record<string, number>;
  if (value instanceof Map)
    return Object.fromEntries(value.entries()) as Record<string, number>;
  return typeof value === "object" ? (value as Record<string, number>) : {};
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = request.headers.has("authorization") ? { user: await requireMobileUser(request) } : await auth();
    const { courseId } = await params;
    const course = await Course.findOne(mongoIdOrSlug(courseId)).lean();

    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const { searchParams } = new URL(request.url);
    const learnerEmail = String(session?.user?.email ?? "").toLowerCase();

    if (searchParams.get("mine") === "1") {
      if (!session?.user || !learnerEmail)
        return jsonOk({ error: "Authentication required." }, 401);

      const [progress, enrollment] = await Promise.all([
        LearningProgress.findOne({ courseId: course._id, learnerEmail }).lean(),
        Enrollment.findOne({ courseId: course._id, learnerEmail }).lean()
      ]);
      const structure = buildCourseStructure(course);

      return jsonOk({
        course: structure,
        progress: publicLearningProgress(progress, enrollment, structure)
      });
    }

    const role = String(session?.user?.role ?? "").toLowerCase();
    const validatedRoles = Array.isArray(session?.user?.validatedRoles)
      ? session.user.validatedRoles.map((item) => String(item).toLowerCase())
      : [];
    const canViewLearners = Boolean(
      session?.user &&
      (role === "admin" ||
        validatedRoles.includes("admin") ||
        (course.instructorId &&
          session.user.id &&
          String(course.instructorId) === String(session.user.id)))
    );
    if (!canViewLearners) {
      return jsonOk(
        { error: "You do not have permission to view learner records." },
        403
      );
    }

    const items = await Enrollment.find({ courseId: course._id })
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();
    const learningRecords = await LearningProgress.find({
      courseId: course._id
    })
      .select(
        "learnerName learnerEmail progressPercent currentLessonKey completedLessonKeys lastActivityAt status"
      )
      .sort({ lastActivityAt: -1 })
      .limit(50)
      .lean();

    return jsonOk({ items, learningRecords });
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
    const { courseId } = await params;
    const body = progressSchema.parse(await readJson(request));
    const learnerEmail = session?.user?.email ?? body.learnerEmail;

    if (!learnerEmail)
      return jsonOk({ error: "Sign in or provide learner email." }, 401);

    const course = await Course.findOne(mongoIdOrSlug(courseId)).lean();

    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const structure = buildCourseStructure(course);
    const lesson = body.lessonKey
      ? structure.flatLessons.find(
          (item: { key: string }) => item.key === body.lessonKey
        )
      : null;

    if (body.lessonKey && !lesson)
      return jsonOk({ error: "Lesson not found in this course." }, 404);

    const account = session?.user?.id
      ? await User.findById(session.user.id).select("_id name email").lean()
      : await User.findOne({ email: learnerEmail.toLowerCase() })
          .select("_id name email")
          .lean();
    const normalizedEmail = learnerEmail.toLowerCase();
    const [existingProgress, existingEnrollment] = await Promise.all([
      LearningProgress.findOne({
        courseId: course._id,
        learnerEmail: normalizedEmail
      }).lean(),
      Enrollment.findOne({
        courseId: course._id,
        learnerEmail: normalizedEmail
      }).lean()
    ]);
    const isCourseManager =
      String(session?.user?.role ?? "").toLowerCase() === "admin" ||
      (Array.isArray(session?.user?.validatedRoles) &&
        session.user.validatedRoles.some(
          (role) => String(role).toLowerCase() === "admin"
        )) ||
      (course.instructorId &&
        session?.user?.id &&
        String(course.instructorId) === String(session.user.id));
    if (!hasActiveCourseAccess(existingEnrollment) && !isCourseManager) {
      return jsonOk(
        {
          error:
            "Enroll in this course before opening the full learning workspace."
        },
        403
      );
    }
    const completedLessonKeys = new Set(
      existingProgress?.completedLessonKeys ?? []
    );

    if (
      lesson?.type === "quiz" &&
      completionActions.has(body.action) &&
      body.action !== "quiz_passed"
    ) {
      return jsonOk(
        {
          error: "Submit and pass the quiz before this lesson can be completed."
        },
        422
      );
    }

    if (body.action === "quiz_passed") {
      if (lesson?.type !== "quiz") {
        return jsonOk(
          { error: "A passing quiz result can only complete a quiz lesson." },
          422
        );
      }

      const quizAttempt = await WorkspaceRecord.findOne({
        module: "quiz",
        userEmail: normalizedEmail,
        "metadata.courseId": String(course._id),
        "metadata.lessonKey": lesson.key,
        "metadata.score": { $gte: 75 },
        status: "approved"
      })
        .select("_id metadata.score")
        .lean();
      if (!quizAttempt) {
        return jsonOk(
          {
            error:
              "Submit and pass the server-graded quiz before this lesson can be completed."
          },
          422
        );
      }
    }

    if (
      lesson?.type === "assignment" &&
      body.action === "assignment_submitted"
    ) {
      const assignment = await WorkspaceRecord.findOne({
        module: "course-assignment",
        userEmail: normalizedEmail,
        "metadata.courseId": String(course._id),
        "metadata.lessonKey": lesson.key,
        status: "submitted"
      })
        .select("_id")
        .lean();
      if (!assignment) {
        return jsonOk(
          {
            error:
              "Submit and save the assignment response before completing this lesson."
          },
          422
        );
      }
    }

    const existingWatchedSeconds = progressNumberMap(
      existingProgress?.watchedSecondsByLesson
    );
    const previousWatchedSeconds = lesson
      ? Number(existingWatchedSeconds[lesson.key] ?? 0)
      : 0;
    const watchLimit = Math.max(
      1,
      Math.floor(
        Number(body.duration ?? 0) ||
          Number(lesson?.durationMinutes ?? 0) * 60 ||
          86_400
      )
    );
    const nextWatchedSeconds = lesson
      ? Math.max(
          previousWatchedSeconds,
          Math.min(
            watchLimit,
            Math.max(
              Math.floor(Number(body.watchedSeconds ?? 0)),
              Math.floor(Number(body.seconds ?? 0))
            )
          )
        )
      : 0;

    if (lesson && completionActions.has(body.action)) {
      const lessonIndex = structure.flatLessons.findIndex(
        (item: { key: string }) => item.key === lesson.key
      );
      const previousLesson =
        lessonIndex > 0 ? structure.flatLessons[lessonIndex - 1] : null;
      if (previousLesson && !completedLessonKeys.has(previousLesson.key)) {
        return jsonOk(
          { error: "Complete the previous lesson before continuing." },
          422
        );
      }

      if (lesson.type === "video") {
        const requiredSeconds = courseVideoWatchRequirementSeconds({
          measuredDurationSeconds:
            Number(body.duration ?? 0) || lesson.durationSeconds,
          durationMinutes: lesson.durationMinutes
        });
        if (nextWatchedSeconds < requiredSeconds) {
          return jsonOk(
            {
              error: `Watch ${requiredSeconds - nextWatchedSeconds} more seconds before completing this lesson.`
            },
            422
          );
        }
      }

      completedLessonKeys.add(lesson.key);
    }

    const completedKeys = Array.from(completedLessonKeys, (item) =>
      String(item)
    );
    const progressPercent = calculateProgressPercent(structure, completedKeys);
    const requestedCurrentLesson = body.currentLessonKey
      ? structure.flatLessons.find(
          (item: { key: string }) => item.key === body.currentLessonKey
        )
      : null;
    const nextKey =
      requestedCurrentLesson?.key ??
      existingProgress?.currentLessonKey ??
      lesson?.key ??
      structure.flatLessons[0]?.key;
    const now = new Date();
    const learnerName = account?.name ?? session?.user?.name ?? "Learner";
    const setFields: Record<string, unknown> = {
      courseId: course._id,
      userId: account?._id,
      learnerName,
      learnerEmail: normalizedEmail,
      completedLessonKeys: completedKeys,
      currentLessonKey: nextKey,
      progressPercent,
      status: progressPercent >= 100 ? "completed" : "active",
      lastActivityAt: now
    };

    if (lesson && typeof body.position === "number") {
      const safePosition = Math.max(0, Math.floor(body.position));
      setFields[`lessonPositions.${lesson.key}`] = safePosition;
    }

    if (
      lesson &&
      (typeof body.watchedSeconds === "number" ||
        typeof body.seconds === "number")
    ) {
      setFields[`watchedSecondsByLesson.${lesson.key}`] = nextWatchedSeconds;
      existingWatchedSeconds[lesson.key] = nextWatchedSeconds;
    }

    const progress = await LearningProgress.findOneAndUpdate(
      { courseId: course._id, learnerEmail: normalizedEmail },
      {
        $set: setFields,
        ...(lesson && body.action !== "position"
          ? {
              $push: {
                events: {
                  $each: [
                    {
                      lessonKey: lesson.key,
                      lessonTitle: lesson.title,
                      moduleTitle: lesson.moduleTitle,
                      action: body.action,
                      seconds: body.seconds ?? 0,
                      score: body.score,
                      createdAt: now
                    }
                  ],
                  $slice: -80
                }
              }
            }
          : {})
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    );

    const enrollment = await Enrollment.findOneAndUpdate(
      { courseId: course._id, learnerEmail: normalizedEmail },
      {
        courseId: course._id,
        userId: account?._id,
        learnerName,
        learnerEmail: normalizedEmail,
        progressPercent,
        status: progressPercent >= 100 ? "completed" : "active"
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    );

    if (account) {
      await User.findByIdAndUpdate(account._id, {
        $addToSet: { validatedRoles: { $each: ["client", "student"] } }
      });
    }

    let certificate = null;
    if (progressPercent >= 100 && session?.user) {
      certificate = await issueCertificateCredential(session.user, {
        courseSlug: course.slug,
        courseTitle: course.title,
        template: "Professional"
      });
      await LearningProgress.findOneAndUpdate(
        { courseId: course._id, learnerEmail: normalizedEmail },
        {
          certificateIssuedAt: new Date(),
          status: "completed",
          progressPercent: 100
        },
        { returnDocument: "after" }
      );
    }

    return jsonOk({
      enrollment,
      progress: publicLearningProgress(progress, enrollment, structure),
      certificate
    });
  } catch (error) {
    return jsonError(error);
  }
}
