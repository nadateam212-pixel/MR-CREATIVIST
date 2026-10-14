import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { ProductBuyPanel } from "@/components/platform/product-buy-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getProductBySlug, getProducts } from "@/lib/platform-db";

export const metadata: Metadata = { title: "Buy Product" };

export default async function ProductBuyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, products] = await Promise.all([
    getProductBySlug(slug),
    getProducts({ includeImages: true, limit: 12 })
  ]);
  const recommendations = product
    ? products
        .filter((item: { slug?: string }) => item.slug !== product.slug)
        .sort(
          (left: { category?: string }, right: { category?: string }) =>
            Number(right.category === product.category) -
            Number(left.category === product.category)
        )
        .slice(0, 3)
    : [];

  return (
    <PageShell
      eyebrow="Product checkout"
      title={product ? `Buy ${product.name}` : "Buy product"}
      description="Product-specific checkout for digital downloads, physical goods, service products, and marketplace bundles."
    >
      {product ? (
        <ProductBuyPanel product={product} recommendations={recommendations} />
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-[hsl(var(--muted-foreground))]">This product is not available yet.</p>
            <Button asChild className="mt-5">
              <Link href="/marketplace">Back to marketplace</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </PageShell>
  );
}
