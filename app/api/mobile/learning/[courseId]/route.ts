import { getCourseLearningSnapshot } from "@/lib/learning-engine";
import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk } from "@/lib/mongo-api";

export async function GET(request: Request, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const user = await requireMobileUser(request);
    const { courseId } = await params;
    const snapshot = await getCourseLearningSnapshot(courseId, user);
    if (!snapshot) return jsonOk({ error: "Course not found." }, 404);
    if (!snapshot.course) return jsonOk({ error: "Learning service is unavailable." }, 503);
    if (!snapshot.enrolled && !snapshot.isCourseManager) {
      return jsonOk({ enrolled: false, course: { id: snapshot.course.id, title: snapshot.course.title, slug: snapshot.course.slug, accessType: snapshot.course.accessType } });
    }
    const redact = (lesson: { quizQuestions?: unknown }) => {
      const { quizQuestions, ...lessonData } = lesson;
      void quizQuestions;
      return lessonData;
    };
    const course = snapshot.course;
    return jsonOk({
      ...snapshot,
      course: {
        ...course,
        flatLessons: course.flatLessons.map(redact),
        modules: course.modules.map((module: { lessons: { quizQuestions?: unknown }[] }) => ({ ...module, lessons: module.lessons.map(redact) }))
      }
    });
  } catch (error) {
    return jsonError(error);
  }
}
