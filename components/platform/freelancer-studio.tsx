"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  MapPin,
  MessageSquare,
  PackageCheck,
  Star,
  Users
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/ui/price-display";
import { FreelancerCard } from "@/components/ui/freelancer-card";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { CategoryGrid } from "@/components/ui/category-grid";
import { ContentHeroCarousel } from "@/components/ui/content-hero-carousel";

type Freelancer = {
  id: string;
  profileId?: string;
  slug?: string;
  name: string;
  role: string;
  specialty: string;
  location: string;
  rate: number;
  currency?: "USD" | "FRW" | string;
  rating: number;
  completed: number;
  responseHours: number;
  availability: number;
  portfolio: number;
  languages: string[];
  skills: string[];
  verified: string[];
  isVerified?: boolean;
  image: string;
  userPhone?: string;
  socialLinks?: Record<string, unknown>;
};

type PublicGig = {
  id?: string;
  ownerId?: string;
  ownerName?: string;
  ownerImage?: string;
  ownerAddress?: string;
  ownerCity?: string;
  ownerCountry?: string;
  slug: string;
  title: string;
  category: string;
  packageName: string;
  description: string;
  price: string;
  deliveryDays: number;
  revisions: number;
  image: string;
  tags: string[];
  deliverables: string[];
  rating: number;
  orders: number;
  status?: string;
  isVerified?: boolean;
};

function gigLocation(gig: PublicGig) {
  return [gig.ownerAddress, gig.ownerCity, gig.ownerCountry].filter(Boolean).join(", ") || "Remote";
}

export function FreelancerStudio({
  initialFreelancers = [],
  initialGigs = []
}: {
  initialFreelancers?: Freelancer[];
  initialGigs?: PublicGig[];
}) {
  const [category, setCategory] = useState("All");
  const [activeView, setActiveView] = useState<"freelancers" | "gigs">("freelancers");
  const publishedGigs = useMemo(() => initialGigs.filter((gig) => gig.status === "published"), [initialGigs]);
  const categories = useMemo(() => {
    const values =
      activeView === "freelancers"
        ? initialFreelancers.map((item) => item.specialty)
        : publishedGigs.map((item) => item.category);
    return ["All", ...Array.from(new Set(values.filter(Boolean)))];
  }, [activeView, initialFreelancers, publishedGigs]);
  const filteredFreelancers = initialFreelancers.filter((freelancer) => {
    return category === "All" || freelancer.specialty === category;
  });

  const filteredGigs = publishedGigs.filter((gig) => {
    return category === "All" || gig.category === category;
  });
  function switchView(view: "freelancers" | "gigs") {
    setActiveView(view);
    setCategory("All");
  }

  return (
    <div className="border-y border-[hsl(var(--border))] bg-[hsl(var(--muted))]/25">
      <section className="app-frame py-4 lg:py-6">
        <ContentHeroCarousel className="page-content-hero" slides={initialFreelancers.slice(0, 4).map((freelancer) => ({
          eyebrow: "Find trusted talent",
          title: freelancer.name,
          accent: "Ready to collaborate.",
          description: `${freelancer.role} · ${freelancer.specialty} · ${freelancer.location}`,
          image: freelancer.image,
          href: `/freelancers/${freelancer.slug ?? freelancer.profileId ?? freelancer.id}`,
          cta: "View profile",
          secondaryHref: "/freelancer/profile",
          secondaryLabel: "Offer your skills"
        }))} />
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant={activeView === "freelancers" ? "default" : "outline"}
              onClick={() => switchView("freelancers")}
              className="h-10"
            >
              <Users className="size-4" />
              Freelancers
            </Button>
            <Button
              type="button"
              variant={activeView === "gigs" ? "default" : "outline"}
              onClick={() => switchView("gigs")}
              className="h-10"
            >
              <PackageCheck className="size-4" />
              Gigs
            </Button>
            <Button asChild className="h-10">
              <Link href="/freelancer/gigs">
                <BriefcaseBusiness className="size-4" />
                Create gig
              </Link>
            </Button>
        </div>
        <CategoryGrid categories={categories} active={category} onSelect={setCategory} className="mt-4" />

        {activeView === "freelancers" ? (
          <div className="mobile-directory-content reference-grid-4 mt-4">
            {filteredFreelancers.length ? (
              <>
                {filteredFreelancers.map((freelancer) => (
                  <FreelancerCard
                    key={freelancer.id ?? freelancer.slug}
                    freelancer={freelancer}
                  />
                ))}
              </>
            ) : (
              <div className="reference-card p-8 text-center text-sm text-[hsl(var(--muted-foreground))] md:col-span-4">
                No freelancers match this search.
              </div>
            )}
          </div>
        ) : (
          <div className="mobile-directory-content reference-grid-4 mt-4">
            {filteredGigs.length ? (
              <>
                {filteredGigs.map((gig) => (
                  <article key={gig.slug} className="reference-card flex min-h-[22rem] flex-col">
                    <Link href={`/messages/${gig.ownerId ?? ""}`} className="reference-card-media aspect-video">
                      <SafeImage src={gig.image || gig.ownerImage || "/icons/logo.png"} alt={gig.title} fill sizes="(min-width: 1024px) 24vw, 100vw" className="object-cover" />
                      <span className="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-1 text-[0.68rem] font-black text-white">
                        {gig.deliveryDays} day delivery
                      </span>
                    </Link>
                    <div className="flex flex-1 flex-col gap-3 p-3">
                      <div>
                        <p className="reference-card-title line-clamp-2 min-h-10">{gig.title}</p>
                        <p className="mt-1 flex min-w-0 items-center gap-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
                          <span className="truncate">{gig.ownerName ?? "Freelancer"}</span>
                          {gig.isVerified ? <VerifiedMark label="Verified freelancer" className="size-3.5" /> : null}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge>{gig.category}</Badge>
                        <Badge>{gig.packageName}</Badge>
                        {(gig.tags ?? []).slice(0, 2).map((tag) => (
                          <Badge key={`${gig.slug}-${tag}`}>{tag}</Badge>
                        ))}
                      </div>
                      <p className="line-clamp-2 text-xs font-semibold leading-5 text-[hsl(var(--muted-foreground))]">{gig.description}</p>
                      <div className="mt-auto grid gap-2 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
                        <div className="flex items-center justify-between gap-2">
                          <PriceDisplay price={gig.price} className="text-base font-black text-[hsl(var(--foreground))]" />
                          <span className="flex items-center gap-1 text-[hsl(var(--foreground))]">
                            <Star className="size-3.5 fill-amber-400 text-amber-400" />
                            {Number(gig.rating ?? 0).toFixed(1)} ({gig.orders ?? 0})
                          </span>
                        </div>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-[hsl(var(--primary))]" />
                          <span className="line-clamp-1">{gigLocation(gig)}</span>
                        </p>
                        <Button asChild className="mt-1 h-9 w-full reference-primary-action">
                          <Link href={gig.ownerId ? `/messages/${gig.ownerId}` : "/messages"}>
                            <MessageSquare className="size-4" />
                            Request gig
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </>
            ) : (
              <div className="reference-card p-8 text-center text-sm text-[hsl(var(--muted-foreground))] md:col-span-4">
                No gigs match this search.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
