import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { CourseEnrollmentPanel } from "@/components/platform/course-enrollment-panel";
import { getCourseBySlug } from "@/lib/platform-db";

export const metadata: Metadata = {
  title: "Course Enrollment"
};

export default async function CourseEnrollPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { slug } = await params;
  const { returnTo } = await searchParams;
  const course = await getCourseBySlug(slug);

  return (
    <PageShell
      eyebrow="Enrollment"
      title="Complete your enrollment"
      description="Review the course, choose a payment method, and unlock your lessons."
    >
      <CourseEnrollmentPanel slug={slug} course={course} returnTo={returnTo} />
    </PageShell>
  );
}
