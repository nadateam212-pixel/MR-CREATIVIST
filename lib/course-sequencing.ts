export type TrackableCourseLesson = {
  key: string;
  type?: string;
  durationMinutes?: number;
  durationSeconds?: number;
};

function safeSeconds(value: unknown) {
  const seconds = Math.floor(Number(value ?? 0));
  return Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
}

export function requiredLessonSeconds(lesson: TrackableCourseLesson) {
  const explicit = safeSeconds(lesson.durationSeconds);
  const estimated = safeSeconds(Number(lesson.durationMinutes ?? 0) * 60);
  return Math.max(1, explicit || estimated || 1);
}

export function isSequentialLessonUnlocked({
  lessons,
  lessonKey,
  completedLessonKeys,
  previewAllowed = false
}: {
  lessons: TrackableCourseLesson[];
  lessonKey: string;
  completedLessonKeys: Iterable<string>;
  previewAllowed?: boolean;
}) {
  const index = lessons.findIndex((lesson) => lesson.key === lessonKey);
  if (index < 0) return false;

  const completed = new Set(completedLessonKeys);
  if (completed.has(lessonKey) || index === 0 || previewAllowed) return true;

  return completed.has(lessons[index - 1].key);
}

export function isCourseLessonAccessible({
  lessons,
  lessonKey,
  completedLessonKeys,
  enrolled,
  previewAllowed = false
}: {
  lessons: TrackableCourseLesson[];
  lessonKey: string;
  completedLessonKeys: Iterable<string>;
  enrolled: boolean;
  previewAllowed?: boolean;
}) {
  const lessonExists = lessons.some((lesson) => lesson.key === lessonKey);
  if (!lessonExists) return false;

  if (!enrolled && !previewAllowed) return false;

  return isSequentialLessonUnlocked({
    lessons,
    lessonKey,
    completedLessonKeys,
    previewAllowed
  });
}

export function nextSequentialLessonKey(
  lessons: TrackableCourseLesson[],
  completedLessonKeys: Iterable<string>
) {
  const completed = new Set(completedLessonKeys);

  return (
    lessons.find((lesson, index) => {
      if (completed.has(lesson.key)) return false;
      return index === 0 || completed.has(lessons[index - 1].key);
    })?.key ?? lessons.at(-1)?.key ?? ""
  );
}

export function chapterTrackedProgress({
  lessons,
  completedLessonKeys,
  studySecondsByLesson = {},
  watchedSecondsByLesson = {},
}: {
  lessons: TrackableCourseLesson[];
  completedLessonKeys: Iterable<string>;
  studySecondsByLesson?: Record<string, number>;
  watchedSecondsByLesson?: Record<string, number>;
}) {
  const completed = new Set(completedLessonKeys);
  let requiredSeconds = 0;
  let trackedSeconds = 0;

  for (const lesson of lessons) {
    const required = requiredLessonSeconds(lesson);
    const tracked = completed.has(lesson.key)
      ? required
      : lesson.type === "video"
        ? safeSeconds(watchedSecondsByLesson[lesson.key])
        : safeSeconds(studySecondsByLesson[lesson.key]);

    requiredSeconds += required;
    trackedSeconds += Math.min(required, tracked);
  }

  const completedLessons = lessons.filter((lesson) =>
    completed.has(lesson.key)
  ).length;
  const percent = requiredSeconds
    ? Math.min(100, Math.round((trackedSeconds / requiredSeconds) * 100))
    : 0;

  return {
    completedLessons,
    totalLessons: lessons.length,
    requiredSeconds,
    trackedSeconds,
    percent
  };
}
