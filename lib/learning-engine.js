import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import LearningProgress from "@/models/LearningProgress";
import { hasActiveCourseAccess } from "@/lib/course-access";
import { normalizeCourseImage } from "@/lib/course-media";
import { connectMongoDB, friendlyMongoError, isMongoConnectionError } from "@/lib/mongodb";
import { mongoIdOrSlug } from "@/lib/mongo-api";

function cleanJson(doc) {
  const value = typeof doc?.toObject === "function" ? doc.toObject({ virtuals: true }) : doc;

  return JSON.parse(JSON.stringify(value));
}

function normalizeResources(resources) {
  return Array.isArray(resources)
    ? resources
        .filter((resource) => resource?.label || resource?.url)
        .map((resource, index) => ({
          label: resource.label ?? resource.title ?? `Resource ${index + 1}`,
          title: resource.title ?? resource.label ?? `Resource ${index + 1}`,
          type: resource.type ?? "File",
          url: resource.url ?? "#",
          accessRule: resource.accessRule ?? "enrolled",
          downloadable: resource.downloadable !== false
        }))
    : [];
}

function toIsoString(value) {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function publicLearningEvents(events = []) {
  return events
    .slice(-20)
    .reverse()
    .map((event) => ({
      lessonKey: event?.lessonKey ? String(event.lessonKey) : undefined,
      lessonTitle: event?.lessonTitle ? String(event.lessonTitle) : undefined,
      moduleTitle: event?.moduleTitle ? String(event.moduleTitle) : undefined,
      action: event?.action ? String(event.action) : "viewed",
      seconds: typeof event?.seconds === "number" ? event.seconds : 0,
      score: typeof event?.score === "number" ? event.score : undefined,
      createdAt: toIsoString(event?.createdAt) ?? undefined
    }));
}

function publicQuizAttempts(events = []) {
  const attempts = {};

  for (const event of events) {
    const lessonKey = event?.lessonKey ? String(event.lessonKey) : "";
    if (!lessonKey || !["quiz_passed", "quiz_failed"].includes(String(event?.action ?? ""))) continue;

    attempts[lessonKey] = {
      score: typeof event?.score === "number" ? event.score : 0,
      passed: event.action === "quiz_passed",
      at: toIsoString(event.createdAt) ?? undefined
    };
  }

  return attempts;
}

function studySecondsByLesson(events = []) {
  const totals = {};

  for (const event of events) {
    const lessonKey = event?.lessonKey ? String(event.lessonKey) : "";
    const seconds = Math.max(0, Number(event?.seconds ?? 0));

    if (!lessonKey || !seconds) continue;
    totals[lessonKey] = Math.min(7 * 24 * 60 * 60, (totals[lessonKey] ?? 0) + seconds);
  }

  return totals;
}

function numberMapFrom(value) {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value.entries());
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, Math.max(0, Number(item ?? 0))])
    );
  }

  return {};
}

export function requiredModuleSeconds(courseModule) {
  const minutes = (courseModule?.lessons ?? []).reduce((total, lesson) => total + Number(lesson.durationMinutes ?? 0), 0);

  return Math.max(0, Math.round(minutes * 60));
}

export function moduleStudySeconds(course, moduleKey, lessonSeconds = {}) {
  const courseModule = course.modules?.find((item) => item.key === moduleKey);

  if (!courseModule) return 0;

  return courseModule.lessons.reduce((total, lesson) => total + Number(lessonSeconds[lesson.key] ?? 0), 0);
}

export function moduleCompletionReady(course, courseModule, completedLessonKeys = [], lessonSeconds = {}) {
  const completed = new Set(completedLessonKeys);
  const lessonsComplete =
    Boolean(courseModule?.lessons?.length) && courseModule.lessons.every((lesson) => completed.has(lesson.key));
  const requiredSeconds = requiredModuleSeconds(courseModule);
  const studiedSeconds = moduleStudySeconds(course, courseModule.key, lessonSeconds);

  return {
    lessonsComplete,
    requiredSeconds,
    studiedSeconds,
    timeComplete: studiedSeconds >= requiredSeconds,
    // Study time is reported for analytics only. Completing the lessons is
    // sufficient for progress and certificate readiness.
    ready: lessonsComplete
  };
}

function normalizeLesson(rawLesson, moduleIndex, lessonIndex, moduleTitle, course) {
  const type = rawLesson?.type ?? "article";
  const title = rawLesson?.title ?? `Lesson ${lessonIndex + 1}: ${moduleTitle}`;

  return {
    key: `m${moduleIndex + 1}-l${lessonIndex + 1}`,
    title,
    type,
    durationMinutes: Number(rawLesson?.durationMinutes ?? (type === "quiz" ? 15 : 25 + lessonIndex * 5)),
    durationSeconds: Number(rawLesson?.durationSeconds ?? 0),
    videoUrl: rawLesson?.videoUrl ?? (type === "video" && moduleIndex === 0 && lessonIndex === 0 ? course.trailerUrl || "" : ""),
    imageUrl: rawLesson?.imageUrl ?? "",
    quizQuestions: Array.isArray(rawLesson?.quizQuestions)
      ? rawLesson.quizQuestions
          .filter((question) => question?.question && Array.isArray(question?.options) && question.options.length >= 2)
          .map((question, index) => ({
            id: question.id || `${moduleIndex + 1}-${lessonIndex + 1}-${index + 1}`,
            question: question.question,
            options: question.options,
            correctIndex: Number(question.correctIndex ?? 0),
            explanation: question.explanation ?? ""
          }))
      : [],
    resources: normalizeResources(rawLesson?.resources),
    isPreview: Boolean(rawLesson?.isPreview || rawLesson?.freePreview),
    previewStartSeconds: Number(rawLesson?.previewStartSeconds ?? 0),
    previewEndSeconds: Number(
      rawLesson?.previewEndSeconds ?? course.defaultPreviewDuration ?? 90
    ),
    summary:
      rawLesson?.summary ??
      `Complete this ${type} lesson to continue ${course.title}. Your activity is saved to your learning record.`
  };
}

export function buildCourseStructure(rawCourse) {
  const course = cleanJson(rawCourse);
  const instructorRecord =
    course.instructorId && typeof course.instructorId === "object"
      ? course.instructorId
      : null;
  const sourceModules = Array.isArray(course.modules) ? course.modules : [];
  const chapterModules =
    sourceModules.length > 0
      ? sourceModules
      : Array.isArray(course.chapters)
        ? course.chapters.filter(Boolean).map((title) => ({ title, lessons: [] }))
        : [];
  const hasSavedLessons = chapterModules.some((module) => Array.isArray(module.lessons) && module.lessons.length > 0);
  const sourceChapterModules =
    hasSavedLessons || !course.trailerUrl
      ? chapterModules
      : [
          {
            title: "Course preview",
            description: "Saved course preview video.",
            lessons: [
              {
                title: `Start ${course.title}`,
                type: "video",
                sourceType: "external-link",
                durationMinutes: 10,
                videoUrl: course.trailerUrl,
                isPreview: true,
                freePreview: true,
                summary: "Watch this saved course preview while the full curriculum is being published."
              }
            ]
          }
        ];
  const modules = sourceChapterModules.map((module, moduleIndex) => {
    const title = module.title ?? `Chapter ${moduleIndex + 1}`;
    const sourceLessons = Array.isArray(module.lessons) ? module.lessons : [];
    const lessons = sourceLessons.map((lesson, lessonIndex) => normalizeLesson(lesson, moduleIndex, lessonIndex, title, course));

    return {
      key: `m${moduleIndex + 1}`,
      title,
      description: module.description ?? "",
      lessons
    };
  });
  const flatLessons = modules.flatMap((module, moduleIndex) =>
    module.lessons.map((lesson, lessonIndex) => ({
      moduleKey: module.key,
      moduleTitle: module.title,
      moduleIndex,
      lessonIndex,
      ...lesson
    }))
  );
  const totalMinutes = flatLessons.reduce((total, lesson) => total + Number(lesson.durationMinutes ?? 0), 0);
  const numericPrice = Number(course.price ?? 0);
  const rawPricingType = course.pricingType ?? "";
  const pricingType =
    rawPricingType === "subscription" || rawPricingType === "manual"
      ? rawPricingType
      : rawPricingType === "free" || numericPrice <= 0
        ? "free"
        : "paid";
  const accessType =
    pricingType === "subscription" || pricingType === "manual"
      ? "subscription"
      : pricingType === "free" || numericPrice <= 0
        ? "free"
        : "paid";

  return {
    id: String(course._id ?? course.id ?? course.slug),
    title: course.title,
    slug: course.slug,
    shortDescription: course.shortDescription ?? course.description,
    description: course.description ?? course.shortDescription ?? "",
    instructor:
      instructorRecord?.name ??
      course.instructorName ??
      course.instructor ??
      "MR Creativist",
    instructorId: String(instructorRecord?._id ?? course.instructorId ?? ""),
    instructorImage: instructorRecord?.profileImage ?? "",
    instructorVerified: Boolean(instructorRecord?.isVerified),
    instructorLabel: course.instructorLabel ?? course.category ?? "Instructor",
    level: course.level ?? "Beginner",
    category: course.category ?? "Course",
    certificate: course.certificate ?? "Completion certificate",
    pricingType,
    accessType,
    previewType: course.previewType ?? "smart",
    defaultPreviewDuration: Number(course.defaultPreviewDuration ?? 90),
    previewApplyTo: course.previewApplyTo ?? "first",
    paywallMessage:
      course.paywallMessage ??
      "This is a preview. Enroll now to continue watching the full lesson.",
    previewVideoUrl: course.trailerUrl ?? "",
    likes: Number(course.likes ?? 0),
    rating: Number(course.rating ?? 0),
    enrolledCount: Number(course.enrolledCount ?? 0),
    shareCount: Number(course.shareCount ?? 0),
    commentCount: Number(course.commentCount ?? 0),
    replyCount: Number(course.replyCount ?? 0),
    image: normalizeCourseImage(course.image, course.category),
    outcomes: Array.isArray(course.outcomes) ? course.outcomes : [],
    tools: Array.isArray(course.tools) ? course.tools : [],
    resources: normalizeResources(course.resources),
    modules,
    flatLessons,
    totalLessons: flatLessons.length,
    totalMinutes,
    publishedAt: toIsoString(course.publishedAt ?? course.createdAt),
    updatedAt: toIsoString(course.updatedAt)
  };
}

export function calculateProgressPercent(course, completedLessonKeys = []) {
  const total = course.flatLessons?.length ?? 0;
  if (!total) return 0;

  const completed = new Set(completedLessonKeys);
  const validCompleted = course.flatLessons.filter((lesson) => completed.has(lesson.key)).length;

  return Math.min(100, Math.round((validCompleted / total) * 100));
}

export function nextLessonKey(course, completedLessonKeys = []) {
  const completed = new Set(completedLessonKeys);
  const nextLesson = course.flatLessons?.find((lesson) => !completed.has(lesson.key));

  return nextLesson?.key ?? course.flatLessons?.at(-1)?.key ?? "";
}

export function publicLearningProgress(progress, enrollment, course) {
  const completedLessonKeys = Array.from(new Set(progress?.completedLessonKeys ?? [])).map(String).filter(Boolean);
  const lessonSeconds = studySecondsByLesson(progress?.events ?? []);
  const moduleSeconds = Object.fromEntries(
    (course.modules ?? []).map((module) => [module.key, moduleStudySeconds(course, module.key, lessonSeconds)])
  );
  const moduleRequirements = Object.fromEntries(
    (course.modules ?? []).map((module) => [module.key, requiredModuleSeconds(module)])
  );
  const calculatedPercent = calculateProgressPercent(course, completedLessonKeys);
  const progressPercent = course.flatLessons?.length
    ? calculatedPercent
    : Math.max(
        Number(progress?.progressPercent ?? 0),
        Number(enrollment?.progressPercent ?? 0)
      );
  const currentLessonKey = progress?.currentLessonKey ?? nextLessonKey(course, completedLessonKeys);
  const lessonPositions = numberMapFrom(progress?.lessonPositions);
  const watchedSecondsByLesson = numberMapFrom(progress?.watchedSecondsByLesson);

  return {
    completedLessonKeys,
    currentLessonKey,
    progressPercent: Math.min(100, progressPercent),
    status: progress?.status ?? enrollment?.status ?? (progressPercent >= 100 ? "completed" : "active"),
    certificateIssuedAt: toIsoString(progress?.certificateIssuedAt ?? enrollment?.certificateIssuedAt),
    lastActivityAt: toIsoString(progress?.lastActivityAt ?? progress?.updatedAt ?? enrollment?.updatedAt),
    studySecondsByLesson: lessonSeconds,
    lessonPositions,
    watchedSecondsByLesson,
    studySecondsByModule: moduleSeconds,
    moduleRequiredSeconds: moduleRequirements,
    totalStudySeconds: Object.values(lessonSeconds).reduce((total, seconds) => total + Number(seconds ?? 0), 0),
    quizAttempts: publicQuizAttempts(progress?.events ?? []),
    events: publicLearningEvents(progress?.events ?? [])
  };
}

export async function getCourseLearningSnapshot(courseId, user) {
  try {
    await connectMongoDB();
    const courseDoc = await Course.findOne(mongoIdOrSlug(courseId))
      .populate({
        path: "instructorId",
        select: "name email profileImage isVerified",
        model: User
      })
      .lean();
    if (!courseDoc) return null;

    const course = buildCourseStructure(courseDoc);
    const learnerEmail = user?.email?.toLowerCase();
    let progress = null;
    let enrollment = null;

    if (learnerEmail) {
      [progress, enrollment] = await Promise.all([
        LearningProgress.findOne({ courseId: courseDoc._id, learnerEmail }).lean(),
        Enrollment.findOne({ courseId: courseDoc._id, learnerEmail }).lean()
      ]);
    }

    const role = String(user?.role ?? "").toLowerCase();
    const validatedRoles = Array.isArray(user?.validatedRoles)
      ? user.validatedRoles.map((item) => String(item).toLowerCase())
      : [];
    const isCourseManager =
      role === "admin" ||
      validatedRoles.includes("admin") ||
      (course.instructorId && user?.id && String(course.instructorId) === String(user.id));

    if (
      !["published", "unlisted"].includes(String(courseDoc.status ?? "")) &&
      !isCourseManager
    ) {
      return null;
    }

    return {
      course,
      progress: publicLearningProgress(progress, enrollment, course),
      enrolled: hasActiveCourseAccess(enrollment),
      isCourseManager,
      databaseError: null
    };
  } catch (error) {
    if (isMongoConnectionError(error)) {
      return {
        course: null,
        progress: null,
        databaseError: friendlyMongoError(error)
      };
    }

    throw error;
  }
}
