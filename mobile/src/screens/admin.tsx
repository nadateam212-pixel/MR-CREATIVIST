import { useEffect, useState } from "react";
import { Alert, Linking, Text, View } from "react-native";
import { useMutation, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { apiFetch, type CatalogItem } from "../api/client";
import { useAuthStore } from "../auth/store";
import { AppHeader, Button, Card, Chip, Field, Metric, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import type { RootStackParamList } from "../navigation/types";
import { pickAndUpload } from "./editors";

type Resource = RootStackParamList["AdminCatalog"]["resource"];
export const adminCatalogLabels: Record<Resource, string> = {
  courses: "Courses", products: "Marketplace products", freelancers: "Freelancers", jobs: "Jobs", shops: "Businesses", consulting: "Consulting", blogs: "Blog posts", instructors: "Instructors", applications: "Account applications", certificates: "Certificates", users: "Users"
};
type Row = { id: string; title: string; subtitle: string; status: string; image?: string; role?: string; validatedRoles?: string[]; isVerified?: boolean; verificationCode?: string; documents?: { name?: string; label?: string; url?: string }[]; adminNotes?: string; applicantEmail?: string };
const endpoints: Partial<Record<Resource, string>> = { courses: "courses", products: "products", freelancers: "freelancers", jobs: "jobs", shops: "shops", consulting: "consulting", blogs: "posts" };
const roles = ["client", "student", "instructor", "seller", "freelancer", "consultant", "admin"];
function confirmed(title: string, description: string, action: () => void) {
  Alert.alert(title, description, [{ text: "Cancel", style: "cancel" }, { text: "Confirm", onPress: action }]);
}

export function AdminCatalogScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "AdminCatalog">) {
  const allowed = useAuthStore((state) => state.user?.role === "admin");
  const resource = route.params.resource;
  const client = useQueryClient();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Row | null>(null);
  const [notes, setNotes] = useState("");
  const [enrollment, setEnrollment] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkRole, setBulkRole] = useState("client");
  const key = ["admin-catalog", resource];
  const result = useInfiniteQuery({
    queryKey: [...key, q], enabled: allowed, initialPageParam: 1,
    queryFn: ({ pageParam }) => apiFetch<{ items: Row[]; total: number }>(`/api/mobile/admin/records?resource=${resource}&limit=25&page=${pageParam}&q=${encodeURIComponent(q)}`, {}, true),
    getNextPageParam: (last, pages) => last.total > pages.reduce((count, page) => count + page.items.length, 0) ? pages.length + 1 : undefined
  });
  const action = useMutation({
    mutationFn: ({ path, method, body }: { path: string; method: string; body?: object }) => apiFetch(path, { method, body: body ? JSON.stringify(body) : undefined }, true),
    onSuccess: () => { setSelected(null); setSelectedIds([]); setEnrollment(""); void client.invalidateQueries({ queryKey: key }); }
  });
  function edit(id?: string) {
    if (resource === "courses") navigation.navigate("CourseEditor", { id });
    else if (resource === "products") navigation.navigate("ProductEditor", { id });
    else if (resource === "jobs") navigation.navigate("JobEditor", { id });
    else if (resource === "shops") navigation.navigate("ShopEditor", { id });
    else if (resource === "consulting") navigation.navigate("ConsultantEditor", { id });
    else if (resource === "blogs") navigation.navigate("BlogEditor", { id });
    else if (resource === "freelancers" && id) navigation.navigate("FreelancerEditor", { id });
    else if ((resource === "users" || resource === "instructors") && id) navigation.navigate("AdminUser", { id });
  }
  const items = result.data?.pages.flatMap((page) => page.items) ?? [];
  return <Screen><AppHeader title={adminCatalogLabels[resource]} subtitle="Administration" onBack={navigation.goBack} />
    {!allowed ? <StateView error="Admin access required." /> : <>
      <Card className="bg-mr-surfaceSoft"><Text className="text-2xl font-black text-mr-ink">{result.data?.pages[0]?.total ?? "?"}</Text><Text className="text-sm text-mr-muted">Matching records</Text>
        <SearchBar value={q} onChangeText={setQ} placeholder="Search records" />
        {endpoints[resource] && resource !== "freelancers" ? <Button title="Create record" icon="plus" onPress={() => edit()} /> : null}
      </Card>
      {resource === "users" && selectedIds.length ? <Card><SectionHeader title={`${selectedIds.length} selected accounts`} action="Clear" onAction={() => setSelectedIds([])} />
        <View className="flex-row flex-wrap gap-2">{roles.map((item) => <Chip key={item} label={item} selected={bulkRole === item} onPress={() => setBulkRole(item)} />)}</View>
        {(["verify", "activate", "suspend", "change_role", "delete"] as const).map((operation) => <Button key={operation} title={operation.replaceAll("_", " ")} tone={operation === "delete" || operation === "suspend" ? "danger" : "ghost"} loading={action.isPending} onPress={() => confirmed("Confirm bulk operation", `${operation.replaceAll("_", " ")} ${selectedIds.length} accounts?`, () => action.mutate({ path: "/api/admin/users/bulk", method: "POST", body: { userIds: selectedIds, action: operation, ...(operation === "change_role" ? { role: bulkRole } : {}) } }))} />)}
      </Card> : null}
      {resource === "certificates" ? <Card><SectionHeader title="Issue certificate" /><Field label="Completed enrollment ID" value={enrollment} onChangeText={setEnrollment} /><Button title="Issue" disabled={!enrollment.trim()} loading={action.isPending} onPress={() => confirmed("Issue certificate", "Verify the enrollment ID before issuing.", () => action.mutate({ path: "/api/admin/certificates", method: "POST", body: { enrollmentId: enrollment.trim() } }))} /></Card> : null}
      {selected && resource === "applications" ? <Card><SectionHeader title={selected.title} /><Text className="text-sm text-mr-muted">{selected.applicantEmail}</Text>
        {selected.documents?.map((doc, index) => <Button key={index} title={doc.label ?? doc.name ?? "Document"} tone="ghost" disabled={!doc.url} onPress={() => { if (doc.url) void Linking.openURL(doc.url); }} />)}
        <Field label="Review notes" multiline value={notes} onChangeText={setNotes} />
        {(["approved", "needs_more_info", "rejected"] as const).map((status) => <Button key={status} title={status.replaceAll("_", " ")} tone={status === "rejected" ? "danger" : "ghost"} loading={action.isPending} onPress={() => confirmed("Review application", `Set status to ${status.replaceAll("_", " ")}?`, () => action.mutate({ path: "/api/admin/account-applications", method: "PATCH", body: { applicationId: selected.id, status, adminNotes: notes } }))} />)}
        <Button title="Close" compact tone="ghost" onPress={() => setSelected(null)} />
      </Card> : null}
      {action.error ? <Text className="text-mr-danger">{action.error.message}</Text> : null}
      {result.isLoading || result.error || !items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No matching records." onRetry={() => void result.refetch()} /> : items.map((item) => <Card key={item.id}>
        <View className="flex-row items-center gap-3">
          {item.image ? <RemoteImage uri={item.image} style={{ width: 56, height: 56, borderRadius: 12 }} accessibilityLabel={item.title} /> : null}
          <View className="flex-1 gap-1"><Text className="text-base font-extrabold text-mr-ink">{item.title || item.id}</Text><Text className="text-sm text-mr-muted">{item.subtitle}</Text><Text className="text-xs font-bold text-mr-primary">{item.status}</Text></View>
        </View>
        {resource === "users" ? <Chip label={selectedIds.includes(item.id) ? "Selected" : "Select account"} selected={selectedIds.includes(item.id)} onPress={() => setSelectedIds((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id].slice(0, 100))} /> : null}
        {resource === "applications" ? <Button title="Review application" tone="ghost" onPress={() => { setSelected(item); setNotes(item.adminNotes ?? ""); }} /> : resource === "certificates" ? <>
          <Text className="text-xs text-mr-muted">{item.verificationCode}</Text>
          <Button title={item.status === "revoked" ? "Restore certificate" : "Revoke certificate"} tone="ghost" loading={action.isPending} onPress={() => confirmed("Update certificate", item.title, () => action.mutate({ path: "/api/admin/certificates", method: "PATCH", body: { certificateId: item.id, action: item.status === "revoked" ? "restore" : "revoke" } }))} />
        </> : <Button title="Open editor" tone="ghost" onPress={() => edit(item.id)} />}
        {resource === "courses" ? <Button title="Students" compact tone="ghost" onPress={() => navigation.navigate("CourseManage", { id: item.id, section: "students" })} /> : null}
        {endpoints[resource] ? <Button title="Archive" compact tone="danger" loading={action.isPending} onPress={() => confirmed("Archive record", item.title, () => action.mutate({ path: `/api/${endpoints[resource]}/${item.id}`, method: "DELETE" }))} /> : null}
      </Card>)}
      {result.hasNextPage ? <Button title="Load more" tone="ghost" loading={result.isFetchingNextPage} onPress={() => void result.fetchNextPage()} /> : null}
    </>}
  </Screen>;
}

export function AdminUserScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "AdminUser">) {
  const allowed = useAuthStore((state) => state.user?.role === "admin");
  const client = useQueryClient();
  const result = useQuery({ queryKey: ["admin-user", route.params.id], enabled: allowed, queryFn: () => apiFetch<{ items: Row[] }>(`/api/mobile/admin/records?resource=users&id=${route.params.id}`, {}, true) });
  const row = result.data?.items[0];
  const [role, setRole] = useState("client");
  const [validatedRoles, setValidatedRoles] = useState<string[]>([]);
  const [accountStatus, setStatus] = useState("active");
  const [isVerified, setVerified] = useState(false);
  useEffect(() => { if (row) { setRole(row.role ?? "client"); setValidatedRoles(row.validatedRoles ?? []); setStatus(row.status); setVerified(Boolean(row.isVerified)); } }, [row]);
  const save = useMutation({ mutationFn: () => apiFetch(`/api/admin/users/${route.params.id}/roles`, { method: "PATCH", body: JSON.stringify({ role, validatedRoles, accountStatus, isVerified }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["admin-catalog"] }); navigation.goBack(); } });
  return <Screen><AppHeader title="Manage user" onBack={navigation.goBack} />
    {!allowed ? <StateView error="Admin access required." /> : !row ? <StateView loading={result.isLoading} error={result.error?.message} empty="User not found." onRetry={() => void result.refetch()} /> : <>
      <Card><SectionHeader title={row.title} /><Text className="text-mr-muted">{row.subtitle}</Text></Card>
      <Card><SectionHeader title="Active role" /><View className="flex-row flex-wrap gap-2">{roles.map((item) => <Chip key={item} label={item} selected={role === item} onPress={() => setRole(item)} />)}</View></Card>
      <Card><SectionHeader title="Validated roles" /><View className="flex-row flex-wrap gap-2">{roles.map((item) => <Chip key={item} label={item} selected={validatedRoles.includes(item)} onPress={() => setValidatedRoles((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item])} />)}</View></Card>
      <Card><SectionHeader title="Account status" /><View className="flex-row flex-wrap gap-2">{["active", "review", "suspended"].map((item) => <Chip key={item} label={item} selected={accountStatus === item} onPress={() => setStatus(item)} />)}</View><Chip label="Verified account" selected={isVerified} onPress={() => setVerified(!isVerified)} /></Card>
      {save.error ? <Text className="text-mr-danger">{save.error.message}</Text> : null}
      <Button title="Save account changes" loading={save.isPending} onPress={() => confirmed("Update account", row.title, () => save.mutate())} />
    </>}
  </Screen>;
}

type Transaction = { id: string; type: string; amount: number; currency: string; status: string; description?: string; userEmail?: string; requestTransactionId?: string; referenceId?: string };
export function AdminFinanceScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "AdminFinance">) {
  const allowed = useAuthStore((state) => state.user?.role === "admin");
  const client = useQueryClient();
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const key = ["admin-finance"];
  const result = useQuery({ queryKey: [...key, status, q, type, route.params?.earnings], enabled: allowed, queryFn: () => apiFetch<{ summary: Record<string, number>; transactions: Transaction[] }>(`/api/mobile/admin/records?resource=${route.params?.earnings ? "earnings" : "finance"}&status=${status}&type=${type}&q=${encodeURIComponent(q)}`, {}, true) });
  const balance = useQuery({ queryKey: ["admin-provider-balance"], enabled: false, queryFn: () => apiFetch<{ balance: number }>("/api/admin/payments/balance", {}, true) });
  const action = useMutation({ mutationFn: ({ path, body }: { path: string; body: object }) => apiFetch(path, { method: "POST", body: JSON.stringify(body) }, true), onSuccess: (_, variables) => { void client.invalidateQueries({ queryKey: key }); if (variables.path.endsWith("/send")) { setAmount(""); setPhone(""); setEmail(""); setReason(""); Alert.alert("Payout submitted", "Review the transaction status below."); } } });
  return <Screen><AppHeader title={route.params?.earnings ? "Platform earnings" : "Payments and finance"} onBack={navigation.goBack} />
    {!allowed ? <StateView error="Admin access required." /> : <>
      <SearchBar value={q} onChangeText={setQ} placeholder="Find transaction" />
      <View className="flex-row flex-wrap gap-2">{["all", "pending", "completed", "failed"].map((item) => <Chip key={item} label={item} selected={status === item} onPress={() => setStatus(item)} />)}</View>
      {route.params?.earnings ? <View className="flex-row flex-wrap gap-2">{["all", "course_earning", "course_earning_pending", "product_earning", "consulting_earning", "freelance_earning", "referral_earning", "platform_income"].map((item) => <Chip key={item} label={item.replaceAll("_", " ")} selected={type === item} onPress={() => setType(item)} />)}</View> : null}
      {result.data ? <View className="flex-row flex-wrap gap-2">{[["Received", "receivedFrw"], ["Sent", "sentFrw"], ["Pending", "pendingFrw"], ["Completed", "completed"]].map(([label, field]) => <Metric key={field} label={label} value={String(result.data?.summary[field] ?? 0)} icon="wallet-outline" />)}</View> : <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} />}
      <Card><SectionHeader title="Payment provider" /><Button title="Check provider balance" tone="ghost" loading={balance.isFetching} onPress={() => void balance.refetch()} />{balance.data ? <Text className="text-lg font-black text-mr-ink">FRW {balance.data.balance}</Text> : null}{balance.error ? <Text className="text-mr-danger">{balance.error.message}</Text> : null}</Card>
      <Card><SectionHeader title="Send payout" /><Field label="Amount (FRW)" keyboardType="number-pad" value={amount} onChangeText={setAmount} /><Field label="Recipient MTN number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} /><Field label="Recipient email" keyboardType="email-address" value={email} onChangeText={setEmail} /><Field label="Reason" value={reason} onChangeText={setReason} />
        <Button title="Review payout" loading={action.isPending} disabled={!Number.isInteger(Number(amount)) || Number(amount) <= 0 || !phone.trim() || !email.includes("@") || !reason.trim()} onPress={() => confirmed("Confirm payout", `Send FRW ${amount} to ${phone}?`, () => action.mutate({ path: "/api/admin/payments/send", body: { amount: Number(amount), mobilePhone: phone, recipientEmail: email, reason } }))} />
      </Card>
      {action.error ? <Text className="text-mr-danger">{action.error.message}</Text> : null}
      <SectionHeader title="Recent transactions" />
      {result.data?.transactions.map((tx) => <Card key={tx.id}><Text className="font-extrabold text-mr-ink">{tx.description ?? tx.type}</Text><Text className="text-sm text-mr-muted">{tx.userEmail} ? {tx.status}</Text><Text className="text-lg font-black text-mr-primary">{tx.currency} {tx.amount.toLocaleString()}</Text>{tx.requestTransactionId && tx.status === "pending" ? <Button title="Refresh payment status" tone="ghost" loading={action.isPending} onPress={() => action.mutate({ path: "/api/admin/payments/status", body: { requestTransactionId: tx.requestTransactionId } })} /> : null}</Card>)}
    </>}
  </Screen>;
}

export function BlogEditorScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "BlogEditor">) {
  const allowed = useAuthStore((state) => state.user?.role === "admin");
  const id = route.params.id;
  const client = useQueryClient();
  const [draft, setDraft] = useState({ title: "", excerpt: "", content: "", categoryName: "Platform Updates", image: "", published: false });
  const result = useQuery({ queryKey: ["admin-blog", id], enabled: allowed && Boolean(id), queryFn: () => apiFetch<CatalogItem>(`/api/posts/${id}?all=1`, {}, true) });
  useEffect(() => { if (result.data) { const item = result.data; setDraft({ title: String(item.title ?? ""), excerpt: String(item.excerpt ?? ""), content: String(item.content ?? ""), categoryName: String(item.categoryName ?? "Platform Updates"), image: String(item.image ?? ""), published: Boolean(item.published) }); } }, [result.data]);
  const save = useMutation({ mutationFn: (published: boolean) => apiFetch(id ? `/api/posts/${id}` : "/api/posts", { method: id ? "PATCH" : "POST", body: JSON.stringify({ ...draft, published }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["admin-catalog"] }); navigation.goBack(); } });
  return <Screen><AppHeader title={id ? "Edit article" : "Create article"} onBack={navigation.goBack} />
    {!allowed ? <StateView error="Admin access required." /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <Card>
      {draft.image ? <RemoteImage uri={draft.image} style={{ width: "100%", aspectRatio: 2, borderRadius: 16 }} accessibilityLabel="Article cover" /> : null}
      <Button title="Upload cover" tone="ghost" onPress={() => void pickAndUpload("product").then((image) => { if (image) setDraft((current) => ({ ...current, image })); }).catch((error: Error) => Alert.alert("Upload failed", error.message))} />
      {(["title", "categoryName", "excerpt", "content"] as const).map((field) => <Field key={field} label={field === "categoryName" ? "Category" : field} value={draft[field]} multiline={field === "content" || field === "excerpt"} onChangeText={(value) => setDraft((current) => ({ ...current, [field]: value }))} />)}
      {save.error ? <Text className="text-mr-danger">{save.error.message}</Text> : null}
      <Button title="Publish article" loading={save.isPending} disabled={draft.title.length < 3 || draft.content.length < 10} onPress={() => save.mutate(true)} />
      <Button title="Save draft" tone="ghost" loading={save.isPending} disabled={draft.title.length < 3 || draft.content.length < 10} onPress={() => save.mutate(false)} />
    </Card>}
  </Screen>;
}
