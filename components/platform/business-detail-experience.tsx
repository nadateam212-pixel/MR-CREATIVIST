import Link from "next/link";
import { CheckCircle2, Clock3, ExternalLink, Globe2, Mail, MapPin, Phone, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";
import type { BusinessCardData } from "@/components/ui/business-card";

type BusinessDetail = Omit<BusinessCardData, "productsOrServices"> & { productsOrServices?: Array<{ name?: string; type?: "Product" | "Service"; description?: string; image?: string; price?: number; currency?: string }> };

function digits(value?: string) { return String(value ?? "").replace(/\D/g, ""); }
function external(value?: string) { return value ? (value.startsWith("http") ? value : `https://${value}`) : ""; }

export function BusinessDetailExperience({ business }: { business: BusinessDetail }) {
  const phone = digits(business.phone);
  const whatsapp = digits(business.whatsapp || business.phone);
  const website = external(business.website);
  const address = [business.address, business.city, business.country].filter(Boolean).join(", ") || "Online business";
  const offerings = (business.productsOrServices ?? []).filter((item) => item.name);
  const isOpen = !["closed", "archived"].includes(String(business.status ?? "published").toLowerCase());
  return (
    <div className="app-frame py-4 lg:py-6">
      <article className="overflow-hidden rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-sm">
        <div className="relative aspect-[16/5] min-h-48 bg-[hsl(var(--muted))]">
          <SafeImage src={business.coverImage || business.logo || "/icons/logo.png"} alt={`${business.name} cover`} fill sizes="92vw" priority className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
        </div>
        <div className="relative px-4 pb-5 sm:px-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 items-end gap-4">
              <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-[hsl(var(--card))] bg-white shadow-xl"><SafeImage src={business.logo || business.coverImage || "/icons/logo.png"} alt={`${business.name} logo`} fill sizes="96px" className="object-contain p-1" /></span>
              <div className="min-w-0 pb-1"><h1 className="flex items-center gap-2 text-2xl font-black sm:text-3xl"><span className="truncate">{business.name}</span>{business.isVerified ? <VerifiedMark label="Verified business" className="size-5" /> : null}</h1><p className="mt-1 font-bold text-[hsl(var(--muted-foreground))]">{business.category}</p><p className="mt-1 flex items-center gap-1 text-sm font-black"><Star className="size-4 fill-amber-400 text-amber-400" />{Number(business.rating ?? 0).toFixed(1)}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild={Boolean(whatsapp)} disabled={!whatsapp}>{whatsapp ? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><WhatsAppIcon className="size-4" />WhatsApp</a> : <span><WhatsAppIcon className="size-4" />WhatsApp</span>}</Button>
              <Button asChild={Boolean(phone)} variant="outline" disabled={!phone}>{phone ? <a href={`tel:+${phone}`}><Phone className="size-4" />Call</a> : <span><Phone className="size-4" />Call</span>}</Button>
              <Button asChild variant="outline"><Link href={`/messages?subject=${encodeURIComponent(business.name || "Business inquiry")}`}>Message</Link></Button>
            </div>
          </div>
          <nav className="mt-5 flex gap-5 overflow-x-auto border-t border-[hsl(var(--border))] pt-4 text-sm font-black"><a href="#overview" className="text-[hsl(var(--primary))]">Overview</a>{offerings.length ? <a href="#offerings">Products & services</a> : null}<a href="#contact">Contact</a></nav>
        </div>
      </article>

      <div id="overview" className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><h2 className="text-lg font-black">About {business.name}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[hsl(var(--muted-foreground))]">{business.description || business.tagline}</p>{business.tags?.length ? <div className="mt-4 flex flex-wrap gap-2">{business.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div> : null}</section>
        <aside id="contact" className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><h2 className="text-lg font-black">Business information</h2><div className="mt-4 grid gap-4 text-sm"><p className={`flex gap-3 font-black ${isOpen ? "text-emerald-600" : "text-red-500"}`}><CheckCircle2 className="size-5" />{isOpen ? "Open now" : "Closed"}</p>{business.openingHours ? <p className="flex gap-3"><Clock3 className="size-5 text-[hsl(var(--primary))]" /><span><strong className="block">Hours</strong>{business.openingHours}</span></p> : null}<p className="flex gap-3"><MapPin className="size-5 text-[hsl(var(--primary))]" /><span><strong className="block">Location</strong>{address}</span></p>{website ? <p className="flex gap-3"><Globe2 className="size-5 text-[hsl(var(--primary))]" /><a href={website} target="_blank" rel="noreferrer" className="min-w-0 truncate"><strong className="block">Website</strong>{business.website}<ExternalLink className="ml-1 inline size-3" /></a></p> : null}{business.contactEmail ? <p className="flex gap-3"><Mail className="size-5 text-[hsl(var(--primary))]" /><a href={`mailto:${business.contactEmail}`} className="min-w-0 truncate"><strong className="block">Email</strong>{business.contactEmail}</a></p> : null}</div></aside>
      </div>

      {offerings.length ? <section id="offerings" className="mt-7"><div className="mb-3 flex items-end justify-between"><div><p className="text-xs font-black uppercase tracking-wider text-[hsl(var(--primary))]">Available now</p><h2 className="text-xl font-black">Products & services</h2></div></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{offerings.map((item, index) => <article key={`${item.name}-${index}`} className="overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]"><div className="relative aspect-[4/3] bg-[hsl(var(--muted))]">{item.image ? <SafeImage src={item.image} alt={item.name || "Offering"} fill sizes="25vw" className="object-cover" /> : null}</div><div className="p-3"><Badge>{item.type || "Service"}</Badge><h3 className="mt-2 line-clamp-2 font-black">{item.name}</h3>{item.description ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{item.description}</p> : null}{item.price ? <p className="mt-2 font-black text-[hsl(var(--primary))]">{item.currency || "FRW"} {Number(item.price).toLocaleString("en")}</p> : null}</div></article>)}</div></section> : null}
    </div>
  );
}
