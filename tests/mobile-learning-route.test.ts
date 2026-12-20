import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireMobileUser, getCourseLearningSnapshot } = vi.hoisted(() => ({
  requireMobileUser: vi.fn(),
  getCourseLearningSnapshot: vi.fn()
}));
vi.mock("@/lib/mobile-auth", () => ({ requireMobileUser }));
vi.mock("@/lib/learning-engine", () => ({ getCourseLearningSnapshot }));
vi.mock("@/lib/mongo-api", () => ({
  jsonOk: (data: unknown, status = 200) => Response.json(data, { status }),
  jsonError: (error: { status?: number; message?: string }) => Response.json({ error: error.message }, { status: error.status ?? 500 })
}));

import { GET } from "@/app/api/mobile/learning/[courseId]/route";

const request = new Request("https://mrcreativist.ca/api/mobile/learning/course");
const context = { params: Promise.resolve({ courseId: "course" }) };
const lesson = { key: "m1-l1", videoUrl: "private-video", quizQuestions: [{ correctIndex: 1 }] };
const course = { id: "course", title: "Creative course", slug: "creative-course", accessType: "paid", flatLessons: [lesson], modules: [{ lessons: [lesson] }] };

beforeEach(() => {
  vi.resetAllMocks();
  requireMobileUser.mockResolvedValue({ id: "learner", email: "learner@example.test" });
});

describe("mobile learning access", () => {
  it("requires a valid bearer session", async () => {
    requireMobileUser.mockRejectedValue({ status: 401, message: "Authentication required" });
    const res = await GET(request, context);
    expect(res.status).toBe(401);
    expect(getCourseLearningSnapshot).not.toHaveBeenCalled();
  });

  it("withholds course content without enrollment or management access", async () => {
    getCourseLearningSnapshot.mockResolvedValue({ course, enrolled: false, isCourseManager: false, progress: {} });
    const res = await GET(request, context);
    const body = await res.json();
    expect(body).toEqual({ enrolled: false, course: { id: course.id, title: course.title, slug: course.slug, accessType: course.accessType } });
    expect(JSON.stringify(body)).not.toContain("private-video");
  });

  it("returns the enrolled curriculum without quiz answers", async () => {
    getCourseLearningSnapshot.mockResolvedValue({ course, enrolled: true, isCourseManager: false, progress: { progressPercent: 50 } });
    const res = await GET(request, context);
    const body = await res.json();
    expect(body.course.flatLessons[0]).toEqual({ key: "m1-l1", videoUrl: "private-video" });
    expect(body.course.modules[0].lessons[0]).toEqual({ key: "m1-l1", videoUrl: "private-video" });
    expect(body.progress.progressPercent).toBe(50);
  });
});
