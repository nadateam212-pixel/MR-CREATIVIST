import type { Metadata } from "next";
import { CatalogExperience } from "@/components/platform/catalog-experience";
import { getCourses } from "@/lib/platform-db";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Explore MR Creativist free and paid online courses for AI, business, marketplace, freelancing, multimedia, consulting and certificates in Rwanda, Africa and Canada."
};

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const result = await getCourses({ limit: 120, noCache: true });
  const courses = Array.isArray(result)
    ? result.filter(
        (course) =>
          course &&
          typeof course.slug === "string" &&
          typeof course.title === "string"
      )
    : [];

  return <CatalogExperience mode="courses" courses={courses} />;
}
