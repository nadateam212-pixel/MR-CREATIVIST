import Link from "next/link";
import {
  BriefcaseBusiness,
  Clock,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Star
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { LocalizedPrice } from "@/components/platform/localized-price";

export type FreelancerCardData = {
  id?: string;
  profileId?: string;
  slug?: string;
  name?: string;
  role?: string;
  specialty?: string;
  location?: string;
  rate?: number;
  currency?: "USD" | "FRW" | string;
  rating?: number;
  completed?: number;
  responseHours?: number;
  skills?: string[];
  isVerified?: boolean;
  image?: string;
  userPhone?: string;
  socialLinks?: Record<string, unknown>;
};

function profileHref(freelancer: FreelancerCardData) {
  return `/freelancers/${freelancer.slug ?? freelancer.profileId ?? freelancer.id ?? ""}`;
}

function phoneDigits(value?: unknown) {
  return String(value ?? "").replace(/\D/g, "");
}

function whatsappNumber(freelancer: FreelancerCardData) {
  const links = freelancer.socialLinks ?? {};
  return phoneDigits(
    links.whatsapp ?? links.WhatsApp ?? links.whatsApp ?? freelancer.userPhone
  );
}

export function FreelancerCard({
  freelancer,
  priority = false
}: {
  freelancer: FreelancerCardData;
  priority?: boolean;
}) {
  const href = profileHref(freelancer);
  const messageHref = freelancer.id
    ? `/messages/${freelancer.id}`
    : "/messages";
  const phone = phoneDigits(freelancer.userPhone);
  const whatsapp = whatsappNumber(freelancer);
  const tags = [freelancer.specialty, ...(freelancer.skills ?? [])]
    .map((item) => String(item ?? "").trim())
    .filter((item, index, values) => item && values.indexOf(item) === index)
    .slice(0, 4);

  return (
    <article
      data-freelancer-card
      data-home-brand="Freelancer"
      className="reference-card freelancer-profile-card flex h-full min-w-0 flex-col gap-3 overflow-hidden p-3"
    >
      <div className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)_2.25rem] gap-3">
        <Link
          href={href}
          className="relative block aspect-square overflow-hidden rounded-xl bg-[hsl(var(--muted))]"
        >
          <SafeImage
            src={freelancer.image || "/icons/logo.png"}
            alt={freelancer.name || "Freelancer"}
            fill
            sizes="88px"
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            className="object-cover"
          />
        </Link>

        <div className="min-w-0 self-center">
          <h3 className="flex min-w-0 items-center gap-1.5 text-sm font-black uppercase leading-tight">
            <Link
              href={href}
              title={freelancer.name || "Freelancer"}
              className="truncate hover:text-[hsl(var(--primary))]"
            >
              {freelancer.name || "Freelancer"}
            </Link>
            {freelancer.isVerified ? (
              <VerifiedMark label="Verified freelancer" className="size-4" />
            ) : null}
          </h3>
          <p className="mt-1 truncate text-xs font-semibold text-[hsl(var(--muted-foreground))]">
            {freelancer.role || freelancer.specialty || "Creative professional"}
          </p>
          {tags.length ? (
            <div className="mt-2 flex min-w-0 gap-1 overflow-hidden">
              {tags.slice(0, 3).map((tag) => (
                <Badge
                  key={`${freelancer.id ?? freelancer.slug}-${tag}`}
                  title={tag}
                  className="max-w-[6.5rem] shrink truncate"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>

        <Button
          asChild
          size="icon"
          variant="outline"
          className="size-9 self-start"
        >
          <Link
            href={href}
            aria-label={`More about ${freelancer.name ?? "freelancer"}`}
          >
            <MoreHorizontal className="size-4" />
          </Link>
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/30">
        <div className="grid grid-cols-2 divide-x divide-[hsl(var(--border))] border-b border-[hsl(var(--border))]">
          <span className="flex min-w-0 items-center gap-2 p-2.5 font-black text-emerald-600">
            <BriefcaseBusiness className="size-4 shrink-0" />
            <span className="truncate text-xs">
              {Number(freelancer.rate ?? 0) > 0 ? (
                <>
                  <LocalizedPrice
                    value={`${freelancer.currency === "FRW" ? "FRW" : "USD"} ${freelancer.rate}`}
                  />
                  /hr
                </>
              ) : (
                "Rate on request"
              )}
            </span>
          </span>
          <span className="flex min-w-0 items-center justify-end gap-2 p-2.5 text-xs font-black">
            <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" />
            <span className="truncate">
              {Number(freelancer.rating ?? 0).toFixed(1)} (
              {Number(freelancer.completed ?? 0)})
            </span>
          </span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[hsl(var(--border))] text-[0.68rem] font-bold text-[hsl(var(--muted-foreground))]">
          <span className="flex min-w-0 items-center gap-1.5 p-2.5">
            <Clock className="size-3.5 shrink-0 text-[hsl(var(--primary))]" />
            <span className="truncate">
              {Number(freelancer.responseHours ?? 24)}h
            </span>
          </span>
          <span className="flex min-w-0 items-center gap-1.5 p-2.5">
            <BriefcaseBusiness className="size-3.5 shrink-0 text-[hsl(var(--primary))]" />
            <span className="truncate">
              {Number(freelancer.completed ?? 0)} jobs
            </span>
          </span>
          <span className="flex min-w-0 items-center gap-1.5 p-2.5">
            <MapPin className="size-3.5 shrink-0 text-[hsl(var(--primary))]" />
            <span className="truncate">{freelancer.location || "Remote"}</span>
          </span>
        </div>
      </div>

      <div className="mt-auto grid grid-cols-3 gap-1.5">
        <Button asChild variant="outline" className="h-9 min-w-0">
          <Link
            href={messageHref}
            aria-label={`Message ${freelancer.name ?? "freelancer"}`}
          >
            <MessageSquare className="size-4" />
            <span className="sr-only">Message</span>
          </Link>
        </Button>
        <Button
          asChild={Boolean(whatsapp)}
          size="icon"
          variant="outline"
          className="h-9 w-full border-emerald-500/35 text-emerald-600"
          disabled={!whatsapp}
        >
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp ${freelancer.name ?? "freelancer"}`}
            >
              <WhatsAppIcon className="size-4" />
            </a>
          ) : (
            <span aria-label="WhatsApp unavailable">
              <WhatsAppIcon className="size-4" />
            </span>
          )}
        </Button>
        <Button
          asChild={Boolean(phone)}
          size="icon"
          variant="outline"
          className="h-9 w-full"
          disabled={!phone}
        >
          {phone ? (
            <a
              href={`tel:+${phone}`}
              aria-label={`Call ${freelancer.name ?? "freelancer"}`}
            >
              <Phone className="size-4" />
            </a>
          ) : (
            <span aria-label="Phone unavailable">
              <Phone className="size-4" />
            </span>
          )}
        </Button>
      </div>
      <Button
        asChild
        className="reference-primary-action h-10 w-full min-w-0 font-black"
      >
        <Link href={messageHref}>
          <BriefcaseBusiness className="size-4" />
          Hire
        </Link>
      </Button>
    </article>
  );
}
