import Link from "next/link";
import { CalendarDays, Star, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CourseCardActions } from "@/components/ui/course-card-actions";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import {
  accessBadgeClass,
  accessLabel,
  courseAccessType
} from "@/lib/access-styles";
import { courseImageForCategory } from "@/lib/course-media";

function initials(value: string) {
  return value
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function compact(value = 0) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value);
}

function publishedDate(value?: string | Date) {
  if (!value) return "Published recently";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Published recently";
  return `Published ${new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date)}`;
}

export type CourseCardCourse = {
  title: string;
  slug: string;
  level: string;
  category?: string;
  price: string;
  rating: number;
  image: string;
  instructor?: string;
  instructorAvatar?: string;
  instructorVerified?: boolean;
  learners?: number;
  publishedAt?: string | Date;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  accessType?: string;
  pricingType?: string;
};

export function CourseCard({ course }: { course: CourseCardCourse }) {
  const accessType = courseAccessType(course);
  const href = `/courses/${course.slug}`;
  const instructor = course.instructor || "MR Creativist";

  return (
    <Card data-course-card className="h-full overflow-visible rounded-lg">
      <Link href={href} className="block">
        <div className="relative aspect-video overflow-hidden rounded-t-lg">
          <SafeImage
            src={course.image}
            fallbackSrc={courseImageForCategory(course.category)}
            alt={course.title}
            fill
            sizes="(min-width: 1440px) 28vw, (min-width: 768px) 33vw, 100vw"
            className="object-cover"
          />
        </div>
      </Link>
      <CardContent className="p-3">
        <div className="flex items-start gap-3">
          <span className="relative mt-0.5 grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[hsl(var(--primary))]/10 text-xs font-black text-[hsl(var(--primary))]">
            {course.instructorAvatar ? (
              <SafeImage
                src={course.instructorAvatar}
                alt={instructor}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              initials(instructor)
            )}
          </span>
          <div className="min-w-0 flex-1">
            <Link href={href} className="block">
              <h3
                className="truncate text-sm font-black leading-5 sm:text-base"
                title={course.title}
              >
                {course.title}
              </h3>
            </Link>
            <p className="mt-1 inline-flex max-w-full items-center gap-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
              <span className="truncate">{instructor}</span>
              {course.instructorVerified ? (
                <VerifiedMark
                  label="Verified instructor"
                  className="size-3.5"
                />
              ) : null}
            </p>
            <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[0.68rem] font-bold text-[hsl(var(--muted-foreground))]">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Users className="size-3.5" />
                {compact(course.learners)} students
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                {Number(course.rating ?? 0).toFixed(1)} rating
              </span>
              <span className="inline-flex max-w-full items-center gap-1 whitespace-nowrap">
                <CalendarDays className="size-3.5 shrink-0" />
                <span className="truncate">
                  {publishedDate(course.publishedAt ?? course.createdAt)}
                </span>
              </span>
              <Badge
                className={`h-5 px-1.5 text-[0.65rem] ${accessBadgeClass(accessType)}`}
              >
                {accessLabel(accessType)}
              </Badge>
            </div>
          </div>
          <CourseCardActions title={course.title} href={href} />
        </div>
      </CardContent>
    </Card>
  );
}
