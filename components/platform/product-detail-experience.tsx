"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Heart, MapPin, MessageSquare, Minus, PackageCheck, Phone, Plus, Share2, ShoppingCart, Star, Truck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/ui/price-display";
import { ProductCard, type ProductCardProduct } from "@/components/ui/product-card";
import { SafeImage } from "@/components/ui/safe-image";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { usePlatformStore } from "@/hooks/use-platform-store";

type ProductDetail = ProductCardProduct & { sellerEmail?: string };

export function ProductDetailExperience({ initialProduct, recommendations = [] }: { initialProduct: ProductDetail | null; recommendations?: ProductCardProduct[] }) {
  const router = useRouter();
  const addToCart = usePlatformStore((state) => state.addToCart);
  const product = initialProduct;
  const images = useMemo(() => Array.from(new Set([...(product?.images ?? []), product?.image].filter(Boolean) as string[])), [product]);
  const [selectedImage, setSelectedImage] = useState(images[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [saved, setSaved] = useState(false);
  const [rating, setRating] = useState(Number(product?.rating ?? 0));
  useEffect(() => {
    if (product?.slug) setSaved(window.localStorage.getItem("saved-product:" + product.slug) === "1");
  }, [product?.slug]);

  if (!product) {
    return <div className="app-frame py-12 text-center"><PackageCheck className="mx-auto size-10 text-[hsl(var(--primary))]" /><h1 className="mt-3 text-2xl font-black">Product not found</h1><Button asChild className="mt-5"><Link href="/marketplace">Back to marketplace</Link></Button></div>;
  }
  const activeProduct = product;

  const verifiedCheckout = Boolean(product.isVerified || product.sellerVerified);
  const available = Number(product.stock ?? 0) > 0;
  const phone = String(product.sellerPhone ?? "").replace(/\D/g, "");
  const messageHref = product.sellerId ? `/messages/${product.sellerId}?context=product&product=${encodeURIComponent(product.slug)}` : `/messages?context=product&product=${encodeURIComponent(product.slug)}`;
  const tags = Array.from(new Set([product.category, product.subcategory, product.type, product.brand, product.condition, ...(product.tags ?? []), ...(product.tools ?? [])].filter(Boolean) as string[])).slice(0, 6);

  function add(openCheckout: boolean) {
    if (!available) return toast.error("This product is sold out.");
    if (!verifiedCheckout) return toast.message("Contact the seller to confirm this item before checkout.");
    for (let index = 0; index < quantity; index += 1) addToCart(activeProduct.slug);
    toast.success(`${activeProduct.name} added to cart.`);
    if (openCheckout) router.push(`${`/marketplace/product/${activeProduct.slug}`}/buy`);
  }

  function toggleSaved() {
    const next = !saved;
    setSaved(next);
    window.localStorage.setItem("saved-product:" + activeProduct.slug, next ? "1" : "0");
  }
  async function rate(value: number) {
    try {
      const response = await fetch("/api/products/" + activeProduct.slug + "/rating", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating: Math.max(2.5, value) }) });
      const result = await response.json();
      if (!response.ok) { toast.error(result.error); return; }
      setRating(result.rating); toast.success("Rating saved.");
    } catch { toast.error("Rating could not be saved."); }
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: activeProduct.name, url }).catch(() => undefined);
    else { await navigator.clipboard.writeText(url); toast.success("Product link copied."); }
  }

  return (
    <div className="app-frame py-4 lg:py-6">
      <Link href="/marketplace" className="mb-3 inline-flex items-center gap-1.5 text-xs font-black text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--primary))]"><ChevronLeft className="size-4" />Marketplace</Link>
      <section className="grid gap-5 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 shadow-sm lg:grid-cols-[minmax(0,1.03fr)_minmax(22rem,.97fr)] lg:p-5">
        <div className="grid min-w-0 gap-3 sm:grid-cols-[4.75rem_minmax(0,1fr)]">
          <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
            {images.map((image, index) => <button key={`${image}-${index}`} type="button" onClick={() => setSelectedImage(image)} className={`relative aspect-square w-16 shrink-0 overflow-hidden rounded-lg border-2 sm:w-full ${selectedImage === image ? "border-[hsl(var(--primary))]" : "border-transparent"}`}><SafeImage src={image} alt={`${product.name} view ${index + 1}`} fill sizes="76px" className="object-cover" /></button>)}
          </div>
          <div className="relative order-1 aspect-square overflow-hidden rounded-xl bg-[hsl(var(--muted))] sm:order-2">
            <SafeImage src={selectedImage || product.image} alt={product.name} fill sizes="(min-width: 1024px) 46vw, 92vw" priority className="object-cover" />
            <button type="button" onClick={toggleSaved} className="absolute right-3 top-3 hidden size-10 place-items-center rounded-full bg-white/90 text-slate-900 shadow-lg lg:grid" aria-label="Save product"><Heart className={`size-5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} /></button>
            <span className="absolute bottom-3 right-3 rounded-md bg-black/70 px-2.5 py-1 text-xs font-black text-white">{Math.max(1, images.indexOf(selectedImage) + 1)}/{Math.max(1, images.length)}</span>
          </div>
          <div className="order-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[hsl(var(--background))] p-2 lg:hidden">
            <span className="flex gap-0.5">{[1,2,3,4,5].map(value => <button key={value} aria-label={"Rate " + value + " stars"} onClick={() => void rate(value)}><Star className={rating >= value ? "size-5 fill-amber-400 text-amber-400" : "size-5 text-amber-400"}/></button>)}</span>
            <div className="flex items-center gap-3">
              <a aria-label="WhatsApp seller" href={phone ? `https://wa.me/${phone}` : undefined} className={phone ? "text-emerald-600" : "opacity-40"}><WhatsAppIcon className="size-5"/></a>
              <Link aria-label="Message seller" href={messageHref}><MessageSquare className="size-5"/></Link>
              <a aria-label="Call seller" href={phone ? `tel:+${phone}` : undefined} className={phone ? "" : "opacity-40"}><Phone className="size-5"/></a>
              <button aria-label="Share product" onClick={() => void share()}><Share2 className="size-5"/></button>
              <button aria-label="Like product" aria-pressed={saved} onClick={toggleSaved}><Heart className={saved ? "size-5 fill-red-500 text-red-500" : "size-5"}/></button>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-black uppercase tracking-wider text-[hsl(var(--primary))]">{product.category}</p><h1 className="mt-1 text-2xl font-black leading-tight sm:text-3xl">{product.name}</h1><p className="mt-1 flex items-center gap-1 text-sm font-bold text-[hsl(var(--muted-foreground))]"><UserRound className="size-4"/> {product.seller}{verifiedCheckout ? <VerifiedMark label="Verified seller" className="size-4" /> : null}</p></div><Button className="hidden lg:inline-flex" size="icon" variant="outline" onClick={() => void share()} aria-label="Share product"><Share2 className="size-4" /></Button></div>
          <div className="mt-3 flex flex-wrap items-center gap-3"><span className="hidden items-center gap-1 lg:flex">{[1,2,3,4,5].map((value) => <button key={value} type="button" aria-label={"Rate " + value + " stars"} onClick={() => void rate(value)}><Star className={rating >= value ? "size-5 fill-amber-400 text-amber-400" : "size-5 text-amber-400"}/></button>)}</span><span className={available ? "rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-black text-emerald-600" : "rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-black text-red-500"}>{available ? "In stock" : "Sold out"}</span></div>
          <PriceDisplay price={product.price} compareAt={product.compareAt} className="mt-3 text-2xl font-black text-[hsl(var(--primary))]" />
          {product.description ? <p className="mt-3 line-clamp-3 text-sm font-medium leading-6 text-[hsl(var(--muted-foreground))]">{product.description}</p> : null}
          {tags.length ? <div className="mt-3 flex flex-wrap gap-1.5">{tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div> : null}

          <div className="mt-4 grid grid-cols-2 gap-2">
            
            <Button onClick={() => add(false)} disabled={!available}><ShoppingCart className="size-4" />Add to cart</Button>
            <Button variant="outline" onClick={() => add(true)} disabled={!available}>Buy now</Button>
          </div>
          <div className="mt-3 hidden items-center justify-center gap-3 lg:flex">
            <Button asChild size="icon" aria-label="Message seller" variant="outline"><Link href={messageHref}><MessageSquare className="size-4" /></Link></Button>
            <Button asChild={Boolean(phone)} size="icon" variant="outline" disabled={!phone}>{phone ? <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer"><WhatsAppIcon className="size-4" /></a> : <span><WhatsAppIcon className="size-4" /></span>}</Button>
            <Button asChild={Boolean(phone)} size="icon" variant="outline" disabled={!phone}>{phone ? <a href={`tel:+${phone}`}><Phone className="size-4" /></a> : <span><Phone className="size-4" /></span>}</Button>
          </div>
          <div className="mt-auto grid gap-2 border-t border-[hsl(var(--border))] pt-4 text-xs font-bold text-[hsl(var(--muted-foreground))] sm:grid-cols-3">
            <span className="flex items-center gap-1.5"><Truck className="size-4 text-emerald-600" />{product.deliveryEstimate || product.delivery || "Confirm delivery"}</span>
            <span className="flex items-center gap-1.5"><MapPin className="size-4 text-[hsl(var(--primary))]" />{product.location || "Arrange with seller"}</span>
            <span className="flex items-center gap-1.5"><ShoppingCart className="size-4 text-[hsl(var(--primary))]" />{product.soldCount ?? product.downloads ?? 0} sold</span>
          </div>
        </div>
      </section>

      {product.description ? <section className="mt-5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5"><h2 className="text-lg font-black">Product description</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[hsl(var(--muted-foreground))]">{product.description}</p></section> : null}
      {recommendations.length ? <section className="mt-7"><div className="mb-3 flex items-end justify-between"><div><p className="text-xs font-black uppercase tracking-wider text-[hsl(var(--primary))]">More to explore</p><h2 className="text-xl font-black">Recommended products</h2></div><Link href="/marketplace" className="text-xs font-black text-[hsl(var(--primary))]">View all →</Link></div><div className="card-grid-fill grid-catalog-products">{recommendations.map((item) => <ProductCard key={item.slug} product={item} />)}</div></section> : null}
    </div>
  );
}
