"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, Heart, MapPin, MessageSquare, Minus, PackageCheck, Phone, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriceDisplay } from "@/components/ui/price-display";
import { VerifiedMark } from "@/components/ui/verified-mark";
import { usePlatformStore } from "@/hooks/use-platform-store";

type ProductDetail = {
  id?: string;
  sellerId?: string;
  name: string;
  slug: string;
  type: string;
  category: string;
  price: string;
  compareAt?: string;
  seller: string;
  stock: number;
  rating: number;
  downloads: number;
  delivery: string;
  image: string;
  images?: string[];
  location?: string;
  description?: string;
  tools: string[];
  isVerified?: boolean;
  sellerVerified?: boolean;
  sellerPhone?: string;
  sellerEmail?: string;
};

export function ProductDetailExperience({ initialProduct }: { initialProduct: ProductDetail | null }) {
  const router = useRouter();
  const addToCart = usePlatformStore((state) => state.addToCart);
  const [cartMessage, setCartMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState(initialProduct?.image ?? "");
  const [quantity, setQuantity] = useState(1);
  const product = initialProduct;
  const productDescription = product && "description" in product ? product.description : undefined;

  if (!product) {
    return (
      <PageShell eyebrow="Product" title="Product not found" description="This product is not available yet.">
        <Card>
          <CardContent className="p-8 text-center">
            <PackageCheck className="mx-auto mb-3 size-8 text-[hsl(var(--primary))]" />
            <p className="text-[hsl(var(--muted-foreground))]">Create and publish a product to view it here.</p>
            <Button asChild className="mt-5">
              <Link href="/marketplace">Back to marketplace</Link>
            </Button>
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  const activeProduct = product as ProductDetail;
  const verifiedCheckout = Boolean(activeProduct.isVerified || activeProduct.sellerVerified);
  const whatsappPhone = activeProduct.sellerPhone?.replace(/[^\d+]/g, "").replace(/^\+/, "");
  const callHref = whatsappPhone ? `tel:${whatsappPhone}` : "";
  const sellerMessageHref = activeProduct.sellerId
    ? `/messages/${activeProduct.sellerId}`
    : `/messages?context=product&product=${encodeURIComponent(activeProduct.slug)}`;

  function addProductToCart(openCheckout = false) {
    if (!verifiedCheckout) {
      const nextMessage = "This seller is not verified for online checkout yet. Contact the seller directly.";
      setCartMessage(nextMessage);
      toast.message(nextMessage);
      return;
    }

    for (let index = 0; index < quantity; index += 1) addToCart(activeProduct.slug);
    setCartMessage(`${activeProduct.name} added to cart.`);
    toast.success(`${activeProduct.name} added to cart.`);
    if (openCheckout) {
      router.push("/marketplace/cart");
    }
  }

  return (
    <PageShell eyebrow="Marketplace" title="Product details" description="Review the item, seller, delivery and purchase information before paying.">
      <Link href="/marketplace" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--primary))]"><ChevronLeft className="size-4" />Back to all products</Link>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,.8fr)_21rem]">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[5rem_1fr]">
            <div className="order-2 flex gap-2 overflow-x-auto md:order-1 md:flex-col">
              {(activeProduct.images?.length ? activeProduct.images : [activeProduct.image]).map((image) => <button key={image} type="button" onClick={() => setSelectedImage(image)} className={selectedImage === image ? "relative aspect-square w-20 shrink-0 overflow-hidden rounded-md border-2 border-[hsl(var(--primary))] md:w-full" : "relative aspect-square w-20 shrink-0 overflow-hidden rounded-md border border-[hsl(var(--border))] md:w-full"}><img src={image} alt="" className="size-full object-cover" /></button>)}
            </div>
            <div className="order-1 overflow-hidden rounded-md border border-[hsl(var(--border))] md:order-2">
              <img src={selectedImage || activeProduct.image} alt={activeProduct.name} className="aspect-[4/3] w-full object-cover" />
            </div>
          </div>
          <Card><CardContent className="p-5"><h2 className="font-black">Description</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[hsl(var(--muted-foreground))]">{productDescription || "The seller has not added a description yet."}</p></CardContent></Card>
          <Card><CardContent className="flex items-center justify-between gap-4 p-5"><div><p className="font-black">{activeProduct.seller}</p><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Verified marketplace seller</p></div>{verifiedCheckout ? <VerifiedMark label="Verified seller" /> : null}<Button asChild variant="outline"><Link href={sellerMessageHref}>View profile</Link></Button></CardContent></Card>
        </div>

        <section className="space-y-5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 shadow-sm">
          <div><div className="flex flex-wrap gap-2"><Badge>{activeProduct.type}</Badge><Badge>{activeProduct.category}</Badge></div><h1 className="mt-4 text-2xl font-black leading-tight sm:text-3xl">{activeProduct.name}</h1><PriceDisplay price={activeProduct.price} compareAt={activeProduct.compareAt} className="mt-3 text-3xl text-[hsl(var(--primary))]" /></div>
          <div className="flex flex-wrap gap-4 border-y border-[hsl(var(--border))] py-4 text-sm font-semibold"><span className="inline-flex items-center gap-1.5"><PackageCheck className="size-4 text-[hsl(var(--primary))]" />{activeProduct.stock} available</span><span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-[hsl(var(--primary))]" />{activeProduct.location || "Location arranged with seller"}</span><span>{activeProduct.rating.toFixed(1)} rating</span></div>
          <div><p className="mb-2 text-xs font-black uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Product information</p><div className="divide-y divide-[hsl(var(--border))] text-sm">{[["Condition", activeProduct.type], ["Category", activeProduct.category], ["Delivery", activeProduct.delivery], ...activeProduct.tools.slice(0, 6).map((tool, index) => [`Detail ${index + 1}`, tool])].map(([label, value]) => <div key={`${label}-${value}`} className="grid grid-cols-[8rem_1fr] gap-3 py-2.5"><span className="text-[hsl(var(--muted-foreground))]">{label}</span><span className="font-semibold">{value}</span></div>)}</div></div>
          <div className="grid grid-cols-4 gap-2"><Button asChild variant="outline"><Link href={sellerMessageHref} aria-label="Message seller"><MessageSquare className="size-5" /></Link></Button>{callHref ? <Button asChild variant="outline"><a href={callHref} aria-label="Call seller"><Phone className="size-5" /></a></Button> : <Button variant="outline" disabled aria-label="Phone unavailable"><Phone className="size-5" /></Button>}<Button variant="outline" aria-label="Save product"><Heart className="size-5" /></Button><Button variant="outline" aria-label="Share product"><ShoppingBag className="size-5" /></Button></div>
        </section>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap gap-2">
                <Badge>{activeProduct.type}</Badge>
                <Badge>{activeProduct.delivery}</Badge>
                <Badge>{verifiedCheckout ? "Online checkout" : "Contact seller"}</Badge>
              </div>
              <CardTitle className="pt-3">Purchase</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {verifiedCheckout ? (
                <>
                  <div><p className="mb-2 text-sm font-bold">Quantity</p><div className="grid grid-cols-[3rem_1fr_3rem] overflow-hidden rounded-lg border border-[hsl(var(--border))]"><button type="button" className="grid h-11 place-items-center hover:bg-[hsl(var(--muted))]" onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="Decrease quantity"><Minus className="size-4" /></button><span className="grid place-items-center border-x border-[hsl(var(--border))] font-black">{quantity}</span><button type="button" className="grid h-11 place-items-center hover:bg-[hsl(var(--muted))]" onClick={() => setQuantity((current) => Math.min(activeProduct.stock || 1, current + 1))} aria-label="Increase quantity"><Plus className="size-4" /></button></div></div>
                  <Button className="w-full" onClick={() => addProductToCart(false)}>
                    <Wallet className="size-4" />
                    Add to cart
                  </Button>
                  <Button className="w-full" variant="outline" onClick={() => addProductToCart(true)}>
                    <PackageCheck className="size-4" />
                    Pay now
                  </Button>
                </>
              ) : (
                <div className="grid gap-2">
                  <Button asChild className="w-full">
                    <Link href={sellerMessageHref}>
                      <MessageSquare className="size-4" />
                      Message seller
                    </Link>
                  </Button>
                  {callHref ? (
                    <Button asChild className="w-full" variant="outline">
                      <a href={callHref}>
                        <Phone className="size-4" />
                        Call seller
                      </a>
                    </Button>
                  ) : (
                    <Button className="w-full" variant="outline" disabled>
                      <Phone className="size-4" />
                      Call seller
                    </Button>
                  )}
                </div>
              )}
              {cartMessage ? (
                <p className="rounded-md border border-[hsl(var(--primary))]/25 bg-[hsl(var(--primary))]/10 p-3 text-sm font-medium text-[hsl(var(--primary))]">
                  {cartMessage}
                </p>
              ) : null}
              <p className="hidden text-sm leading-6 text-[hsl(var(--muted-foreground))] sm:block">
                {verifiedCheckout
                  ? "Supports wallet, card, PayPal, mobile money, coupons, invoices, refunds, and seller payout attribution."
                  : "Online checkout opens after the seller account is verified. Use message or call to agree on delivery directly."}
              </p>
            </CardContent>
          </Card>
          <Card><CardContent className="space-y-4 p-5"><div className="flex gap-3"><ShieldCheck className="size-6 text-[hsl(var(--primary))]" /><div><p className="font-black">Buy with confidence</p><p className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">Secure checkout and verified seller information.</p></div></div><div className="flex gap-3"><Truck className="size-6 text-[hsl(var(--primary))]" /><div><p className="font-black">Shipping</p><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{activeProduct.delivery}</p></div></div><div className="flex gap-3"><RotateCcw className="size-6 text-[hsl(var(--primary))]" /><div><p className="font-black">Returns</p><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">Contact the seller if the item is not as described.</p></div></div></CardContent></Card>
        </aside>
      </div>
    </PageShell>
  );
}
