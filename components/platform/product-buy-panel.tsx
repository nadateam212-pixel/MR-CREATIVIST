"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Store
} from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { BillingAddressFields } from "@/components/forms/billing-address-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PriceDisplay } from "@/components/ui/price-display";
import {
  ProductCard,
  type ProductCardProduct
} from "@/components/ui/product-card";
import { SafeImage } from "@/components/ui/safe-image";
import {
  billingAddressIsComplete,
  emptyBillingAddress,
  type BillingAddressValue
} from "@/lib/billing-address";
import {
  convertMoney,
  formatConvertedAmount,
  parseMoney
} from "@/lib/currency";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import {
  PaymentMethodSelector,
  type CheckoutPaymentDetails,
  type CheckoutPaymentMethod
} from "@/components/platform/payment-method-selector";
import { useI18n } from "@/hooks/use-i18n";
import { useUserPreferences } from "@/hooks/use-user-preferences";

type BuyProduct = ProductCardProduct & {
  id?: string;
  name: string;
  slug: string;
  type: string;
  seller: string;
  price: string;
  delivery: string;
  images?: string[];
  listingVerified?: boolean;
};

export function ProductBuyPanel({
  product,
  recommendations = []
}: {
  product: BuyProduct;
  recommendations?: ProductCardProduct[];
}) {
  const [quantity, setQuantity] = useState(1);
  const [buyer, setBuyer] = useState({ name: "", email: "" });
  const [billingAddress, setBillingAddress] =
    useState<BillingAddressValue>(emptyBillingAddress);
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod>("mtn_momo");
  const [paymentDetails, setPaymentDetails] = useState<CheckoutPaymentDetails>({
    mobilePhone: "",
    paypalEmail: "",
    cardNumber: "",
    cardName: "",
    cardExpiry: "",
    cardCvc: ""
  });
  const [walletBalanceFrw, setWalletBalanceFrw] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const productImages = (product.images?.length
    ? product.images
    : [product.image]
  ).filter(Boolean);
  const [selectedImage, setSelectedImage] = useState(
    productImages[0] || product.image
  );
  const { data: session } = useSession();
  const preferences = useUserPreferences();
  const { t } = useI18n();
  const parsedPrice = parseMoney(product.price);
  const unitPriceUsd = parsedPrice
    ? convertMoney(
        parsedPrice.amount,
        parsedPrice.currency,
        "USD",
        preferences.usdToFrw
      )
    : 0;
  const total = unitPriceUsd * quantity;
  const displayFrw = (amount: number) =>
    formatConvertedAmount(amount, "FRW", "FRW", preferences.usdToFrw);
  const attributes = [
    product.category,
    product.subcategory,
    product.brand,
    product.variant,
    product.condition,
    ...(product.tags ?? []),
    ...(product.tools ?? [])
  ]
    .map((value) => String(value ?? "").trim())
    .filter((value, index, values) => value && values.indexOf(value) === index)
    .slice(0, 6);
  const available = Number(product.stock ?? 0) > 0;

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const [walletResponse, profileResponse] = await Promise.all([
          fetch("/api/wallet", { cache: "no-store" }),
          fetch("/api/profile", { cache: "no-store" })
        ]);
        const [walletPayload, profilePayload] = await Promise.all([
          walletResponse.json().catch(() => ({})),
          profileResponse.json().catch(() => ({}))
        ]);
        if (active && walletResponse.ok) {
          setWalletBalanceFrw(Number(walletPayload.balance ?? 0));
        }
        if (active && profileResponse.ok) {
          setBuyer({
            name: String(profilePayload.name ?? session?.user?.name ?? ""),
            email: String(profilePayload.email ?? session?.user?.email ?? "")
          });
          if (profilePayload.billingAddress) {
            setBillingAddress({
              ...emptyBillingAddress,
              ...profilePayload.billingAddress
            });
          }
        }
      } catch {
        if (active) setWalletBalanceFrw(0);
      }
    }

    void loadAccount();
    return () => {
      active = false;
    };
  }, [session?.user?.email, session?.user?.name]);

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (paymentMethod === "stripe") {
      setStatus(
        "Stripe card payments are coming soon. Choose MTN MoMo, PayPal, or Wallet."
      );
      toast.error("Stripe card payments are coming soon.");
      return;
    }
    if (!billingAddressIsComplete(billingAddress)) {
      setStatus(
        "Enter your billing address or use the live location button before payment."
      );
      toast.error("Billing address is required.");
      return;
    }

    setSubmitting(true);
    setStatus("Processing payment...");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName: buyer.name,
          buyerEmail: buyer.email,
          billingAddress,
          paymentMethod,
          paymentDetails,
          items: [{ productId: product.id ?? product.slug, quantity }]
        })
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(payload.error ?? "Order failed.");

      if (payload.approvalUrl) {
        setStatus("Redirecting to PayPal...");
        globalThis.location.assign(payload.approvalUrl);
        return;
      }

      setStatus(
        payload.message ??
          "Order saved. Check your email for fulfillment details."
      );
      toast.success(payload.message ?? "Order saved successfully.");
    } catch (error) {
      const nextMessage = publicPaymentErrorMessage(error, "Order failed.");
      setStatus(nextMessage);
      toast.error(nextMessage);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0 space-y-5">
        <Card className="overflow-hidden">
          <CardContent className="grid gap-0 p-0 lg:grid-cols-[minmax(0,1.12fr)_minmax(19rem,.88fr)]">
            <div className="border-b border-[hsl(var(--border))] bg-[hsl(var(--muted))]/40 p-3 lg:border-b-0 lg:border-r">
              <div className="relative aspect-[16/11] overflow-hidden rounded-lg bg-[hsl(var(--muted))]">
                <SafeImage
                  src={selectedImage || product.image}
                  alt={product.name}
                  fill
                  sizes="(min-width: 1280px) 48vw, 92vw"
                  priority
                  fetchPriority="high"
                  className="object-cover"
                />
                <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-black text-white ${available ? "bg-emerald-600" : "bg-red-600"}`}>
                  {available ? "Available" : "Sold out"}
                </span>
                {product.deliveryEstimate || product.delivery ? (
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-3 py-1.5 text-xs font-black text-white backdrop-blur-sm">
                    {product.deliveryEstimate || product.delivery}
                  </span>
                ) : null}
              </div>
              {productImages.length > 1 ? (
                <div className="mt-3 grid grid-cols-5 gap-2" aria-label="Product images">
                  {productImages.slice(0, 5).map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(image)}
                      className={`relative aspect-square overflow-hidden rounded-md border-2 ${selectedImage === image ? "border-[hsl(var(--primary))]" : "border-transparent"}`}
                      aria-label={`Show product image ${index + 1}`}
                    >
                      <SafeImage src={image} alt="" fill sizes="96px" className="object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col p-5">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.12em] text-[hsl(var(--primary))]">
                <Store className="size-4" />
                Marketplace product
              </div>
              <h2 className="mt-3 text-2xl font-black leading-tight">{product.name}</h2>
              <p className="mt-2 text-sm font-semibold text-[hsl(var(--muted-foreground))]">
                Sold by <span className="text-[hsl(var(--foreground))]">{product.seller}</span>
              </p>
              <PriceDisplay
                price={product.price}
                compareAt={product.compareAt}
                className="mt-4 text-2xl font-black text-[hsl(var(--primary))]"
                compareAtClassName="text-sm"
              />
              {product.description ? (
                <p className="mt-4 whitespace-pre-line text-sm font-medium leading-6 text-[hsl(var(--muted-foreground))]">
                  {product.description}
                </p>
              ) : null}
              {attributes.length ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {attributes.map((attribute) => (
                    <Badge key={attribute}>{attribute}</Badge>
                  ))}
                </div>
              ) : null}
              <div className="mt-5 grid gap-3 border-t border-[hsl(var(--border))] pt-4 text-sm font-bold text-[hsl(var(--muted-foreground))] sm:grid-cols-2 lg:grid-cols-1">
                <p className="flex items-center gap-2">
                  <PackageCheck className="size-4 text-emerald-600" />
                  {product.type} · {product.delivery || "Delivery arranged with seller"}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="size-4 text-[hsl(var(--primary))]" />
                  {product.location || "Kigali, Rwanda"}
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-[hsl(var(--primary))]" />
                  Secure checkout and order confirmation
                </p>
              </div>
              <Button asChild variant="outline" className="mt-5 w-full">
                <Link href={`/marketplace/product/${product.slug}`}>
                  View full product details
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {recommendations.length ? (
          <section aria-labelledby="recommended-products">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[hsl(var(--primary))]">
                  Keep exploring
                </p>
                <h2 id="recommended-products" className="mt-1 text-xl font-black">
                  Recommended products
                </h2>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/marketplace">View all <ArrowRight className="size-4" /></Link>
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {recommendations.slice(0, 3).map((item) => (
                <ProductCard key={item.slug} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <Card className="xl:sticky xl:top-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="size-5 text-[hsl(var(--primary))]" />
            Complete purchase
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={submitOrder}>
            <Input
              required
              placeholder="Full name"
              value={buyer.name}
              onChange={(event) =>
                setBuyer((current) => ({
                  ...current,
                  name: event.target.value
                }))
              }
            />
            <Input
              required
              type="email"
              placeholder="Email address"
              value={buyer.email}
              onChange={(event) =>
                setBuyer((current) => ({
                  ...current,
                  email: event.target.value
                }))
              }
            />
            <BillingAddressFields
              value={billingAddress}
              onChange={setBillingAddress}
              disabled={submitting}
              compact
            />
            <Input
              min={1}
              type="number"
              aria-label="Quantity"
              value={quantity}
              onChange={(event) =>
                setQuantity(Math.max(1, Number(event.target.value)))
              }
            />
            <PaymentMethodSelector
              value={paymentMethod}
              onChange={setPaymentMethod}
              details={paymentDetails}
              onDetailsChange={setPaymentDetails}
              walletBalance={displayFrw(walletBalanceFrw)}
            />
            <div className="flex justify-between border-t border-[hsl(var(--border))] pt-4 font-semibold">
              <span>{t("commerce.total")}</span>
              <span>
                {formatConvertedAmount(
                  total,
                  "USD",
                  preferences.currency,
                  preferences.usdToFrw
                )}
              </span>
            </div>
            {status ? (
              <p className="text-sm font-medium text-[hsl(var(--primary))]">
                {status}
              </p>
            ) : null}
            <Button type="submit" disabled={submitting}>
              <CreditCard className="size-4" />
              {submitting ? "Processing..." : "Pay securely"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
