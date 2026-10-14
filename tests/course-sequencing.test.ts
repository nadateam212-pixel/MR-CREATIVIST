import { describe, expect, it } from "vitest";
import {
  chapterTrackedProgress,
  isCourseLessonAccessible,
  isSequentialLessonUnlocked,
  nextSequentialLessonKey
} from "@/lib/course-sequencing";

const lessons = [
  { key: "one", type: "video", durationMinutes: 10 },
  { key: "two", type: "video", durationMinutes: 5 },
  { key: "three", type: "article", durationMinutes: 5 }
];

describe("course sequence and chapter progress", () => {
  it("unlocks only the first incomplete required lesson", () => {
    expect(isSequentialLessonUnlocked({ lessons, lessonKey: "one", completedLessonKeys: [] })).toBe(true);
    expect(isSequentialLessonUnlocked({ lessons, lessonKey: "two", completedLessonKeys: [] })).toBe(false);
    expect(isSequentialLessonUnlocked({ lessons, lessonKey: "two", completedLessonKeys: ["one"] })).toBe(true);
    expect(isSequentialLessonUnlocked({ lessons, lessonKey: "three", completedLessonKeys: ["one"] })).toBe(false);
    expect(nextSequentialLessonKey(lessons, ["one"])).toBe("two");
  });

  it("can expose an instructor-selected preview without unlocking the sequence", () => {
    expect(
      isSequentialLessonUnlocked({
        lessons,
        lessonKey: "three",
        completedLessonKeys: [],
        previewAllowed: true
      })
    ).toBe(true);
  });

  it("keeps enrolled learners on the validated lesson sequence", () => {
    expect(
      isCourseLessonAccessible({
        lessons,
        lessonKey: "three",
        completedLessonKeys: [],
        enrolled: true
      })
    ).toBe(false);

    expect(
      isCourseLessonAccessible({
        lessons,
        lessonKey: "three",
        completedLessonKeys: ["one", "two"],
        enrolled: true
      })
    ).toBe(true);

    expect(
      isCourseLessonAccessible({
        lessons,
        lessonKey: "three",
        completedLessonKeys: [],
        enrolled: false
      })
    ).toBe(false);
  });

  it("calculates chapter progress from valid tracked learning time", () => {
    expect(
      chapterTrackedProgress({
        lessons,
        completedLessonKeys: ["one"],
        watchedSecondsByLesson: { one: 600, two: 150 }
      })
    ).toEqual({
      completedLessons: 1,
      totalLessons: 3,
      requiredSeconds: 1_200,
      trackedSeconds: 750,
      percent: 63
    });
  });

  it("does not invent progress when no valid seconds were tracked", () => {
    expect(
      chapterTrackedProgress({
        lessons,
        completedLessonKeys: ["one"],
      }).percent
    ).toBe(50);
  });
});
