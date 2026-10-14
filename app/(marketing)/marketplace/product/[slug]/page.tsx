import type { Metadata } from "next";
import { ProductDetailExperience } from "@/components/platform/product-detail-experience";
import { getProductBySlug, getProducts } from "@/lib/platform-db";
import { absoluteUrl } from "@/lib/site-url";

function text(value: unknown, fallback = "") {
  const next = String(value ?? "").trim();
  return next || fallback;
}

function productKeywords(product: Awaited<ReturnType<typeof getProductBySlug>>) {
  return [
    product?.name,
    product?.category,
    product?.type,
    product?.seller,
    "MR Creativist marketplace",
    "buy online Rwanda",
    "online marketplace Canada",
    "digital products Africa"
  ].filter(Boolean) as string[];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Product",
      description: "Marketplace product on MR Creativist."
    };
  }

  const title = text(product.name, "Marketplace product");
  const description = text(product.description, `${title} on MR Creativist marketplace.`);
  const image = text(product.image);
  const url = absoluteUrl(`/marketplace/product/${product.slug}`);

  return {
    title,
    description,
    keywords: productKeywords(product),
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

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, products] = await Promise.all([
    getProductBySlug(slug),
    getProducts({ includeImages: true, limit: 24 })
  ]);
  const recommendations = product
    ? products.filter((item: { slug?: string; category?: string }) => item.slug !== product.slug && item.category === product.category).slice(0, 5)
    : [];

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description,
        image: product.images?.length ? product.images : product.image ? [product.image] : undefined,
        category: product.category,
        brand: { "@type": "Brand", name: "MR Creativist" },
        offers: {
          "@type": "Offer",
          url: absoluteUrl(`/marketplace/product/${product.slug}`),
          priceCurrency: product.price?.includes("FRW") ? "RWF" : "USD",
          price: Number(String(product.price ?? "").replace(/[^0-9.]/g, "")) || 0,
          availability: Number(product.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
        },
        aggregateRating:
          Number(product.rating ?? 0) > 0
            ? {
                "@type": "AggregateRating",
                ratingValue: Number(product.rating ?? 0),
                reviewCount: Math.max(1, Number(product.soldCount ?? product.downloads ?? 0))
              }
            : undefined
      }
    : null;

  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <ProductDetailExperience initialProduct={product} recommendations={recommendations} />
    </>
  );
}
