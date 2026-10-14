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
import {
  BusinessCard,
  type BusinessCardData
} from "@/components/ui/business-card";
import { CourseCard } from "@/components/ui/course-card";
import {
  FreelancerCard,
  type FreelancerCardData
} from "@/components/ui/freelancer-card";
import { JobCard, type JobCardData } from "@/components/ui/job-card";
import {
  ProductCard,
  type ProductCardProduct
} from "@/components/ui/product-card";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { ContentHeroCarousel } from "@/components/ui/content-hero-carousel";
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
const HOME_SECTION_LIMITS = {
  courses: 10,
  products: 20,
  freelancers: 4,
  jobs: 4,
  businesses: 8,
  gigs: 5
} as const;

const mobileHomeActions = [
  { href: "/courses", label: "Courses", icon: PlayCircle, tone: "blue" },
  {
    href: "/marketplace",
    label: "Marketplace",
    icon: ShoppingBag,
    tone: "orange"
  },
  { href: "/jobs", label: "Jobs", icon: BriefcaseBusiness, tone: "cyan" },
  { href: "/freelancers", label: "Freelancers", icon: Users, tone: "violet" },
  {
    href: "/business-directory",
    label: "Business",
    icon: Building2,
    tone: "green"
  },
  { href: "/ai-tools", label: "AI Studio", icon: Sparkles, tone: "indigo" }
];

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
  rating?: number;
  level?: string;
  category?: string;
  publishedAt?: string | Date;
  compareAt?: string;
  description?: string;
  stock?: number;
  soldCount?: number;
  delivery?: string;
  sellerId?: string;
  sellerPhone?: string;
  checkoutVerified?: boolean;
  tools?: string[];
  applicationDeadline?: string | Date;
  status?: string;
  source?: RankedItem;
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
    rating: numberValue(course.rating),
    level: textValue(course.level, "Beginner"),
    category: textValue(course.category),
    price: textValue(course.price),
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
    meta: `${formatCompact(numberValue(product.soldCount ?? product.downloads))} sales`,
    image: textValue(product.image, brand.logo),
    icon: ShoppingBag,
    badge: textValue(product.category, "Product"),
    price: textValue(product.price),
    compareAt: textValue(product.compareAt),
    description: textValue(product.description),
    category: textValue(product.category),
    stock: numberValue(product.stock),
    rating: numberValue(product.rating),
    soldCount: numberValue(product.soldCount ?? product.downloads),
    delivery: textValue(product.delivery),
    sellerId: textValue(product.sellerId),
    sellerPhone: textValue(product.sellerPhone),
    checkoutVerified: Boolean(product.isVerified || product.sellerVerified),
    tools: Array.isArray(product.tools)
      ? product.tools.map((tool) => textValue(tool)).filter(Boolean)
      : [],
    source: product,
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
    source: freelancer,
    weight: 1.5
  };
}

function jobRecord(job: RankedItem): HomeRecord {
  const slug = textValue(job.slug);
  return {
    key: `job-${slug || job.title}`,
    href: slug ? `/jobs/${slug}` : "/jobs",
    brand: "Job",
    title: textValue(job.title, "Open job"),
    subtitle: textValue(job.companyName, "Hiring company"),
    meta: textValue(job.location, "Remote"),
    image: textValue(job.companyLogo, ""),
    icon: BriefcaseBusiness,
    badge: textValue(job.employmentType, "Job"),
    verified: Boolean(job.isFeatured),
    applicationDeadline: textValue(job.applicationDeadline) || undefined,
    status: textValue(job.status),
    media: "cover",
    source: job,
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
    source: shop,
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
      <CourseCard
        course={{
          title: record.title,
          slug: record.href.replace(/^\/courses\//, ""),
          level: record.level || "Beginner",
          category: record.category,
          price: record.price || "FRW 0",
          rating: record.rating ?? 0,
          image: record.image,
          instructor: record.subtitle,
          instructorAvatar: record.instructorAvatar,
          instructorVerified: record.verified,
          learners: record.students,
          publishedAt: record.publishedAt,
          accessType: record.badge
        }}
      />
    );
  }

  if (record.brand === "Product") {
    if (record.source) {
      return (
        <ProductCard
          priority={priority}
          product={record.source as ProductCardProduct}
        />
      );
    }
    return (
      <ProductCard
        priority={priority}
        product={{
          name: record.title,
          slug: record.href.replace(/^\/marketplace\/product\//, ""),
          type: "Product",
          category: record.category || record.badge,
          description: record.description,
          price: record.price || "FRW 0",
          compareAt: record.compareAt,
          seller: record.subtitle,
          sellerId: record.sellerId,
          sellerPhone: record.sellerPhone,
          stock: record.stock,
          rating: record.rating,
          soldCount: record.soldCount,
          delivery: record.delivery,
          image: record.image,
          tools: record.tools,
          isVerified: record.checkoutVerified,
          sellerVerified: record.checkoutVerified
        }}
      />
    );
  }

  if (record.brand === "Freelancer" && record.source) {
    return (
      <FreelancerCard
        freelancer={record.source as FreelancerCardData}
        priority={priority}
      />
    );
  }

  if (record.brand === "Business" && record.source) {
    return (
      <BusinessCard
        business={record.source as BusinessCardData}
        priority={priority}
      />
    );
  }

  if (record.brand === "Job" && record.source) {
    return <JobCard job={record.source as JobCardData} priority={priority} />;
  }

  return (
    <Link
      href={record.href}
      data-home-brand={record.brand}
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

// Retained as a compatible fallback for older cached mobile shells.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function MobileHomeHero({ course }: { course?: HomeRecord }) {
  return (
    <section className="pwa-mobile-home" aria-label="MR Creativist mobile home">
      <div className="pwa-mobile-hero">
        <SafeImage
          src="/images/mr-creativist-mobile-hero-v2.png"
          alt="Smiling MR Creativist creator"
          fill
          sizes="100vw"
          priority
          fetchPriority="high"
          className="object-cover"
        />
        <div className="pwa-mobile-hero-shade" />
        <div className="pwa-mobile-hero-copy">
          <span className="pwa-mobile-hero-brand">
            <span className="relative size-8 overflow-hidden rounded-lg">
              <SafeImage
                src={brand.logo}
                alt=""
                fill
                sizes="32px"
                className="object-cover"
              />
            </span>
            MR CREATIVIST
          </span>
          <h1>
            Skills.
            <br />
            Opportunities.
            <br />
            Real Growth.
          </h1>
          <p>Learn, work, sell and grow in one place.</p>
          <Link href="/courses" className="pwa-mobile-hero-button">
            Explore now <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="pwa-mobile-quick-grid">
        {mobileHomeActions.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="pwa-mobile-quick-card"
            >
              <span data-tone={item.tone}>
                <Icon className="size-5" />
              </span>
              <strong>{item.label}</strong>
            </Link>
          );
        })}
      </div>

      {course ? (
        <div className="pwa-mobile-continue">
          <SectionTitle title="Continue learning" href="/courses" />
          <Link href={course.href} className="pwa-mobile-continue-card">
            <span className="relative h-[5.4rem] w-[6.75rem] shrink-0 overflow-hidden rounded-xl">
              <SafeImage
                src={course.image}
                alt={course.title}
                fill
                sizes="108px"
                className="object-cover"
              />
              <span className="absolute bottom-2 left-2 grid size-7 place-items-center rounded-full bg-[hsl(var(--primary))] text-white">
                <PlayCircle className="size-4" />
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <strong className="line-clamp-2">{course.title}</strong>
              <small>{course.subtitle}</small>
              <span className="pwa-mobile-progress">
                <i />
              </span>
              <small className="flex justify-between">
                <span>Continue course</span>
                <span>60%</span>
              </small>
            </span>
          </Link>
        </div>
      ) : null}
    </section>
  );
}

function SectionGrid({
  title,
  href,
  records,
  variant,
  priority = false
}: {
  title: string;
  href: string;
  records: HomeRecord[];
  variant:
    | "courses"
    | "products"
    | "freelancers"
    | "jobs"
    | "businesses"
    | "gigs";
  priority?: boolean;
}) {
  if (!records.length) return null;

  return (
    <section data-home-section={variant}>
      <SectionTitle title={title} href={href} />
      <div className={`home-section-grid home-section-grid-${variant}`}>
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
      getProducts({ includeImages: true, limit: HOME_QUERY_LIMIT }),
      getFreelancers({ limit: HOME_QUERY_LIMIT }),
      getJobPosts({ limit: HOME_QUERY_LIMIT }),
      getShopProfiles({ limit: HOME_QUERY_LIMIT }),
      getGigs({ limit: HOME_QUERY_LIMIT })
    ]
  );

  const courseRecords = topItems(courses, courseScore)
    .slice(0, HOME_SECTION_LIMITS.courses)
    .map(courseRecord);
  const productRecords = topItems(products, productScore)
    .slice(0, HOME_SECTION_LIMITS.products)
    .map(productRecord);
  const freelancerRecords = topItems(freelancers, freelancerScore)
    .slice(0, HOME_SECTION_LIMITS.freelancers)
    .map(freelancerRecord);
  const jobRecords = topItems(jobs, freshFeaturedScore)
    .slice(0, HOME_SECTION_LIMITS.jobs)
    .map(jobRecord);
  const businessRecords = topItems(shops, freshFeaturedScore)
    .slice(0, HOME_SECTION_LIMITS.businesses)
    .map(businessRecord);
  const gigRecords = topItems(
    gigs.filter((gig: RankedItem) => gig.status === "published"),
    freshFeaturedScore
  )
    .slice(0, HOME_SECTION_LIMITS.gigs)
    .map(gigRecord);
  const heroRecords = [
    courseRecords[0],
    productRecords[0],
    freelancerRecords[0],
    jobRecords[0],
    businessRecords[0]
  ].filter(Boolean) as HomeRecord[];
  return (
    <div className="app-frame home-page-shell space-y-6 py-3 sm:py-5">
      <ContentHeroCarousel
        slides={heroRecords.map((record) => ({
          eyebrow: "One platform. More opportunities.",
          title: record.title,
          accent:
            record.brand === "Course"
              ? "Learn. Grow."
              : record.brand === "Product"
                ? "Shop. Sell."
                : "Work. Connect.",
          description: `${record.subtitle} - ${record.meta}`,
          image: record.image,
          href: record.href,
          cta: `Explore ${record.brand.toLowerCase()}`,
          secondaryHref: "/studio",
          secondaryLabel: "Start creating"
        }))}
      />
      <div className="home-quick-actions">
        {mobileHomeActions.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <span data-tone={item.tone}>
                <Icon className="size-4" />
              </span>
              <strong>{item.label}</strong>
            </Link>
          );
        })}
      </div>
      <SectionGrid
        title="Featured Courses"
        href="/courses"
        records={courseRecords}
        variant="courses"
        priority
      />
      <SectionGrid
        title="Popular Products"
        href="/marketplace"
        records={productRecords}
        variant="products"
      />
      <SectionGrid
        title="Hire Top Freelancers"
        href="/freelancers"
        records={freelancerRecords}
        variant="freelancers"
      />
      <SectionGrid
        title="Listed Businesses"
        href="/business-directory"
        records={businessRecords}
        variant="businesses"
      />
      <SectionGrid
        title="Latest Job Opportunities"
        href="/jobs"
        records={jobRecords}
        variant="jobs"
      />
      <SectionGrid
        title="Top Gigs"
        href="/freelancers"
        records={gigRecords}
        variant="gigs"
      />
    </div>
  );
}
