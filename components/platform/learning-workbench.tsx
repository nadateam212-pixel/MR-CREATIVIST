"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  FileCheck2,
  Lock,
  Play,
  Unlock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriceDisplay } from "@/components/ui/price-display";
import { Progress } from "@/components/ui/progress";
import { SafeImage } from "@/components/ui/safe-image";
import { courseImageForCategory } from "@/lib/course-media";
import {
  type CourseChapterDraft,
  usePlatformStore
} from "@/hooks/use-platform-store";

type CourseCatalogItem = {
  title: string;
  slug: string;
  level: string;
  category: string;
  price: string;
  rating: number;
  learners: number;
  duration: string;
  lessons: number;
  progress: number;
  instructor: string;
  certificate: string;
  image: string;
  outcomes: string[];
  chapters: string[];
  tools: string[];
  status?: string;
};

export function LearningWorkbench({
  initialCourses = [],
  initialEnrolledSlugs = [],
  initialProgressBySlug = {},
  initialCertificateSlugs = []
}: {
  initialCourses?: CourseCatalogItem[];
  initialEnrolledSlugs?: string[];
  initialProgressBySlug?: Record<string, number>;
  initialCertificateSlugs?: string[];
}) {
  const courseProgress = usePlatformStore((state) => state.courseProgress);
  const certificates = usePlatformStore((state) => state.certificates);
  const createdCourses = usePlatformStore((state) => state.createdCourses);
  const courseChapters = usePlatformStore((state) => state.courseChapters);
  const completedChapters = usePlatformStore(
    (state) => state.completedChapters
  );
  const courseScores = usePlatformStore((state) => state.courseScores);
  const activeEnrollmentSlugs = useMemo(
    () => new Set(initialEnrolledSlugs),
    [initialEnrolledSlugs]
  );
  const certifiedCourseSlugs = useMemo(
    () =>
      new Set([
        ...initialCertificateSlugs,
        ...certificates.map((certificate) => certificate.courseSlug)
      ]),
    [certificates, initialCertificateSlugs]
  );

  const courseCatalog = useMemo(
    () => [
      ...initialCourses,
      ...createdCourses.filter((course) => course.status === "published")
    ],
    [createdCourses, initialCourses]
  );
  const enrolledCourses = useMemo(
    () =>
      courseCatalog.filter((course) => activeEnrollmentSlugs.has(course.slug)),
    [activeEnrollmentSlugs, courseCatalog]
  );
  const availableCourses = enrolledCourses;
  const progressForCourse = (course: CourseCatalogItem) =>
    Math.min(
      100,
      Math.max(
        Number(course.progress ?? 0),
        Number(initialProgressBySlug[course.slug] ?? 0),
        Number(courseProgress[course.slug] ?? 0)
      )
    );
  const getChapters = (
    course: (typeof courseCatalog)[number]
  ): CourseChapterDraft[] =>
    courseChapters[course.slug] ??
    course.chapters.map((chapter, index) => ({
      id: `${course.slug}-${index + 1}`,
      courseSlug: course.slug,
      title: chapter,
      description: `${chapter} lessons, resources, quiz checks, and completion tracking.`,
      order: index + 1,
      estimatedMinutes: 35 + index * 10,
      requiredScore: Math.min(85, index * 20),
      isLocked: index > 0
    }));

  if (courseCatalog.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <BookOpen className="mx-auto mb-4 size-8 text-[hsl(var(--primary))]" />
          <h2 className="text-xl font-semibold">No courses yet</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[hsl(var(--muted-foreground))]">
            Publish a course to populate the learning workbench.
          </p>
          <Button asChild className="mt-5">
            <Link href="/courses">Browse courses</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const averageProgress =
    availableCourses.length > 0
      ? Math.round(
          availableCourses.reduce(
            (total, course) => total + progressForCourse(course),
            0
          ) / availableCourses.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <section className="mobile-metric-strip grid gap-4 lg:grid-cols-4">
        {[
          {
            label: "Enrolled courses",
            value: enrolledCourses.length,
            icon: BookOpen
          },
          {
            label: "Average progress",
            value: `${averageProgress}%`,
            icon: Play
          },
          {
            label: "Certificates",
            value: certifiedCourseSlugs.size,
            icon: Award
          },
          { label: "Pending tests", value: 3, icon: FileCheck2 }
        ].map((metric) => (
          <Card key={metric.label}>
            <CardContent className="p-5">
              <metric.icon className="mb-4 size-5 text-[hsl(var(--primary))]" />
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                {metric.label}
              </p>
              <p className="mt-1 text-3xl font-semibold">{metric.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>Learning path</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {availableCourses.length ? (
              availableCourses.map((course) => {
                const chapters = getChapters(course);
                const completed = completedChapters[course.slug] ?? [];
                const localChapterProgress =
                  chapters.length > 0
                    ? Math.round((completed.length / chapters.length) * 100)
                    : 0;
                const progress = Math.max(
                  localChapterProgress,
                  progressForCourse(course)
                );
                const score =
                  courseScores[course.slug] ?? Math.max(60, progress);
                const certified = certifiedCourseSlugs.has(course.slug);

                return (
                  <div
                    key={course.slug}
                    className="grid gap-4 rounded-lg border border-[hsl(var(--border))] p-4 md:grid-cols-[11rem_1fr]"
                  >
                    <div className="relative aspect-video overflow-hidden rounded-md md:aspect-square">
                      <SafeImage
                        src={course.image}
                        fallbackSrc={courseImageForCategory(course.category)}
                        alt={course.title}
                        fill
                        sizes="176px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap gap-2">
                            <Badge>{course.level}</Badge>
                            <Badge>{course.certificate}</Badge>
                          </div>
                          <h2 className="mt-3 text-xl font-semibold">
                            {course.title}
                          </h2>
                          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                            {course.lessons} lessons by {course.instructor}
                          </p>
                        </div>
                        <p className="text-2xl font-semibold text-[hsl(var(--primary))]">
                          {progress}%
                        </p>
                      </div>
                      <Progress value={progress} className="mt-4" />
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {chapters.map((chapter, index) => {
                          const done = completed.includes(chapter.id);
                          const previousDone =
                            index === 0 ||
                            completed.includes(chapters[index - 1]?.id);
                          const unlocked =
                            !chapter.isLocked ||
                            (previousDone && score >= chapter.requiredScore);

                          return (
                            <Link
                              key={chapter.id}
                              href={`/courses/${course.slug}`}
                              className="rounded-md border border-[hsl(var(--border))] p-3 text-sm transition hover:bg-[hsl(var(--muted))]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium">
                                  {chapter.title}
                                </span>
                                {done ? (
                                  <CheckCircle2 className="size-4 text-[hsl(var(--primary))]" />
                                ) : unlocked ? (
                                  <Unlock className="size-4 text-[hsl(var(--primary))]" />
                                ) : (
                                  <Lock className="size-4 text-[hsl(var(--muted-foreground))]" />
                                )}
                              </div>
                              <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
                                Needs {chapter.requiredScore}% score -{" "}
                                {chapter.estimatedMinutes} min
                              </p>
                            </Link>
                          );
                        })}
                      </div>
                      <div className="mobile-course-actions mt-5 flex gap-2">
                        <Button asChild>
                          <Link href={`/courses/${course.slug}`}>
                            <Play className="size-4" />
                            Continue
                          </Link>
                        </Button>
                        <Button asChild variant="outline">
                          <Link href={`/courses/${course.slug}`}>
                            <FileCheck2 className="size-4" />
                            Take quiz
                          </Link>
                        </Button>
                        <Button asChild variant="outline">
                          <Link href={`/courses/${course.slug}`}>
                            <Brain className="size-4" />
                            Generate quiz
                          </Link>
                        </Button>
                        {progress >= 90 ? (
                          <Button asChild variant="outline">
                            <Link href="/dashboard/certificates">
                              {certified ? (
                                <CheckCircle2 className="size-4" />
                              ) : (
                                <Award className="size-4" />
                              )}
                              {certified ? "Certified" : "Finish certificate"}
                            </Link>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-lg border border-dashed border-[hsl(var(--border))] p-8 text-center">
                <BookOpen className="mx-auto size-7 text-[hsl(var(--primary))]" />
                <h2 className="mt-3 font-semibold">
                  No active course enrollment
                </h2>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                  Enroll in a free course or complete payment for a paid course.
                  It will appear here automatically.
                </p>
                <Button asChild className="mt-4">
                  <Link href="/courses">Browse courses</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recommended next courses</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {courseCatalog
            .filter((course) => !activeEnrollmentSlugs.has(course.slug))
            .slice(0, 3)
            .map((course) => (
              <div
                key={course.slug}
                className="rounded-lg border border-[hsl(var(--border))] p-4"
              >
                <Badge>{course.category}</Badge>
                <h3 className="mt-3 font-semibold">{course.title}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-1 text-sm text-[hsl(var(--muted-foreground))]">
                  <PriceDisplay
                    price={course.price}
                    className="text-sm font-medium"
                  />
                  <span>- {course.duration}</span>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button asChild size="sm">
                    <Link href={`/courses/${course.slug}`}>View course</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/courses/${course.slug}`}>Preview</Link>
                  </Button>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
