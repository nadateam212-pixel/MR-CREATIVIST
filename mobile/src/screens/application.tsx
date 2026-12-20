import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, Chip, Field, Screen, SectionHeader, StateView } from "../components/ui";
import type { RootStackParamList } from "../navigation/types";

type Profile = { title: string; description: string; detailFields: { name: string; label: string; type: string; required: boolean; placeholder: string; options?: string[] }[]; documents: { label: string; kind: string; required: boolean; description: string }[] };
type Application = { requestedRole: string; status: string; adminNotes?: string; professionalTitle?: string; organization?: string; phone?: string; website?: string; summary?: string; experienceYears?: number; roleDetails?: Record<string, string>; documents?: { label: string; url: string }[] };
export function RoleApplicationScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "RoleApplication">) {
  const role = route.params.role;
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const [fields, setFields] = useState({ professionalTitle: "", organization: "", phone: "", website: "", summary: "", experienceYears: "0" });
  const [details, setDetails] = useState<Record<string, string>>({});
  const [documents, setDocuments] = useState<Record<string, string>>({});
  const result = useQuery({ queryKey: ["role-applications", user?.id], enabled: Boolean(user), queryFn: () => apiFetch<{ items: Application[]; profiles: Record<string, Profile> }>("/api/account/applications", {}, true) });
  const profile = result.data?.profiles[role];
  const existing = result.data?.items.find((item) => item.requestedRole === role);
  useEffect(() => {
    if (!existing) return;
    setFields({ professionalTitle: existing.professionalTitle ?? "", organization: existing.organization ?? "", phone: existing.phone ?? "", website: existing.website ?? "", summary: existing.summary ?? "", experienceYears: String(existing.experienceYears ?? 0) });
    setDetails(existing.roleDetails ?? {});
    setDocuments(Object.fromEntries((existing.documents ?? []).map((doc) => [doc.label, doc.url])));
  }, [existing]);
  const save = useMutation({ mutationFn: () => apiFetch("/api/account/applications", { method: "POST", body: JSON.stringify({ ...fields, requestedRole: role, experienceYears: Number(fields.experienceYears), roleDetails: details, documents: (profile?.documents ?? []).filter((doc) => documents[doc.label]?.trim()).map((doc) => ({ label: doc.label, kind: doc.kind, url: documents[doc.label].trim() })) }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["role-applications"] }); } });
  return <Screen><AppHeader title="Account verification" onBack={navigation.goBack} />
    {!user ? <Button title="Sign in" onPress={() => navigation.navigate("Auth", { mode: "login" })} /> : !profile ? <StateView loading={result.isLoading} error={result.error?.message} empty="Application unavailable." onRetry={() => void result.refetch()} /> : <>
      <Card><SectionHeader title={profile.title} /><Text className="text-mr-muted">{profile.description}</Text>{existing ? <Text className="font-bold text-mr-primary">{existing.status} {existing.adminNotes}</Text> : null}</Card>
      <Card><SectionHeader title="Professional information" />{(Object.keys(fields) as (keyof typeof fields)[]).map((key) => <Field key={key} label={key.replace(/([a-z])([A-Z])/g, "$1 $2")} value={fields[key]} keyboardType={key === "experienceYears" ? "number-pad" : "default"} multiline={key === "summary"} onChangeText={(value) => setFields((current) => ({ ...current, [key]: value }))} />)}</Card>
      <Card><SectionHeader title="Role details" />{profile.detailFields.map((field) => field.type === "select" ? <View key={field.name} className="gap-2"><Text className="font-bold text-mr-ink">{field.label}</Text><View className="flex-row flex-wrap gap-2">{field.options?.map((option) => <Chip key={option} label={option} selected={details[field.name] === option} onPress={() => setDetails((current) => ({ ...current, [field.name]: option }))} />)}</View></View> : <Field key={field.name} label={field.label} placeholder={field.placeholder} value={details[field.name] ?? ""} multiline={field.type === "textarea"} keyboardType={field.type === "number" ? "number-pad" : "default"} onChangeText={(value) => setDetails((current) => ({ ...current, [field.name]: value }))} />)}</Card>
      <Card><SectionHeader title="Supporting documents" />{profile.documents.map((doc) => <View key={doc.label} className="gap-1"><Text className="text-xs text-mr-muted">{doc.description}</Text><Field label={doc.label + (doc.required ? " *" : "")} placeholder="Document URL" autoCapitalize="none" value={documents[doc.label] ?? ""} onChangeText={(value) => setDocuments((current) => ({ ...current, [doc.label]: value }))} /></View>)}</Card>
      {save.error ? <Text className="text-mr-danger">{save.error.message}</Text> : null}{save.isSuccess ? <Text className="font-bold text-mr-primary">Application submitted.</Text> : null}
      <Button title="Submit for review" loading={save.isPending} disabled={fields.professionalTitle.length < 2 || fields.summary.length < 30 || profile.documents.some((doc) => doc.required && !documents[doc.label]?.trim())} onPress={() => save.mutate()} />
    </>}
  </Screen>;
}
