"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  MessageSquare,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Wallet
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BillingAddressFields } from "@/components/forms/billing-address-fields";
import { PriceDisplay } from "@/components/ui/price-display";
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
import { usePlatformStore } from "@/hooks/use-platform-store";
import { useUserPreferences } from "@/hooks/use-user-preferences";

type CheckoutProduct = {
  id?: string;
  sellerId?: string;
  slug: string;
  name: string;
  type: string;
  delivery: string;
  seller: string;
  price: string;
  isVerified?: boolean;
  sellerVerified?: boolean;
};

export function CheckoutWorkbench({
  mode = "cart",
  products = []
}: {
  mode?: "cart" | "checkout";
  products?: CheckoutProduct[];
}) {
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
  const [buyer, setBuyer] = useState({ name: "", email: "" });
  const [billingAddress, setBillingAddress] =
    useState<BillingAddressValue>(emptyBillingAddress);
  const [walletBalanceFrw, setWalletBalanceFrw] = useState(0);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderStatus, setOrderStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { data: session } = useSession();
  const preferences = useUserPreferences();
  const { t } = useI18n();
  const cartItems = usePlatformStore((state) => state.cartItems);
  const addToCart = usePlatformStore((state) => state.addToCart);
  const updateCartQuantity = usePlatformStore(
    (state) => state.updateCartQuantity
  );
  const clearCart = usePlatformStore((state) => state.clearCart);
  const marketplaceProducts = useMemo(() => products, [products]);

  const cartProducts = marketplaceProducts
    .filter((product) => cartItems[product.slug])
    .map((product) => {
      const parsed = parseMoney(product.price);
      const unitPrice = parsed
        ? convertMoney(
            parsed.amount,
            parsed.currency,
            "USD",
            preferences.usdToFrw
          )
        : 0;

      return {
        ...product,
        quantity: cartItems[product.slug] ?? 0,
        subtotal: unitPrice * (cartItems[product.slug] ?? 0)
      };
    });

  const subtotal = cartProducts.reduce(
    (total, product) => total + product.subtotal,
    0
  );
  const total = subtotal;
  const suggestedProducts = useMemo(
    () => marketplaceProducts.slice(0, 3),
    [marketplaceProducts]
  );
  const displayMoney = (amount: number) =>
    formatConvertedAmount(
      amount,
      "USD",
      preferences.currency,
      preferences.usdToFrw
    );
  const displayFrw = (amount: number) =>
    formatConvertedAmount(amount, "FRW", "FRW", preferences.usdToFrw);
  const canCheckoutProduct = (product: CheckoutProduct) =>
    Boolean(product.isVerified || product.sellerVerified);
  const unverifiedCartProducts = cartProducts.filter(
    (product) => !canCheckoutProduct(product)
  );
  const buyerName = buyer.name || session?.user?.name || "";
  const buyerEmail = buyer.email || session?.user?.email || "";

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
            name: String(profilePayload.name ?? ""),
            email: String(profilePayload.email ?? "")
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
  }, []);

  async function completeOrder() {
    if (unverifiedCartProducts.length) {
      const message =
        "Remove unverified contact-only products before checkout.";
      setOrderStatus(message);
      toast.error(message);
      return;
    }

    if (!buyerName.trim() || !buyerEmail.trim()) {
      const message = "Enter customer name and email before checkout.";
      setOrderStatus(message);
      toast.error(message);
      return;
    }
    if (!billingAddressIsComplete(billingAddress)) {
      const message =
        "Enter your billing address or use the live location button before checkout.";
      setOrderStatus(message);
      toast.error(message);
      return;
    }

    if (paymentMethod === "stripe") {
      const message =
        "Stripe card payments are coming soon. Choose MTN MoMo, PayPal, or Wallet.";
      setOrderStatus(message);
      toast.error(message);
      return;
    }

    setSubmitting(true);
    setOrderStatus("Saving order...");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName,
          buyerEmail,
          billingAddress,
          paymentMethod,
          paymentDetails,
          items: cartProducts.map((product) => ({
            productId:
              "id" in product && product.id ? product.id : product.slug,
            quantity: product.quantity
          }))
        })
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "Order could not be saved.");
      }
      const payload = await response.json();

      if (payload.approvalUrl) {
        setOrderStatus("Redirecting to PayPal...");
        globalThis.location.assign(payload.approvalUrl);
        return;
      }

      setOrderStatus(payload.message ?? "Order saved.");
      toast.success(payload.message ?? "Order saved successfully.");
      clearCart();
      setOrderComplete(true);
    } catch (error) {
      const nextMessage = publicPaymentErrorMessage(
        error,
        "Order completed on this device. Please try again if it does not appear in your orders."
      );
      setOrderStatus(nextMessage);
      toast.error(nextMessage);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1fr_24rem]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <ShoppingCart className="size-5 text-[hsl(var(--primary))]" />
              <CardTitle>
                {mode === "checkout" ? "Checkout" : "Shopping cart"}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {orderComplete ? (
              <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/35 p-5">
                <p className="flex items-center gap-2 text-lg font-semibold text-[hsl(var(--primary))]">
                  <CheckCircle2 className="size-5" />
                  Order completed
                </p>
                <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
                  Downloads, invoices, seller notifications, wallet transaction,
                  and order tracking are ready in the local workflow.
                </p>
                {orderStatus ? (
                  <p className="mt-3 text-sm font-medium">{orderStatus}</p>
                ) : null}
              </div>
            ) : cartProducts.length > 0 ? (
              <>
                {unverifiedCartProducts.length ? (
                  <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-4 text-sm font-medium text-amber-700">
                    {unverifiedCartProducts.length} contact-only product
                    {unverifiedCartProducts.length === 1 ? "" : "s"} must be
                    removed or discussed with the seller before online checkout.
                  </div>
                ) : null}
                {cartProducts.map((product) => (
                  <div
                    key={product.slug}
                    className="grid gap-4 rounded-lg border border-[hsl(var(--border))] p-4 md:grid-cols-[1fr_auto] md:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap gap-2">
                        <Badge>{product.type}</Badge>
                        <Badge>{product.delivery}</Badge>
                        {canCheckoutProduct(product) ? (
                          <Badge>Verified checkout</Badge>
                        ) : (
                          <Badge>Contact seller</Badge>
                        )}
                      </div>
                      <h2 className="mt-3 text-lg font-semibold">
                        {product.name}
                      </h2>
                      <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                        Sold by {product.seller}
                      </p>
                      {!canCheckoutProduct(product) ? (
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="mt-3"
                        >
                          <Link
                            href={
                              "sellerId" in product && product.sellerId
                                ? `/messages/${product.sellerId}`
                                : `/marketplace/product/${product.slug}`
                            }
                          >
                            <MessageSquare className="size-4" />
                            Contact seller
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() =>
                          updateCartQuantity(product.slug, product.quantity - 1)
                        }
                      >
                        <Minus className="size-4" />
                      </Button>
                      <span className="w-8 text-center font-semibold">
                        {product.quantity}
                      </span>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() =>
                          updateCartQuantity(product.slug, product.quantity + 1)
                        }
                      >
                        <Plus className="size-4" />
                      </Button>
                      <p className="w-24 text-right font-semibold">
                        {displayMoney(product.subtotal)}
                      </p>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {suggestedProducts.map((product) => (
                  <div
                    key={product.slug}
                    className="rounded-lg border border-[hsl(var(--border))] p-4"
                  >
                    <Badge>{product.type}</Badge>
                    <h3 className="mt-3 font-semibold">{product.name}</h3>
                    <PriceDisplay
                      price={product.price}
                      className="mt-2 text-sm font-medium text-[hsl(var(--muted-foreground))]"
                    />
                    {canCheckoutProduct(product) ? (
                      <Button
                        className="mt-4 w-full"
                        size="sm"
                        onClick={() => {
                          addToCart(product.slug);
                          toast.success(`${product.name} added to cart.`);
                        }}
                      >
                        <ShoppingCart className="size-4" />
                        Add
                      </Button>
                    ) : (
                      <Button
                        asChild
                        className="mt-4 w-full"
                        size="sm"
                        variant="outline"
                      >
                        <Link href={`/marketplace/product/${product.slug}`}>
                          <MessageSquare className="size-4" />
                          Contact
                        </Link>
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[hsl(var(--muted-foreground))]">
                  {t("commerce.subtotal")}
                </span>
                <span>{displayMoney(subtotal)}</span>
              </div>
              <div className="border-t border-[hsl(var(--border))] pt-3 text-base font-semibold">
                <div className="flex justify-between">
                  <span>{t("commerce.total")}</span>
                  <span>{displayMoney(total)}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <p className="text-sm font-medium">Payment method</p>
              <PaymentMethodSelector
                value={paymentMethod}
                onChange={setPaymentMethod}
                details={paymentDetails}
                onDetailsChange={setPaymentDetails}
                walletBalance={displayFrw(walletBalanceFrw)}
              />
            </div>

            <div className="grid gap-2">
              <p className="text-sm font-medium">Customer</p>
              <Input
                value={buyerName}
                onChange={(event) =>
                  setBuyer((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
                placeholder="Full name"
              />
              <Input
                value={buyerEmail}
                onChange={(event) =>
                  setBuyer((current) => ({
                    ...current,
                    email: event.target.value
                  }))
                }
                inputMode="email"
                placeholder="Email address"
              />
            </div>

            <BillingAddressFields
              value={billingAddress}
              onChange={setBillingAddress}
              disabled={submitting}
              compact
            />

            <Button
              className="w-full"
              disabled={
                submitting ||
                total <= 0 ||
                cartProducts.length === 0 ||
                unverifiedCartProducts.length > 0 ||
                paymentMethod === "stripe"
              }
              onClick={completeOrder}
            >
              {mode === "checkout" ? (
                <CreditCard className="size-4" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              {submitting
                ? "Processing..."
                : mode === "checkout"
                  ? "Pay securely"
                  : "Proceed to checkout"}
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            label: "Digital delivery",
            body: "Download limits, license keys, invoice files, and buyer notifications.",
            icon: Download
          },
          {
            label: "Fulfillment",
            body: "Shipping rules, tracking numbers, returns, disputes, and seller messaging.",
            icon: PackageCheck
          },
          {
            label: "Wallet accounting",
            body: "Purchases, deposits, transfers, refunds, commissions, and payout records.",
            icon: Wallet
          }
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-5">
              <item.icon className="mb-4 size-5 text-[hsl(var(--primary))]" />
              <h3 className="font-semibold">{item.label}</h3>
              <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
                {item.body}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
