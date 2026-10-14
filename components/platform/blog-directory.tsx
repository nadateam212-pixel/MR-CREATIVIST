"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Newspaper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CategoryGrid } from "@/components/ui/category-grid";
import { ContentHeroCarousel } from "@/components/ui/content-hero-carousel";
import { SafeImage } from "@/components/ui/safe-image";

export type BlogDirectoryItem = { title: string; slug: string; excerpt?: string; image?: string; publishedAt?: string | Date; categoryName?: string };
function formatDate(value?: string | Date) { return value ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value)) : "Recently"; }

export function BlogDirectory({ posts }: { posts: BlogDirectoryItem[] }) {
  const [category, setCategory] = useState("All");
  const categories = useMemo(() => ["All", ...Array.from(new Set(posts.map((post) => post.categoryName).filter(Boolean) as string[]))], [posts]);
  const filtered = category === "All" ? posts : posts.filter((post) => post.categoryName === category);
  return <div className="app-frame py-4 lg:py-6">
    <ContentHeroCarousel className="page-content-hero" slides={posts.slice(0, 4).map((post) => ({ eyebrow: "Insights and ideas", title: post.title, accent: "Read. Apply. Grow.", description: post.excerpt, image: post.image, href: `/blog/${post.slug}`, cta: "Read article" }))} />
    <CategoryGrid categories={categories} active={category} onSelect={setCategory} className="mt-4" />
    <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map((post) => <Link key={post.slug} href={`/blog/${post.slug}`} className="group"><Card className="h-full overflow-hidden transition hover:-translate-y-0.5 hover:border-[hsl(var(--primary))]/40">{post.image ? <div className="relative aspect-video bg-[hsl(var(--muted))]"><SafeImage src={post.image} alt={post.title} fill sizes="(min-width:1280px) 30vw, 50vw" className="object-cover" /></div> : null}<CardHeader><div className="mb-2 flex items-center justify-between gap-3"><Badge>{post.categoryName || "Platform Updates"}</Badge><span className="flex items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]"><CalendarDays className="size-3" />{formatDate(post.publishedAt)}</span></div><CardTitle className="line-clamp-2 text-lg leading-tight group-hover:text-[hsl(var(--primary))]">{post.title}</CardTitle></CardHeader>{post.excerpt ? <CardContent className="line-clamp-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{post.excerpt}</CardContent> : null}</Card></Link>)}{!filtered.length ? <div className="col-span-full rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]"><Newspaper className="mx-auto mb-2 size-7" />No articles in this category yet.</div> : null}</div>
  </div>;
}
