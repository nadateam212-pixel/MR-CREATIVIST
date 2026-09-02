import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  Users
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { LocalizedPrice } from "@/components/platform/localized-price";
import { CourseCardActions } from "@/components/ui/course-card-actions";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { accessBadgeClass } from "@/lib/access-styles";
import { brand } from "@/lib/brand";
import {
  getCourses,
  getFreelancers,
  getGigs,
  getJobPosts,
  getProducts,
  getShopProfiles
} from "@/lib/platform-db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const HOME_QUERY_LIMIT = 72;
const HOME_SECTION_LIMIT = 12;

type RankedItem = {
  [key: string]: unknown;
  id?: string;
  profileId?: string;
  name?: string;
  title?: string;
  slug?: string;
  image?: string;
  ownerImage?: string;
  price?: string | number;
  category?: string;
  companyName?: string;
  location?: string;
  companyLogo?: string;
  coverImage?: string;
  logo?: string;
  ownerName?: string;
  packageName?: string;
  instructor?: string;
  instructorAvatar?: string;
  seller?: string;
  role?: string;
  city?: string;
  country?: string;
  employmentType?: string;
  deliveryDays?: number;
  isFeatured?: boolean;
  isVerified?: boolean;
  instructorVerified?: boolean;
  rating?: number;
  learners?: number;
  likes?: number;
  pricingType?: string;
  accessType?: string;
  downloads?: number;
  soldCount?: number;
  completed?: number;
  orders?: number;
  rate?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  productsOrServices?: unknown[];
};

type HomeRecord = {
  key: string;
  href: string;
  brand: "Course" | "Product" | "Freelancer" | "Job" | "Business" | "Gig";
  title: string;
  subtitle: string;
  meta: string;
  image: string;
  instructorAvatar?: string;
  icon: LucideIcon;
  badge?: string;
  badgeClass?: string;
  price?: string;
  verified?: boolean;
  media?: "cover" | "logo";
  students?: number;
  publishedAt?: string | Date;
  weight: number;
};

function brandBadgeClass(brandName: HomeRecord["brand"]) {
  switch (brandName) {
    case "Course":
      return "border-emerald-400/45 bg-emerald-500 text-white";
    case "Product":
      return "border-sky-400/45 bg-sky-500 text-white";
    case "Freelancer":
      return "border-violet-400/45 bg-violet-500 text-white";
    case "Job":
      return "border-amber-400/45 bg-amber-500 text-black";
    case "Business":
      return "border-rose-400/45 bg-rose-500 text-white";
    case "Gig":
      return "border-cyan-400/45 bg-cyan-500 text-black";
    default:
      return "border-[hsl(var(--primary))]/45 bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]";
  }
}

function textValue(value: unknown, fallback = "") {
  const text = String(value ?? "").trim();
  return text || fallback;
}

function numberValue(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function timeValue(value: unknown) {
  const time = value ? new Date(String(value)).getTime() : 0;
  return Number.isFinite(time) ? time / 10_000_000_000 : 0;
}

function topItems<T extends RankedItem>(
  items: T[],
  score: (item: T) => number
) {
  return [...items].sort((left, right) => score(right) - score(left));
}

function courseScore(course: RankedItem) {
  return (
    (course.isFeatured ? 100000 : 0) +
    numberValue(course.learners) * 2 +
    numberValue(course.rating) * 1000 +
    timeValue(course.updatedAt ?? course.createdAt)
  );
}

function productScore(product: RankedItem) {
  return (
    (product.isFeatured ? 100000 : 0) +
    numberValue(product.soldCount ?? product.downloads) * 3 +
    numberValue(product.rating) * 1000 +
    timeValue(product.updatedAt ?? product.createdAt)
  );
}

function freelancerScore(freelancer: RankedItem) {
  return (
    numberValue(freelancer.rating) * 1000 +
    numberValue(freelancer.completed) * 4 +
    timeValue(freelancer.updatedAt ?? freelancer.createdAt)
  );
}

function freshFeaturedScore(item: RankedItem) {
  return (
    (item.isFeatured ? 100000 : 0) +
    numberValue(item.rating) * 1000 +
    (item.productsOrServices?.length ?? 0) * 20 +
    timeValue(item.updatedAt ?? item.createdAt)
  );
}

function formatCompact(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value);
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function relativeCourseDate(value?: string | Date) {
  if (!value) return "Recently";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Recently";
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
  if (days < 1) return "Today";
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  if (days < 35) {
    const weeks = Math.floor(days / 7);
    return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
  }
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? "" : "s"} ago`;
}

function accessLabel(item: RankedItem) {
  const explicit = String(
    item.accessType ?? item.pricingType ?? ""
  ).toLowerCase();
  if (["premium", "subscription", "manual"].includes(explicit))
    return "Premium";
  if (explicit === "free") return "Free";
  const numericPrice = Number(String(item.price ?? "").replace(/[^0-9.]/g, ""));
  return numericPrice > 0 ? "Paid" : "Free";
}

function courseLikes(item: RankedItem) {
  return numberValue(
    item.likes ??
      Math.round(
        numberValue(item.learners) * 0.18 + numberValue(item.rating) * 24
      )
  );
}

function hrefFor(base: string, slug?: string) {
  return slug ? `${base}/${slug}` : base;
}

function rateLabel(rate: unknown) {
  const numeric = numberValue(rate);
  return numeric > 0
    ? `FRW ${numeric.toLocaleString("en")}/hr`
    : "Rate on request";
}

function courseRecord(course: RankedItem): HomeRecord {
  const access = accessLabel(course);
  const slug = textValue(course.slug);
  return {
    key: `course-${slug || course.title}`,
    href: hrefFor("/courses", slug),
    brand: "Course",
    title: textValue(course.title, "Course"),
    subtitle: textValue(course.instructor, "MR Creativist"),
    meta: `${formatCompact(numberValue(course.learners))} students - ${formatCompact(courseLikes(course))} likes`,
    image: textValue(course.image, brand.logo),
    instructorAvatar: textValue(course.instructorAvatar),
    icon: PlayCircle,
    badge: access,
    badgeClass: accessBadgeClass(access.toLowerCase()),
    verified: Boolean(course.instructorVerified),
    students: numberValue(course.learners),
    publishedAt: textValue(course.publishedAt ?? course.createdAt) || undefined,
    weight: 4
  };
}

function productRecord(product: RankedItem): HomeRecord {
  const slug = textValue(product.slug);
  return {
    key: `product-${slug || product.name}`,
    href: slug ? `/marketplace/product/${slug}` : "/marketplace",
    brand: "Product",
    title: textValue(product.name, "Product"),
    subtitle: textValue(product.seller ?? product.category, "Marketplace"),
    meta: `${formatCompact(numberValue(product.soldCount ?? product.downloads))} sold`,
    image: textValue(product.image, brand.logo),
    icon: ShoppingBag,
    badge: textValue(product.category, "Product"),
    price: textValue(product.price),
    weight: 1
  };
}

function freelancerRecord(freelancer: RankedItem): HomeRecord {
  const profileId = textValue(
    freelancer.slug ?? freelancer.profileId ?? freelancer.id
  );
  return {
    key: `freelancer-${profileId || freelancer.name}`,
    href: hrefFor("/freelancers", profileId),
    brand: "Freelancer",
    title: textValue(freelancer.name, "Freelancer"),
    subtitle: textValue(freelancer.role, "Creative professional"),
    meta: `${rateLabel(freelancer.rate)} - ${textValue(freelancer.location, "Remote")}`,
    image: textValue(freelancer.image, brand.logo),
    icon: Users,
    badge: `${Number(freelancer.rating ?? 0).toFixed(1)} rating`,
    verified: Boolean(freelancer.isVerified),
    weight: 1.5
  };
}

function jobRecord(job: RankedItem): HomeRecord {
  return {
    key: `job-${textValue(job.slug) || job.title}`,
    href: "/jobs",
    brand: "Job",
    title: textValue(job.title, "Open job"),
    subtitle: textValue(job.companyName, "Hiring company"),
    meta: textValue(job.location, "Remote"),
    image: textValue(job.companyLogo, ""),
    icon: BriefcaseBusiness,
    badge: textValue(job.employmentType, "Job"),
    verified: Boolean(job.isFeatured),
    media: "logo",
    weight: 2.5
  };
}

function businessRecord(shop: RankedItem): HomeRecord {
  const offerImage = Array.isArray(shop.productsOrServices)
    ? (shop.productsOrServices.find(
        (item): item is { image?: string } =>
          item !== null &&
          typeof item === "object" &&
          "image" in item &&
          Boolean((item as { image?: string }).image)
      )?.image ?? "")
    : "";
  return {
    key: `business-${textValue(shop.slug) || shop.name}`,
    href: "/business-directory",
    brand: "Business",
    title: textValue(shop.name, "Business"),
    subtitle: textValue(shop.category, "Business"),
    meta: [shop.city, shop.country].filter(Boolean).join(", ") || "Online",
    image: textValue(shop.coverImage ?? offerImage ?? shop.logo, brand.logo),
    icon: Building2,
    badge: `${Number(shop.rating ?? 0).toFixed(1)} rating`,
    verified: Boolean(shop.isVerified),
    media: shop.coverImage || offerImage ? "cover" : "logo",
    weight: 1
  };
}

function gigRecord(gig: RankedItem): HomeRecord {
  return {
    key: `gig-${textValue(gig.slug) || gig.title}`,
    href: "/freelancers",
    brand: "Gig",
    title: textValue(gig.title, "Freelancer gig"),
    subtitle: textValue(gig.ownerName ?? gig.packageName, "Gig"),
    meta: `${numberValue(gig.deliveryDays) || 1} day delivery`,
    image: textValue(gig.image ?? gig.ownerImage, brand.logo),
    icon: Sparkles,
    badge: textValue(gig.category, "Gig"),
    verified: Boolean(gig.isVerified),
    media: "cover",
    weight: 1
  };
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <h2 className="text-lg font-black text-[hsl(var(--foreground))]">
        {title}
      </h2>
      <Link
        href={href}
        className="text-sm font-bold text-[hsl(var(--foreground))] hover:text-[hsl(var(--primary))]"
      >
        View all{" "}
        <ArrowRight className="ml-1 inline size-4 text-[hsl(var(--primary))]" />
      </Link>
    </div>
  );
}

function HomeCard({
  record,
  priority = false
}: {
  record: HomeRecord;
  priority?: boolean;
}) {
  const Icon = record.icon;

  if (record.brand === "Course") {
    return (
      <article
        data-course-card
        className="reference-card h-full overflow-visible"
      >
        <Link href={record.href} className="block">
          <div className="reference-card-media aspect-video overflow-hidden rounded-t-lg">
            <SafeImage
              src={record.image}
              alt={record.title}
              fill
              sizes="(min-width: 1024px) 28vw, 100vw"
              priority={priority}
              fetchPriority={priority ? "high" : undefined}
              className="object-cover"
            />
          </div>
        </Link>
        <div className="flex items-start gap-3 p-3">
          <span className="relative mt-0.5 grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[hsl(var(--primary))]/10 text-xs font-black text-[hsl(var(--primary))]">
            {record.instructorAvatar ? (
              <SafeImage
                src={record.instructorAvatar}
                alt={record.subtitle}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              initials(record.subtitle || "MC")
            )}
          </span>
          <div className="min-w-0 flex-1">
            <Link href={record.href} className="block">
              <p className="line-clamp-2 text-sm font-black leading-5">
                {record.title}
              </p>
            </Link>
            <p className="mt-1 inline-flex max-w-full items-center gap-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
              <span className="truncate">{record.subtitle}</span>
              {record.verified ? (
                <VerifiedMark
                  label="Verified instructor"
                  className="size-3.5"
                />
              ) : null}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.68rem] font-semibold text-[hsl(var(--muted-foreground))]">
              <span>{formatCompact(record.students ?? 0)} students</span>
              <span aria-hidden>•</span>
              <span>{relativeCourseDate(record.publishedAt)}</span>
              <span aria-hidden>•</span>
              <span
                className={`rounded border px-1.5 py-0.5 ${record.badgeClass ?? ""}`}
              >
                {record.badge}
              </span>
            </div>
          </div>
          <CourseCardActions title={record.title} href={record.href} />
        </div>
      </article>
    );
  }

  return (
    <Link
      href={record.href}
      className="reference-card group flex h-full flex-col transition-colors hover:bg-[hsl(var(--muted))]/35"
    >
      <div
        className={`reference-card-media aspect-video ${record.media === "logo" ? "grid place-items-center p-4" : ""}`}
      >
        {record.image ? (
          <SafeImage
            src={record.image}
            alt={record.title}
            fill
            sizes="(min-width: 1024px) 28vw, 90vw"
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            className={
              record.media === "logo" ? "object-contain p-4" : "object-cover"
            }
          />
        ) : (
          <Icon className="absolute left-4 top-4 size-10 text-[hsl(var(--primary))]" />
        )}
        <span
          className={`absolute left-2 top-2 rounded-md border px-2 py-1 text-[0.66rem] font-black uppercase tracking-wide shadow-lg ${brandBadgeClass(record.brand)}`}
        >
          {record.brand}
        </span>
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-1 text-[0.68rem] font-black text-white">
          {record.badge || "Featured"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p className="reference-card-title line-clamp-2 min-h-10">
          {record.title}
        </p>
        <p className="mt-2 flex min-w-0 items-center gap-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          <span className="truncate">{record.subtitle}</span>
          {record.verified ? (
            <VerifiedMark label="Verified" className="size-3.5" />
          ) : null}
        </p>
        <p className="mt-2 line-clamp-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          {record.meta}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3 text-xs">
          {record.price ? (
            <LocalizedPrice
              value={record.price}
              className="font-black text-[hsl(var(--foreground))]"
            />
          ) : (
            <span
              className={
                record.badgeClass
                  ? `rounded-md border px-2 py-1 font-bold ${record.badgeClass}`
                  : "font-black text-[hsl(var(--foreground))]"
              }
            >
              {record.badge || "Open"}
            </span>
          )}
          <ArrowRight className="size-4 text-[hsl(var(--primary))] transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
}

function SectionGrid({
  title,
  href,
  records,
  priority = false
}: {
  title: string;
  href: string;
  records: HomeRecord[];
  priority?: boolean;
}) {
  if (!records.length) return null;

  return (
    <section>
      <SectionTitle title={title} href={href} />
      <div className="home-section-grid">
        {records.map((record, index) => (
          <HomeCard
            key={record.key}
            record={record}
            priority={priority && index < 8}
          />
        ))}
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [courses, products, freelancers, jobs, shops, gigs] = await Promise.all(
    [
      getCourses({ includeImage: true, limit: HOME_QUERY_LIMIT }),
      getProducts({ includeImages: false, limit: HOME_QUERY_LIMIT }),
      getFreelancers({ limit: HOME_QUERY_LIMIT }),
      getJobPosts({ limit: HOME_QUERY_LIMIT }),
      getShopProfiles({ limit: HOME_QUERY_LIMIT }),
      getGigs({ limit: HOME_QUERY_LIMIT })
    ]
  );

  const courseRecords = topItems(courses, courseScore)
    .slice(0, HOME_SECTION_LIMIT)
    .map(courseRecord);
  const productRecords = topItems(products, productScore)
    .slice(0, HOME_SECTION_LIMIT)
    .map(productRecord);
  const freelancerRecords = topItems(freelancers, freelancerScore)
    .slice(0, HOME_SECTION_LIMIT)
    .map(freelancerRecord);
  const jobRecords = topItems(jobs, freshFeaturedScore)
    .slice(0, HOME_SECTION_LIMIT)
    .map(jobRecord);
  const businessRecords = topItems(shops, freshFeaturedScore)
    .slice(0, HOME_SECTION_LIMIT)
    .map(businessRecord);
  const gigRecords = topItems(
    gigs.filter((gig: RankedItem) => gig.status === "published"),
    freshFeaturedScore
  )
    .slice(0, HOME_SECTION_LIMIT)
    .map(gigRecord);
  return (
    <div className="app-frame space-y-6 py-3 sm:py-5">
      <SectionGrid
        title="Featured Courses"
        href="/courses"
        records={courseRecords}
        priority
      />
      <SectionGrid title="Top Gigs" href="/freelancers" records={gigRecords} />
      <SectionGrid
        title="Popular Products"
        href="/marketplace"
        records={productRecords}
      />
      <SectionGrid title="Find Work" href="/jobs" records={jobRecords} />
      <SectionGrid
        title="Top Freelancers"
        href="/freelancers"
        records={freelancerRecords}
      />
      <SectionGrid
        title="Businesses"
        href="/business-directory"
        records={businessRecords}
      />
    </div>
  );
}
