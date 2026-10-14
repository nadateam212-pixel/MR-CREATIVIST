"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  PackageCheck,
  ShoppingCart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CourseCard } from "@/components/ui/course-card";
import { ProductCard } from "@/components/ui/product-card";
import { CategoryGrid } from "@/components/ui/category-grid";
import { ContentHeroCarousel } from "@/components/ui/content-hero-carousel";
import { useI18n } from "@/hooks/use-i18n";
import { usePlatformStore } from "@/hooks/use-platform-store";
import { courseAccessType } from "@/lib/access-styles";
import { courseCategories } from "@/lib/course-categories";

type CatalogMode = "courses" | "marketplace";

type CatalogCourse = {
  id?: string;
  title: string;
  slug: string;
  level: string;
  category: string;
  price: string;
  compareAt?: string;
  rating: number;
  learners: number;
  duration: string;
  lessons: number;
  instructor: string;
  instructorAvatar?: string;
  instructorVerified?: boolean;
  image: string;
  tools: string[];
  pricingType?: string;
  accessType?: string;
  likes?: number;
  publishedAt?: string | Date;
  createdAt?: string | Date;
  updatedAt?: string | Date;
};

type CatalogProduct = {
  id?: string;
  sellerId?: string;
  name: string;
  slug: string;
  type: string;
  category: string;
  subcategory?: string;
  brand?: string;
  variant?: string;
  condition?: string;
  description?: string;
  price: string;
  compareAt?: string;
  seller: string;
  stock: number;
  rating: number;
  ratingCount?: number;
  downloads: number;
  soldCount?: number;
  delivery: string;
  deliveryEstimate?: string;
  image: string;
  images?: string[];
  location?: string;
  tools: string[];
  tags?: string[];
  isVerified?: boolean;
  sellerVerified?: boolean;
  sellerEmail?: string;
  sellerPhone?: string;
  isFeatured?: boolean;
};

const courseFilterChips = [
  "All",
  "Premium",
  "Paid",
  "Free",
  ...courseCategories
];

export function CatalogExperience({
  mode,
  courses = [],
  products = []
}: {
  mode: CatalogMode;
  courses?: CatalogCourse[];
  products?: CatalogProduct[];
}) {
  const [activeFilter, setActiveFilter] = useState("All");
  const { t } = useI18n();
  const cartCount = usePlatformStore((state) => state.cartCount);
  const isCourses = mode === "courses";

  const catalogCourses = useMemo(
    () => (Array.isArray(courses) ? courses.filter(Boolean) : []),
    [courses]
  );
  const catalogProducts = useMemo(
    () => (Array.isArray(products) ? products.filter(Boolean) : []),
    [products]
  );
  const filters = useMemo(
    () =>
      isCourses
        ? Array.from(
            new Set([
              ...courseFilterChips,
              ...catalogCourses.map((item) => item.category).filter(Boolean)
            ])
          )
        : [
            "All",
            ...Array.from(
              new Set(
                catalogProducts.map((item) => item.category).filter(Boolean)
              )
            )
          ],
    [catalogCourses, catalogProducts, isCourses]
  );

  const filteredCourses = catalogCourses.filter((course) => {
    const accessType = courseAccessType(course);
    return (
      (activeFilter === "All" ||
        course.category === activeFilter ||
        activeFilter.toLowerCase() === accessType ||
        `${course.title} ${course.category} ${course.level}`.toLowerCase().includes(activeFilter.toLowerCase()))
    );
  });
  const filteredProducts = catalogProducts.filter((product) => {
    return activeFilter === "All" || product.category === activeFilter;
  });

  const heroItems = isCourses ? catalogCourses.slice(0, 4) : catalogProducts.slice(0, 4);
  const heroSlides = heroItems.map((item) => isCourses ? {
    eyebrow: "Learn from experts",
    title: (item as CatalogCourse).title,
    accent: "Build real skills.",
    description: `${(item as CatalogCourse).category} · ${(item as CatalogCourse).level} · ${(item as CatalogCourse).instructor}`,
    image: (item as CatalogCourse).image,
    href: `/courses/${(item as CatalogCourse).slug}`,
    cta: "View course",
    secondaryHref: "/dashboard/my-courses",
    secondaryLabel: "My learning"
  } : {
    eyebrow: "Marketplace",
    title: (item as CatalogProduct).name,
    accent: "Shop with confidence.",
    description: `${(item as CatalogProduct).category} · sold by ${(item as CatalogProduct).seller}`,
    image: (item as CatalogProduct).image,
    href: `/marketplace/product/${(item as CatalogProduct).slug}`,
    cta: "View product",
    secondaryHref: "/seller",
    secondaryLabel: "Start selling"
  });

  return (
    <div
      data-catalog-mode={mode}
      className="catalog-native-page bg-[hsl(var(--background))] text-[hsl(var(--foreground))]"
    >
      <section className="app-frame py-4 lg:py-6">
        <ContentHeroCarousel slides={heroSlides} className="page-content-hero" />
        <div className="mt-3 flex justify-end gap-2">
            <Button asChild size="sm">
              <Link
                href={isCourses ? "/dashboard/my-courses" : "/marketplace/cart"}
              >
                {isCourses ? (
                  <BookOpen className="size-4" />
                ) : (
                  <ShoppingCart className="size-4" />
                )}
                {isCourses
                  ? t("course.myLearning")
                  : `${t("market.cart")} ${cartCount ? `(${cartCount})` : ""}`}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href={isCourses ? "/dashboard/certificates" : "/seller"}>
                <PackageCheck className="size-4" />
                {isCourses ? t("course.certificates") : t("market.sellerTools")}
              </Link>
            </Button>
        </div>
        <CategoryGrid categories={filters} active={activeFilter} onSelect={setActiveFilter} className="mt-4" />

        <div
          className={
            isCourses
              ? "mobile-directory-content card-grid-fill grid-catalog-courses mt-6"
              : "mobile-directory-content card-grid-fill grid-catalog-products mt-6"
          }
        >
          {isCourses && filteredCourses.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="p-8 text-center">
                <BookOpen className="mx-auto mb-3 size-8 text-[hsl(var(--primary))]" />
                <h2 className="text-xl font-semibold">
                  {t("course.noCourses")}
                </h2>
                <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
                  {t("course.noCoursesBody")}
                </p>
              </CardContent>
            </Card>
          ) : !isCourses && filteredProducts.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="p-8 text-center">
                <ShoppingCart className="mx-auto mb-3 size-8 text-[hsl(var(--primary))]" />
                <h2 className="text-xl font-semibold">
                  {t("market.noProducts")}
                </h2>
                <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
                  {t("market.noProductsBody")}
                </p>
              </CardContent>
            </Card>
          ) : isCourses ? (
            filteredCourses.map((course) => (
              <CourseCard key={course.slug} course={course} />
            ))
          ) : (
            filteredProducts.map((product, index) => (
              <ProductCard
                key={product.slug}
                product={product}
                priority={index < 8}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
