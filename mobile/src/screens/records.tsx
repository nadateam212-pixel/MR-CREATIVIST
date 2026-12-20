import { useState } from "react";
import { Alert, RefreshControl, Share, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { apiFetch } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, Chip, Field, Metric, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import { usePalette, type Palette } from "../theme";
import type { RootStackParamList } from "../navigation/types";
import { workspaceSpecs, type WorkspaceSpec } from "../navigation/workspaces";

type RecordItem = { id: string; name: string; description?: string; kind?: string; status: string; tags?: string[]; amount?: number; currency?: string };
type AdminRow = { id: string; resource: string; title: string; subtitle: string; status: string; details: Record<string, string>; actions: string[] };
type AdminData = { metrics: { label: string; value: string }[]; rows: AdminRow[] };
type Draft = { id?: string; name: string; description: string; kind: string };
const emptyDraft = { name: "", description: "", kind: "record" };
function canAccess(role: string, user: ReturnType<typeof useAuthStore.getState>["user"]) {
  return Boolean(user && (role === "dashboard" || user.role === "admin" || user.role === role || user.validatedRoles.includes(role)));
}

export function WorkspaceDirectoryScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "WorkspaceDirectory">) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = useState("");
  const role = route.params.role;
  const permitted = canAccess(role, user);
  const items = workspaceSpecs.filter((spec) => spec.role === role && spec.title.toLowerCase().includes(search.toLowerCase()));
  return <Screen><AppHeader title={role === "dashboard" ? "Account tools" : `${role[0].toUpperCase()}${role.slice(1)} tools`} onBack={navigation.goBack} />
    {permitted ? <>
      <SearchBar value={search} onChangeText={setSearch} placeholder="Find a workspace" />
      {items.map((item) => <Card key={item.path} onPress={() => navigation.navigate("Workspace", { path: item.path })}><View className="flex-row gap-[12px] items-center">
        <View className="w-[48px] h-[48px] rounded-[15px] bg-mr-surfaceSoft items-center justify-center"><MaterialCommunityIcons name="folder-cog-outline" size={23} color={colors.primary} /></View>
        <View className="flex-1 gap-[4px]"><Text className="text-[16px] font-extrabold text-mr-ink">{item.title}</Text><Text className="text-[14px] leading-[20px] text-mr-text" numberOfLines={2}>{item.description}</Text></View>
        <MaterialCommunityIcons name="chevron-right" color={colors.muted} size={22} />
      </View></Card>)}
      {!items.length ? <StateView empty="No workspaces found." /> : null}
    </> : <StateView error="This workspace requires the appropriate account mode." />}
  </Screen>;
}

function Records({ spec }: { spec: WorkspaceSpec }) {
  const colors = usePalette();
  const s = styles(colors);
  const client = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const key = ["workspace", user?.id, spec.path];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<RecordItem | null>(null);
  const result = useQuery({ queryKey: key, queryFn: () => apiFetch<{ records: RecordItem[] }>(`/api/workspace?pathname=${encodeURIComponent(spec.path)}&title=${encodeURIComponent(spec.title)}&tags=${encodeURIComponent(spec.tags.join(","))}`, {}, true) });
  const action = useMutation({
    mutationFn: (payload: Record<string, unknown>) => apiFetch("/api/workspace", { method: "POST", body: JSON.stringify({ pathname: spec.path, title: spec.title, tags: spec.tags, ...payload }) }, true),
    onSuccess: () => { setDraft(null); setSelected(null); void client.invalidateQueries({ queryKey: key }); }
  });
  const records = (result.data?.records ?? []).filter((item) => `${item.name} ${item.status} ${item.description ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <Text className="text-[14px] leading-[20px] text-mr-text">{spec.description}</Text>
    <View className="flex-row gap-[12px] items-center"><View className="flex-1 gap-[4px]"><Button title="Add record" icon="plus" onPress={() => { setSelected(null); setDraft(emptyDraft); }} /></View><Button title="Refresh" tone="ghost" compact onPress={() => void result.refetch()} /></View>
    {draft ? <Card><SectionHeader title={draft.id ? "Edit record" : "New record"} />
      <Field label="Name" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
      <Field label="Description" value={draft.description} onChangeText={(description) => setDraft({ ...draft, description })} multiline />
      <Field label="Type" value={draft.kind} onChangeText={(kind) => setDraft({ ...draft, kind })} />
      <Button title="Save" loading={action.isPending} disabled={!draft.name.trim()} onPress={() => action.mutate({ action: draft.id ? "Edit" : "Create", recordId: draft.id, name: draft.name, description: draft.description, kind: draft.kind })} />
      <Button title="Cancel" tone="ghost" onPress={() => setDraft(null)} />
    </Card> : null}
    {action.error ? <Text accessibilityRole="alert" className="text-mr-danger text-[14px]">{action.error.message}</Text> : null}
    <SearchBar value={query} onChangeText={setQuery} placeholder="Search records" />
    {result.isLoading || result.error || !records.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No records found." onRetry={() => void result.refetch()} /> : records.map((item) => <Card key={item.id} onPress={() => { setSelected(selected?.id === item.id ? null : item); setDraft(null); }}>
      <View className="flex-row gap-[12px] items-center"><Text style={[s.title, s.fill]}>{item.name}</Text><Chip label={item.status.replaceAll("_", " ")} /></View>
      <Text numberOfLines={selected?.id === item.id ? undefined : 2} className="text-[14px] leading-[20px] text-mr-text">{item.description}</Text>
      {selected?.id === item.id ? <>
        {item.amount ? <Text className="text-[16px] font-extrabold text-mr-ink">{item.currency} {item.amount.toLocaleString()}</Text> : null}
        <View className="flex-row gap-[8px] flex-wrap">{(item.tags ?? []).map((tag) => <Chip key={tag} label={tag} />)}</View>
        <Button title="Edit" tone="ghost" disabled={action.isPending} onPress={() => setDraft({ id: item.id, name: item.name, description: item.description ?? "", kind: item.kind ?? "record" })} />
        {item.status !== "archived" ? <Button title="Mark completed" tone="ghost" disabled={action.isPending} onPress={() => action.mutate({ action: "Complete", recordId: item.id })} /> : null}
        <Button title="Duplicate" tone="ghost" disabled={action.isPending} onPress={() => action.mutate({ action: "Create", name: `Copy of ${item.name}`, description: item.description, kind: item.kind, amount: item.amount, currency: item.currency })} />
        <Button title="Share summary" tone="ghost" onPress={() => void Share.share({ message: `${item.name} · ${item.status}\n${item.description ?? ""}` })} />
        {item.status !== "archived" ? <Button title="Archive" tone="danger" disabled={action.isPending} onPress={() => Alert.alert("Archive record?", item.name, [{ text: "Cancel", style: "cancel" }, { text: "Archive", style: "destructive", onPress: () => action.mutate({ action: "Archive", recordId: item.id }) }])} /> : null}
      </> : null}
    </Card>)}
    {records.length ? <Button title="Share records" icon="share-variant-outline" tone="ghost" onPress={() => void Share.share({ message: JSON.stringify(records, null, 2) })} /> : null}
  </>;
}

function AdminRecords({ spec }: { spec: WorkspaceSpec }) {
  const colors = usePalette();
  const s = styles(colors);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const key = ["admin-workspace", user?.id, spec.path];
  const result = useQuery({ queryKey: key, queryFn: () => apiFetch<AdminData>(`/api/admin/workspace?pathname=${encodeURIComponent(spec.path)}&title=${encodeURIComponent(spec.title)}&description=${encodeURIComponent(spec.description)}`, {}, true) });
  const action = useMutation({
    mutationFn: ({ row, name }: { row: AdminRow; name: string }) => apiFetch("/api/admin/workspace", { method: "PATCH", body: JSON.stringify({ resource: row.resource, id: row.id, action: name }) }, true),
    onSuccess: () => { void client.invalidateQueries({ queryKey: key }); }
  });
  const rows = (result.data?.rows ?? []).filter((item) => `${item.title} ${item.subtitle} ${item.status}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <Text className="text-[14px] leading-[20px] text-mr-text">{spec.description}</Text>
    <View className="flex-row gap-[8px] flex-wrap">{result.data?.metrics.map((metric) => <Metric key={metric.label} label={metric.label} value={metric.value} icon="chart-box-outline" />)}</View>
    <SearchBar value={query} onChangeText={setQuery} placeholder="Search records" />
    <Button title="Refresh" tone="ghost" compact onPress={() => void result.refetch()} />
    {action.error ? <Text accessibilityRole="alert" className="text-mr-danger text-[14px]">{action.error.message}</Text> : null}
    {result.isLoading || result.error || !rows.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No records found." onRetry={() => void result.refetch()} /> : rows.map((row) => {
      const id = `${row.resource}:${row.id}`;
      return <Card key={id} onPress={() => setSelected(selected === id ? "" : id)}>
        <View className="flex-row gap-[12px] items-center"><Text style={[s.title, s.fill]}>{row.title}</Text><Chip label={row.status} /></View>
        <Text className="text-[14px] leading-[20px] text-mr-text">{row.subtitle}</Text>
        {selected === id ? <>
          {Object.entries(row.details ?? {}).map(([label, value]) => <View className="flex-row gap-[12px] items-center" key={label}><Text className="text-[12px] text-mr-muted flex-1">{label}</Text><Text selectable style={[s.body, s.fill]}>{value}</Text></View>)}
          {row.actions.map((name) => <Button key={name} title={name} tone={["delete", "archive", "suspend"].some((word) => name.toLowerCase().includes(word)) ? "danger" : "ghost"} disabled={action.isPending} onPress={() => Alert.alert(`${name}?`, row.title, [{ text: "Cancel", style: "cancel" }, { text: "Confirm", onPress: () => action.mutate({ row, name }) }])} />)}
        </> : null}
      </Card>;
    })}
  </>;
}

export function WorkspaceScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Workspace">) {
  const user = useAuthStore((state) => state.user);
  const spec = workspaceSpecs.find((item) => item.path === route.params.path);
  return <Screen><AppHeader title={spec?.title ?? "Workspace"} onBack={navigation.goBack} />
    {!spec || !canAccess(spec.role, user) ? <StateView error="This workspace is unavailable for your account." /> : spec.role === "admin" ? <AdminRecords spec={spec} /> : <Records spec={spec} />}
  </Screen>;
}
const styles = (colors: Palette) => StyleSheet.create({
  fill: { flex: 1, gap: 4 },
  title: { fontSize: 16, fontWeight: "800", color: colors.ink },
  body: { fontSize: 14, lineHeight: 20, color: colors.text },
});
