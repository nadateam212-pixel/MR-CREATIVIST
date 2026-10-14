export const COURSE_WATCH_CACHE_VERSION = 1;

export type CourseWatchCache = {
  version: typeof COURSE_WATCH_CACHE_VERSION;
  watchedSecondsByLesson: Record<string, number>;
  updatedAt: string;
};

export function advanceAutomaticWatchClock(
  previousTickAt: number | null,
  now: number,
  shouldTrack: boolean
) {
  const safeNow = Math.max(0, Math.floor(Number(now) || 0));
  const safePrevious =
    previousTickAt === null
      ? null
      : Math.max(0, Math.floor(Number(previousTickAt) || 0));
  const elapsedSeconds =
    safePrevious === null || safeNow <= safePrevious
      ? 0
      : Math.floor((safeNow - safePrevious) / 1000);
  const settledTickAt =
    safePrevious === null ? safeNow : safePrevious + elapsedSeconds * 1000;

  return {
    elapsedSeconds,
    nextTickAt: shouldTrack ? settledTickAt : null
  };
}

function safeSeconds(value: unknown) {
  const seconds = Math.floor(Number(value ?? 0));
  return Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
}

export function courseWatchStorageKey(courseSlug: string, learnerKey: string) {
  return [
    "mrc",
    "course-watch",
    `v${COURSE_WATCH_CACHE_VERSION}`,
    encodeURIComponent(
      String(courseSlug ?? "")
        .trim()
        .toLowerCase()
    ),
    encodeURIComponent(
      String(learnerKey ?? "")
        .trim()
        .toLowerCase()
    )
  ].join(":");
}

export function mergeCourseWatchSeconds(
  ...sources: Array<Record<string, number> | null | undefined>
) {
  const merged: Record<string, number> = {};

  for (const source of sources) {
    if (!source || typeof source !== "object") continue;

    for (const [lessonKey, value] of Object.entries(source)) {
      const key = String(lessonKey ?? "").trim();
      if (!key) continue;
      merged[key] = Math.max(merged[key] ?? 0, safeSeconds(value));
    }
  }

  return merged;
}

export function clampCourseWatchSeconds(
  secondsByLesson: Record<string, number>,
  limitsByLesson: Record<string, number>
) {
  return Object.fromEntries(
    Object.entries(secondsByLesson).map(([lessonKey, value]) => {
      const limit = safeSeconds(limitsByLesson[lessonKey]);
      const seconds = safeSeconds(value);

      return [lessonKey, limit > 0 ? Math.min(seconds, limit) : seconds];
    })
  );
}

export function parseCourseWatchCache(rawValue: string | null | undefined) {
  if (!rawValue) return {} as Record<string, number>;

  try {
    const parsed = JSON.parse(rawValue) as Partial<CourseWatchCache>;
    if (
      parsed.version !== COURSE_WATCH_CACHE_VERSION ||
      !parsed.watchedSecondsByLesson ||
      typeof parsed.watchedSecondsByLesson !== "object"
    ) {
      return {};
    }

    return mergeCourseWatchSeconds(parsed.watchedSecondsByLesson);
  } catch {
    return {};
  }
}

export function serializeCourseWatchCache(
  watchedSecondsByLesson: Record<string, number>,
  now = new Date()
) {
  return JSON.stringify({
    version: COURSE_WATCH_CACHE_VERSION,
    watchedSecondsByLesson: mergeCourseWatchSeconds(watchedSecondsByLesson),
    updatedAt: now.toISOString()
  } satisfies CourseWatchCache);
}
