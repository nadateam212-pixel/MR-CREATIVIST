"use client";

import Image from "next/image";
import Link from "next/link";
import { BriefcaseBusiness, GraduationCap, Headphones, Send, ShoppingBag, Sparkles, User } from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import { SocialBrandIcon } from "@/components/ui/brand-icons";
import { brand } from "@/lib/brand";
import { useI18n } from "@/hooks/use-i18n";

const utilityCards = [
  { title: "Learn", text: "Courses and certificates", href: "/courses", link: "Explore courses", icon: GraduationCap },
  { title: "Work", text: "Talent and opportunities", href: "/jobs", link: "Find opportunities", icon: BriefcaseBusiness },
  { title: "Sell", text: "Products and businesses", href: "/marketplace", link: "Open marketplace", icon: ShoppingBag },
  { title: "Create", text: "AI and creator tools", href: "/studio", link: "Open studio", icon: Sparkles },
  { title: "Support", text: "Help when you need it", href: "/support", link: "Get support", icon: Headphones }
];

export function MarketingFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))]">
      <div className="app-frame py-7">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {utilityCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} href={item.href} className="group flex min-w-0 items-center gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/30 p-3 transition hover:-translate-y-0.5 hover:border-[hsl(var(--primary))]/40 hover:bg-[hsl(var(--primary))]/5">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"><Icon className="size-5" /></span>
                <span className="min-w-0"><strong className="block text-sm">{item.title}</strong><small className="block truncate text-[hsl(var(--muted-foreground))]">{item.text}</small><span className="mt-0.5 block text-[0.68rem] font-black text-[hsl(var(--primary))]">{item.link} →</span></span>
              </Link>
            );
          })}
        </div>
        <div className="mt-6 flex flex-col gap-5 border-t border-[hsl(var(--border))] pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <span className="relative flex size-11 overflow-hidden rounded-lg bg-white"><Image src={brand.logo} alt={brand.name} fill sizes="44px" className="object-contain p-1.5" /></span>
            <div><p className="text-lg font-black leading-none">{brand.shortName}</p><p className="mt-1 text-[0.62rem] font-black uppercase tracking-[0.2em] text-[hsl(var(--muted-foreground))]">{t("footer.tagline")}</p></div>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-[hsl(var(--muted-foreground))]">
            <Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refund-policy">Refunds</Link>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(brand.socials).map(([item, href]) => (
              <a key={item} href={href} target="_blank" rel="noreferrer" aria-label={item} className="grid size-9 place-items-center rounded-full border border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]"><SocialBrandIcon brand={item} className="size-4" /></a>
            ))}
            <Button asChild variant="outline" size="icon" className="size-9"><Link href="/profile" aria-label={t("auth.profile")}><User className="size-4" /></Link></Button>
            <ModeToggle className="size-9" />
          </div>
        </div>
        <p className="mt-5 flex items-center justify-center gap-2 border-t border-[hsl(var(--border))] pt-4 text-[0.68rem] font-semibold text-[hsl(var(--muted-foreground))] lg:justify-end"><Send className="size-3.5" />{t("footer.copyright")}</p>
      </div>
    </footer>
  );
}
