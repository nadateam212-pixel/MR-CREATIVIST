import { adminCatalogLabels } from "./admin";
import { useState } from "react";
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch, register, verifyRegistration, type CatalogItem } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, Chip, Field, Metric, SearchBar, RemoteImage, Screen, SectionHeader, StateView } from "../components/ui";
import { colors, usePalette, useAppearanceStore, type Palette } from "../theme";
import { withdrawalNetFrw, walletTransferTotalDebitFrw } from "../../../lib/wallet-fees";

import { useLocale, useCopy, type Locale, localeLabels } from "../localization";
import type { RootStackParamList } from "../navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const profileLinks: Array<{ title: string; detail: string; icon: IconName; route: keyof RootStackParamList; color: string; tint: string }> = [
  { title: "My wallet", detail: "Balance, payments and payouts", icon: "wallet-outline", route: "Wallet", color: colors.cyan, tint: "#E3F9FC" },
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
  const colors = usePalette();
  const s = makeStyles(colors);
  return (
    <Card onPress={onPress} label={title} style={s.menuCard}>
      <View style={[s.menuIcon, { backgroundColor: tint }]}><MaterialCommunityIcons name={icon} size={21} color={color} /></View>
      <View className="flex-1 gap-[3px]"><Text className="text-mr-ink text-[16px] font-black">{title}</Text>{detail ? <Text numberOfLines={1} className="text-mr-muted text-[11px] leading-[15px] font-semibold">{detail}</Text> : null}</View>
      {badge ? <View className="min-w-[23px] h-[23px] px-[6px] rounded-[12px] items-center justify-center bg-mr-danger"><Text className="text-white text-[10px] font-black">{badge}</Text></View> : null}
      <MaterialCommunityIcons name="chevron-right" size={21} color={colors.muted} />
    </Card>
  );
}

export function ProfileScreen() {
  const colors = usePalette();
  const s = makeStyles(colors);
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const dashboard = useQuery({ queryKey: ["profile-metrics", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ metrics: Record<string, number> }>("/api/mobile/dashboard", {}, true) });

  if (!user) {
    return (
      <Screen>
        <AppHeader title="My profile" subtitle="Account, wallet and growth" onSearch={() => nav.navigate("Search")} />
        <Card className="items-center py-[26px] gap-[12px]">
          <View className="w-[64px] h-[64px] rounded-[20px] items-center justify-center bg-mr-surfaceSoft"><MaterialCommunityIcons name="account-outline" size={34} color={colors.primary} /></View>
          <Text className="text-mr-ink text-[21px] font-black tracking-[-0.35px]">Your workspace is ready</Text>
          <Text className="text-mr-muted text-center leading-[20px] text-[13px]">Sign in to resume courses, message people, manage listings and view wallet activity.</Text>
          <Button title="Sign in" onPress={() => nav.navigate("Auth", { mode: "login" })} />
          <Button title="Create account" tone="ghost" onPress={() => nav.navigate("Auth", { mode: "register" })} />
          <Button title="Help and information" tone="ghost" onPress={() => nav.navigate("InformationDirectory")} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="My profile" subtitle="Account, earnings and growth" onSearch={() => nav.navigate("Search")} />
      <Card className="p-[16px] gap-[16px]">
        <View className="flex-row items-center gap-[11px]">
          <RemoteImage uri={user.image} accessibilityLabel={user.name} style={s.avatar} />
          <View className="flex-1 gap-[3px]">
            <Text className="text-mr-ink text-[21px] font-black tracking-[-0.35px]">{user.name}</Text>
            <Text className="text-mr-muted text-[11px] leading-[15px] font-semibold">{user.email}</Text>
            <View className="flex-row items-center gap-[4px]"><MaterialCommunityIcons name="account-outline" size={14} color={colors.primary} /><Text className="text-mr-primary text-[10.5px] font-extrabold capitalize">Verified · {user.role}</Text></View>
          </View>
          <MaterialCommunityIcons name="cog-outline" size={22} color={colors.ink} onPress={() => nav.navigate("SupportSettings")} />
        </View>
        <View style={s.profileStats}>
          <View className="flex-1 items-center gap-[2px]"><Text className="text-mr-ink text-[18px] font-black">{dashboard.data?.metrics.courses ?? "?"}</Text><Text className="text-mr-muted text-[10.5px] font-semibold">Courses</Text></View>
          <View style={s.statDivider} />
          <View className="flex-1 items-center gap-[2px]"><Text className="text-mr-ink text-[18px] font-black">{user.validatedRoles.length}</Text><Text className="text-mr-muted text-[10.5px] font-semibold">Roles</Text></View>
          <View style={s.statDivider} />
          <View className="flex-1 items-center gap-[2px]"><Text className="text-mr-ink text-[18px] font-black">{dashboard.data?.metrics.orders ?? "?"}</Text><Text className="text-mr-muted text-[10.5px] font-semibold">Orders</Text></View>
        </View>
      </Card>

      <SectionHeader title="Account" />
      <MenuRow title="Public profile" icon="account-circle-outline" onPress={() => nav.navigate("PublicProfile", { id: user.id })} />
      <MenuRow title="Account mode" detail={user.role} icon="account-switch-outline" onPress={() => nav.navigate("AccountModes")} />
      <MenuRow title="Personal information" detail="Manage your profile" icon="account-edit-outline" onPress={() => nav.navigate("EditProfile")} />
      <MenuRow title="Notifications" icon="bell-outline" onPress={() => nav.navigate("Notifications")} />
      {user.role === "admin" ? <MenuRow title="Admin dashboard" detail="Platform operations and moderation" icon="shield-crown-outline" color={colors.primary} tint="#EAF1FF" onPress={() => nav.navigate("AdminDashboard")} /> : null}
      <SectionHeader title="Your activity" />
      <MenuRow title="Downloads" icon="download-outline" onPress={() => nav.navigate("Downloads")} />
      <MenuRow title="Referrals" icon="link-variant" onPress={() => nav.navigate("Referrals")} />
      <MenuRow title="My purchases" icon="cart-outline" onPress={() => nav.navigate("AccountHistory", { kind: "orders" })} />
      <MenuRow title="My courses" icon="book-open-outline" onPress={() => nav.navigate("AccountHistory", { kind: "enrollments" })} />
      <MenuRow title="Certificates" icon="certificate-outline" onPress={() => nav.navigate("CertificatesWorkbench")} />
      <MenuRow title="Consultations" icon="calendar-outline" onPress={() => nav.navigate("AccountHistory", { kind: "bookings" })} />
      <MenuRow title="Account tools" icon="folder-cog-outline" onPress={() => nav.navigate("WorkspaceDirectory", { role: "dashboard" })} />
      <MenuRow title="My workspace" icon="view-dashboard-outline" onPress={() => nav.navigate("CreatorDashboard")} />
      <SectionHeader title="Tools" />
      {profileLinks.map((item) => <MenuRow key={item.title} {...item} onPress={() => nav.navigate(item.route as "Messages")} badge={item.title === "Messages" ? "" : undefined} />)}
      <Button title="Sign out" icon="logout" tone="danger" onPress={() => void signOut().catch(() => undefined)} />
    </Screen>
  );
}

export function AuthScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Auth">) {
  const colors = usePalette();
  const signIn = useAuthStore((state) => state.signIn);
  const authBusy = useAuthStore((state) => state.busy);
  const authError = useAuthStore((state) => state.error);
  const [mode, setMode] = useState(route.params?.mode ?? "login");
  const [name, setName] = useState("");
  const [referral, setReferral] = useState(route.params?.referral ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      if (mode === "login") {
        const result = await signIn(email, password);
        if (result === "signed-in") navigation.canGoBack() ? navigation.goBack() : navigation.replace("Tabs");
        else if (result === "otp") navigation.navigate("VerifyOtp", { email, purpose: "login" });
      } else {
        const result = await register({ name, email, password, referral: referral.trim() || undefined });
        if (result.pendingVerification) navigation.navigate("VerifyOtp", { email, purpose: "register" });
        else setMessage(result.message);
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <Screen>
    <AppHeader title={mode === "login" ? "Welcome back" : "Create account"} subtitle="Secure MR Creativist access" onBack={navigation.goBack} />
    <Card className="gap-4"><View className="h-16 w-16 rounded-[20px] items-center justify-center bg-mr-surfaceSoft"><MaterialCommunityIcons name="shield-lock-outline" size={32} color={colors.primary} /></View>
      <Text className="text-mr-muted text-base">{mode === "login" ? "Continue learning, working and growing." : "Join creators, learners and businesses."}</Text>
      {mode === "register" ? <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === "login" ? "current-password" : "new-password"} />
      {mode === "register" ? <Field label="Referral code (optional)" value={referral} onChangeText={setReferral} autoCapitalize="characters" /> : null}
      {message || authError ? <Text accessibilityRole="alert" className="text-mr-danger font-semibold">{message || authError}</Text> : null}
      <Button title={mode === "login" ? "Sign in" : "Create account"} onPress={() => void submit()} loading={busy || authBusy} disabled={!email.includes("@") || !password || (mode === "register" && name.trim().length < 2)} />
      <Button title={mode === "login" ? "Create a new account" : "I already have an account"} tone="ghost" onPress={() => { setMode(mode === "login" ? "register" : "login"); setMessage(""); }} />
    </Card>
    {mode === "login" ? <Button title="Forgot password?" tone="ghost" onPress={() => navigation.navigate("RecoverPassword")} /> : null}
  </Screen>;
}

export function VerifyOtpScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "VerifyOtp">) {
  const colors = usePalette();
  const setUser = useAuthStore((state) => state.setUser);
  const [email, setEmail] = useState(route.params?.email ?? "");
  const [code, setCode] = useState("");
  const purpose = route.params?.purpose ?? "register";
  const verify = useMutation({ mutationFn: () => verifyRegistration(email, code, purpose), onSuccess: (user) => { setUser(user); navigation.reset({ index: 0, routes: [{ name: "Tabs" }] }); } });
  return <Screen><AppHeader title="Verify your email" subtitle="One-time security code" onBack={navigation.goBack} />
    <Card className="items-center gap-4"><View className="h-20 w-20 rounded-[24px] bg-mr-surfaceSoft items-center justify-center"><MaterialCommunityIcons name="email-check-outline" size={38} color={colors.primary} /></View>
      <Text className="text-2xl font-black text-center text-mr-ink">Check your inbox</Text>
      <Text className="text-center leading-5 text-mr-muted">Enter the code sent to your email address.</Text>
      <View className="w-full gap-3"><Field label="Email" value={email} onChangeText={setEmail} editable={!route.params?.email} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={12} />
        {verify.error ? <Text accessibilityRole="alert" className="text-mr-danger">{verify.error.message}</Text> : null}
        <Button title="Verify and continue" loading={verify.isPending} disabled={!email.includes("@") || code.length < 4} onPress={() => verify.mutate()} />
        <Button title="Request another code" tone="ghost" onPress={() => navigation.canGoBack() && route.params?.email ? navigation.goBack() : navigation.replace("Auth", { mode: purpose })} />
      </View>
    </Card>
  </Screen>;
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
  const colors = usePalette();
  const nav = useNavigation<Nav>();
  const [selected, setSelected] = useState(aiTools[0]);
  const [prompt, setPrompt] = useState("");
  const [conversationId, setConversationId] = useState<string>();
  const [clientId, setClientId] = useState(() => "mobile-ai-" + Date.now() + "-" + Math.random().toString(36).slice(2));
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string; image?: string }[]>([]);
  const generation = useMutation({
    mutationFn: (text: string) => apiFetch<Record<string, unknown>>(`/api/ai-tools/${selected.path}`, { method: "POST", body: JSON.stringify({ prompt: text, topic: text, content: text, description: text, productName: text, purpose: text, clientId, conversationId }) }, true),
    onSuccess: (data) => {
      if (typeof data.conversationId === "string") setConversationId(data.conversationId);
      const output = data.output ?? data.result ?? data.content ?? data.description ?? data.script ?? data.code;
      const image = typeof data.imageUrl === "string" ? data.imageUrl : undefined;
      setMessages((current) => [...current, { role: "assistant", text: typeof output === "string" ? output : image ? "Generated image" : JSON.stringify(output ?? data, null, 2), image }]);
    }
  });
  function send(text: string) {
    if (text.trim().length < 3 || generation.isPending) return;
    setMessages((current) => [...current, { role: "user", text: text.trim() }]);
    setPrompt(""); generation.mutate(text.trim());
  }
  function newChat() {
    setMessages([]); setConversationId(undefined); setClientId("mobile-ai-" + Date.now() + "-" + Math.random().toString(36).slice(2)); generation.reset();
  }
  return <Screen followContent={messages.length > 0} footer={<View className="gap-2">
    {generation.error ? <Text className="text-mr-danger text-sm">{generation.error.message}</Text> : null}
    <Field label={selected.title} placeholder="Ask or describe what you want to create" value={prompt} onChangeText={setPrompt} maxLength={selected.path === "image" ? 1000 : 2000} />
    <Button title={selected.path === "text" ? "Send" : "Generate"} icon="send-outline" onPress={() => send(prompt)} disabled={prompt.trim().length < 3} loading={generation.isPending} />
  </View>}>
    <AppHeader title="MR Creativist AI" onBack={nav.goBack} right={<Button compact title="New chat" tone="ghost" disabled={generation.isPending} onPress={newChat} />} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{aiTools.map((tool) => <Chip key={tool.path} label={tool.title} selected={selected.path === tool.path} onPress={() => { if (!generation.isPending) { setSelected(tool); newChat(); } }} />)}</ScrollView>
    {messages.length === 0 ? <Card className="items-center gap-4 py-7"><View className="h-20 w-20 rounded-[28px] bg-mr-primary items-center justify-center"><MaterialCommunityIcons name={selected.icon} size={38} color="white" /></View><Text className="text-2xl text-center font-black text-mr-ink">{selected.title}</Text><Text className="text-center text-mr-muted">{selected.detail}</Text>
      {selected.path === "text" ? <View className="w-full gap-2">{["Help me plan a creative project", "Write a professional email", "Explain a topic simply"].map((idea) => <Button key={idea} title={idea} tone="ghost" onPress={() => send(idea)} />)}</View> : null}
    </Card> : messages.map((message, index) => <View key={index} className={message.role === "user" ? "self-end max-w-[86%] rounded-[22px] rounded-br-md bg-mr-primary px-4 py-3" : "self-start w-full max-w-[95%] rounded-[22px] rounded-bl-md border border-mr-border bg-mr-surface p-4 gap-2"}>
      {message.role === "assistant" ? <View className="flex-row items-center gap-2"><MaterialCommunityIcons name="creation" color={colors.primary} size={19} /><Text className="text-xs font-bold text-mr-primary">MR Creativist AI</Text></View> : null}
      {message.image ? <RemoteImage uri={message.image} accessibilityLabel="Generated image" style={{ width: "100%", aspectRatio: 1, borderRadius: 15 }} /> : null}
      <Text selectable className={message.role === "user" ? "text-white text-[15px] leading-6" : "text-mr-text text-[15px] leading-6"}>{message.text}</Text>
    </View>)}
    {generation.isPending ? <View className="self-start rounded-2xl bg-mr-surfaceSoft p-3"><Text className="text-mr-primary font-semibold">Generating...</Text></View> : null}
  </Screen>;
}

type MessageThread = { id: string; name: string; role?: string; profileImage?: string; lastMessage?: { content?: string }; unreadCount?: number };

export function MessagesScreen() {
  const colors = usePalette();
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = useState("");
  const result = useQuery({
    queryKey: ["mobile-messages", user?.id, search],
    enabled: Boolean(user),
    queryFn: () => apiFetch<{ contacts: MessageThread[] }>(`/api/mobile/messages?q=${encodeURIComponent(search.trim())}`, {}, true)
  });
  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title="Messages" subtitle="Conversations and contacts" onBack={nav.goBack} />
      {!user ? <ProtectedCard nav={nav} /> : <>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Find people or messages" />
        {result.isLoading || result.error || !result.data?.contacts?.length ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} empty="No contacts found." onRetry={() => void result.refetch()} /> :
          result.data.contacts.map((contact) => <Card key={contact.id} onPress={() => nav.navigate("Conversation", { userId: contact.id, name: contact.name })} className="flex-row items-center gap-3 p-3">
            {contact.profileImage ? <RemoteImage uri={contact.profileImage} accessibilityLabel={contact.name} style={{ width: 52, height: 52, borderRadius: 26 }} /> : <View className="h-[52px] w-[52px] rounded-full bg-mr-surfaceSoft items-center justify-center"><Text className="text-xl font-black text-mr-primary">{contact.name?.slice(0,1).toUpperCase()}</Text></View>}
            <View className="flex-1 gap-1"><Text className="text-[16px] font-extrabold text-mr-ink" numberOfLines={1}>{contact.name}</Text><Text className="text-sm text-mr-muted" numberOfLines={1}>{contact.lastMessage?.content ?? contact.role ?? "Start a conversation"}</Text></View>
            {contact.unreadCount ? <View className="rounded-full bg-mr-primary min-w-6 h-6 px-1 items-center justify-center"><Text className="text-white text-xs font-black">{contact.unreadCount}</Text></View> : <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />}
          </Card>)}
      </>}
    </Screen>
  );
}

type WalletPayload = { available?: number; pending?: number; balance?: number; pendingBalance?: number; currency?: string; transactions?: Array<{ id?: string; _id?: string; type?: string; description?: string; amount?: number; status?: string }> };

export function WalletScreen() {
  const colors = usePalette();
  const s = makeStyles(colors);
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["mobile-wallet"], enabled: Boolean(user), queryFn: () => apiFetch<WalletPayload>("/api/mobile/wallet", {}, true) });
  const data = result.data;
  const [action, setAction] = useState<"deposit" | "withdraw" | "transfer" | null>(null);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [phone, setPhone] = useState("");
  const client = useQueryClient();
  const operation = useMutation({
    mutationFn: () => apiFetch("/api/mobile/wallet", { method: "POST", body: JSON.stringify({ action, amount: Number(amount), currency: "FRW", mobilePhone: phone, recipientEmail: recipient, paymentMethod: "intouch_mtn_momo" }) }, true),
    onSuccess: () => {
      setAction(null); setAmount(""); setRecipient(""); setPhone("");
      void client.invalidateQueries({ queryKey: ["mobile-wallet"] });
      Alert.alert("Request submitted", "Check your transaction history for the verified status.");
    }
  });
  const amountValid = Number.isInteger(Number(amount)) && Number(amount) > 0;
  const paymentDetail = !amountValid ? "" : action === "withdraw" ? `Estimated received: FRW ${withdrawalNetFrw(Number(amount)).toLocaleString()}` : action === "transfer" ? `Total debit including fee: FRW ${walletTransferTotalDebitFrw(Number(amount)).toLocaleString()}` : `Deposit: FRW ${Number(amount).toLocaleString()}`;

  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title="Wallet" subtitle="Balances, payments and payouts" onBack={nav.goBack} />
      {!user ? <ProtectedCard nav={nav} /> : result.isLoading || result.error || !data ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : (
        <>
          <LinearGradient colors={[colors.navy, colors.primary, colors.secondary]} style={s.balance}><Text className="text-[#DCE8FF] font-bold text-[12px]">Available balance</Text><Text className="text-white text-[30px] font-black">{data.currency ?? "FRW"} {Number(data.available ?? data.balance ?? 0).toLocaleString()}</Text><Text className="text-[#DCE8FF] text-[12px]">Pending: {data.currency ?? "FRW"} {Number(data.pending ?? data.pendingBalance ?? 0).toLocaleString()}</Text></LinearGradient>
          <View className="flex-row justify-between gap-[7px]">{(["deposit", "withdraw", "transfer"] as const).map((item) => <Chip key={item} label={item[0].toUpperCase() + item.slice(1)} selected={action === item} onPress={() => { setAction(item); operation.reset(); }} />)}</View>
          {action ? <Card><SectionHeader title={action === "deposit" ? "Deposit funds" : action === "withdraw" ? "Withdraw funds" : "Transfer funds"} />
            <Field label="Amount in FRW" value={amount} onChangeText={setAmount} keyboardType="number-pad" editable={!operation.isPending} />
            {action === "transfer" ? <Field label="Recipient email" autoCapitalize="none" keyboardType="email-address" value={recipient} onChangeText={setRecipient} editable={!operation.isPending} /> : <Field label="MTN Mobile Money number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} editable={!operation.isPending} />}
            {amountValid ? <Text className="text-mr-muted text-[11px] leading-[15px] font-semibold">{paymentDetail}</Text> : null}
            {operation.error ? <Text accessibilityRole="alert" className="text-mr-danger font-semibold leading-[19px]">{operation.error.message}</Text> : null}
            <Button title="Review and submit" disabled={!amountValid || !(action === "transfer" ? recipient.includes("@") : phone.trim()) || (action === "withdraw" && withdrawalNetFrw(Number(amount)) <= 0)} loading={operation.isPending} onPress={() => Alert.alert("Confirm transaction", paymentDetail, [{ text: "Cancel", style: "cancel" }, { text: "Submit", onPress: () => operation.mutate() }])} />
          </Card> : null}
          <SectionHeader title="Transactions" />
          {data.transactions?.length ? data.transactions.map((tx) => <Card key={String(tx.id ?? tx._id)} style={s.menuCard}><View style={[s.menuIcon, { backgroundColor: Number(tx.amount) >= 0 ? "#E5F8F0" : colors.surfaceSoft }]}><MaterialCommunityIcons name={Number(tx.amount) >= 0 ? "arrow-down-left" : "arrow-up-right"} size={21} color={Number(tx.amount) >= 0 ? colors.success : colors.navy} /></View><View className="flex-1 gap-[3px]"><Text className="text-mr-ink text-[14px] font-black">{tx.description ?? tx.type ?? "Transaction"}</Text><Text className="text-mr-muted text-[11px] leading-[15px] font-semibold">{tx.status ?? "pending"}</Text></View><Text style={[s.amount, Number(tx.amount) >= 0 && s.positive]}>{Number(tx.amount) >= 0 ? "+" : ""}{Number(tx.amount ?? 0).toLocaleString()}</Text></Card>) : <StateView empty="No wallet activity yet." />}
        </>
      )}
    </Screen>
  );
}

function ProtectedCard({ nav }: { nav: Nav }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  return <Card className="items-center py-[26px] gap-[12px]"><View className="w-[64px] h-[64px] rounded-[20px] items-center justify-center bg-mr-surfaceSoft"><MaterialCommunityIcons name="lock-outline" size={32} color={colors.primary} /></View><Text className="text-mr-ink text-[21px] font-black tracking-[-0.35px]">Sign in required</Text><Text className="text-mr-muted text-center leading-[20px] text-[13px]">This workspace is protected.</Text><Button title="Sign in" onPress={() => nav.navigate("Auth", { mode: "login" })} /></Card>;
}

function Dashboard({ admin = false }: { admin?: boolean }) {
  const colors = usePalette();
  const s = makeStyles(colors);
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
          <LinearGradient colors={[colors.navy, colors.primary]} style={s.dashboardHero}><Text className="text-[#CFE0FF] text-[10px] font-black tracking-[1.1px]">{admin ? "PLATFORM CONTROL" : "YOUR WORKSPACE"}</Text><Text className="text-white text-[24px] leading-[29px] font-black">{admin ? "Run the platform from anywhere." : `Welcome back, ${user.name.split(" ")[0]}.`}</Text><Text className="text-[#E8F0FF] text-[12px] leading-[18px]">{admin ? "Users, reviews, transactions and content in one mobile dashboard." : "Create, publish, learn and track your growth."}</Text></LinearGradient>
          <View className="flex-row flex-wrap gap-[9px]"><Metric label="Courses" value={String(metrics.courses ?? 0)} icon="book-open-page-variant-outline" /><Metric label="Products" value={String(metrics.products ?? 0)} icon="package-variant" /><Metric label="Orders" value={String(metrics.orders ?? 0)} icon="cart-outline" /><Metric label="Messages" value={String(metrics.messages ?? 0)} icon="message-outline" /></View>
          {!admin ? <><SectionHeader title="Publication status" /><View className="flex-row flex-wrap gap-2">{[["Published", "published"], ["Drafts", "drafts"], ["In review", "review"], ["Archived", "archived"]].map(([label, key]) => <Metric key={key} label={label} value={String(metrics[key] ?? 0)} icon="file-document-outline" />)}</View><Button title="Earnings and referrals" tone="ghost" onPress={() => nav.navigate("Referrals", { earnings: true })} /></> : null}
          <SectionHeader title="Workspaces" />
          <MenuRow title="Freelancer Studio" detail="Services, portfolio and earnings" icon="palette-outline" onPress={() => nav.navigate("FreelancerStudio")} />
          <MenuRow title="Consultant Studio" detail="Services, sessions and schedule" icon="account-tie-outline" onPress={() => nav.navigate("ConsultantStudio")} />
          <MenuRow title="Job postings" detail="Publish and manage opportunities" icon="briefcase-outline" onPress={() => nav.navigate("JobsStudio")} />
          <MenuRow title="Seller Studio" detail="Listings, inventory, orders and payouts" icon="storefront-outline" color={colors.orange} tint="#FFF2E2" onPress={() => nav.navigate("SellerStudio")} />
          <MenuRow title="Instructor Studio" detail="Courses, curriculum, students and certificates" icon="school-outline" color={colors.primary} tint="#EAF1FF" onPress={() => nav.navigate("InstructorStudio")} />
          {admin ? <><MenuRow title="Manage home offers" icon="image-multiple-outline" onPress={() => nav.navigate("AdminOffers")} />{(Object.keys(adminCatalogLabels) as (keyof typeof adminCatalogLabels)[]).map((resource) => <MenuRow key={resource} title={adminCatalogLabels[resource]} icon="view-list-outline" onPress={() => nav.navigate("AdminCatalog", { resource })} />)}<MenuRow title="Payments and finance" icon="wallet-outline" onPress={() => nav.navigate("AdminFinance")} /><MenuRow title="Platform earnings" icon="chart-line" onPress={() => nav.navigate("AdminFinance", { earnings: true })} /><MenuRow title="Messages" icon="message-outline" onPress={() => nav.navigate("Messages")} /><MenuRow title="Admin tools" icon="shield-outline" onPress={() => nav.navigate("WorkspaceDirectory", { role: "admin" })} /><MenuRow title="Moderation queue" detail={`${String(metrics.pendingReview ?? 0)} items waiting for review`} icon="clipboard-check-outline" color={colors.purple} tint="#F0EBFF" onPress={() => nav.navigate("Workspace", { path: "/admin/moderation" })} /><MenuRow title="Platform users" detail={`${String(metrics.users ?? 0)} registered accounts`} icon="account-group-outline" color={colors.success} tint="#E5F8F0" onPress={() => nav.navigate("Workspace", { path: "/admin/users" })} /></> : null}
        </>
      )}
    </Screen>
  );
}

export const CreatorDashboardScreen = () => <Dashboard />;
export const AdminDashboardScreen = () => <Dashboard admin />;

function Studio({ kind }: { kind: "seller" | "instructor" }) {
  const colors = usePalette();
  const s = makeStyles(colors);
  const nav = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["mobile-studio", kind], enabled: Boolean(user), queryFn: () => apiFetch<{ items?: CatalogItem[]; metrics?: Record<string, number> }>(`/api/mobile/studio/${kind}`, {}, true) });
  const items = result.data?.items ?? [];
  return (
    <Screen refreshControl={<RefreshControl refreshing={result.isRefetching} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}>
      <AppHeader title={kind === "seller" ? "Seller Studio" : "Instructor Studio"} subtitle={kind === "seller" ? "Products, orders and earnings" : "Courses, students and learning"} onBack={nav.goBack} />
      {!user ? <ProtectedCard nav={nav} /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error instanceof Error ? result.error.message : null} onRetry={() => void result.refetch()} /> : (
        <>
          <View className="flex-row flex-wrap gap-[9px]"><Metric label={kind === "seller" ? "Listings" : "Courses"} value={String(result.data?.metrics?.items ?? items.length)} icon={kind === "seller" ? "package-variant" : "book-open-page-variant-outline"} /><Metric label={kind === "seller" ? "Orders" : "Students"} value={String(result.data?.metrics?.people ?? 0)} icon="account-group-outline" /><Metric label="Earnings" value="?" icon="cash-multiple" /></View>
          <Button title={kind === "seller" ? "Create new product" : "Create new course"} icon="plus" onPress={() => nav.navigate(kind === "seller" ? "ProductEditor" : "CourseEditor", {})} />
          {kind === "seller" ? <MenuRow title="Business listings" icon="storefront-outline" onPress={() => nav.navigate("ShopsStudio")} /> : null}
          {kind === "instructor" ? <MenuRow title="Resources and uploads" icon="file-upload-outline" onPress={() => nav.navigate("Uploads")} /> : null}
          <MenuRow title={kind === "seller" ? "Seller tools" : "Instructor tools"} icon="folder-cog-outline" onPress={() => nav.navigate("WorkspaceDirectory", { role: kind })} />
          <SectionHeader title={kind === "seller" ? "Your products" : "Your courses"} />
          {items.length ? items.map((item) => <Card key={String(item.id ?? item.slug)} onPress={() => nav.navigate(kind === "seller" ? "ProductEditor" : "CourseEditor", { id: String(item.id ?? item._id ?? item.slug) })} className="min-h-[82px] flex-row items-center p-[10px]"><RemoteImage uri={String(item.image ?? item.images?.[0] ?? "")} accessibilityLabel={String(item.name ?? item.title)} style={s.itemImage} /><View className="flex-1 gap-[3px]"><Text className="text-mr-ink text-[14px] font-black">{String(item.name ?? item.title)}</Text><Text className="text-mr-muted text-[11px] leading-[15px] font-semibold">{String(item.status ?? "draft")} · {String(item.category ?? "Uncategorized")}</Text></View><View className="w-[36px] h-[36px] rounded-[11px] items-center justify-center bg-mr-surfaceSoft"><MaterialCommunityIcons name="pencil-outline" size={19} color={colors.primary} /></View></Card>) : <StateView empty={kind === "seller" ? "No products yet. Create your first listing." : "No courses yet. Create your first course."} />}
        </>
      )}
    </Screen>
  );
}

export const SellerStudioScreen = () => <Studio kind="seller" />;
export const InstructorStudioScreen = () => <Studio kind="instructor" />;

export function SupportSettingsScreen() {
  const colors = usePalette();
  const s = makeStyles(colors);
  const nav = useNavigation<Nav>();
  const locale = useLocale((state) => state.locale);
  const setLocale = useLocale((state) => state.setLocale);
  const copy = useCopy();
  const appearance = useAppearanceStore((state) => state.appearance);
  const setAppearance = useAppearanceStore((state) => state.setAppearance);
  return (
    <Screen>
      <AppHeader title={copy.settings} subtitle="Support, privacy and preferences" onBack={nav.goBack} />
      <Card className="bg-mr-surfaceSoft"><View className="flex-row items-center gap-4"><View className="h-14 w-14 items-center justify-center rounded-[18px] bg-mr-primary"><MaterialCommunityIcons name="cog-outline" size={28} color="white" /></View><View className="flex-1"><Text className="text-lg font-black text-mr-ink">Your preferences</Text><Text className="text-sm text-mr-muted mt-1">Personalize your MR Creativist experience.</Text></View></View></Card>
      <SectionHeader title="Help" />
      <MenuRow title="AI support assistant" icon="robot-outline" onPress={() => nav.navigate("SupportAgent")} />
      <MenuRow title="Help center & FAQ" icon="help-circle-outline" onPress={() => nav.navigate("InformationDirectory")} />
      <MenuRow title="Support tickets" icon="ticket-confirmation-outline" onPress={() => nav.navigate("Workspace", { path: "/dashboard/support" })} />
      <MenuRow title="Contact MR Creativist" icon="email-outline" onPress={() => nav.navigate("Contact")} />
      <SectionHeader title="Preferences" />
      <Card><SectionHeader title={copy.language} /><View className="flex-row flex-wrap gap-[8px]">{(Object.keys(localeLabels) as Locale[]).map((item) => <Chip key={item} label={localeLabels[item]} selected={locale === item} onPress={() => setLocale(item)} />)}</View></Card>
      <Card><SectionHeader title={copy.appearance} /><View className="flex-row flex-wrap gap-[8px]">{(["system", "light", "dark"] as const).map((item) => <Chip key={item} label={item} selected={appearance === item} onPress={() => setAppearance(item)} />)}</View></Card>
      <MenuRow title="Notifications" icon="bell-outline" onPress={() => nav.navigate("Notifications")} />
      <SectionHeader title="Privacy & security" />
      <MenuRow title="Password and active devices" icon="shield-lock-outline" onPress={() => nav.navigate("Security")} />
      {["Privacy", "Terms", "Refund policy"].map((item) => <MenuRow key={item} title={item} icon="shield-lock-outline" onPress={() => nav.navigate("Information", { path: `/${item.toLowerCase().replaceAll(" ", "-")}` })} />)}
    </Screen>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  avatar: { width: 68, height: 68, borderRadius: 22, backgroundColor: colors.surfaceSoft },
  profileStats: { minHeight: 62, flexDirection: "row", alignItems: "center", justifyContent: "space-around", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 12 },
  statDivider: { width: StyleSheet.hairlineWidth, height: 34, backgroundColor: colors.border },
  menuCard: { minHeight: 66, flexDirection: "row", alignItems: "center", padding: 11, gap: 11, shadowOpacity: 0.035 },
  menuIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  aiPromptIcon: { width: 48, height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  balance: { borderRadius: 22, padding: 22, gap: 7 },
  amount: { color: colors.ink, fontWeight: "900", fontSize: 12 },
  positive: { color: colors.success },
  dashboardHero: { minHeight: 156, borderRadius: 22, padding: 19, justifyContent: "center", gap: 7 },
  itemImage: { width: 60, height: 60, borderRadius: 13, backgroundColor: colors.surfaceSoft },
  setting: { minHeight: 64, flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }
});
