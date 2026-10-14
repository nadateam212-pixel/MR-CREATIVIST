import { describe, expect, it } from "vitest";
import {
  normalizeCourseRating,
  summarizeCourseRatings
} from "@/lib/course-ratings";

describe("course ratings", () => {
  it("accepts only whole ratings from one through five", () => {
    expect(normalizeCourseRating(1)).toBe(1);
    expect(normalizeCourseRating("5")).toBe(5);
    expect(normalizeCourseRating(0)).toBeNull();
    expect(normalizeCourseRating(3.5)).toBeNull();
    expect(normalizeCourseRating(6)).toBeNull();
  });

  it("calculates a stable one-decimal learner average", () => {
    expect(summarizeCourseRatings([5, 4, 4, 3])).toEqual({
      rating: 4,
      ratingCount: 4
    });
    expect(summarizeCourseRatings([5, 4, 4])).toEqual({
      rating: 4.3,
      ratingCount: 3
    });
  });

  it("ignores invalid historic values", () => {
    expect(summarizeCourseRatings([5, null, 0, 9, "4", 2.5])).toEqual({
      rating: 4.5,
      ratingCount: 2
    });
  });
});
