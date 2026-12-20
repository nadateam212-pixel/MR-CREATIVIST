import * as storage from "../storage";
import { useCurrency } from "../currency";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch, catalogPrice, type CatalogItem } from "../api/client";
import { AppHeader, Button, Card, Chip, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import { colors, usePalette, type Palette } from "../theme";
import { useCart } from "../cart";
import { useAuthStore } from "../auth/store";
import type { RootStackParamList } from "../navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type CatalogKind = "course" | "product" | "job" | "freelancer" | "business";

const specs: Record<CatalogKind, { title: string; subtitle: string; endpoint: string; route: keyof RootStackParamList; empty: string }> = {
  course: { title: "Courses", subtitle: "Gain in-demand skills", endpoint: "/api/courses?limit=30", route: "CourseDetail", empty: "No courses match your search." },
  product: { title: "Marketplace", subtitle: "Products, services and creator assets", endpoint: "/api/products?limit=30", route: "ProductDetail", empty: "No products match your search." },
  job: { title: "Jobs", subtitle: "Find real opportunities", endpoint: "/api/jobs?limit=30", route: "JobDetail", empty: "No open jobs match your search." },
  freelancer: { title: "Freelancers", subtitle: "Hire verified creative talent", endpoint: "/api/freelancers?limit=30", route: "FreelancerProfile", empty: "No freelancers match your search." },
  business: { title: "Businesses", subtitle: "Discover local services", endpoint: "/api/shops?limit=30", route: "BusinessDetail", empty: "No businesses match your search." }
};

function itemTitle(item: CatalogItem) {
  return String(item.title ?? item.name ?? item.company ?? "Untitled");
}

function itemImage(item: CatalogItem) {
  return String(item.image ?? item.images?.[0] ?? item.companyLogo ?? "");
}

function itemId(item: CatalogItem) {
  return String(item.profileId ?? item.id ?? item._id ?? item.slug ?? "");
}

function priceLabel(item: CatalogItem) { return catalogPrice(item); }

function CourseCatalogCard({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} className="flex-row min-h-[132px] p-3 gap-4">
      <View className="relative w-[116px]">
        <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.courseThumb} />
        <View className="absolute left-[8px] bottom-[8px] w-[30px] h-[30px] rounded-[15px] items-center justify-center bg-mr-primary"><MaterialCommunityIcons name="play" size={16} color="white" /></View>
      </View>
      <View className="flex-1 justify-center gap-[4px]">
        <Text numberOfLines={2} className="text-mr-ink text-[16px] leading-[21px] font-black">{itemTitle(item)}</Text>
        <Text numberOfLines={1} className="text-mr-muted text-xs leading-4 font-semibold">{String(item.instructorName ?? item.instructor ?? item.category ?? "MR Creativist")}</Text>
        <View className="flex-row flex-wrap items-center gap-[7px]">
          <Text className="text-mr-warning text-[11px] font-black">★ {item.rating === undefined ? "?" : Number(item.rating).toFixed(1)}</Text>
          <Text className="text-mr-muted text-xs leading-4 font-semibold">{String(item.duration ?? `${item.lessonsCount ?? 0} lessons`)}</Text>
        </View>
        <Text className="text-mr-primary font-black text-[15px]">{priceLabel(item) || "Free"}</Text>
      </View>
    </Card>
  );
}

function ProductCatalogCard({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} className="w-[48%] overflow-hidden p-0 gap-0">
      <View className="relative">
        <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.productThumb} />

      </View>
      <View className="px-3 py-2 gap-1"><Text numberOfLines={2} ellipsizeMode="tail" className="h-[38px] text-mr-ink text-[14px] leading-[19px] font-bold">{itemTitle(item)}</Text>
      <Text className="text-mr-primary font-bold text-[15px]">{priceLabel(item) || "View price"}</Text>
      <Text numberOfLines={1} className="text-mr-muted text-xs leading-4 font-semibold">★ {item.rating === undefined ? "?" : Number(item.rating).toFixed(1)} · {String(item.location ?? item.category ?? "Online")}</Text>
    <View className="flex-row items-center gap-1"><MaterialCommunityIcons name="clock-outline" color={colors.muted} size={13}/><Text numberOfLines={1} className="flex-1 text-[10px] text-mr-muted">{String(item.deliveryEstimate ?? item.delivery ?? "Delivery available")}</Text></View></View>
    </Card>
  );
}

function JobCatalogCard({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const closed = String(item.status).toLowerCase() === "closed";
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} className="min-h-[122px] flex-row items-start p-[13px] gap-[11px]">
      <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} fallback={require("../../assets/offers/mrc-offer-05.webp")} style={{ width: 76, height: 84, borderRadius: 12 }}/>
      <View className="flex-1 gap-[4px]">
        <Text numberOfLines={1} className="text-mr-ink text-[16px] leading-[21px] font-black">{itemTitle(item)}</Text>
        <Text numberOfLines={1} className="text-mr-muted text-xs leading-4 font-semibold">{String(item.companyName ?? item.company ?? "Hiring company")}</Text>
        <View className="flex-row flex-wrap items-center gap-[7px]"><Text className="text-mr-muted text-xs leading-4 font-semibold">⌖ {String(item.location ?? "Remote")}</Text><Text className="text-mr-muted text-xs leading-4 font-semibold">{String(item.type ?? "Full-time")}</Text></View>
        <Text numberOfLines={1} style={[s.salary, closed && s.closed]}>{closed ? "Applications closed" : String(item.salary ?? "Competitive pay")}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={21} color={colors.muted} />
    </Card>
  );
}

function PersonCatalogCard({ item, kind, onPress }: { item: CatalogItem; kind: "freelancer" | "business"; onPress: () => void }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} className="min-h-[90px] flex-row items-center p-[11px]">
      <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.personImage} />
      <View className="flex-1 gap-[4px]">
        <Text numberOfLines={1} className="text-mr-ink text-[16px] leading-[21px] font-black">{itemTitle(item)}</Text>
        <Text numberOfLines={2} className="text-mr-muted text-xs leading-4 font-semibold">{String(item.shortDescription ?? item.category ?? item.location ?? "View profile")}</Text>
        <Text className="text-mr-primary text-[12px] font-black">{kind === "freelancer" ? String(item.rate ?? item.hourlyRate ?? "View profile") : String(item.location ?? "Open for business")}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
    </Card>
  );
}

function CatalogCard({ item, kind, onPress }: { item: CatalogItem; kind: CatalogKind; onPress: () => void }) {
  if (kind === "course") return <CourseCatalogCard item={item} onPress={onPress} />;
  if (kind === "product") return <ProductCatalogCard item={item} onPress={onPress} />;
  if (kind === "job") return <JobCatalogCard item={item} onPress={onPress} />;
  return <PersonCatalogCard item={item} kind={kind} onPress={onPress} />;
}

export function CatalogScreen({ kind, embedded = false }: { kind: CatalogKind; embedded?: boolean }) {
  useCurrency();
  const colors = usePalette();
  const s = makeStyles(colors);
  const nav = useNavigation<Nav>();
  const spec = specs[kind];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const searchTerm = kind === "course" || kind === "product" ? query.trim() : query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const result = useInfiniteQuery({
    queryKey: ["catalog", kind, query.trim()],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => apiFetch<{ items: CatalogItem[]; total?: number }>(`${spec.endpoint}&page=${pageParam}&q=${encodeURIComponent(searchTerm)}`),
    getNextPageParam: (last, pages) => (last.total ?? 0) > pages.reduce((sum, page) => sum + page.items.length, 0) ? pages.length + 1 : undefined,
    staleTime: 60_000
  });
  const loaded = useMemo(() => Array.from(new Map((result.data?.pages ?? []).flatMap((page) => page.items).map((item) => [itemId(item), item])).values()), [result.data]);
  const categories = useMemo(() => ["All", ...Array.from(new Set(loaded.map((item) => String(item.category ?? item.type ?? "Other"))))].slice(0, 8), [loaded]);
  const items = useMemo(() => loaded.filter((item) => category === "All" || String(item.category ?? item.type ?? "Other") === category), [category, loaded]);

  const content = (
    <>
      <SearchBar value={query} onChangeText={(value) => { setQuery(value); setCategory("All"); }} placeholder={`Search ${spec.title.toLowerCase()}...`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {categories.map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === category }} onPress={() => setCategory(item)} className="w-[78px] items-center gap-2"><View className={item === category ? "h-14 w-14 rounded-full bg-mr-primary items-center justify-center" : "h-14 w-14 rounded-full bg-mr-surfaceSoft border border-mr-border items-center justify-center"}><MaterialCommunityIcons name={item === "All" ? "view-grid-outline" : kind === "product" ? "shopping-outline" : kind === "course" ? "book-open-variant" : kind === "job" ? "briefcase-outline" : "shape-outline"} size={25} color={item === category ? "white" : colors.primary}/></View><Text numberOfLines={1} ellipsizeMode="tail" className="w-full text-center text-[11px] font-semibold text-mr-ink">{item}</Text></Pressable>)}
      </ScrollView>
      {result.isLoading || result.error || items.length === 0 ? (
        <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} empty={spec.empty} onRetry={() => void result.refetch()} />
      ) : (
        <View style={[s.list, kind === "product" && s.productGrid]}>
          {items.map((item) => <CatalogCard key={itemId(item)} item={item} kind={kind} onPress={() => nav.navigate(spec.route as "CourseDetail", { id: itemId(item) })} />)}
        </View>
      )}
      {result.hasNextPage ? <Button title="Load more" tone="ghost" loading={result.isFetchingNextPage} onPress={() => void result.fetchNextPage()} /> : null}
    </>
  );

  if (embedded) return <View className="gap-[12px]">{content}</View>;
  return <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}><AppHeader title={spec.title} subtitle={spec.subtitle} onBack={nav.goBack} onSearch={() => nav.navigate("Search")} />{content}</Screen>;
}

export const CoursesScreen = () => <CatalogScreen kind="course" />;
export const MarketplaceScreen = () => <CatalogScreen kind="product" />;
export const JobsScreen = () => <CatalogScreen kind="job" />;
export const FreelancersScreen = () => <CatalogScreen kind="freelancer" />;
export const BusinessesScreen = () => <CatalogScreen kind="business" />;

export function GlobalSearchScreen() {
  const nav = useNavigation<Nav>();
  const [query, setQuery] = useState("");
  const result = useQuery({ queryKey: ["search", query], enabled: query.trim().length >= 2, queryFn: () => apiFetch<{ results?: CatalogItem[]; items?: CatalogItem[] }>(`/api/search?q=${encodeURIComponent(query.trim())}`) });
  const items = result.data?.results ?? result.data?.items ?? [];
  function open(item: CatalogItem) {
    const type = String(item.type ?? item.kind ?? "").toLowerCase();
    const id = itemId(item);
    if (type === "consulting") nav.navigate("ServiceDetail", { id });
    else if (type === "blog" || type === "post") nav.navigate("ArticleDetail", { id });
    else if (type.includes("ai")) nav.navigate("AIStudio");
    else if (type.includes("course")) nav.navigate("CourseDetail", { id });
    else if (type.includes("job")) nav.navigate("JobDetail", { id });
    else if (type.includes("freelancer")) nav.navigate("FreelancerProfile", { id });
    else if (type.includes("business") || type.includes("shop")) nav.navigate("BusinessDetail", { id });
    else nav.navigate("ProductDetail", { id });
  }
  return (
    <Screen>
      <AppHeader title="Search" subtitle="Courses, products, jobs and people" onBack={nav.goBack} />
      <SearchBar autoFocus value={query} onChangeText={setQuery} placeholder="Search MR Creativist..." />
      {query.length < 2 ? <StateView empty="Type at least two characters to search." /> : result.isLoading || result.error || items.length === 0 ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} empty="No matching results." onRetry={() => void result.refetch()} /> : items.map((item) => <CatalogCard key={`${itemId(item)}-${String(item.type)}`} item={item} kind="course" onPress={() => open(item)} />)}
    </Screen>
  );
}

function DetailLayout({ item, kind, onPrimary, secondary }: { item: CatalogItem; kind: CatalogKind; onPrimary: () => void; secondary?: React.ReactNode }) {
  useCurrency();
  const colors = usePalette();
  const s = makeStyles(colors);
  const [activeImage, setActiveImage] = useState(0);
  const [liked, setLiked] = useState(false);
  const nav = useNavigation<Nav>();
  const [rating, setRating] = useState(Number(item.rating ?? 0));
  const [ratingError, setRatingError] = useState("");
  const user = useAuthStore((state) => state.user);
  const saveKey = "saved-product:" + itemId(item);
  useEffect(() => {
    let active = true;
    if (kind === "course") {
      void apiFetch<{ liked: boolean; rating: number }>("/api/courses/" + itemId(item) + "/engagement", {}, Boolean(user)).then((value) => {
        if (active) { setLiked(Boolean(value.liked)); setRating(value.rating); }
      }).catch(() => undefined);
    } else if (kind === "product") {
      void storage.getItemAsync(saveKey).then((value) => { if (active) setLiked(value === "1"); }).catch(() => undefined);
    }
    return () => { active = false; };
  }, [kind, saveKey, user?.id]);
  async function toggleLike() {
    if (kind === "course") {
      if (!user) { nav.navigate("Auth", { mode: "login" }); return; }
      try {
        const value = await apiFetch<{ liked: boolean }>("/api/courses/" + itemId(item) + "/engagement", { method: "POST", body: JSON.stringify({ action: "toggle_like" }) }, true);
        setLiked(Boolean(value.liked));
      } catch (error) { setRatingError(error instanceof Error ? error.message : "Like could not be saved."); }
    } else {
      const next = !liked;
      setLiked(next);
      await storage.setItemAsync(saveKey, next ? "1" : "0").catch(() => undefined);
    }
  }

  async function rate(value: number) {
    if (!useAuthStore.getState().user) { nav.navigate("Auth", { mode: "login" }); return; }
    try {
      const path = kind === "course" ? "/api/courses/" + itemId(item) + "/engagement" : "/api/products/" + itemId(item) + "/rating";
      const response = await apiFetch<{ rating: number }>(path, { method: "POST", body: JSON.stringify({ action: "rate", rating: kind === "product" ? Math.max(2.5, value) : value }) }, true);
      setRating(response.rating); setRatingError("");
    } catch (error) { setRatingError(error instanceof Error ? error.message : "Rating could not be saved."); }
  }
  const images = Array.from(new Set([itemImage(item), ...(item.images ?? [])].filter(Boolean)));
  return (
    <>
      <RemoteImage uri={images[activeImage] ?? itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.heroImage} />
      {images.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
        {images.map((uri, index) => <Card key={uri} onPress={() => setActiveImage(index)} className={activeImage === index ? "p-1 border-mr-primary" : "p-1"}><RemoteImage uri={uri} accessibilityLabel={`Image ${index + 1}`} style={{ width: 70, height: 58, borderRadius: 12 }} /></Card>)}
      </ScrollView> : null}
      {(kind === "course" || kind === "product") && <View className="flex-row items-center justify-between rounded-xl bg-mr-surface px-2 py-2">
        <View className="flex-row gap-1">{[1,2,3,4,5].map((star) => <Pressable key={star} accessibilityLabel={"Rate " + star + " stars"} onPress={() => void rate(star)}><MaterialCommunityIcons name={rating >= star ? "star" : rating >= star - 0.5 ? "star-half-full" : "star-outline"} color={colors.warning} size={19}/></Pressable>)}</View>
        <View className="flex-row items-center gap-3">
          {kind === "product" && <><Pressable accessibilityLabel="WhatsApp seller" onPress={() => { if (item.sellerPhone) void Linking.openURL("https://wa.me/" + String(item.sellerPhone).replace(/[^0-9]/g, "")); }}><MaterialCommunityIcons name="whatsapp" size={22} color={colors.success}/></Pressable><Pressable accessibilityLabel="Message seller" onPress={() => item.sellerId && nav.navigate("Conversation", { userId: String(item.sellerId), name: String(item.seller ?? "") })}><MaterialCommunityIcons name="message-outline" size={22} color={colors.primary}/></Pressable><Pressable accessibilityLabel="Call seller" onPress={() => { if (item.sellerPhone) void Linking.openURL("tel:" + item.sellerPhone); }}><MaterialCommunityIcons name="phone-outline" size={22} color={colors.primary}/></Pressable></>}
          <Pressable accessibilityLabel="Share" onPress={() => void Share.share({ message: shareUrl(kind, item) })}><MaterialCommunityIcons name="share-variant-outline" size={22} color={colors.primary}/></Pressable><Pressable accessibilityLabel="Like" accessibilityState={{ selected: liked }} onPress={() => void toggleLike()}><MaterialCommunityIcons name={liked ? "heart" : "heart-outline"} size={22} color={liked ? colors.danger : colors.primary}/></Pressable>
        </View>
      </View>}
      {ratingError && <Text className="text-xs text-mr-danger">{ratingError}</Text>}
      <View className="gap-2">{kind !== "course" && kind !== "product" && <Chip label={String(item.status ?? item.category ?? kind)} selected />}<Text className="text-mr-ink text-[25px] leading-[30px] font-extrabold tracking-[-0.4px]">{itemTitle(item)}</Text><View className="flex-row items-center gap-2"><MaterialCommunityIcons name="account-circle-outline" color={colors.muted} size={22}/><Text className="text-mr-muted text-[13px] font-semibold">{String(item.instructorName ?? item.instructor ?? item.sellerName ?? item.seller ?? item.company ?? item.location ?? "MR Creativist")}</Text></View>{priceLabel(item) ? <Text className="text-mr-primary text-[23px] font-black">{priceLabel(item)}</Text> : null}</View>
      {(kind === "course" || kind === "product") ? <View className="flex-row gap-2">
        <View className="flex-1 rounded-[18px] border border-mr-border bg-mr-surface items-center p-3 gap-1"><MaterialCommunityIcons name={kind === "course" ? "book-open-page-variant-outline" : "package-variant-closed"} size={24} color={colors.primary} /><Text className="text-mr-ink font-bold text-xs">{kind === "course" ? String(item.lessonsCount ?? item.modules?.length ?? 0) + " lessons" : String(item.type ?? "Product")}</Text></View>
        {item.rating !== undefined ? <View className="flex-1 rounded-[18px] border border-mr-border bg-mr-surface items-center p-3 gap-1"><MaterialCommunityIcons name="star-outline" size={24} color={colors.warning} /><Text className="text-mr-ink font-bold text-xs">{Number(item.rating).toFixed(1)} rating</Text></View> : null}
        <View className="flex-1 rounded-[18px] border border-mr-border bg-mr-surface items-center p-3 gap-1"><MaterialCommunityIcons name={kind === "course" ? "clock-outline" : "shield-check-outline"} size={24} color={colors.primary} /><Text className="text-mr-ink font-bold text-xs text-center">{kind === "course" ? String(item.duration ?? "Self-paced") : "Checkout"}</Text></View>
      </View> : null}
      <Card><SectionHeader title={kind === "course" ? "About this course" : "Overview"} /><Text className="text-mr-text text-[15px] leading-[24px]">{String(item.description ?? item.shortDescription ?? "Details will be available soon.")}</Text></Card>
      <View className="flex-row items-center gap-2"><View className="flex-1"><Button title={kind === "course" ? "Start learning" : kind === "product" ? "Buy now" : kind === "job" ? (String(item.status).toLowerCase() === "closed" ? "Applications closed" : "Apply now") : kind === "freelancer" ? "Message freelancer" : "Contact business"} onPress={onPrimary} disabled={kind === "job" && String(item.status).toLowerCase() === "closed"} /></View>{secondary && <View className="flex-1">{secondary}</View>}</View>
      {kind !== "course" && kind !== "product" && <Button title="Share" icon="share-variant-outline" tone="ghost" onPress={() => void Share.share({ message: shareUrl(kind, item) })} /> }
    </>
  );
}

function shareUrl(kind: CatalogKind, item: CatalogItem) {
  const slug = item.slug ?? item.id ?? item._id ?? "";
  const path = kind === "course" ? "courses" : kind === "product" ? "marketplace/product" : kind === "job" ? "jobs" : kind === "freelancer" ? "freelancers" : "business-directory";
  return `https://mrcreativist.ca/${path}/${slug}`;
}

export function CourseDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CourseDetail">) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const result = useQuery({ queryKey: ["course", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/courses/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Course details" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={result.data} kind="course" onPrimary={() => navigation.navigate("CoursePlayer", { id: route.params.id })} secondary={<Button title="Preview course" tone="ghost" onPress={() => navigation.navigate("CoursePreview", { id: route.params.id })} />} /><SectionHeader title="Curriculum" />{(result.data.modules ?? []).map((module, index) => <Card key={`${module.title}-${index}`}><Text className="text-mr-ink text-[15px] font-black">Module {index + 1}: {module.title}</Text><Text className="text-mr-muted text-xs leading-4 font-semibold">{module.description}</Text>{(module.lessons ?? []).map((lesson, lessonIndex) => <View key={`${lesson.title}-${lessonIndex}`} style={s.lesson}><View className="w-[30px] h-[30px] rounded-[10px] items-center justify-center bg-mr-surfaceSoft"><MaterialCommunityIcons name={lesson.videoUrl ? "play" : "file-document-outline"} size={16} color={colors.primary} /></View><Text className="flex-1 text-mr-text font-bold text-[12px]">{lesson.title}</Text><Text className="text-mr-muted text-xs leading-4 font-semibold">{lesson.durationMinutes ?? 0}m</Text></View>)}</Card>)}</>}</Screen>;
}

export function ProductDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "ProductDetail">) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const addCart = useCart((state) => state.add);
  const restoreCart = useCart((state) => state.restore);
  const add = useMutation({ mutationFn: () => apiFetch("/api/marketplace/cart", { method: "POST", body: JSON.stringify({ productId: String(result.data?.id ?? route.params.id), quantity: 1 }) }), onSuccess: async () => { await restoreCart(); addCart(String(result.data?.id ?? route.params.id)); navigation.navigate("Cart"); } });
  const result = useQuery({ queryKey: ["product", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/products/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Product details" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={result.data} kind="product" onPrimary={() => navigation.navigate("Checkout", { id: route.params.id })} secondary={<Button title="Add to cart" tone="ghost" loading={add.isPending} onPress={() => add.mutate()} />} />{add.error ? <Text className="text-mr-danger">{add.error.message}</Text> : null}{result.data.tools?.length ? <Card><SectionHeader title="What’s included" />{result.data.tools.map((tool) => <View key={tool} style={s.lesson}><MaterialCommunityIcons name="check-circle" size={20} color={colors.success} /><Text className="flex-1 text-mr-text font-bold text-[12px]">{tool}</Text></View>)}</Card> : null}</>}</Screen>;
}

export function JobDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "JobDetail">) {
  const result = useQuery({ queryKey: ["job", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/jobs/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Job details" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <DetailLayout item={result.data} kind="job" onPrimary={() => void Linking.openURL(String(result.data?.applyUrl || (result.data?.contactEmail ? `mailto:${result.data.contactEmail}` : shareUrl("job", result.data!))))} />}</Screen>;
}

export function FreelancerProfileScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "FreelancerProfile">) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const result = useQuery({ queryKey: ["freelancer", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/freelancers/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Freelancer" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={{ ...result.data, description: String(result.data.bio ?? ""), title: result.data.name }} kind="freelancer" onPrimary={() => { const owner = result.data?.userId ?? result.data?.ownerId ?? result.data?.id; if (typeof owner === "string" && owner) navigation.navigate("Conversation", { userId: owner, name: String(result.data?.name ?? "Freelancer") }); else navigation.navigate("Messages"); }} />{Array.isArray(result.data.portfolioItems) && result.data.portfolioItems.length ? <><SectionHeader title="Portfolio" />{(result.data.portfolioItems as { title: string; url: string; image?: string }[]).map((item, index) => <Card key={index} onPress={() => item.image ? navigation.navigate("MediaViewer", { uri: item.image, title: item.title }) : void Linking.openURL(item.url)}>{item.image ? <RemoteImage uri={item.image} style={s.heroImage} accessibilityLabel={item.title} /> : null}<Text className="text-mr-ink text-[16px] leading-[21px] font-black">{item.title}</Text><Button title="Open project" tone="ghost" onPress={() => void Linking.openURL(item.url)} /></Card>)}</> : null}</>}</Screen>;
}

export function BusinessDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "BusinessDetail">) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const result = useQuery({ queryKey: ["business", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/shops/${encodeURIComponent(route.params.id)}`) });
  const item = result.data;
  return <Screen><AppHeader title="Business" onBack={navigation.goBack} />{result.isLoading || result.error || !item ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={item} kind="business" onPrimary={() => void Linking.openURL(`tel:${String(item.phone ?? "")}`)} /><View className="gap-[9px]"><Button title="Call" icon="phone-outline" tone="ghost" onPress={() => void Linking.openURL(`tel:${String(item.phone ?? "")}`)} /><Button title="WhatsApp" icon="whatsapp" tone="ghost" onPress={() => void Linking.openURL(`https://wa.me/${String(item.phone ?? "").replace(/\D/g, "")}`)} /><Button title="Website" icon="web" tone="ghost" onPress={() => void Linking.openURL(String(item.website ?? "https://mrcreativist.ca"))} /></View></>}</Screen>;
}

export function CourseReviewsScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CourseReviews">) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const user = useAuthStore((state) => state.user);
  const endpoint = `/api/courses/${encodeURIComponent(route.params.id)}/engagement`;
  const [rating, setRating] = useState(0);
  const result = useQuery({ queryKey: ["course-engagement", route.params.id, user?.id], queryFn: () => apiFetch<{ rating: number; ratingCount: number; userRating: number; likes: number; liked: boolean }>(endpoint, {}, Boolean(user)) });
  const save = useMutation({ mutationFn: (action: "rate" | "toggle_like") => apiFetch(endpoint, { method: "POST", body: JSON.stringify({ action, rating }) }, true), onSuccess: () => void result.refetch() });
  return <Screen><AppHeader title="Course reviews" onBack={navigation.goBack} />
    {result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <Card>
      <Text className="text-mr-primary text-[23px] font-black">{result.data.rating.toFixed(1)} / 5</Text>
      <Text className="text-mr-muted text-xs leading-4 font-semibold">{result.data.ratingCount} ratings ? {result.data.likes} likes</Text>
      {user ? <>
        <SectionHeader title="Your rating" />
        <View className="flex-row flex-wrap items-center gap-[7px]">{[1, 2, 3, 4, 5].map((value) => <Chip key={value} label={`${value} ?`} selected={value === (rating || result.data?.userRating)} onPress={() => setRating(value)} />)}</View>
        <Button title="Save rating" loading={save.isPending} disabled={!rating} onPress={() => save.mutate("rate")} />
        <Button title={result.data.liked ? "Remove like" : "Like course"} tone="ghost" disabled={save.isPending} onPress={() => save.mutate("toggle_like")} />
      </> : <Button title="Sign in to rate" onPress={() => navigation.navigate("Auth", { mode: "login" })} />}
      {save.error ? <Text style={{ color: colors.danger }}>{save.error.message}</Text> : null}
    </Card>}
  </Screen>;
}
const makeStyles = (colors: Palette) => StyleSheet.create({
  chips: { gap: 7, paddingRight: 14 },
  list: { gap: 10 },
  productGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  courseThumb: { width: 116, height: "100%", minHeight: 108, borderRadius: 16, backgroundColor: colors.surfaceSoft },
  productThumb: { width: "100%", aspectRatio: 1.1, borderRadius: 0, backgroundColor: colors.surfaceSoft },
  salary: { color: colors.primary, fontSize: 12, fontWeight: "900" },
  closed: { color: colors.danger },
  personImage: { width: 62, height: 62, borderRadius: 16, backgroundColor: colors.surfaceSoft },
  heroImage: { width: "100%", aspectRatio: 16 / 10, borderRadius: 24, backgroundColor: colors.surfaceSoft },
  lesson: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
