import { useMemo, useState } from "react";
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { VideoView, useVideoPlayer } from "expo-video";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch, collection, type CatalogItem, type CourseLesson } from "../api/client";
import { AppHeader, Button, Card, Chip, Field, IconButton, RemoteImage, Screen, SectionHeader, StateView } from "../components/ui";
import { colors } from "../theme";
import type { RootStackParamList } from "../navigation/types";
import { CatalogScreen } from "./catalog";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Hub = {
  title: string;
  detail: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  route: keyof RootStackParamList;
  color: string;
  tint: string;
};

const hubs: Hub[] = [
  { title: "Courses", detail: "Learn and get certified", icon: "book-open-page-variant", route: "Courses", color: colors.primary, tint: "#EAF1FF" },
  { title: "Marketplace", detail: "Buy and sell", icon: "cart", route: "Marketplace", color: colors.orange, tint: "#FFF1E2" },
  { title: "Jobs", detail: "Find opportunities", icon: "briefcase", route: "Jobs", color: colors.cyan, tint: "#E2F9FA" },
  { title: "Freelancers", detail: "Hire or get hired", icon: "account-group", route: "Freelancers", color: colors.purple, tint: "#F0EBFF" },
  { title: "Business", detail: "Discover services", icon: "office-building", route: "Businesses", color: colors.success, tint: "#E5F8F0" },
  { title: "AI Studio", detail: "Create and automate", icon: "creation", route: "AIStudio", color: colors.primary, tint: "#E9EDFF" },
  { title: "Grow", detail: "Manage your work", icon: "chart-line", route: "CreatorDashboard", color: colors.pink, tint: "#FFE8F0" },
  { title: "Wallet", detail: "Payments and payouts", icon: "wallet", route: "Wallet", color: colors.primary, tint: "#EAF1FF" }
];

function idFor(item: CatalogItem) {
  return String(item.id ?? item._id ?? item.slug ?? "");
}

function titleFor(item: CatalogItem) {
  return String(item.title ?? item.name ?? item.company ?? "Untitled");
}

function MiniItem({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const title = titleFor(item);
  return (
    <Card onPress={onPress} label={`Open ${title}`} style={s.miniCard}>
      <View style={s.miniMedia}>
        <RemoteImage uri={String(item.image ?? item.images?.[0] ?? "")} accessibilityLabel={title} style={s.miniImage} />
        <View style={s.playBadge}><MaterialCommunityIcons name="play" size={16} color="white" /></View>
      </View>
      <Text numberOfLines={2} style={s.miniTitle}>{title}</Text>
      <View style={s.miniFoot}>
        <Text numberOfLines={1} style={s.miniMeta}>{String(item.category ?? item.type ?? "Explore")}</Text>
        {item.price !== undefined ? <Text style={s.priceMini}>{item.currency ?? "FRW"} {Number(item.price).toLocaleString()}</Text> : null}
      </View>
    </Card>
  );
}

function HomeHero({ onExplore }: { onExplore: () => void }) {
  return (
    <View style={s.hero}>
      <Image source={require("../../assets/mr-creativist-mobile-hero-v2.png")} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" accessibilityLabel="Smiling MR Creativist creator" />
      <LinearGradient colors={["rgba(4,20,70,0.97)", "rgba(9,47,145,0.72)", "rgba(21,94,239,0.08)"]} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={s.heroCopy}>
        <View style={s.heroBrand}><Image source={require("../../assets/icon.png")} style={s.heroLogo} contentFit="cover" /><Text style={s.heroBrandText}>MR CREATIVIST</Text></View>
        <Text style={s.heroTitle}>Skills.{"\n"}Opportunities.{"\n"}Real Growth.</Text>
        <Text style={s.heroText}>Learn, work, sell and grow in one place.</Text>
        <Pressable accessibilityRole="button" onPress={onExplore} style={({ pressed }) => [s.heroButton, pressed && s.pressed]}>
          <Text style={s.heroButtonText}>Explore now</Text><MaterialCommunityIcons name="arrow-right" size={18} color={colors.navy} />
        </Pressable>
      </View>
    </View>
  );
}

export function HomeScreen() {
  const nav = useNavigation<Nav>();
  const results = useQueries({ queries: [
    { queryKey: ["home-courses"], queryFn: () => collection("/api/courses?limit=4"), staleTime: 60_000 },
    { queryKey: ["home-products"], queryFn: () => collection("/api/products?limit=4"), staleTime: 60_000 },
    { queryKey: ["home-jobs"], queryFn: () => collection("/api/jobs?limit=4"), staleTime: 60_000 }
  ] });
  const refreshing = results.some((result) => result.isRefetching);
  const firstCourse = results[0].data?.[0];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => results.forEach((result) => void result.refetch())} tintColor={colors.primary} />}>
      <AppHeader
        title="MR Creativist"
        subtitle="Learn. Work. Sell. Grow."
        right={<View style={s.headerActions}><IconButton icon="magnify" label="Search" onPress={() => nav.navigate("Search")} /><IconButton icon="bell-outline" label="Notifications" onPress={() => nav.navigate("Messages")} /></View>}
      />
      <HomeHero onExplore={() => nav.navigate("Explore")} />
      <View style={s.quickGrid}>
        {hubs.slice(0, 6).map((item) => (
          <Pressable key={item.title} accessibilityRole="button" accessibilityLabel={item.title} onPress={() => nav.navigate(item.route as "Courses")} style={({ pressed }) => [s.quickCard, pressed && s.pressed]}>
            <View style={[s.quickIcon, { backgroundColor: item.tint }]}><MaterialCommunityIcons name={item.icon} size={23} color={item.color} /></View>
            <Text numberOfLines={1} style={s.quickTitle}>{item.title}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Continue learning" action="See all" onAction={() => nav.navigate("Courses")} />
      {results[0].isLoading ? <StateView loading /> : firstCourse ? (
        <Card onPress={() => nav.navigate("CourseDetail", { id: idFor(firstCourse) })} label={`Continue ${titleFor(firstCourse)}`} style={s.continueCard}>
          <RemoteImage uri={String(firstCourse.image ?? "")} accessibilityLabel={titleFor(firstCourse)} style={s.continueImage} />
          <View style={s.continueCopy}>
            <Text numberOfLines={2} style={s.continueTitle}>{titleFor(firstCourse)}</Text>
            <Text style={s.continueMeta}>{String(firstCourse.instructorName ?? "MR Creativist")}</Text>
            <View style={s.progressTrack}><View style={[s.progressFill, { width: "60%" }]} /></View>
            <View style={s.rowBetween}><Text style={s.progressText}>Continue course</Text><Text style={s.progressText}>60%</Text></View>
          </View>
        </Card>
      ) : <StateView empty="Choose a course and start learning." />}

      <SectionHeader title="Marketplace picks" action="See all" onAction={() => nav.navigate("Marketplace")} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
        {(results[1].data ?? []).map((item) => <MiniItem key={idFor(item)} item={item} onPress={() => nav.navigate("ProductDetail", { id: idFor(item) })} />)}
      </ScrollView>

      <SectionHeader title="Open opportunities" action="See all" onAction={() => nav.navigate("Jobs")} />
      {(results[2].data ?? []).slice(0, 3).map((item) => (
        <Card key={idFor(item)} onPress={() => nav.navigate("JobDetail", { id: idFor(item) })}>
          <View style={s.row}>
            <View style={[s.quickIcon, { backgroundColor: "#EAF1FF" }]}><MaterialCommunityIcons name="briefcase" size={21} color={colors.primary} /></View>
            <View style={s.fill}><Text numberOfLines={1} style={s.jobTitle}>{titleFor(item)}</Text><Text numberOfLines={1} style={s.jobMeta}>{String(item.company ?? item.location ?? "Open role")}</Text></View>
            <MaterialCommunityIcons name="bookmark-outline" size={21} color={colors.navy} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

export function ExploreHubScreen() {
  const nav = useNavigation<Nav>();
  return (
    <Screen>
      <AppHeader title="Explore" subtitle="Everything MR Creativist offers" onBack={nav.goBack} onSearch={() => nav.navigate("Search")} />
      <Text style={s.pageTitle}>What do you want to do?</Text>
      <Text style={s.pageMuted}>Every learning, work and business tool in one mobile workspace.</Text>
      <View style={s.exploreGrid}>
        {hubs.map((item) => (
          <Card key={item.title} style={s.exploreCard} onPress={() => nav.navigate(item.route as "Courses")} label={item.title}>
            <View style={[s.quickIcon, { backgroundColor: item.tint }]}><MaterialCommunityIcons name={item.icon} size={24} color={item.color} /></View>
            <View style={s.fill}><Text style={s.jobTitle}>{item.title}</Text><Text style={s.jobMeta}>{item.detail}</Text></View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}

export function LearnTabScreen() {
  const nav = useNavigation<Nav>();
  return <Screen><AppHeader title="Courses" subtitle="Gain in-demand skills" onSearch={() => nav.navigate("Search")} /><CatalogScreen kind="course" embedded /></Screen>;
}

export function MarketTabScreen() {
  const nav = useNavigation<Nav>();
  return <Screen><AppHeader title="Marketplace" subtitle="Buy and sell products" onSearch={() => nav.navigate("Search")} /><CatalogScreen kind="product" embedded /></Screen>;
}

export function WorkTabScreen() {
  const nav = useNavigation<Nav>();
  return <Screen><AppHeader title="Jobs" subtitle="Find real opportunities" onSearch={() => nav.navigate("Search")} /><CatalogScreen kind="job" embedded /></Screen>;
}

function LessonVideo({ uri, title }: { uri: string; title: string }) {
  const player = useVideoPlayer({ uri, useCaching: true, metadata: { title, artist: "MR Creativist" } });
  return (
    <View style={s.videoStage}>
      <VideoView
        player={player}
        style={s.videoView}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture
        surfaceType="textureView"
      />
    </View>
  );
}

function PlayerAction({ icon, label, onPress }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.playerAction, pressed && s.pressed]}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.navy} />
      <Text style={s.playerActionText}>{label}</Text>
    </Pressable>
  );
}

export function CoursePlayerScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CoursePlayer">) {
  const [lessonIndex, setLessonIndex] = useState(route.params.lesson ?? 0);
  const result = useQuery({ queryKey: ["course-player", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/courses/${encodeURIComponent(route.params.id)}`) });
  const lessons = useMemo(() => (result.data?.modules ?? []).flatMap((module) => module.lessons ?? []), [result.data]);
  const lesson: CourseLesson | undefined = lessons[lessonIndex];
  const progress = lessons.length ? Math.round(((lessonIndex + 1) / lessons.length) * 100) : 0;
  const courseTitle = String(result.data?.title ?? "Course lesson");
  const shareUrl = `https://mrcreativist.ca/courses/${String(result.data?.slug ?? route.params.id)}`;

  return (
    <Screen contentStyle={s.playerScreen}>
      <AppHeader title="Lesson" subtitle={result.data?.title ? courseTitle : undefined} onBack={navigation.goBack} />
      {result.isLoading || result.error || !result.data ? (
        <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} />
      ) : (
        <>
          {lesson?.videoUrl ? <LessonVideo key={lesson.videoUrl} uri={lesson.videoUrl} title={lesson.title ?? courseTitle} /> : (
            <View style={s.articleStage}><MaterialCommunityIcons name="file-document-outline" size={54} color="white" /><Text style={s.articleStageText}>Article lesson</Text></View>
          )}
          <View style={s.playerCopy}>
            <Text style={s.playerTitle}>{lesson?.title ?? "Course introduction"}</Text>
            <Text style={s.playerViews}>{courseTitle} · Lesson {Math.min(lessonIndex + 1, lessons.length)} of {lessons.length}</Text>
          </View>

          <View style={s.channelRow}>
            <Image source={require("../../assets/icon.png")} style={s.channelLogo} contentFit="cover" />
            <View style={s.fill}><Text style={s.channelName}>{String(result.data.instructorName ?? "MR Creativist")}</Text><Text style={s.channelMeta}>Verified instructor</Text></View>
            <Pressable accessibilityRole="button" style={s.subscribe}><Text style={s.subscribeText}>Follow</Text></Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.playerActions}>
            <PlayerAction icon="thumb-up-outline" label="Like" onPress={() => Alert.alert("Liked", "Added to your liked lessons.")} />
            <PlayerAction icon="share-variant-outline" label="Share" onPress={() => void Share.share({ message: `${lesson?.title ?? courseTitle} — ${shareUrl}` })} />
            <PlayerAction icon="download-outline" label="Download" onPress={() => lesson?.videoUrl && void Linking.openURL(lesson.videoUrl)} />
            <PlayerAction icon="dots-horizontal" label="More" onPress={() => Alert.alert("Lesson options", "Playback, resources and course actions are available here.")} />
          </ScrollView>

          <Card style={s.descriptionCard}>
            <Text style={s.descriptionMeta}>{progress}% complete · {lesson?.durationMinutes ?? 0} min</Text>
            <Text style={s.descriptionText}>{lesson?.summary ?? "Complete this lesson to continue your learning path."}</Text>
            <View style={s.progressTrack}><View style={[s.progressFill, { width: `${progress}%` }]} /></View>
          </Card>

          {lesson?.resources?.length ? (
            <Card><SectionHeader title="Lesson resources" />{lesson.resources.map((resource, index) => <Button key={`${resource.url}-${index}`} title={resource.title ?? resource.label ?? "Open resource"} icon="download-outline" tone="ghost" onPress={() => resource.url && void Linking.openURL(resource.url)} />)}</Card>
          ) : null}

          <SectionHeader title="Up next" />
          {lessons.map((item, index) => (
            <Card key={`${item.title}-${index}`} onPress={() => setLessonIndex(index)} label={`Open lesson ${item.title}`} style={index === lessonIndex ? s.selectedCard : undefined}>
              <View style={s.row}>
                <View style={[s.lessonIcon, index === lessonIndex && s.lessonIconActive]}><MaterialCommunityIcons name={item.videoUrl ? "play" : "file-document-outline"} size={18} color={index === lessonIndex ? "white" : colors.primary} /></View>
                <View style={s.fill}><Text numberOfLines={2} style={s.lessonTitle}>{item.title}</Text><Text style={s.jobMeta}>{item.durationMinutes ?? 0} min</Text></View>
                {index === lessonIndex ? <MaterialCommunityIcons name="equalizer" size={21} color={colors.primary} /> : <MaterialCommunityIcons name="chevron-right" size={21} color={colors.muted} />}
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}

export function CheckoutScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Checkout">) {
  const product = useQuery({ queryKey: ["checkout-product", route.params.id], queryFn: () => apiFetch<CatalogItem>(`/api/products/${encodeURIComponent(route.params.id)}`) });
  const [provider, setProvider] = useState("Mobile Money");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Rwanda");
  const [busy, setBusy] = useState(false);
  const [idempotencyKey] = useState(() => `${route.params.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  async function pay() {
    if (!addressLine1.trim() || !city.trim() || !country.trim()) return Alert.alert("Billing address required", "Add your street/address, city, and country before payment.");
    setBusy(true);
    try {
      const result = await apiFetch<{ approvalUrl?: string; message?: string }>("/api/mobile/checkout/product", { method: "POST", body: JSON.stringify({ productId: route.params.id, provider, phone, idempotencyKey, billingAddress: { addressLine1, city, country } }) }, true);
      if (result.approvalUrl) await Linking.openURL(result.approvalUrl);
      else Alert.alert("Payment started", result.message ?? "We will verify the final payment status with the server.");
    } catch (error) {
      Alert.alert("Payment not completed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppHeader title="Checkout" subtitle="Secure server-verified payment" onBack={navigation.goBack} />
      {product.isLoading || product.error || !product.data ? <StateView loading={product.isLoading} error={product.error instanceof Error ? product.error.message : null} /> : (
        <>
          <Card><View style={s.row}><RemoteImage uri={String(product.data.images?.[0] ?? product.data.image ?? "")} accessibilityLabel={String(product.data.name)} style={s.checkoutImage} /><View style={s.fill}><Text style={s.jobTitle}>{String(product.data.name)}</Text><Text style={s.detailPrice}>{product.data.currency ?? "FRW"} {Number(product.data.price ?? 0).toLocaleString()}</Text></View></View></Card>
          <SectionHeader title="Payment method" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>{["Mobile Money", "PayPal", "Wallet", "Card"].map((item) => <Chip key={item} label={item} selected={provider === item} onPress={() => setProvider(item)} />)}</ScrollView>
          {provider === "Mobile Money" ? <Field label="Mobile Money phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="07…" /> : null}
          <Card><SectionHeader title="Billing address" /><Field label="Street or address" value={addressLine1} onChangeText={setAddressLine1} autoComplete="street-address" /><Field label="City" value={city} onChangeText={setCity} /><Field label="Country" value={country} onChangeText={setCountry} /></Card>
          <Card><View style={s.rowBetween}><Text style={s.pageMuted}>Total</Text><Text style={s.detailPrice}>{product.data.currency ?? "FRW"} {Number(product.data.price ?? 0).toLocaleString()}</Text></View><Text style={s.jobMeta}>Payments are verified by the server. Retrying will not create a duplicate order.</Text></Card>
          <Button title="Pay securely" icon="shield-check-outline" onPress={() => void pay()} loading={busy} />
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  headerActions: { flexDirection: "row", gap: 7 },
  hero: { minHeight: 252, borderRadius: 24, overflow: "hidden", backgroundColor: colors.navy },
  heroCopy: { width: "64%", minHeight: 252, padding: 18, justifyContent: "center", alignItems: "flex-start", gap: 9 },
  heroBrand: { flexDirection: "row", alignItems: "center", gap: 7 },
  heroLogo: { width: 29, height: 29, borderRadius: 9 },
  heroBrandText: { color: "white", fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
  heroTitle: { color: "white", fontSize: 26, lineHeight: 28, fontWeight: "900", letterSpacing: -0.6 },
  heroText: { color: "#E9F2FF", fontSize: 12, lineHeight: 17, fontWeight: "600" },
  heroButton: { minHeight: 40, marginTop: 2, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 15, borderRadius: 20, backgroundColor: "white" },
  heroButtonText: { color: colors.navy, fontWeight: "900", fontSize: 12 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  quickCard: { width: "31.5%", minHeight: 92, alignItems: "center", justifyContent: "center", gap: 7, padding: 8, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, shadowColor: "#12336B", shadowOpacity: 0.045, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  quickIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  quickTitle: { color: colors.navy, fontSize: 11, fontWeight: "800", textAlign: "center" },
  continueCard: { flexDirection: "row", padding: 10, gap: 12 },
  continueImage: { width: 108, height: 86, borderRadius: 13, backgroundColor: colors.surfaceSoft },
  continueCopy: { flex: 1, justifyContent: "center", gap: 5 },
  continueTitle: { color: colors.navy, fontSize: 14, lineHeight: 18, fontWeight: "900" },
  continueMeta: { color: colors.muted, fontSize: 11 },
  progressTrack: { height: 5, borderRadius: 5, backgroundColor: "#DEE6F3", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 5, backgroundColor: colors.primary },
  progressText: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  horizontal: { gap: 10, paddingRight: 14 },
  miniCard: { width: 160, padding: 9 },
  miniMedia: { position: "relative" },
  miniImage: { width: "100%", height: 98, borderRadius: 12, backgroundColor: colors.surfaceSoft },
  playBadge: { position: "absolute", left: 8, bottom: 8, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  miniTitle: { color: colors.navy, fontSize: 13, lineHeight: 17, fontWeight: "900" },
  miniMeta: { flex: 1, color: colors.muted, fontSize: 10 },
  miniFoot: { flexDirection: "row", alignItems: "center", gap: 6 },
  priceMini: { color: colors.navy, fontSize: 10, fontWeight: "900" },
  row: { flexDirection: "row", alignItems: "center", gap: 11 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  fill: { flex: 1, gap: 3 },
  jobTitle: { color: colors.navy, fontWeight: "900", fontSize: 14 },
  jobMeta: { color: colors.muted, fontSize: 11, lineHeight: 16, fontWeight: "600" },
  pageTitle: { color: colors.navy, fontSize: 25, lineHeight: 30, fontWeight: "900", letterSpacing: -0.5 },
  pageMuted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  exploreGrid: { gap: 10 },
  exploreCard: { minHeight: 76, flexDirection: "row", alignItems: "center" },
  playerScreen: { gap: 12 },
  videoStage: { marginHorizontal: -14, backgroundColor: "#000" },
  videoView: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000" },
  articleStage: { marginHorizontal: -14, aspectRatio: 16 / 9, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center", gap: 8 },
  articleStageText: { color: "white", fontWeight: "800" },
  playerCopy: { gap: 5, paddingTop: 2 },
  playerTitle: { color: colors.navy, fontSize: 20, lineHeight: 25, fontWeight: "900", letterSpacing: -0.35 },
  playerViews: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  channelRow: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10 },
  channelLogo: { width: 42, height: 42, borderRadius: 21 },
  channelName: { color: colors.navy, fontWeight: "900", fontSize: 14 },
  channelMeta: { color: colors.muted, fontSize: 10 },
  subscribe: { minHeight: 40, justifyContent: "center", paddingHorizontal: 17, borderRadius: 20, backgroundColor: colors.navy },
  subscribeText: { color: "white", fontSize: 12, fontWeight: "900" },
  playerActions: { gap: 8, paddingRight: 14 },
  playerAction: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: "#E9EEF6" },
  playerActionText: { color: colors.navy, fontSize: 12, fontWeight: "800" },
  descriptionCard: { backgroundColor: "#EEF2F7", borderWidth: 0, shadowOpacity: 0 },
  descriptionMeta: { color: colors.navy, fontSize: 12, fontWeight: "900" },
  descriptionText: { color: colors.text, fontSize: 13, lineHeight: 19 },
  selectedCard: { borderColor: colors.primary, borderWidth: 1.5 },
  lessonIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
  lessonIconActive: { backgroundColor: colors.primary },
  lessonTitle: { color: colors.navy, fontSize: 13, lineHeight: 17, fontWeight: "800" },
  checkoutImage: { width: 76, height: 76, borderRadius: 14, backgroundColor: colors.surfaceSoft },
  detailPrice: { color: colors.primary, fontSize: 19, fontWeight: "900" }
});
