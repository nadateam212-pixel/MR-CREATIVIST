import { describe, expect, it } from "vitest";
import {
  compileCoursePublicationPatch,
  coursePublicationValidationIssues
} from "@/lib/course-publication";

const validCourse = {
  title: "Practical Web Design",
  category: "Technology",
  image: "/images/course.jpg",
  pricingType: "free",
  price: 0,
  modules: [
    {
      title: "Foundations",
      lessons: [
        {
          title: "Start here",
          type: "video",
          videoUrl: "https://www.youtube.com/watch?v=abc123",
          durationMinutes: 8,
          freePreview: false
        }
      ]
    }
  ]
};

describe("course publication validation", () => {
  it("accepts a complete course and preserves explicit preview choices", () => {
    expect(coursePublicationValidationIssues(validCourse)).toEqual([]);
    const compiled = compileCoursePublicationPatch(validCourse, "published");
    expect(compiled.modules[0].lessons[0].isPreview).toBe(false);
    expect(compiled.publicationStatus).toBe("published");
  });

  it("returns precise issues instead of publishing placeholder lessons", () => {
    expect(
      coursePublicationValidationIssues({
        title: "",
        category: "",
        image: "",
        pricingType: "paid",
        price: 0,
        modules: [{ title: "", lessons: [] }]
      })
    ).toEqual(
      expect.arrayContaining([
        "Add a course title with at least 3 characters.",
        "Choose a course category.",
        "Upload a course thumbnail.",
        "Section 1 needs a title.",
        "Section 1 needs at least one lesson.",
        "Set a price greater than zero or choose Free."
      ])
    );
  });
});
