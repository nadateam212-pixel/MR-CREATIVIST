import { useEffect, useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { API_URL, apiFetch, type CatalogItem } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, Chip, Field, RemoteImage, Screen, SectionHeader, StateView } from "../components/ui";
import { usePalette, type Palette } from "../theme";
import { pickAndUpload } from "./editors";
import type { RootStackParamList } from "../navigation/types";

const itemId = (item: CatalogItem) => String(item.id ?? item._id ?? item.slug ?? "");
const numberText = (value: unknown) => String(value ?? "").replace(/[^0-9.]/g, "");

export function FreelancerStudioScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "FreelancerStudio">) {
  const user = useAuthStore((state) => state.user);
  const s = styles(usePalette());
  const allowed = Boolean(user && (user.role === "freelancer" || user.validatedRoles.includes("freelancer")));
  const result = useQuery({ queryKey: ["my-gigs", user?.id], enabled: allowed, queryFn: () => apiFetch<{ items: CatalogItem[] }>("/api/gigs?all=true&limit=50", {}, true) });
  return <Screen><AppHeader title="Freelancer studio" onBack={navigation.goBack} />
    {!allowed ? <Card><SectionHeader title="Freelancer account required" /><Button title="Account modes" onPress={() => navigation.navigate("AccountModes")} /></Card> : <>
      <Card><SectionHeader title="Your creative profile" /><Button title="Edit profile and portfolio" icon="account-edit-outline" onPress={() => navigation.navigate("FreelancerEditor")} /><Button title="Contracts" icon="briefcase-outline" tone="ghost" onPress={() => navigation.navigate("Contracts")} /><Button title="Earnings and payouts" icon="wallet-outline" tone="ghost" onPress={() => navigation.navigate("Referrals", { earnings: true })} /></Card>
      <SectionHeader title="Your services" action="Refresh" onAction={() => void result.refetch()} />
      <Button title="Create a service" icon="plus" onPress={() => navigation.navigate("GigEditor", {})} />
      {result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No services published yet." onRetry={() => void result.refetch()} /> : result.data.items.map((item) => <Card key={itemId(item)} onPress={() => navigation.navigate("GigEditor", { id: itemId(item) })}>
        <View className="flex-row items-center gap-[12px]"><RemoteImage uri={item.image} style={s.thumb} accessibilityLabel={String(item.title)} /><View className="flex-1 gap-[5px]"><Text className="text-mr-ink font-extrabold text-[17px]">{item.title}</Text><Text className="text-mr-muted text-[14px] leading-[20px]">{String(item.price ?? "")} · {String(item.status)}</Text></View></View>
      </Card>)}
    </>}
  </Screen>;
}

type PortfolioItem = { title: string; url: string; image?: string };
type FreelancerDraft = { name: string; role: string; specialty: string; location: string; hourlyRate: string; currency: "FRW" | "USD"; languages: string; skills: string; image: string; bio: string; portfolio: PortfolioItem[] };
export function FreelancerEditorScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, "FreelancerEditor">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const id = route.params?.id;
  const allowed = Boolean(user && (user.role === "admin" || user.role === "freelancer" || user.validatedRoles.includes("freelancer")));
  const [draft, setDraft] = useState<FreelancerDraft>({ name: user?.name ?? "", role: "", specialty: "", location: "", hourlyRate: "", currency: "FRW", languages: "", skills: "", image: user?.image ?? "", bio: "", portfolio: [] });
  const [uploading, setUploading] = useState(false);
  const result = useQuery({ queryKey: ["my-freelancer", user?.id, id], enabled: allowed, queryFn: async () => id ? { items: [await apiFetch<CatalogItem>(`/api/freelancers/${id}`, {}, true)] } : apiFetch<{ items: CatalogItem[] }>("/api/freelancers?mine=1", {}, true) });
  const existing = result.data?.items[0];
  useEffect(() => {
    if (!existing) return;
    setDraft({ name: String(existing.name ?? ""), role: String(existing.role ?? ""), specialty: String(existing.specialty ?? ""), location: String(existing.location ?? ""), hourlyRate: numberText(existing.rate), currency: existing.currency === "USD" ? "USD" : "FRW", languages: Array.isArray(existing.languages) ? existing.languages.join(", ") : "", skills: existing.skills?.join(", ") ?? "", image: existing.image ?? "", bio: String(existing.bio ?? ""), portfolio: Array.isArray(existing.portfolioItems) ? existing.portfolioItems as PortfolioItem[] : [] });
  }, [existing]);
  const save = useMutation({
    mutationFn: () => apiFetch(existing ? `/api/freelancers/${existing.profileId ?? existing.slug}` : "/api/freelancers", { method: existing ? "PUT" : "POST", body: JSON.stringify({ ...draft, hourlyRate: Number(draft.hourlyRate), languages: draft.languages.split(",").map((value) => value.trim()).filter(Boolean), skills: draft.skills.split(",").map((value) => value.trim()).filter(Boolean), status: "published" }) }, true),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-freelancer"] }); navigation.goBack(); }
  });
  function update<K extends keyof FreelancerDraft>(key: K, value: FreelancerDraft[K]) { setDraft((current) => ({ ...current, [key]: value })); }
  async function upload(index?: number) {
    setUploading(true);
    try {
      const url = await pickAndUpload("freelancer", existing ? String(existing.profileId) : undefined);
      if (url) {
        if (index === undefined) update("image", url);
        else setDraft((current) => ({ ...current, portfolio: current.portfolio.map((item, i) => i === index ? { ...item, image: url, url: item.url || url } : item) }));
      }
    } catch (error) { Alert.alert("Upload failed", error instanceof Error ? error.message : "Try again."); }
    finally { setUploading(false); }
  }
  return <Screen><AppHeader title="Freelancer profile" onBack={navigation.goBack} />
    {!allowed ? <StateView error="Freelancer role required." /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <Card><SectionHeader title="Professional information" />
        {draft.image ? <RemoteImage uri={draft.image} style={s.cover} accessibilityLabel="Profile image" /> : null}
        <Button title="Choose profile photo" icon="image-plus-outline" tone="ghost" loading={uploading} onPress={() => void upload()} />
        {(["name", "role", "specialty", "location", "hourlyRate", "languages", "skills", "bio"] as const).map((key) => <Field key={key} label={key === "role" ? "Professional title" : key === "hourlyRate" ? "Hourly rate" : key === "skills" || key === "languages" ? `${key} (comma separated)` : key} value={draft[key]} keyboardType={key === "hourlyRate" ? "decimal-pad" : "default"} multiline={key === "bio"} onChangeText={(value) => update(key, value)} />)}
        <View className="flex-row items-center gap-[12px]">{(["FRW", "USD"] as const).map((currency) => <Chip key={currency} label={currency} selected={draft.currency === currency} onPress={() => update("currency", currency)} />)}</View>
      </Card>
      <SectionHeader title="Portfolio" action="Add project" onAction={() => update("portfolio", [...draft.portfolio, { title: "", url: "" }])} />
      {draft.portfolio.map((item, index) => <Card key={index}>
        {item.image ? <RemoteImage uri={item.image} style={s.cover} accessibilityLabel={item.title || "Portfolio image"} /> : null}
        <Field label="Project title" value={item.title} onChangeText={(title) => update("portfolio", draft.portfolio.map((entry, i) => i === index ? { ...entry, title } : entry))} />
        <Field label="Project link" value={item.url} onChangeText={(url) => update("portfolio", draft.portfolio.map((entry, i) => i === index ? { ...entry, url } : entry))} />
        <Button title="Upload project image" tone="ghost" loading={uploading} onPress={() => void upload(index)} />
        <Button title="Remove project" tone="danger" onPress={() => update("portfolio", draft.portfolio.filter((_, i) => i !== index))} />
      </Card>)}
      {save.error ? <Text className="text-mr-danger text-[14px]">{save.error.message}</Text> : null}
      <Button title="Save public profile" disabled={uploading} loading={save.isPending} onPress={() => save.mutate()} />
    </>}
  </Screen>;
}

type GigDraft = { title: string; category: string; packageName: string; description: string; price: string; currency: "FRW" | "USD"; deliveryDays: string; revisions: string; image: string; deliverables: string };
export function GigEditorScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "GigEditor">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const id = route.params?.id;
  const [uploading, setUploading] = useState(false);
  const [draft, setDraft] = useState<GigDraft>({ title: "", category: "", packageName: "", description: "", price: "", currency: "FRW", deliveryDays: "5", revisions: "1", image: "", deliverables: "" });
  const result = useQuery({ queryKey: ["edit-gig", id], enabled: Boolean(id), queryFn: () => apiFetch<CatalogItem>(`/api/gigs/${id}`, {}, true) });
  useEffect(() => {
    if (!result.data) return;
    const item = result.data;
    setDraft({ title: String(item.title ?? ""), category: String(item.category ?? ""), packageName: String(item.packageName ?? ""), description: String(item.description ?? ""), price: numberText(item.priceAmount ?? item.price), currency: item.currency === "USD" ? "USD" : "FRW", deliveryDays: String(item.deliveryDays ?? 5), revisions: String(item.revisions ?? 1), image: item.image ?? "", deliverables: Array.isArray(item.deliverables) ? item.deliverables.join("\n") : "" });
  }, [result.data]);
  const save = useMutation({
    mutationFn: (status: "draft" | "published") => apiFetch(id ? `/api/gigs/${id}` : "/api/gigs", { method: id ? "PUT" : "POST", body: JSON.stringify({ ...draft, price: Number(draft.price), deliveryDays: Number(draft.deliveryDays), revisions: Number(draft.revisions), status, deliverables: draft.deliverables.split("\n").map((value) => value.trim()).filter(Boolean) }) }, true),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-gigs"] }); navigation.goBack(); }
  });
  const archive = useMutation({ mutationFn: () => apiFetch(`/api/gigs/${id}`, { method: "DELETE" }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-gigs"] }); navigation.goBack(); } });
  const allowed = user && (user.role === "admin" || user.role === "freelancer" || user.validatedRoles.includes("freelancer"));
  return <Screen><AppHeader title={id ? "Edit service" : "Create service"} onBack={navigation.goBack} />
    {!allowed ? <StateView error="Freelancer role required." /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <Card>
      {draft.image ? <RemoteImage uri={draft.image} style={s.cover} accessibilityLabel="Service cover" /> : null}
      <Button title="Choose cover" icon="image-plus-outline" tone="ghost" loading={uploading} onPress={() => { setUploading(true); void pickAndUpload("gig", id).then((url) => { if (url) setDraft((current) => ({ ...current, image: url })); }).catch((error: Error) => Alert.alert("Upload failed", error.message)).finally(() => setUploading(false)); }} />
      {(["title", "category", "packageName", "description", "price", "deliveryDays", "revisions", "deliverables"] as const).map((key) => <Field key={key} label={key === "packageName" ? "Package name" : key === "deliveryDays" ? "Delivery days" : key === "deliverables" ? "Deliverables (one per line)" : key} value={draft[key]} onChangeText={(value) => setDraft({ ...draft, [key]: value })} multiline={key === "description" || key === "deliverables"} />)}
      <View className="flex-row items-center gap-[12px]">{(["FRW", "USD"] as const).map((currency) => <Chip key={currency} label={currency} selected={draft.currency === currency} onPress={() => setDraft({ ...draft, currency })} />)}</View>
      {save.error || archive.error ? <Text className="text-mr-danger text-[14px]">{save.error?.message ?? archive.error?.message}</Text> : null}
      <Button title="Publish service" loading={save.isPending} disabled={uploading} onPress={() => save.mutate("published")} /><Button title="Save draft" tone="ghost" disabled={save.isPending || uploading} onPress={() => save.mutate("draft")} />
      {id ? <Button title="Archive service" tone="danger" loading={archive.isPending} onPress={() => Alert.alert("Archive service?", draft.title, [{ text: "Cancel", style: "cancel" }, { text: "Archive", style: "destructive", onPress: () => archive.mutate() }])} /> : null}
    </Card>}
  </Screen>;
}

export function JobsStudioScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "JobsStudio">) {
  const s = styles(usePalette());
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["my-jobs", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ items: CatalogItem[] }>("/api/jobs?mine=1&limit=50", {}, true) });
  return <Screen><AppHeader title="Job postings" onBack={navigation.goBack} />{!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : <>
    <Button title="Post a job" icon="plus" onPress={() => navigation.navigate("JobEditor", {})} />
    {result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No job postings yet." onRetry={() => void result.refetch()} /> : result.data.items.map((item) => <Card key={itemId(item)} onPress={() => navigation.navigate("JobEditor", { id: itemId(item) })}><Text className="text-mr-ink font-extrabold text-[17px]">{item.title}</Text><Text className="text-mr-muted text-[14px] leading-[20px]">{String(item.companyName ?? "")} · {item.status}</Text></Card>)}
  </>}</Screen>;
}
type JobDraft = { title: string; companyName: string; category: string; location: string; description: string; howToApply: string; contactEmail: string; applyUrl: string; applicationDeadline: string };
export function JobEditorScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "JobEditor">) {
  const s = styles(usePalette());
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const id = route.params?.id;
  const [draft, setDraft] = useState<JobDraft>({ title: "", companyName: "", category: "", location: "", description: "", howToApply: "", contactEmail: "", applyUrl: "", applicationDeadline: "" });
  const result = useQuery({ queryKey: ["edit-job", id], enabled: Boolean(id), queryFn: () => apiFetch<CatalogItem>(`/api/jobs/${id}`, {}, true) });
  useEffect(() => { if (result.data) setDraft((current) => Object.fromEntries(Object.keys(current).map((key) => [key, String(result.data?.[key] ?? "")])) as JobDraft); }, [result.data]);
  const save = useMutation({ mutationFn: (status: string) => apiFetch(id ? `/api/jobs/${id}` : "/api/jobs", { method: id ? "PATCH" : "POST", body: JSON.stringify({ ...draft, applicationDeadline: draft.applicationDeadline || undefined, status }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-jobs"] }); navigation.goBack(); } });
  return <Screen><AppHeader title={id ? "Edit job" : "Post a job"} onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <Card>
      {Object.keys(draft).map((field) => { const key = field as keyof JobDraft; return <Field key={key} label={key === "applicationDeadline" ? "Apply by (YYYY-MM-DD)" : key === "companyName" ? "Company name" : key === "howToApply" ? "Application instructions" : key === "applyUrl" ? "Application link" : key === "contactEmail" ? "Contact email" : key} value={draft[key]} onChangeText={(value) => setDraft({ ...draft, [key]: value })} multiline={key === "description" || key === "howToApply"} />; })}
      {save.error ? <Text className="text-mr-danger text-[14px]">{save.error.message}</Text> : null}
      <Button title="Publish job" loading={save.isPending} onPress={() => save.mutate("published")} /><Button title="Save draft" tone="ghost" disabled={save.isPending} onPress={() => save.mutate("draft")} />
      {id ? <Button title="Close applications" tone="ghost" disabled={save.isPending} onPress={() => save.mutate("closed")} /> : null}
    </Card>}
  </Screen>;
}
export function ConsultantStudioScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "ConsultantStudio">) {
  const user = useAuthStore((state) => state.user);
  const s = styles(usePalette());
  const allowed = Boolean(user && (user.role === "consultant" || user.validatedRoles.includes("consultant")));
  const result = useQuery({ queryKey: ["my-consulting", user?.id], enabled: allowed, queryFn: () => apiFetch<{ items: CatalogItem[] }>("/api/consulting?mine=1&limit=50", {}, true) });
  return <Screen><AppHeader title="Consultant studio" onBack={navigation.goBack} />{!allowed ? <Card><SectionHeader title="Consultant account required" /><Button title="Account modes" onPress={() => navigation.navigate("AccountModes")} /></Card> : <>
      <Button title="Create consulting service" icon="plus" onPress={() => navigation.navigate("ConsultantEditor", {})} />
      <Button title="Sessions and schedule" tone="ghost" onPress={() => navigation.navigate("WorkspaceDirectory", { role: "consultant" })} />
      <Button title="Earnings" tone="ghost" onPress={() => navigation.navigate("Referrals", { earnings: true })} />
      {result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No consulting services yet." onRetry={() => void result.refetch()} /> :
        result.data.items.map((item) => <Card key={itemId(item)} onPress={() => navigation.navigate("ConsultantEditor", { id: itemId(item) })}><View className="flex-row items-center gap-[12px]"><RemoteImage uri={item.image} style={s.thumb} accessibilityLabel={String(item.serviceTitle ?? item.title)} /><View className="flex-1 gap-[5px]"><Text className="text-mr-ink font-extrabold text-[17px]">{String(item.serviceTitle ?? item.title)}</Text><Text className="text-mr-muted text-[14px] leading-[20px]">{String(item.rate ?? "")} ? {item.status}</Text></View></View></Card>)}
    </>}
  </Screen>;
}
type ConsultantDraft = { title: string; expertName: string; expertTitle: string; description: string; hourlyRate: string; currency: "FRW" | "USD"; expertise: string; languages: string; heroImage: string; sessionTypes: { label: string; durationMinutes: number; price?: number }[]; availability: { day: string; slots: string[] }[] };
export function ConsultantEditorScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "ConsultantEditor">) {
  const s = styles(usePalette());
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const id = route.params.id;
  const [draft, setDraft] = useState<ConsultantDraft>({ title: "", expertName: user?.name ?? "", expertTitle: "", description: "", hourlyRate: "", currency: "FRW", expertise: "", languages: "English", heroImage: "", sessionTypes: [], availability: [] });
  const result = useQuery({ queryKey: ["edit-consulting", id], enabled: Boolean(id), queryFn: () => apiFetch<CatalogItem>(`/api/consulting/${id}`, {}, true) });
  useEffect(() => {
    if (!result.data) return;
    const item = result.data;
    setDraft({ title: String(item.serviceTitle ?? ""), expertName: String(item.name ?? ""), expertTitle: String(item.title ?? ""), description: String(item.description ?? ""), hourlyRate: numberText(item.hourlyRate), currency: String(item.rate ?? "").includes("USD") ? "USD" : "FRW", expertise: Array.isArray(item.expertise) ? item.expertise.join(", ") : "", languages: Array.isArray(item.languages) ? item.languages.join(", ") : "", heroImage: item.image ?? "", sessionTypes: Array.isArray(item.sessionTypes) ? item.sessionTypes as ConsultantDraft["sessionTypes"] : [], availability: Array.isArray(item.availability) ? item.availability as ConsultantDraft["availability"] : [] });
  }, [result.data]);
  const save = useMutation({ mutationFn: (status: string) => apiFetch(id ? `/api/consulting/${id}` : "/api/consulting", { method: id ? "PUT" : "POST", body: JSON.stringify({ ...draft, availability: draft.availability.map((day) => ({ ...day, slots: day.slots.map((slot) => slot.trim()).filter(Boolean) })), heroImage: draft.heroImage.startsWith("/") ? API_URL + draft.heroImage : draft.heroImage, hourlyRate: Number(draft.hourlyRate), expertise: draft.expertise.split(",").map((value) => value.trim()).filter(Boolean), languages: draft.languages.split(",").map((value) => value.trim()).filter(Boolean), status }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-consulting"] }); navigation.goBack(); } });
  const allowed = user && (user.role === "admin" || user.role === "consultant" || user.validatedRoles.includes("consultant"));
  return <Screen><AppHeader title={id ? "Edit consulting service" : "New consulting service"} onBack={navigation.goBack} />
    {!allowed ? <StateView error="Consultant role required." /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
    <Card><SectionHeader title="Service details" />
      {draft.heroImage ? <RemoteImage uri={draft.heroImage} style={s.cover} accessibilityLabel="Service cover" /> : null}
      <Button title="Choose cover image" tone="ghost" onPress={() => void pickAndUpload("consulting", id).then((url) => { if (url) setDraft((current) => ({ ...current, heroImage: url })); }).catch((error: Error) => Alert.alert("Upload failed", error.message))} />
      {(["title", "expertName", "expertTitle", "description", "hourlyRate", "expertise", "languages"] as const).map((key) => <Field key={key} label={key === "expertName" ? "Expert name" : key === "expertTitle" ? "Expert title" : key === "hourlyRate" ? "Hourly rate" : key} value={draft[key]} onChangeText={(value) => setDraft({ ...draft, [key]: value })} multiline={key === "description"} />)}
      <View className="flex-row items-center gap-[12px]">{(["FRW", "USD"] as const).map((currency) => <Chip key={currency} label={currency} selected={currency === draft.currency} onPress={() => setDraft({ ...draft, currency })} />)}</View>
    </Card>
    <SectionHeader title="Session types" action="Add session" onAction={() => setDraft({ ...draft, sessionTypes: [...draft.sessionTypes, { label: "", durationMinutes: 30 }] })} />
    {draft.sessionTypes.map((item, index) => <Card key={index}><Field label="Session name" value={item.label} onChangeText={(label) => setDraft({ ...draft, sessionTypes: draft.sessionTypes.map((entry, i) => i === index ? { ...entry, label } : entry) })} />
      <Field label="Duration in minutes" value={String(item.durationMinutes)} keyboardType="number-pad" onChangeText={(value) => setDraft({ ...draft, sessionTypes: draft.sessionTypes.map((entry, i) => i === index ? { ...entry, durationMinutes: Number(value) } : entry) })} />
      <Button title="Remove session" tone="ghost" onPress={() => setDraft({ ...draft, sessionTypes: draft.sessionTypes.filter((_, i) => i !== index) })} /></Card>)}
    <SectionHeader title="Weekly availability" action="Add day" onAction={() => setDraft({ ...draft, availability: [...draft.availability, { day: "Monday", slots: [] }] })} />
    {draft.availability.map((item, index) => <Card key={index}>
      <View className="flex-row flex-wrap gap-2">{["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => <Chip key={day} label={day} selected={item.day === day} onPress={() => setDraft({ ...draft, availability: draft.availability.map((entry, i) => i === index ? { ...entry, day } : entry) })} />)}</View>
      <Field label="Time slots (comma separated)" placeholder="09:00, 14:00" value={item.slots.join(", ")} onChangeText={(value) => setDraft({ ...draft, availability: draft.availability.map((entry, i) => i === index ? { ...entry, slots: value.split(",") } : entry) })} />
      <Button title="Remove day" tone="ghost" onPress={() => setDraft({ ...draft, availability: draft.availability.filter((_, i) => i !== index) })} />
    </Card>)}
    {save.error ? <Text className="text-mr-danger text-[14px]">{save.error.message}</Text> : null}
    <Button title="Publish service" loading={save.isPending} onPress={() => save.mutate("published")} /><Button title="Save draft" tone="ghost" disabled={save.isPending} onPress={() => save.mutate("draft")} />
    </>}
  </Screen>;
}
export function ContractsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Contracts">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["contracts", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ items: { id: string; title: string; description?: string; status: string; amount?: number; currency?: string; updatedAt?: string }[] }>("/api/mobile/contracts", {}, true) });
  return <Screen><AppHeader title="Contracts" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No contracts yet." onRetry={() => void result.refetch()} /> : result.data.items.map((item) => <Card key={item.id}><View className="flex-row items-center gap-[12px]"><Text style={[s.title, s.fill]}>{item.title}</Text><Chip label={item.status} /></View><Text className="text-mr-muted text-[14px] leading-[20px]">{item.description}</Text>{item.amount !== undefined ? <Text className="text-mr-ink font-extrabold text-[17px]">{item.currency} {item.amount.toLocaleString()}</Text> : null}{item.updatedAt ? <Text className="text-mr-muted text-[14px] leading-[20px]">Updated {new Date(item.updatedAt).toLocaleDateString()}</Text> : null}</Card>)}
  </Screen>;
}
export function UploadsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Uploads">) {
  const s = styles(usePalette());
  const user = useAuthStore((state) => state.user);
  const result = useQuery({ queryKey: ["uploads", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ items: { id: string; fileName: string; url?: string; secureUrl?: string; kind: string; status: string }[] }>("/api/mobile/upload", {}, true) });
  const [uploading, setUploading] = useState(false);
  return <Screen><AppHeader title="My uploads" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : <>
      <Button title="Upload image" icon="image-plus-outline" loading={uploading} onPress={() => { setUploading(true); void pickAndUpload("course").then(() => result.refetch()).catch((error: Error) => Alert.alert("Upload failed", error.message)).finally(() => setUploading(false)); }} />
      {result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No uploaded files yet." onRetry={() => void result.refetch()} /> :
        result.data.items.map((item) => <Card key={item.id}><Text className="text-mr-ink font-extrabold text-[17px]">{item.fileName}</Text><Text className="text-mr-muted text-[14px] leading-[20px]">{item.kind} ? {item.status}</Text>{item.url || item.secureUrl ? <Button title="Open file" tone="ghost" onPress={() => { const url = item.secureUrl ?? item.url!; void Linking.openURL(url.startsWith("/") ? API_URL + url : url); }} /> : null}</Card>)}
    </>}
  </Screen>;
}
const styles = (colors: Palette) => StyleSheet.create({
  fill: { flex: 1, gap: 5 },
  title: { color: colors.ink, fontWeight: "800", fontSize: 17 },
  thumb: { width: 76, height: 76, borderRadius: 14 },
  cover: { width: "100%", aspectRatio: 1.7, borderRadius: 16, backgroundColor: colors.surfaceSoft }
});
