import type { Metadata } from "next";
import type { Session } from "next-auth";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { CourseLearningEntry } from "@/components/platform/course-learning-entry";
import { CourseLearningWorkspace } from "@/components/platform/course-learning-workspace";
import { buildCourseStructure, getCourseLearningSnapshot } from "@/lib/learning-engine";
import { connectMongoDB } from "@/lib/mongodb";
import { getCourseBySlug } from "@/lib/platform-db";
import { absoluteUrl } from "@/lib/site-url";
import Course from "@/models/Course";
import User from "@/models/User";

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
  let session: Session | null = null;

  // Course access is public. A stale or malformed authentication cookie must
  // not prevent the learner from opening the course as a guest.
  try {
    session = await auth();
  } catch {
    session = null;
  }
  const listing = await getCourseBySlug(slug);
  let snapshot = null;

  // A learner-specific progress record must never take the public course
  // offline. If an old or malformed progress/enrollment record cannot be
  // loaded, render the same public course experience available to guests.
  if (session?.user) {
    try {
      snapshot = await getCourseLearningSnapshot(slug, session.user);
    } catch {
      snapshot = null;
    }
  }

  let course = snapshot?.course ?? null;
  let progress = snapshot?.progress ?? null;

  if (!course) {
    await connectMongoDB();
    const courseDoc = await Course.findOne({
      slug,
      status: "published"
    })
      .populate({
        path: "instructorId",
        select: "name email profileImage isVerified",
        model: User
      })
      .lean();
    if (!courseDoc) notFound();
    course = buildCourseStructure(courseDoc);
    progress = {
      completedLessonKeys: [],
      currentLessonKey: course.flatLessons[0]?.key ?? "",
      progressPercent: 0,
      status: "preview",
      certificateIssuedAt: null,
      lastActivityAt: null,
      events: [],
      studySecondsByLesson: {},
      lessonPositions: {},
      watchedSecondsByLesson: {},
      studySecondsByModule: {},
      moduleRequiredSeconds: {},
      totalStudySeconds: 0,
      quizAttempts: {}
    };
  }

  if (!course.totalLessons) {
    return (
      <CourseLearningEntry
        courseId={slug}
        learnerName={session?.user?.name ?? "Guest learner"}
        databaseMessage="This course does not have published lessons yet."
      />
    );
  }

  const jsonLd = listing
    ? {
        "@context": "https://schema.org",
        "@type": "Course",
        name: listing.title,
        description: listing.description,
        image: listing.image,
        provider: {
          "@type": "Organization",
          name: "MR Creativist",
          sameAs: absoluteUrl("/")
        },
        offers: {
          "@type": "Offer",
          url: absoluteUrl(`/courses/${listing.slug}`),
          priceCurrency: listing.price?.includes("FRW") ? "RWF" : "USD",
          price: Number(String(listing.price ?? "").replace(/[^0-9.]/g, "")) || 0,
          availability: "https://schema.org/InStock"
        },
        aggregateRating:
          Number(listing.rating ?? 0) > 0
            ? {
                "@type": "AggregateRating",
                ratingValue: Number(listing.rating ?? 0),
                reviewCount: Math.max(1, Number(listing.learners ?? 0))
              }
            : undefined
      }
    : null;

  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <CourseLearningWorkspace
        course={course}
        initialProgress={progress as unknown as Parameters<typeof CourseLearningWorkspace>[0]["initialProgress"]}
        enrolled={Boolean(snapshot?.enrolled || snapshot?.isCourseManager)}
        learnerName={session?.user?.name ?? "Guest learner"}
        learnerKey={session?.user?.id ?? session?.user?.email ?? `guest:${slug}`}
      />
    </>
  );
}
