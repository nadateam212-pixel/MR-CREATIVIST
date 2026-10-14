export const ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS = 24 * 60 * 60;

function finitePositive(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function configuredCourseVideoWatchCapSeconds() {
  const configured = finitePositive(
    process.env.NEXT_PUBLIC_COURSE_VIDEO_WATCH_CAP_SECONDS
  );
  const seconds = configured || ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS;

  return Math.min(
    ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS,
    Math.max(60, Math.floor(seconds))
  );
}

export function courseVideoWatchRequirementSeconds({
  measuredDurationSeconds,
  durationMinutes,
  capSeconds = configuredCourseVideoWatchCapSeconds()
}: {
  measuredDurationSeconds?: unknown;
  durationMinutes?: unknown;
  capSeconds?: unknown;
}) {
  const safeCap = Math.min(
    ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS,
    Math.max(1, Math.floor(finitePositive(capSeconds) || 1))
  );
  const measured = finitePositive(measuredDurationSeconds);
  const estimated = finitePositive(durationMinutes) * 60;
  const duration = measured || estimated || 1;

  return Math.max(1, Math.min(safeCap, Math.floor(duration) - 2));
}

export function videoWatchProgressPercent({
  completed,
  watchedSeconds,
  requiredSeconds
}: {
  completed: boolean;
  watchedSeconds: unknown;
  requiredSeconds: unknown;
}) {
  if (completed) return 100;

  const target = Math.max(1, Math.floor(Number(requiredSeconds ?? 1)));
  const current = Math.max(0, Number(watchedSeconds ?? 0));

  return Math.min(100, Math.round((current / target) * 100));
}
