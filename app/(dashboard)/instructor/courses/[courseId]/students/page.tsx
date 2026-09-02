import { notFound } from "next/navigation";
import { AdminCourseAccessManager } from "@/components/admin/admin-course-access-manager";
import connectMongoDB from "@/lib/mongodb";
import { mongoIdOrSlug } from "@/lib/mongo-api";
import Course from "@/models/Course";

export default async function CourseStudentsPage({ params }: { params: Promise<{ courseId: string }> }) {
  await connectMongoDB();
  const { courseId } = await params;
  const course = await Course.findOne(mongoIdOrSlug(courseId)).select("_id title").lean();
  if (!course) notFound();
  return <div className="content-frame"><AdminCourseAccessManager course={{ id: String(course._id), title: String(course.title) }} onClose={() => undefined} /></div>;
}
