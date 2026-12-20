"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { defaultHomeOffers, type HomeOffer } from "@/lib/home-offers";

export function HomeOfferCarousel() {
  const [items, setItems] = useState<HomeOffer[]>(defaultHomeOffers);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { let active = true; fetch("/api/home-offers", { cache: "no-store" }).then((res) => res.ok ? res.json() : null).then((data) => { if (active && Array.isArray(data?.items)) { setItems(data.items); setIndex(0); } }).catch(() => undefined); return () => { active = false; }; }, []);
  useEffect(() => { if (paused || items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const timer = window.setInterval(() => setIndex((value) => (value + 1) % items.length), 6500); return () => window.clearInterval(timer); }, [items.length, paused]);
  const offer = items[index];
  if (!offer) return null;
  const move = (delta: number) => setIndex((value) => (value + delta + items.length) % items.length);
  return <section aria-label="Featured offers" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} className="space-y-2">
    <div className="relative overflow-hidden rounded-2xl bg-[#071a52] aspect-[1.85] sm:aspect-[2.5]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={offer.image} alt="" className="absolute inset-0 size-full object-cover" onError={(event) => { if (!event.currentTarget.src.endsWith("mr-creativist-mobile-hero-v2.png")) event.currentTarget.src="/images/mr-creativist-mobile-hero-v2.png"; }} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#071a52]/95 via-[#071a52]/45 to-transparent" />
      <div className="relative flex h-full w-[72%] flex-col items-start justify-center gap-3 p-5 sm:p-8">
        <h1 className="text-2xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">{offer.title}</h1>
        <Link href={offer.href} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#071a52]">{offer.action}<ArrowRight size={16}/></Link>
      </div>
      {items.length > 1 && <div className="absolute right-3 bottom-3 flex gap-2"><button aria-label="Previous offer" onClick={() => move(-1)} className="rounded-full bg-black/40 p-2 text-white"><ChevronLeft size={19}/></button><button aria-label="Next offer" onClick={() => move(1)} className="rounded-full bg-black/40 p-2 text-white"><ChevronRight size={19}/></button></div>}
    </div>
    <div className="flex justify-center gap-1.5">{items.map((item, i) => <button key={item.id} aria-label={"Offer "+(i+1)} aria-pressed={index === i} onClick={() => setIndex(i)} className={index === i ? "h-2 w-5 rounded-full bg-blue-600" : "size-2 rounded-full bg-slate-300"} />)}</div>
  </section>;
}
