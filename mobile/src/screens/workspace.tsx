import { useEffect, useState } from "react";
import { Alert, Linking, RefreshControl, Share, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as SecureStore from "../storage";
import { API_URL, apiFetch, collection, type CatalogItem, type MobileUser } from "../api/client";
import { useCopy, useLocale, localeLabels, type Locale } from "../localization";
import { useAuthStore } from "../auth/store";
import { usePalette, useAppearanceStore, type Palette } from "../theme";
import { AppHeader, Button, Card, Chip, Field, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import { pickAndUpload } from "./editors";
import type { RootStackParamList } from "../navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Message = { id: string; senderId: string; content: string; createdAt?: string; attachments?: { label: string; url: string }[] };
type Notice = { id: string; title: string; body: string; createdAt?: string; readAt?: string; metadata?: { senderId?: string } };
type Profile = { name: string; email: string; phone: string; location: string; bio: string; profileImage?: string };

function SignInRequired() {
  const nav = useNavigation<Nav>();
  return <Card><SectionHeader title="Sign in required" /><Button title="Sign in" onPress={() => nav.navigate("Auth", { mode: "login" })} /></Card>;
}

export function ConversationScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Conversation">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const [draft, setDraft] = useState("");
  const { userId, name } = route.params;
  const key = ["conversation", user?.id, userId];
  const thread = useQuery({
    queryKey: key, enabled: Boolean(user),
    queryFn: () => apiFetch<{ items: Message[] }>(`/api/mobile/messages?userId=${encodeURIComponent(userId)}`, {}, true),
    refetchInterval: 15000
  });
  const send = useMutation({
    mutationFn: (content: string) => apiFetch<Message>("/api/mobile/messages", { method: "POST", body: JSON.stringify({ receiverId: userId, content }) }, true),
    onSuccess: () => {
      setDraft("");
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ["mobile-messages"] });
    }
  });
  return <Screen followContent footer={user ? <View className="gap-2"><Field label="Message" value={draft} onChangeText={setDraft} maxLength={5000} editable={!send.isPending} />
      {send.error ? <Text accessibilityRole="alert" className="text-mr-danger text-[14px]">{send.error.message}</Text> : null}
      <Button title="Send message" icon="send-outline" disabled={!draft.trim() || user.id === userId} loading={send.isPending} onPress={() => send.mutate(draft.trim())} /></View> : undefined} refreshControl={<RefreshControl refreshing={thread.isRefetching} onRefresh={() => void thread.refetch()} />}>
    <AppHeader title={name || "Conversation"} subtitle="Private messages" onBack={navigation.goBack} right={<Button title="Profile" compact tone="ghost" onPress={() => navigation.navigate("PublicProfile", { id: userId })} />} />
    {!user ? <SignInRequired /> : <>
      {thread.isLoading || thread.error ? <StateView loading={thread.isLoading} error={thread.error?.message} onRetry={() => void thread.refetch()} /> :
        thread.data?.items.length ? thread.data.items.map((message) => <View key={message.id} style={[s.bubble, message.senderId === user.id && s.ownBubble]}>
          <Text selectable className={message.senderId === user.id ? "text-[15px] leading-[22px] text-white" : "text-[15px] leading-[22px] text-mr-text"}>{message.content}</Text>
          {message.attachments?.map((attachment) => <Button key={attachment.url} title={attachment.label} tone="ghost" onPress={() => void Linking.openURL(attachment.url)} />)}
          {message.createdAt ? <Text className={message.senderId === user.id ? "text-[11px] text-[#E0EBFF]" : "text-[11px] text-mr-muted"}>{new Date(message.createdAt).toLocaleString()}</Text> : null}
        </View>) : <StateView empty="Start the conversation." />}
    </>}
  </Screen>;
}

export function NotificationsScreen() {
  const nav = useNavigation<Nav>();
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["notifications", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ items: Notice[] }>("/api/notifications", {}, true) });
  return <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} />}>
    <AppHeader title="Notifications" onBack={nav.goBack} />
    {!user ? <SignInRequired /> : result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="You're all caught up." onRetry={() => void result.refetch()} /> :
      result.data.items.map((item) => <Card key={item.id} onPress={item.metadata?.senderId ? () => nav.navigate("Conversation", { userId: item.metadata!.senderId! }) : undefined}>
        <View className="flex-row items-center gap-[12px]"><MaterialCommunityIcons name={item.readAt ? "bell-outline" : "bell-badge-outline"} color={colors.primary} size={24} /><Text className="text-[16px] font-extrabold text-mr-ink shrink">{item.title}</Text></View>
        <Text className="text-[15px] leading-[22px] text-mr-text">{item.body}</Text>{item.createdAt ? <Text className="text-[12px] text-mr-muted">{new Date(item.createdAt).toLocaleString()}</Text> : null}
      </Card>)}
  </Screen>;
}

export function EditProfileScreen() {
  const nav = useNavigation<Nav>();
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const client = useQueryClient();
  const [form, setForm] = useState<Profile | null>(null);
  const [uploading, setUploading] = useState(false);
  const result = useQuery({ queryKey: ["edit-profile", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<Profile>("/api/profile", {}, true) });
  useEffect(() => { if (result.data) setForm(result.data); }, [result.data]);
  const save = useMutation({
    mutationFn: (profile: Profile) => apiFetch<Profile>("/api/profile", { method: "PATCH", body: JSON.stringify(profile) }, true),
    onSuccess: (profile) => {
      if (user) setUser({ ...user, name: profile.name, image: profile.profileImage });
      void client.invalidateQueries({ queryKey: ["edit-profile"] });
      nav.goBack();
    }
  });
  return <Screen><AppHeader title="Personal information" onBack={nav.goBack} />
    {!user ? <SignInRequired /> : !form || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <Card>
      <RemoteImage uri={form.profileImage} style={s.avatar} accessibilityLabel={form.name} />
      <Button title="Choose profile photo" icon="image-plus-outline" tone="ghost" loading={uploading} onPress={() => { setUploading(true); void pickAndUpload("freelancer", user.id).then((url) => { if (url) setForm((current) => current ? { ...current, profileImage: url } : current); }).catch((error: Error) => Alert.alert("Upload failed", error.message)).finally(() => setUploading(false)); }} />
      <Field label="Full name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
      <Field label="Email" value={form.email} editable={false} />
      <Field label="Phone" value={form.phone} keyboardType="phone-pad" onChangeText={(phone) => setForm({ ...form, phone })} />
      <Field label="Location" value={form.location} onChangeText={(location) => setForm({ ...form, location })} />
      <Field label="Bio" value={form.bio} multiline onChangeText={(bio) => setForm({ ...form, bio })} />
      {save.error ? <Text className="text-mr-danger text-[14px]">{save.error.message}</Text> : null}
      <Button title="Save changes" loading={save.isPending} disabled={form.name.trim().length < 2 || uploading} onPress={() => save.mutate(form)} />
    </Card>}
  </Screen>;
}

type AccountMode = { role: string; label: string; active: boolean; available: boolean; reason: string };
export function AccountModesScreen() {
  const nav = useNavigation<Nav>();
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const client = useQueryClient();
  const result = useQuery({ queryKey: ["account-modes", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ activeRole: string; isAdmin: boolean; roles: AccountMode[] }>("/api/account/roles", {}, true) });
  const change = useMutation({
    mutationFn: async (role: string) => {
      await apiFetch("/api/account/roles", { method: "PATCH", body: JSON.stringify({ role }) }, true);
      return apiFetch<{ user: MobileUser }>("/api/mobile/auth/me", {}, true);
    },
    onSuccess: (payload) => {
      setUser(payload.user);
      void client.invalidateQueries({ queryKey: ["account-modes"] });
      nav.goBack();
    }
  });
  return <Screen><AppHeader title="Account mode" onBack={nav.goBack} />
    {!user ? <SignInRequired /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> :
      result.data?.isAdmin ? <Card><SectionHeader title="Administrator" /><Button title="Open dashboard" onPress={() => nav.navigate("AdminDashboard")} /></Card> :
      result.data?.roles.map((role) => <Card key={role.role}><View className="flex-row items-center gap-[12px]"><Text className="text-[16px] font-extrabold text-mr-ink shrink">{role.label}</Text>{role.active ? <Chip label="Active" selected /> : null}</View><Text className="text-[15px] leading-[22px] text-mr-text">{role.reason}</Text>{!role.active ? <Button title="Switch account mode" disabled={!role.available || change.isPending} onPress={() => change.mutate(role.role)} /> : null}{["instructor", "seller", "freelancer", "consultant"].includes(role.role) ? <Button title="Account verification" compact tone="ghost" onPress={() => nav.navigate("RoleApplication", { role: role.role })} /> : null}</Card>)}
    {change.error ? <Text className="text-mr-danger text-[14px]">{change.error.message}</Text> : null}
  </Screen>;
}

type HistoryItem = { _id?: string; id?: string; courseId?: string; course?: { title: string; slug: string; image?: string }; status?: string; progressPercent?: number; createdAt?: string; total?: number; currency?: string; clientName?: string; sessionType?: string; scheduledFor?: string; courseTitle?: string; code?: string; certificateCode?: string; verificationCode?: string; reference?: string; orderNumber?: string };
const historyTitles = { orders: "My purchases", enrollments: "My courses", bookings: "Consultations", certificates: "Certificates" };
export function AccountHistoryScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "AccountHistory">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const kind = route.params.kind;
  const result = useQuery({ queryKey: ["account-history", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<Record<keyof typeof historyTitles, HistoryItem[]>>("/api/mobile/account", {}, true) });
  const items = result.data?.[kind] ?? [];
  return <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} />}><AppHeader title={historyTitles[kind]} onBack={navigation.goBack} />
    {!user ? <SignInRequired /> : result.isLoading || result.error || !items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty={`No ${historyTitles[kind].toLowerCase()} yet.`} onRetry={() => void result.refetch()} /> : items.map((item) => {
      const code = item.verificationCode ?? item.code ?? item.certificateCode;
      return <Card key={String(item.id ?? item._id ?? item.courseId ?? code)}><View className="flex-row items-center gap-[12px]">
        {item.course?.image ? <RemoteImage uri={item.course.image} accessibilityLabel={item.course.title} style={s.thumb} /> : <MaterialCommunityIcons name={kind === "certificates" ? "certificate-outline" : kind === "orders" ? "receipt-text-outline" : "calendar-outline"} size={30} color={colors.primary} />}
        <View className="flex-1 gap-[5px]"><Text className="text-[16px] font-extrabold text-mr-ink shrink">{item.course?.title ?? item.courseTitle ?? item.sessionType ?? item.orderNumber ?? item.reference ?? "Order"}</Text><Text className="text-[12px] text-mr-muted">{item.status ?? ""} {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ""}</Text>
        {item.total !== undefined ? <Text className="text-[20px] font-extrabold text-mr-primary">{item.currency ?? "FRW"} {item.total.toLocaleString()}</Text> : null}
        {item.progressPercent !== undefined ? <Text className="text-[15px] leading-[22px] text-mr-text">{item.progressPercent}% complete</Text> : null}
        {item.scheduledFor ? <Text className="text-[15px] leading-[22px] text-mr-text">{new Date(item.scheduledFor).toLocaleString()}</Text> : null}</View></View>
        {kind === "orders" && (item.id || item._id) ? <Button title="Order details" tone="ghost" onPress={() => navigation.navigate("OrderDetail", { id: String(item.id ?? item._id) })} /> : null}
        {kind === "enrollments" && item.courseId ? <Button title="Open course" onPress={() => navigation.navigate("CoursePlayer", { id: item.courseId! })} /> : null}
        {kind === "certificates" && code ? <Button title="Verify certificate" tone="ghost" onPress={() => navigation.navigate("CertificateVerify", { code })} /> : null}
      </Card>;
    })}
  </Screen>;
}

type DiscoveryKind = "gigs" | "services" | "articles";
const discovery = {
  gigs: { title: "Creative services", endpoint: "/api/gigs", detail: "GigDetail", icon: "palette-outline" },
  services: { title: "Consulting", endpoint: "/api/consulting", detail: "ServiceDetail", icon: "account-tie-outline" },
  articles: { title: "Articles", endpoint: "/api/posts", detail: "ArticleDetail", icon: "newspaper-variant-outline" }
} as const;
function titleFor(item: CatalogItem) { return String(item.serviceTitle ?? item.title ?? item.name ?? "Untitled"); }
function DiscoveryList({ kind }: { kind: DiscoveryKind }) {
  const nav = useNavigation<Nav>();
  const colors = usePalette();
  const s = styles(colors);
  const [q, setQ] = useState("");
  const spec = discovery[kind];
  const result = useQuery({ queryKey: [kind, q], queryFn: () => collection(`${spec.endpoint}?limit=30&q=${encodeURIComponent(q.trim())}`) });
  const items = result.data ?? [];
  return <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} />}><AppHeader title={spec.title} onBack={nav.goBack} />
    <SearchBar value={q} onChangeText={setQ} placeholder={`Search ${spec.title.toLowerCase()}`} />
    {result.isLoading || result.error || !items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No results found." onRetry={() => void result.refetch()} /> : items.map((item) => <Card key={String(item.id ?? item.slug)} onPress={() => nav.navigate(spec.detail, { id: String(item.id ?? item.slug) })}>
      <View className="flex-row items-center gap-[12px]"><RemoteImage uri={item.image} accessibilityLabel={titleFor(item)} style={s.thumb} />
        <View className="flex-1 gap-[5px]"><Text className="text-[16px] font-extrabold text-mr-ink shrink">{titleFor(item)}</Text><Text className="text-[12px] text-mr-muted">{String(item.ownerName ?? item.authorName ?? item.name ?? item.category ?? "")}</Text>
          <Text numberOfLines={2} className="text-[15px] leading-[22px] text-mr-text">{String(item.rate ?? item.price ?? item.excerpt ?? item.description ?? "")}</Text></View><MaterialCommunityIcons name="chevron-right" color={colors.muted} size={22} /></View>
    </Card>)}
  </Screen>;
}

function DiscoveryDetail({ id, kind }: { id: string; kind: DiscoveryKind }) {
  const nav = useNavigation<Nav>();
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const [note, setNote] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const spec = discovery[kind];
  const result = useQuery({ queryKey: [kind, id], queryFn: () => apiFetch<CatalogItem>(`${spec.endpoint}/${encodeURIComponent(id)}`) });
  const item = result.data;
  const request = useMutation({
    mutationFn: () => apiFetch<{ receiverId: string }>("/api/gigs/request", { method: "POST", body: JSON.stringify({ ownerId: item?.ownerId, ownerName: item?.ownerName, gigSlug: item?.slug, gigTitle: item?.title, gigPrice: item?.price === undefined ? undefined : String(item.price), requesterNote: note.trim() }) }, true),
    onSuccess: (payload) => nav.navigate("Conversation", { userId: payload.receiverId, name: String(item?.ownerName ?? "Creator") })
  });
  const book = useMutation({
    mutationFn: () => apiFetch<{ message: string }>("/api/consulting/bookings", { method: "POST", body: JSON.stringify({ serviceId: id, clientName: user?.name, clientEmail: user?.email, sessionType, scheduledFor: new Date(scheduledFor).toISOString(), notes: note.trim() }) }, true),
    onSuccess: () => { setNote(""); setScheduledFor(""); Alert.alert("Booking submitted", "Your request has been saved."); }
  });
  return <Screen><AppHeader title={spec.title} onBack={nav.goBack} />
    {result.isLoading || result.error || !item ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <RemoteImage uri={item.image} accessibilityLabel={titleFor(item)} style={s.cover} />
      <Text className="text-[30px] leading-[35px] font-extrabold text-mr-ink">{titleFor(item)}</Text>
      <Text className="text-[12px] text-mr-muted">{String(item.ownerName ?? item.authorName ?? item.name ?? "")}</Text>
      {item.rate || item.price ? <Text className="text-[20px] font-extrabold text-mr-primary">{String(item.rate ?? item.price)}</Text> : null}
      <Card><Text selectable className="text-[15px] leading-[22px] text-mr-text">{String(item.content ?? item.description ?? item.excerpt ?? "")}</Text></Card>
      {kind === "gigs" ? <Card><SectionHeader title="Request this service" /><Field label="Tell the creator what you need" multiline value={note} maxLength={1200} onChangeText={setNote} />
        {request.error ? <Text className="text-mr-danger text-[14px]">{request.error.message}</Text> : null}
        <Button title="Send request" loading={request.isPending} disabled={!item.ownerId || item.ownerId === user?.id} onPress={() => user ? request.mutate() : nav.navigate("Auth", { mode: "login" })} /></Card> : null}
      {kind === "services" ? <Button title="Message consultant" onPress={() => user ? nav.navigate("Conversation", { userId: String(item.expertId), name: String(item.name) }) : nav.navigate("Auth", { mode: "login" })} disabled={!item.expertId} /> : null}
      {kind === "services" ? <Card><SectionHeader title="Request a consultation" />
        {Array.isArray(item.sessionTypes) && item.sessionTypes.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{item.sessionTypes.map((type) => { const label = typeof type === "object" && type !== null && "label" in type ? String(type.label) : String(type); return <Chip key={label} label={label} selected={sessionType === label} onPress={() => setSessionType(label)} />; })}</View> : <Field label="Session type" value={sessionType} onChangeText={setSessionType} />}
        <Field label="Requested date and time (YYYY-MM-DD HH:mm)" value={scheduledFor} onChangeText={setScheduledFor} />
        <Field label="Notes" multiline value={note} onChangeText={setNote} maxLength={2000} />
        {book.error ? <Text className="text-mr-danger text-[14px]">{book.error.message}</Text> : null}
        <Button title="Request booking" loading={book.isPending} disabled={!sessionType.trim() || !Number.isFinite(Date.parse(scheduledFor)) || Date.parse(scheduledFor) <= Date.now()} onPress={() => user ? Alert.alert("Submit booking request", `${sessionType} ? ${scheduledFor}`, [{ text: "Cancel", style: "cancel" }, { text: "Submit", onPress: () => book.mutate() }]) : nav.navigate("Auth", { mode: "login" })} />
      </Card> : null}
      {kind === "articles" ? <Button title="Read on website" tone="ghost" onPress={() => void Linking.openURL(`https://mrcreativist.ca/blog/${item.slug ?? id}`)} /> : null}
      <Button title="Share" icon="share-variant-outline" tone="ghost" onPress={() => void Share.share({ message: titleFor(item) })} />
    </>}
  </Screen>;
}
export const GigsScreen = () => <DiscoveryList kind="gigs" />;
export const ServicesScreen = () => <DiscoveryList kind="services" />;
export const ArticlesScreen = () => <DiscoveryList kind="articles" />;
export const GigDetailScreen = ({ route }: NativeStackScreenProps<RootStackParamList, "GigDetail">) => <DiscoveryDetail kind="gigs" id={route.params.id} />;
export const ServiceDetailScreen = ({ route }: NativeStackScreenProps<RootStackParamList, "ServiceDetail">) => <DiscoveryDetail kind="services" id={route.params.id} />;
export const ArticleDetailScreen = ({ route }: NativeStackScreenProps<RootStackParamList, "ArticleDetail">) => <DiscoveryDetail kind="articles" id={route.params.id} />;

export const onboardingKey = "mrcreativist.onboarded";
export function WelcomeScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Welcome">) {
  const colors = usePalette();
  const copy = useCopy();
  const { height } = useWindowDimensions();
  const compact = height < 700;
  const [step, setStep] = useState(0);
  const locale = useLocale((state) => state.locale);
  const setLocale = useLocale((state) => state.setLocale);
  const slides = [
    { title: copy.welcome, description: copy.welcomeDescription, icon: "creation" },
    { title: "Learn. Create. Grow.", description: "Build your skills, discover courses, publish your work and connect with clients.", icon: "school-outline" },
    { title: "Your creative world awaits.", description: "Find projects, shop creator products and manage your work in one place.", icon: "rocket-launch-outline" }
  ] as const;
  const slide = slides[step];
  async function enter(mode?: "login" | "register") {
    await SecureStore.setItemAsync(onboardingKey, "yes").catch(() => undefined);
    if (mode) navigation.reset({ index: 1, routes: [{ name: "Tabs" }, { name: "Auth", params: { mode } }] });
    else navigation.replace("Tabs");
  }
  return <Screen scroll={false} contentClassName="gap-2">
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-2">
        <Image source={require("../../assets/icon.png")} style={{ width: 34, height: 34, borderRadius: 10 }} />
        <Text className="text-sm font-black text-mr-ink">MR Creativist</Text>
      </View>
      {step > 0 ? <Button title="Back" compact tone="ghost" onPress={() => setStep(step - 1)} /> : <Text className="text-xs font-bold text-mr-muted">1 / 3</Text>}
    </View>
    <View className="flex-1 min-h-0 overflow-hidden rounded-[28px] bg-mr-surfaceSoft items-center justify-center">
      {step === 0 ? <Image source={require("../../assets/mr-creativist-mobile-hero-v2.png")} style={{ width: "100%", height: "100%" }} contentFit="contain" /> :
        <View className="items-center justify-center gap-3">
          <View className="h-24 w-24 rounded-[32px] bg-mr-primary items-center justify-center"><MaterialCommunityIcons name={slide.icon} size={48} color="white" /></View>
          <Text className="text-sm font-black text-mr-primary">{step === 1 ? "Learn & create" : "Work & connect"}</Text>
        </View>}
    </View>
    <View className="flex-row items-center justify-center gap-2 py-1">
      {slides.map((_, index) => <View key={index} className={index === step ? "h-2 w-8 rounded-full bg-mr-primary" : "h-2 w-2 rounded-full bg-mr-border"} />)}
    </View>
    <Text accessibilityRole="header" className={compact ? "text-[24px] leading-[28px] font-black text-mr-ink" : "text-[32px] leading-[37px] font-black text-mr-ink"}>{slide.title}</Text>
    <Text className="text-sm leading-5 text-mr-muted">{slide.description}</Text>
    {step === 0 ? <View className="flex-row flex-wrap gap-1">{(Object.keys(localeLabels) as Locale[]).map((item) => <Chip key={item} label={localeLabels[item]} selected={locale === item} onPress={() => setLocale(item)} />)}</View> : null}
    {step < 2 ? <Button title="Continue" icon="arrow-right" onPress={() => setStep(step + 1)} /> : <View className="gap-2">
      <Button title={copy.createAccount} onPress={() => void enter("register")} />
      <Button title={copy.signIn} tone="ghost" onPress={() => void enter("login")} />
      <Button title={copy.explore} compact tone="ghost" onPress={() => void enter()} />
    </View>}
  </Screen>;
}

export function MediaViewerScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "MediaViewer">) {
  const colors = usePalette();
  const source = route.params.uri.startsWith("/") ? API_URL + route.params.uri : route.params.uri;
  return <Screen scroll={false} contentStyle={{ justifyContent: "center" }}><AppHeader title={route.params.title ?? "Media"} onBack={navigation.goBack} />
    <Image source={{ uri: source }} contentFit="contain" style={{ flex: 1, width: "100%", backgroundColor: colors.background }} accessibilityLabel={route.params.title ?? "Portfolio image"} />
    <Button title="Share image link" icon="share-variant-outline" tone="ghost" onPress={() => void Share.share({ message: source })} />
  </Screen>;
}
const styles = (colors: Palette) => StyleSheet.create({
  bubble: { alignSelf: "flex-start", maxWidth: "88%", borderRadius: 18, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, padding: 13, gap: 6 },
  ownBubble: { alignSelf: "flex-end", backgroundColor: colors.primary, borderColor: colors.primary, borderBottomRightRadius: 5 },
  avatar: { width: 82, height: 82, alignSelf: "center", borderRadius: 41 },
  thumb: { width: 84, height: 84, borderRadius: 12 },
  cover: { width: "100%", aspectRatio: 1.65, borderRadius: 22, backgroundColor: colors.surfaceSoft },
});
