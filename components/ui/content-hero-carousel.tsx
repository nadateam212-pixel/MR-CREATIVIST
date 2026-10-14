"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";

export type ContentHeroSlide = {
  eyebrow?: string;
  title: string;
  accent?: string;
  description?: string;
  image?: string;
  href: string;
  cta?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
};

export function ContentHeroCarousel({
  slides,
  compact = false,
  className
}: {
  slides: ContentHeroSlide[];
  compact?: boolean;
  className?: string;
}) {
  const available = slides.filter((slide) => slide.title && slide.href);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (available.length < 2) return;
    const interval = window.setInterval(
      () => setActive((current) => (current + 1) % available.length),
      4000
    );
    return () => window.clearInterval(interval);
  }, [available.length]);

  if (!available.length) return null;
  const slide = available[Math.min(active, available.length - 1)];

  return (
    <section
      className={cn(
        "content-hero relative isolate overflow-hidden rounded-2xl bg-[#251368] text-white shadow-lg shadow-violet-950/10",
        compact ? "min-h-[10.5rem]" : "min-h-[13rem] sm:min-h-[15rem]",
        className
      )}
      aria-label="Featured content"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_10%,rgba(124,58,237,.5),transparent_45%),linear-gradient(110deg,#1d0c5a_0%,#391799_58%,#2452dd_100%)]" />
      {slide.image ? (
        <div key={slide.image} className="content-hero-image absolute inset-y-0 right-0 w-[48%] overflow-hidden sm:w-[52%]">
          <SafeImage
            src={slide.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 50vw, 70vw"
            priority={active === 0}
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#321487] via-[#321487]/45 to-transparent" />
        </div>
      ) : null}
      <div key={`${active}-${slide.title}`} className="content-hero-copy relative z-10 flex min-h-[inherit] max-w-[72%] flex-col justify-center p-5 sm:max-w-[58%] sm:p-7 lg:p-8">
        {slide.eyebrow ? (
          <p className="text-[0.62rem] font-black uppercase tracking-[0.22em] text-violet-200 sm:text-xs">
            {slide.eyebrow}
          </p>
        ) : null}
        <h1 className="mt-1.5 text-2xl font-black leading-[1.02] tracking-tight sm:text-4xl">
          {slide.title} {slide.accent ? <span className="text-amber-300">{slide.accent}</span> : null}
        </h1>
        {slide.description ? (
          <p className="mt-2 line-clamp-2 max-w-xl text-xs font-semibold leading-5 text-white/75 sm:text-sm">
            {slide.description}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm" className="bg-white font-black text-violet-800 hover:bg-violet-50">
            <Link href={slide.href}>
              {slide.cta || "Explore now"} <ArrowRight className="size-3.5" />
            </Link>
          </Button>
          {slide.secondaryHref && slide.secondaryLabel ? (
            <Button asChild size="sm" variant="outline" className="border-white/45 bg-white/5 font-black text-white hover:bg-white/15 hover:text-white">
              <Link href={slide.secondaryHref}>{slide.secondaryLabel}</Link>
            </Button>
          ) : null}
        </div>
      </div>
      {available.length > 1 ? (
        <div className="absolute bottom-3 right-4 z-20 flex gap-1.5" aria-label="Select featured slide">
          {available.map((item, index) => (
            <button
              key={`${item.title}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              className={cn("h-1.5 rounded-full bg-white/45 transition-all", index === active ? "w-7 bg-white" : "w-2")}
              aria-label={`Show slide ${index + 1}`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
