import { describe, expect, it } from "vitest";
import {
  advanceAutomaticWatchClock,
  clampCourseWatchSeconds,
  courseWatchStorageKey,
  mergeCourseWatchSeconds,
  parseCourseWatchCache,
  serializeCourseWatchCache
} from "@/lib/course-watch-progress";

describe("durable course watch progress", () => {
  it("resumes from the saved second without counting time spent off the page", () => {
    const stopped = advanceAutomaticWatchClock(0, 610_000, false);
    expect(stopped).toEqual({ elapsedSeconds: 610, nextTickAt: null });

    const reopened = advanceAutomaticWatchClock(
      stopped.nextTickAt,
      3_600_000,
      true
    );
    expect(reopened).toEqual({
      elapsedSeconds: 0,
      nextTickAt: 3_600_000
    });

    expect(
      advanceAutomaticWatchClock(reopened.nextTickAt, 3_610_000, true)
    ).toEqual({ elapsedSeconds: 10, nextTickAt: 3_610_000 });
  });

  it("keeps the greatest saved value so a server response cannot restart time", () => {
    expect(
      mergeCourseWatchSeconds(
        { lessonA: 600, lessonB: 10 },
        { lessonA: 598, lessonB: 25 }
      )
    ).toEqual({ lessonA: 600, lessonB: 25 });
  });

  it("rounds invalid values safely and clamps progress to lesson limits", () => {
    expect(
      clampCourseWatchSeconds(
        mergeCourseWatchSeconds({
          lessonA: 1_500.8,
          lessonB: Number.NaN,
          lessonC: -20
        }),
        { lessonA: 1_200, lessonB: 60, lessonC: 60 }
      )
    ).toEqual({ lessonA: 1_200, lessonB: 0, lessonC: 0 });
  });

  it("serializes and restores exact per-lesson resume time", () => {
    const serialized = serializeCourseWatchCache(
      { lessonA: 610, lessonB: 32 },
      new Date("2026-07-29T12:00:00.000Z")
    );

    expect(parseCourseWatchCache(serialized)).toEqual({
      lessonA: 610,
      lessonB: 32
    });
  });

  it("ignores malformed or obsolete browser cache data", () => {
    expect(parseCourseWatchCache("not-json")).toEqual({});
    expect(
      parseCourseWatchCache(
        JSON.stringify({
          version: 0,
          watchedSecondsByLesson: { lessonA: 900 }
        })
      )
    ).toEqual({});
  });

  it("isolates cache records by course and signed-in learner", () => {
    expect(courseWatchStorageKey("Future AI", "User:42")).toBe(
      "mrc:course-watch:v1:future%20ai:user%3A42"
    );
    expect(courseWatchStorageKey("Future AI", "User:42")).not.toBe(
      courseWatchStorageKey("Future AI", "User:43")
    );
  });
});
