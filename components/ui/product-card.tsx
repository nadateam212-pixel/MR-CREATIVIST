"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  EyeOff,
  Heart,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  PackageCheck,
  Phone,
  Share2,
  ShoppingCart,
  Star,
  Truck
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Card, CardContent } from "@/components/ui/card";
import { PriceDisplay } from "@/components/ui/price-display";
import { SafeImage } from "@/components/ui/safe-image";
import { usePlatformStore } from "@/hooks/use-platform-store";
import {
  productDeliveryEstimate,
  productFulfillmentLabel
} from "@/lib/catalog-display";

export type ProductCardProduct = {
  id?: string;
  sellerId?: string;
  name: string;
  slug: string;
  type?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  variant?: string;
  condition?: string;
  description?: string;
  price: string;
  compareAt?: string;
  seller?: string;
  stock?: number;
  rating?: number;
  ratingCount?: number;
  downloads?: number;
  soldCount?: number;
  delivery?: string;
  deliveryEstimate?: string;
  image: string;
  images?: string[];
  location?: string;
  tools?: string[];
  tags?: string[];
  isVerified?: boolean;
  sellerVerified?: boolean;
  sellerPhone?: string;
  commentCount?: number;
};

function compact(value = 0) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(Math.max(0, value));
}

function numberFromPrice(value?: string) {
  const parsed = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function discountPercent(price?: string, compareAt?: string) {
  const current = numberFromPrice(price);
  const original = numberFromPrice(compareAt);
  if (!current || !original || original <= current) return 0;
  return Math.round(((original - current) / original) * 100);
}

function sellerMessageHref(product: ProductCardProduct) {
  return product.sellerId
    ? `/messages/${product.sellerId}?context=product&product=${encodeURIComponent(product.slug)}`
    : `/messages?context=product&product=${encodeURIComponent(product.slug)}`;
}

function phoneDigits(value?: string) {
  return String(value ?? "").replace(/[^0-9]/g, "");
}

export function ProductCard({
  product,
  priority = false
}: {
  product: ProductCardProduct;
  priority?: boolean;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hidden, setHidden] = useState(false);
  const addToCart = usePlatformStore((state) => state.addToCart);
  const href = `/marketplace/product/${product.slug}`;
  const buyHref = `${href}/buy`;
  const checkoutReady = Boolean(product.isVerified || product.sellerVerified);
  const available = Number(product.stock ?? 0) > 0;
  const discount = discountPercent(product.price, product.compareAt);
  const sold = Number(product.soldCount ?? product.downloads ?? 0);
  const rating = Number(product.rating ?? 0);
  const whatsappNumber = phoneDigits(product.sellerPhone);
  const attributes = useMemo(
    () =>
      [
        product.brand,
        product.variant,
        product.condition,
        product.subcategory,
        product.category,
        product.type,
        ...(product.tools ?? [])
      ]
        .map((value) => String(value ?? "").trim())
        .filter((value, index, list) => value && list.indexOf(value) === index)
        .slice(0, 3),
    [product]
  );
  const deliveryLabel = productDeliveryEstimate(product);
  const fulfillmentLabel = productFulfillmentLabel(product);

  if (hidden) return null;

  function handleAddToCart() {
    if (!available) {
      toast.error(`${product.name} is sold out.`);
      return;
    }
    if (!checkoutReady) {
      toast.message(
        "Contact the seller to confirm this product before checkout."
      );
      return;
    }
    addToCart(product.slug);
    toast.success(`${product.name} added to cart.`);
  }

  async function shareProduct() {
    const url = `${window.location.origin}${href}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Product link copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("The product link could not be shared.");
    } finally {
      setMoreOpen(false);
    }
  }

  function toggleSaved() {
    const nextSaved = !saved;
    setSaved(nextSaved);
    localStorage.setItem(
      `saved-product:${product.slug}`,
      nextSaved ? "1" : "0"
    );
    toast.success(
      nextSaved ? "Product saved." : "Product removed from saved items."
    );
    setMoreOpen(false);
  }

  return (
    <Card
      data-product-card
      className="product-card reference-card relative flex h-full min-w-0 flex-col overflow-visible rounded-xl"
    >
      <Link href={href} className="block overflow-hidden rounded-t-xl">
        <div className="relative aspect-square w-full overflow-hidden bg-[hsl(var(--muted))]">
          <SafeImage
            src={product.image}
            alt={product.name}
            fill
            sizes="(min-width: 1600px) 18vw, (min-width: 1024px) 23vw, (min-width: 640px) 40vw, 92vw"
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            className="object-cover transition-transform duration-300 hover:scale-[1.03]"
          />
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              toggleSaved();
            }}
            className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-black/65 text-white shadow-lg backdrop-blur-sm"
            aria-label={saved ? "Remove from saved items" : "Save product"}
          >
            <Heart
              className={`size-4 ${saved ? "fill-rose-500 text-rose-500" : ""}`}
            />
          </button>
          <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-1 text-[0.68rem] font-black text-white backdrop-blur-sm">
            {(product.images?.length || 1) > 1
              ? `▣ ${product.images?.length}`
              : deliveryLabel}
          </span>
        </div>
      </Link>

      <CardContent className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <Link
            href={href}
            className="block min-w-0 flex-1"
            title={product.name}
          >
            <h3 className="truncate text-sm font-black leading-5 hover:text-[hsl(var(--primary))]">
              {product.name}
            </h3>
          </Link>
          <span className="flex shrink-0 items-center gap-1 text-[0.68rem] font-black">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {rating.toFixed(1)}
          </span>
        </div>

        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <PriceDisplay
            price={product.price}
            compareAt={product.compareAt}
            className="text-base font-black text-[hsl(var(--primary))]"
            compareAtClassName="text-[0.68rem]"
          />
          {discount ? (
            <span className="rounded bg-red-500 px-1.5 py-0.5 text-[0.62rem] font-black text-white">
              -{discount}%
            </span>
          ) : null}
        </div>

        <div className="product-card-meta-grid">
          <span className={available ? "text-emerald-600" : "text-red-500"}>
            <PackageCheck className="size-3.5 shrink-0" />
            <span className="truncate">
              {available ? "Available" : "Sold out"}
            </span>
          </span>
          <span>
            <ShoppingCart className="size-3.5 shrink-0" />
            <span className="truncate">{compact(sold)} sales</span>
          </span>
          <span>
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">
              {product.location || "Kigali, Rwanda"}
            </span>
          </span>
        </div>

        {product.description ? (
          <p className="line-clamp-2 min-h-9 text-xs font-medium leading-[1.15rem] text-[hsl(var(--muted-foreground))]">
            {product.description}
          </p>
        ) : null}

        {attributes.length ? (
          <div
            className="flex min-w-0 gap-1 overflow-hidden"
            aria-label="Product attributes"
          >
            {attributes.map((attribute) => (
              <span
                key={attribute}
                title={attribute}
                className="max-w-[8rem] truncate rounded border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/55 px-1.5 py-1 text-[0.62rem] font-bold text-[hsl(var(--muted-foreground))]"
              >
                {attribute}
              </span>
            ))}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-1.5 text-[0.68rem] font-black">
          <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-emerald-500/10 px-2 py-1.5 text-emerald-700 dark:text-emerald-400">
            <Truck className="size-3.5 shrink-0" />
            <span className="truncate">{deliveryLabel}</span>
          </span>
          <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-[hsl(var(--primary))]/10 px-2 py-1.5 text-[hsl(var(--primary))]">
            <PackageCheck className="size-3.5 shrink-0" />
            <span className="truncate">{fulfillmentLabel}</span>
          </span>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-1.5 pt-1">
          {checkoutReady && available ? (
            <Button
              asChild
              size="sm"
              className="min-w-0 px-2 text-xs font-black"
            >
              <Link href={buyHref}>
                <ShoppingCart className="size-3.5" />
                <span className="truncate">Buy now</span>
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              size="sm"
              className="min-w-0 px-2 text-xs font-black"
            >
              <Link href={sellerMessageHref(product)}>
                <MessageSquare className="size-3.5" />
                <span className="truncate">Contact seller</span>
              </Link>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-w-0 px-2 text-xs font-black text-[hsl(var(--primary))]"
            disabled={!checkoutReady || !available}
            onClick={handleAddToCart}
          >
            <ShoppingCart className="size-3.5" />
            <span className="truncate">Add to cart</span>
          </Button>
        </div>

        <div className="grid grid-cols-5 gap-1 border-t border-[hsl(var(--border))] pt-2">
          <Button
            asChild
            size="icon"
            variant="outline"
            className="size-8 w-full text-[hsl(var(--primary))]"
          >
            <Link
              href={sellerMessageHref(product)}
              aria-label={`Message seller about ${product.name}`}
              title="Message seller"
            >
              <MessageSquare className="size-3.5" />
            </Link>
          </Button>
          {whatsappNumber ? (
            <Button
              asChild
              size="icon"
              variant="outline"
              className="size-8 w-full border-emerald-500/35 text-emerald-600"
            >
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, I am interested in ${product.name}: ${href}`)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`WhatsApp seller about ${product.name}`}
                title="WhatsApp seller"
              >
                <WhatsAppIcon className="size-3.5" />
              </a>
            </Button>
          ) : (
            <Button
              size="icon"
              variant="outline"
              className="size-8 w-full"
              disabled
              aria-label="WhatsApp unavailable"
            >
              <WhatsAppIcon className="size-3.5" />
            </Button>
          )}
          {whatsappNumber ? (
            <Button
              asChild
              size="icon"
              variant="outline"
              className="size-8 w-full"
            >
              <a
                href={`tel:+${whatsappNumber}`}
                aria-label={`Call seller about ${product.name}`}
                title="Call seller"
              >
                <Phone className="size-3.5" />
              </a>
            </Button>
          ) : (
            <Button
              size="icon"
              variant="outline"
              className="size-8 w-full"
              disabled
              aria-label="Seller phone unavailable"
            >
              <Phone className="size-3.5" />
            </Button>
          )}
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-8 min-w-0 gap-1 px-1 text-[0.62rem]"
          >
            <Link
              href={`${href}#reviews`}
              aria-label={`Read comments for ${product.name}`}
              title="Comments and rating"
            >
              <MessageSquare className="size-3.5" />
              <span className="truncate">
                {compact(product.commentCount ?? product.ratingCount ?? 0)}
              </span>
            </Link>
          </Button>
          <div className="relative">
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 w-full"
              aria-label={`More actions for ${product.name}`}
              aria-expanded={moreOpen}
              onClick={() => {
                const nextOpen = !moreOpen;
                if (nextOpen) {
                  setSaved(
                    localStorage.getItem(`saved-product:${product.slug}`) ===
                      "1"
                  );
                }
                setMoreOpen(nextOpen);
              }}
            >
              <MoreHorizontal className="size-4" />
            </Button>
            {moreOpen ? (
              <div className="absolute bottom-10 right-0 z-20 grid w-40 gap-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => void shareProduct()}
                  className="flex h-9 items-center gap-2 rounded px-2 text-left text-xs font-bold hover:bg-[hsl(var(--muted))]"
                >
                  <Share2 className="size-3.5" /> Share
                </button>
                <button
                  type="button"
                  onClick={toggleSaved}
                  className="flex h-9 items-center gap-2 rounded px-2 text-left text-xs font-bold hover:bg-[hsl(var(--muted))]"
                >
                  {saved ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Bookmark className="size-3.5" />
                  )}
                  {saved ? "Saved" : "Save"}
                </button>
                <Link
                  href={`/contact?subject=${encodeURIComponent(`Report product: ${product.name}`)}`}
                  className="flex h-9 items-center rounded px-2 text-xs font-bold text-red-500 hover:bg-red-500/10"
                >
                  Report listing
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem(`hidden-product:${product.slug}`, "1");
                    setHidden(true);
                    setMoreOpen(false);
                    toast.success("Product hidden from this device.");
                  }}
                  className="flex h-9 items-center gap-2 rounded px-2 text-left text-xs font-bold hover:bg-[hsl(var(--muted))]"
                >
                  <EyeOff className="size-3.5" /> Not interested
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
