import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Globe2,
  MapPin,
  Phone,
  Star
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { businessDisplayRating } from "@/lib/catalog-display";

export type BusinessCardData = {
  id?: string;
  ownerId?: string;
  name?: string;
  slug?: string;
  tagline?: string;
  description?: string;
  category?: string;
  logo?: string;
  coverImage?: string;
  contactEmail?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  address?: string;
  city?: string;
  country?: string;
  openingHours?: string;
  productsOrServices?: Array<{
    name?: string;
    type?: "Product" | "Service";
    description?: string;
    image?: string;
  }>;
  tags?: string[];
  rating?: number;
  status?: string;
  isFeatured?: boolean;
  isVerified?: boolean;
};

function digits(value?: string) {
  return String(value ?? "").replace(/\D/g, "");
}

function externalHref(value?: string) {
  if (!value) return "";
  return value.startsWith("http") ? value : `https://${value}`;
}

export function BusinessCard({
  business,
  priority = false
}: {
  business: BusinessCardData;
  priority?: boolean;
}) {
  const address =
    [business.address, business.city, business.country]
      .filter(Boolean)
      .join(", ") || "Online";
  const status = String(business.status ?? "published").toLowerCase();
  const isOpen = !["closed", "archived"].includes(status);
  const whatsapp = digits(business.whatsapp);
  const phone = digits(business.phone);
  const website = externalHref(business.website);
  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const detailsHref = business.slug
    ? `/business-directory/${encodeURIComponent(business.slug)}`
    : "/business-directory";
  const tags = (
    business.tags?.length
      ? business.tags
      : [business.category, business.openingHours]
  )
    .map((tag) => String(tag ?? "").trim())
    .filter(Boolean)
    .slice(0, 3);
  const displayRating = businessDisplayRating(business);

  return (
    <article
      data-business-card
      data-home-brand="Business"
      className="reference-card flex h-full min-w-0 flex-col overflow-hidden"
    >
      <Link
        href={detailsHref}
        className="reference-card-media relative block aspect-[16/7]"
      >
        <SafeImage
          src={business.coverImage || business.logo || "/icons/logo.png"}
          alt={`${business.name || "Business"} cover`}
          fill
          sizes="(min-width: 1200px) 48vw, (min-width: 640px) 45vw, 92vw"
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          className={
            business.coverImage
              ? "object-cover"
              : "object-cover opacity-30 blur-[1px]"
          }
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
      </Link>

      <div className="relative flex flex-1 flex-col px-4 pb-4 pt-12">
        <Link
          href={detailsHref}
          className="absolute -top-9 left-4 grid size-[4.75rem] place-items-center overflow-hidden rounded-2xl border-4 border-[hsl(var(--card))] bg-white shadow-lg"
        >
          <span className="relative size-full">
            <SafeImage
              src={business.logo || business.coverImage || "/icons/logo.png"}
              alt={`${business.name || "Business"} logo`}
              fill
              sizes="76px"
              className="object-contain p-1"
            />
          </span>
        </Link>

        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex min-w-0 items-center gap-1.5 text-lg font-black leading-tight">
              <Link
                href={detailsHref}
                className="truncate hover:text-[hsl(var(--primary))]"
              >
                {business.name || "Business"}
              </Link>
              {business.isVerified ? (
                <VerifiedMark label="Verified business" className="size-4" />
              ) : null}
            </h3>
            <p className="mt-1 line-clamp-1 text-sm font-semibold text-[hsl(var(--muted-foreground))]">
              {business.category || "Business"}
            </p>
          </div>
          <span
            className="flex shrink-0 items-center gap-1 text-sm font-black"
            title="Business profile score"
          >
            <Star className="size-4 fill-amber-400 text-amber-400" />
            {displayRating.toFixed(1)}
          </span>
        </div>

        {tags.length ? (
          <div className="mt-3 flex min-w-0 flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Badge
                key={`${business.slug}-${tag}`}
                className="max-w-full truncate"
              >
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold">
          <span
            className={`flex items-center gap-1.5 ${isOpen ? "text-emerald-600" : "text-red-500"}`}
          >
            <CheckCircle2 className="size-4" />
            {isOpen ? "Open now" : "Closed"}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-[hsl(var(--muted-foreground))]">
            <MapPin className="size-4 shrink-0 text-[hsl(var(--primary))]" />
            <span className="line-clamp-1">{address}</span>
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm font-medium leading-5 text-[hsl(var(--muted-foreground))]">
          {business.tagline ||
            business.description ||
            `${business.name || "This business"} offers services in ${business.category || "its community"}.`}
        </p>

        <div className="business-actions-grid mt-auto pt-4">
          <Button
            asChild={Boolean(whatsapp)}
            size="sm"
            className="business-action-button h-10"
            disabled={!whatsapp}
          >
            {whatsapp ? (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon className="size-4" />
                <span className="reference-action-label">WhatsApp</span>
              </a>
            ) : (
              <span>
                <WhatsAppIcon className="size-4" />
                <span className="reference-action-label">WhatsApp</span>
              </span>
            )}
          </Button>
          <Button
            asChild={Boolean(phone)}
            size="sm"
            variant="outline"
            className="business-action-button h-10"
            disabled={!phone}
          >
            {phone ? (
              <a href={`tel:+${phone}`}>
                <Phone className="size-4" />
                <span className="reference-action-label">Call</span>
              </a>
            ) : (
              <span>
                <Phone className="size-4" />
                <span className="reference-action-label">Call</span>
              </span>
            )}
          </Button>
          <Button
            asChild={Boolean(website)}
            size="sm"
            variant="outline"
            className="business-action-button h-10"
            disabled={!website}
          >
            {website ? (
              <a href={website} target="_blank" rel="noreferrer">
                <Globe2 className="size-4" />
                <span className="reference-action-label">Website</span>
              </a>
            ) : (
              <span>
                <Globe2 className="size-4" />
                <span className="reference-action-label">Website</span>
              </span>
            )}
          </Button>
        </div>

        <Button
          asChild
          variant="outline"
          className="mt-2 h-10 w-full font-black text-[hsl(var(--primary))]"
        >
          <a href={directionsHref} target="_blank" rel="noreferrer">
            <MapPin className="size-4" />
            Get directions
            <ExternalLink className="size-3.5" />
          </a>
        </Button>
      </div>
    </article>
  );
}
