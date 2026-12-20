import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuthStore } from "../auth/store";
import { apiFetch, type CatalogItem } from "../api/client";
import { pickAndUpload } from "./editors";
import { AppHeader, Button, Card, Chip, Field, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import type { RootStackParamList } from "../navigation/types";

type ListingItem = { name: string; type: "Product" | "Service"; description: string; price: number; currency: "FRW" | "USD"; image?: string };
type Shop = {
  name: string; tagline: string; description: string; category: string; logo: string; coverImage: string;
  contactName: string; contactEmail: string; phone: string; whatsapp: string; website: string; address: string;
  city: string; country: string; openingHours: string; productsOrServices: ListingItem[];
};
const emptyShop: Shop = {
  name: "", tagline: "", description: "", category: "", logo: "", coverImage: "", contactName: "", contactEmail: "",
  phone: "", whatsapp: "", website: "", address: "", city: "", country: "", openingHours: "", productsOrServices: []
};

export function ShopsStudioScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "ShopsStudio">) {
  const user = useAuthStore((state) => state.user);
  const allowed = Boolean(user && (user.role === "seller" || user.validatedRoles.includes("seller")));
  const result = useQuery({ queryKey: ["my-shops", user?.id], queryFn: () => apiFetch<{ items: CatalogItem[] }>("/api/shops?mine=1&limit=50", {}, true), enabled: allowed });
  return <Screen>
    <AppHeader title="Business listings" onBack={navigation.goBack} />
    {!allowed ? <Card><SectionHeader title="Seller mode required" /><Button title="Account modes" onPress={() => navigation.navigate("AccountModes")} /></Card> : <>
      <Button title="Create business listing" icon="plus" onPress={() => navigation.navigate("ShopEditor", {})} />
      {result.isLoading || result.error || !result.data?.items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No business listings yet." onRetry={() => void result.refetch()} /> :
        result.data.items.map((shop) => <Card key={shop.id ?? shop.slug} onPress={() => navigation.navigate("ShopEditor", { id: String(shop.id ?? shop.slug) })}>
          <View className="flex-row items-center gap-3">
            <RemoteImage uri={String(shop.logo ?? shop.coverImage ?? "")} style={{ width: 68, height: 68, borderRadius: 14 }} accessibilityLabel={String(shop.name)} />
            <View className="flex-1 gap-1"><Text className="text-base font-extrabold text-mr-ink">{shop.name}</Text><Text className="text-sm text-mr-muted">{shop.category} · {String(shop.status)}</Text></View>
          </View>
        </Card>)}
    </>}
  </Screen>;
}

export function ShopEditorScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "ShopEditor">) {
  const user = useAuthStore((state) => state.user);
  const id = route.params.id;
  const client = useQueryClient();
  const [draft, setDraft] = useState<Shop>(emptyShop);
  const [uploading, setUploading] = useState(false);
  const allowed = Boolean(user && (user.role === "admin" || user.role === "seller" || user.validatedRoles.includes("seller")));
  const result = useQuery({ queryKey: ["shop-editor", id], queryFn: () => apiFetch<CatalogItem>(`/api/shops/${id}`, {}, true), enabled: Boolean(id && allowed) });
  useEffect(() => {
    if (!result.data) return;
    const item = result.data;
    const fields = Object.fromEntries(Object.keys(emptyShop).filter((key) => key !== "productsOrServices").map((key) => [key, String(item[key] ?? "")]));
    setDraft({ ...fields, productsOrServices: Array.isArray(item.productsOrServices) ? item.productsOrServices as ListingItem[] : [] } as Shop);
  }, [result.data]);
  const save = useMutation({
    mutationFn: (status: string) => apiFetch(id ? `/api/shops/${id}` : "/api/shops", { method: id ? "PATCH" : "POST", body: JSON.stringify({ ...draft, status }) }, true),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-shops"] }); navigation.goBack(); }
  });
  const archive = useMutation({ mutationFn: () => apiFetch(`/api/shops/${id}`, { method: "DELETE" }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["my-shops"] }); navigation.goBack(); } });
  function update(field: keyof Shop, value: string) { setDraft((current) => ({ ...current, [field]: value })); }
  function updateListing(index: number, patch: Partial<ListingItem>) { setDraft((current) => ({ ...current, productsOrServices: current.productsOrServices.map((item, i) => i === index ? { ...item, ...patch } : item) })); }
  async function upload(field: "logo" | "coverImage", index?: number) {
    setUploading(true);
    try {
      const url = await pickAndUpload("product", id);
      if (url) {
        if (index === undefined) update(field, url); else updateListing(index, { image: url });
      }
    } catch (error) { Alert.alert("Upload failed", error instanceof Error ? error.message : "Try again."); }
    finally { setUploading(false); }
  }

  return <Screen><AppHeader title={id ? "Edit business" : "Create business"} onBack={navigation.goBack} />
    {!allowed ? <StateView error="Seller account required." /> : result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
      <Card><SectionHeader title="Business identity" />
        {draft.coverImage ? <RemoteImage uri={draft.coverImage} style={{ width: "100%", aspectRatio: 2, borderRadius: 14 }} accessibilityLabel="Cover image" /> : null}
        <Button title="Upload cover" tone="ghost" loading={uploading} onPress={() => void upload("coverImage")} />
        {draft.logo ? <RemoteImage uri={draft.logo} style={{ width: 72, height: 72, borderRadius: 14 }} accessibilityLabel="Logo" /> : null}
        <Button title="Upload logo" tone="ghost" loading={uploading} onPress={() => void upload("logo")} />
        <Field label="Business name" value={draft.name} onChangeText={(value) => update("name", value)} />
        <Field label="Tagline" value={draft.tagline} onChangeText={(value) => update("tagline", value)} />
        <Field label="Category" value={draft.category} onChangeText={(value) => update("category", value)} />
        <Field label="Description" value={draft.description} multiline onChangeText={(value) => update("description", value)} />
      </Card>
      <Card><SectionHeader title="Contact and location" />
        {(["contactName", "contactEmail", "phone", "whatsapp", "website", "address", "city", "country", "openingHours"] as const).map((field) => (
          <Field key={field} label={field.replace(/([a-z])([A-Z])/g, "$1 $2")} value={draft[field]} onChangeText={(value) => update(field, value)} />
        ))}
      </Card>
      <SectionHeader title="Products and services" action="Add" onAction={() => setDraft({ ...draft, productsOrServices: [...draft.productsOrServices, { name: "", type: "Product", description: "", price: 0, currency: "FRW" }] })} />
      {draft.productsOrServices.map((item, index) => <Card key={index}>
        <Field label="Name" value={item.name} onChangeText={(name) => updateListing(index, { name })} />
        <Field label="Description" value={item.description} multiline onChangeText={(description) => updateListing(index, { description })} />
        <View className="flex-row gap-2">{(["Product", "Service"] as const).map((type) => <Chip key={type} label={type} selected={item.type === type} onPress={() => updateListing(index, { type })} />)}</View>
        <Field label="Price" value={String(item.price)} keyboardType="decimal-pad" onChangeText={(price) => updateListing(index, { price: Number(price) || 0 })} />
        <View className="flex-row gap-2">{(["FRW", "USD"] as const).map((currency) => <Chip key={currency} selected={item.currency === currency} label={currency} onPress={() => updateListing(index, { currency })} />)}</View>
        {item.image ? <RemoteImage uri={item.image} style={{ width: "100%", aspectRatio: 2 }} accessibilityLabel={item.name || "Listing image"} /> : null}
        <Button title="Upload image" tone="ghost" loading={uploading} onPress={() => void upload("coverImage", index)} />
        <Button title="Remove entry" tone="ghost" onPress={() => setDraft({ ...draft, productsOrServices: draft.productsOrServices.filter((_, i) => i !== index) })} />
      </Card>)}
      {save.error || archive.error ? <Text className="text-mr-danger">{save.error?.message ?? archive.error?.message}</Text> : null}
      <Button title="Publish listing" loading={save.isPending} disabled={uploading} onPress={() => save.mutate("published")} />
      <Button title="Save draft" tone="ghost" disabled={save.isPending || uploading} onPress={() => save.mutate("draft")} />
      {id ? <Button title="Archive listing" tone="danger" loading={archive.isPending} onPress={() => Alert.alert("Archive this listing?", draft.name, [{ text: "Cancel", style: "cancel" }, { text: "Archive", style: "destructive", onPress: () => archive.mutate() }])} /> : null}
    </>}
  </Screen>;
}

type EnrollmentRow = { id: string; learnerName: string; learnerEmail: string; status: string; progressPercent: number };
type CourseAccess = { course: { id: string; title: string }; enrollments: EnrollmentRow[]; users: { id: string; name: string; email: string; enrolled: boolean }[] };
type Quiz = { id: string; question: string; options: string[]; correctIndex: number; explanation?: string };
type ManagedLesson = { title?: string; type?: string; quizQuestions?: Quiz[]; [key: string]: unknown };
type ManagedModule = { title?: string; lessons?: ManagedLesson[]; [key: string]: unknown };
type CourseManager = CatalogItem & { modules?: ManagedModule[] };

function CourseStudents({ id }: { id: string }) {
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const endpoint = `/api/admin/courses/${encodeURIComponent(id)}/access`;
  const key = ["course-access", id, email];
  const result = useQuery({ queryKey: key, queryFn: () => apiFetch<CourseAccess>(`${endpoint}?q=${encodeURIComponent(email)}`, {}, true) });
  const mutation = useMutation({
    mutationFn: (request: { grant?: string; revoke?: string }) => request.revoke ? apiFetch(`${endpoint}?enrollmentId=${encodeURIComponent(request.revoke)}`, { method: "DELETE" }, true) : apiFetch(endpoint, { method: "POST", body: JSON.stringify({ email: request.grant }) }, true),
    onSuccess: () => { setEmail(""); void client.invalidateQueries({ queryKey: ["course-access", id] }); }
  });
  return <>
    <Card><SectionHeader title="Grant course access" /><SearchBar value={email} onChangeText={setEmail} placeholder="Learner name or email" />
      {result.data?.users.filter((item) => !item.enrolled).map((item) => <Button key={item.id || item.email} title={`Grant: ${item.name}`} tone="ghost" disabled={mutation.isPending} onPress={() => Alert.alert("Grant access?", item.email, [{ text: "Cancel", style: "cancel" }, { text: "Grant", onPress: () => mutation.mutate({ grant: item.email }) }])} />)}
      <Button title="Grant by email" disabled={!email.includes("@")} loading={mutation.isPending} onPress={() => Alert.alert("Grant access?", email, [{ text: "Cancel", style: "cancel" }, { text: "Grant", onPress: () => mutation.mutate({ grant: email.trim() }) }])} />
      {mutation.error ? <Text className="text-mr-danger">{mutation.error.message}</Text> : null}
    </Card>
    <SectionHeader title="Active learners" />
    {result.isLoading || result.error || !result.data?.enrollments.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No enrolled learners." onRetry={() => void result.refetch()} /> : result.data.enrollments.map((learner) => <Card key={learner.id}><Text className="text-base font-extrabold text-mr-ink">{learner.learnerName}</Text><Text className="text-sm text-mr-muted">{learner.learnerEmail}</Text><Text className="font-bold text-mr-primary">{learner.progressPercent}% complete</Text><Button title="Revoke access" tone="danger" disabled={mutation.isPending} onPress={() => Alert.alert("Revoke course access?", learner.learnerEmail, [{ text: "Cancel", style: "cancel" }, { text: "Revoke", style: "destructive", onPress: () => mutation.mutate({ revoke: learner.id }) }])} /></Card>)}
  </>;
}

function CourseAnalytics({ id }: { id: string }) {
  const result = useQuery({ queryKey: ["course-analytics", id], queryFn: () => apiFetch<{ items: Array<{ _id: string; learnerName: string; learnerEmail: string; progressPercent?: number; status: string }>; learningRecords: Array<{ _id: string; learnerEmail: string; progressPercent: number; lastActivityAt?: string }> }>(`/api/courses/${encodeURIComponent(id)}/progress`, {}, true) });
  const records = result.data?.items ?? [];
  const learning = new Map((result.data?.learningRecords ?? []).map((item) => [item.learnerEmail, item]));
  return result.isLoading || result.error ? <StateView loading={result.isLoading} error={result.error?.message} onRetry={() => void result.refetch()} /> : <>
    <View className="flex-row gap-3">
      <Card className="flex-1"><Text className="text-sm text-mr-muted">Learners</Text><Text className="text-3xl font-extrabold text-mr-ink">{records.length}</Text></Card>
      <Card className="flex-1"><Text className="text-sm text-mr-muted">Completed</Text><Text className="text-3xl font-extrabold text-mr-primary">{records.filter((item) => (learning.get(item.learnerEmail)?.progressPercent ?? item.progressPercent ?? 0) >= 100).length}</Text></Card>
    </View>
    <SectionHeader title="Learning progress" />
    {records.length ? records.map((row) => {
      const record = learning.get(row.learnerEmail);
      const progress = Math.max(0, Math.min(100, record?.progressPercent ?? row.progressPercent ?? 0));
      return <Card key={row._id}><Text className="font-extrabold text-mr-ink">{row.learnerName}</Text><Text className="text-sm text-mr-muted">{row.learnerEmail}</Text><View className="h-2 overflow-hidden rounded-full bg-mr-surfaceSoft"><View className="h-full rounded-full bg-mr-primary" style={{ width: `${progress}%` }} /></View><Text className="text-sm font-bold text-mr-primary">{progress}%</Text>{record?.lastActivityAt ? <Text className="text-xs text-mr-muted">Last active {new Date(record.lastActivityAt).toLocaleString()}</Text> : null}</Card>;
    }) : <StateView empty="No learner activity yet." />}
  </>;
}

function CourseQuizzes({ id }: { id: string }) {
  const client=useQueryClient();
  const result=useQuery({ queryKey: ["quiz-editor", id], queryFn: () => apiFetch<CourseManager>(`/api/courses/${encodeURIComponent(id)}`, {}, true) });
  const [modules,setModules]=useState<ManagedModule[]>([]);
  useEffect(() => { if(result.data) setModules((result.data.modules ?? []) as ManagedModule[]); }, [result.data]);
  const save=useMutation({ mutationFn: () => apiFetch(`/api/courses/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify({ modules }) }, true), onSuccess: () => { void client.invalidateQueries({ queryKey: ["quiz-editor",id] }); Alert.alert("Saved", "Quiz questions updated."); } });
  function update(m:number,l:number,questions:Quiz[]) {
    setModules((current)=>current.map((module,mi)=>mi===m?{...module,lessons:(module.lessons??[]).map((lesson,li)=>li===l?{...lesson,quizQuestions:questions}:lesson)}:module));
  }
  return result.isLoading||result.error?<StateView loading={result.isLoading} error={result.error?.message} onRetry={()=>void result.refetch()}/>:<>
    {modules.flatMap((module,m)=>(module.lessons??[]).map((lesson,l)=>({module,lesson,m,l}))).filter(({lesson})=>lesson.type==="quiz").map(({module,lesson,m,l})=><Card key={`${m}-${l}`}>
      <SectionHeader title={lesson.title??"Quiz"} action="Add question" onAction={()=>update(m,l,[...(lesson.quizQuestions??[]),{id:`q-${Date.now()}`,question:"",options:["",""],correctIndex:0}])}/>
      <Text className="text-sm text-mr-muted">{module.title}</Text>
      {(lesson.quizQuestions??[]).map((question,index)=><Card key={question.id} className="bg-mr-surfaceSoft">
        <Field label="Question" value={question.question} multiline onChangeText={(value)=>update(m,l,(lesson.quizQuestions??[]).map((entry,i)=>i===index?{...entry,question:value}:entry))}/>
        {question.options.map((option,opt)=><Field key={opt} label={`Option ${opt+1}`} value={option} onChangeText={(value)=>update(m,l,(lesson.quizQuestions??[]).map((entry,i)=>i===index?{...entry,options:entry.options.map((old,j)=>j===opt?value:old)}:entry))}/>)}
        <Button title="Add option" tone="ghost" onPress={()=>update(m,l,(lesson.quizQuestions??[]).map((entry,i)=>i===index?{...entry,options:[...entry.options,""]}:entry))}/>
        <Text className="font-bold text-mr-ink">Correct answer</Text>
        <View className="flex-row flex-wrap gap-2">{question.options.map((_,opt)=><Chip key={opt} label={`Option ${opt+1}`} selected={question.correctIndex===opt} onPress={()=>update(m,l,(lesson.quizQuestions??[]).map((entry,i)=>i===index?{...entry,correctIndex:opt}:entry))}/>)}</View>
        <Field label="Explanation" value={question.explanation??""} onChangeText={value=>update(m,l,(lesson.quizQuestions??[]).map((entry,i)=>i===index?{...entry,explanation:value}:entry))} multiline/>
        <Button title="Remove question" tone="danger" onPress={()=>update(m,l,(lesson.quizQuestions??[]).filter((_,i)=>i!==index))}/>
      </Card>)}
    </Card>)}
    {!modules.some(module=>module.lessons?.some(lesson=>lesson.type==="quiz"))?<StateView empty="Add a quiz lesson in the curriculum editor to manage its questions."/>:null}
    {save.error?<Text className="text-mr-danger">{save.error.message}</Text>:null}
    <Button title="Save quiz questions" loading={save.isPending} onPress={()=>save.mutate()}/>
  </>;
}

export function CourseManageScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList,"CourseManage">) {
  const [section,setSection]=useState(route.params.section);
  const user=useAuthStore(state=>state.user);
  const allowed=Boolean(user&&(user.role==="admin"||user.role==="instructor"||user.validatedRoles.includes("instructor")));
  return <Screen><AppHeader title="Course management" onBack={navigation.goBack}/>
    {!allowed?<StateView error="Instructor access required."/>:<>
      <View className="flex-row flex-wrap gap-2">{(["students","analytics","quizzes"] as const).map(item=><Chip key={item} label={item} selected={section===item} onPress={()=>setSection(item)}/>)}</View>
      {section==="students"?<CourseStudents id={route.params.id}/>:section==="analytics"?<CourseAnalytics id={route.params.id}/>:<CourseQuizzes id={route.params.id}/>}
    </>}
  </Screen>;
}
