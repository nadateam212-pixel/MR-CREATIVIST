"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Building2, GraduationCap, Loader2, Newspaper, Search, ShoppingBag, UserRound } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";

type Result = { id: string; type: string; title: string; subtitle?: string; href: string; image?: string };

const typeIcons = { course: GraduationCap, product: ShoppingBag, job: BriefcaseBusiness, business: Building2, freelancer: UserRound, blog: Newspaper };

function searchContext(pathname: string) {
  if (pathname.startsWith("/marketplace")) return { scope: "product", label: "Search products and sellers" };
  if (pathname.startsWith("/courses")) return { scope: "course", label: "Search courses and skills" };
  if (pathname.startsWith("/jobs")) return { scope: "job", label: "Search jobs and companies" };
  if (pathname.startsWith("/freelancers")) return { scope: "freelancer", label: "Search freelancers and skills" };
  if (pathname.startsWith("/business-directory")) return { scope: "business", label: "Search businesses and services" };
  if (pathname.startsWith("/blog")) return { scope: "blog", label: "Search articles" };
  return { scope: "all", label: "Search courses, products, talent, jobs and businesses" };
}

export function ContextualSearch() {
  const pathname = usePathname();
  const context = useMemo(() => searchContext(pathname), [pathname]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}&scope=${context.scope}&limit=7`, { cache: "no-store", signal: controller.signal });
        const payload = await response.json();
        setResults(response.ok ? payload.results ?? [] : []);
        setOpen(true);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [context.scope, query]);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={rootRef} className="platform-global-search relative min-w-0 flex-1">
      <form action="/search" onSubmit={() => setOpen(false)}>
        <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
        <input type="hidden" name="scope" value={context.scope} />
        <input
          name="q" value={query} onChange={(event) => setQuery(event.target.value)} onFocus={() => results.length && setOpen(true)}
          placeholder={context.label}
          autoComplete="off"
          className="h-11 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] pl-12 pr-10 text-sm text-[hsl(var(--foreground))] outline-none placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))]"
        />
        {loading ? <Loader2 className="absolute right-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-[hsl(var(--primary))]" /> : null}
      </form>
      {open && query.trim().length >= 2 ? (
        <div className="absolute inset-x-0 top-[calc(100%+.45rem)] z-50 overflow-hidden rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1.5 shadow-2xl">
          {results.length ? results.map((result) => {
            const Icon = typeIcons[result.type as keyof typeof typeIcons] ?? Search;
            return (
              <Link key={`${result.type}-${result.id}`} href={result.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-md p-2.5 hover:bg-[hsl(var(--muted))]">
                <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-[hsl(var(--muted))] text-[hsl(var(--primary))]">
                  {result.image ? <SafeImage src={result.image} alt="" fill sizes="40px" className="object-cover" /> : <Icon className="size-4" />}
                </span>
                <span className="min-w-0"><strong className="block truncate text-sm">{result.title}</strong><small className="block truncate text-[hsl(var(--muted-foreground))]">{result.subtitle || result.type}</small></span>
                <span className="ml-auto rounded bg-[hsl(var(--muted))] px-2 py-1 text-[0.6rem] font-black uppercase">{result.type}</span>
              </Link>
            );
          }) : !loading ? <p className="p-4 text-center text-sm text-[hsl(var(--muted-foreground))]">No matching {context.scope === "all" ? "records" : `${context.scope}s`} found.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
