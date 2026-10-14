const ACTIVE_COURSE_ACCESS_STATUSES = new Set(["active", "completed"]);

export const MIN_PUBLIC_COURSE_PREVIEW_SECONDS = 45;
export const MAX_PUBLIC_COURSE_PREVIEW_SECONDS = 90;

function normalized(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

export function hasActiveCourseAccess(
  enrollment: { status?: unknown } | null | undefined
) {
  return ACTIVE_COURSE_ACCESS_STATUSES.has(normalized(enrollment?.status));
}

/**
 * Every learner can open a course. Saving progress and continuing through the
 * curriculum requires enrollment, including the one-click free enrollment.
 * Payment verification remains a separate concern for paid courses.
 */
export function shouldGateCoursePreview({
  enrolled,
  accessType
}: {
  enrolled: boolean;
  accessType: unknown;
}) {
  void accessType;
  return !enrolled;
}

export function coursePreviewPlaybackAllowed({
  enrolled,
  accessType,
  previewType,
  lessonIsPreview,
  isFirstLesson,
  applyTo
}: {
  enrolled: boolean;
  accessType: unknown;
  previewType: unknown;
  lessonIsPreview?: boolean;
  isFirstLesson?: boolean;
  applyTo?: unknown;
}) {
  if (enrolled) return true;
  if (normalized(accessType) === "free") return Boolean(isFirstLesson);
  if (normalized(previewType) === "none") return false;

  const scope = normalized(applyTo) || "first";
  if (scope === "all") return true;
  if (scope === "selected") return Boolean(lessonIsPreview);
  return Boolean(isFirstLesson);
}

/**
 * Keep the public preview predictable for learners and publishers. A saved
 * lesson range wins, then the course default, then the site fallback. Values
 * outside the supported public window are safely clamped instead of disabling
 * the preview or creating an unexpectedly long paywall delay.
 */
export function publicCoursePreviewSeconds({
  lessonPreviewStartSeconds,
  lessonPreviewEndSeconds,
  courseDefaultSeconds,
  fallbackSeconds = MAX_PUBLIC_COURSE_PREVIEW_SECONDS
}: {
  lessonPreviewStartSeconds?: unknown;
  lessonPreviewEndSeconds?: unknown;
  courseDefaultSeconds?: unknown;
  fallbackSeconds?: unknown;
}) {
  const start = Number(lessonPreviewStartSeconds ?? 0);
  const end = Number(lessonPreviewEndSeconds ?? 0);
  const explicitRange =
    Number.isFinite(start) && Number.isFinite(end) && end > start
      ? end - start
      : 0;
  const configured = Number(courseDefaultSeconds ?? 0);
  const fallback = Number(fallbackSeconds ?? 0);
  const candidate =
    explicitRange ||
    (Number.isFinite(configured) && configured > 0 ? configured : 0) ||
    (Number.isFinite(fallback) && fallback > 0
      ? fallback
      : MAX_PUBLIC_COURSE_PREVIEW_SECONDS);

  return Math.min(
    MAX_PUBLIC_COURSE_PREVIEW_SECONDS,
    Math.max(MIN_PUBLIC_COURSE_PREVIEW_SECONDS, Math.round(candidate))
  );
}
