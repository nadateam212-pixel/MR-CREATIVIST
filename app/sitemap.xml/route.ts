import { NextResponse } from "next/server";
import { getBlogPosts, getConsultingServices, getCourses, getFreelancers, getGigs, getJobPosts, getProducts, getShopProfiles, slugify } from "@/lib/platform-db";
import connectMongoDB from "@/lib/mongodb";
import { getSiteUrl } from "@/lib/site-url";
import Product from "@/models/Product";

const routes = [
  "",
  "/courses",
  "/business-directory",
  "/jobs",
  "/ai-tools",
  "/marketplace",
  "/consulting",
  "/freelancers",
  "/blog",
  "/instructors",
  "/sellers",
  "/affiliate",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/terms",
  "/privacy",
  "/refund-policy",
  "/help-center",
  "/search"
];

type SitemapRecord = {
  slug?: string;
  category?: string;
  profileId?: string;
  id?: string;
  updatedAt?: string | Date;
};

// The DirectAdmin build runs without production database credentials, so this
// route must be rendered against the live database instead of being frozen at
// build time with an empty dynamic catalog.
export const dynamic = "force-dynamic";
export const revalidate = 0;

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function urlNode(baseUrl: string, route: string, priority = route === "" ? "1.0" : "0.8", changefreq = "weekly") {
  return `  <url>
    <loc>${escapeXml(`${baseUrl}${route}`)}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

async function getSitemapProducts() {
  const products = await getProducts({ includeImages: false, limit: 200 });
  if (products.length) return products;

  try {
    await connectMongoDB();
    return Product.find({ status: { $ne: "archived" } })
      .select("slug category updatedAt")
      .sort({ isFeatured: -1, updatedAt: -1, createdAt: -1 })
      .limit(200)
      .lean();
  } catch (error) {
    console.warn("Sitemap product query failed", error);
    return products;
  }
}

export async function GET() {
  const baseUrl = getSiteUrl();
  const [courses, products, posts, consultants, freelancers, jobs, shops, gigs] = await Promise.all([
    getCourses({ limit: 200 }),
    getSitemapProducts(),
    getBlogPosts({ limit: 200 }),
    getConsultingServices({ limit: 200 }),
    getFreelancers({ limit: 200 }),
    getJobPosts({ limit: 200 }),
    getShopProfiles({ limit: 200 }),
    getGigs({ limit: 200 })
  ]);
  const courseCategoryRoutes = Array.from(
    new Set(courses.map((course: SitemapRecord) => course.category).filter((category: unknown): category is string => Boolean(category)))
  )
    .map((category) => `/courses/categories/${slugify(category)}`);
  const productCategoryRoutes = Array.from(
    new Set(products.map((product: SitemapRecord) => product.category).filter((category: unknown): category is string => Boolean(category)))
  )
    .map((category) => `/marketplace/categories/${slugify(category)}`);
  const dynamicRoutes = [
    ...courses
      .filter((course: SitemapRecord) => Boolean(course.slug))
      .map((course: SitemapRecord) => `/courses/${course.slug}`),
    ...courseCategoryRoutes,
    ...products
      .filter((product: SitemapRecord) => Boolean(product.slug))
      .map((product: SitemapRecord) => `/marketplace/product/${product.slug}`),
    ...productCategoryRoutes,
    ...posts
      .filter((post: SitemapRecord) => Boolean(post.slug))
      .map((post: SitemapRecord) => `/blog/${post.slug}`),
    ...consultants
      .filter((consultant: SitemapRecord) => Boolean(consultant.slug))
      .map((consultant: SitemapRecord) => `/consulting/${consultant.slug}`),
    ...freelancers
      .filter((freelancer: SitemapRecord) => Boolean(freelancer.slug ?? freelancer.profileId ?? freelancer.id))
      .map((freelancer: SitemapRecord) => `/freelancers/${freelancer.slug ?? freelancer.profileId ?? freelancer.id}`),
    ...jobs
      .filter((job: SitemapRecord) => Boolean(job.slug))
      .map((job: SitemapRecord) => `/jobs/${encodeURIComponent(String(job.slug))}`),
    ...shops
      .filter((shop: SitemapRecord) => Boolean(shop.slug))
      .map((shop: SitemapRecord) => `/business-directory?q=${encodeURIComponent(String(shop.slug))}`),
    ...gigs
      .filter((gig: SitemapRecord) => Boolean(gig.slug))
      .map((gig: SitemapRecord) => `/freelancers?q=${encodeURIComponent(String(gig.slug))}`)
  ].filter(Boolean);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...routes, ...dynamicRoutes].map((route) => urlNode(baseUrl, route)).join("\n")}
</urlset>`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/xml"
    }
  });
}
