import { useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { AppHeader, Button, Card, Chip, Field, Screen, SectionHeader } from "../components/ui";
import { apiFetch } from "../api/client";
import { usePalette, type Palette } from "../theme";
import { useAuthStore } from "../auth/store";
import type { RootStackParamList } from "../navigation/types";
import { informationSpecs } from "../navigation/information";

function openPage(nav: NativeStackNavigationProp<RootStackParamList>, path: string) {
  if (path === "/affiliate/register") nav.navigate("Referrals");
  else if (path === "/contact") nav.navigate("Contact");
  else if (path === "/register") nav.navigate("Auth", { mode: "register" });
  else if (path === "/login") nav.navigate("Auth", { mode: "login" });
  else if (path === "/courses") nav.navigate("Courses");
  else if (path === "/marketplace") nav.navigate("Marketplace");
  else if (informationSpecs.some((item) => item.path === path)) nav.navigate("Information", { path });
  else void Linking.openURL(`https://mrcreativist.ca${path}`);
}
export function InformationDirectoryScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "InformationDirectory">) {
  const colors = usePalette();
  const s = styles(colors);
  return <Screen><AppHeader title="Help & information" onBack={navigation.goBack} />
    {(["about", "career-opportunities", "pricing"] as const).map((page) => <Card key={page} onPress={() => navigation.navigate("PublicInformation", { page })}><Text className="text-lg font-extrabold capitalize text-mr-ink">{page.replaceAll("-", " ")}</Text></Card>)}
    <Card onPress={() => navigation.navigate("Contact")}><Text className="text-[17px] font-extrabold text-mr-ink">Contact MR Creativist</Text><Text className="text-[14px] leading-[21px] text-mr-text">Send a message to the support team.</Text></Card>
    <Card onPress={() => navigation.navigate("CertificateVerify", {})}><Text className="text-[17px] font-extrabold text-mr-ink">Verify certificate</Text><Text className="text-[14px] leading-[21px] text-mr-text">Check a certificate using its verification code.</Text></Card>
    {informationSpecs.map((item) => <Card key={item.path} onPress={() => navigation.navigate("Information", { path: item.path })}><View className="flex-row items-center gap-[12px]"><View style={{ flex: 1 }}><Text className="text-[17px] font-extrabold text-mr-ink">{item.title}</Text><Text numberOfLines={2} className="text-[14px] leading-[21px] text-mr-text">{item.description}</Text></View><MaterialCommunityIcons name="chevron-right" color={colors.muted} size={22} /></View></Card>)}
  </Screen>;
}
export function InformationScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Information">) {
  const colors = usePalette();
  const s = styles(colors);
  const item = informationSpecs.find((entry) => entry.path === route.params.path);
  return <Screen><AppHeader title={item?.title ?? "Information"} onBack={navigation.goBack} />
    {item ? <>
      <Text className="text-[28px] leading-[34px] font-extrabold text-mr-ink">{item.title}</Text><Text className="text-[14px] leading-[21px] text-mr-text">{item.description}</Text>
      {item.highlights.map((entry) => <Card key={entry}><View className="flex-row items-center gap-[12px]"><MaterialCommunityIcons name="check-circle-outline" color={colors.primary} size={23} /><Text style={[s.body, { flex: 1 }]}>{entry}</Text></View></Card>)}
      {item.workflow?.length ? <Card><SectionHeader title="How it works" />{item.workflow.map((entry) => <Text key={entry} className="text-[14px] leading-[21px] text-mr-text">{entry}</Text>)}</Card> : null}
      {item.primaryHref && item.primaryLabel ? <Button title={item.primaryLabel} onPress={() => openPage(navigation, item.primaryHref!)} /> : null}
      {item.secondaryHref && item.secondaryLabel ? <Button title={item.secondaryLabel} tone="ghost" onPress={() => openPage(navigation, item.secondaryHref!)} /> : null}
    </> : <Button title="View help center" onPress={() => navigation.navigate("InformationDirectory")} />}
  </Screen>;
}

export function ContactScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Contact">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const send = useMutation({ mutationFn: () => apiFetch("/api/contact", { method: "POST", body: JSON.stringify({ name, email, subject, message, source: "mobile-contact" }) }), onSuccess: () => { setSubject(""); setMessage(""); Alert.alert("Message received", "The support team will review your message."); } });
  return <Screen><AppHeader title="Contact" onBack={navigation.goBack} /><Card><SectionHeader title="Contact information" /><Text className="text-[14px] leading-[21px] text-mr-text">Kigali, Rwanda</Text><Button title="support@mrcreativist.ca" icon="email-outline" tone="ghost" onPress={() => void Linking.openURL("mailto:support@mrcreativist.ca")} /><Button title="+250 789 223 887" icon="phone-outline" tone="ghost" onPress={() => void Linking.openURL("tel:+250789223887")} /></Card>
    <Card><SectionHeader title="Send a message" /><Field label="Name" value={name} onChangeText={setName} /><Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" /><Field label="Subject" value={subject} onChangeText={setSubject} /><Field label="Message" value={message} onChangeText={setMessage} multiline />
      {send.error ? <Text className="text-mr-danger text-[14px]">{send.error.message}</Text> : null}
      <Button title="Send message" loading={send.isPending} disabled={name.trim().length < 2 || !email.includes("@") || subject.trim().length < 3 || message.trim().length < 10} onPress={() => send.mutate()} /></Card>
  </Screen>;
}

export function CertificateVerifyScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "CertificateVerify">) {
  const colors = usePalette();
  const s = styles(colors);
  const [code, setCode] = useState(route.params?.code ?? "");
  const result = useMutation({ mutationFn: () => apiFetch<{ verified: boolean; certificate: { learnerName: string; courseTitle: string; verificationCode: string; issuedAt: string; status: string } }>(`/api/certificates/verify?code=${encodeURIComponent(code.trim())}`) });
  return <Screen><AppHeader title="Verify certificate" onBack={navigation.goBack} />
    <Card><Field label="Verification code" autoCapitalize="characters" value={code} onChangeText={(value) => { setCode(value); result.reset(); }} /><Button title="Verify" disabled={!code.trim()} loading={result.isPending} onPress={() => result.mutate()} /></Card>
    {result.error ? <Text className="text-mr-danger text-[14px]">{result.error.message}</Text> : null}
    {result.data ? <Card><MaterialCommunityIcons name={result.data.verified ? "certificate-outline" : "alert-circle-outline"} color={result.data.verified ? colors.success : colors.danger} size={45} /><Text className="text-[28px] leading-[34px] font-extrabold text-mr-ink">{result.data.verified ? "Verified credential" : "Credential is not active"}</Text><Text className="text-[17px] font-extrabold text-mr-ink">{result.data.certificate.courseTitle}</Text><Text className="text-[14px] leading-[21px] text-mr-text">{result.data.certificate.learnerName}</Text><Text className="text-[14px] leading-[21px] text-mr-text">{result.data.certificate.verificationCode}</Text><Text className="text-[14px] leading-[21px] text-mr-text">{new Date(result.data.certificate.issuedAt).toLocaleDateString()}</Text></Card> : null}
  </Screen>;
}
export function RecoverPasswordScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "RecoverPassword">) {
  const s = styles(usePalette());
  const [email, setEmail] = useState("");
  const send = useMutation({ mutationFn: () => apiFetch<{ message: string }>("/api/mobile/auth/recover", { method: "POST", body: JSON.stringify({ email }) }) });
  return <Screen><AppHeader title="Reset password" onBack={navigation.goBack} />
    <Card><SectionHeader title="Recover your account" /><Text className="text-[14px] leading-[21px] text-mr-text">Enter your email to receive a secure recovery link.</Text><Field label="Account email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      {send.error ? <Text className="text-mr-danger text-[14px]">{send.error.message}</Text> : null}
      {send.data ? <Text accessibilityRole="alert" className="text-[14px] leading-[21px] text-mr-text">{send.data.message}</Text> : null}
      <Button title="Send recovery link" disabled={!email.includes("@")} loading={send.isPending} onPress={() => send.mutate()} />
    </Card>
  </Screen>;
}

export function ResetPasswordScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "ResetPassword">) {
  const s = styles(usePalette());
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const result = useMutation({
    mutationFn: () => apiFetch("/api/mobile/auth/reset", { method: "POST", body: JSON.stringify({ token: route.params.token, password }) }),
    onSuccess: () => { setPassword(""); setConfirmation(""); navigation.reset({ index: 1, routes: [{ name: "Tabs" }, { name: "Auth", params: { mode: "login" } }] }); }
  });
  return <Screen><AppHeader title="Reset password" onBack={navigation.goBack} /><Card><SectionHeader title="Choose your new password" /><Text className="text-[14px] leading-[21px] text-mr-text">Use eight or more characters, at least one uppercase letter and one number.</Text>
    <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
    <Field label="Confirm password" value={confirmation} onChangeText={setConfirmation} secureTextEntry autoComplete="new-password" />
    {result.error ? <Text className="text-mr-danger text-[14px]">{result.error.message}</Text> : null}
    <Button title="Update password" loading={result.isPending} disabled={password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || password !== confirmation} onPress={() => result.mutate()} />
  </Card></Screen>;
}

const styles = (colors: Palette) => StyleSheet.create({
  body: { fontSize: 14, lineHeight: 21, color: colors.text },
});

export function SupportAgentScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "SupportAgent">) {
  const [draft, setDraft] = useState("");
  const [clientId] = useState(() => "support-mobile-" + Date.now() + "-" + Math.random().toString(36).slice(2));
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<{ role: "user" | "agent"; content: string }[]>([]);
  const ask = useMutation({ mutationFn: (question: string) => apiFetch<{ output: string; conversationId: string }>("/api/ai-tools/text", { method: "POST", body: JSON.stringify({ clientId, conversationId, prompt: "You are the MR Creativist public support agent. Give practical steps and useful platform pages. Support request: " + question }) }), onSuccess: (result) => { setConversationId(result.conversationId); setMessages((current) => [...current, { role: "agent", content: result.output }]); } });
  function send(value: string) { if (!value.trim() || ask.isPending) return; setMessages((current) => [...current, { role: "user", content: value.trim() }]); setDraft(""); ask.mutate(value.trim()); }
  return <Screen><AppHeader title="Support" subtitle="AI assistant and contact options" onBack={navigation.goBack} />
    <Card><SectionHeader title="How can we help?" /><View className="flex-row flex-wrap gap-2">{["Account validation", "Publish business listing", "Course or payment", "Contact freelancer"].map((prompt) => <Chip key={prompt} label={prompt} onPress={() => send(prompt)} />)}</View></Card>
    {messages.map((message, index) => <Card key={index} className={message.role === "user" ? "bg-mr-surfaceSoft self-end max-w-[90%]" : "self-start max-w-[90%]"}><Text className="text-xs font-bold text-mr-primary">{message.role === "user" ? "You" : "MR Creativist support"}</Text><Text selectable className="text-mr-text leading-6">{message.content}</Text></Card>)}
    {ask.error ? <Text className="text-mr-danger">{ask.error.message}</Text> : null}
    <Card><Field label="Your question" value={draft} onChangeText={setDraft} multiline /><Button title="Send" icon="send-outline" loading={ask.isPending} disabled={!draft.trim()} onPress={() => send(draft)} /></Card>
    <SectionHeader title="More support" /><Button title="Open messages" tone="ghost" onPress={() => navigation.navigate("Messages")} /><Button title="Contact support" tone="ghost" onPress={() => navigation.navigate("Contact")} /><Button title="Email support" tone="ghost" onPress={() => void Linking.openURL("mailto:support@mrcreativist.ca")} /><Button title="Call support" tone="ghost" onPress={() => void Linking.openURL("tel:+250789223887")} />
  </Screen>;
}
