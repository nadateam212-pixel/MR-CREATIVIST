import { describe, expect, it } from "vitest";
import {
  hasActiveCourseAccess,
  coursePreviewPlaybackAllowed,
  publicCoursePreviewSeconds,
  shouldGateCoursePreview
} from "@/lib/course-access";

describe("course access authorization", () => {
  it.each(["active", "completed", "ACTIVE", " completed "])(
    "allows a %s enrollment",
    (status) => {
      expect(hasActiveCourseAccess({ status })).toBe(true);
    }
  );

  it.each([undefined, "pending", "cancelled", "revoked", "failed"])(
    "blocks a %s enrollment",
    (status) => {
      expect(hasActiveCourseAccess(status ? { status } : null)).toBe(false);
    }
  );

  it.each(["paid", "premium", "subscription", undefined])(
    "keeps the timed preview gate for an unenrolled %s course",
    (accessType) => {
      expect(
        shouldGateCoursePreview({ enrolled: false, accessType })
      ).toBe(true);
    }
  );

  it("requires one-click enrollment before a free learner continues", () => {
    expect(
      shouldGateCoursePreview({ enrolled: false, accessType: " FREE " })
    ).toBe(true);
  });

  it("lets a free guest sample only the first lesson", () => {
    expect(coursePreviewPlaybackAllowed({ enrolled: false, accessType: "free", previewType: "none", isFirstLesson: true })).toBe(true);
    expect(coursePreviewPlaybackAllowed({ enrolled: false, accessType: "free", previewType: "none", isFirstLesson: false })).toBe(false);
  });

  it("honors no-preview and selected-preview publishing settings", () => {
    expect(coursePreviewPlaybackAllowed({ enrolled: false, accessType: "paid", previewType: "none", isFirstLesson: true })).toBe(false);
    expect(coursePreviewPlaybackAllowed({ enrolled: false, accessType: "paid", previewType: "timed", applyTo: "selected", lessonIsPreview: true })).toBe(true);
  });

  it.each(["payment", "admin_grant"])(
    "unlocks an actively enrolled learner regardless of %s origin",
    () => {
      expect(
        shouldGateCoursePreview({
          enrolled: hasActiveCourseAccess({ status: "active" }),
          accessType: "premium"
        })
      ).toBe(false);
    }
  );

  it.each(["pending", "failed", "cancelled", "revoked"])(
    "does not unlock paid content for a %s enrollment",
    (status) => {
      expect(
        shouldGateCoursePreview({
          enrolled: hasActiveCourseAccess({ status }),
          accessType: "paid"
        })
      ).toBe(true);
    }
  );

  it("keeps every public preview between 45 and 90 seconds", () => {
    expect(publicCoursePreviewSeconds({ courseDefaultSeconds: 30 })).toBe(45);
    expect(publicCoursePreviewSeconds({ courseDefaultSeconds: 60 })).toBe(60);
    expect(publicCoursePreviewSeconds({ courseDefaultSeconds: 120 })).toBe(90);
  });

  it("uses an explicit lesson preview range before the course default", () => {
    expect(
      publicCoursePreviewSeconds({
        lessonPreviewStartSeconds: 15,
        lessonPreviewEndSeconds: 75,
        courseDefaultSeconds: 90
      })
    ).toBe(60);
  });

  it("falls back to a 90 second preview for invalid settings", () => {
    expect(
      publicCoursePreviewSeconds({
        lessonPreviewStartSeconds: "invalid",
        lessonPreviewEndSeconds: -1,
        courseDefaultSeconds: 0,
        fallbackSeconds: "invalid"
      })
    ).toBe(90);
  });
});
