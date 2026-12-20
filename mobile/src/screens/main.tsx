import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { VideoView, useVideoPlayer } from "expo-video";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { defaultHomeOffers, type HomeOffer } from "../../../lib/home-offers";
import { apiFetch, catalogPrice, collection, type CatalogItem, type CourseLesson } from "../api/client";
import { AppHeader, Button, Card, Chip, Field, IconButton, RemoteImage, Screen, SectionHeader, StateView } from "../components/ui";
import { colors, usePalette, type Palette } from "../theme";
import type { RootStackParamList } from "../navigation/types";
import { CatalogScreen } from "./catalog";
import { useAuthStore } from "../auth/store";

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
  { title: "Creative services", detail: "Find a specialist", icon: "palette-outline", route: "Gigs", color: colors.primary, tint: "#EAF1FF" },
  { title: "Consulting", detail: "Talk to an expert", icon: "account-tie-outline", route: "Services", color: colors.cyan, tint: "#E2F9FA" },
  { title: "Articles", detail: "Read updates and insights", icon: "newspaper-variant-outline", route: "Articles", color: colors.purple, tint: "#F0EBFF" },
  { title: "Wallet", detail: "Payments and payouts", icon: "wallet", route: "Wallet", color: colors.primary, tint: "#EAF1FF" }
];

function idFor(item: CatalogItem) {
  return String(item.id ?? item._id ?? item.slug ?? "");
}

function titleFor(item: CatalogItem) {
  return String(item.title ?? item.name ?? item.company ?? "Untitled");
}

function MiniItem({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const title = titleFor(item);
  return (
    <Card onPress={onPress} label={`Open ${title}`} className="w-[160px] p-[9px]">
      <View className="relative">
        <RemoteImage uri={String(item.image ?? item.images?.[0] ?? "")} accessibilityLabel={title} style={s.miniImage} />
      </View>
      <Text numberOfLines={2} className="text-mr-ink text-[13px] leading-[17px] font-black">{title}</Text>
      <View className="flex-row items-center gap-[6px]">
        <Text numberOfLines={1} className="flex-1 text-mr-muted text-[10px]">{String(item.category ?? item.type ?? "Explore")}</Text>
        {item.price !== undefined ? <Text className="text-mr-ink text-[10px] font-black">{catalogPrice(item)}</Text> : null}
      </View>
    </Card>
  );
}

const offerImages = [
  require("../../assets/offers/mrc-offer-01.webp"),
  require("../../assets/offers/mrc-offer-02.webp"),
  require("../../assets/offers/mrc-offer-03.webp"),
  require("../../assets/offers/mrc-offer-04.webp"),
  require("../../assets/offers/mrc-offer-05.webp"),
  require("../../assets/offers/mrc-offer-06.webp"),
  require("../../assets/offers/mrc-offer-07.webp")
];
const offerRoutes = { "/courses": "Courses", "/marketplace": "Marketplace", "/freelancers": "Freelancers", "/ai-tools": "AIStudio", "/jobs": "Jobs", "/business-directory": "Businesses", "/consulting": "Services" } as const;

function HomeHero() {
  const nav = useNavigation<Nav>();
  const palette = usePalette();
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const query = useQuery({ queryKey: ["home-offers"], queryFn: () => apiFetch<{ items: HomeOffer[] }>("/api/home-offers"), staleTime: 60_000 });
  const offers = query.data?.items ?? defaultHomeOffers;
  const current = offers[index % Math.max(offers.length, 1)];
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined); }, []);
  useEffect(() => {
    if (reduceMotion || offers.length < 2) return;
    const timer = setInterval(() => setIndex((value) => (value + 1) % offers.length), 6500);
    return () => clearInterval(timer);
  }, [offers.length, reduceMotion]);
  if (!current) return null;
  return <View className="gap-2">
    <Pressable accessibilityRole="button" accessibilityLabel={current.action} onPress={() => nav.navigate(offerRoutes[current.href as keyof typeof offerRoutes] ?? "Explore")} className="relative aspect-[1.85] overflow-hidden rounded-[20px] bg-mr-navy">
      <Image source={offerImages[Number(current.id) - 1]} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} contentFit="cover" transition={reduceMotion ? 0 : 350} accessibilityLabel={current.title}/>
      <LinearGradient colors={["rgba(3,13,43,0.9)", "rgba(4,19,60,0.25)", "transparent"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill}/>
      <View className="h-full w-[59%] items-start justify-center gap-3 px-4">
        <Text numberOfLines={3} adjustsFontSizeToFit className="text-[25px] font-black leading-[28px] text-white">{current.title}</Text>
        <View className="flex-row items-center gap-2 rounded-full bg-white px-3 py-2"><Text numberOfLines={1} className="text-[11px] font-bold text-mr-navy">{current.action}</Text><MaterialCommunityIcons name="arrow-right" size={15} color={palette.primary}/></View>
      </View>
    </Pressable>
    <View className="flex-row items-center justify-center gap-2">{offers.map((offer, i) => <Pressable key={offer.id} accessibilityLabel={offer.title} accessibilityRole="button" accessibilityState={{ selected: current.id === offer.id }} onPress={() => setIndex(i)} className="h-5 justify-center"><View className={current.id === offer.id ? "h-2 w-6 rounded-full bg-mr-primary" : "h-2 w-2 rounded-full bg-mr-border"}/></Pressable>)}</View>
  </View>;
}

export function HomeScreen() {
  const colors = usePalette();
  const s = makeStyles(colors);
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
        right={<View className="flex-row gap-[7px]"><IconButton icon="magnify" label="Search" onPress={() => nav.navigate("Search")} /><IconButton icon="bell-outline" label="Notifications" onPress={() => nav.navigate("Notifications")} /></View>}
      />
      <HomeHero />
      <SectionHeader title="Categories" action="View all" onAction={() => nav.navigate("Explore")}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="rounded-2xl border border-mr-border bg-mr-surface" contentContainerStyle={{ padding: 12, gap: 13 }}>
        {hubs.map((item) => (
          <Pressable key={item.title} accessibilityRole="button" onPress={() => nav.navigate(item.route as "Courses")} className="w-[82px] items-center gap-2">
            <View className="h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: item.tint }}><MaterialCommunityIcons name={item.icon} size={25} color={item.color}/></View>
            <Text numberOfLines={2} className="text-center text-[11px] font-semibold text-mr-ink">{item.title}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View className="flex-row gap-3"><View className="flex-1"><Button title="Instructors" tone="ghost" onPress={() => nav.navigate("People", { role: "instructor" })} /></View><View className="flex-1"><Button title="Sellers" tone="ghost" onPress={() => nav.navigate("People", { role: "seller" })} /></View></View>
      <SectionHeader title="Featured learning" action="See all" onAction={() => nav.navigate("Courses")} />
      {results[0].isLoading || results[0].error ? <StateView loading={results[0].isLoading} error={results[0].error?.message} onRetry={() => void results[0].refetch()} /> : firstCourse ? (
        <Card onPress={() => nav.navigate("CourseDetail", { id: idFor(firstCourse) })} label={`Open ${titleFor(firstCourse)}`} className="flex-row p-[10px] gap-[12px]">
          <RemoteImage uri={String(firstCourse.image ?? "")} accessibilityLabel={titleFor(firstCourse)} style={s.continueImage} />
          <View className="flex-1 justify-center gap-[5px]">
            <Text numberOfLines={2} className="text-mr-ink text-[14px] leading-[18px] font-black">{titleFor(firstCourse)}</Text>
            <Text className="text-mr-muted text-[11px]">{String(firstCourse.instructorName ?? "MR Creativist")}</Text>

            <View className="flex-row items-center justify-between gap-[10px]"><Text className="text-mr-muted text-[10px] font-bold">Explore course</Text></View>
          </View>
        </Card>
      ) : <StateView empty="Choose a course and start learning." />}

      <SectionHeader title="Creative resources" action="See all" onAction={() => nav.navigate("Marketplace")} />
      {results[1].isLoading || results[1].error ? <StateView loading={results[1].isLoading} error={results[1].error?.message} onRetry={() => void results[1].refetch()} /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
        {(results[1].data ?? []).map((item) => <MiniItem key={idFor(item)} item={item} onPress={() => nav.navigate("ProductDetail", { id: idFor(item) })} />)}
      </ScrollView>

      <SectionHeader title="Open opportunities" action="See all" onAction={() => nav.navigate("Jobs")} />
      {results[2].isLoading || results[2].error ? <StateView loading={results[2].isLoading} error={results[2].error?.message} onRetry={() => void results[2].refetch()} /> : null}
      {(results[2].data ?? []).slice(0, 3).map((item) => (
        <Card key={idFor(item)} onPress={() => nav.navigate("JobDetail", { id: idFor(item) })}>
          <View className="flex-row items-center gap-[11px]">
            <View style={[s.quickIcon, { backgroundColor: "#EAF1FF" }]}><MaterialCommunityIcons name="briefcase" size={21} color={colors.primary} /></View>
            <View className="flex-1 gap-[3px]"><Text numberOfLines={1} className="text-mr-ink font-black text-[14px]">{titleFor(item)}</Text><Text numberOfLines={1} className="text-mr-muted text-[11px] leading-[16px] font-semibold">{String(item.company ?? item.location ?? "Open role")}</Text></View>
            <MaterialCommunityIcons name="chevron-right" size={21} color={colors.muted} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

export function ExploreHubScreen() {
  const colors = usePalette();
  const s = makeStyles(colors);
  const nav = useNavigation<Nav>();
  return (
    <Screen>
      <AppHeader title="Explore" subtitle="Everything MR Creativist offers" onBack={nav.goBack} onSearch={() => nav.navigate("Search")} />
      <Text className="text-mr-ink text-[25px] leading-[30px] font-black tracking-[-0.5px]">What do you want to do?</Text>
      <Text className="text-mr-muted text-[14px] leading-[21px]">Every learning, work and business tool in one mobile workspace.</Text>
      <View className="gap-[10px]">
        {hubs.map((item) => (
          <Card key={item.title} className="min-h-[76px] flex-row items-center" onPress={() => nav.navigate(item.route as "Courses")} label={item.title}>
            <View style={[s.quickIcon, { backgroundColor: item.tint }]}><MaterialCommunityIcons name={item.icon} size={24} color={item.color} /></View>
            <View className="flex-1 gap-[3px]"><Text className="text-mr-ink font-black text-[14px]">{item.title}</Text><Text className="text-mr-muted text-[11px] leading-[16px] font-semibold">{item.detail}</Text></View>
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
  return <Screen><AppHeader title="Marketplace" subtitle="Buy and sell products" right={<View className="flex-row gap-2"><IconButton icon="magnify" label="Search" onPress={() => nav.navigate("Search")} /><IconButton icon="cart-outline" label="Cart" onPress={() => nav.navigate("Cart")} /></View>} /><CatalogScreen kind="product" embedded /></Screen>;
}

export function WorkTabScreen() {
  const s = makeStyles(usePalette());
  const nav = useNavigation<Nav>();
  return <Screen><AppHeader title="Work" subtitle="Find talent and opportunities" onSearch={() => nav.navigate("Search")} /><View className="flex-row flex-wrap gap-[9px]">{hubs.filter((item) => ["Freelancers", "Jobs", "Creative services"].includes(item.title)).map((item) => <Card key={item.title} style={s.quickCard} onPress={() => nav.navigate(item.route as "Jobs")}><MaterialCommunityIcons name={item.icon} size={25} color={item.color} /><Text className="text-mr-ink text-[11px] font-extrabold text-center">{item.title}</Text></Card>)}</View><SectionHeader title="Open jobs" /><CatalogScreen kind="job" embedded /></Screen>;
}

function LessonVideo({ uri, title, onWatch }: { uri: string; title: string; onWatch: (seconds: number, duration: number) => void }) {
  const s = makeStyles(usePalette());
  const player = useVideoPlayer({ uri, useCaching: true, metadata: { title, artist: "MR Creativist" } }, (instance) => { instance.timeUpdateEventInterval = 1; });
  const seconds = useRef(0);
  const lastPosition = useRef(0);
  useEffect(() => {
    const subscription = player.addListener("timeUpdate", ({ currentTime }) => {
      const elapsed = currentTime - lastPosition.current;
      lastPosition.current = currentTime;
      if (player.playing && elapsed > 0 && elapsed <= 2) {
        seconds.current += elapsed;
        onWatch(seconds.current, player.duration);
      }
    });
    return () => subscription.remove();
  }, [player, onWatch]);
  return <View className="mx-[-14px] bg-[#000]"><VideoView player={player} style={s.videoView} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} allowsPictureInPicture surfaceType="textureView" /></View>;
}

type LearningLesson = CourseLesson & { key: string; type: string };
type LearningSnapshot = { enrolled: boolean; isCourseManager?: boolean; course: { id: string; title: string; slug: string; accessType: string; instructor?: string; flatLessons?: LearningLesson[] }; progress?: { progressPercent: number; completedLessonKeys: string[]; watchedSecondsByLesson?: Record<string, number> } };

function LessonAssessment({ courseId, lesson, onCompleted }: { courseId: string; lesson: LearningLesson; onCompleted: (action: string) => Promise<void> }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submission, setSubmission] = useState("");
  const [message, setMessage] = useState("");
  const quiz = useQuery({ queryKey: ["lesson-quiz", courseId, lesson.key], enabled: lesson.type === "quiz", queryFn: () => apiFetch<{ questions: { id: string; question: string; options: string[] }[] }>(`/api/courses/${courseId}/quiz?lessonKey=${lesson.key}`, {}, true) });
  const questions = quiz.data?.questions ?? [];
  const submit = useMutation({
    mutationFn: async () => {
      if (lesson.type === "quiz") {
        const result = await apiFetch<{ passed: boolean; score: number }>(`/api/courses/${courseId}/quiz`, { method: "POST", body: JSON.stringify({ lessonKey: lesson.key, answers }) }, true);
        setMessage(`Score: ${result.score}%`);
        if (result.passed) await onCompleted("quiz_passed");
      } else {
        await apiFetch(`/api/courses/${courseId}/assignments`, { method: "POST", body: JSON.stringify({ lessonKey: lesson.key, submission }) }, true);
        await onCompleted("assignment_submitted");
        setMessage("Assignment submitted.");
      }
    }
  });
  return <Card><SectionHeader title={lesson.type === "quiz" ? "Quiz" : "Assignment"} />
    {lesson.type === "quiz" ? quiz.isLoading || quiz.error ? <StateView loading={quiz.isLoading} error={quiz.error?.message} onRetry={() => void quiz.refetch()} /> : questions.map((question) => <View key={question.id} style={{ gap: 8 }}><Text className="text-mr-ink text-[13px] leading-[17px] font-extrabold">{question.question}</Text>{question.options.map((option, index) => <Button key={index} title={option} tone={answers[question.id] === index ? "primary" : "ghost"} onPress={() => setAnswers({ ...answers, [question.id]: index })} />)}</View>) : <Field label="Your assignment response" value={submission} onChangeText={setSubmission} multiline maxLength={5000} />}
    {message ? <Text className="text-mr-muted text-[14px] leading-[21px]">{message}</Text> : null}
    {submit.error ? <Text style={{ color: colors.danger }}>{submit.error.message}</Text> : null}
    <Button title="Submit" loading={submit.isPending} disabled={lesson.type === "quiz" ? !questions.length || questions.some((question) => answers[question.id] === undefined) : submission.trim().length < 20} onPress={() => submit.mutate()} />
  </Card>;
}

export function CoursePlayerScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CoursePlayer">) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const id = route.params.id;
  const key = ["learning", user?.id, id];
  const result = useQuery({ queryKey: key, enabled: Boolean(user), queryFn: () => apiFetch<LearningSnapshot>(`/api/mobile/learning/${encodeURIComponent(id)}`, {}, true) });
  const snapshot = result.data;
  const lessons = snapshot?.course.flatLessons ?? [];
  const [lessonIndex, setLessonIndex] = useState(route.params.lesson ?? 0);
  const [watch, setWatch] = useState({ seconds: 0, duration: 0 });
  const lesson = lessons[lessonIndex];
  const enrolled = Boolean(snapshot?.enrolled || snapshot?.isCourseManager);
  const progress = snapshot?.progress?.progressPercent ?? 0;
  const completed = snapshot?.progress?.completedLessonKeys ?? [];
  const enroll = useMutation({
    mutationFn: () => apiFetch(`/api/courses/${encodeURIComponent(id)}/enroll`, { method: "POST", body: JSON.stringify({}) }, true),
    onSuccess: () => { void client.invalidateQueries({ queryKey: key }); }
  });
  async function updateProgress(action: string) {
    if (!lesson) return;
    const priorWatch = snapshot?.progress?.watchedSecondsByLesson?.[lesson.key] ?? 0;
    await apiFetch(`/api/courses/${encodeURIComponent(id)}/progress`, { method: "POST", body: JSON.stringify({ action, lessonKey: lesson.key, currentLessonKey: lesson.key, ...(lesson.type === "video" ? { watchedSeconds: Math.floor(priorWatch + watch.seconds), duration: watch.duration || undefined } : {}) }) }, true);
    await client.invalidateQueries({ queryKey: key });
  }
  const saveProgress = useMutation({ mutationFn: updateProgress });
  return <Screen contentStyle={s.playerScreen} footer={enrolled && lesson ? <View className="flex-row items-center gap-3">
    <View className="flex-1"><Button title="Previous" icon="chevron-left" tone="ghost" disabled={lessonIndex === 0} onPress={() => { setWatch({ seconds: 0, duration: 0 }); setLessonIndex(lessonIndex - 1); }} /></View>
    <View className="flex-1"><Button title="Next lesson" icon="chevron-right" disabled={lessonIndex >= lessons.length - 1} onPress={() => { setWatch({ seconds: 0, duration: 0 }); setLessonIndex(lessonIndex + 1); }} /></View>
  </View> : undefined}>
    <AppHeader title="Learn" subtitle={snapshot?.course.title} onBack={navigation.goBack} />
    {!user ? <Card><SectionHeader title="Sign in to learn" /><Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /></Card> :
      result.isLoading || result.error || !snapshot ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> :
      !enrolled ? <Card><Text className="text-mr-ink text-[25px] leading-[30px] font-black tracking-[-0.5px]">{snapshot.course.title}</Text><Text className="text-mr-muted text-[14px] leading-[21px]">Enroll to access lessons and save your learning progress.</Text>
        {snapshot.course.accessType === "free" ? <Button title="Enroll for free" loading={enroll.isPending} onPress={() => enroll.mutate()} /> : <Button title="Enrollment and payment" onPress={() => navigation.navigate("CourseCheckout", { id })} />}
        {enroll.error ? <Text style={{ color: colors.danger }}>{enroll.error.message}</Text> : null}
      </Card> : !lesson ? <StateView empty="The curriculum is not available yet." /> : <>
        {lesson.videoUrl ? <LessonVideo key={lesson.key} uri={lesson.videoUrl} title={lesson.title ?? snapshot.course.title} onWatch={(seconds, duration) => setWatch({ seconds, duration })} /> : null}
        <Text className="text-mr-ink text-[26px] leading-[32px] font-black tracking-[-0.35px]">{lesson.title}</Text><Text className="text-mr-muted text-[12px] font-semibold">{snapshot.course.instructor} ? Lesson {lessonIndex + 1} of {lessons.length}</Text>
        <Card><Text className="text-mr-ink text-[12px] font-black">{progress}% complete</Text><View className="h-2 rounded-full bg-mr-surfaceSoft overflow-hidden"><View style={[s.progressFill, { width: `${progress}%` }]} /></View><Text selectable className="text-mr-text text-[13px] leading-[19px]">{lesson.summary}</Text></Card>
        {lesson.type === "quiz" || lesson.type === "assignment" ? <LessonAssessment key={lesson.key} courseId={id} lesson={lesson} onCompleted={updateProgress} /> :
          <Button title={completed.includes(lesson.key) ? "Completed" : "Mark lesson complete"} disabled={completed.includes(lesson.key)} loading={saveProgress.isPending} onPress={() => saveProgress.mutate(lesson.videoUrl ? "watched" : "read")} />}
        {saveProgress.error ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{saveProgress.error.message}</Text> : null}
        {lesson.resources?.length ? <Card><SectionHeader title="Resources" />{lesson.resources.map((resource, index) => <Button key={index} title={resource.title ?? resource.label ?? "Open resource"} icon="download-outline" tone="ghost" disabled={!resource.url || resource.url === "#"} onPress={() => void Linking.openURL(resource.url!)} />)}</Card> : null}
        <SectionHeader title="Curriculum" />
        {lessons.map((item, index) => <Card key={item.key} onPress={() => { setWatch({ seconds: 0, duration: 0 }); setLessonIndex(index); }} style={index === lessonIndex ? s.selectedCard : undefined}><View className="flex-row items-center gap-[11px]"><View className="w-[38px] h-[38px] rounded-[12px] items-center justify-center bg-mr-surfaceSoft"><MaterialCommunityIcons name={completed.includes(item.key) ? "check-circle" : item.videoUrl ? "play" : "file-document-outline"} color={colors.primary} size={20} /></View><View className="flex-1 gap-[3px]"><Text className="text-mr-ink text-[13px] leading-[17px] font-extrabold">{item.title}</Text><Text className="text-mr-muted text-[11px] leading-[16px] font-semibold">{item.durationMinutes ?? 0} min</Text></View><MaterialCommunityIcons name="chevron-right" color={colors.muted} size={21} /></View></Card>)}
      </>}
  </Screen>;
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  heroLogo: { width: 29, height: 29, borderRadius: 9 },
  heroButton: { minHeight: 40, marginTop: 2, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 15, borderRadius: 20, backgroundColor: "white" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  quickCard: { width: "31.5%", minHeight: 100, alignItems: "center", justifyContent: "center", gap: 7, padding: 8, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, shadowColor: "#12336B", shadowOpacity: 0.045, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  quickIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  continueImage: { width: 108, height: 86, borderRadius: 13, backgroundColor: colors.surfaceSoft },
  progressFill: { height: "100%", borderRadius: 5, backgroundColor: colors.primary },
  horizontal: { gap: 10, paddingRight: 14 },
  miniImage: { width: "100%", height: 98, borderRadius: 12, backgroundColor: colors.surfaceSoft },
  playerScreen: { gap: 12 },
  videoView: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000" },
  articleStage: { marginHorizontal: -14, aspectRatio: 16 / 9, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center", gap: 8 },
  descriptionCard: { backgroundColor: "#EEF2F7", borderWidth: 0, shadowOpacity: 0 },
  selectedCard: { borderColor: colors.primary, borderWidth: 1.5 },
  checkoutImage: { width: 76, height: 76, borderRadius: 14, backgroundColor: colors.surfaceSoft },
});
