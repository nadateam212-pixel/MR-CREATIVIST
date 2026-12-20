import { useEffect, useMemo, useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePalette } from "../theme";
import { useMutation, useQueries, useQuery } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AppHeader, Button, Card, Chip, FeedbackDialog, Field, IconButton, RemoteImage, Screen, SectionHeader, StateView } from "../components/ui";
import { apiFetch, catalogPrice, type CatalogItem } from "../api/client";
import { useAuthStore } from "../auth/store";
import { useCart, type CartItem } from "../cart";
import type { RootStackParamList } from "../navigation/types";

type OrderItem = { productId: string; name: string; quantity: number; unitPrice: number };
type Quote = { orderItems: OrderItem[]; total: number; subtotal: number; discount: number; tax: number; currency: string };
type Order = { id: string; status: string; items: OrderItem[]; total: number; subtotal: number; discount: number; tax: number; currency: string; paymentMethod: string; createdAt?: string };
const formatFrw = (amount: number) => "FRW " + amount.toLocaleString();

export function CartScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Cart">) {
  const { items, loaded, restore, quantity, remove } = useCart();
  useEffect(() => { void restore(); }, [restore]);
  const products = useQueries({ queries: items.map((item) => ({
    queryKey: ["cart-product", item.productId],
    queryFn: () => apiFetch<CatalogItem>(`/api/products/${encodeURIComponent(item.productId)}`)
  })) });
  const quote = useQuery({
    queryKey: ["checkout-quote", items],
    queryFn: () => apiFetch<Quote>("/api/mobile/checkout/quote", { method: "POST", body: JSON.stringify({ items }) }),
    enabled: Boolean(items.length),
    retry: false
  });

  return (
    <Screen>
      <AppHeader title="Your cart" subtitle={`${items.length} items`} onBack={navigation.goBack} />
      {!loaded ? <StateView loading /> : !items.length ? (
        <Card className="items-center gap-4 py-8">
          <Text className="text-xl font-extrabold text-mr-ink">Your cart is empty</Text>
          <Text className="text-center text-mr-muted">Explore creative assets, products and services.</Text>
          <Button title="Browse marketplace" onPress={() => navigation.navigate("Marketplace")} />
        </Card>
      ) : <>
        {items.map((item, index) => {
          const product = products[index];
          return <Card key={item.productId}>
            <View className="flex-row items-start gap-3">
              <RemoteImage uri={product.data?.image ?? product.data?.images?.[0]} style={{ width: 76, height: 76, borderRadius: 14 }} accessibilityLabel={product.data?.name ?? "Product"} />
              <View className="flex-1 gap-2">
                <Text className="font-extrabold text-mr-ink">{product.data?.name ?? (product.isLoading ? "Loading product" : "Product unavailable")}</Text>
                {product.data ? <Text className="font-bold text-mr-primary">{catalogPrice(product.data)}</Text> : null}
                {product.error ? <Text className="text-sm text-mr-danger">{product.error.message}</Text> : null}
                <View className="flex-row items-center gap-3">
                  <IconButton icon="minus" label="Decrease quantity" onPress={() => quantity(item.productId, item.quantity - 1)} />
                  <Text className="text-base font-bold text-mr-ink">{item.quantity}</Text>
                  <IconButton icon="plus" label="Increase quantity" onPress={() => quantity(item.productId, item.quantity + 1)} />
                  <IconButton icon="trash-can-outline" label="Remove product" onPress={() => remove(item.productId)} />
                </View>
              </View>
            </View>
          </Card>;
        })}
        <Card className="gap-4">
          <SectionHeader title="Order summary" />
          {quote.isLoading ? <StateView loading /> : quote.error ? <StateView error={quote.error.message} onRetry={() => void quote.refetch()} /> : quote.data ? <View className="flex-row items-center justify-between"><Text className="text-mr-muted">Subtotal</Text><Text className="text-xl font-extrabold text-mr-ink">{formatFrw(quote.data.total)}</Text></View> : null}
          <Button title="Continue to checkout" icon="arrow-right" disabled={!quote.data || Boolean(quote.error)} onPress={() => navigation.navigate("Checkout", { items, fromCart: true })} />
        </Card>
      </>}
    </Screen>
  );
}

export function CheckoutScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Checkout">) {
  const palette = usePalette();
  const user = useAuthStore((state) => state.user);
  const items: CartItem[] = useMemo(() => "items" in route.params ? route.params.items : [{ productId: route.params.id, quantity: 1 }], [route.params]);
  const fromCart = "fromCart" in route.params && route.params.fromCart;
  const clearPurchased = useCart((state) => state.clearPurchased);
  const [confirm, setConfirm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [provider, setProvider] = useState("Mobile Money");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Rwanda");
  const [idempotencyKey] = useState(() => `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const quote = useQuery({ queryKey: ["checkout-quote", items], queryFn: () => apiFetch<Quote>("/api/mobile/checkout/quote", { method: "POST", body: JSON.stringify({ items }) }), retry: false });
  const payment = useMutation({
    mutationFn: () => apiFetch<{ item?: { id?: string; _id?: string }; approvalUrl?: string; status?: string; message?: string }>("/api/mobile/checkout/product", {
      method: "POST", body: JSON.stringify({ items, provider, phone, idempotencyKey, billingAddress: { addressLine1, city, country } })
    }, true),
    onSuccess: (result) => {
      const orderId = result.item?.id ?? result.item?._id;
      if (fromCart && orderId) clearPurchased(items);
      if (result.approvalUrl) void Linking.openURL(result.approvalUrl);
      if (orderId) navigation.replace("OrderResult", { id: orderId });
      else setFeedback(result.message ?? "Review your payment status in your orders.");
    },
    onError: (error) => setFeedback(error.message)
  });

  const addressComplete = Boolean(addressLine1.trim() && city.trim() && country.trim());
  const canPay = Boolean(quote.data && !quote.error && addressComplete && (provider !== "Mobile Money" || phone.trim()));
  return <Screen footer={quote.data && !quote.error ? <View className="gap-2"><View className="flex-row items-center justify-between"><Text className="text-mr-muted text-sm">Order total</Text><Text className="text-xl font-black text-mr-ink">{formatFrw(quote.data.total)}</Text></View><Button title={user ? `Pay ${formatFrw(quote.data.total)}` : "Sign in to pay"} icon="shield-check-outline" loading={payment.isPending} disabled={Boolean(user && !canPay)} onPress={() => {
        if (!user) { navigation.navigate("Auth", { mode: "login" }); return; }
        setConfirm(true);
      }} /></View> : undefined}>
    <AppHeader title="Checkout" subtitle="Review your order and payment" onBack={navigation.goBack} />
    {quote.isLoading || quote.error || !quote.data ? <StateView loading={quote.isLoading} error={quote.error?.message} onRetry={() => void quote.refetch()} /> : <>
      <Card className="gap-4"><View className="flex-row items-center gap-2"><MaterialCommunityIcons name="shield-check-outline" size={23} color={palette.success} /><Text className="font-bold text-mr-ink">Secure checkout</Text></View>
        <SectionHeader title="Order summary" />
        {quote.data.orderItems.map((item) => <View key={String(item.productId)} className="flex-row items-center justify-between gap-3 border-b border-mr-border py-3">
          <View className="flex-1"><Text className="font-bold text-mr-ink">{item.name}</Text><Text className="text-sm text-mr-muted">Quantity {item.quantity}</Text></View><Text className="font-extrabold text-mr-ink">{formatFrw(item.unitPrice * item.quantity)}</Text>
        </View>)}
        <View className="flex-row items-center justify-between"><Text className="font-bold text-mr-muted">Total</Text><Text className="text-2xl font-extrabold text-mr-primary">{formatFrw(quote.data.total)}</Text></View>
      </Card>
      <Card>
        <SectionHeader title="Payment method" />
        <View className="gap-2">{(["Mobile Money", "PayPal", "Wallet"] as const).map((item) => <Pressable key={item} accessibilityRole="radio" accessibilityState={{ checked: item === provider }} onPress={() => setProvider(item)} className={item === provider ? "rounded-[18px] border border-mr-primary bg-mr-surfaceSoft px-4 py-4 flex-row items-center gap-3" : "rounded-[18px] border border-mr-border bg-mr-surface px-4 py-4 flex-row items-center gap-3"}><MaterialCommunityIcons name={item === "Mobile Money" ? "cellphone-check" : item === "PayPal" ? "credit-card-outline" : "wallet-outline"} color={palette.primary} size={24} /><Text className="flex-1 text-mr-ink font-bold">{item}</Text><MaterialCommunityIcons name={item === provider ? "radiobox-marked" : "radiobox-blank"} size={22} color={item === provider ? palette.primary : palette.muted} /></Pressable>)}</View>
        {provider === "Mobile Money" ? <Field label="Mobile Money number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /> : null}
      </Card>
      <Card>
        <SectionHeader title="Billing address" />
        <Field label="Street or address" value={addressLine1} onChangeText={setAddressLine1} />
        <Field label="City" value={city} onChangeText={setCity} />
        <Field label="Country" value={country} onChangeText={setCountry} />
      </Card>
      {payment.error ? <Text accessibilityRole="alert" className="text-sm text-mr-danger">{payment.error.message}</Text> : null}

    </>}
    <FeedbackDialog visible={confirm} title="Confirm payment" message={quote.data ? formatFrw(quote.data.total) + " via " + provider : undefined} primaryLabel="Confirm" secondaryLabel="Cancel" onClose={() => setConfirm(false)} onPrimary={() => { setConfirm(false); payment.mutate(); }} />
    <FeedbackDialog visible={feedback !== null} tone={payment.isError ? "error" : "info"} title={payment.isError ? "Payment not confirmed" : "Payment submitted"} message={feedback ?? undefined} primaryLabel="Continue" onPrimary={() => setFeedback(null)} onClose={() => setFeedback(null)} />
  </Screen>;
}

export function OrderDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "OrderDetail">) {
  const user = useAuthStore((state) => state.user);
  const result = useQuery({
    queryKey: ["order", user?.id, route.params.id],
    queryFn: () => apiFetch<Order>(`/api/mobile/orders/${encodeURIComponent(route.params.id)}`, {}, true),
    enabled: Boolean(user),
    refetchInterval: (query) => query.state.data?.status === "pending" ? 10000 : false
  });
  const order = result.data;
  return <Screen>
    <AppHeader title="Order details" onBack={navigation.goBack} right={<IconButton icon="refresh" label="Refresh order" onPress={() => void result.refetch()} />} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : result.isLoading || result.error || !order ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <Card className="items-center gap-3 py-5">
        <Chip label={order.status} selected={order.status === "paid" || order.status === "fulfilled"} />
        <Text className="text-3xl font-extrabold text-mr-ink">{formatFrw(order.total)}</Text>
        <Text className="text-mr-muted">{order.paymentMethod}</Text>
        <Text selectable className="text-xs text-mr-muted">Order {order.id}</Text>
      </Card>
      <SectionHeader title="Items" />
      {order.items?.map((item) => <Card key={String(item.productId)}><Text className="font-extrabold text-mr-ink">{item.name}</Text><Text className="text-mr-muted">Quantity {item.quantity}</Text><Text className="font-bold text-mr-primary">{formatFrw(item.unitPrice * item.quantity)}</Text></Card>)}
      <Button title="My orders" tone="ghost" onPress={() => navigation.navigate("AccountHistory", { kind: "orders" })} />
      <Button title="Contact support" tone="ghost" onPress={() => navigation.navigate("Contact")} />
    </>}
  </Screen>;
}


type CourseQuote = { id: string; title: string; image?: string; total: number; pricingType?: string; enrolled: boolean; pending?: { reference?: string; approvalUrl?: string } | null };
export function CourseCheckoutScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CourseCheckout">) {
  const user = useAuthStore((state) => state.user);
  const id = route.params.id;
  const [method, setMethod] = useState<"mtn_momo" | "wallet" | "paypal">("mtn_momo");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Rwanda");
  const quote = useQuery({ queryKey: ["course-checkout", user?.id, id], enabled: Boolean(user), queryFn: () => apiFetch<CourseQuote>(`/api/mobile/checkout/course?courseId=${encodeURIComponent(id)}`, {}, true), refetchInterval: (query) => query.state.data?.pending ? 8000 : false });
  const pay = useMutation({ mutationFn: () => apiFetch<{ status: string; approvalUrl?: string; message?: string }>("/api/mobile/checkout/course", { method: "POST", body: JSON.stringify({ courseId: id, paymentMethod: method, phone, billingAddress: { addressLine1, city, country } }) }, true), onSuccess: (result) => {
    if (result.approvalUrl) void Linking.openURL(result.approvalUrl);
    void quote.refetch();
    if (result.status === "paid") navigation.replace("CoursePlayer", { id });
    else Alert.alert("Payment submitted", result.message ?? "Complete payment and refresh to continue.");
  } });
  const course = quote.data;
  return <Screen><AppHeader title="Course enrollment" onBack={navigation.goBack} />
    {!user ? <Card><SectionHeader title="Sign in to enroll" /><Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /></Card> : !course ? <StateView loading={quote.isLoading} error={quote.error?.message} onRetry={() => void quote.refetch()} /> : <>
      <Card><RemoteImage uri={course.image} style={{ width: "100%", aspectRatio: 1.9, borderRadius: 16 }} accessibilityLabel={course.title} /><Text className="text-xl font-black text-mr-ink">{course.title}</Text><Text className="text-3xl font-black text-mr-primary">{formatFrw(course.total)}</Text></Card>
      {course.enrolled ? <Button title="Start learning" onPress={() => navigation.replace("CoursePlayer", { id })} /> : course.pending ? <Card><SectionHeader title="Payment pending" /><Text className="text-mr-muted">Complete the payment to unlock the course.</Text>{course.pending.approvalUrl ? <Button title="Continue to PayPal" onPress={() => void Linking.openURL(course.pending!.approvalUrl!)} /> : null}<Button title="Refresh enrollment" tone="ghost" loading={quote.isRefetching} onPress={() => void quote.refetch()} /></Card> : ["manual", "subscription"].includes(course.pricingType ?? "") ? <Card><SectionHeader title="Contact support for access" /><Button title="Contact" onPress={() => navigation.navigate("Contact")} /></Card> : <>
        {course.total > 0 ? <><Card><SectionHeader title="Payment method" /><View className="flex-row flex-wrap gap-2">{([["mtn_momo", "Mobile Money"], ["wallet", "Wallet"], ["paypal", "PayPal"]] as const).map(([value, label]) => <Chip key={value} label={label} selected={method === value} onPress={() => setMethod(value)} />)}</View>{method === "mtn_momo" ? <Field label="MTN Mobile Money number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /> : null}</Card><Card><SectionHeader title="Billing address" /><Field label="Street address" value={addressLine1} onChangeText={setAddress} /><Field label="City" value={city} onChangeText={setCity} /><Field label="Country" value={country} onChangeText={setCountry} /></Card></> : null}
        {pay.error ? <Text className="text-mr-danger">{pay.error.message}</Text> : null}
        <Button title={course.total ? `Pay ${formatFrw(course.total)}` : "Enroll for free"} loading={pay.isPending} disabled={course.total > 0 && (!addressLine1.trim() || !city.trim() || !country.trim() || (method === "mtn_momo" && !phone.trim()))} onPress={() => Alert.alert("Confirm enrollment", course.title + " ? " + formatFrw(course.total), [{ text: "Cancel", style: "cancel" }, { text: "Confirm", onPress: () => pay.mutate() }])} />
      </>}
    </>}
  </Screen>;
}


export function OrderResultScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "OrderResult">) {
  const palette = usePalette();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({
    queryKey: ["order", user?.id, route.params.id],
    enabled: Boolean(user),
    queryFn: () => apiFetch<Order>(`/api/mobile/orders/${encodeURIComponent(route.params.id)}`, {}, true),
    refetchInterval: (query) => ["paid", "fulfilled", "failed", "cancelled", "canceled", "refunded"].includes(query.state.data?.status ?? "") ? false : 8000
  });
  const order = result.data;
  const success = ["paid", "fulfilled"].includes(order?.status ?? "");
  const failed = ["failed", "cancelled", "canceled", "refunded"].includes(order?.status ?? "");
  const color = success ? palette.success : failed ? palette.danger : palette.warning;
  return <Screen><AppHeader title="Order status" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : !order ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <Card className="items-center py-10 gap-4">
      <View className="h-24 w-24 rounded-full items-center justify-center" style={{ backgroundColor: color }}><MaterialCommunityIcons name={success ? "check" : failed ? "close" : "clock-outline"} size={52} color="white" /></View>
      <Text className="text-3xl font-black text-mr-ink text-center">{success ? "Order successful" : failed ? "Order unsuccessful" : "Payment pending"}</Text>
      <Text className="text-2xl font-black text-mr-primary">{formatFrw(order.total)}</Text><Chip label={order.status} selected={success} />
      {!success && !failed ? <Button title="Refresh payment" tone="ghost" loading={result.isRefetching} onPress={() => void result.refetch()} /> : null}
      <View className="w-full gap-2">
        <Button title="Order details" onPress={() => navigation.replace("OrderDetail", { id: route.params.id })} />
        <Button title="Marketplace" tone="ghost" onPress={() => navigation.navigate("Marketplace")} />
      </View>
    </Card>}
  </Screen>;
}
