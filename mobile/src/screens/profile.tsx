import { useState } from "react";
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch, register, verifyRegistration, type CatalogItem } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, Chip, Field, Metric, RemoteImage, Screen, SectionHeader, StateView } from "../components/ui";
import { colors } from "../theme";
import type { RootStackParamList } from "../navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const profileLinks: Array<{ title: string; detail: string; icon: IconName; route: keyof RootStackParamList; color: string; tint: string }> = [
  { title: "My wallet", detail: "Balance, payments and payouts", icon: "wallet-outline", route: "Wallet", color: colors.cyan, tint: "#E3F9FC" },
  { title: "My purchases", detail: "Orders and downloads", icon: "cart-outline", route: "CreatorDashboard", color: colors.orange, tint: "#FFF2E2" },
  { title: "My listings", detail: "Products, services and courses", icon: "view-grid-outline", route: "CreatorDashboard", color: colors.purple, tint: "#F0EBFF" },
  { title: "Messages", detail: "Conversations and replies", icon: "message-text-outline", route: "Messages", color: colors.primary, tint: "#EAF1FF" },
  { title: "MR Creativist AI", detail: "Create, assist and automate", icon: "creation-outline", route: "AIStudio", color: colors.pink, tint: "#FFE9F1" },
  { title: "Help & settings", detail: "Support, privacy and preferences", icon: "cog-outline", route: "SupportSettings", color: colors.success, tint: "#E5F8F0" }
];

function MenuRow({ title, detail, icon, color = colors.primary, tint = colors.surfaceSoft, onPress, badge }: {
  title: string;
  detail?: string;
  icon: IconName;
  color?: string;
  tint?: string;
  onPress: () => void;
  badge?: string;
}) {
  return (
    <Card onPress={onPress} label={title} style={s.menuCard}>
      <View style={[s.menuIcon, { backgroundColor: tint }]}><MaterialCommunityIcons name={icon} size={21} color={color} /></View>
      <View style={s.fill}><Text style={s.menuTitle}>{title}</Text>{detail ? <Text numberOfLines={1} style={s.muted}>{detail}</Text> : null}</View>
      {badge ? <View style={s.badge}><Text style={s.badgeText}>{badge}</Text></View> : null}
      <MaterialCommunityIcons name="chevron-right" size={21} color={colors.muted} />
    </Card>
  );
}

export function ProfileScreen() {
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);

  if (!user) {
    return (
      <Screen>
        <AppHeader title="My profile" subtitle="Account, wallet and growth" onSearch={() => nav.navigate("Search")} />
        <Card style={s.signInCard}>
          <View style={s.largeIcon}><MaterialCommunityIcons name="account-outline" size={34} color={colors.primary} /></View>
          <Text style={s.title}>Your workspace is ready</Text>
          <Text style={s.centerMuted}>Sign in to resume courses, message people, manage listings and view wallet activity.</Text>
          <Button title="Sign in" onPress={() => nav.navigate("Auth", { mode: "login" })} />
          <Button title="Create account" tone="ghost" onPress={() => nav.navigate("Auth", { mode: "register" })} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="My profile" subtitle="Account, earnings and growth" onSearch={() => nav.navigate("Search")} />
      <Card style={s.profileCard}>
        <View style={s.row}>
          <RemoteImage uri={user.image} accessibilityLabel={user.name} style={s.avatar} />
          <View style={s.fill}>
            <Text style={s.title}>{user.name}</Text>
            <Text style={s.muted}>{user.email}</Text>
            <View style={s.verified}><MaterialCommunityIcons name="check-decagram" size={14} color={colors.primary} /><Text style={s.verifiedText}>Verified · {user.role}</Text></View>
          </View>
          <MaterialCommunityIcons name="cog-outline" size={22} color={colors.navy} onPress={() => nav.navigate("SupportSettings")} />
        </View>
        <View style={s.profileStats}>
          <View style={s.profileStat}><Text style={s.profileStatValue}>0</Text><Text style={s.profileStatLabel}>Courses</Text></View>
          <View style={s.statDivider} />
          <View style={s.profileStat}><Text style={s.profileStatValue}>{user.validatedRoles.length}</Text><Text style={s.profileStatLabel}>Roles</Text></View>
          <View style={s.statDivider} />
          <View style={s.profileStat}><Text style={s.profileStatValue}>0</Text><Text style={s.profileStatLabel}>Orders</Text></View>
        </View>
      </Card>

      {user.role === "admin" ? <MenuRow title="Admin dashboard" detail="Platform operations and moderation" icon="shield-crown-outline" color={colors.primary} tint="#EAF1FF" onPress={() => nav.navigate("AdminDashboard")} /> : null}
      {profileLinks.map((item) => <MenuRow key={item.title} {...item} onPress={() => nav.navigate(item.route as "Messages")} badge={item.title === "Messages" ? "" : undefined} />)}
      <Button title="Sign out" icon="logout" tone="danger" onPress={() => void signOut()} />
    </Screen>
  );
}

export function AuthScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Auth">) {
  const signIn = useAuthStore((state) => state.signIn);
  const setUser = useAuthStore((state) => state.setUser);
  const authBusy = useAuthStore((state) => state.busy);
  const authError = useAuthStore((state) => state.error);
  const [mode, setMode] = useState(route.params?.mode ?? "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      if (pending) {
        const nextUser = await verifyRegistration(email, code);
        setUser(nextUser);
        navigation.replace("Tabs");
        return;
      }
      if (mode === "login") {
        if (await signIn(email, password)) navigation.replace("Tabs");
        return;
      }
      const result = await register({ name, email, password });
      setPending(result.pendingVerification);
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppHeader title={pending ? "Verify email" : mode === "login" ? "Welcome back" : "Create account"} subtitle="Secure MR Creativist access" onBack={navigation.goBack} />
      <Card style={s.authCard}>
        <View style={s.largeIcon}><MaterialCommunityIcons name="shield-lock-outline" size={32} color={colors.primary} /></View>
        <Text style={s.authIntro}>{mode === "login" ? "Continue learning, working and growing." : "Join creators, learners and businesses."}</Text>
        {mode === "register" && !pending ? <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" /> : null}
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" editable={!pending} />
        {pending ? <Field label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" /> : <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === "login" ? "current-password" : "new-password"} />}
        {message || authError ? <Text accessibilityRole="alert" style={s.notice}>{message || authError}</Text> : null}
        <Button title={pending ? "Verify & continue" : mode === "login" ? "Sign in" : "Create account"} onPress={() => void submit()} loading={busy || authBusy} />
        <Button title={mode === "login" ? "Create a new account" : "I already have an account"} tone="ghost" onPress={() => { setMode(mode === "login" ? "register" : "login"); setPending(false); setMessage(""); }} />
      </Card>
      <Text style={s.centerMuted}>Your sign-in tokens stay protected in the device Keychain or Keystore.</Text>
    </Screen>
  );
}

const aiTools: Array<{ title: string; detail: string; path: string; icon: IconName; color: string; tint: string }> = [
  { title: "AI Chat", detail: "Plan, solve and create faster", path: "text", icon: "message-processing-outline", color: colors.purple, tint: "#F0EBFF" },
  { title: "Image Generator", detail: "Create visuals from your ideas", path: "image", icon: "image-multiple-outline", color: colors.primary, tint: "#EAF1FF" },
  { title: "Code Assistant", detail: "Build, improve and debug code", path: "code", icon: "code-tags", color: colors.cyan, tint: "#E3F9FC" },
  { title: "Course Outline", detail: "Structure a complete course", path: "course", icon: "school-outline", color: colors.success, tint: "#E5F8F0" },
  { title: "Document Assistant", detail: "Summarize and rewrite content", path: "blog", icon: "file-document-outline", color: colors.orange, tint: "#FFF2E2" },
  { title: "Social Content", detail: "Create posts that connect", path: "social", icon: "share-variant-outline", color: colors.pink, tint: "#FFE9F1" },
  { title: "SEO Assistant", detail: "Improve reach and discovery", path: "seo", icon: "chart-box-outline", color: colors.primary, tint: "#EAF1FF" },
  { title: "Email Writer", detail: "Write clear professional email", path: "email", icon: "email-outline", color: colors.cyan, tint: "#E3F9FC" },
  { title: "Product Description", detail: "Turn features into benefits", path: "product", icon: "shopping-outline", color: colors.orange, tint: "#FFF2E2" },
  { title: "Video Script", detail: "Create scripts people finish", path: "video", icon: "video-outline", color: colors.purple, tint: "#F0EBFF" }
];

export function AIStudioScreen() {
  const nav = useNavigation<Nav>();
  const [selected, setSelected] = useState(aiTools[0]);
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState("");
  const generation = useMutation({
    mutationFn: () => apiFetch<Record<string, unknown>>(`/api/ai-tools/${selected.path}`, { method: "POST", body: JSON.stringify({ prompt, topic: prompt, content: prompt, description: prompt, productName: prompt, purpose: prompt }) }, true),
    onSuccess: (data) => setOutput(String(data.result ?? data.content ?? data.description ?? data.script ?? data.code ?? JSON.stringify(data, null, 2)))
  });

  return (
    <Screen>
      <AppHeader title="MR Creativist AI" subtitle="Create. Assist. Analyze." onBack={nav.goBack} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{["Create", "Assist", "Analyze", "More"].map((item, index) => <Chip key={item} label={item} selected={index === 0} />)}</ScrollView>
      <Text style={s.aiIntro}>Powerful AI tools for your creativity, productivity and business.</Text>
      <View style={s.aiList}>
        {aiTools.map((item) => <MenuRow key={item.title} title={item.title} detail={item.detail} icon={item.icon} color={item.color} tint={item.tint} onPress={() => { setSelected(item); setOutput(""); }} />)}
      </View>
      <Card style={s.authCard}>
        <View style={s.row}><View style={[s.aiPromptIcon, { backgroundColor: selected.color }]}><MaterialCommunityIcons name={selected.icon} size={24} color="white" /></View><View style={s.fill}><Text style={s.title}>{selected.title}</Text><Text style={s.muted}>{selected.detail}</Text></View></View>
        <Field label="What should AI create?" value={prompt} onChangeText={setPrompt} multiline placeholder="Describe the result you want…" />
        <Button title="Generate" icon="creation-outline" onPress={() => generation.mutate()} loading={generation.isPending} disabled={prompt.trim().length < 3} />
        {generation.error ? <Text style={s.notice}>{generation.error.message}</Text> : null}
      </Card>
      {output ? <Card><SectionHeader title="Result" /><Text selectable style={s.output}>{output}</Text><Button title="Create another" tone="ghost" onPress={() => setOutput("")} /></Card> : null}
    </Screen>
  );
}

type MessageThread = { id?: string; _id?: string; subject?: string; title?: string; lastMessage?: string; unreadCount?: number };

export function MessagesScreen() {
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["mobile-messages"], enabled: Boolean(user), queryFn: () => apiFetch<{ items?: MessageThread[] }>("/api/mobile/messages", {}, true) });
  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title="Messages" subtitle="Conversations and unread replies" onBack={nav.goBack} />
      {!user ? <ProtectedCard nav={nav} /> : result.isLoading || result.error || !result.data?.items?.length ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} empty="No conversations yet." onRetry={() => void result.refetch()} /> : result.data.items.map((thread) => <MenuRow key={String(thread.id ?? thread._id)} title={thread.subject ?? thread.title ?? "Conversation"} detail={thread.lastMessage ?? "Open conversation"} icon="message-text-outline" onPress={() => undefined} badge={thread.unreadCount ? String(thread.unreadCount) : undefined} />)}
    </Screen>
  );
}

type WalletPayload = { available?: number; pending?: number; balance?: number; pendingBalance?: number; currency?: string; transactions?: Array<{ id?: string; _id?: string; type?: string; description?: string; amount?: number; status?: string }> };

export function WalletScreen() {
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["mobile-wallet"], enabled: Boolean(user), queryFn: () => apiFetch<WalletPayload>("/api/mobile/wallet", {}, true) });
  const data = result.data;
  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title="Wallet" subtitle="Balances, payments and payouts" onBack={nav.goBack} />
      {!user ? <ProtectedCard nav={nav} /> : result.isLoading || result.error || !data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : (
        <>
          <LinearGradient colors={[colors.navy, colors.primary, colors.secondary]} style={s.balance}><Text style={s.balanceLabel}>Available balance</Text><Text style={s.balanceValue}>{data.currency ?? "FRW"} {Number(data.available ?? data.balance ?? 0).toLocaleString()}</Text><Text style={s.balancePending}>Pending: {data.currency ?? "FRW"} {Number(data.pending ?? data.pendingBalance ?? 0).toLocaleString()}</Text></LinearGradient>
          <View style={s.walletActions}>{[["Deposit", "plus"], ["Withdraw", "arrow-up"], ["Transfer", "swap-horizontal"], ["Request", "arrow-down"]].map(([action, icon]) => <View key={action} style={s.walletAction}><View style={s.walletActionIcon}><MaterialCommunityIcons name={icon as IconName} size={20} color={colors.primary} /></View><Text style={s.walletActionText} onPress={() => Alert.alert(action, `${action} will be completed through the secure server workflow.`)}>{action}</Text></View>)}</View>
          <SectionHeader title="Transactions" />
          {data.transactions?.length ? data.transactions.map((tx) => <Card key={String(tx.id ?? tx._id)} style={s.menuCard}><View style={[s.menuIcon, { backgroundColor: Number(tx.amount) >= 0 ? "#E5F8F0" : colors.surfaceSoft }]}><MaterialCommunityIcons name={Number(tx.amount) >= 0 ? "arrow-down-left" : "arrow-up-right"} size={21} color={Number(tx.amount) >= 0 ? colors.success : colors.navy} /></View><View style={s.fill}><Text style={s.menuTitle}>{tx.description ?? tx.type ?? "Transaction"}</Text><Text style={s.muted}>{tx.status ?? "pending"}</Text></View><Text style={[s.amount, Number(tx.amount) >= 0 && s.positive]}>{Number(tx.amount) >= 0 ? "+" : ""}{Number(tx.amount ?? 0).toLocaleString()}</Text></Card>) : <StateView empty="No wallet activity yet." />}
        </>
      )}
    </Screen>
  );
}

function ProtectedCard({ nav }: { nav: Nav }) {
  return <Card style={s.signInCard}><View style={s.largeIcon}><MaterialCommunityIcons name="lock-outline" size={32} color={colors.primary} /></View><Text style={s.title}>Sign in required</Text><Text style={s.centerMuted}>This workspace is protected.</Text><Button title="Sign in" onPress={() => nav.navigate("Auth", { mode: "login" })} /></Card>;
}

function Dashboard({ admin = false }: { admin?: boolean }) {
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: [admin ? "mobile-admin-dashboard" : "mobile-dashboard"], enabled: Boolean(user), queryFn: () => apiFetch<{ metrics?: Record<string, number>; recent?: CatalogItem[] }>(admin ? "/api/mobile/admin/dashboard" : "/api/mobile/dashboard", {}, true) });
  if (!user) return <Screen><AppHeader title={admin ? "Admin dashboard" : "Creator dashboard"} onBack={nav.goBack} /><ProtectedCard nav={nav} /></Screen>;
  const metrics = result.data?.metrics ?? {};
  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title={admin ? "Admin dashboard" : "Creator dashboard"} subtitle={admin ? "Platform operations" : "Your work, learning and earnings"} onBack={nav.goBack} />
      {result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : (
        <>
          <LinearGradient colors={[colors.navy, colors.primary]} style={s.dashboardHero}><Text style={s.dashboardEyebrow}>{admin ? "PLATFORM CONTROL" : "YOUR WORKSPACE"}</Text><Text style={s.dashboardTitle}>{admin ? "Run the platform from anywhere." : `Welcome back, ${user.name.split(" ")[0]}.`}</Text><Text style={s.dashboardText}>{admin ? "Users, reviews, transactions and content in one mobile dashboard." : "Create, publish, learn and track your growth."}</Text></LinearGradient>
          <View style={s.metrics}><Metric label="Courses" value={String(metrics.courses ?? 0)} icon="book-open-page-variant-outline" /><Metric label="Products" value={String(metrics.products ?? 0)} icon="package-variant" /><Metric label="Orders" value={String(metrics.orders ?? 0)} icon="cart-outline" /><Metric label="Messages" value={String(metrics.messages ?? 0)} icon="message-outline" /></View>
          <SectionHeader title="Workspaces" />
          <MenuRow title="Seller Studio" detail="Listings, inventory, orders and payouts" icon="storefront-outline" color={colors.orange} tint="#FFF2E2" onPress={() => nav.navigate("SellerStudio")} />
          <MenuRow title="Instructor Studio" detail="Courses, curriculum, students and certificates" icon="school-outline" color={colors.primary} tint="#EAF1FF" onPress={() => nav.navigate("InstructorStudio")} />
          {admin ? <><MenuRow title="Moderation queue" detail={`${String(metrics.pendingReview ?? 0)} items waiting for review`} icon="clipboard-check-outline" color={colors.purple} tint="#F0EBFF" onPress={() => undefined} /><MenuRow title="Platform users" detail={`${String(metrics.users ?? 0)} registered accounts`} icon="account-group-outline" color={colors.success} tint="#E5F8F0" onPress={() => undefined} /></> : null}
        </>
      )}
    </Screen>
  );
}

export const CreatorDashboardScreen = () => <Dashboard />;
export const AdminDashboardScreen = () => <Dashboard admin />;

function Studio({ kind }: { kind: "seller" | "instructor" }) {
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["mobile-studio", kind], enabled: Boolean(user), queryFn: () => apiFetch<{ items?: CatalogItem[]; metrics?: Record<string, number> }>(`/api/mobile/studio/${kind}`, {}, true) });
  const items = result.data?.items ?? [];
  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title={kind === "seller" ? "Seller Studio" : "Instructor Studio"} subtitle={kind === "seller" ? "Products, orders and earnings" : "Courses, students and learning"} onBack={nav.goBack} />
      {!user ? <ProtectedCard nav={nav} /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : (
        <>
          <View style={s.metrics}><Metric label={kind === "seller" ? "Listings" : "Courses"} value={String(result.data?.metrics?.items ?? items.length)} icon={kind === "seller" ? "package-variant" : "book-open-page-variant-outline"} /><Metric label={kind === "seller" ? "Orders" : "Students"} value={String(result.data?.metrics?.people ?? 0)} icon="account-group-outline" /><Metric label="Earnings" value={String(result.data?.metrics?.earnings ?? 0)} icon="cash-multiple" /></View>
          <Button title={kind === "seller" ? "Create new product" : "Create new course"} icon="plus" onPress={() => nav.navigate(kind === "seller" ? "ProductEditor" : "CourseEditor", {})} />
          <SectionHeader title={kind === "seller" ? "Your products" : "Your courses"} />
          {items.length ? items.map((item) => <Card key={String(item.id ?? item.slug)} onPress={() => nav.navigate(kind === "seller" ? "ProductEditor" : "CourseEditor", { id: String(item.id ?? item._id ?? item.slug) })} style={s.studioItem}><RemoteImage uri={String(item.image ?? item.images?.[0] ?? "")} accessibilityLabel={String(item.name ?? item.title)} style={s.itemImage} /><View style={s.fill}><Text style={s.menuTitle}>{String(item.name ?? item.title)}</Text><Text style={s.muted}>{String(item.status ?? "draft")} · {String(item.category ?? "Uncategorized")}</Text></View><View style={s.editIcon}><MaterialCommunityIcons name="pencil-outline" size={19} color={colors.primary} /></View></Card>) : <StateView empty={kind === "seller" ? "No products yet. Create your first listing." : "No courses yet. Create your first course."} />}
        </>
      )}
    </Screen>
  );
}

export const SellerStudioScreen = () => <Studio kind="seller" />;
export const InstructorStudioScreen = () => <Studio kind="instructor" />;

export function SupportSettingsScreen() {
  const nav = useNavigation<Nav>();
  const [notifications, setNotifications] = useState(true);
  const [dark, setDark] = useState(false);
  const [currency, setCurrency] = useState("FRW");
  return (
    <Screen>
      <AppHeader title="Help & settings" subtitle="Support, privacy and preferences" onBack={nav.goBack} />
      <SectionHeader title="Help" />
      {[ ["AI support", "robot-outline"], ["Help center & FAQ", "help-circle-outline"], ["Create support ticket", "ticket-confirmation-outline"], ["Contact MR Creativist", "email-outline"] ].map(([label, icon]) => <MenuRow key={label} title={label} icon={icon as IconName} onPress={() => void Linking.openURL(label.includes("Contact") ? "mailto:iriza.online@gmail.com" : "https://mrcreativist.ca/support")} />)}
      <SectionHeader title="Preferences" />
      <Card><SettingRow title="Notifications" detail="Messages, payments and learning" value={notifications} onChange={setNotifications} /><SettingRow title="Dark mode" detail="Follow your visual preference" value={dark} onChange={setDark} /></Card>
      <Card><Text style={s.fieldLabel}>Preferred currency</Text><View style={s.wrap}>{["FRW", "USD"].map((item) => <Chip key={item} label={item} selected={currency === item} onPress={() => setCurrency(item)} />)}</View></Card>
      <SectionHeader title="Privacy & security" />
      {["Active sessions", "Export my data", "Delete account request", "Privacy policy", "Terms", "Refund policy"].map((item) => <MenuRow key={item} title={item} icon="shield-lock-outline" onPress={() => void Linking.openURL(`https://mrcreativist.ca/${item.toLowerCase().replaceAll(" ", "-")}`)} />)}
    </Screen>
  );
}

function SettingRow({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={s.setting}><View style={s.fill}><Text style={s.menuTitle}>{title}</Text><Text style={s.muted}>{detail}</Text></View><Switch value={value} onValueChange={onChange} trackColor={{ false: "#CBD4E3", true: colors.secondary }} /></View>;
}

const s = StyleSheet.create({
  signInCard: { alignItems: "center", paddingVertical: 26, gap: 12 },
  authCard: { gap: 14 },
  authIntro: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  largeIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
  title: { color: colors.navy, fontSize: 21, fontWeight: "900", letterSpacing: -0.35 },
  centerMuted: { color: colors.muted, textAlign: "center", lineHeight: 20, fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", gap: 11 },
  fill: { flex: 1, gap: 3 },
  profileCard: { padding: 16, gap: 16 },
  avatar: { width: 68, height: 68, borderRadius: 22, backgroundColor: colors.surfaceSoft },
  verified: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedText: { color: colors.primary, fontSize: 10.5, fontWeight: "800", textTransform: "capitalize" },
  profileStats: { minHeight: 62, flexDirection: "row", alignItems: "center", justifyContent: "space-around", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 12 },
  profileStat: { flex: 1, alignItems: "center", gap: 2 },
  profileStatValue: { color: colors.navy, fontSize: 18, fontWeight: "900" },
  profileStatLabel: { color: colors.muted, fontSize: 10.5, fontWeight: "600" },
  statDivider: { width: StyleSheet.hairlineWidth, height: 34, backgroundColor: colors.border },
  menuCard: { minHeight: 66, flexDirection: "row", alignItems: "center", padding: 11, gap: 11, shadowOpacity: 0.035 },
  menuIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  menuTitle: { color: colors.navy, fontSize: 14, fontWeight: "900" },
  muted: { color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: "600" },
  badge: { minWidth: 23, height: 23, paddingHorizontal: 6, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.danger },
  badgeText: { color: "white", fontSize: 10, fontWeight: "900" },
  notice: { color: colors.danger, fontWeight: "600", lineHeight: 19 },
  chips: { gap: 7, paddingRight: 14 },
  aiIntro: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center", paddingHorizontal: 20 },
  aiList: { gap: 9 },
  aiPromptIcon: { width: 48, height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  output: { color: colors.text, fontSize: 14, lineHeight: 22 },
  balance: { borderRadius: 22, padding: 22, gap: 7 },
  balanceLabel: { color: "#DCE8FF", fontWeight: "700", fontSize: 12 },
  balanceValue: { color: "white", fontSize: 30, fontWeight: "900" },
  balancePending: { color: "#DCE8FF", fontSize: 12 },
  walletActions: { flexDirection: "row", justifyContent: "space-between", gap: 7 },
  walletAction: { flex: 1, alignItems: "center", gap: 6 },
  walletActionIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  walletActionText: { color: colors.navy, fontSize: 10.5, fontWeight: "800" },
  amount: { color: colors.navy, fontWeight: "900", fontSize: 12 },
  positive: { color: colors.success },
  dashboardHero: { minHeight: 156, borderRadius: 22, padding: 19, justifyContent: "center", gap: 7 },
  dashboardEyebrow: { color: "#CFE0FF", fontSize: 10, fontWeight: "900", letterSpacing: 1.1 },
  dashboardTitle: { color: "white", fontSize: 24, lineHeight: 29, fontWeight: "900" },
  dashboardText: { color: "#E8F0FF", fontSize: 12, lineHeight: 18 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  studioItem: { minHeight: 82, flexDirection: "row", alignItems: "center", padding: 10 },
  itemImage: { width: 60, height: 60, borderRadius: 13, backgroundColor: colors.surfaceSoft },
  editIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
  fieldLabel: { color: colors.navy, fontWeight: "900", fontSize: 13 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  setting: { minHeight: 64, flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }
});
