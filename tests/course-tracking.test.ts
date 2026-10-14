import { describe, expect, it } from "vitest";
import {
  ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS,
  courseVideoWatchRequirementSeconds,
  videoWatchProgressPercent
} from "@/lib/course-tracking";

describe("course video tracking", () => {
  it("matches a measured video duration with a small completion tolerance", () => {
    expect(
      courseVideoWatchRequirementSeconds({
        measuredDurationSeconds: 1_200,
        durationMinutes: 45
      })
    ).toBe(1_198);
  });

  it("tracks the real duration of lessons longer than one hour", () => {
    expect(
      courseVideoWatchRequirementSeconds({
        measuredDurationSeconds: 14_400,
        durationMinutes: 240
      })
    ).toBe(14_398);
  });

  it("uses an optional safety cap without shortening ordinary long lessons", () => {
    expect(
      courseVideoWatchRequirementSeconds({
        durationMinutes: 30,
        capSeconds: 900
      })
    ).toBe(900);
    expect(
      courseVideoWatchRequirementSeconds({
        durationMinutes: 2_000,
        capSeconds: 99_999
      })
    ).toBe(ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS);
  });

  it("animates learning progress from valid watched time", () => {
    expect(
      videoWatchProgressPercent({
        completed: false,
        watchedSeconds: 30,
        requiredSeconds: 60
      })
    ).toBe(50);
    expect(
      videoWatchProgressPercent({
        completed: false,
        watchedSeconds: 90,
        requiredSeconds: 60
      })
    ).toBe(100);
    expect(
      videoWatchProgressPercent({
        completed: true,
        watchedSeconds: 0,
        requiredSeconds: 60
      })
    ).toBe(100);
  });
});
