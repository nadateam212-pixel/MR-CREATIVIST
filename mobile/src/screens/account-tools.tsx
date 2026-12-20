import { useState } from "react";
import { Alert, Linking, Share, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../auth/store";
import { API_URL, apiFetch } from "../api/client";
import { AppHeader, Button, Card, Chip, Metric, Screen, SectionHeader, StateView } from "../components/ui";
import type { RootStackParamList } from "../navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;
const urlFor = (url: string) => url.startsWith("/") ? API_URL + url : url;

export function DownloadsScreen() {
  const user = useAuthStore((state) => state.user);
  const navigation = useNavigation<Nav>();
  const result = useQuery({
    queryKey: ["downloads", user?.id],
    queryFn: () => apiFetch<{ resources: { title: string; url: string; type?: string; courseTitle: string; courseSlug: string }[]; certificates: { courseTitle: string; verificationCode: string; template?: string; status?: string }[]; purchases: { name: string; slug: string; orderId: string; status: string }[] }>("/api/mobile/downloads", {}, true),
    enabled: Boolean(user)
  });
  const [section, setSection] = useState<"Certificates" | "Resources" | "Purchases">("Resources");
  const data = result.data;
  return <Screen>
    <AppHeader title="Downloads" subtitle="Your resources and credentials" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : result.isLoading || result.error || !data ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <View className="flex-row flex-wrap gap-3"><Metric label="Course files" value={String(data.resources.length)} icon="file-document-outline" /><Metric label="Certificates" value={String(data.certificates.length)} icon="certificate-outline" /></View>
      <View className="flex-row flex-wrap gap-2">{(["Resources", "Certificates", "Purchases"] as const).map((item) => <Chip key={item} label={item} selected={item === section} onPress={() => setSection(item)} />)}</View>
      {section === "Resources" ? data.resources.length ? data.resources.map((item, index) => <Card key={`${item.url}-${index}`}><Text className="font-bold text-mr-primary">{item.type ?? "Course file"}</Text><Text className="text-base font-extrabold text-mr-ink">{item.title}</Text><Text className="text-sm text-mr-muted">{item.courseTitle}</Text><Button title="Open file" icon="download-outline" tone="ghost" onPress={() => void Linking.openURL(urlFor(item.url))} /></Card>) : <StateView empty="No enrolled course files yet." /> : null}
      {section === "Certificates" ? data.certificates.length ? data.certificates.map((item) => <Card key={item.verificationCode}><Text className="font-extrabold text-mr-ink">{item.courseTitle}</Text><Text selectable className="text-sm text-mr-muted">{item.verificationCode}</Text><Button title="Open certificate" icon="certificate-outline" onPress={() => navigation.navigate("CertificateVerify", { code: item.verificationCode })} /><Button title="Download PDF" icon="download-outline" tone="ghost" onPress={() => void Linking.openURL(`${API_URL}/api/certificates/pdf?code=${encodeURIComponent(item.verificationCode)}&layout=academic-v3&download=1`)} /></Card>) : <StateView empty="No certificates issued yet." /> : null}
      {section === "Purchases" ? data.purchases.length ? data.purchases.map((item, index) => <Card key={`${item.orderId}-${index}`}><Text className="font-extrabold text-mr-ink">{item.name}</Text><Text className="text-sm text-mr-muted">{item.status}</Text><Button title="View order" tone="ghost" onPress={() => navigation.navigate("OrderDetail", { id: item.orderId })} /></Card>) : <StateView empty="No paid purchases yet." /> : null}
    </>}
  </Screen>;
}

export function ReferralsScreen({ route }: NativeStackScreenProps<RootStackParamList, "Referrals">) {
  const user = useAuthStore((state) => state.user);
  const navigation = useNavigation<Nav>();
  const result = useQuery({
    queryKey: ["referrals", user?.id],
    queryFn: () => apiFetch<{ wallet: { balance: number; currency: string; totalEarned: number; totalWithdrawn: number; pendingBalance: number }; referral: { code: string; commissionRate: number; clicks: number; conversions: number; revenue: number; unpaidCommission: number }; invites: { id: string; name: string; role: string; accountStatus: string }[] }>("/api/mobile/referrals", {}, true),
    enabled: Boolean(user)
  });
  const data = result.data;
  const link = data?.referral.code ? `https://mrcreativist.ca/register?referral=${encodeURIComponent(data.referral.code)}` : "";
  return <Screen>
    <AppHeader title={route.params?.earnings ? "Earnings and payouts" : "Referrals"} subtitle="Track invitations and earnings" onBack={navigation.goBack} />
    {!user ? <Card><SectionHeader title="Join the referral program" /><Text className="text-mr-muted">Create an account to receive a referral code and track invitations.</Text><Button title="Create account" onPress={() => navigation.navigate("Auth", { mode: "register" })} /><Button title="Sign in" tone="ghost" onPress={() => navigation.navigate("Auth", { mode: "login" })} /></Card> : result.isLoading || result.error || !data ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <Card className="bg-mr-surfaceSoft">
        <Text className="text-sm font-bold text-mr-muted">Available balance</Text><Text className="text-3xl font-black text-mr-ink">{data.wallet.currency} {data.wallet.balance.toLocaleString()}</Text>
        <View className="flex-row flex-wrap gap-2"><Metric label="Total earned" value={data.wallet.totalEarned.toLocaleString()} icon="cash-multiple" /><Metric label="Withdrawn" value={data.wallet.totalWithdrawn.toLocaleString()} icon="bank-transfer-out" /><Metric label="Pending" value={data.wallet.pendingBalance.toLocaleString()} icon="cash-clock" /></View>
        <Button title="Manage wallet" onPress={() => navigation.navigate("Wallet")} />
      </Card>
      <Card className="gap-4 border-0 bg-mr-primary p-5">
        <Text className="text-sm font-semibold text-white">Your referral code</Text><Text selectable className="text-3xl font-extrabold text-white">{data.referral.code}</Text><Text className="text-sm text-white">{Math.round(data.referral.commissionRate * 100)}% commission rate</Text>
        <Button title="Share invite link" icon="share-variant-outline" tone="secondary" disabled={!link} onPress={() => void Share.share({ message: link })} />
      </Card>
      <View className="flex-row flex-wrap gap-3">
        <Metric label="Clicks" value={String(data.referral.clicks)} icon="cursor-default-click-outline" />
        <Metric label="Conversions" value={String(data.referral.conversions)} icon="chart-line" />
        <Metric label="Commission due" value={`USD ${data.referral.unpaidCommission.toLocaleString()}`} icon="cash-clock" />
      </View>
      <Button title="Wallet and payouts" tone="ghost" onPress={() => navigation.navigate("Wallet")} />
      <SectionHeader title="Invited accounts" />
      {data.invites.length ? data.invites.map((invite) => <Card key={invite.id}><View className="flex-row items-center justify-between gap-2"><Text className="flex-1 font-extrabold text-mr-ink">{invite.name}</Text><Chip label={invite.accountStatus} /></View><Text className="text-sm capitalize text-mr-muted">{invite.role}</Text></Card>) : <StateView empty="No invited accounts yet." />}
    </>}
  </Screen>;
}

export function CertificatesWorkbenchScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const key = ["certificate-workbench", user?.id];
  type Certificate = { id: string; courseSlug: string; courseTitle: string; verificationCode: string; issuedAt: string };
  type Course = { id: string; title: string; slug: string; progress: number; status?: string };
  const result = useQuery({ queryKey: key, enabled: Boolean(user), queryFn: () => apiFetch<{ courses: Course[]; items: Certificate[] }>("/api/mobile/certificates", {}, true) });
  const issue = useMutation({ mutationFn: (courseSlug: string) => apiFetch("/api/mobile/certificates", { method: "POST", body: JSON.stringify({ courseSlug }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: key }); } });
  return <Screen><AppHeader title="Certificates" subtitle="Earn, view and share credentials" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : !result.data ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <SectionHeader title="Your credentials" />
      {result.data.items.length ? result.data.items.map((item) => <Card key={item.verificationCode}><Text className="text-lg font-black text-mr-ink">{item.courseTitle}</Text><Text selectable className="text-mr-muted">{item.verificationCode}</Text><Button title="View certificate PDF" icon="certificate-outline" onPress={() => void Linking.openURL(API_URL + "/api/certificates/pdf?code=" + encodeURIComponent(item.verificationCode))} /><Button title="Verify or share" tone="ghost" onPress={() => navigation.navigate("CertificateVerify", { code: item.verificationCode })} /></Card>) : <StateView empty="No credentials issued yet." />}
      <SectionHeader title="Course completion" />
      {result.data.courses.map((course) => <Card key={course.id}><Text className="text-base font-black text-mr-ink">{course.title}</Text><Text className="text-sm text-mr-muted">{course.progress}% complete</Text>
        {course.status === "completed" || course.progress >= 100 ? <Button title="Generate certificate" disabled={issue.isPending || result.data.items.some((item) => item.courseSlug === course.slug)} onPress={() => issue.mutate(course.slug)} /> : <Button title="Continue learning" tone="ghost" onPress={() => navigation.navigate("CoursePlayer", { id: course.id })} />}
      </Card>)}
      {issue.error ? <Text className="text-mr-danger">{issue.error.message}</Text> : null}
    </>}
  </Screen>;
}

export function SecurityScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const key = ["mobile-security", user?.id];
  const result = useQuery({ queryKey: key, enabled: Boolean(user), queryFn: () => apiFetch<{ emailOtpRequired: boolean; items: { id: string; deviceLabel: string; lastUsedAt: string; current: boolean }[] }>("/api/mobile/security", {}, true) });
  const revoke = useMutation({ mutationFn: (id: string) => apiFetch("/api/mobile/security", { method: "DELETE", body: JSON.stringify({ id }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: key }); } });
  return <Screen><AppHeader title="Security" subtitle="Sign-in, recovery and devices" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : <>
      <Card><SectionHeader title="Password and recovery" /><Text className="text-mr-muted">Send a secure recovery link to your account email.</Text><Button title="Reset password" tone="ghost" onPress={() => navigation.navigate("RecoverPassword")} /></Card>
      <Card><SectionHeader title="Email verification" /><Text className="text-mr-muted">{result.data ? result.data.emailOtpRequired ? "Email one-time codes are required for mobile sign-in." : "Email one-time code requirement is currently disabled by platform policy." : "Checking account security policy?"}</Text></Card>
      <SectionHeader title="Active mobile devices" />
      {result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No active sessions." onRetry={() => void result.refetch()} /> : result.data.items.map((session) => <Card key={session.id}><View className="flex-row items-center justify-between gap-2"><Text className="flex-1 font-black text-mr-ink">{session.deviceLabel || "Mobile device"}</Text>{session.current ? <Chip label="This device" selected /> : null}</View><Text className="text-sm text-mr-muted">Last active {new Date(session.lastUsedAt).toLocaleString()}</Text>{!session.current ? <Button title="Sign out device" tone="danger" loading={revoke.isPending} onPress={() => Alert.alert("Sign out device", session.deviceLabel, [{ text: "Cancel", style: "cancel" }, { text: "Sign out", onPress: () => revoke.mutate(session.id) }])} /> : null}</Card>)}
      {revoke.error ? <Text className="text-mr-danger">{revoke.error.message}</Text> : null}
    </>}
  </Screen>;
}
