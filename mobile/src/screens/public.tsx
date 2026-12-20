import { useState } from "react";
import { Linking, Text, View } from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { API_URL, apiFetch, catalogPrice, type CatalogItem } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import { usePalette } from "../theme";
import type { RootStackParamList } from "../navigation/types";

const plans = [
  { name: "Starter", price: "$0", features: ["Browse courses and products", "Create an account", "Save your wishlist", "Use AI tools"] },
  { name: "Creator Pro", price: "$29", features: ["Sell digital products", "Publish courses", "Affiliate tools", "Wallet access"] },
  { name: "Enterprise", price: "$199", features: ["Team workflows", "Multimedia services", "Analytics", "Consulting"] }
];
const opportunities = ["Become an instructor", "Sell digital products", "Join consulting network", "Affiliate partnership", "Multimedia creator program", "AI workflow specialist"];
export function PublicInformationScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "PublicInformation">) {
  const page = route.params.page;
  const colors = usePalette();
  const user = useAuthStore((state) => state.user);
  const [query, setQuery] = useState("");
  const title = page === "pricing" ? "Pricing" : page === "career-opportunities" ? "Career opportunities" : page === "about" ? "About MR Creativist" : "Support article";
  const begin = () => user ? navigation.navigate("AccountModes") : navigation.navigate("Auth", { mode: "register" });
  return <Screen><AppHeader title={title} onBack={navigation.goBack} />
    {page === "pricing" ? <>
      {plans.map((plan) => <Card key={plan.name} className={plan.name === "Creator Pro" ? "border-mr-primary" : undefined}>
        <SectionHeader title={plan.name} /><Text className="text-[36px] font-black text-mr-primary">{plan.price}</Text>
        {plan.features.map((feature) => <View key={feature} className="flex-row items-center gap-2"><MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.primary} /><Text className="flex-1 text-sm text-mr-text">{feature}</Text></View>)}
        <Button title={plan.name === "Starter" ? "Start free" : "Choose plan"} onPress={begin} />
      </Card>)}
    </> : page === "career-opportunities" ? <>
      <Card className="bg-mr-surfaceSoft"><Text className="text-2xl font-black text-mr-ink">Open paths</Text><Button title="Start" onPress={begin} /><Button title="Explore courses" tone="ghost" onPress={() => navigation.navigate("Courses")} /></Card>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search opportunities" />
      {opportunities.filter((item) => item.toLowerCase().includes(query.toLowerCase())).map((item) => <Card key={item} onPress={begin}><MaterialCommunityIcons name="rocket-launch-outline" size={24} color={colors.primary} /><Text className="text-base font-black text-mr-ink">{item}</Text></Card>)}
    </> : page === "about" ? <>
      <Card className="bg-mr-primary"><Text className="text-3xl font-black text-white">MR Creativist</Text><Text className="text-white text-base">Creative technology, learning and commerce.</Text></Card>
      {[["Innovation", "We turn AI, learning systems, multimedia, and commerce tools into practical products people can use."], ["Community", "We build for learners, sellers, creators, instructors, consultants, and businesses growing from Africa to the world."], ["Excellence", "We care about clean design, strong content, reliable operations, and measurable outcomes."]].map(([label, body]) => <Card key={label}><SectionHeader title={label} /><Text className="text-base leading-6 text-mr-text">{body}</Text></Card>)}
      <Button title="Explore MR Creativist" onPress={() => navigation.navigate("Tabs")} />
    </> : <Card><SectionHeader title={route.params.slug?.replaceAll("-", " ") || "Support article"} /><Text className="text-mr-text leading-6">Find help with account access, purchases, courses, consulting or wallet payments.</Text><Button title="Help center" onPress={() => navigation.navigate("Information", { path: "/help-center" })} /><Button title="Contact support" tone="ghost" onPress={() => navigation.navigate("Contact")} /></Card>}
  </Screen>;
}

export function CategoryScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Category">) {
  const { kind, slug } = route.params;
  const title = slug.replaceAll("-", " ");
  const [query, setQuery] = useState("");
  const endpoint = kind === "course" ? "/api/courses" : kind === "product" ? "/api/products" : "/api/posts";
  const result = useInfiniteQuery({
    queryKey: ["category", kind, slug, query], initialPageParam: 1,
    queryFn: ({ pageParam }) => apiFetch<{ items: CatalogItem[]; total: number }>(`${endpoint}?category=${encodeURIComponent(slug)}&q=${encodeURIComponent(query)}&limit=24&page=${pageParam}`),
    getNextPageParam: (last, pages) => last.total > pages.reduce((count, page) => count + page.items.length, 0) ? pages.length + 1 : undefined
  });
  const items = result.data?.pages.flatMap((page) => page.items) ?? [];
  return <Screen><AppHeader title={title} subtitle={kind === "course" ? "Courses" : kind === "product" ? "Marketplace" : "Articles"} onBack={navigation.goBack} />
    <SearchBar value={query} onChangeText={setQuery} placeholder="Search this category" />
    {result.isLoading || result.error || !items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No matching content in this category." onRetry={() => void result.refetch()} /> : items.map((item) => {
      const id = String(item.id ?? item.slug);
      return <Card key={id} onPress={() => navigation.navigate(kind === "course" ? "CourseDetail" : kind === "product" ? "ProductDetail" : "ArticleDetail", { id })}>
        <RemoteImage uri={item.image ?? item.images?.[0]} style={{ width: "100%", aspectRatio: 1.9, borderRadius: 15 }} accessibilityLabel={String(item.title ?? item.name)} />
        <Text className="text-lg font-black text-mr-ink">{String(item.title ?? item.name)}</Text>
        <Text numberOfLines={2} className="text-sm text-mr-muted">{String(item.excerpt ?? item.category ?? "")}</Text>
        {kind !== "blog" ? <Text className="font-bold text-mr-primary">{catalogPrice(item)}</Text> : null}
      </Card>;
    })}
    {result.hasNextPage ? <Button title="Load more" tone="ghost" loading={result.isFetchingNextPage} onPress={() => void result.fetchNextPage()} /> : null}
  </Screen>;
}

function PreviewVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri, useCaching: true });
  return <VideoView player={player} nativeControls fullscreenOptions={{ enable: true }} contentFit="contain" style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 16 }} />;
}

export function CoursePreviewScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CoursePreview">) {
  const id = route.params.id;
  const result = useQuery({ queryKey: ["course-preview", id], queryFn: () => apiFetch<CatalogItem>(`/api/courses/${encodeURIComponent(id)}`) });
  const item = result.data;
  const trailer = String(item?.trailerUrl ?? "");
  const url = trailer.startsWith("/") ? API_URL + trailer : trailer;
  return <Screen><AppHeader title="Course preview" onBack={navigation.goBack} />
    {!item ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      {url && !/youtube\.com|youtu\.be|vimeo\.com/i.test(url) ? <PreviewVideo uri={url} /> : <RemoteImage uri={item.image} style={{ width: "100%", aspectRatio: 1.7, borderRadius: 20 }} accessibilityLabel={String(item.title)} />}
      <Text className="text-3xl font-black text-mr-ink">{item.title}</Text>
      {url && /youtube\.com|youtu\.be|vimeo\.com/i.test(url) ? <Button title="Watch trailer" icon="play-circle-outline" onPress={() => void Linking.openURL(url)} /> : null}
      <Card><SectionHeader title="What you will learn" /><Text className="text-mr-text leading-6">{String(item.shortDescription ?? item.description ?? "")}</Text></Card>
      {!url ? <Text className="text-mr-muted">A trailer has not been published for this course.</Text> : null}
      <Button title="Enroll or continue learning" onPress={() => navigation.navigate("CoursePlayer", { id })} />
    </>}
  </Screen>;
}
