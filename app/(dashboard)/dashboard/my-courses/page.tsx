import type { Metadata } from "next";
import { auth } from "@/auth";
import { LearningWorkbench } from "@/components/platform/learning-workbench";
import connectMongoDB from "@/lib/mongodb";
import { getCourses } from "@/lib/platform-db";
import CertificateCredential from "@/models/CertificateCredential";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import LearningProgress from "@/models/LearningProgress";

export const metadata: Metadata = {
  title: "My Courses"
};

export default async function MyCoursesPage() {
  const session = await auth();
  const [courses, learnerData] = await Promise.all([
    getCourses(),
    (async () => {
      if (!session?.user?.email) {
        return {
          enrolledSlugs: [] as string[],
          progressBySlug: {} as Record<string, number>,
          certificateSlugs: [] as string[]
        };
      }

      await connectMongoDB();
      const learnerEmail = session.user.email.toLowerCase();
      const enrollments = await Enrollment.find({
        learnerEmail,
        status: { $in: ["active", "completed"] }
      })
        .select("courseId progressPercent status")
        .lean();
      const courseIds = enrollments
        .map((enrollment) => enrollment.courseId)
        .filter(Boolean);
      if (!courseIds.length) {
        return {
          enrolledSlugs: [] as string[],
          progressBySlug: {} as Record<string, number>,
          certificateSlugs: [] as string[]
        };
      }

      const [enrolledCourses, progressRecords, certificates] =
        await Promise.all([
          Course.find({
            _id: { $in: courseIds },
            status: { $ne: "archived" }
          })
            .select("_id slug")
            .lean(),
          LearningProgress.find({
            courseId: { $in: courseIds },
            learnerEmail
          })
            .select("courseId progressPercent status")
            .lean(),
          CertificateCredential.find({
            userEmail: learnerEmail,
            status: "issued"
          })
            .select("courseSlug")
            .lean()
        ]);
      const slugByCourseId = new Map(
        enrolledCourses.map((course) => [
          String(course._id),
          String(course.slug)
        ])
      );
      const progressBySlug: Record<string, number> = {};

      for (const record of [...enrollments, ...progressRecords]) {
        const slug = slugByCourseId.get(String(record.courseId));
        if (!slug) continue;
        progressBySlug[slug] = Math.max(
          progressBySlug[slug] ?? 0,
          Number(record.progressPercent ?? 0),
          record.status === "completed" ? 100 : 0
        );
      }

      return {
        enrolledSlugs: enrolledCourses
          .map((course) => String(course.slug ?? ""))
          .filter(Boolean),
        progressBySlug,
        certificateSlugs: certificates
          .map((certificate) => String(certificate.courseSlug ?? ""))
          .filter(Boolean)
      };
    })()
  ]);

  return (
    <LearningWorkbench
      initialCourses={courses}
      initialEnrolledSlugs={learnerData.enrolledSlugs}
      initialProgressBySlug={learnerData.progressBySlug}
      initialCertificateSlugs={learnerData.certificateSlugs}
    />
  );
}
