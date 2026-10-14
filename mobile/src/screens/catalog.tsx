import { useMemo, useState } from "react";
import { Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch, collection, type CatalogItem } from "../api/client";
import { AppHeader, Button, Card, Chip, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import { colors } from "../theme";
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
  return String(item.image ?? item.images?.[0] ?? "");
}

function itemId(item: CatalogItem) {
  return String(item.id ?? item._id ?? item.slug ?? "");
}

function priceLabel(item: CatalogItem) {
  if (item.price === undefined || item.price === null || item.price === "") return "";
  return `${item.currency ?? "FRW"} ${Number(item.price).toLocaleString()}`;
}

function CourseCatalogCard({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} style={s.courseCard}>
      <View style={s.courseMedia}>
        <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.courseThumb} />
        <View style={s.playBadge}><MaterialCommunityIcons name="play" size={16} color="white" /></View>
      </View>
      <View style={s.courseBody}>
        <Text numberOfLines={2} style={s.cardTitle}>{itemTitle(item)}</Text>
        <Text numberOfLines={1} style={s.cardMeta}>{String(item.instructorName ?? item.category ?? "MR Creativist")}</Text>
        <View style={s.metaRow}>
          <Text style={s.rating}>★ {Number(item.rating ?? 4.8).toFixed(1)}</Text>
          <Text style={s.cardMeta}>{String(item.duration ?? `${item.lessonsCount ?? 0} lessons`)}</Text>
        </View>
        <Text style={s.price}>{priceLabel(item) || "Free"}</Text>
      </View>
    </Card>
  );
}

function ProductCatalogCard({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} style={s.productCard}>
      <View style={s.productMedia}>
        <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.productThumb} />
        <View style={s.heartBadge}><MaterialCommunityIcons name="heart-outline" size={18} color={colors.navy} /></View>
      </View>
      <Text numberOfLines={2} style={s.productTitle}>{itemTitle(item)}</Text>
      <Text style={s.price}>{priceLabel(item) || "View price"}</Text>
      <Text numberOfLines={1} style={s.cardMeta}>★ {Number(item.rating ?? 4.8).toFixed(1)} · {String(item.location ?? item.category ?? "Online")}</Text>
    </Card>
  );
}

function JobCatalogCard({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const closed = String(item.status).toLowerCase() === "closed";
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} style={s.jobCard}>
      <View style={s.jobIcon}><MaterialCommunityIcons name="briefcase" size={22} color={colors.primary} /></View>
      <View style={s.jobBody}>
        <Text numberOfLines={1} style={s.cardTitle}>{itemTitle(item)}</Text>
        <Text numberOfLines={1} style={s.cardMeta}>{String(item.company ?? "Hiring company")}</Text>
        <View style={s.metaRow}><Text style={s.cardMeta}>⌖ {String(item.location ?? "Remote")}</Text><Text style={s.cardMeta}>{String(item.type ?? "Full-time")}</Text></View>
        <Text numberOfLines={1} style={[s.salary, closed && s.closed]}>{closed ? "Applications closed" : String(item.salary ?? "Competitive pay")}</Text>
      </View>
      <MaterialCommunityIcons name="bookmark-outline" size={21} color={colors.navy} />
    </Card>
  );
}

function PersonCatalogCard({ item, kind, onPress }: { item: CatalogItem; kind: "freelancer" | "business"; onPress: () => void }) {
  return (
    <Card onPress={onPress} label={`Open ${itemTitle(item)}`} style={s.personCard}>
      <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.personImage} />
      <View style={s.jobBody}>
        <Text numberOfLines={1} style={s.cardTitle}>{itemTitle(item)}</Text>
        <Text numberOfLines={2} style={s.cardMeta}>{String(item.shortDescription ?? item.category ?? item.location ?? "View profile")}</Text>
        <Text style={s.salary}>{kind === "freelancer" ? String(item.hourlyRate ?? "Available for work") : String(item.location ?? "Open for business")}</Text>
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
  const nav = useNavigation<Nav>();
  const spec = specs[kind];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const result = useQuery({ queryKey: ["catalog", kind], queryFn: () => collection(spec.endpoint), staleTime: 60_000 });
  const categories = useMemo(() => ["All", ...Array.from(new Set((result.data ?? []).map((item) => String(item.category ?? item.type ?? "Other"))))].slice(0, 8), [result.data]);
  const items = useMemo(() => (result.data ?? []).filter((item) => {
    const haystack = `${itemTitle(item)} ${item.category ?? ""} ${item.description ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase()) && (category === "All" || String(item.category ?? item.type) === category);
  }), [category, query, result.data]);

  const content = (
    <>
      {!embedded ? <AppHeader title={spec.title} subtitle={spec.subtitle} onSearch={() => nav.navigate("Search")} /> : null}
      <SearchBar value={query} onChangeText={setQuery} placeholder={`Search ${spec.title.toLowerCase()}...`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {categories.map((item) => <Chip key={item} label={item} selected={item === category} onPress={() => setCategory(item)} />)}
      </ScrollView>
      {result.isLoading || result.error || items.length === 0 ? (
        <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} empty={spec.empty} onRetry={() => void result.refetch()} />
      ) : (
        <View style={[s.list, kind === "product" && s.productGrid]}>
          {items.map((item) => <CatalogCard key={itemId(item)} item={item} kind={kind} onPress={() => nav.navigate(spec.route as "CourseDetail", { id: itemId(item) })} />)}
        </View>
      )}
    </>
  );

  if (embedded) return <View style={s.embedded}>{content}</View>;
  return <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>{content}</Screen>;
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
    if (type.includes("course")) nav.navigate("CourseDetail", { id });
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

function DetailLayout({ item, kind, onPrimary }: { item: CatalogItem; kind: CatalogKind; onPrimary: () => void }) {
  return (
    <>
      <RemoteImage uri={itemImage(item)} accessibilityLabel={itemTitle(item)} style={s.heroImage} />
      <View style={s.detailHeader}><Chip label={String(item.status ?? item.category ?? kind)} selected /><Text style={s.detailTitle}>{itemTitle(item)}</Text><Text style={s.detailMeta}>{String(item.instructorName ?? item.sellerName ?? item.company ?? item.location ?? "MR Creativist")}</Text>{priceLabel(item) ? <Text style={s.detailPrice}>{priceLabel(item)}</Text> : null}</View>
      <Text style={s.description}>{String(item.description ?? item.shortDescription ?? "Details will be available soon.")}</Text>
      <Button title={kind === "course" ? "Start learning" : kind === "product" ? "Buy now" : kind === "job" ? (String(item.status).toLowerCase() === "closed" ? "Applications closed" : "Apply now") : kind === "freelancer" ? "Message freelancer" : "Contact business"} onPress={onPrimary} disabled={kind === "job" && String(item.status).toLowerCase() === "closed"} />
      <Button title="Share" icon="share-variant-outline" tone="ghost" onPress={() => void Share.share({ message: `${itemTitle(item)} — ${shareUrl(kind, item)}` })} />
    </>
  );
}

function shareUrl(kind: CatalogKind, item: CatalogItem) {
  const slug = item.slug ?? item.id ?? item._id ?? "";
  const path = kind === "course" ? "courses" : kind === "product" ? "marketplace/product" : kind === "job" ? "jobs" : kind === "freelancer" ? "freelancers" : "business-directory";
  return `https://mrcreativist.ca/${path}/${slug}`;
}

export function CourseDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CourseDetail">) {
  const result = useQuery({ queryKey: ["course", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/courses/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Course details" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={result.data} kind="course" onPrimary={() => navigation.navigate("CoursePlayer", { id: route.params.id })} /><SectionHeader title="Curriculum" />{(result.data.modules ?? []).map((module, index) => <Card key={`${module.title}-${index}`}><Text style={s.moduleTitle}>Module {index + 1}: {module.title}</Text><Text style={s.cardMeta}>{module.description}</Text>{(module.lessons ?? []).map((lesson, lessonIndex) => <View key={`${lesson.title}-${lessonIndex}`} style={s.lesson}><View style={s.lessonIcon}><MaterialCommunityIcons name={lesson.videoUrl ? "play" : "file-document-outline"} size={16} color={colors.primary} /></View><Text style={s.lessonText}>{lesson.title}</Text><Text style={s.cardMeta}>{lesson.durationMinutes ?? 0}m</Text></View>)}</Card>)}</>}</Screen>;
}

export function ProductDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "ProductDetail">) {
  const result = useQuery({ queryKey: ["product", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/products/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Product details" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={result.data} kind="product" onPrimary={() => navigation.navigate("Checkout", { id: route.params.id })} />{result.data.tools?.length ? <Card><SectionHeader title="What’s included" />{result.data.tools.map((tool) => <View key={tool} style={s.lesson}><MaterialCommunityIcons name="check-circle" size={20} color={colors.success} /><Text style={s.lessonText}>{tool}</Text></View>)}</Card> : null}</>}</Screen>;
}

export function JobDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "JobDetail">) {
  const result = useQuery({ queryKey: ["job", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/jobs/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Job details" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <DetailLayout item={result.data} kind="job" onPrimary={() => navigation.navigate("Auth", { mode: "login" })} />}</Screen>;
}

export function FreelancerProfileScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "FreelancerProfile">) {
  const result = useQuery({ queryKey: ["freelancer", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/freelancers/${encodeURIComponent(route.params.id)}`) });
  return <Screen><AppHeader title="Freelancer" onBack={navigation.goBack} />{result.isLoading || result.error || !result.data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <DetailLayout item={result.data} kind="freelancer" onPrimary={() => navigation.navigate("Messages")} />}</Screen>;
}

export function BusinessDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "BusinessDetail">) {
  const result = useQuery({ queryKey: ["business", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/shops/${encodeURIComponent(route.params.id)}`) });
  const item = result.data;
  return <Screen><AppHeader title="Business" onBack={navigation.goBack} />{result.isLoading || result.error || !item ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : <><DetailLayout item={item} kind="business" onPrimary={() => void Linking.openURL(`tel:${String(item.phone ?? "")}`)} /><View style={s.actionGrid}><Button title="Call" icon="phone-outline" tone="ghost" onPress={() => void Linking.openURL(`tel:${String(item.phone ?? "")}`)} /><Button title="WhatsApp" icon="whatsapp" tone="ghost" onPress={() => void Linking.openURL(`https://wa.me/${String(item.phone ?? "").replace(/\D/g, "")}`)} /><Button title="Website" icon="web" tone="ghost" onPress={() => void Linking.openURL(String(item.website ?? "https://mrcreativist.ca"))} /></View></>}</Screen>;
}

const s = StyleSheet.create({
  embedded: { gap: 12 },
  chips: { gap: 7, paddingRight: 14 },
  list: { gap: 10 },
  productGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  courseCard: { flexDirection: "row", minHeight: 118, padding: 9, gap: 11 },
  courseMedia: { position: "relative", width: 112 },
  courseThumb: { width: 112, height: "100%", minHeight: 98, borderRadius: 12, backgroundColor: colors.surfaceSoft },
  playBadge: { position: "absolute", left: 8, bottom: 8, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  courseBody: { flex: 1, justifyContent: "center", gap: 4 },
  cardTitle: { color: colors.navy, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  cardMeta: { color: colors.muted, fontSize: 10.5, lineHeight: 15, fontWeight: "600" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  rating: { color: colors.warning, fontSize: 11, fontWeight: "900" },
  price: { color: colors.navy, fontWeight: "900", fontSize: 12 },
  productCard: { width: "48.5%", padding: 8, gap: 5 },
  productMedia: { position: "relative" },
  productThumb: { width: "100%", aspectRatio: 1.18, borderRadius: 12, backgroundColor: colors.surfaceSoft },
  heartBadge: { position: "absolute", right: 7, top: 7, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.94)" },
  productTitle: { color: colors.navy, fontSize: 12.5, lineHeight: 16, fontWeight: "900" },
  jobCard: { minHeight: 122, flexDirection: "row", alignItems: "flex-start", padding: 13, gap: 11 },
  jobIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
  jobBody: { flex: 1, gap: 4 },
  salary: { color: colors.primary, fontSize: 12, fontWeight: "900" },
  closed: { color: colors.danger },
  personCard: { minHeight: 90, flexDirection: "row", alignItems: "center", padding: 11 },
  personImage: { width: 62, height: 62, borderRadius: 16, backgroundColor: colors.surfaceSoft },
  heroImage: { width: "100%", aspectRatio: 16 / 10, borderRadius: 20, backgroundColor: colors.surfaceSoft },
  detailHeader: { gap: 7 },
  detailTitle: { color: colors.navy, fontSize: 26, lineHeight: 31, fontWeight: "900", letterSpacing: -0.5 },
  detailMeta: { color: colors.muted, fontSize: 14, fontWeight: "600" },
  detailPrice: { color: colors.primary, fontSize: 23, fontWeight: "900" },
  description: { color: colors.text, fontSize: 14, lineHeight: 22 },
  moduleTitle: { color: colors.navy, fontSize: 15, fontWeight: "900" },
  lesson: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  lessonIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
  lessonText: { flex: 1, color: colors.text, fontWeight: "700", fontSize: 12 },
  actionGrid: { gap: 9 }
});
