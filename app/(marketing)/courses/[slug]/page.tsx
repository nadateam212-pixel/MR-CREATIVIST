import type { Metadata } from "next";
import { CourseDetailExperience } from "@/components/platform/course-detail-experience";
import { getCourseBySlug } from "@/lib/platform-db";
import { absoluteUrl } from "@/lib/site-url";

function text(value: unknown, fallback = "") {
  const next = String(value ?? "").trim();
  return next || fallback;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);

  if (!course) {
    return {
      title: "Course",
      description: "Online course on MR Creativist."
    };
  }

  const title = text(course.title, "MR Creativist course");
  const description = text(course.description, `${title} online course by ${text(course.instructor, "MR Creativist")}.`);
  const image = text(course.image);
  const url = absoluteUrl(`/courses/${course.slug}`);

  return {
    title,
    description,
    keywords: [
      title,
      course.category,
      course.level,
      course.instructor,
      "online course Rwanda",
      "online course Africa",
      "MR Creativist courses",
      "professional certificate course"
    ].filter(Boolean) as string[],
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: image ? [{ url: image, alt: title }] : undefined
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined
    }
  };
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);

  const jsonLd = course
    ? {
        "@context": "https://schema.org",
        "@type": "Course",
        name: course.title,
        description: course.description,
        image: course.image,
        provider: {
          "@type": "Organization",
          name: "MR Creativist",
          sameAs: absoluteUrl("/")
        },
        offers: {
          "@type": "Offer",
          url: absoluteUrl(`/courses/${course.slug}`),
          priceCurrency: course.price?.includes("FRW") ? "RWF" : "USD",
          price: Number(String(course.price ?? "").replace(/[^0-9.]/g, "")) || 0,
          availability: "https://schema.org/InStock"
        },
        aggregateRating:
          Number(course.rating ?? 0) > 0
            ? {
                "@type": "AggregateRating",
                ratingValue: Number(course.rating ?? 0),
                reviewCount: Math.max(1, Number(course.learners ?? 0))
              }
            : undefined
      }
    : null;

  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <CourseDetailExperience slug={slug} initialCourse={course} />
    </>
  );
}
